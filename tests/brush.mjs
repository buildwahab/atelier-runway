// Exercise two real pointer paths. Read positions before the pose shader so
// model breathing or camera motion cannot produce a false positive.
import {settledURL,launch} from './browser.mjs'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const b=await launch()
try{
  const p=await b.newPage({viewport:{width:1100,height:800},reducedMotion:'no-preference'})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await p.goto(settledURL())
  await p.waitForFunction(()=>window.ready&&document.querySelector('#loading').hidden)
  await p.evaluate(()=>{
    const cloth=window.look.cloths[0]
    const v=cloth.panel.object.geometry.attributes.position
    const source=window.wardrobe.samples[0].positions.array.slice()
    const target=window.wardrobe.samples[1].positions.array.slice()
    const original=v.array.slice()
    const delta=(a,b)=>{
      let peak=0,moved=0
      for(let i=0;i<a.length;i+=3){
        const d=(a[i]-b[i])**2+(a[i+1]-b[i+1])**2+(a[i+2]-b[i+2])**2
        if(d>.000025)moved++
        peak=Math.max(peak,d)
      }
      return {maxMm:Math.round(Math.sqrt(peak)*1e5)/100,over5mm:moved}
    }
    window.readCut=()=>({...delta(original,v.array),held:cloth.holding})
    window.readFibres=()=>{
      const {motes}=window.wardrobe
      const {sourcePoint,targetPoint}=motes.object.geometry.attributes
      return {from:delta(source,sourcePoint.array),to:delta(target,targetPoint.array),
        visible:motes.object.visible,renderedInstances:motes.object.geometry.instanceCount,
        sampledPositions:sourcePoint.count}
    }
  })
  const read=()=>p.evaluate(()=>window.readCut())
  const initial=await read()
  await p.mouse.move(488,590)
  await p.waitForTimeout(80)
  await p.mouse.move(605,568,{steps:11})
  await p.waitForTimeout(68)
  const brushed=await read()
  assert(!brushed.held&&brushed.maxMm>1,'Hover did not displace the silk')
  await p.waitForTimeout(2600)
  const rested=await read()
  assert(rested.maxMm<Math.max(1.6,brushed.maxMm*.12),'Brush impulse did not settle')
  await p.mouse.move(550,595)
  await p.mouse.down()
  await p.mouse.move(649,509,{steps:12})
  await p.waitForTimeout(184)
  const pulled=await read()
  assert(pulled.held&&pulled.maxMm>48)
  await p.keyboard.press('2')
  await p.mouse.up()
  const transition=await p.evaluate(()=>window.readFibres())
  assert(transition.visible&&transition.from.over5mm>200)
  assert(transition.from.maxMm>pulled.maxMm*.74)
  assert.equal(transition.to.maxMm,0)
  await p.waitForFunction(()=>!window.wardrobe.changing)
  const after=await read()
  assert(!after.held&&after.maxMm<.01)
  assert.deepEqual(errors,[])
  const results={initial,brushed,rested,pulled,transition,after}
  console.log(results)
  const dir=process.env.OUT||'.work'
  mkdirSync(dir,{recursive:true})
  writeFileSync(dir+'/brush.json',JSON.stringify(results,null,2)+'\n')
}finally{await b.close()}
