// Reuse the original CC0 MPFB2 weights. Collapse finger groups into hand
// bones, preserve elbow/knee/shoulder blends, and match Maëlle's render IDs.
import {weights, skinFaces, st, joints as J} from './human.mjs'
import {p,pose,shift,wrists,ankles} from './pose.mjs'
import {subdivide} from './subdivide.mjs'
import {gzipSync} from 'node:zlib'
import {writeFileSync} from 'node:fs'
const names=['torso','upperarm_r','lowerarm_r','hand_r','upperarm_l','lowerarm_l','hand_l','thigh_r','calf_r','foot_r','thigh_l','calf_l','foot_l']
function bone(name){if(names.includes(name))return names.indexOf(name);if(/^(thumb|index|middle|ring|pinky)_/.test(name))return names.indexOf('hand_'+name.at(-1));if(name.startsWith('ball_'))return names.indexOf('foot_'+name.at(-1));return 0}
const rows=p.map(v=>[...v.toArray(),...Array(13).fill(0)])
for(const [name,values] of Object.entries(weights))for(const [id,w] of values)if(id<rows.length)rows[id][3+bone(name)]+=w
const {verts,quads}=subdivide(rows,skinFaces,st)
const ids=new Map(),bones=[],values=[]
for(const {v,uv} of quads){if(v.every(i=>verts[i][1]<.154))continue;v.forEach((i,k)=>{const key=i+'/'+uv[k].join('/');if(ids.has(key))return;ids.set(key,ids.size);const w=verts[i].slice(3);const sorted=Array.from(w,(_,j)=>j).sort((a,b)=>w[b]-w[a]).slice(0,4);let sum=sorted.reduce((n,j)=>n+w[j],0);for(const j of sorted){bones.push(j);values.push(Math.round(65535*w[j]/(sum||1)))}})}
if(ids.size!==46336)throw Error('Rig vertex count mismatch: '+ids.size)
const header=Buffer.alloc(4);header.writeUInt32LE(ids.size);writeFileSync('public/rig.bin',gzipSync(Buffer.concat([header,Buffer.from(bones),Buffer.from(Uint16Array.from(values).buffer)]),{level:9}));
const pivots={};for(const [i,k] of ['r','l'].entries()){pivots[k]={shoulder:shift(J[k+'-shoulder'].clone(),1).toArray(),elbow:shift(wrists[i].elbow.clone(),1).toArray(),wrist:shift(wrists[i].wrist.clone(),1).toArray(),hip:shift(J[k+'-upper-leg'].clone()).toArray(),knee:shift(J[k+'-knee'].clone().applyMatrix4(pose['thigh_'+k])).toArray(),ankle:ankles[i].toArray()}}
writeFileSync('src/rig-joints.json',JSON.stringify(pivots,null,2)+'\n');console.log(ids.size,'render vertices, 13 weighted rig joints',JSON.stringify(pivots))
