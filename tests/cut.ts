import {figure} from './intersections.ts'
import assert from 'node:assert/strict'
import {applyFit,cuts} from '../src/collection.ts'
import {readFileSync} from 'node:fs'
import {Vector3} from 'three'
const looks=cuts.map(cut=>cut(figure.body))
if(!process.argv.includes('raw')){
  const fit=readFileSync('public/fit.bin')
  applyFit(looks,fit.buffer.slice(fit.byteOffset,fit.byteOffset+fit.length) as ArrayBuffer)
}
const panel=looks[1].panels[1]
const pos=panel.object.geometry.attributes.position
const ix=panel.object.geometry.index!
const p=(i:number)=>new Vector3().fromBufferAttribute(pos,i)
let n=0
for(let i=0;i<ix.count;i+=3){
  const j=ix.getX(i),row=j%201
  const a=p(j),b=p(ix.getX(i+1)),c=p(ix.getX(i+2))
  const normal=b.clone().sub(a).cross(c.clone().sub(a)).normalize()
  if(a.z<.08||Math.abs(a.x)>.11||a.y<1.18||normal.z>0)continue
  if(n<12)console.log('col',row,'v',Math.floor(j/201),'N',normal.z.toFixed(2),[a,b,c].map(v=>v.toArray().map(x=>+(1000*x).toFixed(2)).join(',')).join('   '))
  n++
}
console.log('Reversed front triangles',n)
assert.equal(n,0)
