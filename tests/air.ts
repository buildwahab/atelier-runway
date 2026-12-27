import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {Mesh,Vector3} from 'three'
import {Runway} from '../src/runway.ts'
import {cuts,applyFit} from '../src/collection.ts'
import {figure} from './intersections.ts'
import {checkFolds} from './folds.ts'
import {posePoint,worldCheck} from './world.ts'
import {Response} from '../src/response.ts'
import {Separation} from '../src/separation.ts'
import {maxFlow} from '../src/wind.ts'
import {turnAngle} from '../src/turn.ts'

const looks=cuts.map(f=>f(figure.body))
const fit=readFileSync('public/fit.bin')
applyFit(looks,fit.buffer.slice(fit.byteOffset,fit.byteOffset+fit.length) as ArrayBuffer)
const loose=looks.flatMap(l=>l.cloths.filter(c=>!c.options.fitted))
const meter=looks.map(l=>new Response(l))
const thorough=process.argv.includes('--full')
const stats={checks:0,meshes:0,skinAndShoes:0,foldSamples:0,folds:0,maxPinError:0,maxAngle:0,maxStep:0,corrections:0,proxyPairs:0}
const results:unknown[]=[]
const round=(n:number)=>+n.toFixed(3)
const marks=[12,18,24,30,36,43,53,72,100,119]
const v=new Vector3()
function run(test:string,side=0,heading=0,mode='gust'){
  for(const c of loose)c.restore()
  for(const m of meter)m.clear()
  const r=new Runway()
  r.wind.direct(heading)
  if(heading)for(let i=0;i<70;i++)r.wind.advance(1/90)
  r.turn.to(side)
  if(mode==='gust')r.wind.gust()
  if(mode==='switch')r.wind.set(5)
  const before=loose.map(c=>c.current.slice())
  const travel:number[][]=[]
  let maxSpeed=0,peakDrift=0,headingCheck=0
  const folds:number[][]=[]
  let contacts=0
  const frames=mode==='switch'?321:mode==='turn'?201:180
  for(let j=1;j<=frames;j++){
    if(mode==='switch'){
      if(j===59){r.turn.to(-side);r.wind.direct(Math.PI)}
      if(j===87)r.wind.gust()
      if(j===102){
        for(const c of loose){
          const id=Math.floor(c.count*.88)
          assert(c.hold(v.fromArray(c.current,3*id)))
          c.move(new Vector3(-.081,.079,.029),new Vector3(0,0,1))
        }
      }
      if(j===122)for(const c of loose)c.release()
      if(j===178){r.turn.to(0);r.wind.stop()}
    }
    const detailed=marks.includes(j)||mode==='switch'&&[62,84,99,114,128,148,163,180,213,247,306].includes(j)
    r.update(1/30,looks)
    maxSpeed=Math.max(maxSpeed,r.wind.speed)
    stats.maxAngle=Math.max(stats.maxAngle,Math.abs(r.turn.angles.x))
    assert(Math.abs(r.turn.angles.x)<=turnAngle+.000001)
    travel.push(meter.map(m=>round(m.read())))
    peakDrift=Math.max(peakDrift,Math.abs(meter[0].downwind))
    if(j===25)headingCheck=meter[0].downwind
    for(const [k,c] of loose.entries()){
      const p=c.current
      for(let i=0;i<p.length;i+=3){
        const dx=p[i]-before[k][i],dy=p[i+1]-before[k][i+1],dz=p[i+2]-before[k][i+2]
        const step=dx*dx+dy*dy+dz*dz
        assert(Number.isFinite(step))
        stats.maxStep=Math.max(stats.maxStep,Math.sqrt(step))
        if(c.invMass[i/3]===0&&j%4===0){
          v.fromArray(c.initial,i)
          posePoint(v,r.turn)
          const err=Math.hypot(p[i]-v.x,p[i+1]-v.y,p[i+2]-v.z)
          stats.maxPinError=Math.max(stats.maxPinError,err)
        }
      }
      before[k].set(p)
    }
    if(detailed){
      const check=worldCheck(r.turn,j/30)
      stats.checks++
      for(const l of looks){
        if(thorough||[24,119,163].includes(j)){
          l.group.traverse(m=>{if(m instanceof Mesh){contacts+=check(m);stats.meshes++}})
        }else{
          for(const c of l.cloths)if(!c.options.fitted){
            contacts+=check(c.panel.object);stats.meshes++
            for(const seam of c.panel.seams){contacts+=check(seam.object);stats.meshes++}
          }
        }
      }
      if(thorough||[24,30,114,163].includes(j)){
        for(const [k,c] of loose.entries()){
          if(!thorough&&k!==0&&test!=='shared')continue
          const {hits,mm}=checkFolds(c.panel)
          stats.foldSamples++
          stats.folds+=hits
          if(hits)folds.push([j,k,hits,mm])
        }
      }
    }
  }
  const peak=meter.map(m=>round(m.peak))
  const final=meter.map(m=>round(m.shift))
  stats.skinAndShoes+=contacts
  const item={test,ticks:r.ticks,maxSpeed,peak,final,peakDrift:round(peakDrift),contacts,folds}
  console.log(JSON.stringify(item))
  results.push({...item,travel})
  if(test==='shared'){
    assert.equal(maxSpeed,maxFlow)
    assert(peak[0]>peak[1]*1.45&&peak[1]>peak[2]*1.45&&peak[2]>8)
    assert(headingCheck>40)
    assert(final.every(v=>v<1.5))
    assert.equal(r.ticks,frames*3)
  }
  if(test==='reverse')assert(headingCheck< -40)
  if(mode==='turn')assert(peak[0]>9&&peak[0]<70)
  assert(Math.max(...peak)<340)
  if(!side)assert(Math.max(...final)<4)
}
run('shared')
run('reverse',0,Math.PI)
run('left',-1)
run('right',1,Math.PI)
run('turn',1,0,'turn')
run('reversal & grab',-1,0,'switch')
if(thorough){
  run('front',0,Math.PI*.5)
  run('back',0,-Math.PI*.5)
  run('crosswind',-1,Math.PI*.31)
}
// Exact coincidence. One fixed corner, two non-neighbours and a wrapped seam.
const synthetic=new Separation(4,12,.02),w=new Float32Array(12).fill(1)
const rest=Float32Array.from({length:36},(_,i)=>i%3===0?i/30:0)
const points=rest.slice()
points[30]=points[0];w[0]=0
for(let i=0;i<6;i++)synthetic.solve(points,rest,w)
assert.equal(points[0],0)
assert(points[30]>.01999&&synthetic.contacts>0)
stats.corrections=loose[0].gores!.corrections
stats.proxyPairs=loose.reduce((s,c)=>s+(c.separation?.contacts??0),0)
console.log(stats)
if(process.env.OUT){
  mkdirSync(process.env.OUT,{recursive:true})
  writeFileSync(process.env.OUT+'/wind.json',JSON.stringify({thorough,stats,results},null,2)+'\n')
}
assert.equal(stats.skinAndShoes,0)
assert.equal(stats.folds,0)
assert(stats.maxPinError<.00002&&stats.maxStep<.164)
assert(stats.corrections>0)
