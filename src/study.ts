import type {Studio} from './studio'
import type {Wardrobe} from './wardrobe'
import type {Cloth} from './cloth'
import {idle,live} from './materials'
import {Runway} from './runway'

const get=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T
const frequency=30
const frames=120
export type Sample={nodes:Float32Array[],metresPerSecond:number,travel:number[],ticks:number,cpuMs:number}

export class Study {
  private element=get('gust-study')
  private range=get<HTMLInputElement>('time')
  private replay=get<HTMLButtonElement>('again')
  private peak=get<HTMLButtonElement>('at-peak')
  private clock=new Runway()
  private openings:DOMRect[]=[]
  private cloths:Cloth[]=[]
  private cards:HTMLElement[]=[]
  private traces:string[]=[]
  private savedQuality=1
  private wasFocused?:HTMLElement
  private delay=0
  private worker?:Worker
  private pending=0
  private prepared=false
  private waiting=0
  private dirty=false
  private index=0
  private chosenFrame:number|null=null
  private points=[0,0,0]
  private measures:Sample[]=[]
  get active(){return !this.element.hidden}
  get running(){return this.active&&this.measures.length<=frames}
  get inWorker(){return !!this.worker}
  constructor(private studio:Studio,private w:Wardrobe){
    const group=get('triptych')
    for(let i=0;i<3;i++){
      const card=document.createElement('section')
      card.className='panel'
      const fabric=['Silk','Wool','Denim'][i]
      const cloth=w.looks[i].cloths[0]
      card.innerHTML='<div class="lab-name"><h3>'+fabric+'</h3><span>'+cloth.fabric.density+' g/m²</span></div>'+
        '<div class="aperture"></div><div class="track"><b></b><s></s>'+
        '<svg aria-hidden="true" viewBox="0 0 120 250" preserveAspectRatio="none"><path vector-effect="non-scaling-stroke"></path></svg><i></i></div>'+
        '<div class="readings"><span>Travel <strong>0</strong> mm</span><button aria-label="Show '+fabric.toLowerCase()+' peak">Peak <strong>0</strong> mm</button></div>'
      card.querySelector('button')!.onclick=()=>this.scrub(this.points[i])
      group.append(card)
      this.cards.push(card)
    }
    this.cloths=w.looks.slice(0,3).flatMap(look=>look.cloths.filter(c=>!c.options.fitted))
    this.range.oninput=()=>this.scrub(+this.range.value)
    this.replay.onclick=()=>this.start(.12)
    this.peak.onclick=()=>this.scrub(this.points[0])
    get('end-study').onclick=()=>this.close()
    window.addEventListener('resize',()=>{if(this.active)this.resize()})
    window.addEventListener('keydown',e=>{
      if(!this.active)return
      if(e.key==='Escape'){e.preventDefault();this.close()}
      if(e.key==='Tab'){
        const buttons=Array.from(this.element.querySelectorAll<HTMLElement>('button:enabled,input:enabled'))
        const last=buttons[buttons.length-1],first=buttons[0]
        if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}
        else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}
      }
    })
  }
  open(){
    if(this.w.changing||this.active)return
    this.w.stopWalk()
    this.wasFocused=document.activeElement as HTMLElement
    this.w.controls.cancel()
    this.w.controls.brushActive=false
    get('interface').inert=true
    get('studio').inert=true
    document.body.classList.add('comparing')
    this.element.hidden=false
    get('end-study').focus()
    live.uTurn.value.set(0,0,0,0)
    live.uSalon.value=0
    idle(0,0)
    this.savedQuality=this.studio.quality
    this.studio.cropHeads(true)
    this.studio.resize(innerWidth,innerHeight,0)
    this.resize()
    this.offload()
    this.start(.65)
  }
  private offload(){
    if(typeof Worker==='undefined')return
    try{
      const task=this.worker=new Worker(new URL('./air-worker.ts',import.meta.url),{type:'module'})
      task.onmessage=({data}:MessageEvent<Sample|'ready'>)=>{
        if(this.worker!==task||!this.active)return
        this.waiting=0
        if(data==='ready'){this.prepared=true;return}
        this.pending--
        this.commit(data)
      }
      task.onerror=e=>{e.preventDefault();if(this.worker===task)this.fallback()}
      task.onmessageerror=()=>{if(this.worker===task)this.fallback()}
      task.postMessage({init:this.w.reference})
    }catch{this.worker?.terminate();this.worker=undefined}
  }
  private fallback(){
    this.worker?.terminate()
    this.worker=undefined
    if(this.active)this.start(.1)
  }
  private resize(){
    this.openings=this.cards.map(c=>c.querySelector('.aperture')!.getBoundingClientRect())
    this.dirty=true
  }
  private start(lead:number){
    if(this.worker&&this.measures.length)this.worker.postMessage({reset:true})
    this.prepared=false
    this.pending=this.waiting=0
    for(const look of this.w.looks)for(const c of look.cloths)c.restore()
    this.w.responses.forEach(m=>m.clear())
    this.clock=new Runway()
    this.clock.wind.gust()
    this.delay=-lead
    this.measures=[]
    this.traces=['','','']
    this.points=[0,0,0]
    this.chosenFrame=null
    this.lock(true)
    this.capture()
  }
  private lock(busy:boolean){
    this.range.disabled=this.replay.disabled=this.peak.disabled=busy
    for(const card of this.cards)card.querySelector('button')!.disabled=busy
    this.element.classList.toggle('in-flight',busy)
    this.replay.lastChild!.textContent=busy?'Measuring…':'Replay gust'
  }
  private capture(cpuMs=0){
    const travel=this.w.responses.slice(0,3).map(g=>g.read())
    this.commit({nodes:this.cloths.map(c=>c.current.slice()),travel,
      metresPerSecond:this.clock.wind.speed,ticks:this.clock.ticks,cpuMs})
  }
  private commit(sample:Sample){
    const index=this.measures.length
    this.w.responses.slice(0,3).forEach((g,i)=>{
      const mm=sample.travel[i]
      g.peak=Math.max(g.peak,mm)
      g.shift=mm
      if(mm>=g.peak)this.points[i]=index
      // Four seconds along the horizontal axis, 250 mm on every vertical
      // axis. Append even if a display refresh contains two solver samples.
      this.traces[i]+=(index?'L':'M')+index+' '+(250-mm).toFixed(2)
    })
    this.measures.push(sample)
    this.index=index
    if(index===frames)this.lock(false)
    this.dirty=true
  }
  private scrub(frame:number){
    if(this.running)return
    this.chosenFrame=frame
  }
  private display(){
    const record=this.measures[this.index]
    this.range.value=String(this.index)
    this.range.style.setProperty('--fill',this.index/frames*100+'%')
    get('instant').textContent=(this.index/frequency).toFixed(2)+' s'
    this.range.setAttribute('aria-valuetext',get('instant').textContent+' at '+record.metresPerSecond.toFixed(1)+' metres per second')
    get('measured-speed').textContent=record.metresPerSecond.toFixed(1)+' m/s'
    for(const [i,card] of this.cards.entries()){
      const values=card.querySelectorAll('strong')
      const reading=record.travel[i],peak=this.w.responses[i].peak
      values[0].textContent=String(Math.round(reading))
      values[1].textContent=String(Math.round(peak))
      card.style.setProperty('--now',String(Math.min(1,reading/320)))
      card.style.setProperty('--high',Math.min(100,100*peak/320)+'%')
      const path=card.querySelector('path')!
      if(path.getAttribute('d')!==this.traces[i])path.setAttribute('d',this.traces[i])
      card.style.setProperty('--sample',this.index/frames*100+'%')
      card.style.setProperty('--travel',Math.min(100,reading*.4)+'%')
    }
    this.studio.compare(this.openings,this.w.looks)
  }
  update(dt:number){
    if(this.running){
      this.delay+=Math.min(dt,2/frequency)
      if(this.worker){
        if(!this.prepared){
          this.delay=Math.min(0,this.delay)
          if((this.waiting+=dt)>4)this.fallback()
        }else if(this.pending&&(this.waiting+=dt)>3){
          this.fallback()
        }else{
          // A 33 ms display frame often arrives a fraction of a millisecond
          // early. Quantise requests to the nearest sample to avoid sending
          // zero then two frames in successive refreshes.
          const n=Math.min(2-this.pending,frames-this.index-this.pending,Math.round(this.delay*frequency))
          if(n>0){
            this.worker.postMessage({steps:n})
            this.pending+=n
            this.delay-=n/frequency
          }
        }
      }else while(this.delay+1e-9>=1/frequency&&this.running){
        // If two samples fall inside this display frame, the first only
        // needs its hem. The second supplies the complete visible surface.
        const rimOnly=this.delay+1e-9>=2/frequency&&this.measures.length<frames
        const start=performance.now()
        this.clock.update(1/frequency,this.w.looks.slice(0,3),rimOnly)
        this.delay-=1/frequency
        this.capture(performance.now()-start)
      }
    }else if(this.chosenFrame!==null){
      this.index=this.chosenFrame
      this.chosenFrame=null
      this.dirty=true
    }
    if(this.dirty){
      if(this.worker||!this.running){
        const {nodes}=this.measures[this.index]
        this.cloths.forEach((c,i)=>c.showFrame(nodes[i]))
      }
      this.display()
      this.dirty=false
    }
  }
  close(){
    this.worker?.terminate()
    this.worker=undefined
    this.measures=[]
    this.element.hidden=true
    document.body.classList.remove('comparing')
    this.w.looks.forEach((l,i)=>{
      l.group.visible=i===this.w.current
      for(const c of l.cloths)c.restore()
    })
    this.w.runway.update(0,[this.w.look])
    this.w.responses.forEach(r=>r.clear())
    this.w.controls.brushActive=true
    live.uTurn.value.copy(this.w.runway.turn.angles)
    live.uSalon.value=1
    this.studio.cove.uniforms.uTrain.value=this.w.current===0?1:0
    this.studio.cropHeads(false)
    this.studio.resize(innerWidth,innerHeight,this.savedQuality)
    get('interface').inert=false
    get('studio').inert=false
    this.wasFocused?.focus()
  }
}
