// Local Windows preview only. Read-only, no remote telemetry or files.
// The public fallback is served on hosts that cannot read native sensors.
import {spawn} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {createInterface} from 'node:readline'

export class ThermalLatch {
  paused=false
  coolSamples=0
  constructor(limit=75,resume=68){
    this.limit=limit
    this.resume=resume
  }
  sample(celsius){
    if(!Number.isFinite(celsius))return this.paused
    if(celsius>=this.limit)this.paused=true
    this.coolSamples=this.paused&&celsius<=this.resume?this.coolSamples+1:0
    if(this.coolSamples>=3){this.paused=false;this.coolSamples=0}
    return this.paused
  }
}

export function thermalService(){
  const latch=new ThermalLatch()
  let child,stopTimer,unsupported=process.platform!=='win32',last=0
  let pending=[]
  const history=[]
  function state(){
    const stale=!!last&&Date.now()-last>7500
    return {monitored:!!last&&!unsupported,paused:latch.paused||stale}
  }
  function notify(){
    const data=state()
    for(const resolve of pending)resolve(data)
    pending=[]
  }
  function stop(){
    clearTimeout(stopTimer)
    if(child){
      const c=child
      child=undefined
      c.kill()
    }
    last=0
    notify()
  }
  function start(){
    if(unsupported||child)return
    const file=fileURLToPath(new URL('./thermals.ps1',import.meta.url))
    const c=spawn('powershell.exe',['-NoLogo','-NonInteractive','-NoProfile','-File',file,'-Watch'],
      {stdio:['ignore','pipe','ignore'],windowsHide:true})
    child=c
    function failed(){
      if(child!==c)return
      unsupported=true
      stop()
    }
    c.on('error',failed)
    c.on('exit',failed)
    createInterface({input:c.stdout}).on('line',s=>{
      if(child!==c)return
      let data
      try{data=JSON.parse(s)}catch{return}
      if(!Array.isArray(data)||!data.length){failed();return}
      last=Date.now()
      const values=data.map(d=>d*.1)
      const peak=Math.max(...values)
      latch.sample(peak)
      history.push({ms:last,readings:values.map(t=>+t.toFixed(1)),paused:latch.paused})
      if(history.length>300)history.shift()
      notify()
    })
  }
  function read(){
    start()
    clearTimeout(stopTimer)
    stopTimer=setTimeout(stop,9000)
    stopTimer.unref()
    if(last||unsupported)return Promise.resolve(state())
    return new Promise(resolve=>{
      pending.push(resolve)
      const failsafe=setTimeout(()=>{if(pending.includes(resolve))notify()},4500)
      failsafe.unref()
    })
  }
  function middleware(req,res,next){
    if(req.url.split('?')[0]!=='/cooling.json'||req.method!=='GET'){next();return}
    read().then(data=>{
      res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'})
      res.end(JSON.stringify(data))
    })
  }
  return {middleware,read,stop,history}
}
export function thermalPlugin(){
  function install(server){
    const guard=thermalService()
    server.httpServer?.once('close',guard.stop)
    server.middlewares.use(guard.middleware)
  }
  return {name:'atelier-local-cooling',configureServer:install,configurePreviewServer:install}
}
