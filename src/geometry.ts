import {BufferAttribute, BufferGeometry, Float32BufferAttribute, Uint8BufferAttribute, Group, Material, Mesh, Vector3} from 'three'

export const TAU=Math.PI*2
export const V=Vector3
export type Point=Vector3
export const mix=(a:number,b:number,t:number)=>a+(b-a)*t
export const clamp=(x:number,a=0,b=1)=>Math.max(a,Math.min(b,x))
export function smooth(a:number,b:number,x:number) {
  const t=clamp((x-a)/(b-a))
  return t*t*(3-2*t)
}
export function bell(x:number,mid:number,width:number){return Math.exp(-(((x-mid)/width)**2))}
export function random(seed:number){
  return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
}
// Cubic interpolation with nonuniform knots and adjustable tangent tension.
export function curve(values:number[][], x:number, j=1) {
  let i=1
  while(i<values.length-1&&x>values[i][0])i++
  const a=values[i-1],b=values[i],p=values[Math.max(0,i-2)],q=values[Math.min(values.length-1,i+1)]
  const d=b[0]-a[0],t=clamp((x-a[0])/d)
  const m0=d*(b[j]-p[j])/(b[0]-p[0]),m1=d*(q[j]-a[j])/(q[0]-a[0])
  return mix(a[j],b[j],t*t*(3-2*t))+t*(1-t)*(m0*(1-t)-m1*t)
}

export function mesh(parent:Group,geo:BufferGeometry,material:Material,name:string,shadow=true) {
  // Generic GL attribute defaults are context state, not per-VAO state.
  // Keep the foundation's zero look ID and blink weights explicit even
  // when a newly visible material shares attribute locations with hair.
  const count=geo.attributes.position.count
  if(!geo.hasAttribute('jointIds'))geo.setAttribute('jointIds',new Uint8BufferAttribute(new Uint8Array(count*4),4))
  if(!geo.hasAttribute('jointWeights'))geo.setAttribute('jointWeights',new Uint8BufferAttribute(new Uint8Array(count*4),4))
  if(!geo.hasAttribute('clothGuard'))geo.setAttribute('clothGuard',new Uint8BufferAttribute(new Uint8Array(count),1))
  if(!geo.hasAttribute('piece'))geo.setAttribute('piece',new Uint8BufferAttribute(new Uint8Array(count),1))
  if(!geo.hasAttribute('blinkDelta'))geo.setAttribute('blinkDelta',new Uint8BufferAttribute(new Uint8Array(count*3),3))
  if(!geo.hasAttribute('meta')&&!geo.hasAttribute('skinInfo')){
    const fallback=new Uint8Array(count*3)
    for(let i=0;i<count;i++)fallback[3*i]=1
    geo.setAttribute('meta',new Uint8BufferAttribute(fallback,3))
  }
  const obj=new Mesh(geo,material)
  obj.name=name
  if(shadow){
    obj.layers.enable(1)
    if(!geo.boundingBox)geo.computeBoundingBox()
    if(geo.boundingBox!.min.y<.34)obj.layers.enable(2)
  }
  parent.add(obj)
  return obj
}

export class Surface {
  xyz:number[]=[]
  uv:number[]=[]
  meta:number[]=[]
  deltas:number[]=[]
  indices:number[]=[]
  add(p:Point,u:number,v:number,a=1,b=0,c=0,blink?:Point) {
    this.xyz.push(p.x,p.y,p.z)
    this.uv.push(u,v)
    this.meta.push(a,b,c)
    this.deltas.push(blink?.x??0,blink?.y??0,blink?.z??0)
    return this.xyz.length/3-1
  }
  quad(a:number,b:number,c:number,d:number,flip=false){
    if(flip)this.indices.push(a,c,b,c,a,d)
    else this.indices.push(a,b,c,c,d,a)
  }
  grid(nx:number,ny:number,fn:(u:number,v:number,i:number,j:number)=>void,flip=false){
    const start=this.xyz.length/3
    for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
      fn(i/nx,j/ny,i,j)
      if(i&&j){
        const b=start+j*(nx+1)+i
        this.quad(b-nx-2,b-nx-1,b,b-1,flip)
      }
    }
  }
  geometry() {
    const g=new BufferGeometry()
    g.setAttribute('position',new Float32BufferAttribute(this.xyz,3))
    g.setAttribute('uv',new Float32BufferAttribute(this.uv,2))
    g.setAttribute('meta',new Float32BufferAttribute(this.meta,3))
    if(this.deltas.some(v=>v!==0))g.setAttribute('blinkDelta',new Float32BufferAttribute(this.deltas,3))
    g.setIndex(this.indices)
    g.computeVertexNormals()
    return g
  }
}
export function weldEdge(g:BufferGeometry,nx:number,ny:number) {
  const n=g.getAttribute('normal') as BufferAttribute
  const v=new V(),w=new V()
  for(let i=0;i<=ny;i++){
    const a=i*(nx+1),b=a+nx
    v.fromBufferAttribute(n,a).add(w.fromBufferAttribute(n,b)).normalize()
    n.setXYZ(a,v.x,v.y,v.z)
    n.setXYZ(b,v.x,v.y,v.z)
  }
}
