import {Group, Mesh, ShaderMaterial} from 'three'
import {type Point, V, Surface, mesh, weldEdge} from './geometry'
import {baseStart, finish, material} from './materials'
import type {Cloth} from './cloth'
import type {Body} from './body'

export interface Panel {
  object:Mesh
  rest:Float32Array
  columns:number
  rows:number
  closed:boolean
  join?:()=>void
  cut:(u:number,v:number)=>Point
  seams: {object:Mesh, rest:Float32Array, coords:Float32Array}[]
}
export class Look{
  group=new Group()
  panels:Panel[]=[]
  cloths:Cloth[]=[]
  constructor(public body:Body){}
  panel(name:string,mat:ShaderMaterial,columns:number,rows:number,cut:Panel['cut'],options:{closed?:boolean,flip?:boolean,occlusion?:(u:number,v:number)=>number}={}){
    const s=new Surface()
    s.grid(columns,rows,(u,v)=>{
      s.add(cut(u,v),u,v,options.occlusion?.(u,v)??1)
    },options.flip??true)
    const geometry=s.geometry()
    const closed=options.closed!==false
    if(closed)weldEdge(geometry,columns,rows)
    const object=mesh(this.group,geometry,mat,name)
    object.frustumCulled=false
    const panel:Panel={object,columns,rows,cut,closed,seams:[],rest:new Float32Array(geometry.attributes.position.array)}
    this.panels.push(panel)
    return panel
  }
  // Turn a real edge around the cut line, with matching UVs for the cloth binding.
  roll(panel:Panel,edge:'hem'|'top'|'left'|'right',r:number,mat:ShaderMaterial,over=0,taper?:(t:number)=>number){
    const s=new Surface(), n=panel.object.geometry.attributes.normal
    const along=edge==='top'||edge==='hem'
    const sign=edge==='top'||edge==='left'?-1:1
    const {rows,columns,rest}=panel
    const coords:number[]=[]
    s.grid(along?columns:rows,7,(t,g)=>{
      const u=along?t:sign===1?1:0,v=along?sign===1?1:0:t
      const index=Math.round(v*rows)*(columns+1)+Math.round(u*columns)
      const normal=new V().fromBufferAttribute(n,index)
      const pos=new V().fromArray(rest,index*3)
      const away=pos.clone().sub(new V().fromArray(rest,(index-sign*(along?columns+1:1))*3)).normalize()
      const step=along?1:columns+1
      const lo=index-(t>0?step:0),hi=index+(t<1?step:0)
      const tangent=new V().fromArray(rest,hi*3).sub(new V().fromArray(rest,lo*3)).normalize()
      away.addScaledVector(tangent,-away.dot(tangent)).normalize()
      const radius=r*(taper?.(t)??1)
      const a=g*3.65-.35
      pos.addScaledVector(normal,radius*(Math.cos(a)-.86)+over)
      pos.addScaledVector(away,radius*Math.sin(a))
      s.add(pos,u,v,.96)
      coords.push(u,v)
    },sign===1?along:!along)
    this.boundDetail(panel,s,coords,mat,'Rolled '+edge)
  }
  boundDetail(panel:Panel,s:Surface,coords:number[],mat:ShaderMaterial,name:string) {
    const geo=s.geometry()
    const obj=mesh(this.group,geo,mat,name,!name.startsWith('Rolled '))
    obj.frustumCulled=false
    panel.seams.push({object:obj,rest:new Float32Array(geo.attributes.position.array),coords:Float32Array.from(coords)})
  }
}

export function smoothRadius(body:Body,y:number,a:number){
  return (body.radius(y,a)*4+body.radius(y+.009,a)+body.radius(y-.009,a)+body.radius(y,a-.095)+body.radius(y,a+.095))/8
}
export function fit(body:Body,y:number,a:number,ease:number){
  const r=Math.max(smoothRadius(body,y,a),body.radius(y,a)-.0007)+ease
  return new V(body.at(y,0)+Math.sin(a)*r,y,body.at(y,1)+Math.cos(a)*r)
}

// Material distances in metres. The screen derivative fades individual
// yarns and stitches out before they become smaller than a pixel.
export const weaveGLSL=`
float line(float d,float width){
  float px=.6*fwidth(d);
  return 1.-smoothstep(width-px,width+px+.00001,abs(d));
}
float thread(float d,float along,float width,float stitch){
  float cycle=abs(fract(along/stitch)-.5);
  return line(d,width)*(1.-smoothstep(.32,.43,cycle))*(1.-smoothstep(width*2.,width*5.,fwidth(d)));
}
float twill(vec2 uv){
  float hasFilaments=1.-smoothstep(.00018,.00093,max(fwidth(uv.x),fwidth(uv.y)));
  float twist=sin(uv.y*11200.)*sin(uv.x*9120.);
  float rib=sin(uv.y*9850.+uv.x*6540.);
  return 1.+(.07*twist+.042*rib)*hasFilaments;
}
`
export function silk(part:number,color='#9f061a'){
  return material(weaveGLSL+`
uniform float uPanel;
`+baseStart+`
  bool skirt=uPanel==0.;
  bool top=uPanel==1.;
  vec2 uv=vUV*vec2(skirt?mix(.82,2.75,vUV.y):top?.88:.28,skirt?1.12:top?.28:.87);
  float hem=skirt?(1.-vUV.y)*1.12:top?vUV.y*.28:min(vUV.x,1.-vUV.x)*.25;
  float seam=min(abs(vUV.x-.25),abs(vUV.x-.75))*(skirt?1.7:.88);
  if(uPanel>1.5)seam=.9;
  float wrap=1.-.14*line(seam,.0012)+.105*line(seam-.0018,.0006);
  float edge=.92+.08*smoothstep(.0,.006,hem);
  float stitch=thread(hem-.004,uv.x+uv.y,.0004,.0038)+thread(seam-.003,uv.y,.00029,.0032);
  // Keep the longitudinal yarn glint attached to the deformed warp. The
  // reciprocal UV basis rotates with a fold or a turn of the wearer.
  vec3 dU=dFdx(vP),dV=dFdy(vP);
  vec3 longThread=dV*dFdx(vUV.x)-dU*dFdy(vUV.x);
  vec3 crossThread=cross(n,longThread);
  crossThread*=inversesqrt(max(dot(crossThread,crossThread),1.e-22));
  longThread=cross(crossThread,n);
  float field=max(fwidth(uv.x),fwidth(uv.y));
  float fine=1.-smoothstep(.00065,.0027,field);
  float yarn=noise(vec2(uv.x*840.,uv.y*187.));
  float lint=1.+fine*((noise(uv*1480.)-.5)*.102+.084*(yarn-.5));
  float slub=(noise(vec2(vUV.x*152.,vUV.y*29.))-.5)*.039;
  vec3 lamp=studio(n,viewDir,sh,ao,.15);
  float front=sat(dot(n,viewDir));
  float key=sat(dot(n,uKey));
  vec3 halfKey=normalize(uKey+viewDir);
  float incidence=sat(dot(n,halfKey));
  float beam=exp(-8.4*sq(dot(crossThread,halfKey))-49.*sq(dot(longThread,halfKey)));
  float glossy=pow(incidence,33.)*.59+beam*incidence*.59;
  float spec2=spec(n,viewDir,normalize(vec3(.78,.36,.39)),43.);
  float wide=spec(n,viewDir,normalize(vec3(-.74,.21,.6)),16.);
  float body=.27+.73*pow(key,.84);
  vec3 fiber=mix(vec3(1.,.59,.57),vec3(1.,.93,.91),glossy*.51);
  vec3 base=uColor*lamp*(.728+.365*body+slub)*wrap*edge*lint;
  vec3 satin=boxes(refl,.36)*(.008+.017*fres)*vec3(1.,.47,.41);
  satin+=fiber*(.131*glossy+.024*wide)*key*sh;
  satin+=fiber*.049*spec2;
  satin*=1.+slub*2.+fine*(yarn-.5)*.29;
  satin+=vec3(.109,.028,.02)*pow(1.-front,4.)*(.28+.72*max(0.,n.y));
  color=(base+satin*ao*ao+.145*stitch*vec3(.89,.49,.44))*twill(uv);
  color*=gl_FrontFacing?1.:.68;
`+finish,{color,uniforms:{uPanel:{value:part}}})
}
