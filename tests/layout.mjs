import {settledURL,launch,renderer} from './browser.mjs'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const b=await launch()
const dest=process.env.OUT||'.work/looks'
mkdirSync(dest,{recursive:true})
try{
  const p=await b.newPage({viewport:{width:1440,height:900}})
  const issues=[]
  p.on('pageerror',e=>{console.log('Error',e);issues.push(e.message)})
  p.on('console',m=>{if(['warning','error'].includes(m.type())){console.log(m.text().slice(0,3500));if(m.type()==='error')issues.push(m.text())}})
  p.on('framenavigated',frame=>console.log('open',frame.url()))
  p.on('requestfailed',r=>issues.push(r.url()+' '+r.failure().errorText))
  const start=performance.now()
  await p.goto(settledURL())
  await p.waitForSelector('.ready',{timeout:24000})
  console.log(await p.evaluate(renderer),Math.round(performance.now()-start),'ms to ready')
  await p.waitForTimeout(750)
  for(const shot of process.argv.slice(2)){
    const [w,h,mode='']=shot.split('x')
    if(w&&h)await p.setViewportSize({width:+w,height:+h})
    if(mode==='hem'||mode==='detail'||mode==='portrait'||mode==='full')await p.locator('[data-view="'+mode+'"]').click()
    else if(mode==='compare'){
      await p.locator('#notes').click()
      await p.locator('.compare').click()
      await p.frameLocator('#study iframe').locator('h1').waitFor()
    }else if(mode)await p.locator('#'+mode).click()
    await p.waitForTimeout(mode?1020:340)
    await p.screenshot({path:dest+'/view'+shot+'.png'})
    if(await p.locator('#study').isVisible())await p.locator('#return-notes').click()
    if(await p.locator('#drawer').isVisible())await p.keyboard.press('Escape')
  }
  assert.deepEqual(issues,[])
}finally{await b.close()}
