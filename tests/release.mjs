// Inspect the first frames after releasing a moving silk patch on the actual
// browser display clock. Collect CPU intervals separately from solver motion.
import {launch,settledURL,renderer} from './browser.mjs'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const b=await launch()
try{
 const p=await b.newPage({viewport:{width:1920,height:1080}})
 const film=process.argv.includes('--film')
 const timestamps=[]
 const cdp=await p.context().newCDPSession(p)
 cdp.on('Page.screencastFrame',({metadata,sessionId})=>{
   cdp.send('Page.screencastFrameAck',{sessionId}).catch(()=>{})
   timestamps.push(metadata.timestamp)
 })
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto(settledURL('runway'))
 await p.waitForSelector('body.ready')
 if(process.platform==='win32')assert.equal(await p.getAttribute('body','data-thermal'),'monitored')
 const device=await p.evaluate(renderer)
 if(film){
   await p.click('#watch')
   await p.waitForTimeout(7430)
   await p.click('#stop-film')
   await p.waitForTimeout(1190)
 }
 if(process.argv.includes('--capture')){
   await cdp.send('Page.startScreencast',{format:'jpeg',quality:90,maxWidth:1920,maxHeight:1080,everyNthFrame:1})
 }
 await p.locator('#force').focus()
 await p.keyboard.press('Home')
 if(!film)await p.waitForFunction(()=>!window.wardrobe.runway.wind.speed)
 else await p.waitForTimeout(370)
 await p.click('[data-view="hem"]')
 await p.waitForTimeout(685)
 await p.evaluate(()=>{
   const {studio:s,wardrobe:w,controls:k}=window,c=w.look.cloths[0]
   const report=window.report={log:[],release:[],inputs:[],long:[],origin:performance.timeOrigin}
   const now=()=>performance.now(),d=v=>Math.round(v*100)/100
   new PerformanceObserver(list=>{for(const e of list.getEntries())report.long.push([e.startTime,e.duration])}).observe({type:'longtask'})
   document.addEventListener('pointerup',e=>{if(e.target.id==='studio')report.release.push(now())})
   document.addEventListener('pointerdown',e=>{if(e.target.id==='studio')report.inputs.push({x:e.clientX,y:e.clientY,trusted:e.isTrusted})})
   const counters={}
   const time=(name,obj,fn)=>{
     const work=obj[fn].bind(obj)
     obj[fn]=(...args)=>{const t=now();const result=work(...args);counters[name]=(counters[name]||0)+now()-t;return result}
   }
   for(const [name,obj,fn] of [['controls',k,'update'],['pick',k,'pickLocal'],['simulation',c,'tick'],['binding',c,'project'],['curvature',c,'creaseMemory']])time(name,obj,fn)
   time('pointerUp',c,'release')
   const draw=s.draw.bind(s),update=w.update.bind(w)
   let start=0,prev=0
   w.update=dt=>{start=now();update(dt)}
   s.draw=()=>{
     const t=now();draw()
     const times={t:d(start),dt:d(start-prev),cpu:d(t-start),draw:d(now()-t),mm:d(w.responses[0].shift),held:c.holding}
     for(const key of Object.keys(counters)){times[key]=d(counters[key]);counters[key]=0}
     report.log.push(times);prev=start
   }
 })
 for(let i=0;i<2;i++){
   await p.mouse.move(967,713)
   await p.waitForTimeout(145)
   await p.mouse.down()
   for(let n=1;n<=27;n++){
     const x=.5-.5*Math.cos(n*Math.PI/27)
     await p.mouse.move(967+202*x,713-139*x)
     await p.waitForTimeout(14)
   }
   await p.waitForTimeout(335)
   assert(await p.evaluate(()=>window.look.cloths[0].holding))
   await p.mouse.up()
   await p.waitForTimeout(1380)
 }
 const {log,release,inputs,long,origin}=await p.evaluate(()=>window.report)
 if(timestamps.length)await cdp.send('Page.stopScreencast')
 const stamps=timestamps.map(t=>t*1000-origin)
 const gaps=stamps.flatMap((t,i)=>t-stamps[i-1]>70?[[Math.round(t),Math.round(t-stamps[i-1])]]:[])
 const windows=release.map(t=>log.filter(row=>row.t>t-120&&row.t<t+800))
 for(const rows of windows){
   const j=rows.findIndex(r=>!r.held)
   console.table(rows.slice(Math.max(0,j-1),j+6))
   assert(j>0&&rows[j-1].mm>70&&rows.at(-1).mm<26)
 }
 console.log({device,long,release,errors,gaps})
 assert.deepEqual(errors,[])
 assert.equal(release.length,2)
 assert(inputs.every(e=>e.trusted))
 const out=process.env.OUT||'.work/results'
 mkdirSync(out,{recursive:true})
 writeFileSync(out+'/recoil.json',JSON.stringify({device,release,inputs,long,windows,gaps},null,2)+'\n')
}finally{await b.close()}
