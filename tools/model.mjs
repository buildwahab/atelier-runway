import {gzipSync} from 'node:zlib'
import {writeFileSync} from 'node:fs'
import {skinFaces, st, blinkDelta, joints, weights} from './human.mjs'
import {p, armWeights, ankles, shift} from './pose.mjs'
import {subdivide,normals} from './subdivide.mjs'
import {occlusion} from './ao.mjs'
import {sections} from './sections.mjs'

const legs=new Float32Array(p.length)
for (let name of ['thigh_l','calf_l','foot_l','ball_l','thigh_r','calf_r','foot_r','ball_r']){
  for(const [index,w] of weights[name])if(index<p.length)legs[index]+=w*(name.endsWith('_l')?1:-1)
}
const points=p.map((v,i)=>[...v.toArray(),...blinkDelta[i].toArray(),armWeights[i],legs[i]])
// Smooth the portion tailored into the neutral base. Preserve the silhouette
// around the armholes, legs, clavicles and all exposed skin.
const links=points.map(()=>new Set())
for(const {verts:v} of skinFaces)for(let i=0;i<4;i++){
  links[v[i]].add(v[(i+1)%4]); links[v[i]].add(v[(i+3)%4])
}
for(let k=0;k<8;k++){
  const snapshot=points.map(v=>v.slice())
  points.forEach((v,i)=>{
    const [x,y,z]=v
    if(y<.72||y>1.34||v[6]>.03) return
    const w = y>1.24&&z>.11?.37:y<.97&&Math.abs(x)<.082?.49:.045
    for(let j=0;j<3;j++){
      let avg=0
      for(let t of links[i])avg+=snapshot[t][j]
      v[j]+=w*(avg/links[i].size-v[j])
    }
  })
}
const {verts,quads}=subdivide(points,skinFaces,st)
const norm=normals(verts,quads)
console.time('visibility')
const ao=occlusion(verts,quads,norm,Number(process.env.AO_SAMPLES||96))
console.timeEnd('visibility')
const lut=sections(verts,quads)
const data=[],indices=[],ids=new Map()
for(const {v,uv} of quads){
  if(v.every(i=>verts[i][1]<.154))continue
  const face=v.map((i,j)=>{
    const key=i+'/'+uv[j].join('/')
    if(!ids.has(key)){
      ids.set(key,ids.size)
      const a=verts[i]
      data.push(a[0],a[1],a[2], ...norm[i], ...uv[j], a[3],a[4],a[5], a[6], ao[i])
    }
    return ids.get(key)
  })
  indices.push(face[0],face[1],face[2],face[0],face[2],face[3])
}
const landmarks={}
for(const [name,id] of Object.entries({upper:[6847,6844,6841,6838,6785,6784,6790,6793,6796,6799,6802,6805],
 lower:[6847,6837,6834,6831,6828,6825,6820,6817,6814,6811,6808,6805]})){
  landmarks[name]=id.map(i=>Array.from(verts[i].slice(0,6)))
}
landmarks.eyes=[shift(joints['r-eye'].clone()),shift(joints['l-eye'].clone())].map(v=>v.toArray())
landmarks.ankles=ankles.map(v=>v.toArray())
const json=Buffer.from(JSON.stringify({landmarks,sections:lut}))
const header=new Uint32Array([json.length,ids.size,indices.length,13])
const chunks=[Buffer.from(header.buffer),json,Buffer.alloc((4-json.length%4)%4),Buffer.from(new Float32Array(data).buffer),Buffer.from(new Uint32Array(indices).buffer)]
const binary=gzipSync(Buffer.concat(chunks),{level:9})
writeFileSync('public/maelle.bin',binary)
console.log('Maëlle',ids.size,'render vertices,',indices.length/3,'triangles,',binary.length,'bytes')
if(process.env.MODEL_DEBUG){
  writeFileSync('.work/measure.json',JSON.stringify({landmarks,sections:lut,head:verts.filter(v=>v[1]>1.53).map(v=>v.slice(0,3))}))
}
