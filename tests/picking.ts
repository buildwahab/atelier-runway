// Compare every nearest point with the Three.js reference on the original
// triangle data, then deform the four wind-exposed panels and repeat.
import {Mesh,Raycaster,Vector3} from 'three'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {figure} from './intersections.ts'
import {pickSurface} from '../src/picking.ts'
import {Runway} from '../src/runway.ts'
import {cuts,applyFit} from '../src/collection.ts'
import {random} from '../src/geometry.ts'

const random01=random(2773)
const body=new Mesh(figure.geometry)
const looks=cuts.map(f=>f(figure.body))
const fit=readFileSync('public/fit.bin')
applyFit(looks,fit.buffer.slice(fit.byteOffset,fit.byteOffset+fit.byteLength) as ArrayBuffer)
const cast=new Raycaster()
let count=0,matched=0,missed=0,worst=0
function compare(mesh:Mesh){
  mesh.updateWorldMatrix(true,false)
  mesh.geometry.computeBoundingSphere()
  const p=mesh.geometry.attributes.position
  for(let k=0;k<48;k++){
    const target=new Vector3().fromBufferAttribute(p,Math.floor(random01()*p.count))
    target.applyMatrix4(mesh.matrixWorld)
    const yaw=random01()*Math.PI*2
    const start=new Vector3(Math.sin(yaw),random01()*.9-.45,Math.cos(yaw)).multiplyScalar(3.1).add(target)
    const blur=k%6===0?.91:.019
    for(let j=0;j<3;j++)target.setComponent(j,target.getComponent(j)+(random01()-.5)*blur)
    cast.set(start,target.sub(start).normalize())
    const expected=cast.intersectObject(mesh,false)[0]
    const hit=pickSurface(mesh,cast.ray)
    assert.equal(!!hit,!!expected,mesh.name+' '+k)
    count++
    if(!hit){missed++;continue}
    matched++
    worst=Math.max(worst,Math.abs(hit.distance-expected.distance),hit.point.distanceTo(expected.point))
  }
}
compare(body)
for(const l of looks)for(const c of l.cloths)compare(c.panel.object)
const clock=new Runway()
clock.wind.gust()
for(let i=0;i<26;i++)clock.update(1/30,looks)
for(const l of looks)for(const c of l.cloths)if(!c.options.fitted)compare(c.panel.object)
assert(worst<1e-8&&matched>300&&missed>20)
console.log({count,matched,missed,worst})
