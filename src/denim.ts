import {Cloth,type Fabric} from './cloth'
import type {Body} from './body'
import {Look, weaveGLSL, fit} from './couture'
import {patch,stud} from './tailoring'
import {TAU,V,bell,curve,mix,clamp,smooth} from './geometry'
import {gold,baseStart,finish,material} from './materials'

const raw:Fabric={
  density:409,stretch:.000008,bias:.000043,bend:.000114,damping:8.8,
  memory:215,radius:.149,lift:.018,pull:.078,clearance:.003
}
const sin=Math.sin,cos=Math.cos
const angle=(u:number)=>(u-.5)*TAU
function indigo(type:number,base='#243b5d'){
  return material(weaveGLSL+`
  uniform float uPanel;
`+baseStart+`
  bool trouser=uPanel==0.;
  bool yoke=uPanel==1.;
  bool corset=uPanel==2.;
  bool belt=uPanel==3.;
  bool pocket=uPanel==4.;
  vec2 extent=trouser?vec2(.74,.72):yoke?vec2(.74,.34):corset?vec2(.86,.267):
              belt?vec2(.82,.047):pocket?vec2(.123,.139):vec2(.022,.18);
  vec2 uv=vUV*extent;
  float seam=min(abs(vUV.x-.25),abs(vUV.x-.75))*extent.x;
  if(yoke)seam=min(seam,.96*min(abs(vUV.x-.5),min(vUV.x,1.-vUV.x)));
  float edge=min(uv.y,extent.y-uv.y);
  if(trouser)edge=extent.y-uv.y;
  if(yoke) edge=9.;
  if(pocket||uPanel>4.)seam=min(uv.x,extent.x-uv.x);
  if(belt)seam=10.;
  float cut=abs(vUV.x-.5);
  float bone=abs(cut-(.066-.021*vUV.y+.006*sin(4.*vUV.y)))*.86;
  if(corset)seam=min(seam,min(bone,abs(cut-.15-.019*sin(3.21*vUV.y))*.86));
  float welt=min(edge,seam);
  if(trouser)uv.y+=.34;
  float twist=sin(uv.x*5900.+uv.y*9230.);
  float scale=1.-smoothstep(.00018,.00052,max(fwidth(uv.y),fwidth(uv.x)));
  float speckle=noise(uv*1681.)*.24+noise(uv*790.)*.123+noise(uv*116.)*.06;
  float warp=noise(uv*vec2(940.,47.));
  float weave=(.71+speckle+.167*warp+.122*twist*scale)*twill(uv);
  float worn=.15*noise(uv*vec2(22.,94.))+.22*noise(uv*8.)+.73;
  float wash=trouser?bell((vUV.y-.27)*3.4)*bell((vUV.x-.5)*9.):0.;
  if(trouser)wash*=smoothstep(.0,.18,vUV.y);
  if(yoke) wash=.65*bell((abs(vUV.x-.5)-.091)*16.)*bell((vUV.y-.78)*5.)*(1.-smoothstep(.83,1.,vUV.y));
  float fade=bell((welt-.0035)*182.);
  float recess=1.-.47*line(seam,.0011)-.24*line(edge,.0012);
  float stitches=thread(seam-.0033,uv.y,.00042,.0044)+(pocket||belt||uPanel>4.?thread(seam-.0071,uv.y,.00044,.0044):0.)
     +thread(edge-.004,uv.x,.00047,.0043)+thread(edge-.008,uv.x,.00044,.0043);
  vec3 ink=mix(uColor,vec3(.17,.254,.41),.23*fade+.106*wash);
  ink*=corset&&cut<.063?.82:1.;
  vec3 light=studio(n,viewDir,sh,ao,.07);
  color=ink*light*weave*worn*recess;
  color+=.012*spec(n,viewDir,uKey,28.)+.026*fres*ao;
  color=mix(color,vec3(.68,.37,.124)*light,sat(stitches)*.955);
  color*=gl_FrontFacing?1.:.75;
`+finish,{color:base,uniforms:{uPanel:{value:type}}})
}

export function createDenim(body:Body){
  const look=new Look(body)
  const jeans=indigo(0),yoke=indigo(1),top=indigo(2,'#274367')
  const waist=indigo(3,'#172e56'),pocket=indigo(4),strip=indigo(5,'#1d3254'),metal=gold()
  const blockY=(a:number)=>1.13+.01*sin(a)
  function hips(u:number,v:number){
    const a=angle(u),s=sin(a),c=cos(a),y=mix(blockY(a),.814,v)
    const horizontal=.003*sin(83*y+7*s)*bell(v,.72,.21)*Math.max(0,c)
    const stitch=-.0017*bell(s,0,.037)+.0014*bell(Math.abs(s),.065,.024)
    const whisper=.0022*sin(103*y+8*s)*bell(v,.657,.21)*Math.max(0,c)
    const eased=.011+.005*smooth(.1,.8,v)+horizontal+.0016*sin(8*a+4*v)+stitch+whisper
    const p=fit(body,y,a,eased)
    p.x=mix(p.x,clamp(p.x,-.224,.185),smooth(.1,.66,v))
    return p
  }
  const hip=look.panel('High rise · yoke',yoke,192,54,hips)
  const belt=look.panel('Raised waistband',waist,144,10,(u,v)=>{
    const a=angle(u)
    return fit(body,blockY(a)+.021-.047*v,a,.0156+.002*sin(v*Math.PI))
  })
  look.roll(belt,'hem',.0019,waist)
  look.roll(belt,'top',.0019,waist)
  for(const sign of [-1,1]){
    for(const t of [.085,.218,.367,.475]){
      patch(look,belt,'Belt carrier',strip,5,12,(u,v)=>[.5+sign*t+(u-.5)*.02,v,.0011+.001*sin(v*Math.PI)])
    }
    const rivet=(u:number,v:number)=>stud(look,hip,.5+sign*u,v,.0038,.0011,metal,metal)
    patch(look,hip,'Rivet pocket',pocket,26,21,(u,v)=>{
      const begin=.079+.076*smooth(0,.92,u)
      const t=mix(.071+.018*v,.235,u)
      return [.5+sign*t,mix(begin+.163*Math.sin(.51*Math.PI*u),.494-.023*u,v),.0016+.002*(1-v)*Math.sin(u*Math.PI)]
    })
    rivet(.084,.106);rivet(.225,.315)
    patch(look,hip,'Back patch pocket',pocket,25,22,(u,v)=>{
      const t=mix(.301,.429,u)
      return [.5+sign*t,mix(.282+.049*u,.674-.082*Math.abs(u-.5)*2,v),.003+.0018*sin(u*Math.PI)]
    })
    rivet(.307,.295);rivet(.423,.329)
  }
  stud(look,belt,.5,.485,.009,.0011,metal,metal)
  patch(look,hip,'Fly shield',strip,10,19,(u,v)=>[.496+.029*u,.055+(.45-.046*u*u)*v,.002])
  const corset=look.panel('Denim bustier',top,172,64,(u,v)=>{
    const a=angle(u),s=sin(a),c=cos(a)
    const front=smooth(-.24,.48,c)
    const rise=mix(1.385,1.404+.02*bell(Math.abs(a),.47,.29),front)
    const edge=mix(rise,1.347,smooth(.68,.97,Math.abs(s)))
    const y=mix(edge,blockY(a)-.002,v)
    const dart=.003*bell(Math.abs(a),.456-.084*v,.05)+.003*bell(Math.abs(a),1.01,.047)
    const crimp=.0024*sin(y*98-4*a)*bell(y,1.2,.067)+.0016*cos(a*18+v*2)
    const room=mix(.012+dart+crimp,.0047,smooth(.78,1.,Math.abs(s))*smooth(1.22,1.34,y))
    return fit(body,y,a,room)
  })
  look.roll(corset,'top',.0025,top)
  patch(look,corset,'Front placket',strip,14,56,(u,v)=>[.5+.035*(u-.5),v,.0027+.001*sin(u*Math.PI)])
  for(let i=0;i<6;i++)stud(look,corset,.5,.062+i*.152,.0076,.004,metal,metal)
  for(const sign of [-1,1]){
    const limb=sign<0?0:1
    const hull=body.limbs[limb]
    const shape=[
      [0,.094,.111],[.18,.089,.107],[.36,.084,.096],[.49,.086,.093],
      [.62,.091,.095],[.73,.097,.099],[.89,.105,.116],[1,.113,.134]
    ]
    const mid=-.025
    const leg=look.panel(sign===1?'Left kick flare':'Right kick flare',jeans,96,92,(u,v)=>{
      const a=angle(u),s=sin(a),c=cos(a),outer=s*sign
      const inner=Math.min(0,outer)
      const yTop=.814+.054*inner
      const y=mix(yTop,.088+.012*c+.006*sin(4*a)+.006*sin(7*a+sign),v)
      let x=hull.at(y,0),z=hull.at(y,1)+.02*smooth(.704,1,v)
      const press=.0053*cos(6*a+v*1.3)+.004*sin(4*a+v*1.7)+.0055*bell(a,.044,.169)
      const creases=.006*sin(v*73+3*cos(a+.3))*bell(v,.41,.089)
        +.005*sin(94*v+6*c)*bell(v,.88,.103)
      const flare=curve(shape,v,1),depth=curve(shape,v,2)
      const radial=1/Math.hypot(s/flare,c/depth)
      const r=Math.max(hull.radius(y,a)+.0065,radial+press+creases)
      x+=s*r;z+=c*r
      const p=outer>=-1e-6?hips(u,1):new V(mid,yTop,mix(hips(0,1).z,hips(.5,1).z,.5+.5*c))
      const t=smooth(0,.186,v)
      const target=new V(mix(p.x,x,t),y,mix(p.z,z,t))
      if(v>0){
        const separate=body.at(y,0)-.27*(target.z-body.at(y,1))*smooth(.805,.47,y)
        target.x=separate+sign*Math.max((target.x-separate)*sign,.0012*t)
        const temp=new Float32Array(target.toArray())
        hull.project(temp,0,.0044)
        body.limbs[1-limb].project(temp,0,.003)
        target.fromArray(temp)
      }
      return target
    },{occlusion:(u,v)=>1-.025*smooth(0,.13,v)-.14*bell(v,.997,.018)-.15*bell(u,.5-.25*sign,.082)})
    // The yoke and outside of each leg have the same material coordinates.
    // Match normals on that top row even after recomputing deformed normals.
    leg.join=()=>{
      const from=hip.object.geometry.attributes.normal,to=leg.object.geometry.attributes.normal
      const vec=new V(),ref=new V()
      for(let i=0;i<=leg.columns;i++){
        const u=i/leg.columns
        if(sign*sin(angle(u))<-.00001)continue
        ref.fromBufferAttribute(from,hip.rows*(hip.columns+1)+Math.round(u*hip.columns))
        for(let j=0;j<4;j++){
          const id=j*(leg.columns+1)+i
          vec.fromBufferAttribute(to,id).lerp(ref,smooth(4,0,j)).normalize()
          to.setXYZ(id,vec.x,vec.y,vec.z)
        }
      }
      to.needsUpdate=true
    }
    look.roll(leg,'hem',.0026,jeans)
    look.cloths.push(new Cloth(leg,body,raw,{limb,cols:22,rows:24,pin:(_x,_y,_z,_u,v)=>smooth(.115,.274,v)}))
  }
  look.cloths.push(new Cloth(corset,body,raw,{fitted:true,cols:36,rows:11,
    pin:(_x,y,_z,_u,v)=>smooth(.056,.25,v)*smooth(1,.79,v)*smooth(1.341,1.296,y)}))
  return look
}
