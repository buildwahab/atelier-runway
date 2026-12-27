// Short live WebGL inspection. Lock breathing and the blink for repeatable
// comparison of pixels at different angles. No part of the film uses this test.
import {launch,settledURL} from './browser.mjs'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import sharp from 'sharp'
const b=await launch()
const dst=process.env.OUT||'.work/gallery'
const hashes={}
mkdirSync(dst,{recursive:true})
try{
  const errors=[]
  const p=await b.newPage({viewport:{width:1650,height:990},deviceScaleFactor:1,reducedMotion:'no-preference'})
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await p.goto(settledURL())
  await p.waitForFunction(()=>window.ready&&document.querySelector('#loading').hidden)
  const mark=await p.evaluate(()=>Object.fromEntries(performance.getEntriesByType('mark').filter(e=>e.name.startsWith('atelier-')).map(e=>[e.name,Math.round(e.startTime)])))
  console.log(mark)
  const capture=async name=>{
    const buf=await p.screenshot()
    const hash=createHash('sha256').update(buf).digest('hex')
    hashes[name]=hash
    console.log(name,hash.slice(0,12))
    if(!process.argv.includes('--check'))await sharp(buf).webp({quality:94}).toFile(dst+'/'+name+'.webp')
  }
  await p.evaluate(()=>{
    window.freeze(0)
    window.studio.draw()
  })
  await capture('studio')
  await p.addStyleTag({content:'#interface,#loading,#pointer{display:none!important}'})
  await p.setViewportSize({width:810,height:990})
  await p.waitForTimeout(125)
  const shots=[
    ['face',0,1.636,.454,.59,.028,.061],
    ['profile',0,1.629,.482,-1.66,.023,.042],
    ['sillage',0,.907,2.046,-.265,.037,.012],
    ['back',0,.85,2.217,-2.805,.057,.002],
    ['contour',1,.91,2.061,.276,.027,.012],
    ['lapels',1,1.234,.662,-.27,.142,.096],
    ['rivet',2,.91,2.068,-.404,.043,.012],
    ['seam',2,.968,.523,1.06,.092,.087,.04],
    ['waist',2,1.115,.587,.333,.05,.083]
  ]
  for(const [name,i,aim,framing,yaw,tilt,targetZ,targetX=0] of shots){
    await p.evaluate(data=>{
      const {wardrobe,studio}=window
      if(document.body.dataset.thermal==='cooling')throw Error('Thermal guard active')
      wardrobe.reduced=true
      wardrobe.select(data.i)
      Object.assign(studio,data)
      studio.draw()
    },{i,aim,framing,yaw,tilt,targetZ,targetX,offset:0})
    await capture(name)
  }
  assert.deepEqual(errors,[])
  if(process.argv.includes('--check')){
    assert.deepEqual(hashes,JSON.parse(readFileSync(dst+'/hashes.json')))
    console.log('All views identical')
  }else writeFileSync(dst+'/hashes.json',JSON.stringify(hashes,null,2)+'\n')
}finally{await b.close()}
