// Project each moving train vertex using the production lens, without a GPU.
import {Matrix4,PerspectiveCamera,Vector3} from 'three'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {Studio} from '../src/studio.ts'
import {Controls} from '../src/controls.ts'
import {Runway} from '../src/runway.ts'
import {cuts,applyFit} from '../src/collection.ts'
import {figure} from './intersections.ts'
import {posePoint} from './world.ts'

Object.assign(globalThis,{document:{querySelector:()=>null},window:{addEventListener(){}}})
const looks=cuts.map(f=>f(figure.body))
const fit=readFileSync('public/fit.bin')
applyFit(looks,fit.buffer.slice(fit.byteOffset,fit.byteOffset+fit.length) as ArrayBuffer)
const silk=looks[0],panel=silk.cloths[0].panel
const sizes=[[390,844],[360,800],[320,720],[320,568],[430,932],[768,1024],[1440,900]]
const eyes=[.175,Math.PI/2,Math.PI,-Math.PI/2,-.8,.8,2.36,-2.36]
const canvas={style:{},addEventListener(){}}
const stats:any[]=[]
const v=new Vector3()
let seen=0
const verbose=process.argv.includes('--all')
for(const side of [0,1,-1])for(const sign of [1,-1]){
  const runway=new Runway()
  for(const c of silk.cloths)c.restore()
  if(sign<0)runway.wind.direct(Math.PI)
  for(let i=0;i<75;i++)runway.wind.advance(1/90)
  runway.wind.gust()
  runway.turn.to(side)
  const cases=sizes.flatMap(([width,height])=>eyes.map(yaw=>{
    const studio={
      width,height,camera:new PerspectiveCamera(22,width/height,.018,20),renderer:{domElement:canvas},
      cove:{uniforms:{uInv:{value:new Matrix4()}}},place:Studio.prototype.place,
      yaw:0,tilt:0,aim:.9,targetX:0,targetZ:.02,framing:2,offset:0
    } as unknown as Studio
    const control=new Controls(studio,silk.cloths,panel,runway.turn,runway.wind)
    control.turn(yaw-.175)
    control.update(1,true)
    return {width,height,yaw,studio,control,left:1,right:0,bottom:0,top:1,offset:0,rate:0}
  }))
  const attr=panel.object.geometry.attributes.position
  const points=Array.from({length:panel.columns},()=>new Vector3())
  for(let j=0;j<96;j++){
    for(const {control} of cases)control.update(1/30)
    runway.update(1/30,[silk])
    points.forEach((p,i)=>posePoint(p.fromBufferAttribute(attr,attr.count-1-i),runway.turn))
    for(const row of cases){
      const s=row.studio
      s.place()
      const c=s.camera
      for(const p of points){
        v.copy(p).project(c)
        row.left=Math.min(row.left,.5+.5*v.x)
        row.right=Math.max(row.right,.5+.5*v.x)
        row.bottom=Math.max(row.bottom,.5-.5*v.y)
      }
      row.top=Math.min(row.top,.5-.5*posePoint(v.set(0,1.812,.052),runway.turn).project(c).y)
      if(j)row.rate=Math.max(row.rate,Math.abs(s.offset-row.offset))
      row.offset=s.offset
      seen++
    }
  }
  const simple=cases.map(({studio,control,offset,...row})=>({...row,side,sign,edge:Math.min(row.left,1-row.right)}))
  stats.push(...simple)
  console.log('side',side,'sign',sign,'edge, 390 front',simple[0].edge.toFixed(3),'worst',simple.sort((a,b)=>a.edge-b.edge)[0].edge.toFixed(3))
}
const rows=sizes.map(([width,height])=>{
  const here=stats.filter(r=>r.width===width&&r.height===height)
  const front=here.filter(r=>r.yaw===.175)
  const worst=here.sort((a,b)=>a.edge-b.edge)[0]
  return {width,height,frontMin:Math.min(...front.map(r=>r.edge)),orbitMin:worst.edge,
    worstYaw:worst.yaw,left:Math.min(...here.map(r=>r.left)),right:Math.max(...here.map(r=>r.right)),
    top:Math.min(...here.map(r=>r.top)),bottom:Math.max(...here.map(r=>r.bottom)),rate:Math.max(...here.map(r=>r.rate))}
})
const format=(a:any)=>JSON.parse(JSON.stringify(a,(k,v)=>typeof v==='number'?+v.toFixed(4):v))
console.table(format(rows))
if(verbose)console.table(format(stats.filter(s=>s.width===390)))
console.log(seen,'projected poses')
if(process.env.OUT){
  mkdirSync(process.env.OUT,{recursive:true})
  writeFileSync(process.env.OUT+'/air-frame.json',JSON.stringify({seen,rows:format(rows),cases:format(stats)},null,2)+'\n')
}
for(const row of rows){
  assert(row.left>.01&&row.right<.99&&row.top>.01&&row.bottom<1)
  assert(row.rate<.025)
}
