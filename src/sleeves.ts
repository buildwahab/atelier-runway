import type {Look} from './couture'
import {V,TAU,curve,bell,smooth,mix} from './geometry'
import type {ShaderMaterial} from 'three'
import {stud} from './tailoring'

export function sleeves(look:Look,side:number,main:ShaderMaterial,buttons:ShaderMaterial,metal:ShaderMaterial){
  // Interpolate a sleeve head from the armscye to the biceps line, then
  // follow the bend of the actual posed elbow.
  const positive=side>0
  const armhole=look.panels[1]
  const front:InstanceType<typeof V>[]=[],back:InstanceType<typeof V>[]=[]
  for(let j=0;j<=18;j++){
    front.push(armhole.cut(.5+side*(.16+.005*j),0))
    back.push(armhole.cut(.5+side*(.34-.005*j),0))
  }
  const lower=positive?[
    [0,1.3,.212,-.008,.054,.065],
    [.19,1.241,.214,-.019,.055,.066],
    [.38,1.172,.22,-.03,.058,.061],
    [.56,1.112,.224,-.015,.055,.059],
    [.79,1.035,.231,.009,.049,.052],
    [1,.955,.239,.033,.048,.048]
  ]:[
    [0,1.3,.216,.002,.053,.062],
    [.19,1.241,.228,-.004,.056,.061],
    [.38,1.172,.247,-.016,.055,.061],
    [.56,1.112,.261,-.011,.054,.059],
    [.79,1.035,.274,.009,.049,.053],
    [1,.937,.283,.033,.046,.051]
  ]
  function cut(u:number,v:number) {
    const a=(u-.5)*TAU,s=Math.sin(a),c=Math.cos(a)
    const f=(t:number)=>curve(lower,(v-.329)/.671,t)
    const outside=s*side
    const dart=bell(v,.59,.115)*(.00185*Math.sin(145*v+2*s)+.0025*Math.cos(88*v+3.5*s))
    const ridge=.0018*Math.cos(6*a+4*v)*smooth(.33,.71,v)
    let x=side*f(2)+s*(f(4)+dart+ridge)
    let y=f(1)+.012*outside*smooth(.79,1.,v)
    let z=f(3)+c*(f(5)+dart+ridge)
    if(v<.329){
      const rise=1-v/.329,arc=Math.sin(Math.PI*rise*.5)
      const f=Math.acos(Math.max(-1,Math.min(1,outside)))*36/Math.PI
      const edge=f<5?f/5:f<10?1+(f-5)/5:f<17?2+(f-10)/7:f<20?3+(f-17)/3:f<24?4+(f-20)*.5:f-18
      const pts=c>0?front:back
      const i=Math.min(17,Math.floor(edge))
      const seam=pts[i].clone().lerp(pts[i+1],edge-i)
      const outer=smooth(-.25,1.,outside)
      x=mix(x,seam.x,rise**(1.35+outer*3.4))
      y=mix(1.3,seam.y,arc)
      z=mix(z,seam.z,rise)+c*.019*Math.sin(Math.PI*rise)
    }
    return new V(x,y,z)
  }
  const sleeve=look.panel('Curved wool sleeve',main,72,70,cut)
  look.roll(sleeve,'hem',.0027,main)
  for(let k=0;k<3;k++)stud(look,sleeve,positive?.833:.167,.954-k*.046,.0053,.0017,buttons,metal)
  return sleeve
}
