import {ShaderMaterial} from 'three'
import {fit, type Panel, type Look} from './couture'
import type {Body} from './body'
import {bell, clamp, curve, mix, smooth, TAU, V, Surface} from './geometry'
import {baseStart,finish,material} from './materials'

export type Block={
  front:number[][], back:number[][], hem:(a:number)=>number
  ease:(a:number,y:number)=>number, width:number, padding:number
}
const shoulders=[[0,.077,1.54],[.25,.095,1.531],[.5,.111,1.525],[.78,.132,1.521],[1,.148,1.519]]
export function block(body:Body,options:Block){
  function shape(a:number){
    const s=Math.sin(a),front=Math.cos(a)>0
    const t=Math.asin(Math.abs(s))/Math.PI+.5
    const peakT=clamp((t-.72)/.1)
    const peak=curve(shoulders,peakT,2)+options.padding
    const top=t<.719999||t>.820001?curve(front?options.front:options.back,t):peak
    const cap=smooth(.56,.72,t)*smooth(.858,.82,t)
    const yTop=mix(top,peak,cap)
    return {s,front,t,peakT,peak,yTop,cap}
  }
  function at(a:number,y:number) {
    const {s,front,t,peakT,peak,yTop}=shape(a)
    const side=smooth(.76,1,Math.abs(s))*smooth(1.17,1.386,y)
    const ease=mix(options.ease(a,y),.0052,side)
    const p=fit(body,Math.min(1.438,y),a,ease)
    p.y=y
    // Keep the front grain continuous across the steep V. Raw horizontal
    // sections shift a few mm between ribs, enough to invert a narrow dart.
    if(front&&Math.abs(a)<1.02&&y>1.128){
      const center=-.014+.017*smooth(1.178,1.467,y)
      const width=.14+.023*bell(y,1.327,.086)-.027*smooth(1.413,1.513,y)
      const influence=smooth(1.128,1.201,y)*smooth(1.02,.606,Math.abs(a))
      p.x=mix(p.x,center+width*s,influence)
      if(y<1.44){
        const z=(fit(body,y-.018,a,ease).z+fit(body,y+.018,a,ease).z)*.5+.002
        p.z=mix(p.z,z,.61*influence*smooth(1.44,1.414,y))
      }
    }
    if(y>1.373){
      const rise=smooth(1.388,1.496,y)
      const x=Math.sign(s)*(curve(shoulders,peakT,1)+options.width*peakT)
      const cloud=clamp((peak+.005-y)/.13)
      const h=Math.max(0,Math.min(1,((t>.820001?peak+.005:yTop)-y)/.13))
      const extent=.016+(front?.123:-.098)*Math.sqrt(h*(2-h))
      const arc=.014+(front?.119:-.097)*Math.sqrt(cloud*(2-cloud))
      const z=mix(arc,extent,smooth(.64,.72,t)*smooth(.854,.82,t))
      p.x=mix(p.x,x,rise*smooth(.55,.72,t)*smooth(.92,.82,t))
      p.z=mix(p.z,z,rise*smooth(.49,.65,t)*smooth(.94,.853,t))
      if(!front)p.z-=.008*smooth(1.373,1.42,y)*smooth(1.51,1.454,y)*smooth(.5,.76,t)
    }
    return p
  }
  // Rejoin the armscye and neckline at a common cross-grain below
  // the bust. A monotone Hermite segment eases the change in row spacing.
  function rowHeight(a:number){
    const {t,front,cap,yTop}=shape(a)
    const hem=options.hem(a)
    const split=.445
    const line=front?mix(1.111,1.265,smooth(.5,.701,t)):1.265
    const d1=(yTop-line)/split,d2=(line-hem)/(1-split)
    const speed=Math.min(1.17*d1,d2)
    return (v:number)=>{
      const high=v<split
      const k=high?v/split:(v-split)/(1-split)
      const m0=high?d1*(1-.974*cap):speed,m1=high?speed:d2
      return mix(high?yTop:line,high?line:hem,k*k*(3-2*k))-
        (high?split:1-split)*k*(1-k)*(m0*(1-k)-m1*k)
    }
  }
  function atUV(u:number,v:number) {
    const a=(u-.5)*TAU
    return at(a,rowHeight(a)(v))
  }
  function uv(a:number,y:number){
    const h=rowHeight(a)
    let lo=0,hi=1
    for(let i=0;i<15;i++){
      const v=.5*(lo+hi)
      if(h(v)>y)lo=v
      else hi=v
    }
    return [.5+a/TAU,(hi+lo)*.5] as const
  }
  return {atUV,at,uv,top:(a:number)=>shape(a).yTop}
}
export const horn=()=>material(baseStart+`
  float fleck=noise(vUV*vec2(14.,6.));
  color=mix(vec3(.014,.008,.006),vec3(.115,.049,.018),smoothstep(.48,.84,fleck))*studio(n,viewDir,sh,ao,.03)
      +.078*boxes(refl,.08);
`+finish)

type Location=[number,number,number]
// Add a raised panel and bind every vertex to the same cut coordinates as
// the shell below it. Used for flaps, tabs, double welts and topstitched plackets.
export function patch(look:Look,panel:Panel,name:string,mat:ShaderMaterial,cols:number,rows:number,locate:(u:number,v:number)=>Location) {
  const s=new Surface(),coords:number[]=[]
  const lifted=(u:number,v:number,thickness:number)=>{
    const [x,y,raised]=locate(u,v)
    const p=panel.cut(x,y),offset=(x-.5)*TAU
    const rise=mix(.00024,raised,thickness)
    p.x+=Math.sin(offset)*rise;p.z+=Math.cos(offset)*rise
    coords.push(x,y)
    s.add(p,u,v,(.87+.13*Math.sin(Math.PI*u))*(.68+.32*thickness))
  }
  s.grid(cols,rows,(u,v)=>lifted(u,v,1),true)
  // Return the four edges to the shell. With grazing views the facing
  // has its own cross-section and casts a narrow shadow onto the panel.
  for(const k of [0,1]){
    s.grid(cols,1,(u,t)=>lifted(u,k,t),k===0)
    s.grid(rows,1,(v,t)=>lifted(k,v,t),k===1)
  }
  look.boundDetail(panel,s,coords,mat,name)
}

export function stud(look:Look,panel:Panel,u:number,v:number,radius:number,raised:number,mat:ShaderMaterial,rim:ShaderMaterial){
  const center=panel.cut(u,v)
  const x=panel.cut(u+.0008,v).sub(center).normalize(),y=panel.cut(u,v-.0008).sub(center).normalize()
  const n=new V().crossVectors(x,y).normalize()
  y.crossVectors(n,x).normalize()
  const s=new Surface(),coords:number[]=[],edge=new Surface(),trim:number[]=[]
  center.addScaledVector(n,raised)
  const add=(sheet:Surface,list:number[],u:number,v:number,r:number,h:number)=>{
    const a=u*TAU
    const p=center.clone().addScaledVector(x,Math.cos(a)*r).addScaledVector(y,Math.sin(a)*r).addScaledVector(n,h)
    sheet.add(p,u,v);list.push(...[0,0])
  }
  s.grid(24,6,(a,t)=>{
    const b=t*.5*Math.PI
    add(s,coords,a,t,Math.cos(b)*radius,.0038*Math.sin(b))
  })
  edge.grid(24,6,(a,t)=>{
    const b=TAU*t
    add(edge,trim,a,t,radius*(.94+.09*Math.cos(b)),radius*(.21*Math.sin(b)))
  })
  for(const list of [coords,trim])for(let i=0;i<list.length;i+=2){list[i]=u;list[i+1]=v}
  look.boundDetail(panel,s,coords,mat,'Domed button')
  look.boundDetail(panel,edge,trim,rim,'Rolled button rim')
}
