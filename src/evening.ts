import {Cloth,type Fabric,charmeuse} from './cloth'
import type {Body} from './body'
import {Look,fit,smoothRadius,weaveGLSL} from './couture'
import {TAU,V,mix,clamp,smooth,bell} from './geometry'
import {material,baseStart,finish,gold} from './materials'

// Two new original pattern blocks, not colour swaps: a diagonal-cut satin
// midi and a sculpted bell gown in a heavier woven evening fabric.
function satin(color:string,beaded:boolean){
  return material(weaveGLSL+baseStart+`
    vec2 uv=vUV*vec2(1.4,1.02);
    float seam=min(abs(vUV.x-.25),abs(vUV.x-.75));
    float seamLight=1.-.16*line(seam,.0016)+.06*line(seam-.003,.0012);
    float grain=noise(uv*2100.)*.07+noise(uv*550.)*.035;
    vec3 lamp=studio(n,viewDir,sh,ao,.17);
    float specular=spec(n,viewDir,uKey,${beaded?'63.':'43.'});
    float warp=pow(sat(dot(n,normalize(uKey+viewDir))),21.);
    vec3 pearl=mix(vec3(.78,.91,.96),vec3(1.,.95,.84),${beaded?'1.':'0.'});
    color=uColor*lamp*(.91+grain)*seamLight;
    color+=pearl*(.13*warp+.24*specular)*sh*ao+boxes(refl,.26)*(.011+.019*fres);
    color+=uColor*.18*fres*ao;
    ${beaded?'vec2 grid=abs(fract(vUV*vec2(128.,93.))-.5); float beads=(1.-smoothstep(.06,.22,length(grid)))*(.35+.65*noise(floor(vUV*vec2(128.,93.)))); color+=beads*.07*pearl*(.4+.6*specular);':''}
    color*=gl_FrontFacing?1.:.73;
  `+finish,{color})
}
const brocade:Fabric={density:182,stretch:1.7e-5,bias:1.25e-4,bend:8.3e-4,damping:6.4,memory:116,radius:.128,lift:.033,pull:.18,clearance:.0055}
function evening(body:Body,opal:boolean){
  const look=new Look(body)
  const drape=satin(opal?'#bca47d':'#07565c',opal),upper=satin(opal?'#dcbea1':'#0b6e75',opal),binding=satin(opal?'#e0c5a0':'#164a51',opal)
  const fabric=opal?brocade:{...charmeuse,density:108,damping:5.8,memory:101}
  const a=(u:number)=>(u-.5)*TAU
  const waist=(t:number)=>1.10+.013*Math.cos(t-.55)
  const corset=look.panel(opal?'Opaline sculpted corset':'Nocturne diagonal satin bodice',upper,184,64,(u,v)=>{
    const t=a(u),s=Math.sin(t),c=Math.cos(t)
    const top=(opal?1.397+.015*c+.012*Math.cos(t*2):1.395+.026*s+.017*Math.cos(t*2))-.068*smooth(.68,1,Math.abs(s))
    const y=mix(top,waist(t)-.012,v)
    const piped=opal?.0018*Math.cos(t*10)*smooth(.08,.34,v):.0032*Math.sin(74*y+4*t)*bell(v,.62,.42)
    return fit(body,y,t,.011+piped+.003*Math.sin(Math.PI*v))
  },{occlusion:(_u,v)=>.95-.1*bell(v,.98,.065)})
  look.roll(corset,'top',.00145,binding)
  const skirt=look.panel(opal?'Opaline structured fluted bell':'Nocturne asymmetric petal hem',drape,208,88,(u,v)=>{
    const t=a(u),s=Math.sin(t),c=Math.cos(t)
    const edge=opal?.086+.028*c+.028*Math.sin(2*t+.5):.465+.123*Math.cos(t+.6)+.035*Math.sin(3*t)
    const y=mix(waist(t)+.006,edge,v)
    const bloom=smooth(.22,.99,v)*smooth(.82,.50,y)
    const rx=opal?.198+.185*bloom:.177+.082*bloom
    const rz=opal?.137+.211*bloom:.13+.065*bloom
    const shape=1/Math.hypot(s/rx,c/rz)
    const natural=smoothRadius(body,y,t)+.012
    const fluted=(opal?.028:.017)*Math.sin((opal?12:7)*t+v*1.5+.36*Math.sin(t*3))*(smooth(.12,.85,v))
    const r=Math.max(natural,mix(natural,shape,smooth(.15,.48,v))+fluted)
    const x=body.at(y,0),z=body.at(y,1),p=new V(x+s*r,y,z+c*r)
    const correction=Math.max(0,.010-body.clearance(p.x,y,p.z))
    p.x+=s*correction;p.z+=c*correction
    return p
  },{occlusion:(u,v)=>clamp(.92+.05*Math.cos(a(u)*12)-.11*bell(v,1,.045),.65,1)})
  look.roll(skirt,'hem',opal?.0021:.0017,binding)
  const band=look.panel(opal?'Sculpted metallic waist facing':'Folded satin waist sash',binding,184,13,(u,v)=>{
    const t=a(u),y=waist(t)+.022-.042*v
    return fit(body,y,t,.019+.004*Math.sin(v*Math.PI))
  })
  look.roll(band,'top',.0011,opal?gold():binding)
  look.roll(band,'hem',.0012,binding)
  look.cloths.push(new Cloth(skirt,body,fabric,{cols:44,rows:27,pin:(_x,_y,_z,_u,v)=>smooth(0,.14,v)}),
    new Cloth(corset,body,fabric,{cols:36,rows:12,fitted:true,pin:(_x,y,_z,_u,v)=>smooth(.075,.21,v)*smooth(1,.85,v)*smooth(1.35,1.30,y)}))
  return look
}
export const createNocturne=(body:Body)=>evening(body,false)
export const createOpaline=(body:Body)=>evening(body,true)
