import {Vector3, Matrix4, Quaternion, Euler} from 'three'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {blend, blink} from './design.mjs'
const read=(path)=>gunzipSync(readFileSync('assets/mpfb/'+path+'.gz')).toString('utf8')
export const groups = JSON.parse(read('mesh_metadata/basemesh_vertex_groups.json'))
export const {weights} = JSON.parse(read('rigs/standard/weights.game_engine.json'))
export function group(name) {
  return groups[name].flatMap(([a,b])=>Array.from({length:b-a+1},(_,i)=>i+a))
}
const faces=[], st=[], vs=[], blinkDelta=[]
let g
for (let line of read('3dobjs/base.obj').split(/\r?\n/)) {
  const [op,...args]=line.trim().split(/\s+/)
  if(op==='v'){vs.push(new Vector3(...args.map(Number)));blinkDelta.push(new Vector3())}
  if(op==='vt')st.push(args.map(Number))
  if(op==='g')g=args[0]
  if(op==='f') {
    const pairs=args.map(k=>k.split('/').map(s=>Number(s)-1))
    faces.push({verts:pairs.map(v=>v[0]),tex:pairs.map(v=>v[1]),group:g})
  }
}
for(const [factors,array] of [[blend,vs],[blink,blinkDelta]]){
  for (const [target,amount] of Object.entries(factors)) {
    const source=read('targets/'+target+'.target')
    for (const line of source.trim().split(/\r?\n/)) {
      if(!/^\d/.test(line))continue
      const [v,x,y,z]=line.split(/\s+/).map(Number)
      array[v].addScaledVector(new Vector3(x,y,z),amount)
    }
  }
}
const bodyCount=groups.body[0][1]+1
const min=Math.min(...vs.slice(0,bodyCount).map(v=>v.y)),max=Math.max(...vs.slice(0,bodyCount).map(v=>v.y))
export const scale = 1.8/(max-min)
for(const v of vs){v.y-=min;v.multiplyScalar(scale)}
for(const v of blinkDelta)v.multiplyScalar(scale)
export const average=arr=>arr.reduce((sum,v)=>sum.add(v),new Vector3()).multiplyScalar(1/arr.length)
export function center(name,vertices=vs) {return average(group(name).map(i=>vertices[i]))}
export const joints={}
for (const name in groups) if (name.startsWith('joint-')) joints[name.slice(6)] = center(name)
export {vs,faces,st,blinkDelta,bodyCount}
export const skinFaces=faces.filter(f=>f.group==='body')
export function dumpJoints(j=joints){
  for(const [k,v] of Object.entries(j))if(!/^(r-)|toe-|l-finger-[1345]/.test(k))console.log(k,v.toArray().map(x=>+x.toFixed(5)))
}
