import {Cloth, type Fabric} from './cloth'
import type {Body} from './body'
import {Look, weaveGLSL, smoothRadius} from './couture'
import {sleeves} from './sleeves'
import {block, horn, patch, stud} from './tailoring'
import {TAU,V,bell,mix,clamp,smooth} from './geometry'
import {gold,baseStart,finish,material} from './materials'

const suiting:Fabric={
  density:268,stretch:1.2e-5,bias:.000072,bend:2.7e-4,damping:7.8,
  memory:154,radius:.126,lift:.028,pull:.121,clearance:.005
}
function wool(type:number,shade='#d6bb97') {
  return material(weaveGLSL+`
  uniform float uPanel;
`+baseStart+`
  bool jacket=uPanel==1.;
  bool sleeve=uPanel==4.;
  bool detail=uPanel>1.5&&!sleeve;
  vec2 uv=vUV*(sleeve?vec2(.398,.64):detail?vec2(.113,.175):jacket?vec2(1.01,.53):vec2(1.22,.49));
  float seam=min(abs(vUV.x-.25),abs(vUV.x-.75))*.92;
  float dart=abs(abs(vUV.x-.5)-.102+.015*sin(vUV.y*4.));
  float edge=min(uv.x,(1.-vUV.x)*.113);
  if(detail)edge=min(edge,min(uv.y,(1.-vUV.y)*.175));
  else edge=min(seam,(1.-vUV.y)*.49);
  float stitch=thread(edge-.0039,(uv.x+uv.y),.00053,.0031);
  float panel=1.-.13*line(edge,.0018)-.15*line(edge,.00067)+.11*line(edge-.0016,.0005);
  if(jacket)panel+=(-.15*line(dart,.00099)+.043*line(dart-.0018,.00066))*smoothstep(.28,.44,vUV.y);
  float chevron=abs(fract(uv.x*157.)-.5);
  float pattern=sin((uv.y*605.+chevron*3.)*6.283);
  float lint=noise(uv*1380.)*.15+noise(uv*660.)*.071+noise(uv*63.)*.034;
  float yarn=.876+lint+.041*pattern*(1.-smoothstep(.00047,.00112,fwidth(uv.x)));
  vec3 pile=vec3(.08,.058,.039)*(.11+pow(1.-sat(dot(n,viewDir)),2.));
  color=(uColor*studio(n,viewDir,sh,ao,.09)*panel+pile+.018*spec(n,viewDir,uKey,11.))*yarn+.049*stitch;
  color*=gl_FrontFacing?1.:.85;
`+finish,{color:shade,uniforms:{uPanel:{value:type}}})
}
const sin=Math.sin,cos=Math.cos
function pleats(a:number,v:number) {
  const d=a*17+.16*sin(a*4)+.31*v
  const pinch=Math.tanh(2.3*sin(d))
  return smooth(.06,.8,v)*(.0128*pinch+.0055*sin(d-.74)+.0048*sin(a*9-v*.5))
}
export function createWool(body:Body){
  const look=new Look(body)
  const cloth=wool(0,'#ccb18d'), coat=wool(1), facing=wool(2,'#e5cdac'), trim=wool(3,'#bda17d')
  const buttons=horn(), brass=gold()
  const skirt=look.panel('Sunburst pleats',cloth,238,76,(u,v)=>{
    const a=(u-.5)*TAU,s=sin(a),c=cos(a)
    const y=mix(1.063,.598+.009*c+.004*sin(a*5),v)
    const k=smooth(.076,.63,v)
    const x=mix(body.at(y,0),-.024,k)
    const z=mix(body.at(y,1),.032,k)
    const w=.179+.078*v**1.45,depth=.123+.086*v**1.52
    const r=mix(smoothRadius(body,y,a)+.009,1/Math.hypot(s/w,c/depth),k)+pleats(a,v)
    const allowance=Math.max(0,.009-body.clearance(x+r*s,y,z+r*c))
    const p=new V(x+s*(r+allowance),y,z+c*(r+allowance))
    const inset=smooth(.687,.783,y)*smooth(.136,.067,Math.abs(p.z-.04))
    const edge=p.x>0?.196:-.228
    p.x=mix(p.x,p.x>0?Math.min(p.x,edge):Math.max(p.x,edge),inset)
    return p
  },{occlusion:(u,v)=>clamp(.92+.17*pleats((u-.5)*TAU,v)/.019-.18*bell(v,.24,.116),.48,1)})
  look.roll(skirt,'hem',.00225,cloth)
  const front=[[.5,1.209],[.537,1.283],[.569,1.362],[.614,1.429],[.673,1.504],[.72,1.548],[.82,1.53],[.85,1.405],[.89,1.36],[.95,1.348],[1,1.347]]
  const back=[[.5,1.474],[.59,1.486],[.65,1.503],[.72,1.548],...front.slice(6)]
  const torso=block(body,{
    front,back,width:.009,padding:.005,
    hem:a=>.936-.014*cos(a)-.014*bell(a,-.31,.24)+.006*sin(a),
    ease:(a,y)=>{
      const opening=.024*smooth(1.063,.92,y)
      const princess=bell(y,1.117,.113)*.004*sin(6*a+.48)
      const crease=.0026*sin(14*a+13*y)*bell(y,1.12,.186)+.0021*sin(72*y+2*a)*bell(y,1.209,.165)
      return .017+opening+princess+crease+.0043*bell(y,1.251,.06)
    }
  })
  const jacket=look.panel('Double breasted wool',coat,200,74,torso.atUV,{occlusion:(u,v)=>{
    const a=(u-.5)*TAU
    return .982-.12*bell(Math.abs(a),.56,.26)*bell(v,.29,.18)-.065*bell(v,.897,.052)
  }})
  look.roll(jacket,'top',.0024,coat,0,t=>smooth(.15,.174,Math.abs(Math.abs(t-.5)-.25)+.081))
  look.roll(jacket,'hem',.0027,coat)
  // Slanting double welt and curved flaps on each hip.
  const arms=[]
  for(const side of [-1,1]){
    const sleeve=sleeves(look,side,wool(4),buttons,brass)
    arms.push(new Cloth(sleeve,body,suiting,{cols:16,rows:16,limb:side<0?2:3,fitted:true,travel:.05,
      pin:(_x,y)=>smooth(1.268,1.165,y)}))
    patch(look,jacket,'Hip flap',facing,26,8,(u,v)=>{
      const a=side*(.33+.79*u)
      const y=1.057-.023*u-.041*v+.004*v*(2*u-1)**8
      return [...torso.uv(a,y),.0016+.002*Math.sin(Math.PI*u)+.002*v]
    })
    patch(look,jacket,'Welt',trim,22,3,(u,v)=>{
      const a=side*(.322+.799*u)
      return [...torso.uv(a,1.061-.023*u-.007*v),.005]
    })
    // Notched lapel and a separate turn-back. The lapel overhangs the shell.
    patch(look,jacket,'Peak lapel',facing,18,42,(u,v)=>{
      const h=mix(1.44,side>0?1.171:1.174,v)+.027*u*(1-v)
      const aMin=mix(.463,side>0?-.014:.015,v)
      const spread=(.437+.135*sin(v*Math.PI))*(1-v**1.6)
      const a=side*(aMin+u*spread)
      return [...torso.uv(a,h),.002+.007*sin(Math.PI*u)*(1-v**4)+.004*u*(1-v)]
    })
    patch(look,jacket,'Collar stand',facing,17,14,(u,v)=>{
      const a=side*mix(.65+.162*u,.456+.29*u,v)
      const h=mix(1.533,1.426+.031*u,v)
      return [...torso.uv(a,h),.005+.011*sin(Math.PI*u)+.005*v]
    })
    for(const [h,a] of [[1.181,.394],[1.109,.322],[1.038,.248]]){
      const [u,v]=torso.uv(side*a,h)
      stud(look,jacket,u,v,.0104,.0016,buttons,brass)
    }
    // Discreet back belt tabs.
    patch(look,jacket,'Martingale',coat,26,6,(u,v)=>{
      const a=side*(Math.PI-.92*u)
      return [...torso.uv(a,1.142-.033*v+.008*u),.005]
    })
    stud(look,jacket,...torso.uv(side*(Math.PI-.78),1.131),.0073,.0052,buttons,brass)
  }
  patch(look,jacket,'Breast pocket',facing,22,5,(u,v)=>{
    const a=.494+.478*u
    return [...torso.uv(a,1.347+.013*u-.014*v),.0024+.002*sin(Math.PI*v)]
  })
  patch(look,jacket,'Overlapping facing',trim,4,48,(u,v)=>{
    const a=-.127-.08*smooth(0,1,v)+.026*u
    return [...torso.uv(a,mix(1.195,.932,v)),.0013+.001*sin(u*Math.PI)]
  })
  look.cloths.push(
    new Cloth(skirt,body,suiting,{cols:42,rows:17,pin:(_x,_y,_z,_u,v)=>smooth(.21,.434,v)}),
    new Cloth(jacket,body,suiting,{cols:36,rows:19,fitted:true,travel:.077,
      pin:(_x,y)=>smooth(1.34,1.265,y)*(.03+.97*smooth(1.114,.977,y))}), ...arms
  )
  return look
}
