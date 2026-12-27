import {CatmullRomCurve3, Group, SphereGeometry, TorusGeometry} from 'three'
import type {Figure} from './body'
import {mesh, V, Surface, random, smooth} from './geometry'
import {baseStart, finish, material, gold, porcelain, skin} from './materials'

const irisShader='uniform vec3 uGaze;'+baseStart+`
  vec2 a=(vRest.xy-vec2(vRest.x>0.?.03207:-.02934,vRest.x>0.?1.68623:1.68591))*1000.;
  vec2 iris=(a-uGaze.xy-vec2(.04,.035))/5.91;
  float r=length(iris),angle=atan(iris.y,iris.x);
  float fibers=noise(vec2(angle*55.,r*3.))*.68+noise(vec2(angle*119.,r*5.))*.32;
  vec3 hazel=mix(vec3(.034,.017,.009),vec3(.19,.106,.042),fibers*bell((r-.64)*3.));
  hazel*=.69-.37*iris.y;
  hazel+=vec3(.07,.027,.006)*bell((r-.48)*12.)*noise(vec2(angle*19.,r*3.));
  hazel+=vec3(.014,.026,.009)*fibers*smoothstep(.55,.76,r);
  hazel*=.4+.6*smoothstep(.17,.54,r);
  hazel*=1.-.84*smoothstep(.78,.99,r);
  hazel=mix(vec3(.0025,.0013,.0011),hazel,smoothstep(.337,.393,r));
  vec3 white=mix(vec3(.423,.376,.339),vec3(.205,.102,.075),smoothstep(5.3,14.,abs(a.x)));
  float corner=smoothstep(8.,13.,a.x*(vRest.x>0.?-1.:1.));
  white*=.87+.13*noise(a*.81);
  float vein=bell(27.*(noise(a*vec2(.64,2.85)+2.*noise(a*.76))-.44));
  white=mix(white,vec3(.41,.145,.116),.66*corner+.18*vein*smoothstep(6.,11.,abs(a.x)));
  float lidAO=(1.-.64*smoothstep(-1.,4.1,a.y))*(1.-.65*smoothstep(4.,14.,abs(a.x)))*(1.-.49*smoothstep(2.,5.2,-a.y));
  color=mix(hazel,white,smoothstep(.948,1.072,r))*(.46+.39*sh)*lidAO;
  // The small convex window reflection follows the gaze and the actual lens.
  // Its position is independent of the pigmented iris layer.
  vec3 cornea=normalize(n+vec3(.034*iris,-.066)*bell(r*.71));
  vec3 reflected=reflect(-viewDir,cornea);
  vec3 clearcoat=boxes(reflected,.081);
  color+=clearcoat*.0072*(1.-.5*corner);
  color*=.71+.29*sat(dot(n,viewDir));
  color+=vec3(.133,.102,.089)*bell((a.y+4.59)*3.)*noise(vec2(a.x*1.8,0.));
  vec2 catchlight=iris+vec2(.28,-.307)-.47*(viewDir-cornea).xy;
  color+=vec3(1.,.976,.94)*(.77*bell(10.*catchlight.x)*bell(13.*catchlight.y)
      +.33*bell(32.*(catchlight.x-.145))*bell(10.*(catchlight.y+.031)));
  color+=vec3(.184,.169,.158)*bell((iris.x-.42)*16.)*bell((iris.y-.15)*31.);
  color+=vec3(.048)*smoothstep(.9,1.,r)*bell((a.y+4.25)*2.);
  color*=1.-.87*uBlink;
`+finish

export function createFace(actor:Group,figure:Figure){
  const {landmarks:lm,geometry,map}=figure
  const body=mesh(actor,geometry,skin(map),'Maëlle · skin & foundation')
  body.frustumCulled=false
  const eye=material(irisShader)
  const strokes=new Surface(),rand=random(177)
  const p=geometry.getAttribute('position'),ix=geometry.getIndex()!
  const patch:{a:InstanceType<typeof V>,e:InstanceType<typeof V>,f:InstanceType<typeof V>,det:number}[]=[]
  for(let i=0;i<ix.count;i+=3){
    const a=new V().fromBufferAttribute(p,ix.getX(i))
    if(a.y<1.68||a.y>1.73||a.z<.09)continue
    const e=new V().fromBufferAttribute(p,ix.getX(i+1)).sub(a)
    const f=new V().fromBufferAttribute(p,ix.getX(i+2)).sub(a)
    const det=e.x*f.y-e.y*f.x
    if(det>0)patch.push({a,e,f,det})
  }
  const brows=new Surface()
  for(const sign of [-1,1]){
    const arc=(t:number)=>.014+.007*Math.sin(t*2.32)-.006*smooth(.62,1,t)
    for(let j=0;j<306;j++){
      const t=rand()*.955, delta=rand()-.5
      const len=.0024+rand()*.0038
      const theta=(.3+rand()*.86)*(1-smooth(.05,.54,t))+.082-delta*.34
      const w=(.000083+rand()*.000172)*(1.-.36*smooth(.61,1,t))
      const hue=.51+.45*rand()
      brows.grid(1,3,(u,v)=>{
        const h=t+v*Math.cos(theta)*len/.044
        const x=.0016+sign*(.013+.044*h)
        const y=1.686+arc(h)+.006*(x-.0016)+delta*(.0058-.0036*h*h)+len*(v-.48)*Math.sin(theta+.28*(.6-v))+(u-.5)*w*(1.19-v)
        let z=.1
        for(let k=0;k<patch.length;k++){
          const {a,e,f,det}=patch[k]
          if(Math.abs(a.x-x)>.014||Math.abs(a.y-y)>.018)continue
          const s=((x-a.x)*f.y-(y-a.y)*f.x)/det
          const r=((y-a.y)*e.x-(x-a.x)*e.y)/det
          if(s>=0&&r>=0&&s+r<=1)z=Math.max(z,a.z+e.z*s+f.z*r)
        }
        brows.add(new V(x,y,z+.00027+.00043*Math.sin(v*Math.PI)),u,v,hue)
      })
    }
  }
  mesh(actor,brows.geometry(),material(baseStart+'color=vec3(.069,.03,.017)*ao*(.58+.56*studio(n,viewDir,sh,1.,.24))+.007*fres;'+finish),'Feathered brows',false)
  const metal=gold(),pearl=porcelain()
  for(let i=0;i<2;i++){
    const sign=i?1:-1
    const center=new V(...lm.eyes[i])
    const white=mesh(actor,new SphereGeometry(.01624,48,32),eye,'Hazel · limbus & cornea',false)
    white.position.copy(center)
    white.position.z+=.00019
    const liner=new Surface()
    const edges:CatmullRomCurve3[]=[],blink:CatmullRomCurve3[]=[]
    for(const upper of [true,false]){
      const points=upper?lm.upper:lm.lower
      const arc=new CatmullRomCurve3(points.map(([x,y,z])=>new V(center.x+sign*(x-lm.eyes[1][0]),y+center.y-lm.eyes[1][1],z+.00064)))
      const motion=new CatmullRomCurve3(points.map(([, , ,x,y,z])=>new V(x*sign,y,z)))
      edges.push(arc)
      blink.push(motion)
      if(upper){
        liner.grid(60,3,(u,v)=>{
          const r=arc.getPoint(u)
          r.z+=.00037*Math.sin(v*Math.PI)
          r.y+=(v-.11)*(.00018+.00074*Math.sin(u*Math.PI)+.00031*u)
          liner.add(r,u,v,.9,0,0,motion.getPoint(u))
        })
      }else{
        liner.grid(56,3,(u,v)=>{
          const t=.071+.76*u
          const r=arc.getPoint(t)
          r.z+=.00016*Math.sin(v*Math.PI)
          r.y+=(v-.29)*(.00016+.00028*Math.sin(u*Math.PI))
          liner.add(r,u,v,.81,1,0,motion.getPoint(t))
        })
      }
      const count=upper?106:41
      for(let k=0;k<count;k++){
        const t=.09+.89*(k+rand())/count
        const root=arc.getPoint(t), delta=motion.getPoint(t)
        const len=(upper?.0067:.00268)*(.61+rand()*.56)*(.31+.67*Math.sin(Math.PI*t)+.55*t)
        const slope=(t-.28)*1.75+.52*(rand()-.5)
        const w=(upper?.000174:.000102)*(.7+rand()*.6)
        strokes.grid(1,4,(u,v)=>{
          const p=root.clone().add(new V(sign*(len*v*slope+(u-.5)*w*(1.17-v)),len*v*(upper?.04+.68*v:-.57-.35*v),len*v*(.97-.39*v)))
          const d=delta.clone()
          if(upper)d.y-=len*v*.82
          strokes.add(p,u,v,.3+.32*rand(),0,0,d)
        })
      }
    }
    // A tapered tear duct joins the blink paths at the inside corner.
    liner.grid(12,8,(u,v)=>{
      const s=Math.sin(v*Math.PI)
      const t=.004+u*(.082+.019*s)
      const r=edges[0].getPoint(t).lerp(edges[1].getPoint(t),v)
      r.z+=.00016*s*Math.sin(u*Math.PI)-.00272*u**2-.00054
      const offset=blink[0].getPoint(t).lerp(blink[1].getPoint(t),v)
      liner.add(r,u,v,.75,2,0,offset)
    })
    const pigment=material(baseStart+`
      color=vec3(.012,.005,.004)+.018*spec(n,viewDir,uKey,43.);
      float s=sin(3.14159*vUV.y);
      if(vData.y>.5) {
        float sheen=bell((vUV.y-.69)*5.)*(.23+.77*noise(vec2(vUV.x*72.,5.)));
        color=vec3(.147,.059,.04)*(.34+.45*s)+sheen*.15*vec3(.95,.962,1.);
      }
      if(vData.y>1.5){
        float tip=sin(3.14159*vUV.x);
        color=vec3(.129,.054,.039)*(.25+.33*s*tip+.2*vUV.x)+vec3(.046,.041,.039)*bell((vUV.x-.53)*19.)*s;
      }
      color*=1.-.73*uBlink;
    `+finish)
    mesh(actor,liner.geometry(),pigment,'Kohl',false)

    // A pair of curved, hollow drop earrings. The lower bar catches the rim.
    const x=.0015+sign*.0789,y=1.637+sign*.00042,z=.058
    const stud=mesh(actor,new SphereGeometry(.00425,18,12),metal,'Gold button',false)
    stud.position.set(x,y,z)
    const hoop=mesh(actor,new TorusGeometry(.0125,.0014,10,54),metal,'Sculpted vermeil',false)
    hoop.position.set(x+sign*.002,y-.016,z-.001)
    hoop.scale.set(.73,1.42,1)
    hoop.rotation.y=sign*.65
    const drop=mesh(actor,new SphereGeometry(.0045,20,16),pearl,'Freshwater drop',false)
    drop.position.set(x+sign*.002,y-.034,z)
    drop.scale.set(.98,1.36,1)
  }
  mesh(actor,strokes.geometry(),material(baseStart+'color=vec3(.006,.0028,.0015)*(.56+ao)+.01*spec(n,viewDir,uKey,17.);'+finish),'Tapered lashes',false)
}
