// Measure the browser interaction. The test reframes the camera, then uses
// only real pointer events to deform the cloth. All times are wall clock.
import {settledURL,launch,renderer} from './browser.mjs'
import {mkdirSync,writeFileSync} from 'node:fs'
import sharp from 'sharp'
import assert from 'node:assert/strict'
import {setTimeout as delay} from 'node:timers/promises'
const width=660,height=720
const output=process.env.OUT||'docs/checks/motion'
const url=settledURL()
const configs=[
  {name:'silk',panel:0,u:.518,v:.817},
  {name:'wool',panel:0,u:.521,v:.806},
  {name:'denim',panel:1,u:.516,v:.818}
]
const dx=92,dy=-74,holdMs=1600
const b=await launch()
mkdirSync(output,{recursive:true})
try{
  const p=await b.newPage({viewport:{width,height}})
  const cdp=await p.context().newCDPSession(p)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await p.addInitScript(()=>localStorage.setItem('atelier-v2',JSON.stringify({quality:1,limit:30,reduced:false})))
  await p.goto(url)
  await p.waitForFunction(()=>window.ready)
  await p.addStyleTag({content:'#interface,#loading,#pointer:not(.pull){display:none!important}'})
  await p.waitForTimeout(850)
  const results={device:await p.evaluate(renderer),viewport:[width,height],mmPerPixel:1,request:[dx,-dy],holdMs,runs:[]}
  for(const [index,cfg] of configs.entries()){
    const {name}=cfg
    const [x,y]=await p.evaluate(({cfg,index})=>{
      const {studio:s,controls:k,wardrobe:w}=window
      w.reduced=true
      w.select(index)
      w.reduced=false
      const cloth=w.look.cloths[cfg.panel],panel=cloth.panel
      const point=panel.object.geometry.attributes.position
      const id=Math.round(cfg.v*panel.rows)*(panel.columns+1)+Math.round(panel.columns*cfg.u)
      const start=point.array.slice()
      const center=s.camera.position.clone().fromBufferAttribute(point,id)
      // Use the exact same camera scale in every panel, independent of the
      // automatic train framing used by the full-look lens.
      Object.assign(k,{free:true,focusOffset:0,panning:0,yaw:0,tilt:0,frame:.72,aim:center.y+.078,center:center.z})
      k.update(0,true)
      s.targetX=center.x+.064
      s.draw()
      center.project(s.camera)
      const records=[]
      let t0=0,release=0
      const canvas=s.renderer.domElement
      const path=[]
      const track=e=>{
        if(t0&&!release&&e.isTrusted)path.push([Math.round(performance.now()-t0),e.clientX,e.clientY])
      }
      canvas.addEventListener('pointerdown',e=>{t0=performance.now();track(e)},{once:true})
      canvas.addEventListener('pointermove',track)
      canvas.addEventListener('pointerup',e=>{track(e);release=performance.now();canvas.removeEventListener('pointermove',track)},{once:true})
      window.measure={
        check:()=>cloth.holding,
        run:()=>{
          if(!t0)return
          let moved=0,max=0
          const a=point.array
          for(let i=0;i<a.length;i+=3){
            const d=(a[i]-start[i])**2+(a[i+1]-start[i+1])**2+(a[i+2]-start[i+2])**2
            if(d>25e-6)moved++
            max=Math.max(max,d)
          }
          const xyz=[0,1,2].map(i=>1000*(a[3*id+i]-start[3*id+i]))
          records.push({t:performance.now()-t0,held:cloth.holding,moved,max:1000*Math.sqrt(max),shift:Math.hypot(...xyz),xyz})
        },
        report:()=>({id,release:release-t0,records,count:point.count,path})
      }
      if(!index){
        const draw=s.draw.bind(s)
        s.draw=()=>{draw();window.measure.run()}
      }
      return [(center.x+1)*innerWidth/2,(1-center.y)*innerHeight/2]
    },{cfg,index})
    const frames={}
    const capture=async phase=>{
      const {data}=await cdp.send('Page.captureScreenshot',{format:'png',fromSurface:true,optimizeForSpeed:true})
      frames[phase]=Buffer.from(data,'base64')
    }
    await p.mouse.move(x,y)
    await p.waitForTimeout(200)
    await capture('rest')
    await p.mouse.down()
    const start=performance.now()
    assert(await p.evaluate(()=>window.measure.check()),name+' did not catch')
    for(let i=1;i<=20;i++){
      const next=start+i*29
      const f=.5-.5*Math.cos(Math.PI*i/20)
      await delay(Math.max(0,next-performance.now()))
      await p.mouse.move(x+dx*f,y+dy*f)
    }
    console.log('Pointer travel',Math.round(performance.now()-start),'ms')
    await Promise.all([
      delay(Math.max(0,start+990-performance.now())).then(()=>capture('held')),
      delay(Math.max(0,start+holdMs-performance.now())).then(()=>p.mouse.up())
    ])
    await p.waitForTimeout(3420)
    await capture('settled')
    const {id,count,records,release,path}=await p.evaluate(()=>window.measure.report())
    assert.equal(Math.round(path.at(-1)[1]-path[0][1]),dx)
    assert.equal(Math.round(path.at(-1)[2]-path[0][2]),dy)
    // Compression happens outside the experiment and cannot delay the release.
    for(const [key,png] of Object.entries(frames)){
      await sharp(png).webp({quality:93}).toFile(output+'/'+name+'-'+key+'.webp')
    }
    const held=records.filter(v=>v.held).at(-1)
    const free=records.filter(v=>!v.held&&v.t>=release)
    const end=free.at(-1).xyz
    const distance=a=>Math.hypot(...a.map((x,i)=>x-end[i]))
    const hit=free.findLastIndex(v=>distance(v.xyz)>2)
    assert(held&&held.shift>20&&held.moved>100&&hit>=0)
    assert(hit+1<free.length)
    const settle=free[hit+1].t-release
    assert(settle<3100)
    const rnd=n=>Math.round(n*100)/100
    const run={...cfg,vertex:id,totalVertices:count,x:rnd(x),y:rnd(y),heldForMs:rnd(release),
      heldMm:rnd(held.shift),moved5mm:held.moved,peakHeldMm:rnd(held.max),
      settledAtMs:rnd(settle),residualMm:rnd(free.at(-1).shift)}
    console.log(run)
    results.runs.push({...run,path,trace:free.map(v=>[rnd(v.t-release),rnd(v.shift),rnd(distance(v.xyz))])})
  }
  assert.deepEqual(errors,[])
  writeFileSync(output+'/readings.json',JSON.stringify(results,null,2)+'\n')
}finally{await b.close()}
