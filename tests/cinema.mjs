import {launch,renderer,settledURL} from './browser.mjs'
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
const [look='silk',width=1400,height=845,out='ride']=process.argv.slice(2)
mkdirSync('.work/previews',{recursive:true})
const b=await launch()
try{
 const p=await b.newPage({viewport:{width:+width,height:+height}})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 const url=new URL(settledURL(look));url.searchParams.set('runway','')
 await p.goto(url.href)
 await p.waitForFunction(()=>window.ready&&document.querySelector('#loading').hidden)
 const context=await p.evaluate(renderer)
 if(process.platform==='win32')assert.equal(await p.getAttribute('body','data-thermal'),'monitored')
 await p.evaluate(()=>{
   const {studio,wardrobe,salon}=window
   window.samples=[]
   const draw=studio.draw.bind(studio)
   studio.draw=()=>{
     const enter=performance.now()
     draw()
     if(salon.film.active)window.samples.push({
       t:+salon.film.time.toFixed(4),ms:enter,yaw:studio.yaw,
       frame:studio.framing,turn:wardrobe.runway.turn.angles.x,
       hem:wardrobe.responses[wardrobe.current].shift,
       speed:wardrobe.runway.wind.speed,
       thermal:document.body.dataset.thermal
     })
   }
 })
 await p.click('#watch')
 await p.waitForSelector('body.filming')
 const shot=n=>p.screenshot({path:'.work/previews/'+out+n+'.png'})
 for(const t of [1.7,3.4,5.2,6.8,8.4,10.9,12.4,14.25]){
   await p.waitForFunction(t=>window.salon.film.time>=t,t)
   await shot(t)
   if(t===3.4){
     await p.click('#pause-film')
     const frozen=await p.evaluate(()=>window.salon.film.time)
     await p.waitForTimeout(280)
     assert.equal(await p.evaluate(()=>window.salon.film.time),frozen)
     await p.click('#pause-film')
   }
 }
 await p.waitForSelector('body:not(.filming)')
 const samples=await p.evaluate(()=>window.samples)
 const peak=k=>Math.max(...samples.map(row=>row[k]))
 const result={context,look,width:+width,height:+height,frames:samples.length,peak:peak('hem'),speed:peak('speed'),turn:peak('turn'),
   elapsed:(samples.at(-1).ms-samples[0].ms)/1000,errors}
 console.log(result)
 assert(!samples.some(row=>row.thermal==='cooling'))
 assert(result.frames>150&&result.frames<457)
 assert(result.peak>4&&result.speed>5.9&&result.turn>.45)
 assert.equal(errors.length,0)
 writeFileSync('.work/previews/'+out+'.json',JSON.stringify({result,samples},null,2))
}finally{await b.close()}
