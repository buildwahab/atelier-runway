import {launch,settledURL} from './browser.mjs'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const b=await launch()
const out=process.env.OUT||'.work'
mkdirSync(out,{recursive:true})
try{
  const p=await b.newPage({viewport:{width:1440,height:900}})
  await p.goto(settledURL())
  await p.waitForFunction(()=>window.ready)
  await p.evaluate(()=>window.freeze(0))
  const results=[]
  for(const [width,height] of [[1440,900],[1024,768],[800,810],[768,1024],[390,844],[320,568],[844,390]]){
    await p.setViewportSize({width,height})
    await p.waitForFunction(()=>window.studio.width===innerWidth)
    const stats=await p.evaluate(()=>{
      const {controls:k,studio:s,look:w}=window
      const skirt=w.cloths[0].panel,positions=skirt.object.geometry.attributes.position
      const v=s.camera.position.clone()
      const bounds={left:1,right:0,bottom:0,top:1,lowest:10}
      const cx=()=>document.getElementById('caption').getBoundingClientRect()
      const limit=k.compact?cx().top/innerHeight:1
      for(const tilt of [-.226,.022,.14,.29,.37]){
        for(let a=0;a<36;a++){
          k.home(true)
          k.yaw=a*Math.PI/18
          k.tilt=tilt
          k.update(1,true)
          s.place()
          bounds.lowest=Math.min(bounds.lowest,s.camera.position.y)
          function point(p){
            p.project(s.camera)
            bounds.bottom=Math.max(bounds.bottom,.5-.5*p.y)
            bounds.top=Math.min(bounds.top,.5-.5*p.y)
            bounds.left=Math.min(bounds.left,.5+.5*p.x)
            bounds.right=Math.max(bounds.right,.5+.5*p.x)
          }
          for(let i=positions.count-skirt.columns-1;i<positions.count;i++)point(v.fromBufferAttribute(positions,i))
          for(let i=0;i<10;i++){
            point(v.set(.065*Math.sin(i*.6283),1.805,.05+.066*Math.cos(i*.6283)))
          }
        }
      }
      return Object.fromEntries(Object.entries({...bounds,limit}).map(([k,v])=>[k,+v.toFixed(4)]))
    })
    results.push({width,height,...stats})
  }
  console.table(results)
  writeFileSync(out+'/framing.json',JSON.stringify(results,null,2)+'\n')
  for(const row of results){
    assert(row.bottom<row.limit-.005&&row.left>.006&&row.right<.994&&row.top>.008)
    assert(row.lowest>.025)
  }
}finally{await b.close()}
