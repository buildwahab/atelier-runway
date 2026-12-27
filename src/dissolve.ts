// The same travelling front is evaluated on the triangles, the shadow
// casters and the instanced silk motes. Coordinates stay in model space.
export const frontGLSL=`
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
`
export const discardGLSL=frontGLSL+`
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
`
export function shadowFragment(contact=false){
  return discardGLSL+`
    varying vec3 vP,vRest;
    void main(){
      unweave(vRest);
      gl_FragColor=`+(contact?'vec4(vec3(exp(-max(0.,vP.y)*12.)),1.);':'vec4(1.);')+'}'
}
