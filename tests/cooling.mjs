import {launch,settledURL,renderer} from './browser.mjs'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const b=await launch()
try{
  const p=await b.newPage({viewport:{width:1080,height:720}})
  let injected=false
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.route('**/cooling.json',async route=>{
    const response=await route.fetch()
    const real=await response.json()
    // Only add a pause. A native hardware warning always takes precedence.
    await route.fulfill({response,json:{...real,paused:real.paused||injected}})
  })
  await p.goto(settledURL('runway'))
  await p.waitForSelector('body.ready')
  const adapter=await p.evaluate(renderer)
  const native=await p.getAttribute('body','data-thermal')
  if(process.platform==='win32')assert.equal(native,'monitored')
  if(native==='monitored'){
    await p.evaluate(()=>{
      const {studio}=window
      window.drawCount=0
      const draw=studio.draw.bind(studio)
      studio.draw=()=>{window.drawCount++;draw()}
    })
    const state=()=>p.evaluate(()=>({ticks:window.wardrobe.runway.ticks,draws:window.drawCount}))
    await p.waitForFunction(()=>window.drawCount>=7)
    injected=true
    await p.waitForSelector('body[data-thermal=cooling] #cooling:visible',{timeout:6500})
    const hot=await state()
    await p.waitForTimeout(730)
    const held=await state()
    assert.deepEqual(hot,held)
    injected=false
    await p.waitForSelector('body[data-thermal=monitored]',{timeout:30000})
    await p.waitForTimeout(400)
    const resumed=await state()
    assert(resumed.draws>held.draws+2&&resumed.ticks>held.ticks+4)
    assert.deepEqual(errors,[])
    const log={adapter,native,test:'Injected pause OR native thermal latch',hot,held,resumed}
    console.log(log)
    const out=process.env.OUT||'.work/results'
    mkdirSync(out,{recursive:true})
    writeFileSync(out+'/cooling.json',JSON.stringify(log,null,2)+'\n')
  }
}finally{await b.close()}
