// CPU-only. The page grants up to two frames of work per message, and grants
// none while hidden, paused or above the thermal limit. No renderer or timer
// runs here. Work is bounded to the four exposed shells in the comparison.
import {Body,type Sections} from './body'
import {applyFit,originalCuts} from './collection'
import type {Look} from './couture'
import {Response} from './response'
import {Runway} from './runway'
import type {Sample} from './study'

type Request={init?:{sections:Sections,fit:ArrayBuffer},reset?:boolean,steps?:number}
const port=self as unknown as {
  onmessage:(event:MessageEvent<Request>)=>void
  postMessage:(reply:'ready'|Sample,transfer?:Transferable[])=>void
}
let clock:Runway
let looks:Look[]=[]
let meters:Response[]=[]
port.onmessage=({data})=>{
  if(data.init){
    const body=new Body(data.init.sections)
    looks=originalCuts.map(cut=>cut(body))
    applyFit(looks,data.init.fit)
    meters=looks.map(l=>new Response(l))
  }else if(data.reset){
    for(const l of looks)for(const c of l.cloths)c.restore()
    for(const m of meters)m.clear()
  }
  if(data.init||data.reset){
    clock=new Runway()
    clock.wind.gust()
    port.postMessage('ready')
    return
  }
  for(let i=0;i<Math.min(2,data.steps??0);i++){
    const start=performance.now()
    clock.update(1/30,looks,true)
    // Exact rim positions are sufficient to measure the response. The page
    // binds the full-resolution surfaces and joins once per display frame.
    const nodes=looks.flatMap(l=>l.cloths.filter(c=>!c.options.fitted).map(c=>c.current.slice()))
    const travel=meters.map(m=>m.read())
    port.postMessage({nodes,travel,metresPerSecond:clock.wind.speed,ticks:clock.ticks,
      cpuMs:performance.now()-start},nodes.map(a=>a.buffer))
  }
}
