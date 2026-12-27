// A real browser pointer must still find a hem after the cloth and its body
// proxies turn in world space. Only the measurements read internal arrays.
import {settledURL,launch,renderer} from './browser.mjs'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const out=process.env.OUT||'.work/results'
mkdirSync(out,{recursive:true})
mkdirSync('.work/previews',{recursive:true})
const b=await launch()
try{
 const p=await b.newPage({viewport:{width:1536,height:882}})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await p.goto(settledURL('runway'))
 await p.waitForFunction(()=>window.ready&&document.getElementById('loading').hidden)
 const device=await p.evaluate(renderer)
 const thermal=await p.getAttribute('body','data-thermal')
 if(process.platform==='win32')assert.equal(thermal,'monitored')
 const snap=async s=>p.screenshot({path:'.work/previews/scene-'+s+'.png'})
 const status=()=>p.evaluate(()=>{
   const {runway:r,responses,current}=window.wardrobe
   return {heading:r.wind.heading,speed:r.wind.speed,yaw:r.turn.angles.x,shift:responses[current].shift,dx:responses[current].downwind,ticks:r.ticks}
 })
 const result={device,thermal}
 const wait=async n=>p.waitForTimeout(n)
 await p.locator('#force').focus()
 await p.keyboard.press('Home')
 await p.waitForFunction(()=>!window.wardrobe.runway.wind.speed)
 await p.keyboard.press('End')
 await p.waitForFunction(()=>window.wardrobe.runway.wind.speed>=4.95)
 result.right=await status()
 assert(result.right.dx>30)
 await p.click('#reverse')
 await wait(1340)
 result.left=await status()
 assert(result.left.dx< -30)
 await snap('reversed')
 await p.click('#reverse')
 await p.locator('#force').focus()
 await p.keyboard.press('Home')
 await p.locator('[data-turn="-1"]').click()
 await p.waitForFunction(()=>!window.wardrobe.runway.turn.moving)
 result.turned=await status()
 assert(result.turned.yaw<-.69)
 await p.mouse.move(1495,644)
 await wait(775)
 await snap('turned')
 const [x,y]=await p.evaluate(()=>{
   const {studio,wardrobe:w}=window
   const c=w.look.cloths[0],pos=c.panel.object.geometry.attributes.position
   const k=Math.round(c.panel.rows*.82)*(1+c.panel.columns)+Math.round(c.panel.columns*.635)
   const pt=studio.camera.position.clone().fromBufferAttribute(pos,k)
   const world=w.runway.turn.point(pt)
   world.project(studio.camera)
   window.rest=pos.array.slice()
   return [innerWidth*(.5+.5*world.x),innerHeight*(.5-.5*world.y)]
 })
 const measure=()=>p.evaluate(()=>{
   const c=window.wardrobe.look.cloths[0],p=c.panel.object.geometry.attributes.position.array
   let peak=0,count=0
   for(let j=0;j<p.length;j+=3){
     const d=(p[j]-rest[j])**2+(p[j+1]-rest[j+1])**2+(p[j+2]-rest[j+2])**2
     peak=Math.max(peak,d)
     if(d>.005**2)count++
   }
   return {held:c.holding,mm:+(Math.sqrt(peak)*1000).toFixed(3),over5mm:count}
 })
 await p.mouse.move(x,y)
 await wait(100)
 await p.mouse.down()
 await p.mouse.move(x+101,y-69,{steps:16})
 await wait(180)
 result.pull=await measure()
 await snap('lift')
 await p.mouse.up()
 await wait(2500)
 result.released=await measure()
 console.log(result)
 assert(result.pull.held&&result.pull.mm>60&&result.pull.over5mm>400)
 assert(!result.released.held&&result.released.mm<7)
 await p.click('#gust')
 await p.waitForFunction(()=>window.wardrobe.runway.wind.speed>5.9)
 await wait(192)
 await snap('gust')
 const before=await status()
 await p.keyboard.press('2')
 await p.waitForSelector('body.changing')
 await wait(1400);await snap('flight')
 const moving=await status()
 assert.equal(before.yaw,moving.yaw)
 await p.waitForSelector('body:not(.changing)')
 await wait(200)
 await snap('wool')
 await p.locator('[data-turn="0"]').click()
 await p.click('#studio-tab')
 await p.waitForFunction(()=>window.wardrobe.runway.turn.neutral)
 assert.equal((await status()).speed,0)
 await p.click('#runway-tab')
 await p.click('#preferences')
 assert.equal(await p.locator('button:has-text("30 fps")').getAttribute('aria-pressed'),'true')
 await p.click('#close')
 result.final=await status()
 result.errors=errors
 assert.deepEqual(errors,[])
 writeFileSync(out+'/runway.json',JSON.stringify(result,null,2)+'\n')
}finally{await b.close()}
