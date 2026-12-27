import {check,figure} from './intersections.ts'
import {createDenim} from '../src/denim.ts'
import {createWool} from '../src/wool.ts'
import {createSilk} from '../src/silk.ts'
import {Vector3} from 'three'
import {Cloth} from '../src/cloth.ts'
import assert from 'node:assert/strict'

export function displacement(a:ArrayLike<number>,b:ArrayLike<number>) {
  let d=0,k=0
  for(let i=0;i<a.length;i+=3){
    const r=(a[i]-b[i])**2+(a[i+1]-b[i+1])**2+(a[i+2]-b[i+2])**2
    if(r>d){d=r;k=i}
    assert(Number.isFinite(r))
  }
  return {mm:Math.round(10000*Math.sqrt(d))/10,k}
}
export function simulate(cloth:Cloth){
  const totals=[]
  let cost=0
  const p=cloth.panel.object.geometry.attributes.position
  const frame=(n:number)=>{
    const t=performance.now()
    for(let i=0;i<n;i++){
      cloth.update(1/30)
      cloth.project()
    }
    cost+=(performance.now()-t)
    for(let id=0;id<cloth.count;id++){
      if(cloth.invMass[id]!==0)continue
      for(let a=0;a<3;a++)assert.equal(cloth.current[3*id+a],cloth.initial[3*id+a],'A pinned point drifted')
    }
    const hits=check(cloth.panel.object,true)
    let trim=0
    for(let seam of cloth.panel.seams)trim+=check(seam.object,true)
    totals.push(hits+trim)
  }
  console.log(cloth.panel.object.name,cloth.count,cloth.constraints)
  frame(60)
  let rest=p.array.slice(),i=0
  console.log('initial gravity offset',displacement(rest,cloth.panel.rest))
  for(let [u,v] of (cloth.options.fitted?[[.48,.51],[.53,.72],[.155,.76]]:[[.51,.65],[.23,.82],[.61,.39],[.38,.28],[.82,.76],[.51,.95]])){
    const index=Math.round(v*cloth.panel.rows)*(cloth.panel.columns+1)+Math.round(u*cloth.panel.columns)
    const grab=new Vector3().fromBufferAttribute(p,index)
    assert(cloth.hold(grab))
    const norm=new Vector3(grab.x,0,grab.z).normalize()
    cloth.move(new Vector3(i%2?.23:-.21,.17,i%3===0?-.11:.13),norm)
    frame(5);frame(10)
    const peak=displacement(rest,p.array)
    const pull=new Vector3().fromBufferAttribute(p,index).distanceTo(grab)*1000
    cloth.release()
    frame(5)
    const release=displacement(rest,p.array)
    frame(65)
    const settled=displacement(rest,p.array)
    console.log({u,v,peak:peak.mm,pull:Math.round(pull),release:release.mm,settled:settled.mm})
    assert(peak.mm>1.5&&peak.mm<328,'Unbounded or inactive panel')
    assert(settled.mm<Math.max(11,peak.mm*.15),'Did not settle')
    i++
    rest=p.array.slice()
  }
  console.log('CPU ms/30fps update',cost/(60+i*85),'intersections',totals.join(','))
  if(totals.some(n=>n))process.exitCode=1
}
if(process.argv[1].endsWith('physics.ts')){
  const look=(process.argv.includes('denim')?createDenim:process.argv.includes('wool')?createWool:createSilk)(figure.body)
  for(const cloth of look.cloths)simulate(cloth)
}
