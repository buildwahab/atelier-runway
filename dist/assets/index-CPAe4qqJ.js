import{A as se,C as et,D as n,E as r,F as i,M as a,N as o,O as s,P as c,S as l,T as u,_ as d,a as f,b as p,c as m,d as h,f as g,g as _,h as v,i as y,j as b,k as x,l as S,m as C,n as w,o as T,p as E,r as D,s as ee,t as te,u as ne,v as re,w as ie,x as ae,y as oe}from"./three-7g9gLzWC.js";(function(){let e=document.createElement(`link`).relList;if(e&&e.supports&&e.supports(`modulepreload`))return;for(let e of document.querySelectorAll(`link[rel="modulepreload"]`))t(e);new MutationObserver(e=>{for(let n of e)if(n.type===`childList`)for(let e of n.addedNodes)e.tagName===`LINK`&&e.rel===`modulepreload`&&t(e)}).observe(document,{childList:!0,subtree:!0});function t(e){var t;if(e.ep)return;e.ep=!0;let n=(t={},e.integrity&&(t.integrity=e.integrity),e.referrerPolicy&&(t.referrerPolicy=e.referrerPolicy),t.credentials=e.crossOrigin===`use-credentials`?`include`:e.crossOrigin===`anonymous`?`omit`:`same-origin`,t);fetch(e.href,n).catch(()=>{})}})();var e=`
uniform vec3 uTravel;
float orderAt(vec3 p,float id){
  float bottom=id==2.?.566:.01;
  float height=clamp((p.y-bottom)/(1.535-bottom),0.,1.);
  float helix=sin(7.1*p.y+8.4*p.x-3.5*p.z);
  float waves=sin(p.x*23.+p.z*20.+p.y*18.)*.44+sin(p.y*32.-p.z*11.)*.31;
  return clamp(.095+.806*height+.073*helix+.053*waves,0.,1.);
}
float depart(vec3 p,float id){return .038+.318*orderAt(p,id);}
float arrive(vec3 p,float id){return .962-.318*orderAt(p,id);}
`,ce=e+`
varying float vPiece;
float grain3(vec3 p) {
  vec3 q=fract(p*.1031);
  q+=dot(q,q.zyx+31.32);
  return fract((q.x+q.y)*q.z);
}
float unweave(vec3 p) {
  if(vPiece<.5||uTravel.x<.5)return 0.;
  bool old=abs(vPiece-uTravel.x)<.5;
  float t=uTravel.z;
  if((old&&t>.401)||(!old&&t<.599))discard;
  if((old&&t<.002)||(!old&&t>.998))return 0.;
  float edge=old?depart(p,vPiece)-t:t-arrive(p,vPiece);
  if(edge<-.038)discard;
  if(edge>.038)return 0.;
  float grain=grain3(floor(p*435.));
  float d=edge+(grain-.5)*.049+(grain3(floor(p*107.))-.5)*.016;
  if(d<0.)discard;
  return pow(1.-smoothstep(.0,.013,d),2.)*grain;
}
`;function le(e=!1){return ce+`
    varying vec3 vP,vRest;
    void main(){
      unweave(vRest);
      gl_FragColor=`+(e?`vec4(vec3(exp(-max(0.,vP.y)*12.)),1.);`:`vec4(1.);`)+`}`}var ue=new o(-.65,.79,.69).normalize(),O={uTravel:{value:new o},uMove:{value:new o},uTurn:{value:new c},uSalon:{value:0},uBlink:{value:0},uGaze:{value:new o},uKey:{value:ue},uShadow:{value:null},uLightView:{value:new v},uShadowTexel:{value:5e-4},uDetail:{value:1}};function de(e,t){let n=e%9.37,r=e=>Math.exp(-(((n-e)/(n<e?.057:.086))**2));O.uBlink.value=.135+t*Math.min(.861,1.04*(r(2.81)+r(7.1)));let i=Math.sin(.73*e),a=Math.tanh(10*Math.sin(.805*e+.75)),o=Math.tanh(12*Math.sin(.616*e+1.48));O.uGaze.value.set(.41+t*(.53*a-.3*i+.21*o),t*(.17*Math.sin(e*.8)-.154*a+.092*o),0),O.uMove.value.set(t*(.85*Math.sin(e*1.42)+.15*Math.sin(e*2.84)),t*(.61*Math.sin(.69*e)+.39*Math.sin(1.29*e)),-.092+t*(.038*Math.sin(.78*e)+.016*Math.sin(e*1.5)))}var t=`
uniform vec3 uMove;
uniform vec4 uTurn;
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
void pose(inout vec3 p,inout vec3 n){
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
  if(any(notEqual(uTurn,vec4(0.))))turnPose(p,n);
}
`,tt=t+`
attribute vec3 blinkDelta;
attribute float piece;
varying float vPiece;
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
  pose(p,n);
  vP=p;vN=n;
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`,nt=`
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
`,rt=nt+ce+`
varying vec2 vUV;
varying vec3 vP, vN, vData, vRest;
uniform vec3 uColor;
uniform float uBlink;
`,k=`
void main(){
  float fringe=unweave(vRest);
  vec3 n=normalize(vN)*(gl_FrontFacing?1.:-1.);
  vec3 viewDir=normalize(cameraPosition-vP);
  vec3 refl=reflect(-viewDir,n);
  float fres=pow(1.-sat(dot(n,viewDir)),3.);
  float sh=shade(vP,n);
  float ao=clamp(vData.x,.07,1.);
  vec3 color=uColor;
`,A=`
  color*=mix(vec3(1.),vec3(1.052,1.005,.957),uSalon);
  color+=fringe*vec3(1.,.66,.25);
  gl_FragColor=vec4(softClip(color),1.);
  #include <colorspace_fragment>
}`;function j(e,t={}){let n=new r({vertexShader:tt,fragmentShader:rt+e,uniforms:{...O,uColor:{value:new T(t.color??`#ffffff`)},...t.uniforms},defines:t.human?{HUMAN:1}:{},side:t.oneSide?0:2});return Object.assign(n.defaultAttributeValues,{piece:[0],blinkDelta:[0,0,0],meta:[1,0,0],skinInfo:[0,1]}),n}function it(){let e=new r({vertexShader:tt,fragmentShader:le(),side:2,colorWrite:!1});return Object.assign(e.defaultAttributeValues,{piece:[0],blinkDelta:[0,0,0],meta:[1,0,0],skinInfo:[0,1]}),e.uniforms={uMove:O.uMove,uBlink:O.uBlink,uTravel:O.uTravel,uTurn:O.uTurn},e}var at=()=>j(k+`
  color=uColor*(.09*studio(n,viewDir,sh,ao,.03)+(.86+fres*.4)*boxes(refl,.13))*ao;
  color+=.36*spec(n,viewDir,uKey,90.)*sh;
`+A,{color:`#e2ab60`}),M=Math.PI*2,N=o,P=(e,t,n)=>e+(t-e)*n,F=(e,t=0,n=1)=>Math.max(t,Math.min(n,e));function I(e,t,n){let r=F((n-e)/(t-e));return r*r*(3-2*r)}function L(e,t,n){return Math.exp(-(((e-t)/n)**2))}function ot(e){return()=>(e=Math.imul(e,1664525)+0x3c6ef35f>>>0)/4294967296}function R(e,t,n=1){let r=1;for(;r<e.length-1&&t>e[r][0];)r++;let i=e[r-1],a=e[r],o=e[Math.max(0,r-2)],s=e[Math.min(e.length-1,r+1)],c=a[0]-i[0],l=F((t-i[0])/c),u=c*(a[n]-o[n])/(a[0]-o[0]),d=c*(s[n]-i[n])/(s[0]-i[0]);return P(i[n],a[n],l*l*(3-2*l))+l*(1-l)*(u*(1-l)-d*l)}function z(e,t,n,r,i=!0){let a=t.attributes.position.count;if(t.hasAttribute(`piece`)||t.setAttribute(`piece`,new se(new Uint8Array(a),1)),t.hasAttribute(`blinkDelta`)||t.setAttribute(`blinkDelta`,new se(new Uint8Array(a*3),3)),!t.hasAttribute(`meta`)&&!t.hasAttribute(`skinInfo`)){let e=new Uint8Array(a*3);for(let t=0;t<a;t++)e[3*t]=1;t.setAttribute(`meta`,new se(e,3))}let o=new _(t,n);return o.name=r,i&&(o.layers.enable(1),t.boundingBox||t.computeBoundingBox(),t.boundingBox.min.y<.34&&o.layers.enable(2)),e.add(o),o}var B=class{xyz=[];uv=[];meta=[];deltas=[];indices=[];add(e,t,n,r=1,i=0,a=0,o){return this.xyz.push(e.x,e.y,e.z),this.uv.push(t,n),this.meta.push(r,i,a),this.deltas.push(o?.x??0,o?.y??0,o?.z??0),this.xyz.length/3-1}quad(e,t,n,r,i=!1){i?this.indices.push(e,n,t,n,e,r):this.indices.push(e,t,n,n,r,e)}grid(e,t,n,r=!1){let i=this.xyz.length/3;for(let a=0;a<=t;a++)for(let o=0;o<=e;o++)if(n(o/e,a/t,o,a),o&&a){let t=i+a*(e+1)+o;this.quad(t-e-2,t-e-1,t,t-1,r)}}geometry(){let e=new y;return e.setAttribute(`position`,new m(this.xyz,3)),e.setAttribute(`uv`,new m(this.uv,2)),e.setAttribute(`meta`,new m(this.meta,3)),this.deltas.some(e=>e!==0)&&e.setAttribute(`blinkDelta`,new m(this.deltas,3)),e.setIndex(this.indices),e.computeVertexNormals(),e}};function st(e,t,n){let r=e.getAttribute(`normal`),i=new N,a=new N;for(let e=0;e<=n;e++){let n=e*(t+1),o=n+t;i.fromBufferAttribute(r,n).add(a.fromBufferAttribute(r,o)).normalize(),r.setXYZ(n,i.x,i.y,i.z),r.setXYZ(o,i.x,i.y,i.z)}}var ct=class{renderer;scene=new u;camera=new oe(22,1,.018,20);detailCamera=new oe(7,1,.03,25);cropped=[];actor=new S;cove=function(){let e={...O,uContact:{value:null},uSize:{value:new a(1,1)},uInv:{value:new v},uTrain:{value:1}},t=new r({depthTest:!1,depthWrite:!1,uniforms:e,vertexShader:`varying vec2 st;
      void main(){ st=uv;gl_Position=vec4(position.xy,1.,1.); }`,fragmentShader:nt+`
float stripLight(float x,float a,float b,float r){
  return smoothstep(a-r,a+r,x)*(1.-smoothstep(b-r,b+r,x));
}
float windowLight(vec3 p,float fuzz){
  float a=.94*p.x+.84*p.z+.67*p.y;
  float b=.94*p.x+.84*p.z-.185*p.y;
  float big=stripLight(a,-2.28,1.66,fuzz);
  float shadow=stripLight(a,.58,.79,fuzz*.67);
  float flare=stripLight(a,1.98,2.6,fuzz*.8);
  return (.98*big-.74*shadow+.84*flare)*(.93+.07*stripLight(b,-2.,.8,.89));
}
vec3 gallery(vec3 ray){
  vec3 eye=cameraPosition;
  float u=dot(eye.xz,ray.xz),v=dot(ray.xz,ray.xz);
  float distance=(-u+sqrt(max(0.,u*u-v*(dot(eye.xz,eye.xz)-10.89))))/max(.001,v);
  vec3 wall=eye+distance*ray;
  float side=wall.x*.24;
  float cove=exp(-3.9*max(0.,wall.y));
  float direct=windowLight(wall,.235);
  vec3 plaster=mix(vec3(.742,.696,.635),vec3(.98,.931,.846),.83*direct);
  plaster+=.046*side+.04*bell((wall.y-1.)*.91)-.047*cove;
  plaster-=.035*smoothstep(1.6,3.8,wall.y);
  plaster+=.006*(noise(vec2(dot(wall.xz,vec2(1.,.87)),wall.y)*27.)-.5);
  if(ray.y>=-.001)return plaster;
  vec3 lower=eye-ray*((eye.y+.052)/ray.y);
  vec3 p=eye-ray*(eye.y/ray.y);
  float d=length(p.xz),d2=length(lower.xz);
  vec3 floorColor=mix(vec3(.725,.674,.616),vec3(.936,.871,.774),windowLight(lower,.164));
  floorColor+=.028*bell(lower.z*.73);
  float foot=1.03;
  floorColor-=.14*exp(-11.*abs(d2-foot))+.041*exp(-2.*abs(d2-foot));
  vec3 room=mix(plaster,floorColor,1.-smoothstep(2.91,3.34,d2));
  // A honed travertine turntable, with a very thin champagne metal fillet.
  float aa=clamp(fwidth(d),.00035,.021);
  vec3 stone=mix(vec3(.849,.809,.743),vec3(.983,.945,.862),.97*windowLight(p,.28));
  stone+=.013*noise(p.xz*7.)-.006;
  float trim=1.-smoothstep(.001,.002+aa,abs(d-(foot-.034)));
  stone-=trim*vec3(.144,.162,.18)*min(1.,.005/aa);
  float sideEdge=1.-smoothstep(foot-aa,foot+aa,d2);
  vec3 lip=vec3(.626,.56,.475)+.12*sat(-p.x)+.044*windowLight(p,.28);
  lip+=.09*bell((d-foot)*86.);
  room=mix(room,lip,sideEdge);
  return mix(room,stone,1.-smoothstep(foot-aa,foot+aa,d));
}

    varying vec2 st;
    uniform vec2 uSize;
    uniform mat4 uInv;
    uniform float uTrain;
    uniform vec4 uTurn;
    uniform sampler2D uContact;
    void main(){
      vec2 uv=st;
      vec2 q=(uv-vec2(.47,.47))*vec2(.85,.68);
      float wash=smoothstep(0.,.73,length(q));
      vec3 bg=mix(vec3(.946,.933,.909),vec3(.758,.735,.702),wash);
      bg+=.044*bell((st.y-.23)*4.1)-.027*st.y;
      bg+=.049*(.59-st.x);
      vec4 wp=uInv*vec4(st*2.-1.,.5,1.);
      vec3 ray=normalize(wp.xyz/wp.w-cameraPosition);
      if(uSalon>0.)bg=mix(bg,gallery(ray),uSalon);
      if(ray.y<-.001){
        vec3 p=cameraPosition-ray*(cameraPosition.y/ray.y);
        float falloff=exp(-.55*dot(p.xz,p.xz));
        if(falloff>.002){
          vec3 pos=(uLightView*vec4(p,1.)).xyz*.5+.5;
          float s=0.;
          float phase=hash(floor(gl_FragCoord.xy)) * 6.283;
          vec2 d=vec2(cos(phase),sin(phase))*.064;
          int taps=uDetail<.6?9:24;
          for(int i=0;i<taps;i++){
            vec2 c=pos.xy+(sqrt((float(i)+.5)/float(taps)))*d;
            float z=textureLod(uShadow,c,0.).x;
            s+=sat((pos.z-z)*110.)*step(.01,min(c.x,c.y))*step(max(c.x,c.y),.99);
            d=mat2(-.7374,.6755,-.6755,-.7374)*d;
          }
          float a=uTurn.x;
          vec2 local=mat2(cos(a),sin(a),-sin(a),cos(a))*(p.xz-vec2(0.,.026))+vec2(0.,.026);
          vec2 l=(local-vec2(-.079,.047))/vec2(.049,.141);
          vec2 r=(local-vec2(.082,.129))/vec2(.049,.15);
          vec2 feet=p.xz/2.+.5;
          vec3 density=vec3(0);
          vec2 e=vec2(.011,.005);
          for(int i=0;i<6;i++){
            vec2 off=e*(.65+float(i)*.11);
            density.x+=textureLod(uContact,feet+off,1.8).r;
            density.y+=textureLod(uContact,feet+3.6*off,3.45).r;
            density.z+=textureLod(uContact,feet+9.*off,4.75).r;
            e=mat2(.5,.866,-.866,.5)*e;
          }
          float under=dot(density,vec3(.31,.235,.125))/6.;
          float heels=.21*(exp(-dot(l,l))+exp(-dot(r,r)));
          vec2 u=(local-vec2(-.02,-.035))/vec2(.39,.275);
          float gown=.093*exp(-dot(u,u))*uTrain;
          vec2 v=(p.xz-vec2(.064,-.067))/vec2(.66,.265);
          float pool=.103*exp(-dot(v,v));
          float penumbra=s/float(taps)*.173*falloff;
          bg*=vec3(1.)-vec3(.99,1.,1.045)*min(.8,heels+gown+pool+penumbra+under);
        }
      }
      bg+=(hash(gl_FragCoord.xy)-.5)*.009;
      gl_FragColor=vec4(bg,1.);
    }`}),n=new _(new ae(2,2),t);return n.renderOrder=-1e3,n.frustumCulled=!1,{plane:n,uniforms:e}}();lamp=new re(-1.14,1.14,1.14,-1.14,1,6);depthMat=it();floorCam=new re(-1,1,1,-1,.05,1.05);floorMat=it();contact=new i(384,384,{generateMipmaps:!0,minFilter:C});rt;width=0;height=0;yaw=.19;tilt=.018;aim=.896;framing=2.085;targetX=0;targetZ=.02;offset=0;quality=1;constructor(e){this.renderer=new te({canvas:e,alpha:!1,antialias:!0,powerPreference:`high-performance`}),this.renderer.outputColorSpace=`srgb`,this.scene.add(this.cove.plane,this.actor);let t=new N(0,.8,0);this.lamp.position.copy(ue).multiplyScalar(3.5).add(t),this.lamp.lookAt(t),this.lamp.updateMatrixWorld(),this.lamp.layers.set(1),this.floorCam.position.set(0,-.05,0),this.floorCam.up.set(0,0,1),this.floorCam.lookAt(0,1,0),this.floorCam.layers.set(2),this.floorMat.colorWrite=!0,this.floorMat.fragmentShader=le(!0),this.cove.uniforms.uContact.value=this.contact.texture,O.uLightView.value.multiplyMatrices(this.lamp.projectionMatrix,this.lamp.matrixWorldInverse);let n=new ee(1536,1536,b);n.magFilter=n.minFilter=d,this.rt=new i(1536,1536,{depthTexture:n,colorSpace:``}),O.uShadow.value=n}prepareLight(){let e=this.renderer;e.compile(this.scene,this.camera);let t=new _(this.cove.plane.geometry,[this.depthMat,this.floorMat]);e.setRenderTarget(this.rt),e.compile(t,this.lamp,this.scene),e.setRenderTarget(null)}resize(e,t,n=this.quality){this.width=e,this.height=t,this.quality=n;let r=Math.min(devicePixelRatio,[1,1.6,2.2][n],Math.sqrt([13e5,26e5,43e5][n]/(e*t)));this.renderer.setPixelRatio(r),this.renderer.setSize(e,t,!1),this.cove.uniforms.uSize.value.set(e,t),O.uDetail.value=n===0?.45:1;let i=[1024,1536,2048][n];this.rt.setSize(i,i),O.uShadowTexel.value=1/i,this.camera.aspect=e/t,this.camera.updateProjectionMatrix()}place(){let e=this.camera,t=new N(this.targetX,this.aim,this.targetZ),n=this.framing/(2*Math.tan(e.fov*Math.PI/360)),r=Math.asin(F((.06-this.aim)/n,-1,1)),i=F(this.tilt,Math.max(-.23,r),.39);e.position.set(Math.sin(this.yaw)*Math.cos(i),Math.sin(i),Math.cos(this.yaw)*Math.cos(i)).multiplyScalar(n).add(t),e.lookAt(t),e.setViewOffset(this.width,this.height,-this.offset*this.width,0,this.width,this.height),e.updateMatrixWorld(),this.cove.uniforms.uInv.value.multiplyMatrices(e.matrixWorld,e.projectionMatrixInverse)}shadows(){this.renderer.setRenderTarget(this.rt),this.scene.overrideMaterial=this.depthMat,this.renderer.render(this.scene,this.lamp),this.renderer.setRenderTarget(this.contact),this.scene.overrideMaterial=this.floorMat,this.renderer.render(this.scene,this.floorCam),this.scene.overrideMaterial=null,this.renderer.setRenderTarget(null)}draw(){this.place(),this.shadows(),this.renderer.render(this.scene,this.camera)}cropHeads(e){if(e)this.actor.traverse(e=>{if(!(e instanceof _)||!e.visible)return;let t=e.geometry,n=t.attributes.position;!n||n.count<1200||(e.updateWorldMatrix(!0,!1),t.boundingBox||t.computeBoundingBox(),t.boundingBox.clone().applyMatrix4(e.matrixWorld).min.y>1.545&&(e.visible=!1,this.cropped.push(e)))});else{for(let e of this.cropped)e.visible=!0;this.cropped=[]}}compare(e,t){let n=this.renderer,r=this.detailCamera,i=O.uDetail.value;O.uDetail.value=.45,n.setClearColor(`#f5f2ec`,1),n.clear(),n.setClearColor(0,1),n.setScissorTest(!0);let a=Math.min(.81,Math.max(.61,.63*e[0].width/e[0].height));for(let i=0;i<3;i++){let o=e[i],s=o.width/o.height,c=Math.min(1.05,a/s),l=Math.max(0,.682-s*c),u=.368+.48*l,d=new N(i===0?u:.005+.135*l,(i===1?.451:-.105)+c*.5,i===0?.16:.066),f=c/(2*Math.tan(r.fov*Math.PI/360));r.aspect=s,r.position.set(.082,.063,1).normalize().multiplyScalar(f).add(d),r.lookAt(d),r.updateProjectionMatrix(),r.updateMatrixWorld(),this.cove.uniforms.uInv.value.multiplyMatrices(r.matrixWorld,r.projectionMatrixInverse),this.cove.uniforms.uTrain.value=+(i===0),t.forEach((e,t)=>e.group.visible=i===t),this.shadows();let p=Math.round(o.left),m=Math.round(this.height-o.bottom);n.setViewport(p,m,Math.round(o.width),Math.round(o.height)),n.setScissor(p,m,Math.round(o.width),Math.round(o.height)),n.render(this.scene,r)}n.setScissorTest(!1),n.setViewport(0,0,this.width,this.height),O.uDetail.value=i}};async function lt(){let[e,t]=await Promise.all([fetch(`./maelle.bin`),new s().loadAsync(`./skin.webp`)]);if(!e.ok||!e.body)throw Error(`Unable to load model`);let n=await e.blob(),r=await new Response(n.stream().pipeThrough(new DecompressionStream(`gzip`))).arrayBuffer();return t.colorSpace=ie,t.anisotropy=4,{...function(e){let[t,n,r,i]=new Uint32Array(e,0,4),{landmarks:a,sections:o}=JSON.parse(new TextDecoder().decode(new Uint8Array(e,16,t))),s=16+Math.ceil(t/4)*4,c=new g(new Float32Array(e,s,n*i),i),l=new y;for(let[e,t,n]of[[`position`,3,0],[`normal`,3,3],[`uv`,2,6],[`blinkDelta`,3,8],[`skinInfo`,2,11]])l.setAttribute(e,new E(c,t,n));return l.setIndex(new D(new Uint32Array(e,s+n*i*4,r),1)),{geometry:l,landmarks:a,body:new dt(o),sections:o}}(r),map:t}}var ut=class{min;table;constructor(e,t){this.min=e,this.table=t.map(e=>Float32Array.from(e,e=>e*1e-5))}at(e,t){let n=F((e-this.min)*200,0,this.table.length-1),r=Math.min(n|0,this.table.length-2);return P(this.table[r][t],this.table[r+1][t],n-r)}radius(e,t){let n=(t/M%1+1)%1*48,r=n|0;return P(this.at(e,2+r),this.at(e,2+(r+1)%48),n-r)}project(e,t,n){let r=e[t+1],i=this.at(r,0),a=this.at(r,1),o=e[t]-i,s=e[t+2]-a,c=this.radius(r,Math.atan2(o,s))+n,l=o*o+s*s;if(l<c*c&&l>1e-12){let n=c/Math.sqrt(l);e[t]=i+o*n,e[t+2]=a+s*n}}},dt=class{limbs;data;min;inv;n;constructor(e){this.limbs=e.limbs.map(e=>new ut(e.min,e.data)),this.min=e.min,this.inv=1/e.step,this.n=e.n,this.data=e.data.map(e=>Float32Array.from(e,e=>e*1e-5));for(let t of[2,6]){let n=this.data.findIndex(e=>e[t+1]>e[t]);if(n<1)continue;let r=this.data[n];for(let i=n-1;i>=0;i--){let a=this.data[i],o=(n-i)*e.step,s=(t===2?-1:1)*o*o*32;a[t]=r[t]+s,a[t+1]=r[t+1]+s,a[t+2]=r[t+2],a[t+3]=r[t+3]}}}at(e,t){let n=F((e-this.min)*this.inv,0,this.data.length-1),r=Math.min(this.data.length-2,n|0);return P(this.data[r][t],this.data[r+1][t],n-r)}radius(e,t){let n=(t/M%1+1)%1*this.n,r=n|0;return P(this.at(e,10+r),this.at(e,10+(r+1)%this.n),n-r)}clearance(e,t,n){let r=e-this.at(t,0),i=n-this.at(t,1);return Math.hypot(r,i)-this.radius(t,Math.atan2(r,i))}surface(e,t,n=0){let r=this.radius(e,t)+n;return new N(this.at(e,0)+r*Math.sin(t),e,this.at(e,1)+r*Math.cos(t))}},en=40*Math.PI/180,tn=400,nn=e=>e*e*e*(10+e*(-15+e*6)),rn=class{angles=new c(0,0,0,0);start=new c(0,0,0,0);timer=0;duration=0;table=new Float32Array(1604);destination=0;revision=0;constructor(){this.bake()}get moving(){return this.timer<this.duration}get neutral(){let e=this.angles;return e.x===0&&e.y===0&&e.z===0&&e.w===0}to(e,t=!1){((e=F(e,-1,1))!==this.destination||t)&&(this.destination=e,this.start.copy(this.angles),this.duration=t?0:1.14+Math.abs(e*en-this.start.x)*1.76,this.timer=0,t&&this.set(e*en,e,e,-e))}advance(e){if(!this.moving)return!1;this.timer=Math.min(this.duration,this.timer+e);let t=this.timer/this.duration,n=this.start,r=this.destination;if(t===1)this.set(r*en,r,r,-r);else{let e=Math.sin(t*Math.PI)**2*(r-n.x/en);this.set(P(n.x,r*en,nn(t)),P(n.y,r,nn(I(.08,1,t))),P(n.z,r,nn(t))+.43*e,P(n.w,-r,nn(t))+.86*e)}return!0}set(e,t,n,r){this.angles.set(e,t,n,r),this.bake()}bake(){let e=this.angles,t=Math.cos(e.x),n=Math.sin(e.x),r=this.table;for(let i=0;i<=tn;i++){let a=i*.005,o=I(.16,.89,a)*(1-I(1,1.47,a)),s=I(.95,1.44,a),c=I(1.49,1.61,a),l=e.x-.034*o*e.y+.069*s*e.z+.18*c*e.w,u=Math.cos(l),d=Math.sin(l),f=.019*o*e.y-.01*s*e.z;r[i*4]=u,r[i*4+1]=d,r[i*4+2]=t*f-.026*d,r[i*4+3]=.026*(1-u)-n*f}this.revision++}transform(e,t,n,r=e){let i=this.table,a=F(e[t+1]*200,0,399.9999),o=a|0,s=a-o,c=o*4,l=P(i[c],i[c+4],s),u=P(i[c+1],i[c+5],s),d=P(i[c+2],i[c+6],s),f=P(i[c+3],i[c+7],s),p=e[t],m=e[t+2];r[t+1]=e[t+1],n?(r[t]=l*(p-d)-u*(m-f),r[t+2]=u*(p-d)+l*(m-f)):(r[t]=l*p+u*m+d,r[t+2]=-u*p+l*m+f)}map(e,t=!1,n=e){if(this.neutral)return e!==n&&n.set(e),n;for(let r=0;r<e.length;r+=3)this.transform(e,r,t,n);return n}point(e,t=!1,n=e.y,r=!1){let i=this.table,a=F(n*200,0,399.9999),o=a|0,s=a-o,c=o*4,l=P(i[c],i[c+4],s),u=P(i[c+1],i[c+5],s),d=r?0:P(i[c+2],i[c+6],s),f=r?0:P(i[c+3],i[c+7],s),{x:p,z:m}=e;return t?e.set(l*(p-d)-u*(m-f),e.y,u*(p-d)+l*(m-f)):e.set(l*p+u*m+d,e.y,-u*p+l*m+f)}},an=2.4,on=class{setpoint=0;elapsed=0;base=0;pulse=an;yaw=0;desired=0;x=1;z=0;speed=0;get gusting(){return this.pulse<an}get phase(){return this.pulse/an}get heading(){return this.desired}set(e){this.setpoint=F(e,0,6)}direct(e){let t=e-this.yaw;this.desired=this.yaw+Math.atan2(Math.sin(t),Math.cos(t))}gust(){this.gusting||(this.pulse=0)}stop(){this.set(0),this.gusting&&(this.base=this.speed,this.pulse=an)}clear(){this.elapsed=this.base=this.setpoint=this.speed=0,this.yaw=this.desired=0,this.x=1,this.z=0,this.pulse=an}advance(e){var t;this.elapsed+=e,this.pulse=Math.min(an,this.pulse+e),this.base+=(this.setpoint-this.base)*(1-Math.exp(-e*4.15)),Math.abs(this.base-this.setpoint)<.003&&(this.base=this.setpoint),this.speed=this.base+(6-this.base)*(t=this.pulse,I(0,.51,t)*(1-I(1.09,an,t)));let n=F(this.desired-this.yaw,-e*4.9,e*4.9);return this.yaw+=n,this.x=Math.cos(this.yaw),this.z=-Math.sin(this.yaw),this.speed>1e-4}load(e,t,n,r,i){let a=3*n,o=e.length-a,s=602/r,c=this.speed,l=this.x,u=this.z,d=this.elapsed;for(let n=0;n<e.length;n+=3){let r=n%a,f=n+(r===0?a-3:-3),p=n+(r===a-3?3-a:3),m=n<a?n:n-a,h=n>=o?n:n+a,g=e[p]-e[f],_=e[p+1]-e[f+1],v=e[p+2]-e[f+2],y=e[h]-e[m],b=e[h+1]-e[m+1],x=e[h+2]-e[m+2],S=_*x-v*b,C=v*y-g*x,w=g*b-_*y,T=1/Math.max(1e-6,Math.sqrt(S*S+C*C+w*w));S*=T,C*=T,w*=T;let E=e[n],D=e[n+1],ee=e[n+2],te=E*l+ee*u,ne=E*u-ee*l,re=4.1*d-4.4*te,ie=Math.sin(re+6.3*D-1.85*ne),ae=Math.sin(1.4*re-8.4*D+5.3*ne),oe=c*F(.84+.11*ie+.05*ae,.65,1)*(.77+.23*I(.003,.085,D))*(1-.21*I(-.15,.23,te))*(1-.48*I(.49,.918,D)),se=I(.32,.038,D)*I(-.21,.38,te),ce=.105*ie+.045*ae,le=(l+u*ce)*oe-(E-t[n])*90,ue=(.22+.11*ae+se*(.246+.1*ie))*oe-(D-t[n+1])*90,O=(u-l*ce)*oe-(ee-t[n+2])*90,de=le*S+ue*C+O*w,et=.171*de*Math.abs(de),tt=(.046+se*.008)*Math.sqrt(le*le+ue*ue+O*O),nt=s*I(0,.4,c);i[n]=(et*S+tt*le)*nt,i[n+1]=(et*C+tt*ue)*nt,i[n+2]=(et*w+tt*O)*nt}}},sn=1/90,cn=class{turn=new rn;wind=new on;ticks=0;carry=0;update(e,t,n=!1){let r=!1;for(let e of t)for(let t of e.cloths)t.holding&&(r=!0),t.options.fitted||t.attach(this.turn);for(this.carry+=Math.min(e,sn*6);this.carry>=sn-1e-10;){this.ticks++,r||this.turn.advance(sn),this.wind.advance(sn);for(let e of t)for(let t of e.cloths)t.options.fitted||t.tick(this.wind);this.carry-=sn}for(let r of t)for(let t of r.cloths)t.options.fitted&&t.update(e),t.project(n)}},V=e=>document.getElementById(e),H=30,ln=120,un=class{studio;w;element=V(`gust-study`);range=V(`time`);replay=V(`again`);peak=V(`at-peak`);clock=new cn;openings=[];cloths=[];cards=[];traces=[];savedQuality=1;wasFocused;delay=0;worker;pending=0;prepared=!1;waiting=0;dirty=!1;index=0;chosenFrame=null;points=[0,0,0];measures=[];get active(){return!this.element.hidden}get running(){return this.active&&this.measures.length<=ln}get inWorker(){return!!this.worker}constructor(e,t){this.studio=e,this.w=t;let n=V(`triptych`);for(let e=0;e<3;e++){let r=document.createElement(`section`);r.className=`panel`;let i=[`Silk`,`Wool`,`Denim`][e],a=t.looks[e].cloths[0];r.innerHTML=`<div class="lab-name"><h3>`+i+`</h3><span>`+a.fabric.density+` g/m²</span></div><div class="aperture"></div><div class="track"><b></b><s></s><svg aria-hidden="true" viewBox="0 0 120 250" preserveAspectRatio="none"><path vector-effect="non-scaling-stroke"></path></svg><i></i></div><div class="readings"><span>Travel <strong>0</strong> mm</span><button aria-label="Show `+i.toLowerCase()+` peak">Peak <strong>0</strong> mm</button></div>`,r.querySelector(`button`).onclick=()=>this.scrub(this.points[e]),n.append(r),this.cards.push(r)}this.cloths=t.looks.flatMap(e=>e.cloths.filter(e=>!e.options.fitted)),this.range.oninput=()=>this.scrub(+this.range.value),this.replay.onclick=()=>this.start(.12),this.peak.onclick=()=>this.scrub(this.points[0]),V(`end-study`).onclick=()=>this.close(),window.addEventListener(`resize`,()=>{this.active&&this.resize()}),window.addEventListener(`keydown`,e=>{if(this.active&&(e.key===`Escape`&&(e.preventDefault(),this.close()),e.key===`Tab`)){let t=Array.from(this.element.querySelectorAll(`button:enabled,input:enabled`)),n=t[t.length-1],r=t[0];e.shiftKey&&document.activeElement===r?(e.preventDefault(),n.focus()):!e.shiftKey&&document.activeElement===n&&(e.preventDefault(),r.focus())}})}open(){this.w.changing||this.active||(this.wasFocused=document.activeElement,this.w.controls.cancel(),this.w.controls.brushActive=!1,V(`interface`).inert=!0,V(`studio`).inert=!0,document.body.classList.add(`comparing`),this.element.hidden=!1,V(`end-study`).focus(),O.uTurn.value.set(0,0,0,0),O.uSalon.value=0,de(0,0),this.savedQuality=this.studio.quality,this.studio.cropHeads(!0),this.studio.resize(innerWidth,innerHeight,0),this.resize(),this.offload(),this.start(.65))}offload(){if(typeof Worker<`u`)try{let e=this.worker=new Worker(new URL(new URL(`air-worker-LY-rGllk.js`,import.meta.url).href,``+import.meta.url),{type:`module`});e.onmessage=({data:t})=>{this.worker===e&&this.active&&(this.waiting=0,t===`ready`?this.prepared=!0:(this.pending--,this.commit(t)))},e.onerror=t=>{t.preventDefault(),this.worker===e&&this.fallback()},e.onmessageerror=()=>{this.worker===e&&this.fallback()},e.postMessage({init:this.w.reference})}catch{this.worker?.terminate(),this.worker=void 0}}fallback(){this.worker?.terminate(),this.worker=void 0,this.active&&this.start(.1)}resize(){this.openings=this.cards.map(e=>e.querySelector(`.aperture`).getBoundingClientRect()),this.dirty=!0}start(e){this.worker&&this.measures.length&&this.worker.postMessage({reset:!0}),this.prepared=!1,this.pending=this.waiting=0;for(let e of this.w.looks)for(let t of e.cloths)t.restore();this.w.responses.forEach(e=>e.clear()),this.clock=new cn,this.clock.wind.gust(),this.delay=-e,this.measures=[],this.traces=[``,``,``],this.points=[0,0,0],this.chosenFrame=null,this.lock(!0),this.capture()}lock(e){this.range.disabled=this.replay.disabled=this.peak.disabled=e;for(let t of this.cards)t.querySelector(`button`).disabled=e;this.element.classList.toggle(`in-flight`,e),this.replay.lastChild.textContent=e?`Measuring…`:`Replay gust`}capture(e=0){let t=this.w.responses.map(e=>e.read());this.commit({nodes:this.cloths.map(e=>e.current.slice()),travel:t,metresPerSecond:this.clock.wind.speed,ticks:this.clock.ticks,cpuMs:e})}commit(e){let t=this.measures.length;this.w.responses.forEach((n,r)=>{let i=e.travel[r];n.peak=Math.max(n.peak,i),n.shift=i,i>=n.peak&&(this.points[r]=t),this.traces[r]+=(t?`L`:`M`)+t+` `+(250-i).toFixed(2)}),this.measures.push(e),this.index=t,t===ln&&this.lock(!1),this.dirty=!0}scrub(e){this.running||(this.chosenFrame=e)}display(){let e=this.measures[this.index];this.range.value=String(this.index),this.range.style.setProperty(`--fill`,this.index/ln*100+`%`),V(`instant`).textContent=(this.index/H).toFixed(2)+` s`,this.range.setAttribute(`aria-valuetext`,V(`instant`).textContent+` at `+e.metresPerSecond.toFixed(1)+` metres per second`),V(`measured-speed`).textContent=e.metresPerSecond.toFixed(1)+` m/s`;for(let[t,n]of this.cards.entries()){let r=n.querySelectorAll(`strong`),i=e.travel[t],a=this.w.responses[t].peak;r[0].textContent=String(Math.round(i)),r[1].textContent=String(Math.round(a)),n.style.setProperty(`--now`,String(Math.min(1,i/320))),n.style.setProperty(`--high`,Math.min(100,100*a/320)+`%`);let o=n.querySelector(`path`);o.getAttribute(`d`)!==this.traces[t]&&o.setAttribute(`d`,this.traces[t]),n.style.setProperty(`--sample`,this.index/ln*100+`%`),n.style.setProperty(`--travel`,Math.min(100,i*.4)+`%`)}this.studio.compare(this.openings,this.w.looks)}update(e){if(this.running){if(this.delay+=Math.min(e,2/H),this.worker){if(!this.prepared)this.delay=Math.min(0,this.delay),(this.waiting+=e)>4&&this.fallback();else if(this.pending&&(this.waiting+=e)>3)this.fallback();else{let e=Math.min(2-this.pending,ln-this.index-this.pending,Math.round(this.delay*H));e>0&&(this.worker.postMessage({steps:e}),this.pending+=e,this.delay-=e/H)}}else for(;this.delay+1e-9>=1/H&&this.running;){let e=this.delay+1e-9>=2/H&&this.measures.length<ln,t=performance.now();this.clock.update(1/H,this.w.looks,e),this.delay-=1/H,this.capture(performance.now()-t)}}else this.chosenFrame!==null&&(this.index=this.chosenFrame,this.chosenFrame=null,this.dirty=!0);if(this.dirty){if(this.worker||!this.running){let{nodes:e}=this.measures[this.index];this.cloths.forEach((t,n)=>t.showFrame(e[n]))}this.display(),this.dirty=!1}}close(){this.worker?.terminate(),this.worker=void 0,this.measures=[],this.element.hidden=!0,document.body.classList.remove(`comparing`),this.w.looks.forEach((e,t)=>{e.group.visible=t===this.w.current;for(let t of e.cloths)t.restore()}),this.w.runway.update(0,[this.w.look]),this.w.responses.forEach(e=>e.clear()),this.w.controls.brushActive=!0,O.uTurn.value.copy(this.w.runway.turn.angles),O.uSalon.value=1,this.studio.cove.uniforms.uTrain.value=+(this.w.current===0),this.studio.cropHeads(!1),this.studio.resize(innerWidth,innerHeight,this.savedQuality),V(`interface`).inert=!1,V(`studio`).inert=!1,this.wasFocused?.focus()}},dn={breeze:`M1.5 8.2h12c4.4 0 4.4-6.2.1-6.2-1.8 0-3 1.1-3 2.5M1.5 12H20c3.7 0 3.7-5.5.4-5.5M1.5 15.8H12c4.5 0 4.5 6.2.2 6.2-1.8 0-3.2-1.1-3.2-2.5`,play:`M22 12A10 10 0 1 1 2 12a10 10 0 1 1 20 0M10 8l6 4-6 4Z`,pause:`M8 5v14m8 0V5`,left:`M15 5l-7 7 7 7`,right:`M9 5l7 7-7 7`,compare:`M2 4h20v16H2zM8.66 4v16M15.33 4v16`,info:`M12 2.3a9.7 9.7 0 1 0 0 19.4 9.7 9.7 0 1 0 0-19.4M12 10.6V17m0-10v.6`,sliders:`M2 7h5m4 0h11M9 4.6a2.4 2.4 0 1 0 .01 0M2 17h11m4 0h5m-7-2.4a2.4 2.4 0 1 0 .01 0`,expand:`M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6`,collapse:`M9 3v6H3m18 0h-6V3M3 15h6v6m6 0v-6h6`,plus:`M3 12h18M12 3v18`,close:`M5 5l14 14M19 5 5 19`,orbit:`M5.3 7.8C3.2 8.7 2 10 2 11.6c0 2.7 4.6 4.7 10.2 4.7 5.3 0 9.8-2.1 9.8-4.7 0-2.3-3.7-4.2-8.5-4.5m2.6-2.4L13.2 7l2.9 2.7M8.2 19.1l2.8-2.8-2.8-2.8`,wheel:`M5.7 8.4a6.3 6.3 0 1 1 12.6 0v7.2a6.3 6.3 0 1 1-12.6 0ZM12 6v4`,hand:`M8 12V3.6a1.6 1.6 0 0 1 3.2 0v7-2.9a1.55 1.55 0 0 1 3.1 0v3.1-2a1.55 1.55 0 0 1 3.1 0v3.1-1.3a1.55 1.55 0 0 1 3.1 0V15c0 4.4-2.6 6.8-6.4 6.8h-1.5a7 7 0 0 1-5-2.1l-4.4-5.9c-1.4-2 .4-3.7 2-2.6L8 13.4Z`,camera:`M3 6.8h4.2l1.5-2.7h6.6l1.5 2.7H21a1.1 1.1 0 0 1 1.1 1.1v10.7a1.1 1.1 0 0 1-1.1 1.1H3a1.1 1.1 0 0 1-1.1-1.1V7.9A1.1 1.1 0 0 1 3 6.8ZM12 9.1a4 4 0 1 0 .01 0`,arrow:`M2 12h19m-6-6 6 6-6 6`,pinch:`M5 11V5h6m8 8v6h-6M5 5l14 14`};function U(e){return`<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="`+dn[e]+`"/></svg>`}var W=e=>document.getElementById(e),er=14.6,tr=class{studio;w;element=W(`film`);bar=this.element.querySelector(`.progress b`);time=0;lastWind=0;lastAngle=0;lastTurn=0;start=[];lens=[];offsetYaw=0;paused=!1;get active(){return!this.element.hidden}constructor(e,t){this.studio=e,this.w=t,W(`watch`).onclick=()=>this.play(),W(`stop-film`).onclick=()=>this.end(),W(`pause-film`).onclick=()=>this.pause(!this.paused),window.addEventListener(`keydown`,e=>{this.active&&(e.key===`Escape`&&(e.preventDefault(),this.end()),e.key===` `&&e.target===document.body&&(e.preventDefault(),this.pause(!this.paused)),e.key===`Tab`&&(e.preventDefault(),W(document.activeElement===W(`stop-film`)?`pause-film`:`stop-film`).focus()))}),window.addEventListener(`resize`,()=>{this.active&&this.setup()})}setup(){let e=this.w,t=this.studio,n=t.width/t.height<.83,r=e.current===1,i=e.current===2,a=n?Math.max(2.36,1.37*t.height/t.width):2.22,o=n?1.12:Math.min(1.49,Math.max(r?.767:i?.85:1,(r?1.06:i?.91:1.82)*t.height/t.width)),s=r?.795:i?.32:.258,c=n?1.394:1.477,l=n?0:.095,u=e.current===0?l*1.03:l*.35;this.lens=[[0,.18,a,.89,.048,0,.015],[1.7,.06,a*.992,.898,.042,.01,.026],[3.6,-.31,a*.983,.883,.018,l*.44,.018],[6.2,-.18,o,s+.026,.048,u,.131],[8.15,.18,o*1.03,s,.032,u*.73,.096],[10.7,.46,n?1.04:.866,c,.065,l*.54,.066],[12.1,.27,n?1.11:.938,c-.024,.045,l*.34,.058],[14.2,.087,a,.895,.034,0,.026],[er,.074,a,.896,.036,0,.026]]}play(){let e=this.w,t=this.studio;if(e.changing||this.active)return;e.controls.cancel(),e.controls.brushActive=!1;let{turn:n,wind:r}=e.runway;this.lastWind=r.setpoint,this.lastAngle=r.heading,this.lastTurn=n.destination,r.stop(),r.direct(0),r.set(1.4),n.to(-.72),this.offsetYaw=Math.PI*2*Math.round((t.yaw-.18)/(Math.PI*2)),this.start=[0,t.yaw-this.offsetYaw,t.framing,t.aim,t.tilt,t.offset,t.targetZ],this.setup(),this.time=0,this.element.hidden=!1,this.pause(!1),W(`film-name`).textContent=W(`name`).textContent,W(`film-look`).textContent=`Runway     /     0`+(e.current+1),W(`interface`).inert=!0,W(`studio`).inert=!0,document.body.classList.add(`filming`),W(`pause-film`).focus({preventScroll:!0})}pause(e){this.paused=e;let t=W(`pause-film`);t.setAttribute(`aria-label`,e?`Resume film`:`Pause film`),t.innerHTML=U(e?`play`:`pause`)}apply(e){let t=this.time+e,n=this.time;this.time=t;let r=this.studio,{turn:i,wind:a}=this.w.runway,o=e=>t>=e&&n<e;o(.8)&&a.gust(),o(3.42)&&(i.to(.73),a.direct(Math.PI)),o(5.75)&&a.gust(),o(8.83)&&(i.to(.1),a.direct(.14)),o(11.5)&&(i.to(-.31),a.gust());let s=I(0,1.42,t),c=e=>P(this.start[e],R(this.lens,t,e),s);r.yaw=c(1)+this.offsetYaw,r.framing=c(2),r.aim=c(3),r.tilt=c(4),r.offset=c(5),r.targetZ=c(6),this.bar.style.transform=`scaleX(`+Math.min(1,t/er)+`)`,W(`film-speed`).textContent=a.speed.toFixed(1)+` m/s`,this.element.style.setProperty(`--title`,String(I(.05,1.02,t)*(1-I(3.65,4.8,t)))),t>=er&&this.end()}end(){let{wind:e,turn:t}=this.w.runway;e.stop(),e.direct(this.lastAngle),e.set(this.lastWind),t.to(this.lastTurn),this.element.hidden=!0,this.paused=!1,W(`interface`).inert=!1,W(`studio`).inert=!1,this.w.controls.brushActive=!0,this.w.controls.home(),document.body.classList.remove(`filming`),W(`watch`).focus({preventScroll:!0})}},nr=e=>document.getElementById(e),G=e=>nr(e),rr=(e,t)=>e.setAttribute(`aria-pressed`,String(t)),ir=class{studio;w;study;film;active=!1;air=nr(`air`);range=nr(`force`);speed=nr(`airspeed`);gust=G(`gust`);direction=nr(`heading`);menu=G(`air-menu`);turns=Array.from(document.querySelectorAll(`[data-turn]`));compare=Array.from(document.querySelectorAll(`.air-compare`));blocked;value=2.5;startFilm=!1;constructor(e,t,n){this.studio=e,this.w=t;let{wind:r,turn:i}=t.runway;this.study=new un(e,t),this.film=new tr(e,t);let a=n.has(`runway`)||n.has(`cinema`)||!n.has(`still`)&&!n.has(`studio`);this.startFilm=n.has(`cinema`)&&!t.reduced,t.reduced&&(this.value=0),this.room(a,!0),G(`runway-tab`).onclick=()=>this.room(!0),G(`studio-tab`).onclick=()=>this.room(!1),this.range.oninput=()=>{this.value=+this.range.value,this.wind()},this.gust.onclick=()=>{t.changing||r.gust()},G(`reverse`).onclick=()=>r.direct(r.heading+Math.PI),this.turns.forEach(e=>e.onclick=()=>{if(t.changing)return;let n=+e.dataset.turn;i.to(!n&&!i.destination?1:n),this.mark()}),this.menu.onclick=()=>this.expand(!document.body.classList.contains(`air-open`)),G(`air-close`).onclick=()=>{this.expand(!1),this.menu.focus()},this.compare.forEach(e=>e.onclick=()=>{t.changing||(this.expand(!1),this.study.open())}),document.addEventListener(`pointerdown`,e=>{!this.air.contains(e.target)&&!this.menu.contains(e.target)&&this.expand(!1)},!0),window.addEventListener(`keydown`,e=>{e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey||this.study.active||this.film.active||nr(`drawer`).open||!this.active||(e.key===`Escape`&&document.body.classList.contains(`air-open`)&&(e.preventDefault(),this.expand(!1)),e.key===` `&&(e.target===document.body||e.target===nr(`studio`))&&(e.preventDefault(),e.repeat||this.gust.click()))})}expand(e){document.body.classList.toggle(`air-open`,e),this.menu.setAttribute(`aria-expanded`,String(e))}mark(){let e=this.w.runway.turn.destination;this.turns.forEach(t=>{+t.dataset.turn?rr(t,e===+t.dataset.turn):(t.textContent=e?`Front`:`Turn`,t.setAttribute(`aria-label`,e?`Face front`:`Turn model`))})}wind(){this.range.value=String(this.value),this.range.setAttribute(`aria-valuetext`,this.value.toFixed(1)+` metres per second`),this.range.style.setProperty(`--fill`,100*this.value/Number(this.range.max)+`%`),this.w.runway.wind.set(this.value)}motion(e){e&&(this.value=0,this.wind(),this.w.runway.wind.stop(),this.w.runway.turn.to(0),this.mark())}room(e,t=!1){this.active=e,document.body.classList.toggle(`runway`,e),rr(G(`runway-tab`),e),rr(G(`studio-tab`),!e),(t||this.w.reduced)&&(O.uSalon.value=+!!e),e?this.wind():(this.w.runway.wind.stop(),this.w.runway.turn.to(0)),this.expand(!1),this.mark()}update(e){let{wind:t}=this.w.runway;if(this.startFilm&&!this.w.changing&&(this.startFilm=!1,this.film.play()),this.film.active){this.film.apply(e);return}if(O.uSalon.value=F(O.uSalon.value+(this.active?1:-1)*e*1.78),!this.active){this.blocked=void 0;return}let n=t.speed.toFixed(1)+` m/s`;this.speed.textContent!==n&&(this.speed.textContent=n);let r=t.gusting?t.phase:0;this.gust.style.setProperty(`--pulse`,String(r)),this.gust.setAttribute(`aria-busy`,String(t.gusting));let{yaw:i}=this.studio,a=t.x*Math.cos(i)-t.z*Math.sin(i),o=t.x*Math.sin(i)+t.z*Math.cos(i);this.direction.style.transform=`rotate(`+Math.atan2(.59*o,a)+`rad)`;let s=this.w.changing;s!==this.blocked&&(this.blocked=s,this.air.inert=s,G(`watch`).disabled=s,this.compare.forEach(e=>e.disabled=s))}},ar=`uniform vec3 uGaze;`+k+`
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
`+A,or=96,sr=class{mesh;boxes=[];version=-1;inverse=new v;local=new l;a=new o;b=new o;c=new o;point=new o;best=new o;constructor(e){this.mesh=e}hit(e){let t=this.mesh,n=t.geometry,r=n.index.array,i=n.attributes.position,a=i.array,o=i instanceof E,s=o?i.data.stride:i.itemSize,c=o?i.offset:0,l=o?i.data.version:i.version,u=this.boxes;if(l!==this.version){for(let e=0,t=0;e<r.length;e+=or,t++){let n=Math.min(r.length,e+or),i=u[t]??(u[t]=new w),o=1/0,l=1/0,d=1/0,f=-1/0,p=-1/0,m=-1/0;for(let t=e;t<n;t++){let e=r[t]*s+c,n=a[e],i=a[e+1],u=a[e+2];n<o&&(o=n),i<l&&(l=i),u<d&&(d=u),n>f&&(f=n),i>p&&(p=i),u>m&&(m=u)}i.min.set(o,l,d),i.max.set(f,p,m)}this.version=l}let{a:d,b:f,c:p,point:m,local:h,best:g}=this;h.copy(e).applyMatrix4(this.inverse.copy(t.matrixWorld).invert());let _=Array.isArray(t.material)?t.material[0]:t.material,v=_.side===1,y=_.side===2,b=1/0;for(let e=0;e<u.length;e++){if(!h.intersectsBox(u[e]))continue;let t=Math.min(r.length,(e+1)*or);for(let n=e*or;n<t;n+=3){if(d.fromArray(a,r[n]*s+c),f.fromArray(a,r[n+1]*s+c),p.fromArray(a,r[n+2]*s+c),!h.intersectTriangle(v?p:d,f,v?d:p,!y,m))continue;let e=h.origin.distanceToSquared(m);e<b&&(g.copy(m),b=e)}}if(b===1/0)return;let x=g.clone().applyMatrix4(t.matrixWorld);return{point:x,distance:e.origin.distanceTo(x)}}},cr=new WeakMap;function lr(e,t){let n=cr.get(e);return n||(n=new sr(e),cr.set(e,n)),n.hit(t)}var ur=class{studio;cloths;pose;wind;ray=new et;plane=new p;down=new o;normal=new o;drag;touch=new Map;pinch=0;last;hover;previous=0;canvas;pointer;focusOffset=0;styleIndex=0;yaw=.24;tilt=.026;aim=.902;frame=2.07;center=.026;panning=0;resetVelocity=0;velocity=0;focus=`full`;free=!1;reduction=!1;entrance=0;train;limits={height:0,offset:0,aim:0};onfocus=()=>{};oninteract=()=>{};brushActive=!0;constructor(e,t,n,r,i){this.studio=e,this.cloths=t,this.pose=r,this.wind=i;let a=n.object.geometry.attributes.position;this.train=new Float32Array(a.array.slice(-3*(n.columns+1))),this.canvas=e.renderer.domElement,this.pointer=document.querySelector(`#pointer`)??void 0;let o=this.canvas;o.style.touchAction=`none`,o.addEventListener(`pointerdown`,this.start),o.addEventListener(`pointermove`,this.move),o.addEventListener(`pointerup`,this.end),o.addEventListener(`pointercancel`,this.end),o.addEventListener(`lostpointercapture`,this.end),o.addEventListener(`pointerleave`,()=>{this.drag||this.clearHover()}),o.addEventListener(`contextmenu`,e=>e.preventDefault()),o.addEventListener(`wheel`,this.wheel,{passive:!1}),window.addEventListener(`blur`,()=>this.cancel()),this.home(!0)}get compact(){let{width:e,height:t}=this.studio;return e/t<=.9||e<=670&&e<=t}get centerY(){return this.compact?.903-this.fullHeight*F(.068+12/this.studio.height,.074,.092):.903}get fullHeight(){let e=this.studio.width/this.studio.height;return this.compact?Math.max(1.91/(.81-Math.max(139,this.studio.height*.186)/this.studio.height),1.247/e):e<1.3?Math.max(2.1,2.31/e):2.124}frameTrain(){let{width:e,height:t,camera:n}=this.studio,r=e/t,i=2*Math.tan(n.fov*Math.PI/360),a=Math.max(this.tilt,Math.asin((.06-this.aim)*i/this.frame)),o=this.yaw-this.pose.angles.x,s=Math.sin(o),c=Math.cos(o),l=Math.sin(a),u=Math.cos(a),d=this.compact?Math.min(.259,.438-126/t):.476,f=this.frame,p=0,m=0,h=0,g=this.train;for(let e=0;e<g.length;e+=3){let t=g[e],n=g[e+1]-this.aim,r=g[e+2]-this.center,a=t*s+r*c,o=t*c-r*s,_=i*(a*u+n*l);f=Math.max(f,(a*l-n*u)/Math.max(.12,d)+_),p=Math.max(p,_),m=Math.min(m,o),h=Math.max(h,o)}if(r<.72&&this.wind.speed>1.7){let e=.216*I(1.7,5.45,this.wind.speed),t=e*(this.wind.x*Math.cos(this.yaw)-this.wind.z*Math.sin(this.yaw));p+=i*e*Math.max(0,this.wind.x*Math.sin(this.yaw)+this.wind.z*Math.cos(this.yaw)),m+=Math.min(0,t),h+=Math.max(0,t)}let _=f-this.frame,v=this.limits;v.aim=this.aim-.49*_*d;let y=p+i*(this.aim-v.aim)*l;v.height=Math.max(this.frame+.59*_,(h-m)/(.948*r)+y);let b=r*(v.height-y);return v.offset=F(this.focusOffset,-.474-m/b,.474-h/b),v}garment(e){this.styleIndex=e,!this.free&&this.focus===`hem`&&this.select(`hem`)}resize(){this.free?this.onfocus(`free`):this.select(this.focus,!0)}reduce(e){this.reduction=e}introduce(){this.reduction||(this.studio.yaw=this.yaw-.52,this.studio.framing=this.frame*1.085,this.entrance=2.16)}home(e=!1){this.select(`full`,e)}turn(e){this.velocity=0,this.yaw+=e}select(e,t=!1){this.cancel(),this.free=!1,this.focus=e,this.onfocus(e),this.velocity=0,this.panning=0,this.focusOffset=0;let n=this.studio.width/this.studio.height,r=Math.min(1,n/.9);switch(e){case`portrait`:this.frame=Math.max(.608,.33/n),this.aim=1.57-.016*(1-r),this.center=.079,this.tilt=.021,this.yaw=.22;break;case`hem`:this.frame=Math.max(1.078,.731/n),this.aim=this.styleIndex===1?.84:this.compact?.34:.359,this.center=this.styleIndex===0?.14:.085,this.tilt=.063,this.yaw=.132,this.focusOffset=this.styleIndex===0?.023:0;break;case`detail`:this.frame=Math.max(.84,.57/n),this.aim=1.121,this.center=.058,this.tilt=.091,this.yaw=-.39;break;case`full`:this.frame=this.fullHeight,this.focusOffset=this.compact?.027:0,this.aim=this.centerY,this.center=.018,this.tilt=.022,this.yaw=.175}let i=Math.PI*2;this.yaw+=i*Math.round((this.studio.yaw-this.yaw)/i),t&&this.update(1,!0)}changeFocus(){this.free||(this.free=!0,this.onfocus(`free`))}zoom(e,t){this.entrance=0;let n=this.frame;this.frame=F(n*e,.307,this.fullHeight*1.165),this.aim=F(this.aim+(n-this.frame)*(.5-t/this.studio.height),.2,1.686);let r=I(this.fullHeight*.77,this.fullHeight,this.frame);this.aim=P(this.aim,this.centerY,r),this.center=P(this.center,.018,r),this.focusOffset=this.compact?.027*r:0,this.panning*=1-r,r>.99?(this.free=!1,this.focus=`full`,this.onfocus(`full`)):this.changeFocus()}zoomIn(e){this.zoom(Math.exp(e*.229),this.studio.height*.428)}wheel=e=>{e.preventDefault(),this.drag||this.zoom(Math.exp(F(e.deltaY*(e.deltaMode===1?.024:.0013),-.36,.36)),e.clientY)};rayThrough(e){return this.ray.setFromCamera(new a(2*e.x/this.studio.width-1,1-2*e.y/this.studio.height),this.studio.camera),this.ray.ray}pick(e){let t=this.rayThrough(e);if(this.pose.neutral)return this.pickLocal();{let e=t.origin.clone(),n=t.direction.clone(),r=-(e.x*n.x+e.z*n.z)/(n.x*n.x+n.z*n.z),i=e.y+r*n.y;for(let r=0;r<3;r++){this.pose.point(t.origin.copy(e),!0,i),this.pose.point(t.direction.copy(n),!0,i,!0).normalize();let a=this.pickLocal();if(!a)return;if(Math.abs(a.point.y-i)<5e-4||r===2)return a.cloth.worldSpace&&this.pose.point(a.point),a;i=a.point.y}}}pickLocal(){let e;for(let t of this.cloths){let n=lr(t.panel.object,this.ray.ray);n&&(!e||n.distance<e.distance)&&(e={distance:n.distance,point:n.point,cloth:t})}let t=this.studio.actor.children[0];if(e&&t instanceof _){let n=lr(t,this.ray.ray);if(n&&n.distance<e.distance-.002)return}return e}start=e=>{if(this.touch.size>1||e.button>2)return;this.entrance=0;let t=new a(e.clientX,e.clientY);if(this.touch.set(e.pointerId,t.clone()),this.canvas.setPointerCapture(e.pointerId),this.velocity=0,this.hover=void 0,this.touch.size===2){this.release();let[e,t]=this.touch.values();this.pinch=e.distanceTo(t),this.drag=void 0;return}let n=e.button===1||e.shiftKey?`pan`:`orbit`;if(this.drag={id:e.pointerId,last:t,style:n},this.brushActive&&!e.shiftKey&&!e.altKey&&e.button===0){let e=this.pick(t);e&&e.cloth.hold(e.point)&&(this.drag.style=`pull`,this.drag.cloth=e.cloth,this.studio.camera.getWorldDirection(this.normal).negate(),this.down.copy(e.point),e.cloth.worldSpace||this.pose.point(this.down),this.plane.setFromNormalAndCoplanarPoint(this.normal,this.down))}this.oninteract(this.drag.style),e.pointerType!==`touch`&&this.setHint(t,this.drag.style===`pull`,!0)};move=e=>{let t=new a(e.clientX,e.clientY);if(this.touch.get(e.pointerId)?.copy(t),this.touch.size===2){let[e,t]=this.touch.values(),n=e.distanceTo(t);n>5&&this.pinch>5&&this.zoom(this.pinch/n,(e.y+t.y)/2),this.pinch=n;return}if(!this.drag){e.pointerType!==`touch`&&(this.hover={p:t,id:e.pointerId});return}if(e.pointerId!==this.drag.id)return;let{last:n,style:r,cloth:i}=this.drag,o=t.x-n.x,s=t.y-n.y;if(r===`pull`&&i){let e=this.rayThrough(t).intersectPlane(this.plane,new N);e&&(e.sub(this.down),i.worldSpace?i.move(e,this.normal):i.move(this.pose.point(e,!0,this.down.y,!0),this.pose.point(this.normal.clone(),!0,this.down.y,!0)))}else if(r===`pan`)this.aim=F(this.aim+s*this.frame/this.studio.height,.16,1.701),this.panning=F(this.panning+o/this.studio.width,-.31,.31),this.changeFocus();else{let e=-o*4.2/Math.min(this.studio.width,1e3);this.yaw+=e,this.tilt=F(this.tilt+s*.0032,-.226,.37),this.velocity=F(e,-.084,.084),this.resetVelocity=performance.now()}n.copy(t),e.pointerType!==`touch`&&this.setHint(t,r===`pull`,!0)};end=e=>{if(this.touch.delete(e.pointerId)&&this.touch.size===0){performance.now()-this.resetVelocity>72&&(this.velocity=0);let t=this.drag?.style===`pull`;this.release(),this.drag=void 0,this.last=void 0,!t&&e.pointerType!==`touch`&&(this.hover={p:new a(e.clientX,e.clientY),id:e.pointerId})}};release(){this.drag?.cloth?.release(),this.clearHover()}cancel(){this.release(),this.touch.clear(),this.drag=void 0,this.velocity=0,this.pinch=0,this.entrance=0}clearHover(){this.pointer?.classList.remove(`on`,`pull`),this.last=void 0,this.hover=void 0,this.canvas.style.cursor=`grab`}setHint(e,t,n){let r=this.pointer;this.canvas.style.cursor=t&&r?`none`:n?`grabbing`:`grab`,r&&(r.style.transform=`translate3d(`+e.x+`px,`+e.y+`px,0)`,r.classList.toggle(`on`,t),r.classList.toggle(`pull`,n))}update(e,t=!1){!this.drag&&Math.abs(this.velocity)>1e-4&&!this.reduction&&(this.yaw+=this.velocity*e*37,this.velocity*=Math.exp(-e*7.9));let n=this.studio,r=t||this.reduction?1:1-Math.exp(-(this.drag?17:8)*e);if(this.entrance){let t=Math.max(0,this.entrance-e);r=1-(t/this.entrance)**2,this.entrance=t}n.yaw=P(n.yaw,this.yaw,r),n.tilt=P(n.tilt,this.tilt,r);let i=!this.free&&this.focus===`full`&&this.styleIndex===0?this.frameTrain():null;if(n.aim=P(n.aim,i?.aim??this.aim,r),n.targetZ=P(n.targetZ,this.center,r),n.framing=P(n.framing,i?.height??this.frame,r),n.offset=P(n.offset,(i?.offset??this.focusOffset)+this.panning,r),!this.drag&&this.hover){let{p:e}=this.hover,t=this.brushActive?this.pick(e):void 0;this.setHint(e,!!t&&t.cloth.canHold(t.point),!1);let r=performance.now();if(t&&this.last&&r-this.previous<130){let r=this.studio.camera.quaternion,i=new N(e.x-this.last.x,this.last.y-e.y,0).multiplyScalar(n.framing/n.height).applyQuaternion(r);t.cloth.worldSpace||this.pose.point(i,!0,t.point.y,!0),t.cloth.brush(t.point,i)}this.hover=void 0,this.last=e,this.previous=r}}},dr=[13e3,26e3,42e3],ei=dr[2],ti=class{id;portions=[];positions=new ne(new Float32Array(3*ei),3);colors=new ne(new Float32Array(3*ei),3);constructor(e,t){this.id=t;let n=ot(t*44101+37),r=0,i=[];e.group.updateMatrixWorld(!0);let a=new N,o=new N,s=new N;e.group.traverse(e=>{if(!(e instanceof _))return;let n=e.geometry,c=n.index,l=n.attributes.position;n.setAttribute(`piece`,new se(new Uint8Array(l.count).fill(t),1));let u=new Float64Array(c.count/3);for(let t=0,n=0;t<c.count;t+=3,n++)a.fromBufferAttribute(l,c.getX(t)).applyMatrix4(e.matrixWorld),o.fromBufferAttribute(l,c.getX(t+1)).applyMatrix4(e.matrixWorld).sub(a),s.fromBufferAttribute(l,c.getX(t+2)).applyMatrix4(e.matrixWorld).sub(a),r+=o.cross(s).length()*.5,u[n]=r;i.push({mesh:e,area:u})});let c=0;for(let{mesh:e,area:a}of i){let i=[],o=[],s=[],l=0;for(;c<ei;){let e=(c+.5)/ei*r;if(e>a[a.length-1])break;for(;a[l]<e;)l++;i.push(l*3),s.push((c*15619+t*3919)%ei*3);let u=Math.sqrt(n());o.push(1-u,u*n()),c++}let u=e.material.uniforms.uColor.value.clone();e.name.includes(`button`)&&u.set(`#ac8343`),this.portions.push({mesh:e,triangles:Uint32Array.from(i),indices:Uint32Array.from(s),weights:Float32Array.from(o),tint:u})}this.read()}read(){let e=new N,t=new N,n=new N,r=new N,i=new N;for(let{mesh:a,triangles:o,indices:s,weights:c,tint:l}of this.portions){let u=a.geometry,d=u.index,f=u.attributes.position;for(let u=0;u<o.length;u++){let p=o[u],m=s[u],h=c[2*u],g=c[2*u+1];e.fromBufferAttribute(f,d.getX(p)).applyMatrix4(a.matrixWorld),t.fromBufferAttribute(f,d.getX(p+1)).applyMatrix4(a.matrixWorld),n.fromBufferAttribute(f,d.getX(p+2)).applyMatrix4(a.matrixWorld),r.copy(e).multiplyScalar(h).addScaledVector(t,g).addScaledVector(n,1-h-g),i.copy(t).sub(e).cross(n.sub(e)).normalize(),r.toArray(this.positions.array,m);let _=.32+.84*Math.max(0,i.dot(ue))+.13*i.y;this.colors.array[m]=l.r*_,this.colors.array[m+1]=l.g*_,this.colors.array[m+2]=l.b*_}}this.positions.needsUpdate=!0,this.colors.needsUpdate=!0}},ni=t+e+`
attribute vec3 sourcePoint,targetPoint,sourceRGB,targetRGB;
attribute vec4 seed;
uniform float uSize;
varying vec3 vTint;
varying float vAlpha;
varying vec2 vQuad;
const float tau=6.283185307;
void main(){
  float start=depart(sourcePoint,uTravel.x);
  float end=arrive(targetPoint,uTravel.y);
  float t=uTravel.z;
  float raw=(t-start)/(end-start);
  float life=smoothstep(-.041,.008,t-start)*(1.-smoothstep(-.008,.041,t-end));
  vec3 s=sourcePoint,d=targetPoint,n=vec3(0,1,0);
  pose(s,n);pose(d,n);
  float g=smoothstep(.026,.968,raw);
  float swell=sin(3.14159265*g);
  float phi=atan(s.x,s.z);
  float dest=atan(d.x,d.z);
  float advance=mod(dest-phi+tau,tau);
  float slice=floor(seed.w*3.);
  float bias=(seed.x-.5)*2.;
  float treble=seed.z*tau;
  float orbit=phi+advance*g;
  float twist=(1.65+1.87*s.y+.525*slice)*swell;
  float theta=orbit+twist+sin(g*tau+treble)*.18*swell;
  float path=mix(length(s.xz),length(d.xz),g);
  float scatter=pow(seed.y,4.);
  float radius=path+swell*(.213+.131*slice+.162*scatter+.084*sin(phi+s.y*5.)+.022*bias);
  float h=mix(s.y,d.y,g);
  float rising=.187+.147*sin(theta*1.35+g*tau+.269*slice);
  h+=swell*(rising+.061*sin(orbit*2.+treble+g*tau)+scatter*.154*bias);
  vec3 p=vec3(sin(theta)*radius,h,cos(theta)*radius);
  p.x+=swell*.10*sin(h*5.+g*3.);
  p.y=max(.004,p.y);
  float flicker=.5+.5*sin(seed.x*54.+g*41.+seed.y*22.);
  float flash=pow(flicker,9.)*pow(seed.y,3.);
  float gold=smoothstep(.74,1.,seed.z)*(.2+.72*swell);
  vTint=mix(sourceRGB,targetRGB,smoothstep(.22,.79,g));
  vTint=mix(vTint,vec3(.88,.57,.265),gold);
  vTint=vTint*(.77+seed.y*.39)+vec3(1.,.83,.51)*(.044+flash*.9)*swell;
  vAlpha=life*(.96-.22*swell);
  vQuad=position.xy;
  float size=uSize*(.0012+.00245*seed.x+.001*flash);
  vec2 edge=position.xy*size;
  edge.x*=1.+swell*(.8+3.4*pow(seed.w,5.));
  edge.y*=.84-.37*swell;
  vec3 along=mat3(viewMatrix)*vec3(cos(theta),.19*cos(h*9.),-sin(theta));
  float angle=atan(along.y,along.x)+(1.-swell)*seed.z*tau+.22*sin(seed.w*44.+t*27.);
  vec4 pos=viewMatrix*vec4(p,1.);
  pos.xy+=spin(-angle)*edge;
  gl_Position=projectionMatrix*pos;
  if(life<.001)gl_Position=vec4(2.,2.,2.,1.);
}`,ri=class{geometry=new h;shader=new r({uniforms:{uTravel:O.uTravel,uMove:O.uMove,uBlink:O.uBlink,uTurn:O.uTurn,uSize:{value:1}},vertexShader:ni,fragmentShader:`
varying vec2 vQuad;
varying vec3 vTint;
varying float vAlpha;
void main(){
  float r=dot(vQuad,vQuad);
  float a=(1.-smoothstep(.45,1.,r))*vAlpha;
  if(a<.028) discard;
  gl_FragColor=vec4(vTint,a);
  #include <colorspace_fragment>
}`,transparent:!0,depthWrite:!1});object=new _(this.geometry,this.shader);constructor(){this.geometry.setAttribute(`position`,new m([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3)),this.geometry.setIndex([0,1,2,0,2,3]),this.geometry.setAttribute(`seed`,new ne(Float32Array.from({length:ei*4},ot(914)),4)),this.object.frustumCulled=!1,this.object.visible=!1,this.object.name=`Suspended fibres`,this.object.renderOrder=8,this.quality(1)}begin(e,t){e.read(),e!==t&&t.read(),this.geometry.setAttribute(`sourcePoint`,e.positions),this.geometry.setAttribute(`targetPoint`,t.positions),this.geometry.setAttribute(`sourceRGB`,e.colors),this.geometry.setAttribute(`targetRGB`,t.colors),this.object.visible=!0}quality(e){this.geometry.instanceCount=dr[e],this.shader.uniforms.uSize.value=[1.39,1.12,.955][e]}};function ii(e,t,n){return(Math.imul(e,73856093)^Math.imul(t,19349663)^Math.imul(n,83492791))&4095}var ai=class{cols;gap;head=new Int32Array(4096);next;row;contacts=0;constructor(e,t,n){this.cols=e,this.gap=n,this.next=new Int32Array(t),this.row=Int32Array.from({length:t},(t,n)=>Math.floor(n/e))}solve(e,t,n){let{head:r,next:i,row:a,gap:o,cols:s}=this,c=.5/o,l=o*o;r.fill(-1);let u=0;for(let o=0;o<n.length;o++){let d=3*o,f=e[d]*c,p=e[d+1]*c,m=e[d+2]*c,h=Math.floor(f-.5),g=Math.floor(p-.5),_=Math.floor(m-.5);for(let c=0;c<8;c++){let f=ii(h+(c&1),g+(c>>1&1),_+(c>>2));for(let c=r[f];c>=0;c=i[c]){let r=3*c,i=e[d]-e[r],f=e[d+1]-e[r+1],p=e[d+2]-e[r+2],m=i*i+f*f+p*p;if(m>=l)continue;let h=a[o]-a[c],g=Math.abs(o-c-h*s);if(h<2&&(g<=1||g===s-1))continue;let _=n[o]+n[c];if(!_)continue;let v=t[d]-t[r],y=t[d+1]-t[r+1],b=t[d+2]-t[r+2],x=v*v+y*y+b*b,S=Math.min(l,.68*x);if(m>=S)continue;let C=Math.sqrt(m),w=.84*(Math.sqrt(S)-C)/_,T,E,D;if(C>1e-6)T=i/C,E=f/C,D=p/C;else{let e=Math.sqrt(x);T=v/e,E=y/e,D=b/e}e[d]+=n[o]*w*T,e[d+1]+=n[o]*w*E,e[d+2]+=n[o]*w*D,e[r]-=n[c]*w*T,e[r+1]-=n[c]*w*E,e[r+2]-=n[c]*w*D,u++}}let v=ii(Math.floor(f),Math.floor(p),Math.floor(m));i[o]=r[v],r[v]=o}return this.contacts+=u,u}},oi=class{panel;axis;angles;weight;value;sin;cos;radii;gap;corrections=0;rim;constructor(e,t,n,r){this.panel=e;let{columns:i,rows:a,rest:o}=e;this.axis=new Float32Array(2*(a+1)),this.angles=new Float64Array(i),this.weight=new Uint16Array(3*i),this.value=new Float64Array(3*i),this.sin=new Float64Array(i),this.cos=new Float64Array(i),this.radii=new Float32Array(i),this.rim=new Float32Array(3*(i+1)),this.gap=(r?.72:n===void 0?.48:.43)*M/i;for(let e=0;e<i;e++){let t=(e/i-.5)*M;this.sin[e]=Math.sin(t),this.cos[e]=Math.cos(t)}for(let e=0;e<=a;e++){let a=0,s=0,c=0;for(let t=0;t<i;t++){let n=3*((i+1)*e+t);a+=o[n],s+=o[n+1],c+=o[n+2]}s/=i;let l=r?I(.33,.045,s):0,u=n===void 0?t:t.limbs[n];this.axis[2*e]=P(u.at(s,0),a/i,l),this.axis[2*e+1]=P(u.at(s,1),c/i,l)}}constrain(e,t,n=!1){let{axis:r,angles:i,weight:a,value:o,sin:s,cos:c,gap:l,radii:u,rim:d}=this,{columns:f,rows:p}=this.panel;d.fill(0);let m=M/f;for(let h=n?p:12;h<=p;h++){let n=3*h*(f+1),g=r[h*2],_=r[h*2+1],v=e[n+3*(f-1)]-g,y=e[n+3*(f-1)+2]-_,b=Math.sqrt(v*v+y*y),x=!1;for(let t=0;t<f;t++){let r=n+t*3,i=e[r]-g,a=e[r+2]-_,o=Math.sqrt(i*i+a*a);u[t]=o,(y*i-v*a)/(b*o+1e-8)<l&&(x=!0),v=i,y=a,b=o}if(!x)continue;let S=0;for(let t=0;t<f;t++){let r=t,a=n+3*r,o=e[a]-g,u=e[a+2]-_,d=Math.atan2(o*c[r]-u*s[r],o*s[r]+u*c[r]);i[t]=t*(m-l)+d}let C=(m-l)*f,w=0;for(;;){S=0;for(let e=-w;e<=w;e++)for(let t=0;t<f;t++){for(o[S]=i[t]+e*C,a[S]=1;S>0&&o[S-1]>o[S];){let e=a[S]+a[S-1];o[S-1]+=(o[S]-o[S-1])*a[S]/e,a[S-1]=e,S--}S++}if(w||o[S-1]<=o[0]+C)break;w=1}let T=-f*w;for(let r=0;r<S&&T<f;r++)for(let s=0;s<a[r]&&T<f;s++,T++){if(T<0||Math.abs(o[r]-i[T])<1e-6)continue;let a=T,s=n+3*a,c=(a-f/2)*m+o[r]-T*(m-l),v=e[s],y=e[s+2];e[s]=g+Math.sin(c)*u[a],e[s+2]=_+Math.cos(c)*u[a],t(e,s,g,_),this.corrections++,h===p&&(d[a*3]=e[s]-v,d[a*3+2]=e[s+2]-y)}e[n+3*f]=e[n],e[n+3*f+2]=e[n+2]}d[3*f]=d[0],d[3*f+2]=d[2]}},si={density:82,stretch:27e-6,bias:21e-5,bend:.0019,damping:5.2,memory:92,radius:.137,lift:.041,pull:.255,clearance:.004},K=1/90,ci=K*K,li=5;function ui(e,t){let n=new Float32Array(e.length);for(let r=0;r<e.length;r+=3){let i=e[r+1],a=e[r]-t.at(i,0),o=e[r+2]-t.at(i,1),s=Math.hypot(a,o)||1;n[r]=a/s,n[r+2]=o/s,n[r+1]=.67*Math.min(s,t.radius(i,Math.atan2(a,o)))}return n}var di=class{geo;rest;radii;ids;weights;pos;count;constructor(e,t,n,r,i,a){this.geo=e,this.rest=t,this.pos=e.getAttribute(`position`),this.count=this.pos.count,e.computeBoundingBox(),e.boundingBox.expandByScalar(.55),e.computeBoundingSphere(),e.boundingSphere.radius+=.55,this.ids=new Int32Array(this.count*8),this.weights=new Float32Array(this.count*8);let o=(e,t,i,a)=>{let o=t*i,s=Math.floor(o),c=o-s,l=1-c;for(let t=0;t<4;t++){let o=s+t-1,c=a&&n.closed?(o+i)%i:F(o,0,i);this.ids[e+t]=c*3*(a?1:r+ +!n.closed)}this.weights[e]=l*l*l/6,this.weights[e+1]=(4-6*c*c+3*c*c*c)/6,this.weights[e+2]=(4-6*l*l+3*l*l*l)/6,this.weights[e+3]=c*c*c/6};for(let e=0;e<this.count;e++){let t=a?a[2*e]:e%(n.columns+1)/n.columns,s=a?a[2*e+1]:Math.floor(e/(n.columns+1))/n.rows;o(8*e,t,r,!0),o(8*e+4,s,i,!1)}}normals(){let e=this.pos.array,t=this.geo.getAttribute(`normal`),n=t.array,r=this.geo.index.array;n.fill(0);for(let t=0;t<r.length;t+=3){let i=3*r[t],a=3*r[t+1],o=3*r[t+2],s=e[a]-e[i],c=e[a+1]-e[i+1],l=e[a+2]-e[i+2],u=e[o]-e[i],d=e[o+1]-e[i+1],f=e[o+2]-e[i+2],p=c*f-l*d,m=l*u-s*f,h=s*d-c*u;n[i]+=p,n[i+1]+=m,n[i+2]+=h,n[a]+=p,n[a+1]+=m,n[a+2]+=h,n[o]+=p,n[o+1]+=m,n[o+2]+=h}for(let e=0;e<n.length;e+=3){let t=n[e],r=n[e+1],i=n[e+2],a=1/(Math.sqrt(t*t+r*r+i*i)||1);n[e]=t*a,n[e+1]=r*a,n[e+2]=i*a}t.needsUpdate=!0}update(e,t=0){let{ids:n,weights:r,pos:i,rest:a}=this,o=i.array;for(let i=t,s=t*8,c=t*3;i<this.count;i++,s+=8,c+=3){let t=0,i=0,l=0;for(let a=s+4;a<s+8;a++){let o=n[a],c=r[a];for(let a=s;a<s+4;a++){let s=c*r[a],u=o+n[a];t+=s*e[u],i+=s*e[u+1],l+=s*e[u+2]}}o[c]=a[c]+t,o[c+1]=a[c+1]+i,o[c+2]=a[c+2]+l}i.needsUpdate=!0}},ea=class{panel;body;fabric;options;initial;current;previous;invMass;support;deltas;edges;hinges;followers;grab;carry=0;cols;height;dragScale;active=4;visibleChanges=!0;point=new N;tension;radii;frame;revision=-1;movingRest;movingFit;pressure;separation;gores;constructor(e,t,n,r){this.panel=e,this.body=t,this.fabric=n,this.options=r;let{cols:i,rows:a,pin:o,fitted:s}=r;this.cols=i+ +!e.closed,this.height=a+1;let c=this.cols,l=c*this.height;this.initial=new Float32Array(l*3),this.movingRest=new Float32Array(l*3),this.movingFit=new Float32Array(l*3),this.pressure=new Float32Array(l*3),!s&&e.closed&&(this.separation=new ai(c,l,r.limb===void 0?.021:.015)),!s&&e.closed&&(this.gores=new oi(e,t,r.limb,!!r.train)),this.invMass=new Float32Array(l),this.support=new Float32Array(l),this.deltas=new Float32Array(l*3),this.dragScale=r.travel??(s?.044:n.pull),this.tension=s?3.8:1;for(let t=0;t<=a;t++)for(let r=0;r<c;r++){let s=r/i,l=t/a,u=t*c+r,d=e.cut(s,l);d.toArray(this.initial,u*3);let f=F(o(d.x,d.y,d.z,s,l));this.invMass[u]=f*90/n.density,this.support[u]=n.memory*this.tension+Math.min(1800,(1-f)*760)}let u=this.initial,d=[],f=[],p=(e,t,n)=>{let r=this.invMass[e]+this.invMass[t];if(!r)return;e*=3,t*=3;let i=Math.hypot(u[t]-u[e],u[t+1]-u[e+1],u[t+2]-u[e+2]);if(i<4e-5)return;let a=n/ci;d.push(e,t,i,a,1/(r+a),0)};for(let[t,r,i]of[[1,0,n.stretch],[0,1,n.stretch*.55],[1,1,n.bias],[-1,1,n.bias],[2,0,n.bend],[0,2,n.bend*.75]])for(let n=0;n<=a-r;n++)for(let a=0;a<c;a++){let o=a+t;if(!e.closed&&(o<0||o>=c))continue;let s=n*c+a,l=(n+r)*c+(o+c)%c;if(p(s,l,i),t===2||r===2){let e=t===2?n*c+(a+1)%c:s+c;this.invMass[e]&&f.push(s*3,e*3,l*3)}}this.edges=Float32Array.from(d),this.hinges=Uint16Array.from(f),this.current=this.initial.slice(),this.previous=this.initial.slice(),r.limb===void 0&&(this.radii=ui(this.initial,t)),this.followers=[new di(e.object.geometry,e.rest,e,i,a)];for(let t of e.seams)this.bind(t.object.geometry,t.rest,t.coords);if(this.radii)for(let e of this.followers)e.radii=ui(e.rest,t)}settled;restore(e){if(e&&(this.settled=e),this.settled){if(this.settled.length!==this.current.length)throw Error(`Regenerate cloth rest states with npm run fit`);this.frame=void 0,this.revision=-1,this.previous.set(this.settled),this.current.set(this.settled),this.active=0,this.grab=void 0,this.carry=0,this.visibleChanges=!0,this.project()}}get count(){return this.invMass.length}showFrame(e){this.current.set(e),this.visibleChanges=!0,this.project()}get constraints(){return this.edges.length/6}get holding(){return!!this.grab}get worldSpace(){return!!this.frame}get sleeping(){return!this.grab&&this.active<=0}attach(e){this.frame===e||this.options.fitted||(this.frame&&(this.frame.map(this.current,!0),this.frame.map(this.previous,!0)),this.frame=e,e.map(this.current),e.map(this.previous),this.updateAnchors())}updateAnchors(){let e=this.frame;this.revision=e.revision,e.map(this.initial,!1,this.movingRest),e.map(this.settled??this.initial,!1,this.movingFit)}tick(e){let t=this.frame&&this.frame.revision!==this.revision;t&&this.updateAnchors();let n=e.speed>1e-4;(t||n)&&(this.active=3.2),this.sleeping||(this.step(n?e:void 0),this.grab||(this.active-=K))}bind(e,t,n){this.followers.push(new di(e,t,this.panel,this.options.cols,this.options.rows,n))}around(e,t){let n=[],r=this.current;for(let i=0;i<this.count;i++){if(!this.invMass[i])continue;let a=i*3,o=r[a]-e.x,s=r[a+1]-e.y,c=r[a+2]-e.z,l=(o*o+s*s+c*c)/(t*t);l<1&&n.push({i:a,weight:(1-l)**2,x:r[a],y:r[a+1],z:r[a+2]})}return n}canHold(e){let t=this.options.fitted?.098:this.fabric.radius;for(let n=0;n<this.count;n++){if(!this.invMass[n])continue;let r=3*n,i=this.current[r]-e.x,a=this.current[r+1]-e.y,o=this.current[r+2]-e.z;if(i*i+a*a+o*o<t*t)return!0}return!1}hold(e){let t=this.around(e,this.options.fitted?.098:this.fabric.radius);if(!t.length)return!1;let n=e.clone();this.frame&&this.frame.point(n,!0);let r=this.options.limb,i=r===void 0?this.body:this.body.limbs[r];return n.set(n.x-i.at(e.y,0),0,n.z-i.at(e.y,1)).normalize(),this.frame&&this.frame.point(n,!1,e.y,!0),this.grab={patch:t,goal:new N,offset:new N,normal:n},this.active=4,!0}move(e,t){if(!this.grab)return;let n=e.length();if(this.grab.goal.copy(e).clampLength(0,this.dragScale),this.grab.goal.addScaledVector(t,(this.options.fitted?.012:this.fabric.lift)*I(0,.065,n)),!this.options.fitted){let{goal:e,normal:t}=this.grab,n=-e.dot(t),r=.11*this.dragScale;n>r&&e.addScaledVector(t,n-r);let i=.412*this.dragScale+.012;e.y=F(e.y,-Math.min(.051,i*.82),i)}}release(){this.grab=void 0,this.active=3.2}brush(e,t){if(this.grab)return;let n=this.point.copy(t).clampLength(0,.068),r=82/this.fabric.density*(this.options.fitted?.021:.061),i=this.around(e,this.fabric.radius*.93);if(i.length){for(let{i:e,weight:t}of i){let i=t*r;this.previous[e]-=n.x*i,this.previous[e+1]-=n.y*i,this.previous[e+2]-=n.z*i}this.active=Math.max(this.active,3.1)}}collide(e,t,n,r,i,a){let o=this.body,s=Math.max(.0035,e[t+1]),c=e[t],l=e[t+2];e[t+1]=s;let u=this.options.limb;if(u!==void 0){if(u>=2){if(s>1.3)return;o.limbs[u].project(e,t,n);let r=o.at(s,0)+(u>2?1:-1)*(o.radius(s,u>2?Math.PI*.5:-Math.PI*.5)+n);e[t]=u>2?Math.max(e[t],r):Math.min(e[t],r)}else{let r=u?1:-1,i=o.at(s,0)-(e[t+2]-o.at(s,1))*.27*I(.805,.47,s);s<.75&&(e[t]=i+r*Math.max(.0015,(e[t]-i)*r)),o.limbs[u].project(e,t,n),o.limbs[1-u].project(e,t,n*.85);let a=e[t],c=e[t+2];if(s<.224){let r=u?.074:-.081,i=I(.142,.007,s),o=(u?.072:-.01)+.1*i,l=((a-r)/(.054+n))**2+((c-o)/(.072+.076*i+n))**2;l<1&&l>1e-5&&(e[t]=r+(a-r)/Math.sqrt(l),e[t+2]=o+(c-o)/Math.sqrt(l))}}return}if(s>1.356)return;this.options.fitted||(n+=.008*I(.706,.55,s));let d=o.at(s,0),f=o.at(s,1),p=c-d,m=l-f;if(r){let e=r[t],n=r[t+2],i=e*p+n*m,a=Math.max(r[t+1],.56*Math.abs(n*p-e*m));i<a&&(p+=(a-i)*e,m+=(a-i)*n,c=d+p,l=f+m)}let h=p*p+m*m;if(h<.069){let e=o.radius(s,Math.atan2(p,m))+n;if(h<e*e&&h>1e-12){let t=e/Math.sqrt(h);c=d+p*t,l=f+m*t}}if(s>.695&&s<1.355&&Math.abs(c)>.117){let e=c>0?6:2,t=o.at(s,e),r=o.at(s,e+1),i=o.at(s,e+2),a=o.at(s,e+3);if(s<.925){let n=.017*I(.925,.874,s);t=Math.min(t,o.at(s+n,e),o.at(s-n,e)),r=Math.max(r,o.at(s+n,e+1),o.at(s-n,e+1)),i=Math.min(i,o.at(s+n,e+2),o.at(s-n,e+2))-.018,a=Math.max(a,o.at(s+n,e+3),o.at(s-n,e+3))+.018}if(r-t>5e-4&&Math.abs(t)>.112&&l>i-.085&&l<a+.085){let e=Math.max(0,i-l-n,l-a-n),o=e*e*35;c=c>0?Math.min(c,t-n+o):Math.max(c,r+n-o)}}if(s<.23&&Math.abs(c)<.163){let e=c>0?.075:-.081,t=I(.142,.014,s),r=(c>0?.072:-.01)+.101*t,o=.056+n,u=.073+.076*t+n,d=((c-e)/o)**2+((l-r)/u)**2;if(d<1&&i!==void 0&&a!==void 0){let t=(c-i)/o,n=(l-a)/u,s=t*t+n*n,f=t*(c-e)/o+n*(l-r)/u,p=(Math.sqrt(f*f+s*(1-d))-f)/Math.max(s,1e-9);c+=t*o*p,l+=n*u*p}else d<1&&d>1e-5&&(c=e+(c-e)/Math.sqrt(d),l=r+(l-r)/Math.sqrt(d))}e[t]=c,e[t+2]=l}creaseMemory(e,t){let n=this.current,r=this.invMass,i=this.hinges,a=this.fabric.bend/ci;for(let o=0;o<i.length;o+=3){let s=i[o],c=i[o+1],l=i[o+2],u=t[s]-n[s]+(t[l]-n[l])-2*(t[c]-n[c]),d=t[s+1]-n[s+1]+(t[l+1]-n[l+1])-2*(t[c+1]-n[c+1]),f=t[s+2]-n[s+2]+(t[l+2]-n[l+2])-2*(t[c+2]-n[c+2]);if(u*u+d*d+f*f<1e-10)continue;let p=r[s/3],m=r[c/3],h=r[l/3],g=e/(p+4*m+h+a),_=p*g,v=-2*m*g,y=h*g;n[s]+=_*u,n[s+1]+=_*d,n[s+2]+=_*f,n[c]+=v*u,n[c+1]+=v*d,n[c+2]+=v*f,n[l]+=y*u,n[l+1]+=y*d,n[l+2]+=y*f}}step(e){let t=this.current,n=this.previous,r=this.invMass,i=this.frame&&!this.frame.neutral?this.frame:void 0,a=i?this.movingRest:this.initial,o=i?this.movingFit:this.settled??a,s=e?this.pressure:void 0;e&&e.load(t,n,this.cols,this.fabric.density,this.pressure);let c=Math.exp(-K*this.fabric.damping*(this.options.fitted?1.55:1)),l=9.81*ci;for(let e=0;e<this.count;e++){let i=e*3,o=this.support[e]*ci;if(r[e]){for(let e=i;e<i+3;e++){let r=t[e],i=F((r-n[e])*c,-.033,.033);n[e]=r,t[e]=r+i+(a[e]-r)*o+(s?F(s[e],-68,68)*ci:0)}t[i+1]-=l}else if(this.frame)for(let e=i;e<i+3;e++)n[e]=t[e],t[e]=a[e]}let u=this.edges,d=this.dragScale*1.13+.013;this.grab&&this.grab.offset.lerp(this.grab.goal,.284);for(let n=0;n<li;n++){if(this.grab){let{patch:e,offset:n}=this.grab;for(let i=0;i<e.length;i++){let{i:a,weight:o,x:s,y:c,z:l}=e[i],u=Math.min(1,r[a/3])*.242*o;t[a]+=(s+n.x-t[a])*u,t[a+1]+=(c+n.y-t[a+1])*u,t[a+2]+=(l+n.z-t[a+2])*u}}for(let e=0;e<u.length;e+=6){let i=u[e]|0,a=u[e+1]|0,o=t[i]-t[a],s=t[i+1]-t[a+1],c=t[i+2]-t[a+2],l=Math.sqrt(o*o+s*s+c*c);if(l<1e-8)continue;let d=n?u[e+5]:0,f=(u[e+2]-l-u[e+3]*d)*u[e+4];u[e+5]=d+f;let p=f/l,m=r[i/3]*p,h=r[a/3]*p;t[i]+=m*o,t[i+1]+=m*s,t[i+2]+=m*c,t[a]-=h*o,t[a+1]-=h*s,t[a+2]-=h*c}if(n===4&&this.settled&&!this.grab&&this.creaseMemory(Math.max(e?.53:0,I(2.62,1.62,this.active)),o),n===4&&this.separation&&this.separation.solve(t,o,r),n===2||n===4)for(let e=0;e<this.count;e++){if(!r[e])continue;let n=3*e,a=t[n]-o[n],s=t[n+1]-o[n+1],c=t[n+2]-o[n+2],l=a*a+s*s+c*c;if(l>d*d){let e=d/Math.sqrt(l);t[n]=o[n]+e*a,t[n+1]=o[n+1]+e*s,t[n+2]=o[n+2]+e*c}i&&i.transform(t,n,!0),this.collide(t,n,this.fabric.clearance+.002,this.radii),i&&i.transform(t,n,!1)}}this.visibleChanges=!0}update(e){if(!this.grab&&this.active<=0)return!1;for(this.carry+=Math.min(e,K*6);this.carry>=K;)this.step(),this.carry-=K,this.grab||(this.active-=K);return this.visibleChanges}project(e=!1){if(!this.visibleChanges)return;this.visibleChanges=!1;let t=this.current,n=this.initial;if(this.frame&&!this.frame.neutral){this.frame.map(t,!0,this.deltas);for(let e=0;e<t.length;e++)this.deltas[e]-=n[e]}else for(let e=0;e<t.length;e++)this.deltas[e]=t[e]-n[e];for(let t of this.followers){let n=e?this.panel.rows*(this.panel.columns+1):0;t.update(this.deltas,n);let r=t.pos.array,i=t===this.followers[0]&&this.gores,a=t!==this.followers[0]&&this.gores?.rim,o=3*(this.panel.columns+1);for(let e=n*3;e<r.length;e+=3)if(!(this.options.fitted&&t.rest[e+1]>1.334)&&!(t.rest[e+1]>.767&&(this.options.limb??2)<2)){if(a){let t=e%o;r[e]+=a[t],r[e+2]+=a[t+2]}if(this.options.train&&i&&r[e+1]<.028){let t=Math.min(9,this.panel.rows-Math.floor(e/o));r[e+1]=Math.max(r[e+1],.0035+.0019*t)}this.collide(r,e,this.fabric.clearance,t.radii)}if(i&&i.constrain(r,(e,t,n,r)=>this.collide(e,t,this.fabric.clearance,void 0,n,r),e),e){this.visibleChanges=!0;break}t.normals(),t===this.followers[0]&&(this.panel.closed&&st(t.geo,this.panel.columns,this.panel.rows),this.panel.join?.())}}},ta=class{body;group=new S;panels=[];cloths=[];constructor(e){this.body=e}panel(e,t,n,r,i,a={}){let o=new B;o.grid(n,r,(e,t)=>{o.add(i(e,t),e,t,a.occlusion?.(e,t)??1)},a.flip??!0);let s=o.geometry(),c=a.closed!==!1;c&&st(s,n,r);let l=z(this.group,s,t,e);l.frustumCulled=!1;let u={object:l,columns:n,rows:r,cut:i,closed:c,seams:[],rest:new Float32Array(s.attributes.position.array)};return this.panels.push(u),u}roll(e,t,n,r,i=0,a){let o=new B,s=e.object.geometry.attributes.normal,c=t===`top`||t===`hem`,l=t===`top`||t===`left`?-1:1,{rows:u,columns:d,rest:f}=e,p=[];o.grid(c?d:u,7,(e,t)=>{let r=c?e:+(l===1),m=c?+(l===1):e,h=Math.round(m*u)*(d+1)+Math.round(r*d),g=new N().fromBufferAttribute(s,h),_=new N().fromArray(f,h*3),v=_.clone().sub(new N().fromArray(f,(h-l*(c?d+1:1))*3)).normalize(),y=c?1:d+1,b=h-(e>0?y:0),x=h+(e<1?y:0),S=new N().fromArray(f,x*3).sub(new N().fromArray(f,b*3)).normalize();v.addScaledVector(S,-v.dot(S)).normalize();let C=n*(a?.(e)??1),w=t*3.65-.35;_.addScaledVector(g,C*(Math.cos(w)-.86)+i),_.addScaledVector(v,C*Math.sin(w)),o.add(_,r,m,.96),p.push(r,m)},l===1?c:!c),this.boundDetail(e,o,p,r,`Rolled `+t)}boundDetail(e,t,n,r,i){let a=t.geometry(),o=z(this.group,a,r,i,!i.startsWith(`Rolled `));o.frustumCulled=!1,e.seams.push({object:o,rest:new Float32Array(a.attributes.position.array),coords:Float32Array.from(n)})}};function na(e,t,n){return(e.radius(t,n)*4+e.radius(t+.009,n)+e.radius(t-.009,n)+e.radius(t,n-.095)+e.radius(t,n+.095))/8}function q(e,t,n,r){let i=Math.max(na(e,t,n),e.radius(t,n)-7e-4)+r;return new N(e.at(t,0)+Math.sin(n)*i,t,e.at(t,1)+Math.cos(n)*i)}var ra=`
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
`;function ia(e,t=`#9f061a`){return j(ra+`
uniform float uPanel;
`+k+`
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
`+A,{color:t,uniforms:{uPanel:{value:e}}})}var aa=[[0,.077,1.54],[.25,.095,1.531],[.5,.111,1.525],[.78,.132,1.521],[1,.148,1.519]];function J(e,t,n,r,i,a,o){let s=new B,c=[],l=(e,n,r)=>{let[i,a,l]=o(e,n),u=t.cut(i,a),d=(i-.5)*M,f=P(24e-5,l,r);u.x+=Math.sin(d)*f,u.z+=Math.cos(d)*f,c.push(i,a),s.add(u,e,n,(.87+.13*Math.sin(Math.PI*e))*(.68+.32*r))};s.grid(i,a,(e,t)=>l(e,t,1),!0);for(let e of[0,1])s.grid(i,1,(t,n)=>l(t,e,n),e===0),s.grid(a,1,(t,n)=>l(e,t,n),e===1);e.boundDetail(t,s,c,r,n)}function oa(e,t,n,r,i,a,o,s){let c=t.cut(n,r),l=t.cut(n+8e-4,r).sub(c).normalize(),u=t.cut(n,r-8e-4).sub(c).normalize(),d=new N().crossVectors(l,u).normalize();u.crossVectors(d,l).normalize();let f=new B,p=[],m=new B,h=[];c.addScaledVector(d,a);let g=(e,t,n,r,i,a)=>{let o=n*M,s=c.clone().addScaledVector(l,Math.cos(o)*i).addScaledVector(u,Math.sin(o)*i).addScaledVector(d,a);e.add(s,n,r),t.push(0,0)};f.grid(24,6,(e,t)=>{let n=t*.5*Math.PI;g(f,p,e,t,Math.cos(n)*i,.0038*Math.sin(n))}),m.grid(24,6,(e,t)=>{let n=M*t;g(m,h,e,t,i*(.94+.09*Math.cos(n)),.21*Math.sin(n)*i)});for(let e of[p,h])for(let t=0;t<e.length;t+=2)e[t]=n,e[t+1]=r;e.boundDetail(t,f,p,o,`Domed button`),e.boundDetail(t,m,h,s,`Rolled button rim`)}var sa={density:409,stretch:8e-6,bias:43e-6,bend:114e-6,damping:8.8,memory:215,radius:.149,lift:.018,pull:.078,clearance:.003},Y=Math.sin,ca=Math.cos,la=e=>(e-.5)*M;function ua(e,t=`#243b5d`){return j(ra+`
  uniform float uPanel;
`+k+`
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
`+A,{color:t,uniforms:{uPanel:{value:e}}})}var X=Math.sin,Z=Math.cos,da=e=>(e-.5)*M,eo=e=>1.141+.019*X(e+.32)-.009*Z(e*2),to=[[0,.125,.089,-.019,.056],[.05,.149,.098,-.025,.049],[.106,.174,.114,-.027,.032],[.175,.187,.128,-.029,.022],[.24,.195,.135,-.026,.025],[.33,.195,.151,-.023,.029],[.47,.211,.166,-.022,.035],[.61,.244,.192,-.019,.029],[.78,.309,.255,-.029,-.001],[.91,.401,.36,-.071,-.058],[1,.526,.515,-.118,-.129]];function no(e,t){let n=e+.04*X(e*4+t*2.1)+.062*X(3*e-.4-2*t)+.113*t+.068*X(1.7*t+.2),r=12*n+.49*X(5*n+t*2.7)+.67*X(3*n-1.3),i=X(r)*.63+.18*X(2*r-.93)+.23*X(8*n+.8)+.24*X(16*n+2.6*t),a=X(24*n+2*X(e*4+t)+2.2*t)+.58*Z(31*n-1.9*t+.44*X(12*n)),o=.006*I(.015,.25,t)+.058*I(.11,1.1,t)+.029*t**5;return(1+.22*X(3*e+1.4)+.14*Z(5*e+t)+.23*Math.max(0,-Z(e)))*(o*i+a*(.0018+.009*t**2)*I(.075,.46,t))}function ro(e,t){let n=t-1.13-.089*X(e+.3);return(.0035*X(n*117+2*e)+.0017*X(n*151+6*e+.7)+.0032*X(n*78-.6))*L(t,1.12,.088)}function io(e,t,n,r,i){let a=t>0,o=e.panels[1],s=[],c=[];for(let e=0;e<=18;e++)s.push(o.cut(.5+t*(.16+.005*e),0)),c.push(o.cut(.5+t*(.34-.005*e),0));let l=a?[[0,1.3,.212,-.008,.054,.065],[.19,1.241,.214,-.019,.055,.066],[.38,1.172,.22,-.03,.058,.061],[.56,1.112,.224,-.015,.055,.059],[.79,1.035,.231,.009,.049,.052],[1,.955,.239,.033,.048,.048]]:[[0,1.3,.216,.002,.053,.062],[.19,1.241,.228,-.004,.056,.061],[.38,1.172,.247,-.016,.055,.061],[.56,1.112,.261,-.011,.054,.059],[.79,1.035,.274,.009,.049,.053],[1,.937,.283,.033,.046,.051]],u=e.panel(`Curved wool sleeve`,n,72,70,function(e,n){let r=(e-.5)*M,i=Math.sin(r),a=Math.cos(r),o=e=>R(l,(n-.329)/.671,e),u=i*t,d=L(n,.59,.115)*(.00185*Math.sin(145*n+2*i)+.0025*Math.cos(88*n+3.5*i)),f=.0018*Math.cos(6*r+4*n)*I(.33,.71,n),p=t*o(2)+i*(o(4)+d+f),m=o(1)+.012*u*I(.79,1,n),h=o(3)+a*(o(5)+d+f);if(n<.329){let e=1-n/.329,t=Math.sin(Math.PI*e*.5),r=Math.acos(Math.max(-1,Math.min(1,u)))*36/Math.PI,i=r<5?r/5:r<10?1+(r-5)/5:r<17?2+(r-10)/7:r<20?3+(r-17)/3:r<24?4+(r-20)*.5:r-18,o=a>0?s:c,l=Math.min(17,Math.floor(i)),d=o[l].clone().lerp(o[l+1],i-l),f=I(-.25,1,u);p=P(p,d.x,e**(1.35+f*3.4)),m=P(1.3,d.y,t),h=P(h,d.z,e)+a*.019*Math.sin(Math.PI*e)}return new N(p,m,h)});e.roll(u,`hem`,.0027,n);for(let t=0;t<3;t++)oa(e,u,a?.833:.167,.954-t*.046,.0053,.0017,r,i);return u}var ao={density:268,stretch:12e-6,bias:72e-6,bend:27e-5,damping:7.8,memory:154,radius:.126,lift:.028,pull:.121,clearance:.005};function oo(e,t=`#d6bb97`){return j(ra+`
  uniform float uPanel;
`+k+`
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
`+A,{color:t,uniforms:{uPanel:{value:e}}})}var Q=Math.sin,so=Math.cos;function co(e,t){let n=e*17+.16*Q(e*4)+.31*t,r=Math.tanh(2.3*Q(n));return I(.06,.8,t)*(.0128*r+.0055*Q(n-.74)+.0048*Q(e*9-t*.5))}var lo=[function(e){let t=new ta(e),n=ia(0),r=ia(1),i=ia(2),a=t.panel(`Bias skirt · eight gores`,n,208,108,function(t,n){let r=da(t),i=X(r),a=Z(r),o=.009+.037*I(.56,.99,a)+.006*(1+X(3*r+1.2))+.004*Z(9*r)+.002*X(15*r),s=P(eo(r)+.004,o,n)+.016*X(r*2+.7)*n*(1-n),c=R(to,n,1),l=R(to,n,2),u=I(.11,.37,n),d=P(e.at(s,0),R(to,n,3),u),f=P(e.at(s,1),R(to,n,4),u),p=1/Math.hypot(i/c,a/l),m=na(e,s,r)+.0086+.009*I(.01,.23,n)+ro(r,s)*I(0,.055,n),h=P(P(m,Math.max(p,m),I(.084,.32,n))+no(r,n),p+no(r,n),I(.28,.44,n))+.006*L(r,.74,.46)*L(n,.347,.133),g=d+i*h,_=f+a*h,v=Math.max(0,.007-e.clearance(g,s,_));return new N(g+i*v,s,_+a*v)},{occlusion:(e,t)=>F(.894+.142*(no(da(e),t)/(.005+.043*t*t+.013*t))-.15*L(t,.015,.031)-.14*L(t,1,.047),.5,1)});t.roll(a,`hem`,.00165,n);let o=[[0,1.344],[.09,1.349],[.15,1.38],[.21,1.394],[.31,1.397],[.47,1.41],[.56,1.436],[.63,1.476],[.68,1.505],[.704,1.521],[.72,1.532],[.78,1.522],[.826,1.518],[.843,1.478],[.86,1.404],[.89,1.358],[.947,1.353],[1,1.351]],s=[[0,.078,1.539],[.23,.094,1.53],[.5,.108,1.526],[.8,.128,1.522],[1,.144,1.519]],c=t.panel(`One-shoulder corsage`,r,200,56,function(t,n){let r=da(t),i=X(r),a=Z(r),c=a>=0,l=Math.asin(i)/Math.PI+.5,u=R(o,l),d=F((l-.72)/.105),f=l>=.71999&&l<=.82501,p=R(s,d,2)-.0022,m=I(.49,.71999,l)*I(.852,.82501,l),h=P(u,p,m)+.0025*m*X(d*13.7)+.002*m,g=n*(1+m*(1-n)*(-.96+.7*n)),_=P(h,eo(r)-.004,g),v=_-eo(r),y=I(.01,.3,v),b=v-(.065+.047*y)*i+.038*a*y,x=b*(104-19*y)+1.14*X(2*r+1.4*y)+.7*Z(v*31+r),S=F((1.45-_)*11),C=.0051*X(x)+.002*Z(x*2-.7)+.002*X(158*b+4*Z(r))+ro(r,_)*.69,w=I(.8,1,Math.abs(i))*I(1.22,1.416,_),T=P(Math.max(.005,P(.012+C*(.71+.23*a)*S+.002*X(3*r+7*_),.01,I(.034,.008,Math.abs(v)))),.0052,w),E=.006*L(g,.027,.031)*(1-m)*(.58+.42*Math.abs(a)),D=q(e,Math.min(_,1.438),r,T+E);if(D.y=_,_>1.387){let e=R(s,d,1),t=P(D.x,e,I(.53,.72,l)*I(.915,.825,l)),r=I(1.39,1.488,_),i=F((p+.002-_)/.124),a=(c?.121:.087)*Math.sqrt(Math.max(0,1-(1-i)**2)),o=m*(.004*X(13.7*d-10*(_-1.5))+.0019*X(28*d+2.3)),u=f?.12*I(1,.85,n)*I(.06,0,n):0,g=Math.sqrt(Math.max(0,((l>.82501?p+.005:h)-_)/.124)),v=P(.014+(c?1:-1)*(a+o+.004),.014+(c?1:-1)*(c?.112:.095)*g*Math.sqrt(Math.max(0,2-g*g)),I(.65,.72,l)*I(.854,.825,l));D.x=P(D.x,t,r),D.z=P(D.z,v,r*I(.432,.64,l)*I(.93,.867,l)),f&&(D.z+=u*(c?1:-1)*n)}return c||(D.z-=.007*I(1.37,1.42,_)*I(1.51,1.455,_)*I(.5,.76,l)),D},{occlusion:(e,t)=>.958-.082*L(t,.973,.046)});t.roll(c,`top`,.0011,r);let l=t.panel(`Waist binding`,i,168,10,(t,n)=>{let r=da(t),i=eo(r)+.018-.035*n;return q(e,i,r,.015+.25*ro(r,i)+.0045*X(Math.PI*n)+.003*L(X(r),-.59,.4)*Math.max(Z(r),0))});t.roll(l,`top`,.0012,i),t.roll(l,`hem`,.0013,i);let u=at(),d=z(t.group,new x(.025,.004,12,60),u,`Cast brass slide`),f=q(e,eo(-.85),-.85,.025);return d.position.copy(f),d.rotation.set(-.07,-.54,-.44),d.scale.x=.72,t.cloths.push(new ea(a,e,si,{cols:44,rows:30,train:!0,pin:(e,t,n,r,i)=>I(0,.132,i)}),new ea(c,e,si,{cols:36,rows:10,fitted:!0,pin:(e,t,n,r,i)=>I(.054,.23,i)*I(1,.83,i)*I(1.351,1.292,t)*I(.165,.127,Math.abs(e))})),t},function(e){let t=new ta(e),n=oo(0,`#ccb18d`),r=oo(1),i=oo(2,`#e5cdac`),a=oo(3,`#bda17d`),o=j(k+`
  float fleck=noise(vUV*vec2(14.,6.));
  color=mix(vec3(.014,.008,.006),vec3(.115,.049,.018),smoothstep(.48,.84,fleck))*studio(n,viewDir,sh,ao,.03)
      +.078*boxes(refl,.08);
`+A),s=at(),c=t.panel(`Sunburst pleats`,n,238,76,(t,n)=>{let r=(t-.5)*M,i=Q(r),a=so(r),o=P(1.063,.598+.009*a+.004*Q(r*5),n),s=I(.076,.63,n),c=P(e.at(o,0),-.024,s),l=P(e.at(o,1),.032,s),u=.179+.078*n**1.45,d=.123+.086*n**1.52,f=P(na(e,o,r)+.009,1/Math.hypot(i/u,a/d),s)+co(r,n),p=Math.max(0,.009-e.clearance(c+f*i,o,l+f*a)),m=new N(c+i*(f+p),o,l+a*(f+p)),h=I(.687,.783,o)*I(.136,.067,Math.abs(m.z-.04)),g=m.x>0?.196:-.228;return m.x=P(m.x,m.x>0?Math.min(m.x,g):Math.max(m.x,g),h),m},{occlusion:(e,t)=>F(.92+.17*co((e-.5)*M,t)/.019-.18*L(t,.24,.116),.48,1)});t.roll(c,`hem`,.00225,n);let l=[[.5,1.209],[.537,1.283],[.569,1.362],[.614,1.429],[.673,1.504],[.72,1.548],[.82,1.53],[.85,1.405],[.89,1.36],[.95,1.348],[1,1.347]],u=function(e,t){function n(e){let n=Math.sin(e),r=Math.cos(e)>0,i=Math.asin(Math.abs(n))/Math.PI+.5,a=F((i-.72)/.1),o=R(aa,a,2)+t.padding,s=i<.719999||i>.820001?R(r?t.front:t.back,i):o,c=I(.56,.72,i)*I(.858,.82,i);return{s:n,front:r,t:i,peakT:a,peak:o,yTop:P(s,o,c),cap:c}}function r(r,i){let{s:a,front:o,t:s,peakT:c,peak:l,yTop:u}=n(r),d=I(.76,1,Math.abs(a))*I(1.17,1.386,i),f=P(t.ease(r,i),.0052,d),p=q(e,Math.min(1.438,i),r,f);if(p.y=i,o&&Math.abs(r)<1.02&&i>1.128){let t=-.014+.017*I(1.178,1.467,i),n=.14+.023*L(i,1.327,.086)-.027*I(1.413,1.513,i),o=I(1.128,1.201,i)*I(1.02,.606,Math.abs(r));if(p.x=P(p.x,t+n*a,o),i<1.44){let t=(q(e,i-.018,r,f).z+q(e,i+.018,r,f).z)*.5+.002;p.z=P(p.z,t,.61*o*I(1.44,1.414,i))}}if(i>1.373){let e=I(1.388,1.496,i),n=Math.sign(a)*(R(aa,c,1)+t.width*c),r=F((l+.005-i)/.13),d=Math.max(0,Math.min(1,((s>.820001?l+.005:u)-i)/.13)),f=.016+(o?.123:-.098)*Math.sqrt(d*(2-d)),m=P(.014+(o?.119:-.097)*Math.sqrt(r*(2-r)),f,I(.64,.72,s)*I(.854,.82,s));p.x=P(p.x,n,e*I(.55,.72,s)*I(.92,.82,s)),p.z=P(p.z,m,e*I(.49,.65,s)*I(.94,.853,s)),o||(p.z-=.008*I(1.373,1.42,i)*I(1.51,1.454,i)*I(.5,.76,s))}return p}function i(e){let{t:r,front:i,cap:a,yTop:o}=n(e),s=t.hem(e),c=.445,l=i?P(1.111,1.265,I(.5,.701,r)):1.265,u=(o-l)/c,d=(l-s)/.5549999999999999,f=Math.min(1.17*u,d);return e=>{let t=e<c,n=t?e/c:(e-c)/.5549999999999999,r=t?u*(1-.974*a):f,i=t?f:d;return P(t?o:l,t?l:s,n*n*(3-2*n))-(t?c:.5549999999999999)*n*(1-n)*(r*(1-n)-i*n)}}return{atUV:function(e,t){let n=(e-.5)*M;return r(n,i(n)(t))},at:r,uv:function(e,t){let n=i(e),r=0,a=1;for(let e=0;e<15;e++){let e=.5*(r+a);n(e)>t?r=e:a=e}return[.5+e/M,(a+r)*.5]},top:e=>n(e).yTop}}(e,{front:l,back:[[.5,1.474],[.59,1.486],[.65,1.503],[.72,1.548],...l.slice(6)],width:.009,padding:.005,hem:e=>.936-.014*so(e)-.014*L(e,-.31,.24)+.006*Q(e),ease:(e,t)=>{let n=.024*I(1.063,.92,t),r=L(t,1.117,.113)*.004*Q(6*e+.48),i=.0026*Q(14*e+13*t)*L(t,1.12,.186)+.0021*Q(72*t+2*e)*L(t,1.209,.165);return .017+n+r+i+.0043*L(t,1.251,.06)}}),d=t.panel(`Double breasted wool`,r,200,74,u.atUV,{occlusion:(e,t)=>{let n=(e-.5)*M;return .982-.12*L(Math.abs(n),.56,.26)*L(t,.29,.18)-.065*L(t,.897,.052)}});t.roll(d,`top`,.0024,r,0,e=>I(.15,.174,Math.abs(Math.abs(e-.5)-.25)+.081)),t.roll(d,`hem`,.0027,r);let f=[];for(let n of[-1,1]){let c=io(t,n,oo(4),o,s);f.push(new ea(c,e,ao,{cols:16,rows:16,limb:n<0?2:3,fitted:!0,travel:.05,pin:(e,t)=>I(1.268,1.165,t)})),J(t,d,`Hip flap`,i,26,8,(e,t)=>{let r=n*(.33+.79*e),i=1.057-.023*e-.041*t+.004*t*(2*e-1)**8;return[...u.uv(r,i),.0016+.002*Math.sin(Math.PI*e)+.002*t]}),J(t,d,`Welt`,a,22,3,(e,t)=>{let r=n*(.322+.799*e);return[...u.uv(r,1.061-.023*e-.007*t),.005]}),J(t,d,`Peak lapel`,i,18,42,(e,t)=>{let r=P(1.44,n>0?1.171:1.174,t)+.027*e*(1-t),i=P(.463,n>0?-.014:.015,t),a=(.437+.135*Q(t*Math.PI))*(1-t**1.6),o=n*(i+e*a);return[...u.uv(o,r),.002+.007*Q(Math.PI*e)*(1-t**4)+.004*e*(1-t)]}),J(t,d,`Collar stand`,i,17,14,(e,t)=>{let r=n*P(.65+.162*e,.456+.29*e,t),i=P(1.533,1.426+.031*e,t);return[...u.uv(r,i),.005+.011*Q(Math.PI*e)+.005*t]});for(let[e,r]of[[1.181,.394],[1.109,.322],[1.038,.248]]){let[i,a]=u.uv(n*r,e);oa(t,d,i,a,.0104,.0016,o,s)}J(t,d,`Martingale`,r,26,6,(e,t)=>{let r=n*(Math.PI-.92*e);return[...u.uv(r,1.142-.033*t+.008*e),.005]}),oa(t,d,...u.uv(n*(Math.PI-.78),1.131),.0073,.0052,o,s)}return J(t,d,`Breast pocket`,i,22,5,(e,t)=>{let n=.494+.478*e;return[...u.uv(n,1.347+.013*e-.014*t),.0024+.002*Q(Math.PI*t)]}),J(t,d,`Overlapping facing`,a,4,48,(e,t)=>{let n=-.127-.08*I(0,1,t)+.026*e;return[...u.uv(n,P(1.195,.932,t)),.0013+.001*Q(e*Math.PI)]}),t.cloths.push(new ea(c,e,ao,{cols:42,rows:17,pin:(e,t,n,r,i)=>I(.21,.434,i)}),new ea(d,e,ao,{cols:36,rows:19,fitted:!0,travel:.077,pin:(e,t)=>I(1.34,1.265,t)*(.03+.97*I(1.114,.977,t))}),...f),t},function(e){let t=new ta(e),n=ua(0),r=ua(1),i=ua(2,`#274367`),a=ua(3,`#172e56`),o=ua(4),s=ua(5,`#1d3254`),c=at(),l=e=>1.13+.01*Y(e);function u(t,n){let r=la(t),i=Y(r),a=ca(r),o=P(l(r),.814,n),s=.003*Y(83*o+7*i)*L(n,.72,.21)*Math.max(0,a),c=-.0017*L(i,0,.037)+.0014*L(Math.abs(i),.065,.024),u=.0022*Y(103*o+8*i)*L(n,.657,.21)*Math.max(0,a),d=q(e,o,r,.011+.005*I(.1,.8,n)+s+.0016*Y(8*r+4*n)+c+u);return d.x=P(d.x,F(d.x,-.224,.185),I(.1,.66,n)),d}let d=t.panel(`High rise · yoke`,r,192,54,u),f=t.panel(`Raised waistband`,a,144,10,(t,n)=>{let r=la(t);return q(e,l(r)+.021-.047*n,r,.0156+.002*Y(n*Math.PI))});t.roll(f,`hem`,.0019,a),t.roll(f,`top`,.0019,a);for(let e of[-1,1]){for(let n of[.085,.218,.367,.475])J(t,f,`Belt carrier`,s,5,12,(t,r)=>[.5+e*n+(t-.5)*.02,r,.0011+.001*Y(r*Math.PI)]);let n=(n,r)=>oa(t,d,.5+e*n,r,.0038,.0011,c,c);J(t,d,`Rivet pocket`,o,26,21,(t,n)=>{let r=.079+.076*I(0,.92,t),i=P(.071+.018*n,.235,t);return[.5+e*i,P(r+.163*Math.sin(.51*Math.PI*t),.494-.023*t,n),.0016+.002*(1-n)*Math.sin(t*Math.PI)]}),n(.084,.106),n(.225,.315),J(t,d,`Back patch pocket`,o,25,22,(t,n)=>{let r=P(.301,.429,t);return[.5+e*r,P(.282+.049*t,.674-.082*Math.abs(t-.5)*2,n),.003+.0018*Y(t*Math.PI)]}),n(.307,.295),n(.423,.329)}oa(t,f,.5,.485,.009,.0011,c,c),J(t,d,`Fly shield`,s,10,19,(e,t)=>[.496+.029*e,.055+(.45-.046*e*e)*t,.002]);let p=t.panel(`Denim bustier`,i,172,64,(t,n)=>{let r=la(t),i=Y(r),a=I(-.24,.48,ca(r)),o=P(P(P(1.385,1.404+.02*L(Math.abs(r),.47,.29),a),1.347,I(.68,.97,Math.abs(i))),l(r)-.002,n),s=.003*L(Math.abs(r),.456-.084*n,.05)+.003*L(Math.abs(r),1.01,.047),c=.0024*Y(o*98-4*r)*L(o,1.2,.067)+.0016*ca(r*18+n*2);return q(e,o,r,P(.012+s+c,.0047,I(.78,1,Math.abs(i))*I(1.22,1.34,o)))});t.roll(p,`top`,.0025,i),J(t,p,`Front placket`,s,14,56,(e,t)=>[.5+.035*(e-.5),t,.0027+.001*Y(e*Math.PI)]);for(let e=0;e<6;e++)oa(t,p,.5,.062+e*.152,.0076,.004,c,c);for(let r of[-1,1]){let i=r<0?0:1,a=e.limbs[i],o=[[0,.094,.111],[.18,.089,.107],[.36,.084,.096],[.49,.086,.093],[.62,.091,.095],[.73,.097,.099],[.89,.105,.116],[1,.113,.134]],s=t.panel(r===1?`Left kick flare`:`Right kick flare`,n,96,92,(t,n)=>{let s=la(t),c=Y(s),l=ca(s),d=c*r,f=.814+.054*Math.min(0,d),p=P(f,.088+.012*l+.006*Y(4*s)+.006*Y(7*s+r),n),m=a.at(p,0),h=a.at(p,1)+.02*I(.704,1,n),g=.0053*ca(6*s+n*1.3)+.004*Y(4*s+n*1.7)+.0055*L(s,.044,.169),_=.006*Y(n*73+3*ca(s+.3))*L(n,.41,.089)+.005*Y(94*n+6*l)*L(n,.88,.103),v=R(o,n,1),y=R(o,n,2),b=1/Math.hypot(c/v,l/y),x=Math.max(a.radius(p,s)+.0065,b+g+_);m+=c*x,h+=l*x;let S=d>=-1e-6?u(t,1):new N(-.025,f,P(u(0,1).z,u(.5,1).z,.5+.5*l)),C=I(0,.186,n),w=new N(P(S.x,m,C),p,P(S.z,h,C));if(n>0){let t=e.at(p,0)-.27*(w.z-e.at(p,1))*I(.805,.47,p);w.x=t+r*Math.max((w.x-t)*r,.0012*C);let n=new Float32Array(w.toArray());a.project(n,0,.0044),e.limbs[1-i].project(n,0,.003),w.fromArray(n)}return w},{occlusion:(e,t)=>1-.025*I(0,.13,t)-.14*L(t,.997,.018)-.15*L(e,.5-.25*r,.082)});s.join=()=>{let e=d.object.geometry.attributes.normal,t=s.object.geometry.attributes.normal,n=new N,i=new N;for(let a=0;a<=s.columns;a++){let o=a/s.columns;if(!(r*Y(la(o))<-1e-5)){i.fromBufferAttribute(e,d.rows*(d.columns+1)+Math.round(o*d.columns));for(let e=0;e<4;e++){let r=e*(s.columns+1)+a;n.fromBufferAttribute(t,r).lerp(i,I(4,0,e)).normalize(),t.setXYZ(r,n.x,n.y,n.z)}}}t.needsUpdate=!0},t.roll(s,`hem`,.0026,n),t.cloths.push(new ea(s,e,sa,{limb:i,cols:22,rows:24,pin:(e,t,n,r,i)=>I(.115,.274,i)}))}return t.cloths.push(new ea(p,e,sa,{fitted:!0,cols:36,rows:11,pin:(e,t,n,r,i)=>I(.056,.25,i)*I(1,.79,i)*I(1.341,1.296,t)})),t}],uo=class{rims;peak=0;shift=0;downwind=0;constructor(e){this.rims=e.cloths.filter(e=>!e.options.fitted).map(({panel:e})=>{let t=e.object.geometry.attributes.position.array;return{panel:e,rest:new Float32Array(t.slice(-3*(e.columns+1)))}})}clear(){this.peak=this.shift=this.downwind=0}read(){let e=0,t=0,n=0;for(let{panel:r,rest:i}of this.rims){let a=r.object.geometry.attributes.position.array,o=a.length-i.length;for(let r=0;r<i.length-3;r+=3){let s=a[o+r]-i[r],c=a[o+r+1]-i[r+1],l=a[o+r+2]-i[r+2];e=Math.max(e,s*s+c*c+l*l),t+=s,n++}}return this.downwind=1e3*t/n,this.shift=1e3*Math.sqrt(e),this.peak=Math.max(this.peak,this.shift),this.shift}},es=class{studio;looks;samples;motes=new ri;controls;runway=new cn;reference;responses;current;next;queued;duration=3.42;reduced=!1;elapsed=0;revealing=!1;onChange=()=>{};onFinish=()=>{};onProgress=()=>{};constructor(e,t,n,r=0){this.studio=e,this.current=this.next=r,this.reference={sections:t.sections,fit:n},this.looks=lo.map(e=>e(t.body)),function(e,t){let n=new Float32Array(t),r=0;for(let t of e)for(let e of t.cloths){let t=e.initial.length;e.restore(n.subarray(r,r+t)),r+=t}if(r!==n.length)throw Error(`Bad fit data`)}(this.looks,n),this.responses=this.looks.map(e=>new uo(e)),this.samples=this.looks.map((t,n)=>(e.actor.add(t.group),t.group.visible=n===r,new ti(t,n+1))),this.controls=new ur(e,this.looks[r].cloths,this.looks[0].cloths[0].panel,this.runway.turn,this.runway.wind),this.runway.update(0,[this.look]),this.controls.garment(r),e.scene.add(this.motes.object),e.cove.uniforms.uTrain.value=+(r===0)}get changing(){return this.current!==this.next||this.revealing}async prepare(){this.motes.begin(this.samples[0],this.samples[1]),this.looks.forEach(e=>e.group.visible=!0),this.studio.place(),await this.studio.renderer.compileAsync(this.studio.scene,this.studio.camera),this.looks.forEach((e,t)=>e.group.visible=t===this.current),this.motes.object.visible=!1}reveal(){if(this.changing||this.reduced)return;this.controls.cancel(),this.controls.brushActive=!1,this.revealing=!0,this.elapsed=this.duration*.39;let e=(this.current+2)%3;this.controls.introduce(),this.motes.begin(this.samples[this.current],this.samples[this.current]),O.uTravel.value.set(e+1,this.current+1,.39),this.studio.cove.uniforms.uTrain.value=0}get selected(){return this.queued??this.next}get look(){return this.looks[this.current]}select(e){e=(e%3+3)%3,this.changing?this.queued=this.next===e?void 0:e:e!==this.current&&(this.next=e,this.elapsed=0,this.controls.cancel(),this.controls.brushActive=!1,this.looks[e].group.visible=!0,this.controls.garment(e),this.onChange(e),this.reduced?this.finish():(this.motes.begin(this.samples[this.current],this.samples[this.next]),O.uTravel.value.set(this.current+1,e+1,0)))}finish(){if(this.revealing||(this.look.group.visible=!1),!this.revealing)for(let e of this.look.cloths)e.restore();this.revealing=!1,this.current=this.next,this.look.group.visible=!0,this.controls.cloths=this.look.cloths,this.runway.update(0,[this.look]),this.controls.brushActive=!0,this.motes.object.visible=!1,O.uTravel.value.set(0,0,0),this.studio.cove.uniforms.uTrain.value=+(this.current===0),this.onProgress(1),this.onFinish(this.current);let e=this.queued;this.queued=void 0,e!==void 0&&this.select(e)}update(e){if(this.controls.update(e),this.changing){this.elapsed+=e;let t=F(this.elapsed/this.duration);O.uTravel.value.z=t,this.revealing||(this.look.group.visible=t<=.402),this.looks[this.next].group.visible=t>=.598,this.studio.cove.uniforms.uTrain.value=this.current===0&&!this.revealing?1-I(.012,.21,t):this.next===0?I(.815,1,t):0,this.onProgress(t),(t===1||this.reduced)&&this.finish()}else this.runway.update(e,[this.look]),O.uTurn.value.copy(this.runway.turn.angles),this.responses[this.current].read()}},ts=[[[0,56,94],[0,94,71],[0,120,23],[0,115,-45],[0,74,-90],[0,28,-106],[0,-18,-106],[0,-43,-92]],[[23,58,89],[31,92,68],[37,111,15],[35,106,-42],[28,69,-87],[18,26,-104],[10,-15,-105],[5,-43,-90]],[[48,48,76],[56,75,56],[61,86,8],[57,83,-39],[48,56,-80],[36,21,-99],[21,-18,-103],[11,-44,-90]],[[62,33,61],[71,52,43],[75,59,8],[74,52,-41],[61,36,-72],[48,11,-92],[31,-19,-99],[17,-45,-88]],[[68,22,47],[75,31,35],[82,36,2],[82,29,-36],[73,19,-64],[59,1,-83],[42,-23,-96],[22,-46,-87]],[[68,-9,31],[78,17,23],[81,19,0],[84,13,-26],[78,4,-53],[67,-9,-73],[50,-25,-88],[24,-50,-86]],[[69,-21,22],[74,-1,8],[79,6,-14],[79,-4,-35],[72,-14,-56],[64,-26,-70],[50,-39,-80],[23,-55,-84]],[[65,-39,-9],[68,-32,-16],[70,-27,-23],[71,-26,-38],[67,-31,-53],[57,-41,-67],[43,-51,-78],[19,-61,-83]],[[48,-70,-28],[51,-65,-31],[55,-59,-40],[55,-54,-49],[51,-54,-57],[45,-58,-66],[33,-66,-75],[12,-65,-80]],[[0,-90,-44],[0,-87,-46],[0,-85,-49],[0,-83,-56],[0,-81,-63],[0,-78,-70],[0,-75,-77],[0,-69,-81]]].map(e=>new f(e.map(e=>new N(...e)))),ns=`varying vec3 vGuide;`+k+`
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
`+A,rs=new N(.0014,1.69,.048);function is(e,t,n,r=0){let i=function(e){let t=F(e)*(ts.length-1),n=Math.min(ts.length-2,t|0),r=t-n;return e=>{let t=ts[Math.max(n-1,0)].getPoint(e),i=ts[n].getPoint(e),a=ts[n+1].getPoint(e),o=ts[Math.min(n+2,ts.length-1)].getPoint(e);return i.clone().lerp(a,r*r*(3-2*r)).addScaledVector(a.clone().sub(t),.5*r*(1-r)**2).addScaledVector(o.sub(i),-.5*r*r*(1-r))}}(e)(t),a=.7*Math.sin(232*e+2*Math.sin(e*24+t*3))+.61*Math.sin(83*e+3.1*t),o=I(0,.061,t)*I(1,.92,t);return i.multiplyScalar(1+(.53*a*o-3.9*(1-o)+r)*.01),i.y+=I(.14,0,t)*(1.45*Math.sin(e*35)+.57*Math.sin(e*92)+.7*n*Math.sin(e*39))*(1-I(.3,.53,e)),i.x*=n,e===0&&(i.x=0),i.x+=Math.sin(Math.PI*t)*2,i.multiplyScalar(.001).add(rs)}var as=()=>j(k+`
  float pebble=noise(vUV*900.);
  color=uColor*(.87+.23*pebble)*studio(n,viewDir,sh,ao,.1);
  color+=ao*(.026+.05*fres)*boxes(refl,.16)+.13*spec(n,viewDir,uKey,75.)*sh;
`+A,{color:`#211b19`}),os=[[0,13,96,37,118,138],[.07,18,96,37.7,118,138],[.19,31,85,38,106,130],[.29,48,64,39,84,111],[.38,66,37,39.5,68,91],[.49,81,17,40,55,70],[.57,100,9,40.7,53,53],[.69,136,3,41,57,57],[.78,177,0,43,58,59],[.83,196,-2,44,58,58],[.86,204,-2,45,59,59],[.89,208,-2,46,60,60],[.92,209,-2,46,60,60],[.94,210,-2,44,58,58],[1,185,-2,44,57,57]],ss=new URL(`motion-DS6aWHvI.html`,import.meta.url).href,cs=[{name:`Sillage`,cut:`Draped silk gown`,cloth:`Silk charmeuse`,colour:`Carmine`,weight:82,story:`A single shoulder carries the drape. A brass slide gathers the waist, where the silk opens into a long, fluted train.`,touch:`Catch the lower edge and sweep it sideways. Watch the wave travel through the folds.`},{name:`Contour`,cut:`Tailored wool suit`,cloth:`Herringbone wool`,colour:`Oat`,weight:268,story:`A close waist sets off the broad shoulder of a double-breasted jacket. Horn buttons follow the curve of the lapels above a skirt of sunburst pleats.`,touch:`Pull a pleat just above the knee. The wool moves in a broad fold and springs back into shape.`},{name:`Rivet`,cut:`Sculpted denim set`,cloth:`Cotton denim`,colour:`Indigo`,weight:409,story:`A boned bustier meets a high waistband. Copper stitching traces the seams down two separate kick flares, each cut to break over the boot.`,touch:`Lift one trouser hem. The dense twill holds a crease while the other leg stays still.`}],$=e=>document.getElementById(e),ls=e=>Array.from(document.querySelectorAll(e)),us=(e,t)=>e.setAttribute(`aria-pressed`,String(t)),ds=document.querySelector(`#loading`),ec=document.querySelector(`main`),tc=document.querySelector(`#studio`),nc=document.querySelector(`#study`);function rc(e){ds.hidden=!1,ec.inert=!0,document.body.classList.remove(`ready`),document.body.classList.add(`failed`),ds.querySelector(`span`).textContent=e,ds.querySelector(`.thread`).hidden=!0;let t=document.querySelector(`#retry`);t.hidden=!1,t.onclick=()=>location.reload()}(async function(){performance.mark(`atelier-start`);let e=document.querySelector(`#cooling`),t=!1,r=!1,i=()=>{},a=async()=>{if(!document.hidden){try{let e=await fetch(`./cooling.json`,{cache:`no-store`,signal:AbortSignal.timeout(6e3)});if(!e.ok)throw Error(`Temperature check failed`);let n=await e.json();r||=!!n.monitored,t=!!n.paused||r&&!n.monitored}catch{r&&(t=!0)}document.body.dataset.thermal=t?`cooling`:r?`monitored`:`unavailable`,e.hidden=!t,t&&i()}};if(await a(),r||t){let e=async()=>{await a(),setTimeout(e,2e3)};setTimeout(e,2e3)}let o=async()=>{for(;t;)await new Promise(e=>setTimeout(e,500))};if(await o(),!tc.getContext(`webgl2`,{alpha:!1,antialias:!0,powerPreference:`high-performance`})){rc(`The studio needs WebGL 2. Enable hardware acceleration or open in a recent browser.`);return}let s=new ct(tc),c=function(){let e={quality:1,limit:30,reduced:matchMedia(`(prefers-reduced-motion: reduce)`).matches};try{let e=JSON.parse(localStorage.getItem(`atelier-v2`)??`null`);if([0,1,2].includes(e?.quality)&&[30,60].includes(e?.limit)&&typeof e?.reduced==`boolean`)return e}catch{}return e}(),u=Promise.all([lt(),fetch(`./fit.bin`).then(e=>{if(!e.ok)throw Error(`Unable to load resting shapes`);return e.arrayBuffer()})]);s.prepareLight();let[d,p]=await u;await o(),performance.mark(`atelier-assets`),function(e,t){let{landmarks:r,geometry:i,map:a}=t,o=z(e,i,function(e){return j(`
uniform sampler2D albedo;
`+k+`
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
    vec3 skinColor=pow(albedoColor,vec3(1.04))*vec3(.641,.638,.682);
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
`+A,{human:!0,uniforms:{albedo:{value:e}},oneSide:!0})}(a),`Maëlle · skin & foundation`);o.frustumCulled=!1;let s=j(ar),c=new B,l=ot(177),u=i.getAttribute(`position`),d=i.getIndex(),p=[];for(let e=0;e<d.count;e+=3){let t=new N().fromBufferAttribute(u,d.getX(e));if(t.y<1.68||t.y>1.73||t.z<.09)continue;let n=new N().fromBufferAttribute(u,d.getX(e+1)).sub(t),r=new N().fromBufferAttribute(u,d.getX(e+2)).sub(t),i=n.x*r.y-n.y*r.x;i>0&&p.push({a:t,e:n,f:r,det:i})}let m=new B;for(let e of[-1,1]){let t=e=>.014+.007*Math.sin(e*2.32)-.006*I(.62,1,e);for(let n=0;n<306;n++){let n=l()*.955,r=l()-.5,i=.0024+l()*.0038,a=(.3+l()*.86)*(1-I(.05,.54,n))+.082-r*.34,o=(83e-6+l()*172e-6)*(1-.36*I(.61,1,n)),s=.51+.45*l();m.grid(1,3,(c,l)=>{let u=n+l*Math.cos(a)*i/.044,d=.0016+e*(.013+.044*u),f=1.686+t(u)+.006*(d-.0016)+r*(.0058-.0036*u*u)+i*(l-.48)*Math.sin(a+.28*(.6-l))+(c-.5)*o*(1.19-l),h=.1;for(let e=0;e<p.length;e++){let{a:t,e:n,f:r,det:i}=p[e];if(Math.abs(t.x-d)>.014||Math.abs(t.y-f)>.018)continue;let a=((d-t.x)*r.y-(f-t.y)*r.x)/i,o=((f-t.y)*n.x-(d-t.x)*n.y)/i;a>=0&&o>=0&&a+o<=1&&(h=Math.max(h,t.z+n.z*a+r.z*o))}m.add(new N(d,f,h+27e-5+43e-5*Math.sin(l*Math.PI)),c,l,s)})}}z(e,m.geometry(),j(k+`color=vec3(.069,.03,.017)*ao*(.58+.56*studio(n,viewDir,sh,1.,.24))+.007*fres;`+A),`Feathered brows`,!1);let h=at(),g=j(k+`
  color=uColor*studio(n,viewDir,sh,ao,.14)+.24*boxes(refl,.08)+.11*fres;
`+A,{color:`#ece1cf`});for(let t=0;t<2;t++){let i=t?1:-1,a=new N(...r.eyes[t]),o=z(e,new n(.01624,48,32),s,`Hazel · limbus & cornea`,!1);o.position.copy(a),o.position.z+=19e-5;let u=new B,d=[],p=[];for(let e of[!0,!1]){let t=e?r.upper:r.lower,n=new f(t.map(([e,t,n])=>new N(a.x+i*(e-r.eyes[1][0]),t+a.y-r.eyes[1][1],n+64e-5))),o=new f(t.map(([,,,e,t,n])=>new N(e*i,t,n)));d.push(n),p.push(o),e?u.grid(60,3,(e,t)=>{let r=n.getPoint(e);r.z+=37e-5*Math.sin(t*Math.PI),r.y+=(t-.11)*(18e-5+74e-5*Math.sin(e*Math.PI)+31e-5*e),u.add(r,e,t,.9,0,0,o.getPoint(e))}):u.grid(56,3,(e,t)=>{let r=.071+.76*e,i=n.getPoint(r);i.z+=16e-5*Math.sin(t*Math.PI),i.y+=(t-.29)*(16e-5+28e-5*Math.sin(e*Math.PI)),u.add(i,e,t,.81,1,0,o.getPoint(r))});let s=e?106:41;for(let t=0;t<s;t++){let r=.09+.89*(t+l())/s,a=n.getPoint(r),u=o.getPoint(r),d=(e?.0067:.00268)*(.61+l()*.56)*(.31+.67*Math.sin(Math.PI*r)+.55*r),f=(r-.28)*1.75+.52*(l()-.5),p=(e?174e-6:102e-6)*(.7+l()*.6);c.grid(1,4,(t,n)=>{let r=a.clone().add(new N(i*(d*n*f+(t-.5)*p*(1.17-n)),d*n*(e?.04+.68*n:-.57-.35*n),d*n*(.97-.39*n))),o=u.clone();e&&(o.y-=d*n*.82),c.add(r,t,n,.3+.32*l(),0,0,o)})}}u.grid(12,8,(e,t)=>{let n=Math.sin(t*Math.PI),r=.004+e*(.082+.019*n),i=d[0].getPoint(r).lerp(d[1].getPoint(r),t);i.z+=16e-5*n*Math.sin(e*Math.PI)-.00272*e**2-54e-5;let a=p[0].getPoint(r).lerp(p[1].getPoint(r),t);u.add(i,e,t,.75,2,0,a)});let m=j(k+`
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
    `+A);z(e,u.geometry(),m,`Kohl`,!1);let _=.0015+i*.0789,v=1.637+i*42e-5;z(e,new n(.00425,18,12),h,`Gold button`,!1).position.set(_,v,.058);let y=z(e,new x(.0125,.0014,10,54),h,`Sculpted vermeil`,!1);y.position.set(_+i*.002,v-.016,.057),y.scale.set(.73,1.42,1),y.rotation.y=i*.65;let b=z(e,new n(.0045,20,16),g,`Freshwater drop`,!1);b.position.set(_+i*.002,v-.034,.058),b.scale.set(.98,1.36,1)}z(e,c.geometry(),j(k+`color=vec3(.006,.0028,.0015)*(.56+ao)+.01*spec(n,viewDir,uKey,17.);`+A),`Tapered lashes`,!1)}(s.actor,d),s.renderer.compile(s.actor,s.camera,s.scene),function(e,t){let n=function(e){let t=e.geometry.attributes.position,n=e.geometry.index,r=[],i=new l(rs),a=new N,o;for(let e=0;e<n.count;e+=3){let i=n.getX(e);if(!(t.getY(i)<1.645||t.getZ(i)<.046)){o&&o.triangles.length!==72||(o={bounds:new w,triangles:[]},r.push(o));for(let r=e;r<e+3;r++){let e=new N().fromBufferAttribute(t,n.getX(r));o.triangles.push(e),o.bounds.expandByPoint(e)}}}return e=>{i.direction.copy(e).sub(rs).normalize();let t=1;for(let{bounds:e,triangles:n}of r)if(i.intersectsBox(e))for(let e=0;e<n.length;e+=3)i.intersectTriangle(n[e],n[e+1],n[e+2],!1,a)&&(t=Math.min(t,rs.distanceTo(a)));return t===1?e.clone():rs.clone().addScaledVector(i.direction,t)}}(t),r=ot(250),i=new B,a=new B,o=new B,s=[],c=j(ns);c.vertexShader=`attribute vec3 guide; varying vec3 vGuide;`+c.vertexShader.replace(`pose(p,n);`,`pose(p,n);vec3 q=vRest;vec3 axis=guide;pose(q,axis);vGuide=axis;`),Object.assign(c.defaultAttributeValues,{guide:[0,0,1]});for(let e of[-1,1]){let t=[],o=[],c=[];for(let t=0;t<=176;t++){let r=t/176,i=is(r,0,e),a=is(r,.016,e),s=I(.58,.395,r),l=n(i);o.push(i.clone().lerp(l,s));let u=i.clone().sub(a).normalize();c.push(n(l.clone().addScaledVector(u,.0097)))}let l=(e,t)=>{let n=F(t)*176,r=Math.min(175,Math.floor(n));return e[r].clone().lerp(e[r+1],n-r)},u=(t,n,r=0)=>{let i=is(t,n,e,r);if(n>.081||t>.58)return i;let a=l(o,t),s=a.clone().sub(rs).normalize(),c=a.addScaledVector(s,15e-5).sub(is(t,0,e));return i.addScaledVector(c,I(.081,0,n))};for(let e=0;e<=57;e++)for(let n=0;n<=176;n++)t.push(u(n/176,e/57));i.grid(176,57,(e,n,r,a)=>{let o=t[Math.max(a-1,0)*177+r],c=t[Math.min(a+1,57)*177+r].clone().sub(o).normalize();s.push(c.x,c.y,c.z),i.add(t[a*177+r],e,n,.65+.3*I(0,.14,n)-.2*I(.71,1,n),2)},e<0);for(let e=0;e<556;e++){let t=.003+.487*(e+r())/556,n=r(),i=r()*M,s=84e-6+121e-6*r(),d=.63+.37*r(),f=(.03+.59*n**2.4)*(.75+.25*Math.sin(t*119)),p=.0015+r()*.0017;a.grid(1,6,(e,r)=>{let m=-.032*f*Math.sin(.31+r*1.95)+.0066*n*Math.sin(r*3.1+i),h=t+(e-.5)*s*4.52*(.27+Math.sin(r*3.14))+p*Math.sin(i+r*2.6)+m,g=l(o,h),_=l(c,h),v=g.clone().lerp(_,f*(1-1.64*r)),y=u(h,(.026+.034*n)*I(.09,1,r));v.lerp(y,I(.23,.83,r)),v.addScaledVector(v.clone().sub(rs).normalize(),25e-6+52e-5*Math.sin(r*2.98)),a.add(v,h,r*.051,d,1)})}for(let t=0;t<272;t++){let n=.018+.98*r(),i=r()*M,o=95e-6+15e-5*r(),s=t%9==0,c=.59+.4*r(),l=.49+r()*.51,u=r()*2.7;a.grid(1,19,(t,r)=>{let d=is(n+.007*Math.sin(r*5+i)+(t-.5)*o*2.6,r*c,e,.41+u*Math.sin(r*Math.PI)*(s?1.84:.32));a.add(d,n+(t-.5)*45e-5,r,l)})}for(let t=0;t<25;t++){let t=r(),n=r(),i=new f([[66+t*6,1712,87],[71+t*5,1690,82+n*5],[73.5+t*5,1670-n*6,74+n*6],[72+t*7,1651-n*12,80+n*4],[75+t*7,1642-n*17,96+n*6]].map(([t,n,r])=>new N(.0015+e*t*.001,n*.001,r*.001)));a.grid(1,12,(n,r)=>{let o=i.getPoint(r*(.55+.45*t));o.x+=e*(n-.5)*19e-5*(1.22-r),o.z+=(n-.5)*29e-5*(1.2-r),a.add(o,t+6e-4*n,r,.71)})}}let u=new N(.0035,1.636,-.065),d=(e,t)=>{let n=e*M,r=t*M+2.3*Math.sin(n),i=.0021*Math.sin(7*n+3*r)+7e-4*Math.sin(29*n+8*r),a=.031+.005*Math.sin(3*n),o=.031+i;return new N((a+o*Math.cos(r))*Math.cos(n),(.03+o*Math.cos(r))*Math.sin(n),.034*Math.sin(r)-.005*Math.sin(3*n)).add(u)};o.grid(156,60,(e,t)=>o.add(d(e,t),e,t,.89));for(let e=0;e<56;e++){let e=r();a.grid(1,22,(t,n)=>{let r=e+.083*n+t*43e-5,i=d(r,n);i.sub(u).multiplyScalar(1.03+.02*Math.sin(n*3)).add(u),a.add(i,r,n,.78)})}let p=i.geometry();p.setAttribute(`guide`,new m(s,3)),z(e,p,c,`Centre part · brushed crown`);let h=o.geometry(),g=a.geometry();for(let e of[h,g]){let t=new Uint8Array(3*e.attributes.position.count);for(let e=2;e<t.length;e+=3)t[e]=1;e.setAttribute(`guide`,new se(t,3))}z(e,h,c,`Chignon`),z(e,g,c,`Flyaways`,!1)}(s.actor,d),function(e,t){let n=new B,r=new B,i=new B,a=at();for(let[e,[a,,o]]of t.landmarks.ankles.entries()){let t=e?1:-1,s=(e,n,r)=>new N(e*.001,n*.001,r*.001).applyAxisAngle(new N(0,1,0),t*.105).add(new N(a,0,o)),c=(e,t)=>{let n=e*M,r=Math.cos(n),i=Math.sin(n),a=1-.74*I(.35,1,r)*I(.51,.04,t),o=1+.035*Math.sin(t*78+2*i+5*r)*L(t,.54,.087),c=R(os,t,3)*a*o,l=R(os,t,2)+r*R(os,t,r>0?4:5)*o,u=R(os,t,1)+I(.37,-.69,r)*I(.54,.025,t)*59;return s(c*i,u,l)};n.grid(54,52,(e,t)=>n.add(c(e,t),e,t)),r.grid(54,9,(e,t)=>{let n=c(e,0);n.x=a+(n.x-a)*(1+.038*Math.sin(t*3.14)),n.y-=t*.0095,r.add(n,e,t,.58)},!0),r.grid(54,3,(e,t)=>{let n=c(e,0).lerp(s(0,9,72),t);n.y-=.0095,r.add(n,e,t,.3)},!0);for(let[e,t,n]of[[r,.001,.072],[i,.002,.007]])e.grid(24,11,(r,a)=>{let o=5+(e===i?.6:15*a**6);e.add(s(Math.sin(r*M)*o,1+1e3*(t+a*(n-t)),Math.cos(r*M)*o-17-5*(1-a)),r,a)});i.grid(55,2,(e,t)=>i.add(c(e,.886+t*.009),e,t))}z(e,n.geometry(),as(),`Calfskin · upper`),z(e,r.geometry(),as(),`Set-back heel`),z(e,i.geometry(),a,`Heel cap`,!1)}(s.actor,d),s.resize(innerWidth,innerHeight,c.quality);let h=new URLSearchParams(location.search),g=h.has(`denim`)?2:+!!h.has(`wool`);performance.mark(`atelier-model`);let _=new es(s,d,p,g);_.reduced=c.reduced,performance.mark(`atelier-cuts`);let v=new ir(s,_,h);(function(e,t,n,r){document.querySelectorAll(`[data-glyph]`).forEach(e=>e.innerHTML=U(e.dataset.glyph));let{controls:i}=t,a=ls(`#rail button`),o=ls(`[data-view]`),s=$(`drawer`),c=$(`study`),l=c.querySelector(`iframe`);$(`return-notes`).onclick=()=>c.close(),l.addEventListener(`load`,()=>{l.contentWindow?.addEventListener(`keydown`,e=>{e.key===`Escape`&&(e.preventDefault(),c.close())})});let u=$(`content`),d=document.body,f=e=>a.forEach((n,r)=>{us(n,e===r),n.toggleAttribute(`data-queued`,t.queued===r)});function p(e,t=!0){let r=cs[e];if($(`sequence`).textContent=`0`+(e+1),$(`name`).textContent=r.name,$(`cut`).textContent=r.cut,f(e),t&&!n.reduced)for(let[e,t]of[`name`,`cut`].entries())$(t).animate([{opacity:0,transform:`translateY(10px)`},{opacity:1,transform:`none`}],{duration:700,delay:64*e,fill:`backwards`,easing:`cubic-bezier(.18,.65,.15,1)`})}function m(){t.reduced=n.reduced,i.reduce(t.reduced),r.motion(t.reduced),d.classList.toggle(`reduce`,t.reduced),t.motes.quality(n.quality),e.quality!==n.quality&&e.resize(innerWidth,innerHeight,n.quality)}function h(e){t.select(e),f(t.next)}function g(e,t,n){i.cancel(),$(`category`).textContent=e,$(`subject`).textContent=t,u.innerHTML=n,s.showModal(),s.scrollTop=0}function _(e,t){let n=document.createElement(`button`);n.className=`action`,n.innerHTML=e+U(`arrow`),n.onclick=()=>{s.close(),t()},u.append(n)}function v(e,t=``){return`<dl class="`+t+`">`+e.map(([e,t])=>`<div><dt>`+e+`</dt><dd>`+t+`</dd></div>`).join(``)+`</dl>`}p(t.current,!1),i.onfocus=e=>{o.forEach(t=>us(t,t.dataset.view===e)),d.classList.toggle(`closeup`,e!==`full`),d.classList.toggle(`free`,e===`free`),d.classList.toggle(`drape`,e===`hem`)},m(),t.onChange=e=>{p(e),d.classList.add(`changing`)},t.onFinish=()=>d.classList.remove(`changing`,`assembling`),t.onProgress=e=>$(`rail`).style.setProperty(`--remaining`,String(1-e)),a.forEach((e,t)=>e.onclick=()=>h(t)),o.forEach(e=>e.onclick=()=>i.select(e.dataset.view)),$(`notes`).onclick=()=>{let e=t.next,n=cs[e];g(`Garment notes  /  0`+(e+1),n.name,`<img alt="" class="fabric" src="`+a[e].querySelector(`img`).src+`"><p>`+n.story+`</p>`+v([[`Fabric`,n.cloth],[`Colour`,n.colour],[`Weight`,n.weight+` g/m²`]])+`<p>`+n.touch+`</p>`),_(`Explore the drape`,()=>i.select(`hem`));let r=document.createElement(`button`);r.textContent=`Compare fabrics`,r.className=`compare`,r.setAttribute(`aria-haspopup`,`dialog`),r.onclick=()=>{l.hasAttribute(`src`)||(l.src=ss),c.showModal()},u.append(r)},$(`guide`).onclick=()=>{let e=matchMedia(`(pointer:coarse)`).matches;g(`Atelier`,`Studio guide`,`<p>Choose a fabric swatch to change the look. Each piece assembles around the model, from the neckline to the hem.</p>`+v([[U(`breeze`)+`Runway`,`Set a steady wind or send a 2.4-second gust. Tap the arrow beside Wind to reverse the flow.`],[U(`orbit`)+`Turn`,`Choose Turn or either chevron. Choose Front to face forward again.`],[U(`compare`)+`Compare`,`In Runway, choose Compare fabrics to try the same gust on all three hems. Scrub after the gust to inspect a frame.`],[U(`orbit`)+`Rotate`,`Drag the space around the model.`+(e?``:` Hold Alt to rotate from anywhere.`)],[U(e?`pinch`:`wheel`)+`Zoom`,e?`Pinch with two fingers to move closer.`:`Scroll over a detail to move closer. Shift-drag to reframe.`],[U(`hand`)+`Fabric`,`Choose Drape and pull the hem. The waist and shoulders are anchored.`+(e?``:` Brush across a fold for a lighter touch.`)],[U(`camera`)+`Save`,`Save a still of the current view without the controls.`]],`guide`)+(e?`<small>Tap Full look to return to the collection.</small>`:`<small>Use 1–3 or the arrow keys to switch looks. Shift with ← or → rotates. Press + or − to zoom, R to reset and Esc to close.</small>`)),_(`Return to full look`,()=>i.home())},$(`preferences`).onclick=()=>{g(`Studio`,`Settings`,``);let e=[[`Quality`,`Changes resolution, shadows and particle count.`,[`Light`,`Studio`,`High`],n.quality,e=>n.quality=e],[`Frame limit`,`A lower limit can reduce power use.`,[`30 fps`,`60 fps`],n.limit===30?0:1,e=>n.limit=e?60:30],[`Motion`,`Reduced motion skips assemblies and stops the fan. You can still move fabric and cue a gust or turn.`,[`Full`,`Reduced`],+!!n.reduced,e=>n.reduced=!!e]];for(let[t,r,i,a,o]of e){let e=document.createElement(`fieldset`);e.innerHTML=`<legend>`+t+`</legend><div class="choices"></div><small>`+r+`</small>`;let s=i.map((t,r)=>{let i=document.createElement(`button`);return i.textContent=t,us(i,r===a),i.onclick=()=>{s.forEach((e,t)=>us(e,t===r)),o(r),m();try{localStorage.setItem(`atelier-v2`,JSON.stringify(n))}catch{}},e.querySelector(`div`).append(i),i});u.append(e)}let t=document.createElement(`small`);t.textContent=d.dataset.thermal===`monitored`?`Temperature guard active. Rendering pauses at 75 °C and resumes after three readings at or below 68 °C.`:`Temperature readings are unavailable on this host. The frame limit stays in effect.`,u.append(t)},$(`close`).onclick=()=>s.close(),s.addEventListener(`click`,e=>{e.target===s&&e.clientX<s.getBoundingClientRect().left&&s.close()});let y=$(`expand`);y.hidden=!document.fullscreenEnabled,y.onclick=async()=>{try{document.fullscreenElement?await document.exitFullscreen():await document.documentElement.requestFullscreen()}catch{x(`Fullscreen is unavailable in this window`)}},document.addEventListener(`fullscreenchange`,()=>{let e=!!document.fullscreenElement;y.innerHTML=`<i>`+U(e?`collapse`:`expand`)+`</i>`,y.dataset.tip=e?`Exit fullscreen`:`Fullscreen`,y.setAttribute(`aria-label`,e?`Exit fullscreen`:`Enter fullscreen`)});let b=0;function x(e){clearTimeout(b),$(`arrival`).textContent=e,b=window.setTimeout(()=>$(`arrival`).textContent=``,2100)}$(`photo`).onclick=()=>{e.draw();let n=cs[t.next].name;e.renderer.domElement.toBlob(e=>{if(!e){x(`Could not save image`);return}let t=document.createElement(`a`),r=URL.createObjectURL(e);t.href=r,t.download=`ATELIER — `+n+`.png`,t.click(),window.setTimeout(()=>URL.revokeObjectURL(r),6e4),x(`Studio image saved`)},`image/png`)},window.addEventListener(`keydown`,e=>{if(e.defaultPrevented||e.target instanceof HTMLInputElement||r.study.active||r.film.active||e.altKey||e.ctrlKey||e.metaKey||s.open||d.classList.contains(`failed`))return;let n=e.key.toLowerCase();if(n===`arrowleft`||n===`arrowright`){e.preventDefault();let r=n===`arrowleft`?-1:1;e.shiftKey?i.turn(r*.175):e.repeat||h(t.selected+r)}(n===`+`||n===`=`)&&i.zoomIn(-1),(n===`-`||n===`_`)&&i.zoomIn(1),e.repeat||(/^[1-3]$/.test(n)&&h(n-1),n===`g`&&$(`guide`).click(),n===`d`&&i.select(`hem`),(n===`r`||n===`escape`)&&i.home())}),window.addEventListener(`resize`,()=>{e.resize(innerWidth,innerHeight,r.study.active?0:n.quality),i.resize()})})(s,_,c,v),await Promise.all([_.prepare(),document.fonts.ready]),await o(),performance.mark(`atelier-shaders`),de(0,0),s.draw();let y=!1,b=0,S=0,C=0,T=0;i=()=>{_.controls.cancel(),ec.inert=!0};let E=e=>{if(y||document.hidden)return;if(T=requestAnimationFrame(E),nc.open||t){b=S=0;return}if(ec.inert&&!v.study.active&&!v.film.active&&(ec.inert=!1),e<S-.65)return;let n=1e3/(v.study.active?30:c.limit),r=b?Math.min(1/15,(e-b)*.001):0;S=S>0&&S>e-n?S+n:e+n,b=e,v.study.active?v.study.update(r):v.film.paused||(C+=r,_.update(r),v.update(r),de(C,+!c.reduced),s.draw())};document.addEventListener(`visibilitychange`,()=>{document.hidden?(cancelAnimationFrame(T),_.controls.cancel(),y=!0):y&&(r&&(t=!0),a().finally(()=>{!document.hidden&&y&&(y=!1,b=S=0,T=requestAnimationFrame(E))}))}),tc.addEventListener(`webglcontextlost`,()=>{y=!0,rc(`The graphics connection was interrupted. Reload the studio to continue.`)}),!c.reduced&&function(e){if(e.has(`still`))return!1;let t=!0;try{t=sessionStorage.getItem(`atelier-introduced-ii`)!==`yes`,sessionStorage.setItem(`atelier-introduced-ii`,`yes`)}catch{}return t||e.has(`reveal`)}(h)&&(document.body.classList.add(`assembling`),_.reveal(),_.update(0),s.draw()),ec.inert=!1,performance.mark(`atelier-ready`),document.body.classList.add(`ready`),setTimeout(()=>{document.body.classList.contains(`failed`)||(ds.hidden=!0)},680),T=requestAnimationFrame(E)})().catch(e=>{console.error(e),rc(`The collection could not load. Check that the studio files are available and try again.`)});