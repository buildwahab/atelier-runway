// Deliberately change both the input direction and the display cadence in the
// middle of a pull. All motion is computed by the same solver as the studio.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Vector3,Mesh} from 'three'
import {check,figure} from './intersections.ts'
import {checkShoes} from './footwear.ts'
import {cuts,applyFit} from '../src/collection.ts'
import {displacement} from './physics.ts'
import {random} from '../src/geometry.ts'

const looks=cuts.map(cut=>cut(figure.body))
const bin=readFileSync('public/fit.bin')
applyFit(looks,bin.buffer.slice(bin.byteOffset,bin.byteOffset+bin.length) as ArrayBuffer)
const rng=random(Number(process.argv[2]||100042))
let snapshots=0,intersections=0,gestures=0
const cadence=[1/144,1/60,1/30,.46,1/60,1/24,1/60,1/90,1/50,1/15,1/30,1/60]
for(const look of looks){
  look.group.traverse(obj=>{if(obj instanceof Mesh)intersections+=check(obj,true)})
  for(const cloth of look.cloths){
    const {panel}=cloth,geometry=panel.object.geometry
    const p=geometry.attributes.position,rest=p.array.slice()
    const initial=cloth.current.slice()
    const inspect=()=>{
      snapshots++
      const n=check(panel.object,true)+checkShoes(panel.object,true)
      let trim=0
      for(const piece of panel.seams)trim+=check(piece.object,true)+checkShoes(piece.object,true)
      if(n+trim)console.log(panel.object.name,'gesture',gestures,'snapshot',snapshots,'contacts',n+trim)
      intersections+=n+trim
      for(let j=0;j<cloth.count;j++)if(!cloth.invMass[j]){
        for(let k=0;k<3;k++)assert.equal(cloth.current[j*3+k],initial[j*3+k])
      }
      for(const v of geometry.attributes.normal.array)assert(Number.isFinite(v))
      const shift=displacement(rest,p.array)
      if(process.env.CONTACT_DETAIL&&(shift.mm>259||n||trim)){
        const start=shift.k
        console.log('delta',shift.mm,'at',start/3,Array.from(rest.slice(start,start+3)).map(v=>Math.round(1000*v)),'to',Array.from(p.array.slice(start,start+3)).map(v=>Math.round(1000*v)))
      }
      return shift.mm
    }
    let peak=0
    for(let n=0;n<5;n++){
      const id=Math.round((.49+.485*rng())*panel.rows)*(1+panel.columns)+Math.round(rng()*panel.columns)
      const point=new Vector3().fromBufferAttribute(p,id)
      // An anchored area is allowed to pass the user's drag to orbit.
      if(!cloth.hold(point))continue
      gestures++
      const facing=new Vector3(point.x,0,point.z).normalize()
      for(let i=0;i<cadence.length;i++){
        const theta=i*.67+n*2.45
        cloth.move(new Vector3(.52*Math.sin(theta),.35*Math.cos(i*.39),.57*Math.cos(theta)),facing)
        cloth.update(cadence[i])
        if(i===3||i===11){
          cloth.project()
          peak=Math.max(peak,inspect())
        }
      }
      cloth.release()
      for(let i=0;i<7;i++)cloth.update(cadence[i])
      cloth.project()
      peak=Math.max(peak,inspect())
    }
    for(let i=0;i<130;i++)cloth.update(1/30)
    cloth.project()
    const after=inspect()
    if(process.env.CONTACT_DETAIL&&after>1.5){
      const k=displacement(rest,p.array).k
      console.log('residual',after,'at',k/3,Array.from(rest.slice(k,k+3)).map(v=>Math.round(1000*v)),'to',Array.from(p.array.slice(k,k+3)).map(v=>Math.round(1000*v)))
    }
    console.log(panel.object.name,'peak',peak,'mm, settled',after,'mm')
    if(!(peak>0&&peak<328&&after<8))process.exitCode=1
  }
}
console.log(gestures,'pulls,',snapshots,'states,',intersections,'intersections')
assert.equal(intersections,0)
