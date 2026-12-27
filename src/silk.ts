import {TorusGeometry} from 'three'
import {Cloth, charmeuse} from './cloth'
import {Look, fit, silk, smoothRadius} from './couture'
import {TAU,V,bell,curve,mix,clamp,smooth,mesh} from './geometry'
import {gold} from './materials'
import type {Body} from './body'

const S=Math.sin,C=Math.cos
const angle=(u:number)=>(u-.5)*TAU
const waist=(a:number)=>1.141+.019*S(a+.32)-.009*C(a*2)
const cut=[
 // drop, width, depth, horizontal and sagittal balance of the train
 [0,.125,.089,-.019,.056],[.05,.149,.098,-.025,.049],[.106,.174,.114,-.027,.032],
 [.175,.187,.128,-.029,.022],[.24,.195,.135,-.026,.025],
 [.33,.195,.151,-.023,.029],[.47,.211,.166,-.022,.035],
 [.61,.244,.192,-.019,.029],[.78,.309,.255,-.029,-.001],
 [.91,.401,.36,-.071,-.058],[1,.526,.515,-.118,-.129]
]
function folds(a:number,v:number) {
  // Soft ridges of unequal width. The grain runs on the bias; secondary
  // folds begin lower on the dress than the main gores.
  const f=a+.04*S(a*4+v*2.1)+.062*S(3*a-.4-2*v)+.113*v+.068*S(1.7*v+.2)
  const k=12*f+.49*S(5*f+v*2.7)+.67*S(3*f-1.3)
  const fluted=S(k)*.63+.18*S(2*k-.93)+.23*S(8*f+.8)+.24*S(16*f+2.6*v)
  const sub=S(24*f+2*S(a*4+v)+2.2*v)+.58*C(31*f-1.9*v+.44*S(12*f))
  const amp=.006*smooth(.015,.25,v)+.058*smooth(.11,1.1,v)+.029*v**5
  const fall=1+.22*S(3*a+1.4)+.14*C(5*a+v)+.23*Math.max(0,-C(a))
  return fall*(amp*fluted+sub*(.0018+.009*v**2)*smooth(.075,.46,v))
}
function bias(a:number,y:number){
  const d=y-1.13-.089*S(a+.3)
  return (.0035*S(d*117+2*a)+.0017*S(d*151+6*a+.7)+.0032*S(d*78-.6))*bell(y,1.12,.088)
}
export function createSilk(body:Body){
  const look=new Look(body)
  const skirt=silk(0), bodice=silk(1), scarf=silk(2)
  function skirtCut(u:number,v:number) {
    const a=angle(u),s=S(a),c=C(a)
    const edge=.009+.037*smooth(.56,.99,c)+.006*(1+S(3*a+1.2))+.004*C(9*a)+.002*S(15*a)
    const y=mix(waist(a)+.004,edge,v)+.016*S(a*2+.7)*v*(1-v)
    const rx=curve(cut,v,1),rz=curve(cut,v,2)
    const blend=smooth(.11,.37,v)
    const x=mix(body.at(y,0),curve(cut,v,3),blend)
    const z=mix(body.at(y,1),curve(cut,v,4),blend)
    const r=1/Math.hypot(s/rx,c/rz)
    const fitted=smoothRadius(body,y,a)+.0086+.009*smooth(.01,.23,v)+bias(a,y)*smooth(.00,.055,v)
    const flared=Math.max(r,fitted)
    const target=mix(fitted,flared,smooth(.084,.32,v)) + folds(a,v)
    const span=mix(target,r+folds(a,v),smooth(.28,.44,v))+.006*bell(a,.74,.46)*bell(v,.347,.133)
    const xx=x+s*span,zz=z+c*span
    const correction=Math.max(0,.007-body.clearance(xx,y,zz))
    return new V(xx+s*correction,y,zz+c*correction)
  }
  const shell=look.panel('Bias skirt · eight gores',skirt,208,108,skirtCut,{occlusion:(u,v)=>{
    const a=angle(u),shade=folds(a,v)/(.005+.043*v*v+.013*v)
    return clamp(.894+.142*shade-.15*bell(v,.015,.031)-.14*bell(v,1,.047),.5,1)
  }})
  look.roll(shell,'hem',.00165,skirt)
  // The top boundary runs up the neckline, over the shoulder and back
  // down to the armhole. The same 3D edge belongs to both sewn panels.
  const neckline=[
    [0,1.344],[.09,1.349],[.15,1.38],[.21,1.394],[.31,1.397],[.47,1.41],[.56,1.436],
    [.63,1.476],[.68,1.505],[.704,1.521],[.72,1.532],[.78,1.522],
    [.826,1.518],[.843,1.478],[.86,1.404],[.89,1.358],[.947,1.353],[1,1.351]
  ]
  const shoulder=[
    [0,.078,1.539],[.23,.094,1.53],[.5,.108,1.526],[.8,.128,1.522],[1,.144,1.519]
  ]
  function bust(u:number,v:number){
    const a=angle(u), s=S(a),c=C(a),front=c>=0
    const t=Math.asin(s)/Math.PI+.5,high=curve(neckline,t)
    const arch=clamp((t-.72)/.105)
    const sewn=t>=.71999&&t<=.82501
    const peak=curve(shoulder,arch,2)-.0022
    const cap=smooth(.49,.71999,t)*smooth(.852,.82501,t)
    const length=mix(high,peak,cap)
    const top=length+.0025*cap*S(arch*13.7)+.002*cap
    const easeV=v*(1.+cap*(1.-v)*(-.96+.7*v))
    const y=mix(top,waist(a)-.004,easeV)
    const d=y-waist(a)
    const cross=smooth(.01,.3,d)
    const datum=d-(.065+.047*cross)*s+.038*c*cross
    const phase=datum*(104-19*cross)+1.14*S(2*a+1.4*cross)+.7*C(d*31+a)
    const radius=clamp((1.45-y)*11)
    const folds=(.0051*S(phase)+.002*C(phase*2-.7)+.002*S(158*datum+4*C(a))+bias(a,y)*.69)
    const side=smooth(.8,1.,Math.abs(s))*smooth(1.22,1.416,y)
    const allowance=mix(Math.max(.005,mix(.012+folds*(.71+.23*c)*radius+.002*S(3*a+7*y),.010,smooth(.034,.008,Math.abs(d)))),.0052,side)
    const edge=.006*bell(easeV,.027,.031)*(1-cap)*(.58+.42*Math.abs(c))
    const q=fit(body,Math.min(y,1.438),a,allowance+edge)
    q.y=y
    if(y>1.387){
      // A round shoulder section with eased folds. Interpolation follows the
      // shoulder normal, rather than extending a vertical tube through it.
      const x=curve(shoulder,arch,1)
      const fitX=mix(q.x,x,smooth(.53,.72,t)*smooth(.915,.825,t))
      const rise=smooth(1.39,1.488,y)
      const h=clamp((peak+.002-y)/.124)
      const dz=(front?.121:.087)*Math.sqrt(Math.max(0,1-(1-h)**2))
      const easing=cap*(.004*S(13.7*arch-10*(y-1.5))+.0019*S(28*arch+2.3))
      const over=sewn?.12*smooth(1.,.85,v)*smooth(.06,0.,v):0
      const soft=Math.sqrt(Math.max(0,((t>.82501?peak+.005:top)-y)/.124))
      const archZ=.014+(front?1:-1)*(dz+easing+.004)
      const shoulderZ=.014+(front?1:-1)*(front?.112:.095)*soft*Math.sqrt(Math.max(0,2-soft*soft))
      const z=mix(archZ,shoulderZ,smooth(.65,.72,t)*smooth(.854,.825,t))
      q.x=mix(q.x,fitX,rise)
      q.z=mix(q.z,z,rise*smooth(.432,.64,t)*smooth(.93,.867,t))
      if(sewn)q.z+=over*(front?1:-1)*v
    }
    if(!front) q.z-=.007*smooth(1.37,1.42,y)*smooth(1.51,1.455,y)*smooth(.5,.76,t)
    return q
  }
  const corsage=look.panel('One-shoulder corsage',bodice,200,56,bust,{occlusion:(_u,v)=>.958-.082*bell(v,.973,.046)})
  look.roll(corsage,'top',.0011,bodice)
  // Bound bias strip along the low waist.
  const band=look.panel('Waist binding',scarf,168,10,(u,t)=>{
    const a=angle(u),y=waist(a)+.018-.035*t
    const r=.015+.25*bias(a,y)+.0045*S(Math.PI*t)+.003*bell(S(a),-.59,.4)*Math.max(C(a),0)
    return fit(body,y,a,r)
  })
  look.roll(band,'top',.0012,scarf)
  look.roll(band,'hem',.0013,scarf)
  const buckle=gold()
  const clasp=mesh(look.group,new TorusGeometry(.025,.004,12,60),buckle,'Cast brass slide')
  const at=fit(body,waist(-.85),-.85,.025)
  clasp.position.copy(at)
  clasp.rotation.set(-.07,-.54,-.44)
  clasp.scale.x=.72
  look.cloths.push(
    new Cloth(shell,body,charmeuse,{
      cols:44,rows:30,train:true,
      pin:(_x,_y,_z,_u,v)=>smooth(0,.132,v)
    }),
    new Cloth(corsage,body,charmeuse,{
      cols:36,rows:10,fitted:true,
      pin:(x,y,_z,_u,v)=>smooth(.054,.23,v)*smooth(1,.83,v)*smooth(1.351,1.292,y)*smooth(.165,.127,Math.abs(x))
    })
  )
  return look
}
