import {Vector3} from 'three'
import assert from 'node:assert/strict'
import {Gait,walkPeriod,walkTravelTime} from '../src/gait.ts'
import pivots from '../src/rig-joints.json'
const V=(a:number[])=>new Vector3(...a)
const g=new Gait();g.start();let lengthError=0,stanceError=0
const stance=[undefined,undefined] as (number|undefined)[]
for(let i=0;i<665;i++){
 g.advance(1/90);const phase=g.age/walkPeriod
 for(const [side,key] of (['r','l'] as const).entries()){
   const j=pivots[key],a=1+3*side,b=7+3*side
   const sh=V(j.shoulder).applyMatrix4(g.bones[a]),el=V(j.elbow).applyMatrix4(g.bones[a]),wr=V(j.wrist).applyMatrix4(g.bones[a+1])
   const hip=V(j.hip).applyMatrix4(g.bones[b]),kn=V(j.knee).applyMatrix4(g.bones[b]),ank=V(j.ankle).applyMatrix4(g.bones[b+1])
   for(const [rest,newLen] of [[V(j.shoulder).distanceTo(V(j.elbow)),sh.distanceTo(el)],[V(j.elbow).distanceTo(V(j.wrist)),el.distanceTo(wr)],[V(j.hip).distanceTo(V(j.knee)),hip.distanceTo(kn)],[V(j.knee).distanceTo(V(j.ankle)),kn.distanceTo(ank)]])lengthError=Math.max(lengthError,Math.abs(rest-newLen))
   const p=(phase+(side?.5:0))%1,worldZ=ank.z+g.body.x
   if(p<.59&&g.age>.4&&g.age<walkTravelTime-.36){if(stance[side]===undefined)stance[side]=worldZ;stanceError=Math.max(stanceError,Math.abs(worldZ-stance[side]!))}else stance[side]=undefined
 }
}
console.log('Bone length maximum error',lengthError*1000,'mm; world stance drift',stanceError*1000,'mm');assert(lengthError<.0005);assert(stanceError<.03)
