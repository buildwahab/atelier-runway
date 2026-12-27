import {icon,icons} from './glyphs'
import studyURL from '../docs/motion.html?url'
import type {Studio} from './studio'
import type {Wardrobe} from './wardrobe'
import type {Salon} from './salon'
import type {Framing} from './controls'

const looks=[
  {
    name:'Sillage',cut:'Draped silk gown',cloth:'Silk charmeuse',colour:'Carmine',weight:82,
    story:'A single shoulder carries the drape. A brass slide gathers the waist, where the silk opens into a long, fluted train.',
    touch:'Catch the lower edge and sweep it sideways. Watch the wave travel through the folds.'
  },
  {
    name:'Contour',cut:'Tailored wool suit',cloth:'Herringbone wool',colour:'Oat',weight:268,
    story:'A close waist sets off the broad shoulder of a double-breasted jacket. Horn buttons follow the curve of the lapels above a skirt of sunburst pleats.',
    touch:'Pull a pleat just above the knee. The wool moves in a broad fold and springs back into shape.'
  },
  {
    name:'Rivet',cut:'Sculpted denim set',cloth:'Cotton denim',colour:'Indigo',weight:409,
    story:'A boned bustier meets a high waistband. Copper stitching traces the seams down two separate kick flares, each cut to break over the boot.',
    touch:'Lift one trouser hem. The dense twill holds a crease while the other leg stays still.'
  },
  {name:'Nocturne',cut:'Asymmetric satin midi',cloth:'Bias satin',colour:'Deep teal',weight:108,story:'A sculpted neckline and diagonal petal hem catch the light as the soft satin moves.',touch:'Sweep the petal hem, then watch the fabric settle.'},
  {name:'Opaline',cut:'Fluted evening gown',cloth:'Textured brocade',colour:'Champagne',weight:182,story:'A sculpted corset, narrow metallic waist binding and a structured fluted skirt.',touch:'Lift a fold and test its heavier, slower return in the wind.'}
]
const el=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T
const list=(selector:string)=>Array.from(document.querySelectorAll<HTMLButtonElement>(selector))
const toggle=(b:HTMLElement,on:boolean)=>b.setAttribute('aria-pressed',String(on))
export interface Preferences{quality:number,limit:number,reduced:boolean}
export function preferences():Preferences{
  const defaults={quality:1,limit:30,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches}
  try{
    const saved=JSON.parse(localStorage.getItem('atelier-v2')??'null')
    if([0,1,2].includes(saved?.quality)&&[30,60].includes(saved?.limit)&&typeof saved?.reduced==='boolean')return saved
  }catch{/* A private session may disable storage. */}
  return defaults
}

export function connect(studio:Studio,w:Wardrobe,options:Preferences,salon:Salon){
  icons()
  const {controls}=w
  const rail=list('#rail button'),cameras=list('[data-view]')
  const dialog=el<HTMLDialogElement>('drawer')
  const study=el<HTMLDialogElement>('study')
  const frame=study.querySelector('iframe')!
  el('return-notes').onclick=()=>study.close()
  frame.addEventListener('load',()=>{
    frame.contentWindow?.addEventListener('keydown',event=>{
      if(event.key==='Escape'){event.preventDefault();study.close()}
    })
  })
  const sheet=el('content')
  const root=document.body
  const active=(n:number)=>rail.forEach((btn,i)=>{
    toggle(btn,n===i)
    btn.toggleAttribute('data-queued',w.queued===i)
  })
  function label(n:number,animate=true){
    const look=looks[n]
    el('sequence').textContent='0'+(n+1)
    el('name').textContent=look.name
    el('cut').textContent=look.cut
    active(n)
    if(animate&&!options.reduced){
      for(const [i,id] of ['name','cut'].entries())el(id).animate(
        [{opacity:0,transform:'translateY(10px)'},{opacity:1,transform:'none'}],
        {duration:700,delay:64*i,fill:'backwards',easing:'cubic-bezier(.18,.65,.15,1)'})
    }
  }
  label(w.current,false)
  const setView=(frame:Framing|'free')=>{
    cameras.forEach(b=>toggle(b,b.dataset.view===frame))
    root.classList.toggle('closeup',frame!=='full')
    root.classList.toggle('free',frame==='free')
    root.classList.toggle('drape',frame==='hem')
  }
  controls.onfocus=setView
  function applyOptions(){
    w.reduced=options.reduced
    controls.reduce(w.reduced)
    salon.motion(w.reduced)
    root.classList.toggle('reduce',w.reduced)
    w.motes.quality(options.quality)
    if(studio.quality!==options.quality)studio.resize(innerWidth,innerHeight,options.quality)
  }
  applyOptions()
  w.onChange=index=>{label(index);root.classList.add('changing')}
  w.onFinish=()=>root.classList.remove('changing','assembling')
  w.onProgress=amount=>el('rail').style.setProperty('--remaining',String(1-amount))
  function choose(index:number){
    w.select(index)
    active(w.next)
  }
  rail.forEach((btn,i)=>btn.onclick=()=>choose(i))
  cameras.forEach(btn=>btn.onclick=()=>controls.select(btn.dataset.view as Framing))
  function display(category:string,title:string,html:string){
    controls.cancel()
    el('category').textContent=category
    el('subject').textContent=title
    sheet.innerHTML=html
    dialog.showModal()
    dialog.scrollTop=0
  }
  function action(text:string,fn:()=>void){
    const btn=document.createElement('button')
    btn.className='action'
    btn.innerHTML=text+icon('arrow')
    btn.onclick=()=>{dialog.close();fn()}
    sheet.append(btn)
  }
  function facts(rows:[string,string][],type=''){
    return '<dl class="'+type+'">'+rows.map(([a,b])=>'<div><dt>'+a+'</dt><dd>'+b+'</dd></div>').join('')+'</dl>'
  }
  el('notes').onclick=()=>{
    const i=w.next,look=looks[i]
    display('Garment notes  /  0'+(i+1),look.name,
      '<img alt="" class="fabric" src="'+rail[i].querySelector('img')!.src+'"><p>'+look.story+'</p>'+
      facts([['Fabric',look.cloth],['Colour',look.colour],['Weight',look.weight+' g/m²']])+
      '<p>'+look.touch+'</p>')
    action('Explore the drape',()=>controls.select('hem'))
    const compare=document.createElement('button')
    compare.textContent='Compare fabrics'
    compare.className='compare'
    compare.setAttribute('aria-haspopup','dialog')
    compare.onclick=()=>{
      if(!frame.hasAttribute('src'))frame.src=studyURL
      study.showModal()
    }
    sheet.append(compare)
  }
  el('guide').onclick=()=>{
    const touch=matchMedia('(pointer:coarse)').matches
    display('Atelier','Studio guide',
      '<p>Choose a fabric swatch to change the look. Each piece assembles around the model, from the neckline to the hem.</p>'+
      facts([
        [icon('breeze')+'Runway','Set a steady wind or send a 2.4-second gust. Tap the arrow beside Wind to reverse the flow.'],
        ['Catwalk','Walk toward the camera, strike a pose and return to the studio stance.'],
        [icon('orbit')+'Turn','Choose Turn or either chevron. Choose Front to face forward again.'],
        [icon('compare')+'Compare','In Runway, choose Compare fabrics to try the same gust on all three hems. Scrub after the gust to inspect a frame.'],
        [icon('orbit')+'Rotate','Drag the space around the model.'+(touch?'':' Hold Alt to rotate from anywhere.')],
        [icon(touch?'pinch':'wheel')+'Zoom',touch?'Pinch with two fingers to move closer.':'Scroll over a detail to move closer. Shift-drag to reframe.'],
        [icon('hand')+'Fabric','Choose Drape and pull the hem. The waist and shoulders are anchored.'+(touch?'':' Brush across a fold for a lighter touch.')],
        [icon('camera')+'Save','Save a still of the current view without the controls.']
      ],'guide')+
      (touch?'<small>Tap Full look to return to the collection.</small>':'<small>Use 1–5 or the arrow keys to switch looks. Shift with ← or → rotates. Press + or − to zoom, R to reset and Esc to close.</small>'))
    action('Return to full look',()=>controls.home())
  }
  el('preferences').onclick=()=>{
    display('Studio','Settings','')
    const controlsList:[string,string, string[],number, (index:number)=>void][]=[
      ['Quality','Changes resolution, shadows and particle count.',['Light','Studio','High'],options.quality,n=>options.quality=n],
      ['Frame limit','A lower limit can reduce power use.',['30 fps','60 fps'],options.limit===30?0:1,n=>options.limit=n?60:30],
      ['Motion','Reduced motion skips assemblies and stops the fan. You can still move fabric and cue a gust or turn.',['Full','Reduced'],options.reduced?1:0,n=>options.reduced=!!n]
    ]
    for(const [title,copy,values,current,update] of controlsList){
      const row=document.createElement('fieldset')
      row.innerHTML='<legend>'+title+'</legend><div class="choices"></div><small>'+copy+'</small>'
      const buttons=values.map((text,index)=>{
        const btn=document.createElement('button')
        btn.textContent=text
        toggle(btn,index===current)
        btn.onclick=()=>{
          buttons.forEach((b,i)=>toggle(b,i===index))
          update(index)
          applyOptions()
          try{localStorage.setItem('atelier-v2',JSON.stringify(options))}catch{}
        }
        row.querySelector('div')!.append(btn)
        return btn
      })
      sheet.append(row)
    }
    const monitor=document.createElement('small')
    monitor.textContent=root.dataset.thermal==='monitored'?
      'Temperature guard active. Rendering pauses at 75 °C and resumes after three readings at or below 68 °C.':
      'Temperature readings are unavailable on this host. The frame limit stays in effect.'
    sheet.append(monitor)
  }
  el('close').onclick=()=>dialog.close()
  dialog.addEventListener('click',e=>{if(e.target===dialog&&e.clientX<dialog.getBoundingClientRect().left)dialog.close()})
  const full=el('expand')
  full.hidden=!document.fullscreenEnabled
  full.onclick=async()=>{
    try{
      if(document.fullscreenElement)await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    }catch{notice('Fullscreen is unavailable in this window')}
  }
  document.addEventListener('fullscreenchange',()=>{
    const on=!!document.fullscreenElement
    full.innerHTML='<i>'+icon(on?'collapse':'expand')+'</i>'
    full.dataset.tip=on?'Exit fullscreen':'Fullscreen'
    full.setAttribute('aria-label',on?'Exit fullscreen':'Enter fullscreen')
  })
  let timer=0
  function notice(text:string){
    clearTimeout(timer)
    el('arrival').textContent=text
    timer=window.setTimeout(()=>el('arrival').textContent='',2100)
  }
  el('photo').onclick=()=>{
    studio.draw()
    const look=looks[w.next].name
    studio.renderer.domElement.toBlob(blob=>{
      if(!blob){notice('Could not save image');return}
      const link=document.createElement('a'),url=URL.createObjectURL(blob)
      link.href=url
      link.download='ATELIER — '+look+'.png'
      link.click()
      window.setTimeout(()=>URL.revokeObjectURL(url),60000)
      notice('Studio image saved')
    },'image/png')
  }
  window.addEventListener('keydown',e=>{
    if(e.defaultPrevented||e.target instanceof HTMLInputElement||salon.study.active||salon.film.active||
      e.altKey||e.ctrlKey||e.metaKey||dialog.open||root.classList.contains('failed'))return
    const key=e.key.toLowerCase()
    if(key==='arrowleft'||key==='arrowright'){
      e.preventDefault()
      const d=key==='arrowleft'?-1:1
      if(e.shiftKey)controls.turn(d*.175)
      else if(!e.repeat)choose(w.selected+d)
    }
    if(key==='+'||key==='=')controls.zoomIn(-1)
    if(key==='-'||key==='_')controls.zoomIn(1)
    if(e.repeat)return
    if(/^[1-5]$/.test(key))choose(+key-1)
    if(key==='g')el('guide').click()
    if(key==='d')controls.select('hem')
    if(key==='r'||key==='escape')controls.home()
  })
  window.addEventListener('resize',()=>{
    studio.resize(innerWidth,innerHeight,salon.study.active?0:options.quality)
    controls.resize()
  })
}
