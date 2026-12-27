import {Studio} from './studio'
import {loadBody} from './body'
import {idle} from './materials'
import {Salon} from './salon'
import {createFace} from './face'
import {Wardrobe} from './wardrobe'
import {createHair} from './hair'
import {createShoes} from './shoes'
import {connect,preferences} from './interface'

const splash=document.querySelector<HTMLElement>('#loading')!
const panel=document.querySelector<HTMLElement>('main')!
const canvas=document.querySelector<HTMLCanvasElement>('#studio')!
const study=document.querySelector<HTMLDialogElement>('#study')!
// A single introduction per tab. Direct links can always opt in or out.
function introduce(params:URLSearchParams){
  if(params.has('still'))return false
  let first=true
  try{
    first=sessionStorage.getItem('atelier-introduced-ii')!=='yes'
    sessionStorage.setItem('atelier-introduced-ii','yes')
  }catch{/* Private browsing may disable storage. */}
  return first||params.has('reveal')
}
function fail(message:string){
  splash.hidden=false
  panel.inert=true
  document.body.classList.remove('ready')
  document.body.classList.add('failed')
  splash.querySelector('span')!.textContent=message
  splash.querySelector<HTMLElement>('.thread')!.hidden=true
  const retry=document.querySelector<HTMLButtonElement>('#retry')!
  retry.hidden=false
  retry.onclick=()=>location.reload()
}

async function open(){
  performance.mark('atelier-start')
  const cooling=document.querySelector<HTMLDivElement>('#cooling')!
  let hot=false,monitored=false
  let onHeat=()=>{}
  const check=async()=>{
    if(document.hidden)return
    try{
      const reply=await fetch(import.meta.env.BASE_URL+'cooling.json',{cache:'no-store',signal:AbortSignal.timeout(6000)})
      if(!reply.ok)throw new Error('Temperature check failed')
      const status=await reply.json()
      monitored=monitored||!!status.monitored
      hot=!!status.paused||(monitored&&!status.monitored)
    }catch{if(monitored)hot=true}
    document.body.dataset.thermal=hot?'cooling':monitored?'monitored':'unavailable'
    cooling.hidden=!hot
    if(hot)onHeat()
  }
  await check()
  if(monitored||hot){
    const poll=async()=>{await check();setTimeout(poll,2000)}
    setTimeout(poll,2000)
  }
  const waitForCooling=async()=>{
    while(hot)await new Promise(resolve=>setTimeout(resolve,500))
  }
  await waitForCooling()
  if(!canvas.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'high-performance'})){
    fail('The studio needs WebGL 2. Enable hardware acceleration or open in a recent browser.')
    return
  }
  const studio=new Studio(canvas)
  const options=preferences()
  const assets=Promise.all([
    loadBody(),fetch(import.meta.env.BASE_URL+'fit.bin').then(response=>{
      if(!response.ok)throw Error('Unable to load resting shapes')
      return response.arrayBuffer()
    })
  ])
  studio.prepareLight()
  const [figure,fit]=await assets
  await waitForCooling()
  performance.mark('atelier-assets')
  createFace(studio.actor,figure)
  // Submit the skin, eyes and metal programs while generating the other cuts.
  studio.renderer.compile(studio.actor,studio.camera,studio.scene)
  createHair(studio.actor,figure)
  createShoes(studio.actor,figure)
  studio.resize(innerWidth,innerHeight,options.quality)
  const params=new URLSearchParams(location.search)
  const initial=params.has('opaline')?4:params.has('nocturne')?3:params.has('denim')?2:params.has('wool')?1:0
  performance.mark('atelier-model')
  const wardrobe=new Wardrobe(studio,figure,fit,initial)
  wardrobe.reduced=options.reduced
  performance.mark('atelier-cuts')
  const salon=new Salon(studio,wardrobe,params)
  connect(studio,wardrobe,options,salon)
  await Promise.all([wardrobe.prepare(),document.fonts.ready])
  await waitForCooling()
  performance.mark('atelier-shaders')
  idle(0,0)
  studio.draw()
  let paused=false,last=0,next=0,time=0,scheduled=0
  onHeat=()=>{wardrobe.controls.cancel();panel.inert=true}
  const loop=(ms:number)=>{
    if(paused||document.hidden)return
    scheduled=requestAnimationFrame(loop)
    // The full-window comparison contains real captures. Suspend all 3D work
    // while it covers the scene, then resume without a jump in simulation time.
    if(study.open||hot){last=next=0;return}
    if(panel.inert&&!salon.study.active&&!salon.film.active)panel.inert=false
    if(ms<next-.65)return
    const interval=1000/(salon.study.active?30:options.limit)
    const dt=last?Math.min(1/15,(ms-last)*.001):0
    next=next>0&&next>ms-interval?next+interval:ms+interval
    last=ms
    if(salon.study.active){salon.study.update(dt);return}
    if(salon.film.paused)return
    time+=dt
    wardrobe.update(dt)
    salon.update(dt)
    idle(time,options.reduced?0:1)
    studio.draw()
  }
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){
      cancelAnimationFrame(scheduled)
      wardrobe.controls.cancel()
      paused=true
    }else if(paused){
      if(monitored)hot=true
      check().finally(()=>{
        if(!document.hidden&&paused){
          paused=false;last=next=0
          scheduled=requestAnimationFrame(loop)
        }
      })
    }
  })
  canvas.addEventListener('webglcontextlost',()=>{
    paused=true
    fail('The graphics connection was interrupted. Reload the studio to continue.')
  })
  if(!options.reduced&&introduce(params)){
    document.body.classList.add('assembling')
    wardrobe.reveal()
    wardrobe.update(0)
    studio.draw()
  }
  if(import.meta.env.DEV){
    Object.assign(window,{studio,wardrobe,controls:wardrobe.controls,figure,idle,salon,ready:true,
      freeze:(blink:number)=>{paused=true;idle(blink?2.81:0,blink)}})
    Object.defineProperty(window,'look',{get:()=>wardrobe.look,configurable:true})
  }
  panel.inert=false
  performance.mark('atelier-ready')
  document.body.classList.add('ready')
  setTimeout(()=>{if(!document.body.classList.contains('failed'))splash.hidden=true},680)
  scheduled=requestAnimationFrame(loop)
}
open().catch(error=>{
  console.error(error)
  fail('The collection could not load. Check that the studio files are available and try again.')
})
