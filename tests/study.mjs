import {launch,renderer,settledURL} from './browser.mjs'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const [width=1520,height=920,name='study']=process.argv.slice(2)
const fallback=process.argv.includes('--main')
const out='.work/previews/'+name
mkdirSync('.work/previews',{recursive:true})
const b=await launch()
try{
 const p=await b.newPage({viewport:{width:+width,height:+height}})
 if(fallback)await p.addInitScript(()=>Object.defineProperty(window,'Worker',{value:undefined,configurable:true}))
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await p.goto(settledURL('runway'))
 await p.waitForSelector('body.ready',{timeout:20000})
 if(process.platform==='win32')assert.equal(await p.getAttribute('body','data-thermal'),'monitored')
 const shot=async n=>p.screenshot({path:out+n+'.png'})
 await p.waitForTimeout(740)
 await shot('Home')
 if(await p.locator('#air-menu').isVisible()){
  await p.click('#air-menu');await p.waitForTimeout(410);await shot('Panel')
 }
 const context=await p.evaluate(renderer)
 await p.evaluate(()=>{
   const {studio}=window
   const draw=studio.compare.bind(studio)
   window.stamps=[]
   studio.compare=(...args)=>{const t=performance.now();draw(...args);window.stamps.push([t,performance.now()-t])}
 })
 await p.locator('.air-compare:visible').first().click()
 await p.waitForSelector('body.comparing')
 const list=await p.evaluate(()=>{
   const geometries=[]
   window.studio.actor.traverse(m=>{
     if(!m.isMesh)return
     const p=m.geometry.attributes.position
     if(p.count<2000)return
     let low=9,high=-9
     for(let i=0;i<p.count;i++){low=Math.min(low,p.getY(i));high=Math.max(high,p.getY(i))}
     geometries.push([m.name,p.count,...[low,high].map(x=>+x.toFixed(3))])
   })
   return geometries
 })
 if(process.env.LIST)console.log(list)
 await p.waitForFunction(()=>window.salon.study.index>=21)
 await shot('InMotion')
 await p.waitForSelector('#again:enabled',{timeout:21000})
 await p.waitForFunction(()=>document.getElementById('time').value==='120')
 const log=await p.evaluate(()=>{
   const {measures,points,inWorker}=window.salon.study
   const costs=measures.slice(1).map(d=>d.cpuMs)
  const frames=window.stamps
  return {
    viewport:[innerWidth,innerHeight],
    ticks:measures.at(-1).ticks,inWorker,
    samplesPerCurve:[...document.querySelectorAll('.track path')].map(path=>path.getAttribute('d').split('L').length),
    peak:window.wardrobe.responses.map(g=>+g.peak.toFixed(3)),points,
    frames:frames.length,
    travel:measures.map(m=>m.travel.map(k=>+k.toFixed(3))),
    speed:measures.map(m=>+m.metresPerSecond.toFixed(5)),
    activeTime:frames.at(-1)[0]-frames[1][0],
    physicsMs:costs.reduce((a,b)=>a+b,0)/costs.length,
    physicsP95:costs.sort((a,b)=>a-b)[Math.floor(costs.length*.95)],
    drawMs:frames.reduce((s,r)=>s+r[1],0)/frames.length
  }
 })
 console.log({...log,travel:log.travel.at(-1),speed:Math.max(...log.speed),context})
 assert.equal(log.ticks,360)
 assert.equal(Math.max(...log.speed),6)
 assert.equal(log.inWorker,!fallback)
 assert.deepEqual(log.samplesPerCurve,[121,121,121])
 const [s,w,d]=log.peak
 assert(s>1.38*w&&w>1.6*d&&d>6)
 assert(log.travel.at(-1).every(v=>v<3))
 await shot('Settled')
 await p.click('#at-peak')
 await p.waitForFunction(()=>window.salon.study.index===window.salon.study.points[0])
 const projected=await p.evaluate(()=>{
   const {measures}=window.salon.study
   return [...document.querySelectorAll('.track path')].map((path,i)=>{
     const pairs=path.getAttribute('d').slice(1).split('L').map(str=>str.split(' ').map(Number))
     return Math.max(...pairs.map(([t,y],idx)=>Math.abs(250-y-measures[t].travel[i])+Math.abs(t-idx)))
   })
 })
 assert(projected.every(mm=>mm<.0051),'Curves differ from measured positions '+projected)
 await shot('Peak')
 const result=await p.evaluate(()=>{
   const {study}=window.salon
   return {mm:window.wardrobe.responses.map(r=>r.read()),reference:study.measures[study.index].travel}
 })
 assert.deepEqual(result.mm,result.reference,'Scrubbing mutated a recorded shape')
 if(process.argv.includes('--sizes')){
   const layouts=[]
   for(const [w,h] of [[320,568],[360,740],[390,844],[430,932],[568,320],[667,375],[844,390],[704,878],[768,1024],[1024,768],[1280,720],[1366,768],[1536,864],[+width,+height]]){
     await p.setViewportSize({width:w,height:h})
     await p.waitForFunction(()=>window.studio.width===innerWidth&&!window.salon.study.dirty)
     await p.waitForTimeout(110)
     const report=await p.evaluate(()=>{
       const area=document.querySelector('#gust-study')
       const conflicts=[]
       const windowBoxes=[...document.querySelectorAll('.aperture')].map(el=>el.getBoundingClientRect())
       const used=[...area.querySelectorAll('button,input,.aperture,.track,h2,h3,.readings span,.lab-name span,.study-title p,#instant,#legend')]
         .filter(a=>a.offsetWidth>0)
       for(const a of used){
         const r=a.getBoundingClientRect()
         const name=a.id||a.className||a.textContent
         if(r.y<-.5||r.x<-.5||r.bottom>innerHeight+.5||r.right>innerWidth+.5)conflicts.push('Offscreen '+name)
         for(const b of used){
           if(b===a)continue
           const q=b.getBoundingClientRect()
           if(Math.min(r.right,q.right)-Math.max(r.x,q.x)>1.2&&Math.min(r.bottom,q.bottom)-Math.max(r.y,q.y)>1.2)
             conflicts.push('Overlap '+name+' with '+(b.id||b.className||b.textContent))
         }
       }
       const windows=windowBoxes.map(r=>[Math.round(r.width),Math.round(r.height)])
       if(windows.some(([x,y])=>x<80||y<65))conflicts.push('Insufficient room for the drape')
       return {width:innerWidth,height:innerHeight,windows,conflicts}
     })
     layouts.push(report)
     if(report.conflicts.length||[320,568,667,768,1366].includes(w))await shot('Layout'+w)
   }
   log.layouts=layouts
   console.log('Study layout conflicts',layouts.filter(item=>item.conflicts.length))
   assert(layouts.every(item=>!item.conflicts.length))
 }
 await p.locator('#time').focus()
 await p.keyboard.press('Home')
 await p.waitForFunction(()=>window.salon.study.index===0)
 await shot('Rest')
 await p.keyboard.press('End')
 await p.waitForFunction(()=>window.salon.study.index===120)
 await p.click('#end-study')
 await p.waitForSelector('body:not(.comparing)')
 await p.waitForTimeout(400)
 await shot('Back')
 if(errors.length)console.log(errors)
 assert.equal(errors.length,0)
 writeFileSync(out+'.json',JSON.stringify({...log,context},null,2))
 if(process.env.OUT){
  mkdirSync(process.env.OUT,{recursive:true})
  writeFileSync(process.env.OUT+'/study'+(fallback?'-main':'')+'.json',JSON.stringify({...log,context},null,2)+'\n')
 }
}finally{await b.close()}
