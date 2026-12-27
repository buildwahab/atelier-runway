import {gunzipSync,gzipSync} from 'node:zlib'
import {readFileSync,writeFileSync} from 'node:fs'
import {BufferAttribute,Group,Mesh,Vector3,type BufferGeometry} from 'three'
import {decodeBody} from '../src/body.ts'
import {createShoes} from '../src/shoes.ts'
import {Gait,walkLength} from '../src/gait.ts'
import {HULL_W as W,HULL_H as H,HULL_FPS as F,HULL_MIN as Y0,HULL_MAX as Y1,HULL_SCALE as S,HULL_FRAME as FS} from '../src/collision-hull.ts'
const unpack=(path:string)=>{const v=gunzipSync(readFileSync(path));return v.buffer.slice(v.byteOffset,v.byteOffset+v.byteLength) as ArrayBuffer}
const figure=decodeBody(unpack('public/maelle.bin')),rig=unpack('public/rig.bin'),count=new Uint32Array(rig,0,1)[0]
figure.geometry.setAttribute('jointIds',new BufferAttribute(new Uint8Array(rig,4,count*4),4))
figure.geometry.setAttribute('jointWeights',new BufferAttribute(new Uint16Array(rig,4+count*4,count*4),4,true))
const samples:{p:number[],j:number[],w:number[],side:number}[]=[]
function add(g:BufferGeometry,human=false){const p=g.getAttribute('position'),ids=g.getAttribute('jointIds'),w=g.getAttribute('jointWeights'),si=g.getAttribute('skinInfo');
 for(let j=0;j<p.count;j++){
  const x=p.getX(j),y=p.getY(j),z=p.getZ(j);if(y>1.195||human&&si.getX(j)>.15)continue
  const js=[ids.getX(j),ids.getY(j),ids.getZ(j),ids.getW(j)],ws=[w.getX(j),w.getY(j),w.getZ(j),w.getW(j)],total=ws.reduce((s,v)=>s+v,0);if(total<.001)continue
  const right=js.reduce((s,v,k)=>s+(v>=7&&v<=9?ws[k]:0),0),left=js.reduce((s,v,k)=>s+(v>=10?ws[k]:0),0)
  samples.push({p:[x,y,z],j:js,w:ws.map(v=>v/total),side:left>.1||right>.1?(left>right?2:1):0})
 }
}
add(figure.geometry,true);const boot=new Group();createShoes(boot,figure);boot.traverse(m=>{if(m instanceof Mesh)add(m.geometry)})
const gait=new Gait();gait.start();const frames=Math.round(walkLength*F)+1,output=new Uint8Array(FS*frames),p=new Vector3(),tmp=new Vector3()
const points=new Float32Array(samples.length*3),Y=(y:number)=>Math.max(0,Math.min(H-1,(y-Y0)/(Y1-Y0)*(H-1)))
const rads=new Float32Array(W*H*3),convex=new Float32Array(W*H*3),dilated=new Float32Array(W*H*3),smoothed=new Float32Array(W*H*3),centers=new Float32Array(H*3*2),min=new Float32Array(H*3*2),max=new Float32Array(H*3*2)
const round=(x:number)=>Math.max(0,Math.min(255,Math.round(x))),frac=(x:number)=>x-Math.floor(x)
function centerAt(g:number,h:number){const i=(g*H+h)*2;return [centers[i],centers[i+1]]}
let worst=0
for(let frame=0;frame<frames;frame++){
 if(frame)gait.advance(1/F)
 min.fill(Infinity);max.fill(-Infinity);rads.fill(0);convex.fill(0);dilated.fill(0);smoothed.fill(0)
 for(let i=0;i<samples.length;i++){
   const s=samples[i];p.set(0,0,0);for(let b=0;b<4;b++){if(s.w[b]>.00001)p.addScaledVector(tmp.fromArray(s.p).applyMatrix4(gait.bones[s.j[b]]),s.w[b])}p.toArray(points,3*i)
   if(p.y<Y0-.015||p.y>Y1+.015)continue
   const row=Y(p.y),lo=Math.max(0,Math.floor(row)-1),hi=Math.min(H-1,Math.ceil(row)+1)
   for(const g of s.side?[0,s.side]:[0])for(let h=lo;h<=hi;h++){const n=(g*H+h)*2;min[n]=Math.min(min[n],p.x);max[n]=Math.max(max[n],p.x);min[n+1]=Math.min(min[n+1],p.z);max[n+1]=Math.max(max[n+1],p.z)}
 }
 for(let g=0;g<3;g++)for(let h=0;h<H;h++){
  const n=(g*H+h)*2;if(g===0){centers[n]=-.018;centers[n+1]=.038;continue}let k=h;while(k>0&&!Number.isFinite(min[(g*H+k)*2]))k--;if(!Number.isFinite(min[(g*H+k)*2])){k=h;while(k<H-1&&!Number.isFinite(min[(g*H+k)*2]))k++}
  const j=(g*H+k)*2;centers[n]=Number.isFinite(min[j])?(min[j]+max[j])*.5:(g===1?-.08:g===2?.08:0);centers[n+1]=Number.isFinite(min[j+1])?(min[j+1]+max[j+1])*.5:.04
 }
 // Quantize centers first, so each stored radius uses the exact runtime center.
 for(let i=0;i<centers.length;i++)centers[i]=round((centers[i]+.5)*255)/255-.5
 for(let i=0;i<samples.length;i++){
  const [x,y,z]=points.subarray(3*i,3*i+3);if(y<Y0-.015||y>Y1+.015)continue;const g0=samples[i].side
  for(const g of g0?[0,g0]:[0]){
   const row=Y(y),lo=Math.max(0,Math.floor(row)-1),hi=Math.min(H-1,Math.ceil(row)+1)
   for(let h=lo;h<=hi;h++){
    const n=(g*H+h)*2,dx=x-centers[n],dz=z-centers[n+1],radius=Math.hypot(dx,dz),a=frac(Math.atan2(dx,dz)/(2*Math.PI)+1)*W
    for(let k=Math.floor(a)-1;k<=Math.ceil(a)+1;k++){const j=(g*H+h)*W+(k+W)%W;rads[j]=Math.max(rads[j],radius)}
   }
  }
 }
 // Convexify the radial boundary rather than inflate it into an ellipse.
 // The boundary encloses both knees but preserves the narrow waist and
 // smooths the gap at centre front. Conservative local dilation followed by
 // smoothing removes vertical bands while preserving the original bound.
 const cross=(a:number[],b:number[],c:number[])=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
 for(let g=0;g<3;g++)for(let h=0;h<H;h++){
  const row=(g*H+h)*W,points:number[][]=[[0,0]]
  for(let a=0;a<W;a++){const r=rads[row+a],q=a/W*2*Math.PI;if(r>0)points.push([Math.sin(q)*r,Math.cos(q)*r])}
  points.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const lower:number[][]=[],upper:number[][]=[]
  for(const p of points){while(lower.length>=2&&cross(lower.at(-2)!,lower.at(-1)!,p)<=0)lower.pop();lower.push(p)}
  for(const p of [...points].reverse()){while(upper.length>=2&&cross(upper.at(-2)!,upper.at(-1)!,p)<=0)upper.pop();upper.push(p)}
  const poly=[...lower.slice(0,-1),...upper.slice(0,-1)]
  for(let a=0;a<W;a++){const q=a/W*2*Math.PI,dx=Math.sin(q),dz=Math.cos(q);let r=Infinity
   for(let i=0;i<poly.length;i++){const p=poly[i],b=poly[(i+1)%poly.length],nx=b[1]-p[1],nz=p[0]-b[0],den=nx*dx+nz*dz;if(den>1e-9)r=Math.min(r,(nx*p[0]+nz*p[1])/den)}
   convex[row+a]=Math.max(rads[row+a],Number.isFinite(r)?r:0)
  }
 }
 for(let g=0;g<3;g++)for(let h=0;h<H;h++)for(let a=0;a<W;a++){
  const row=(g*H+h)*W;let v=0;for(let dy=-2;dy<=2;dy++)for(let dx=-1;dx<=1;dx++)v=Math.max(v,convex[(g*H+Math.max(0,Math.min(H-1,h+dy)))*W+(a+dx+W)%W]);dilated[row+a]=v
 }
 const weights=[1,4,6,4,1]
 for(let g=0;g<3;g++)for(let h=0;h<H;h++)for(let a=0;a<W;a++){
  let sum=0;for(let dy=-2;dy<=2;dy++)for(let dx=-1;dx<=1;dx++)sum+=dilated[(g*H+Math.max(0,Math.min(H-1,h+dy)))*W+(a+dx+W)%W]*weights[dy+2]*(dx===0?2:1)/64;smoothed[(g*H+h)*W+a]=sum
 }
 const start=frame*FS
 for(let g=0;g<3;g++)for(let y=0;y<H;y++)for(let x=0;x<W;x++){
   const i=(g*H+y)*W+x,o=start+i*4,n=(g*H+y)*2
   const encoded16=Math.min(65535,Math.ceil((smoothed[i]+(smoothed[i]>.001?.006:0))/S*65535)),encoded=Math.ceil(encoded16*4095/65535);output[o]=encoded>>>8;output[o+1]=encoded&255;output[o+2]=round((centers[n]+.5)*255);output[o+3]=round((centers[n+1]+.5)*255)
 }
 // Check the actual posed sample points against bilinear GPU equivalent
 // bound. This measures collision proxy coverage, not canonical rest overlap.
 const interpolate=(g:number,row:number,a:number,channel:number)=>{
   const y=Math.max(0,Math.min(H-1,row)),y0=Math.floor(y),y1=Math.min(H-1,y0+1),t=y-y0,x=frac(a)*W,x0=Math.floor(x)%W,x1=(x0+1)%W,s=x-Math.floor(x)
   const sample=(y:number,x:number)=>{const o=start+((g*H+y)*W+x)*4;return channel===0?(output[o]*256+output[o+1])/4095:output[o+channel+1]/255}
   return (sample(y0,x0)*(1-s)+sample(y0,x1)*s)*(1-t)+(sample(y1,x0)*(1-s)+sample(y1,x1)*s)*t
 }
 for(let i=0;i<samples.length;i++){
  const [x,y,z]=points.subarray(3*i,3*i+3);if(y<Y0||y>Y1)continue;const row=Y(y),cx=interpolate(0,row,0,1)-.5,cz=interpolate(0,row,0,2)-.5,a=Math.atan2(x-cx,z-cz)/(2*Math.PI)+1,rad=Math.hypot(x-cx,z-cz);worst=Math.max(worst,rad-interpolate(0,row,a,0)*S)
 }
 if(frame%45===0)console.log('collision hull',frame,'/',frames)
}
const delta=output.slice();for(let i=delta.length-1;i>=FS;i--)delta[i]=(delta[i]-delta[i-FS])&255;writeFileSync('public/gait-hull.bin',gzipSync(delta,{level:6}));console.log('posed samples',samples.length,'frames',frames,'global hull worst uncovered distance mm',worst*1000,'world units before extra runtime margin')
if(worst>.007)throw Error('Collision hull fails coverage')
// Validate the intervening 90 Hz rig ticks against the nearest 45 Hz safety
// frame. Avoid a claim based only on the frames used to construct the table.
const checkGait=new Gait();checkGait.start();let betweenWorst=[0,0,0],violations=[0,0,0]
for(let tick=0;tick<=Math.round(walkLength*180);tick++){
 if(tick)checkGait.advance(1/180);const base=Math.min(frames-1,Math.round(checkGait.age*F))*FS
 function sample(g:number,row:number,a:number,channel:number){const y=Math.max(0,Math.min(H-1,row)),y0=Math.floor(y),y1=Math.min(H-1,y0+1),t=y-y0,x=frac(a)*W,x0=Math.floor(x)%W,x1=(x0+1)%W,s=x-Math.floor(x);const q=(yy:number,xx:number)=>{const o=base+((g*H+yy)*W+xx)*4;return channel===0?(output[o]*256+output[o+1])/4095:output[o+channel+1]/255};return (q(y0,x0)*(1-s)+q(y0,x1)*s)*(1-t)+(q(y1,x0)*(1-s)+q(y1,x1)*s)*t}
 for(const v of samples){p.set(0,0,0);for(let b=0;b<4;b++)if(v.w[b]>.00001)p.addScaledVector(tmp.fromArray(v.p).applyMatrix4(checkGait.bones[v.j[b]]),v.w[b]);if(p.y<Y0||p.y>Y1)continue;const row=Y(p.y);for(const g of v.side&&p.y<.88?[0,v.side]:[0]){const cx=sample(g,row,0,1)-.5,cz=sample(g,row,0,2)-.5,a=Math.atan2(p.x-cx,p.z-cz)/(2*Math.PI)+1,r=Math.hypot(p.x-cx,p.z-cz),miss=r-sample(g,row,a,0)*S;betweenWorst[g]=Math.max(betweenWorst[g],miss);if(miss>.009)violations[g]++}}
}
console.log('180 Hz coverage, worst unguarded gap mm',betweenWorst.map(x=>x*1000),'violations beyond runtime 9mm cushion',violations)
if(violations.some(n=>n>0))throw Error('Inter-tick collision clearance failed')
