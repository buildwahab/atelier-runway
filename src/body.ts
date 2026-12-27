import {BufferGeometry, BufferAttribute, InterleavedBuffer, InterleavedBufferAttribute, SRGBColorSpace, TextureLoader} from 'three'
import {clamp, mix, V, TAU} from './geometry'

type Landmarks={upper:number[][],lower:number[][],eyes:number[][],ankles:number[][]}
export type Sections={limbs:{min:number,data:number[][]}[],min:number,step:number,n:number,rows:number,data:number[][]}
export async function loadBody(){
  const [response,map,rig,collision]=await Promise.all([
    fetch(import.meta.env.BASE_URL+'maelle.bin'),
    new TextureLoader().loadAsync(import.meta.env.BASE_URL+'skin.webp'),
    fetch(import.meta.env.BASE_URL+'rig.bin').then(async r=>{if(!r.ok||!r.body)throw Error('Unable to load rig');return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()}),
    fetch(import.meta.env.BASE_URL+'gait-hull.bin').then(async r=>{if(!r.ok||!r.body)throw Error('Unable to load collision hull');return new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())})
  ])
  if(!response.ok||!response.body)throw Error('Unable to load model')
  const packed=await response.blob()
  const bin=await new Response(packed.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  map.colorSpace=SRGBColorSpace
  map.anisotropy=4
  const figure=decodeBody(bin),count=new Uint32Array(rig,0,1)[0]
  if(count!==figure.geometry.getAttribute('position').count)throw Error('Rig/body mismatch')
  figure.geometry.setAttribute('jointIds',new BufferAttribute(new Uint8Array(rig,4,count*4),4))
  figure.geometry.setAttribute('jointWeights',new BufferAttribute(new Uint16Array(rig,4+count*4,count*4),4,true))
  return {...figure,map,collision}
}
export function decodeBody(bin:ArrayBuffer) {
  const [jsonLen,vertices,count,stride]=new Uint32Array(bin,0,4)
  const {landmarks,sections}:{landmarks:Landmarks,sections:Sections}=JSON.parse(new TextDecoder().decode(new Uint8Array(bin,16,jsonLen)))
  const start=16+Math.ceil(jsonLen/4)*4
  const data=new InterleavedBuffer(new Float32Array(bin,start,vertices*stride),stride)
  const geometry=new BufferGeometry()
  for(const [name,size,offset] of [['position',3,0],['normal',3,3],['uv',2,6],['blinkDelta',3,8],['skinInfo',2,11]] as const) {
    geometry.setAttribute(name,new InterleavedBufferAttribute(data,size,offset))
  }
  geometry.setIndex(new BufferAttribute(new Uint32Array(bin,start+vertices*stride*4,count),1))
  return {geometry,landmarks,body:new Body(sections),sections}
}
export type Figure=Awaited<ReturnType<typeof loadBody>>

// A radial hull of one limb at 5 mm spacing. Angles wrap at the back seam.
export class Hull {
  private table:Float32Array[]
  constructor(private min:number, data:number[][]) {
    this.table=data.map(row=>Float32Array.from(row,x=>x*.00001))
  }
  at(y:number,j:number){
    const v=clamp((y-this.min)*200,0,this.table.length-1)
    const k=Math.min(v|0,this.table.length-2)
    return mix(this.table[k][j],this.table[k+1][j],v-k)
  }
  radius(y:number,a:number) {
    const f=((a/TAU)%1+1)%1*48,i=f|0
    return mix(this.at(y,2+i),this.at(y,2+(i+1)%48),f-i)
  }
  project(p:Float32Array, i:number,margin:number) {
    const y=p[i+1],x=this.at(y,0),z=this.at(y,1)
    const dx=p[i]-x,dz=p[i+2]-z
    const min=this.radius(y,Math.atan2(dx,dz))+margin
    const d2=dx*dx+dz*dz
    if(d2<min*min&&d2>1e-12){
      const scale=min/Math.sqrt(d2)
      p[i]=x+dx*scale
      p[i+2]=z+dz*scale
    }
  }
}
export class Body {
  limbs:Hull[]
  private data:Float32Array[]
  private min:number
  private inv:number
  private n:number
  constructor(table:Sections) {
    this.limbs=table.limbs.map(l=>new Hull(l.min,l.data))
    this.min=table.min
    this.inv=1/table.step
    this.n=table.n
    this.data=table.data.map(row=>Float32Array.from(row,x=>x*.00001))
    // Close the sampled fingertips with a continuous cap, so interpolation
    // never sweeps a hand from an empty section at the body's centreline.
    for(const start of [2,6]){
      const first=this.data.findIndex(row=>row[start+1]>row[start])
      if(first<1)continue
      const tip=this.data[first]
      for(let i=first-1;i>=0;i--){
        const v=this.data[i],m=(first-i)*table.step
        const off=(start===2?-1:1)*m*m*32
        v[start]=tip[start]+off
        v[start+1]=tip[start+1]+off
        v[start+2]=tip[start+2]
        v[start+3]=tip[start+3]
      }
    }
  }
  at(y:number,index:number) {
    const q=clamp((y-this.min)*this.inv,0,this.data.length-1)
    const i=Math.min(this.data.length-2,q|0)
    return mix(this.data[i][index],this.data[i+1][index],q-i)
  }
  radius(y:number,theta:number) {
    const x=((theta/TAU)%1+1)%1*this.n,i=x|0
    return mix(this.at(y,10+i),this.at(y,10+(i+1)%this.n),x-i)
  }
  clearance(x:number,y:number,z:number) {
    const dx=x-this.at(y,0),dz=z-this.at(y,1)
    return Math.hypot(dx,dz)-this.radius(y,Math.atan2(dx,dz))
  }
  surface(y:number,theta:number,offset=0) {
    const r=this.radius(y,theta)+offset
    return new V(this.at(y,0)+r*Math.sin(theta),y,this.at(y,1)+r*Math.cos(theta))
  }
}
