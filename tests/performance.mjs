import {settledURL,launch,renderer} from './browser.mjs'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const width=+(process.env.W||1920),height=+(process.env.H||1080)
const url=settledURL('runway')
const tier=+(process.argv[2]??1)
const b=await launch()
try{
  const p=await b.newPage({viewport:{width,height}})
  const issues=[]
  p.on('pageerror',e=>issues.push(e.message))
  p.on('console',m=>{if(m.type()==='error')issues.push(m.text())})
  if(tier!==1)await p.addInitScript(tier=>localStorage.setItem('atelier-v2',JSON.stringify({quality:tier,limit:30,reduced:false})),tier)
  await p.goto(url)
  await p.waitForFunction(()=>window.ready,null,{timeout:25000})
  const device=await p.evaluate(renderer)
  const base=await p.evaluate(()=>{
    window.times=[]
    const {studio,wardrobe}=window
    let began=0,previous=0
    const update=wardrobe.update.bind(wardrobe)
    wardrobe.update=dt=>{
      began=performance.now()
      update(dt)
    }
    const draw=studio.draw.bind(studio)
    studio.draw=()=>{
      const a=performance.now()
      draw()
      const end=performance.now()
      window.times.push([began,began-previous,a-began,end-a,studio.renderer.info.render.triangles,studio.renderer.info.render.calls])
      previous=began
    }
    return {pixels:[studio.renderer.domElement.width,studio.renderer.domElement.height],particles:wardrobe.motes.object.geometry.instanceCount}
  })
  console.log({device,width,height,tier,...base})
  const thermal=await p.getAttribute('body','data-thermal')
  if(process.platform==='win32')assert.equal(thermal,'monitored')
  const result={device,width,height,tier,thermal,...base,cases:{}}
  const mark=()=>p.evaluate(()=>window.times.length=0)
  async function sample(scenario){
    const data=await p.evaluate(()=>window.times.splice(0))
    const n=data.length
    assert(n>3,'Insufficient frames recorded')
    const avg=c=>+((data.reduce((sum,a)=>sum+a[c],0)/n).toFixed(2))
    const per=(c,q)=>+data.map(a=>a[c]).sort((a,b)=>a-b)[Math.floor(q*(n-1))].toFixed(2)
    const ms=Math.round(data[n-1][0]-data[0][0])
    const stats={ms,fps:+((n-1)*1000/ms).toFixed(2),frameP95ms:per(1,.95),frameMaxMs:per(1,1),updateMeanMs:avg(2),updateP95ms:per(2,.95),drawMeanMs:avg(3),triangles:Math.round(avg(4)),calls:Math.round(avg(5))}
    result.cases[scenario]=stats
    assert(stats.fps<31.8,'30 fps cap failed')
    assert.equal(await p.getAttribute('body','data-thermal'),thermal)
    console.log(scenario,stats)
  }
  await p.waitForTimeout(1000)
  await mark()
  await p.waitForTimeout(1500)
  await sample('Silk in steady wind')
  await p.click('[data-turn="-1"]')
  await p.click('#gust')
  await mark()
  await p.waitForTimeout(2400)
  await sample('Silk gust and turn')
  await p.click('[data-turn="0"]')
  await p.mouse.move(width*.5,height*.74)
  await p.mouse.down()
  await mark()
  for(let i=0;i<32;i++){
    const k=.5-.5*Math.cos(Math.PI*i/32)
    await p.mouse.move(width*.5+k*.1*height,height*(.74-.082*k))
    await p.waitForTimeout(8)
  }
  await p.waitForTimeout(320)
  assert(await p.evaluate(()=>window.look.cloths[0].holding))
  await p.mouse.up()
  await p.waitForTimeout(650)
  await sample('Silk pull and release')
  await p.locator('#rail button').nth(1).click()
  await mark()
  await p.waitForFunction(()=>!window.wardrobe.changing)
  await sample('Silk to wool')
  await p.click('#reverse')
  await p.click('#gust')
  await mark()
  await p.waitForTimeout(2000)
  await sample('Wool reverse gust')
  if(tier===1){
    await p.locator('#rail button').nth(2).click()
    await mark()
    await p.waitForFunction(()=>!window.wardrobe.changing)
    await sample('Wool to denim')
    await p.click('[data-turn="1"]')
    await p.click('#gust')
    await mark()
    await p.waitForTimeout(2400)
    await sample('Denim gust and turn')
  }
  assert.deepEqual(issues,[])
  const dir=process.env.OUT||'.work'
  mkdirSync(dir,{recursive:true})
  writeFileSync(dir+'/performance-'+width+'-'+tier+'.json',JSON.stringify(result,null,2)+'\n')
}finally{await b.close()}
