// Macro studies for the selector. Reuse the live garment materials on a
// small gathered piece, with the same light, camera and display transform.
import {Surface,V,bell,mesh,clamp} from '../src/geometry'
import type {Wardrobe} from '../src/wardrobe'
import type {Studio} from '../src/studio'
import {idle} from '../src/materials'

export function photograph(s:Studio,w:Wardrobe,index:number){
  const obj=w.looks[index].panels.find(p=>['One-shoulder corsage','Sunburst pleats','Left kick flare'].includes(p.object.name))!.object
  s.actor.clear()
  const swatch=new Surface()
  const dx=[.116,.052,.067][index]
  swatch.grid(260,260,(u,v)=>{
    const x=(u-.5)*1.82,y=(v-.5)*1.82
    const a=x*.8-y*.52+.067*Math.cos(4.9*y+1.2)+.047*Math.sin(5.52*x-2*y)
    const t=a*14.3+.31*Math.sin(a*5.72)+.82*x
    let z=0,shade=0,r=0,k=0
    if(index===0){
      const l=Math.sin(t)+.28*Math.sin(2*t-.6)+.214*Math.cos(3.7*t+4*y)*bell(y,.52,.34)
      z=.069*l+.039*Math.sin(6.17*x+2*y)
      shade=.808+.218*l
      r=.5+a*dx/.88;k=.55-dx*(y+x*.42)/.28
    }else if(index===1){
      const b=x*.61-y*.74-.11*y*y+.046*Math.sin(4.7*x)
      z=.092*Math.sin(8.6*b-.21)-.052*bell(b,.33,.064)+.052*bell(b,-.28,.12)
      shade=.873+z*1.42-.17*bell(b,.33,.112)
      r=.5+dx*b/1.22;k=.43-dx*(y*.69+x*.75)/.49
    }else {
      const b=x*.845-y*.53+.057*Math.cos(3.5*y)+.082
      z=.04*Math.sin(b*10.)-.027*bell(b,0,.031)+.014*Math.sin(5*x+2*y)
      shade=.84+1.8*z-.18*bell(b,-.001,.045)
      r=.25+dx*b/.74;k=.4-dx*(.845*y+.53*x)/.72
    }
    swatch.add(new V(x*dx,1+y*dx,z*dx),r,k,clamp(shade))
  })
  mesh(s.actor,swatch.geometry(),obj.material,'Studio proof')
  Object.assign(s,{framing:dx,aim:1,targetX:0,targetZ:0,yaw:0,tilt:0,offset:0})
  idle(0,0)
  s.draw()
}
