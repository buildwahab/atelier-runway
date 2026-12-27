import {Group,BufferAttribute,Float32BufferAttribute,BufferGeometry} from 'three'
import {Surface,V,mesh,curve,TAU,smooth,bell} from './geometry'
import type {Figure} from './body'
import {material,baseStart,finish,gold} from './materials'

const leather=()=>material(baseStart+`
  float pebble=noise(vUV*900.);
  color=uColor*(.87+.23*pebble)*studio(n,viewDir,sh,ao,.1);
  color+=ao*(.026+.05*fres)*boxes(refl,.16)+.13*spec(n,viewDir,uKey,75.)*sh;
`+finish,{color:'#211b19'})
// Last, in mm from the ankle. A sharply pointed toe and a setback heel.
const sections=[
 [0,13,96,37,118,138],[.07,18,96,37.7,118,138],[.19,31,85,38,106,130],
 [.29,48,64,39,84,111],[.38,66,37,39.5,68,91],[.49,81,17,40,55,70],
 [.57,100,9,40.7,53,53],[.69,136,3,41,57,57],[.78,177,0,43,58,59],
 [.83,196,-2,44,58,58],[.86,204,-2,45,59,59],[.89,208,-2,46,60,60],
 [.92,209,-2,46,60,60],[.94,210,-2,44,58,58],[1,185,-2,44,57,57]
]
export function createShoes(actor:Group,figure:Pick<Figure,'landmarks'>) {
  const boot=new Surface(),sole=new Surface(),goldLine=new Surface()
  const metal=gold()
  for(const [i,[x,,z]] of figure.landmarks.ankles.entries()){
    const side=i?1:-1
    const convert=(a:number,h:number,b:number)=>new V(a*.001,h*.001,b*.001).applyAxisAngle(new V(0,1,0),side*.105).add(new V(x,0,z))
    const last=(u:number,v:number)=>{
      const a=u*TAU,c=Math.cos(a),s=Math.sin(a)
      const taper=1-.74*smooth(.35,1,c)*smooth(.51,.04,v)
      const crease=(1+.035*Math.sin(v*78+2*s+5*c)*bell(v,.54,.087))
      const width=curve(sections,v,3)*taper*crease
      const z=curve(sections,v,2)+c*curve(sections,v,c>0?4:5)*crease
      const y=curve(sections,v,1)+smooth(.37,-.69,c)*smooth(.54,.025,v)*59
      return convert(width*s,y,z)
    }
    boot.grid(54,52,(u,v)=>boot.add(last(u,v),u,v))
    sole.grid(54,9,(u,v)=>{
      const p=last(u,0)
      p.x=x+(p.x-x)*(1+.038*Math.sin(v*3.14))
      p.y-=v*.0095
      sole.add(p,u,v,.58)
    },true)
    sole.grid(54,3,(u,v)=>{
      const p=last(u,0).lerp(convert(0,9,72),v)
      p.y-=.0095
      sole.add(p,u,v,.3)
    },true)
    for(const [sheet,lo,hi] of [[sole,.001,.072],[goldLine,.002,.007]] as const){
      sheet.grid(24,11,(u,v)=>{
        const w=5+(sheet===goldLine?.6:15*v**6)
        sheet.add(convert(Math.sin(u*TAU)*w,1+1000*(lo+v*(hi-lo)),Math.cos(u*TAU)*w-17-5*(1-v)),u,v)
      })
    }
    goldLine.grid(55,2,(u,v)=>goldLine.add(last(u,.886+v*.009),u,v))
  }
  function rigBoot(g:BufferGeometry,rigid=false){
    const p=g.getAttribute('position'),ids=new Uint8Array(p.count*4),weights=new Float32Array(p.count*4)
    for(let i=0;i<p.count;i++){const side=p.getX(i)>0?1:0,foot=9+3*side,calf=foot-1,w=rigid?1:1-smooth(.136,.209,p.getY(i));ids.set([foot,calf,0,0],i*4);weights.set([w,1-w,0,0],i*4)}
    g.setAttribute('jointIds',new BufferAttribute(ids,4));g.setAttribute('jointWeights',new Float32BufferAttribute(weights,4));return g
  }
  mesh(actor,rigBoot(boot.geometry()),leather(),'Calfskin · upper')
  mesh(actor,rigBoot(sole.geometry(),true),leather(),'Set-back heel')
  mesh(actor,rigBoot(goldLine.geometry(),true),metal,'Heel cap',false)
}
