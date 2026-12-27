// Camera rays meet a curved plaster wall, a lower gallery floor and a shallow
// circular dais. The light is fixed in the room as the lens moves. Dimensions
// and the receiving surface for the real shadow maps are in metres.
export const stageGLSL=`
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
`
