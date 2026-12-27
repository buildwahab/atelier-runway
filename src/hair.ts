import {Box3, CatmullRomCurve3, Group, Ray, Float32BufferAttribute, Uint8BufferAttribute} from 'three'
import {V, Surface, mesh, random, smooth, clamp, TAU, type Point} from './geometry'
import {material,baseStart,finish} from './materials'

import type {Figure} from './body'

// Guide patches in millimetres from the centre of the skull. Increasing u
// walks the hairline, t goes with the direction of the comb, into the knot.
const contours=[
 [ [0,56,94],[0,94,71],[0,120,23],[0,115,-45],[0,74,-90],[0,28,-106],[0,-18,-106],[0,-43,-92] ],
 [ [23,58,89],[31,92,68],[37,111,15],[35,106,-42],[28,69,-87],[18,26,-104],[10,-15,-105],[5,-43,-90] ],
 [ [48,48,76],[56,75,56],[61,86,8],[57,83,-39],[48,56,-80],[36,21,-99],[21,-18,-103],[11,-44,-90] ],
 [ [62,33,61],[71,52,43],[75,59,8],[74,52,-41],[61,36,-72],[48,11,-92],[31,-19,-99],[17,-45,-88] ],
 [ [68,22,47],[75,31,35],[82,36,2],[82,29,-36],[73,19,-64],[59,1,-83],[42,-23,-96],[22,-46,-87] ],
 [ [68,-9,31],[78,17,23],[81,19,0],[84,13,-26],[78,4,-53],[67,-9,-73],[50,-25,-88],[24,-50,-86] ],
 [ [69,-21,22],[74,-1,8],[79,6,-14],[79,-4,-35],[72,-14,-56],[64,-26,-70],[50,-39,-80],[23,-55,-84] ],
 [ [65,-39,-9],[68,-32,-16],[70,-27,-23],[71,-26,-38],[67,-31,-53],[57,-41,-67],[43,-51,-78],[19,-61,-83] ],
 [ [48,-70,-28],[51,-65,-31],[55,-59,-40],[55,-54,-49],[51,-54,-57],[45,-58,-66],[33,-66,-75],[12,-65,-80] ],
 [ [0,-90,-44],[0,-87,-46],[0,-85,-49],[0,-83,-56],[0,-81,-63],[0,-78,-70],[0,-75,-77],[0,-69,-81] ]
]
const rows=contours.map(contour=>new CatmullRomCurve3(contour.map(v=>new V(...v))))
const hairShader='varying vec3 vGuide;'+baseStart+`
  float combShift=noise(vUV*vec2(20.,4.1));
  float t=vUV.x+(noise(vUV*vec2(67.,6.))-.5)*.00182+(combShift-.5)*.0066;
  float strand=noise(vec2(t*945.,vUV.y*2.))*.69+noise(vec2(t*1570.,vUV.y*5.))*.31;
  float group=.72*noise(vec2(t*63.,vUV.y*3.))+.28*combShift;
  vec3 tangent=normalize(dFdy(vP)*dFdx(vUV.x)-dFdx(vP)*dFdy(vUV.x)+.00000000000001);
  bool cap=vData.y>1.5;
  if(cap)tangent=normalize(vGuide);
  float shift=(strand-.5)*.181+(group-.5)*.086+.018*sin(vUV.y*28.+7.*vUV.x);
  float sine=dot(tangent,normalize(viewDir+uKey))+shift;
  float sheen=.063*bell((sine-.047)*7.4)+.041*bell((sine+.165)*4.75);
  float edge=bell(dot(tangent,normalize(viewDir+vec3(.68,.26,-.58)))*4.2+shift);
  float glint=spec(n,viewDir,uKey,29.);
  float rim=pow(sat(dot(n,normalize(vec3(.9,.39,-.84)))),2.);
  color=vec3(.023,.0106,.0058)*studio(n,viewDir,sh,ao,.04);
  color+=vec3(.081,.06,.054)*glint+vec3(1.,.895,.807)*sheen*sat(dot(n,uKey))+.045*rim*(.5+edge)+.014*fres;
  color*=(.24+strand*1.42)*(.59+group*.78)*ao*(.78+.22*sh);
  if(abs(vData.y-1.)<.01)color=mix(color,vec3(.229,.091,.048)*ao,1.-smoothstep(.004,.024,vUV.y));
  if(cap){
    float v=vUV.y;
    float hairline=1.-smoothstep(.45,.61,vUV.x);
    float root=(1.-smoothstep(.0,.035,v))*hairline;
    // Stagger the first few millimetres of each group. Keep the solid
    // silhouette while allowing a little light through to the roots.
    float veil=1.-smoothstep(-.003,.009+.017*group+.012*combShift,v);
    vec3 scalp=vec3(.339,.127,.068)*studio(n,viewDir,.82,.94,.34);
    color=mix(color,scalp,.72*veil*hairline*smoothstep(.03,.72,strand));
    color+=root*root*vec3(.032,.015,.008)*(.5+strand);
    color+=vec3(.094,.043,.024)*bell((vUV.x-.0005)*402.)*(1.-smoothstep(.14,.435,v));
  }
`+finish

function sweep(u:number) {
  const t=clamp(u)*(rows.length-1)
  const i=Math.min(rows.length-2,t|0),r=t-i
  return (v:number)=>{
    const a=rows[Math.max(i-1,0)].getPoint(v),b=rows[i].getPoint(v),c=rows[i+1].getPoint(v),d=rows[Math.min(i+2,rows.length-1)].getPoint(v)
    return b.clone().lerp(c,r*r*(3-2*r)).addScaledVector(c.clone().sub(a),.5*r*(1-r)**2).addScaledVector(d.sub(b),-.5*r*r*(1-r))
  }
}
const origin=new V(.0014,1.69,.048)
function comb(u:number,v:number,sign:number,offset=0) {
  const p=sweep(u)(v)
  const wave=.7*Math.sin(232*u+2*Math.sin(u*24+v*3))+.61*Math.sin(83*u+3.1*v)
  const edge=smooth(0,.061,v)*smooth(1,.92,v)
  p.multiplyScalar(1+(.53*wave*edge-3.9*(1-edge)+offset)*.01)
  p.y+=smooth(.14,0,v)*(1.45*Math.sin(u*35.)+.57*Math.sin(u*92.)+.7*sign*Math.sin(u*39.))*(1-smooth(.3,.53,u))
  p.x*=sign
  if(u===0)p.x=0
  p.x+=Math.sin(Math.PI*v)*2
  return p.multiplyScalar(.001).add(origin)
}
// The leading edge starts on the actual forehead. Project only the guide
// roots, then interpolate between them for the fine hairs.
function skinAt(figure:Figure){
  const position=figure.geometry.attributes.position,ix=figure.geometry.index!
  // Adjacent faces cluster on the same part of the skull. Reject whole
  // batches with a ray/box test before testing the individual triangles.
  const blocks:{bounds:Box3,triangles:Point[]}[]=[],ray=new Ray(origin),hit=new V()
  let chunk:typeof blocks[number]|undefined
  for(let i=0;i<ix.count;i+=3){
    const j=ix.getX(i)
    if(position.getY(j)<1.645||position.getZ(j)<.046)continue
    if(!chunk||chunk.triangles.length===72){
      chunk={bounds:new Box3(),triangles:[]}
      blocks.push(chunk)
    }
    for(let k=i;k<i+3;k++){
      const v=new V().fromBufferAttribute(position,ix.getX(k))
      chunk.triangles.push(v)
      chunk.bounds.expandByPoint(v)
    }
  }
  return (p:Point)=>{
    ray.direction.copy(p).sub(origin).normalize()
    let radius=1
    for(const {bounds,triangles} of blocks){
      if(!ray.intersectsBox(bounds))continue
      for(let i=0;i<triangles.length;i+=3){
        if(ray.intersectTriangle(triangles[i],triangles[i+1],triangles[i+2],false,hit))radius=Math.min(radius,origin.distanceTo(hit))
      }
    }
    return radius===1?p.clone():origin.clone().addScaledVector(ray.direction,radius)
  }
}
export function createHair(actor:Group,figure:Figure){
  const scalp=skinAt(figure)
  const random01=random(250)
  const main=new Surface(),strands=new Surface(),knot=new Surface()
  const guides:number[]=[]
  const hair=material(hairShader)
  hair.vertexShader='attribute vec3 guide; varying vec3 vGuide;'+hair.vertexShader.replace('pose(p,n);','pose(p,n);vec3 q=vRest;vec3 axis=guide;pose(q,axis);vGuide=axis;')
  Object.assign(hair.defaultAttributeValues,{guide:[0,0,1]})
  for(const sign of [-1,1]){
    const width=176,height=57
    const points:Point[]=[],roots:Point[]=[],fringe:Point[]=[]
    for(let i=0;i<=width;i++){
      const u=i/width
      const a=comb(u,0,sign)
      const b=comb(u,.016,sign)
      const taper=smooth(.58,.395,u)
      const root=scalp(a)
      roots.push(a.clone().lerp(root,taper))
      const down=a.clone().sub(b).normalize()
      fringe.push(scalp(root.clone().addScaledVector(down,.0097)))
    }
    const guide=(from:Point[],u:number)=>{
      const x=clamp(u)*width,i=Math.min(width-1,Math.floor(x))
      return from[i].clone().lerp(from[i+1],x-i)
    }
    const fitted=(u:number,v:number,offset=0)=>{
      const p=comb(u,v,sign,offset)
      if(v>.081||u>.58)return p
      const foot=guide(roots,u)
      const r=foot.clone().sub(origin).normalize()
      const delta=foot.addScaledVector(r,.00015).sub(comb(u,0,sign))
      return p.addScaledVector(delta,smooth(.081,0,v))
    }
    for(let j=0;j<=height;j++)for(let i=0;i<=width;i++)points.push(fitted(i/width,j/height))
    main.grid(width,height,(u,v,i,j)=>{
      const prev=points[Math.max(j-1,0)*(width+1)+i]
      const next=points[Math.min(j+1,height)*(width+1)+i]
      const tangent=next.clone().sub(prev).normalize()
      guides.push(tangent.x,tangent.y,tangent.z)
      main.add(points[j*(width+1)+i],u,v,.65+.3*smooth(0,.14,v)-.2*smooth(.71,1,v),2)
    },sign<0)
    for(let i=0;i<556;i++){
      const u=.003+.487*(i+random01())/556
      const a=random01(),phase=random01()*TAU
      const lineWidth=.000084+.000121*random01(),value=.63+.37*random01()
      const len=(.03+.59*a**2.4)*(.75+.25*Math.sin(u*119))
      const tuft=.0015+random01()*.0017
      strands.grid(1,6,(x,v)=>{
        const sweep=-.032*len*Math.sin(.31+v*1.95)+.0066*a*Math.sin(v*3.1+phase)
        const loc=u+(x-.5)*lineWidth*4.52*(.27+Math.sin(v*3.14))+tuft*Math.sin(phase+v*2.6)+sweep
        const root=guide(roots,loc),point=guide(fringe,loc)
        const f=root.clone().lerp(point,len*(1-1.64*v))
        const b=fitted(loc,(.026+.034*a)*smooth(.09,1,v))
        f.lerp(b,smooth(.23,.83,v))
        f.addScaledVector(f.clone().sub(origin).normalize(),.000025+.00052*Math.sin(v*2.98))
        strands.add(f,loc,v*.051,value,1)
      })
    }
    for(let i=0;i<272;i++){
      const u=.018+.98*random01(),phase=random01()*TAU,width=.000095+.00015*random01()
      const fly=i%9===0, end=.59+.4*random01()
      const color=.49+random01()*.51
      const variation=random01()*2.7
      strands.grid(1,19,(x,t)=>{
        const s=u+.007*Math.sin(t*5+phase)
        const p=comb(s+(x-.5)*width*2.6,t*end,sign,.41+variation*Math.sin(t*Math.PI)*(fly?1.84:.32))
        strands.add(p,u+(x-.5)*.00045,t,color)
      })
    }
    // Escaping temple hairs and short wisps around the ear.
    for(let k=0;k<25;k++){
      const a=random01(),b=random01()
      const lock=new CatmullRomCurve3([[66+a*6,1712,87],[71+a*5,1690,82+b*5],[73.5+a*5,1670-b*6,74+b*6],[72+a*7,1651-b*12,80+b*4],[75+a*7,1642-b*17,96+b*6]].map(([x,y,z])=>new V(.0015+sign*x*.001,y*.001,z*.001)))
      strands.grid(1,12,(u,v)=>{
        const p=lock.getPoint(v*(.55+.45*a))
        p.x+=sign*(u-.5)*.00019*(1.22-v)
        p.z+=(u-.5)*.00029*(1.2-v)
        strands.add(p,a+.0006*u,v,.71)
      })
    }
  }
  // Twisted low bun. The winding lobes and loose hair share a colour response.
  const center=new V(.0035,1.636,-.065)
  const knotAt=(u:number,v:number)=>{
    const a=u*TAU,b=v*TAU+2.3*Math.sin(a)
    const wave=.0021*Math.sin(7*a+3*b)+.0007*Math.sin(29*a+8*b)
    const major=.031+.005*Math.sin(3*a),minor=.031+wave
    return new V((major+minor*Math.cos(b))*Math.cos(a),(.03+minor*Math.cos(b))*Math.sin(a),.034*Math.sin(b)-.005*Math.sin(3*a)).add(center)
  }
  knot.grid(156,60,(u,v)=>knot.add(knotAt(u,v),u,v,.89))
  for(let k=0;k<56;k++){
    const phase=random01()
    strands.grid(1,22,(s,t)=>{
      const u=phase+.083*t+s*.00043,p=knotAt(u,t)
      p.sub(center).multiplyScalar(1.03+.02*Math.sin(t*3)).add(center)
      strands.add(p,u,t,.78)
    })
  }
  const crown=main.geometry()
  crown.setAttribute('guide',new Float32BufferAttribute(guides,3))
  mesh(actor,crown,hair,'Centre part · brushed crown')
  const bundle=knot.geometry(),wisps=strands.geometry()
  for(const geometry of [bundle,wisps]){
    const axis=new Uint8Array(3*geometry.attributes.position.count)
    for(let i=2;i<axis.length;i+=3)axis[i]=1
    geometry.setAttribute('guide',new Uint8BufferAttribute(axis,3))
  }
  mesh(actor,bundle,hair,'Chignon')
  mesh(actor,wisps,hair,'Flyaways',false)
}
