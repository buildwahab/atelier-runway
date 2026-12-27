import {
  Color, DoubleSide, FrontSide, Matrix4, ShaderMaterial, Texture, Vector3, Vector4, type IUniform
} from 'three'

import {discardGLSL,shadowFragment} from './dissolve'
export const keyLight=new Vector3(-.65,.79,.69).normalize()
export const live={
  uTravel:{value:new Vector3()},
  uMove:{value:new Vector3()}, // breathing, body shift, head turn
  uTurn:{value:new Vector4()}, // turntable angle, hip, shoulders, gaze
  uFeet:{value:new Vector4(0,0,0,0)}, // separate heel/foot positions
  uWalk:{value:new Vector4(0,0,0,0)}, // world travel, arm counterbalance, pose, sway
  uRig:{value:Array.from({length:13},()=>new Matrix4())},
  uHull:{value:null as Texture|null},
  uGuard:{value:0},
  uSalon:{value:0},
  uBlink:{value:0},
  uGaze:{value:new Vector3()},
  uKey:{value:keyLight},
  uShadow:{value:null as Texture|null},
  uLightView:{value:new Matrix4()},
  uShadowTexel:{value:.0005},
  uDetail:{value:1},
}
export function idle(clock:number,amount:number) {
  const t=clock
  const a=t%9.37
  const blink=(mid:number)=>Math.exp(-Math.pow((a-mid)/(a<mid?.057:.086),2))
  live.uBlink.value=.135+amount*Math.min(.861,1.04*(blink(2.81)+blink(7.1)))
  // Tiny saccades lead a change of gaze, with a slower head turn.
  const drift=Math.sin(.73*t)
  const glance=Math.tanh(10*Math.sin(.805*t+.75))
  const fixation=Math.tanh(12*Math.sin(.616*t+1.48))
  live.uGaze.value.set(.41+amount*(.53*glance-.3*drift+.21*fixation),amount*(.17*Math.sin(t*.8)-.154*glance+.092*fixation),0)
  live.uMove.value.set(
    amount*(.85*Math.sin(t*1.42)+.15*Math.sin(t*2.84)),
    amount*(.61*Math.sin(.69*t)+.39*Math.sin(1.29*t)),
    -.092+amount*(.038*Math.sin(.78*t)+.016*Math.sin(t*1.5))
  )
}

// All surfaces, including the shadow pass, share one deformation in metres.
export const poseGLSL=`
uniform vec3 uMove;
uniform vec4 uTurn;
uniform vec4 uFeet,uWalk;
uniform mat4 uRig[13];
uniform sampler2D uHull;
uniform float uGuard;
uniform float uBlink;
mat2 spin(float a) {float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
vec2 easeSlope(float lo,float hi,float h){
  float t=clamp((h-lo)/(hi-lo),0.,1.);
  return vec2(t*t*(3.-2.*t),6.*t*(1.-t)/(hi-lo));
}
void turnPose(inout vec3 p,inout vec3 n){
  vec2 leg=easeSlope(.16,.89,p.y),waist=easeSlope(1.,1.47,p.y);
  vec2 hips=leg*(1.-waist.x)-vec2(0.,leg.x*waist.y);
  vec2 shoulder=easeSlope(.95,1.44,p.y),head=easeSlope(1.49,1.61,p.y);
  vec2 a=vec2(uTurn.x,0.)-.034*hips*uTurn.y+.069*shoulder*uTurn.z+.18*head*uTurn.w;
  vec2 side=.019*hips*uTurn.y-.010*shoulder*uTurn.z;
  mat2 R=spin(a.x);
  vec2 q=R*(p.xz-vec2(0.,.026));
  vec2 right=spin(uTurn.x)*vec2(1.,0.);
  p.xz=q+side.x*right+vec2(0.,.026);
  n.xz=R*n.xz;
  // Inverse transpose of the height-dependent rotation and translation.
  n.y-=dot(n.xz,a.y*vec2(q.y,-q.x)+side.y*right);
  n=normalize(n);
}
mat4 spatialRig(vec3 p){
  float left=smoothstep(-.045,.045,p.x),leg=1.-smoothstep(.80,.985,p.y);
  mat4 m=mat4(1.)*(1.-leg);
  for(int i=0;i<2;i++){
    float w=i==0?1.-left:left;int j=7+3*i;
    float knee=i==0?.516:.515,calf=1.-smoothstep(knee-.095,knee+.095,p.y),foot=1.-smoothstep(.13,.21,p.y);
    m+=uRig[j]*(leg*w*(1.-calf))+uRig[j+1]*(leg*w*calf*(1.-foot))+uRig[j+2]*(leg*w*calf*foot);
  }
  return m;
}
// Collision safety projection from actual weighted body cross-sections.
// It supplements (does not replace) the moving XPBD cloth solver.
vec3 hullSample(float x,float y){
  vec4 s=texture2D(uHull,vec2((mod(x,40.)+.5)/40.,(y+.5)/192.));
  return vec3((s.r*65280.+s.g*255.)/4095.*.6,s.b-.5,s.a-.5);
}
vec3 hullAt(float x,float row){
  float a=floor(x),b=floor(row),u=fract(x),v=fract(row);
  return mix(mix(hullSample(a,b),hullSample(a+1.,b),u),mix(hullSample(a,b+1.),hullSample(a+1.,b+1.),u),v);
}
float protectCloth(inout vec3 p,float group,float seamWeight){
  if(uGuard<.001||group<.5||seamWeight<.0001||p.y<.002||p.y>1.15)return 0.;
  float level=clamp((p.y-.002)/1.148,0.,.99999);
  float row=(group-1.)*64.+level*63.;
  vec2 center=hullAt(0.,row).yz;
  vec2 d=p.xz-center;
  float radius=length(d),angle=fract(atan(d.x,d.y)/6.283185307+1.);
  float bound=hullAt(angle*40.,row).x;
  if(bound>.001&&radius>.0001){
    float margin=.009;
    float weight=seamWeight*(group>1.5?1.-smoothstep(.88,1.04,p.y):1.-smoothstep(.96,1.15,p.y));
    float push=max(0.,bound+margin-radius)*weight*uGuard;p.xz+=d/radius*push;return push;
  }return 0.;
}
float pose(inout vec3 p,inout vec3 n,vec4 ids,vec4 weights,float clothGuard,float seamWeight){
  float rib=smoothstep(1.085,1.34,p.y)*(1.-smoothstep(1.36,1.55,p.y));
  float neck=smoothstep(1.499,1.593,p.y);
  float upper=smoothstep(.86,1.55,p.y);
  float yaw=neck*uMove.z;
  float lean=(-.033+.013*uMove.y)*neck;
  vec3 o=vec3(.002,1.575,.025);
  p-=o;
  p.xz=spin(yaw)*p.xz;
  n.xz=spin(yaw)*n.xz;
  p.xy=spin(lean)*p.xy;
  n.xy=spin(lean)*n.xy;
  p+=o;
  p.z+=(p.z-.03)*.016*rib*uMove.x;
  p.x+=.0045*upper*uMove.y+.0015*uMove.x*rib*p.x;
  p.y+=.0029*upper*uMove.x;
  if(any(notEqual(uFeet,vec4(0.)))||any(notEqual(uWalk,vec4(0.)))){
    float total=dot(weights,vec4(1.));
    mat4 m;
    if(total>.01){m=(uRig[int(ids.x)]*weights.x+uRig[int(ids.y)]*weights.y+uRig[int(ids.z)]*weights.z+uRig[int(ids.w)]*weights.w)/total;}else m=spatialRig(p);
    p=(m*vec4(p,1.)).xyz;n=normalize(mat3(m)*n);
  }
  float guardPush=protectCloth(p,clothGuard,seamWeight);
  if(any(notEqual(uTurn,vec4(0.))))turnPose(p,n);
  p.z+=uWalk.x;
  return guardPush;
}
void pose(inout vec3 p,inout vec3 n){pose(p,n,vec4(0.),vec4(0.),0.,0.);}
`

const vertexShader=poseGLSL+`
attribute vec3 blinkDelta;
attribute vec4 jointIds,jointWeights;
attribute float clothGuard,guardWeight;
attribute float piece;
varying float vPiece;
varying float vGuard;
attribute vec3 meta;
attribute vec2 skinInfo;
varying vec2 vUV;
varying vec3 vP, vN, vData, vRest;
void main(){
  vPiece=piece;
  vUV=uv;
  vData=meta;
  #ifdef HUMAN
    vData=vec3(skinInfo.y,skinInfo.x,0.);
  #endif
  vRest=(modelMatrix*vec4(position,1.)).xyz;
  vec3 p=(modelMatrix*vec4(position+blinkDelta*uBlink,1.)).xyz;
  vec3 n=normalize(mat3(modelMatrix)*normal);
  vGuard=pose(p,n,jointIds,jointWeights,clothGuard,guardWeight);
  vP=p;vN=n;
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`

export const lightingGLSL=`
uniform sampler2D uShadow;
uniform mat4 uLightView;
uniform float uShadowTexel, uDetail;
uniform float uSalon;
uniform vec3 uKey;
float sat(float x){return clamp(x,0.,1.);}
float sq(float x){return x*x;}
float bell(float x){return exp(-x*x);}
float hash(vec2 p){
  vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
  q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);
}
float noise(vec2 p){
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
float shade(vec3 p,vec3 n){
  vec3 coord=(uLightView*vec4(p+n*.0014,1.)).xyz*.5+.5;
  if(max(abs(coord.x-.5),abs(coord.y-.5))>.495||uDetail<.1)return 1.;
  float d=coord.z-.00036;
  if(uDetail<.6){
    float soft=0.;
    vec2 stepUV=vec2(.0018,.00072);
    for(int i=0;i<6;i++){
      soft+=smoothstep(-.001,.0009,textureLod(uShadow,coord.xy+stepUV,0.).x-d+.0007);
      stepUV=mat2(.5,.866,-.866,.5)*stepUV;
    }
    return soft/6.;
  }
  // Blocker search followed by a variable penumbra filter. Vary the
  // orientation, not the radius, so soft-edged areas remain quiet in motion.
  float alpha=hash(floor(gl_FragCoord.xy)) * 6.28318;
  vec2 o=vec2(cos(alpha),sin(alpha));
  float range=0.;
  float hits=0.;
  for(int i=0;i<7;i++){
    float gap=d-textureLod(uShadow,coord.xy+o*(.001+.0013*float(i)),0.).x;
    if(gap>.003){ range+=min(.08,gap);hits+=1.; }
    o=mat2(-.7374,.6755,-.6755,-.7374)*o;
  }
  float width=clamp(range/(hits+1.)*.345,.00155,.016);
  float sum=0.;
  for(int i=0;i<16;i++){
    vec2 delta=o*(sqrt(float(i)+.5)*width*.25);
    float z=textureLod(uShadow,coord.xy+delta,0.).x;
    sum+=smoothstep(-.0005,.0005,z-d+length(delta)*.48);
    o=mat2(-.7374,.6755,-.6755,-.7374)*o;
  }
  return sum/16.;
}
vec3 softClip(vec3 c){
  c=max(c,vec3(0));
  return min(c,.68)+.32*(1.-exp(-max(c-.68,vec3(0))/.32));
}
vec3 studio(vec3 n,vec3 v, float sh,float ao,float wrap){
  float key=sat((dot(n,uKey)+wrap)/(1.+wrap));
  float rim=sat(dot(n,normalize(vec3(.72,.35,-.57))));
  vec3 amb=mix(vec3(.155,.126,.115),vec3(.32,.32,.34),n.y*.5+.5);
  vec3 bounce=vec3(.16,.135,.115)*sat(-n.y);
  vec3 soft=vec3(.145,.157,.165)*sat(dot(n,vec3(.75,.18,.57)));
  return (amb+bounce+soft)*ao*ao+
    ao*(vec3(1.13,1.045,.943)*key*mix(.18,1.,sh)+vec3(.98,.94,.91)*pow(rim,2.8));
}
float spec(vec3 n, vec3 v, vec3 light,float power){
  return pow(sat(dot(n,normalize(light+v))),power);
}
vec3 boxes(vec3 r,float rough){
  vec3 d=normalize(uKey),right=normalize(cross(vec3(0,1,0),d)),up=cross(d,right);
  vec2 p=abs(vec2(dot(right,r),dot(up,r)));
  float light=(1.-smoothstep(.23-rough,.23+rough,p.x))*(1.-smoothstep(.53-rough,.53+rough,p.y))*step(0.,dot(r,d));
  float fill=smoothstep(.83-rough,.88+rough,dot(r,normalize(vec3(.92,.4,-.3))));
  float strip=(1.-smoothstep(.037,.045+rough,abs(r.x+.85)))*smoothstep(0.,.3,-r.z);
  return vec3(.02+.1*max(0.,r.y)+light*3.7+fill*2.4+strip*4.8+smoothstep(.91,.95,-r.y)*.55);
}
`

const header=lightingGLSL+discardGLSL+`
varying vec2 vUV;
varying vec3 vP, vN, vData, vRest;
varying float vGuard;
uniform vec3 uColor;
uniform float uBlink;
`
export const baseStart=`
void main(){
  float fringe=unweave(vRest);
  vec3 n=normalize(vN)*(gl_FrontFacing?1.:-1.);
  if(vGuard>.0003){vec3 gn=normalize(cross(dFdx(vP),dFdy(vP)));if(dot(gn,n)<0.)gn=-gn;n=normalize(mix(n,gn,.34*smoothstep(.0003,.012,vGuard)));}
  vec3 viewDir=normalize(cameraPosition-vP);
  vec3 refl=reflect(-viewDir,n);
  float fres=pow(1.-sat(dot(n,viewDir)),3.);
  float sh=shade(vP,n);
  float ao=clamp(vData.x,.07,1.);
  vec3 color=uColor;
`
export const finish=`
  color*=mix(vec3(1.),vec3(1.052,1.005,.957),uSalon);
  color+=fringe*vec3(1.,.66,.25);
  gl_FragColor=vec4(softClip(color),1.);
  #include <colorspace_fragment>
}`
type Options={uniforms?:Record<string,IUniform>,color?:string,oneSide?:boolean,human?:boolean}
export function material(code:string, options:Options={}) {
  const m=new ShaderMaterial({vertexShader,fragmentShader:header+code,
    uniforms:{...live,uColor:{value:new Color(options.color??'#ffffff')},...options.uniforms},
    defines:options.human?{HUMAN:1}:{},side:options.oneSide?FrontSide:DoubleSide,
  })
  Object.assign(m.defaultAttributeValues,{piece:[0],blinkDelta:[0,0,0],meta:[1,0,0],skinInfo:[0,1],jointIds:[0,0,0,0],jointWeights:[0,0,0,0],clothGuard:[0],guardWeight:[0]})
  return m
}
export function shadowMaterial(){
  const m=new ShaderMaterial({vertexShader,fragmentShader:shadowFragment(),side:DoubleSide,colorWrite:false})
  Object.assign(m.defaultAttributeValues,{piece:[0],blinkDelta:[0,0,0],meta:[1,0,0],skinInfo:[0,1],jointIds:[0,0,0,0],jointWeights:[0,0,0,0],clothGuard:[0],guardWeight:[0]})
  m.uniforms={uMove:live.uMove,uBlink:live.uBlink,uTravel:live.uTravel,uTurn:live.uTurn,uFeet:live.uFeet,uWalk:live.uWalk,uRig:live.uRig,uHull:live.uHull,uGuard:live.uGuard}
  return m
}
export const gold=()=>material(baseStart+`
  color=uColor*(.09*studio(n,viewDir,sh,ao,.03)+(.86+fres*.4)*boxes(refl,.13))*ao;
  color+=.36*spec(n,viewDir,uKey,90.)*sh;
`+finish,{color:'#e2ab60'})
export const porcelain=()=>material(baseStart+`
  color=uColor*studio(n,viewDir,sh,ao,.14)+.24*boxes(refl,.08)+.11*fres;
`+finish,{color:'#ece1cf'})

export function skin(map:Texture) {
  return material(`
uniform sampler2D albedo;
`+baseStart+`
  vec2 p=vec2(vRest.x-.0016,vRest.y-1.686);
  float arm=vData.y;
  float baseTop=1.361 + vRest.x*.05 - .035*smoothstep(.096,.14,abs(vRest.x)) - .033*smoothstep(.105,.147,abs(vRest.x))*(1.-smoothstep(.03,.088,abs(vRest.z-.04)));
  float baseHem=.696-.037*vRest.x;
  if(vRest.y<baseTop&&vRest.y>baseHem&&arm<.39){
    float edge=min(baseTop-vRest.y,vRest.y-baseHem);
    color=vec3(.028,.025,.023)*(.9+.22*noise(vUV*1500.));
    color*=1.+.4*bell((edge-.0015)*600.)-.32*bell((edge-.009)*950.);
    color*=studio(n,viewDir,sh,ao,.09);
    color+=(.022*spec(n,viewDir,uKey,22.)+.022*fres)*ao;
  }else{
    vec3 albedoColor=texture2D(albedo,vUV).rgb;
    float face=smoothstep(1.558,1.603,vRest.y)*smoothstep(.055,.117,vRest.z);
    float lip=face*bell((p.y+.063)*103.)*bell(p.x*39.);
    float lowerLip=lip*bell((p.y+.0663)*330.);
    float socket=face*bell((abs(p.x)-.031)*61.)*bell((p.y-.003)*99.);
    float blusher=bell((abs(p.x)-.046)*59.)*bell((p.y+.024)*66.)*face;
    float shadow=bell((abs(p.x)-.034)*60.)*bell((p.y-.006)*125.)*face;
    float fine=1.-smoothstep(.00019,.00085,fwidth(vRest.x)+fwidth(vRest.y));
    float pores=mix(.5,noise(vUV*2640.)*.65+noise(vUV*945.)*.35,.46+.54*fine);
    float grain=noise(vUV*1625.);
    vec3 detail=vec3(pores-.5,grain-.5,.0);
    vec3 micro=normalize(n+detail*fine*.158);
    float green=1.-smoothstep(1.11,1.72,albedoColor.r/(.003+albedoColor.g));
    albedoColor=mix(albedoColor,albedoColor.r*vec3(1.36,.687,.586),green*face*.94);
    albedoColor+=socket*vec3(.128,.053,.041);
    vec3 skinColor=pow(albedoColor,vec3(1.04))*vec3(.94,.927,.96);
    skinColor*=mix(vec3(1.),vec3(1.074,.86,.854),blusher);
    skinColor*=mix(vec3(1.),vec3(.92,.657,.665),shadow);
    skinColor*=mix(vec3(1.),vec3(1.12,.74,.843),lip);
    float bx=abs(p.x);
    float bt=sat((bx-.014)/.044);
    float by=.014+.007*sin(bt*2.32)-.006*smoothstep(.62,1.,bt)+.006*p.x;
    float brow=face*bell((p.y-by)/(.0038-.0025*bt*bt))*smoothstep(.011,.018,bx)*(1.-smoothstep(.048,.059,bx));
    skinColor*=1.-brow*.764;
    float lidCrease=bell((p.y-.0105+.0024*sq((bx-.034)*60.))*1470.)*face*bell((bx-.032)*68.);
    skinColor*=1.-lidCrease*.28;
    vec2 pigmentUV=mat2(.882,.471,-.471,.882)*p;
    float freckle=noise(pigmentUV*1510.+vec2(noise(p*610.),noise(p*810.))*.52);
    float freckles=smoothstep(.74,.98,freckle)*smoothstep(.36,.72,noise(p*328.))*face*bell((p.y+.013)*62.);
    float flecks=(.5-noise(p*vec2(412.,207.)))*.083;
    skinColor*=(.929+.142*pores+flecks*face)*(1.-vec3(.174,.241,.236)*freckles);
    float hairline=smoothstep(1.731,1.751,vRest.y+.027*sq(bx*15.))*face;
    skinColor*=1.-.44*hairline;
    float under=smoothstep(1.49,1.57,vP.y)*(1.-smoothstep(1.57,1.605,vP.y))*sat(.55+vP.z*6.);
    float occ=pow(ao,1.34)*(1.-.24*under);
    float side=smoothstep(.045,.083,bx)*face;
    skinColor*=1.-side*.13;
    vec3 scatter=vec3(.082,.023,.024)*max(0.,1.-abs(dot(n,uKey)))*occ;
    vec3 light=studio(n,viewDir,sh*.91+.09,occ,.27);
    float highlight=spec(micro,viewDir,uKey,43.)*.063+spec(micro,viewDir,uKey,169.)*.063;
    float gloss=spec(micro,viewDir,normalize(vec3(-.39,.66,.71)),69.)*.17;
    float ridges=.55+.35*grain+.22*sin(p.x*6270.+noise(p*329.)*6.);
    float damp=lowerLip*(gloss+.164*spec(micro,viewDir,uKey,31.))*ridges;
    color=skinColor*(light+scatter);
    color+=occ*sh*highlight*(.8+pores*.45+lip*1.88);
    color+=damp*vec3(1.,.82,.736)+.052*skinColor*face*(1.-sh)*vec3(1.,.23,.13);
    color+=occ*(.005+.013*fres)*boxes(refl,.43);
    // Fine vertical lip creases catch the narrow highlight from the key.
    color+=vec3(.023,.014,.012)*ridges*lowerLip*bell((p.y+.0688)*710.)*(.5+grain)*smoothstep(.013,.017,vRest.z-.12);
    // Occlude the reflected softbox deep in the folds at the lip corners.
    float commissure=face*bell((bx-.025)*346.)*bell((vRest.y-1.619)*580.);
    color=mix(color,min(color,vec3(.086,.023,.016)),.92*commissure);
    color+=blusher*vec3(.064,.049,.033)*spec(micro,viewDir,uKey,17.)*occ;
    if(arm>.66&&vRest.y<.87){
      // Matching nail islands on either hand. A translucent rose manicure.
      vec2 nailUV=vUV*2048.;
      if(vRest.x>0.)nailUV=vec2(2302.8-nailUV.x,nailUV.y+1.);
      float nail=length((nailUV-vec2(1099.5,117.4))/vec2(7.08,6.92));
      nail=min(nail,length((nailUV-vec2(1025.1,36.2))/vec2(5.24,7.13)));
      nail=min(nail,length((nailUV-vec2(912.4,32.2))/vec2(5.26,7.38)));
      nail=min(nail,length((nailUV-vec2(846.2,92.8))/vec2(5.54,6.36)));
      nail=min(nail,length((nailUV-vec2(834.9,168.2))/vec2(5.46,4.17)));
      vec3 enamel=vec3(.413,.176,.152)*light*occ*(1.-.4*sq(nail))+.048*boxes(refl,.12)+.18*spec(n,viewDir,uKey,96.);
      enamel+=vec3(.067,.031,.02)*bell((nail-.81)*15.);
      color=mix(color,enamel,1.-smoothstep(.84,1.08,nail));
    }
  }
`+finish,{human:true,uniforms:{albedo:{value:map}},oneSide:true})
}
