import {settledURL,launch,renderer} from './browser.mjs'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const b=await launch()
const dest=process.env.OUT||'.work/looks'
const width=+(process.env.W||1200),height=+(process.env.H||920)
const url=settledURL()
mkdirSync(dest,{recursive:true})
try{
  const p=await b.newPage({viewport:{width,height}})
  p.on('pageerror',e=>console.log('Page',e.message,e.stack))
  p.on('console',m=>{if(['error','warning'].includes(m.type()))console.log(m.text().slice(0,1000))})
  await p.goto(url)
  await p.waitForFunction(()=>window.ready,null,{timeout:20000})
  console.log(await p.evaluate(renderer))
  await p.evaluate(()=>{
    window.marks=[]
    const orig=window.studio.draw.bind(window.studio)
    window.studio.draw=()=>{window.marks.push(performance.now());return orig()}
  })
  await p.waitForTimeout(2700)
  const [x,y]=await p.evaluate(()=>{
    const c=window.look.cloths[0]
    const {object,columns,rows}=c.panel
    const p=object.geometry.attributes.position
    const id=Math.round(.64*rows)*(columns+1)+Math.round(columns*.494)
    const camera=window.studio.camera
    const v=camera.position.clone().fromBufferAttribute(p,id).project(camera)
    window.grabbed={id,p,start:p.array.slice(),c}
    return [(v.x+1)*innerWidth/2,(1-v.y)*innerHeight/2]
  })
  const metrics=()=>p.evaluate(()=>{
    const {p,id,start,c}=window.grabbed
    let max=0,moved=0
    for(let i=0;i<p.array.length;i+=3){
      let d=Math.hypot(...[0,1,2].map(a=>p.array[i+a]-start[i+a]))
      if(d>.005)moved++
      max=Math.max(d,max)
    }
    const stamps=window.marks.splice(0)
    return {pull_mm:+(1000*Math.hypot(...[0,1,2].map(a=>p.array[3*id+a]-start[3*id+a]))).toFixed(2),moved,holding:c.holding,peak_mm:+(max*1000).toFixed(1),frames:stamps.length,fps:Math.round((stamps.length-1)*1000/(stamps.at(-1)-stamps[0]))}
  })
  async function frame(name){
    const stats=await metrics()
    console.log(name,stats)
    await p.screenshot({path:dest+'/'+name+'.png'})
    return stats
  }
  const results={}
  await p.mouse.move(x,y)
  results.before=await frame('before')
  await p.mouse.down()
  for(let i=1;i<=25;i++){
    const f=1-Math.cos(i*Math.PI/50)
    await p.mouse.move(x+height*.126*f,y-height*.094*f)
    await p.waitForTimeout(14)
  }
  await p.waitForTimeout(290)
  results.pull=await frame('pull')
  await p.mouse.up()
  await p.waitForTimeout(117)
  results.released=await frame('released')
  await p.waitForTimeout(2950)
  results.rested=await frame('rested')
  writeFileSync(dest+'/pull.json',JSON.stringify(results,null,2))
  assert(results.pull.holding&&results.pull.pull_mm>45)
  assert(results.rested.peak_mm<results.pull.peak_mm*.13)
}finally{await b.close()}
