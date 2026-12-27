import {settledURL,launch} from './browser.mjs'
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
const b=await launch()
try{
  const page=await b.newPage({viewport:{width:1152,height:792}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.goto(settledURL())
  await page.waitForFunction(()=>window.ready)
  await page.waitForTimeout(800)
  const runs=await page.evaluate(async()=>{
    window.freeze(0)
    const {studio:s,wardrobe:w}=window
    const rest=async()=>{
      await new Promise(resolve=>setTimeout(resolve,35))
      if(document.body.dataset.thermal==='cooling')throw Error('Thermal guard active')
    }
    const result=[]
    const zero=new Set(s.actor.children.filter(o=>o.isMesh))
    for(const mesh of zero)if(mesh.geometry.attributes.piece.array.some(n=>n!==0))throw Error(mesh.name)
    const gl=s.renderer.getContext()
    const read=(x=0,y=0,width=gl.drawingBufferWidth,height=gl.drawingBufferHeight)=>{
      const buf=new Uint8Array(width*height*4)
      gl.readPixels(x,y,width,height,gl.RGBA,gl.UNSIGNED_BYTE,buf)
      return buf
    }
    // Screen y 20..147 includes the face, crown, chignon, both earrings and
    // top of the neck. The shoulders of the jacket begin at y 154.
    const face=()=>read(521,644,114,128)
    const changes=(a,b)=>{
      let n=0
      for(let i=0;i<a.length;i+=4){
        if(Math.max(Math.abs(a[i]-b[i]),Math.abs(a[i+1]-b[i+1]),Math.abs(a[i+2]-b[i+2]))>2)n++
      }
      return n
    }
    s.draw()
    const keeper=face()
    for(const [i,index] of [1,2,0,2,1,0].entries()){
      await rest()
      s.draw()
      const from=w.current
      w.motes.quality(i%3)
      const before=read()
      w.select(index)
      const stats={from,index,count:w.motes.object.geometry.instanceCount,head:0,start:0,end:0}
      for(const t of [0,.125,.24,.333,.39,.5,.61,.677,.76,.875,.99999,1]){
        await rest()
        w.elapsed=t*w.duration
        w.update(0)
        s.draw()
        if(!t)stats.start=changes(before,read())
        if(t===1)stats.end=changes(window.finalPixels,read())
        if(t===.99999)window.finalPixels=read()
        // The moving fibres can pass in front of the face. Isolate the
        // underlying rig for the continuity check after drawing the whole pass.
        if(t>0&&t<1&&t!==.99999){
          w.motes.object.visible=false
          await rest()
          s.draw()
          const pixels=face()
          stats.head=Math.max(stats.head,changes(keeper,pixels))
          if(stats.head){
            const rows=[]
            for(let y=0;y<128;y++)if(changes(keeper.subarray(y*456,(y+1)*456),pixels.subarray(y*456,(y+1)*456)))rows.push(147-y)
            if(rows.length)stats.rows=[Math.min(...rows),Math.max(...rows)].join(' to ')
          }
          w.motes.object.visible=true
        }
      }
      result.push(stats)
    }
    return result
  })
  console.table(runs)
  assert.deepEqual(errors,[])
  for(const r of runs){
    assert.equal(r.head,0)
    assert.equal(r.start,0)
    assert.equal(r.end,0)
  }
  const out=process.env.OUT||'.work'
  mkdirSync(out,{recursive:true})
  writeFileSync(out+'/handoff.json',JSON.stringify(runs,null,2)+'\n')
}finally{await b.close()}
