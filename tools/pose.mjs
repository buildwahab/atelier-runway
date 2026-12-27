import {Vector3 as V, Quaternion as Q, Matrix4 as M} from 'three'
import {joints as J, weights, vs, bodyCount} from './human.mjs'

const pose = {}, ankles=[], wrists=[]
const normalize = (a,b)=>b.clone().sub(a).normalize()
const turn=(a,b)=>new Q().setFromUnitVectors(a,b)
const offset=(p,q,t)=>new M().makeRotationFromQuaternion(q).setPosition(t.clone().sub(p.clone().applyQuaternion(q)))
function align(d,side) {
  const cross=new V().crossVectors(d,side).normalize()
  return new Q().setFromRotationMatrix(new M().makeBasis(d,new V().crossVectors(cross,d),cross))
}
for (let s of [-1,1]) {
  const key=s===1?'l':'r'
  const j=id=>J[key+'-'+id]
  const [sh,e,h,knee,hip,ankle]=['shoulder','elbow','hand','knee','upper-leg','ankle'].map(j)
  // Bring the elbows back. Leave a narrow channel between the gown and hands.
  const arm=turn(normalize(sh,e),new V(s>0?.272:-.264,-1,s>0?-.23:-.165).normalize())
  const armM=pose['upperarm_'+key]=offset(sh,arm,sh)
  const elbow=e.clone().applyMatrix4(armM)
  const fore=turn(normalize(e,h),new V(s>0?.12:-.075,-1,s>0?.3:.24).normalize())
  const foreM=pose['lowerarm_'+key]=offset(e,fore,elbow)
  const wrist=h.clone().applyMatrix4(foreM)
  const palm=align(normalize(h,j('finger-3-1')),normalize(j('finger-5-1'),j('finger-2-1')))
  const desired=align(new V(s*.042,-1,.065).normalize(),new V(.17*s,0,1).normalize())
  const hand=desired.multiply(palm.invert())
  const palmM=pose['hand_'+key]=offset(h,hand,wrist)
  wrists.push({elbow,wrist})
  let index=0
  for(const finger of ['thumb','index','middle','ring','pinky']){
    let parent=palmM, rot=hand
    index++
    for(let n=1;n<=3;n++){
      const joint=j('finger-'+index+'-'+n)
      const bend=finger==='thumb'?0:([0,.041,.13,.047][n]+(index-3)*.003)
      const curl=finger==='thumb'?[0,.34,.097,.065][n]:n===1?[0,0,.20,.044,-.046,-.155][index]:0
      const q=new Q().setFromAxisAngle(new V(0,0,1),-s*bend).multiply(new Q().setFromAxisAngle(new V(1,0,0),curl)).multiply(rot)
      parent=pose[finger+'_0'+n+'_'+key]=offset(joint,q,joint.clone().applyMatrix4(parent))
      rot=q
    }
  }
  // Weight on the right foot, relaxed left knee a little forward.
  const thighQ=turn(normalize(hip,knee),new V(s>0?-.094:.05,-1,s>0?.228:.025).normalize())
  const thigh=pose['thigh_'+key]=offset(hip,thighQ,hip)
  const k=knee.clone().applyMatrix4(thigh)
  const shinQ=turn(normalize(knee,ankle),new V(s>0?.032:-.006,-1,s>0?-.096:-.085).normalize())
  const shin=pose['calf_'+key]=offset(knee,shinQ,k)
  const a=ankle.clone().applyMatrix4(shin)
  const bootQ=new Q().setFromAxisAngle(new V(0,1,0),s*.12)
  pose['foot_'+key]=pose['ball_'+key]=offset(ankle,bootQ,a)
  ankles.push(a)
}
const p=Array.from({length:bodyCount},()=>new V()), influence = new Float64Array(bodyCount), armWeights=new Float32Array(bodyCount)
for(const [key,entries] of Object.entries(weights)) {
  const matrix=pose[key]||new M()
  for(const [id,w] of entries) {
    if(id>=bodyCount) continue
    p[id].addScaledVector(vs[id].clone().applyMatrix4(matrix),w)
    influence[id]+=w
    if(/arm|hand|pinky|index|middle|thumb|ring/.test(key))armWeights[id]+=w
  }
}
// Smooth weight shift through the pelvis and counterpose the shoulders.
function bell(y,c,w){return Math.exp(-((y-c)**2)/w**2)}
export function shift(v,arm=0) {
  const y=v.y
  // Give the tailoring reserve under each arm without widening the shoulders.
  v.x+=Math.sign(v.x)*.017*bell(y,1.36,.098)*arm
  v.x+= -.028*bell(y,.96,.36)+.01*bell(y,1.4,.22)
  v.y+=(-.046*bell(y,.96,.21)+.046*bell(y,1.42,.18))*v.x*(1-arm)+arm*v.x*.034
  return v
}
for(let i=0;i<bodyCount;i++)shift(p[i].divideScalar(influence[i]),armWeights[i])
for(let ankle of ankles)shift(ankle)
export {p,ankles,wrists,armWeights,pose}
