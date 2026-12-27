import {Matrix4,Quaternion,Vector3,Vector4} from 'three'
import {smooth,mix,clamp} from './geometry'
import pivots from './rig-joints.json'
const axisX=new Vector3(1,0,0),axisZ=new Vector3(0,0,1),front=new Vector3(0,0,1)
const V=(p:number[])=>new Vector3(...p)
function bind(q:Quaternion,old:Vector3,target=old){return new Matrix4().makeRotationFromQuaternion(q).setPosition(target.clone().sub(old.clone().applyQuaternion(q)))}
const rot=(x:number,z:number)=>new Quaternion().setFromAxisAngle(axisZ,z).multiply(new Quaternion().setFromAxisAngle(axisX,x))
const dir=(a:Vector3,b:Vector3)=>b.clone().sub(a).normalize()
export const walkLength=7.4, walkPeriod=1.35, walkTravelTime=3.28
export class Gait {
  readonly feet=new Vector4(0,0,0,0)
  readonly body=new Vector4(0,0,0,0)
  readonly bones=Array.from({length:13},()=>new Matrix4())
  age=walkLength
  get active(){return this.age<walkLength}
  start(){this.age=0;this.sample()}
  stop(){this.age=walkLength;this.feet.set(0,0,0,0);this.body.set(0,0,0,0);this.bones.forEach(m=>m.identity())}
  advance(dt:number){if(!this.active)return false;this.age=Math.min(walkLength,this.age+dt);this.sample();return true}
  private sample(){
    const t=this.age,walking=walkTravelTime,period=walkPeriod,phase=t/period
    const amplitude=smooth(0,.35,t)*(1-smooth(2.92,walking,t))
    const root=(time:number)=>-.73*(1-smooth(0,walking,time))
    const step=(offset:number)=>{
      const cycle=Math.floor(phase+offset),p=phase+offset-cycle,start=(cycle-offset)*period
      const anchor=root(start+.30*period),next=root(start+1.30*period)
      const u=clamp((p-.60)/.40),ease=u*u*u*(10-15*u+6*u*u)
      const foot=p<.60?anchor:mix(anchor,next,ease)
      const lift=p<.60?0:.039*Math.sin(Math.PI*u)**2*amplitude
      // World-space stance is anchored during support, not a looping slide.
      return [(foot-root(t))*(1-smooth(3.02,walking,t)),lift]
    }
    const l=step(0),r=step(.5)
    this.feet.set(l[0],r[0],l[1],r[1])
    const pose=smooth(3.24,4.42,t)*(1-smooth(6.25,7.38,t))
    this.body.set(root(t),.155*Math.sin(phase*Math.PI*2)*amplitude,pose,.005*Math.cos(phase*Math.PI*2)*amplitude)
    if(!this.active){this.stop();return}
    this.articulate()
  }
  get neutral(){return !this.active&&this.body.x===0}
  private articulate(){
    for(const [i,key] of (['r','l'] as const).entries()){
      const j=pivots[key],sh=V(j.shoulder),el=V(j.elbow),wr=V(j.wrist),s=i?1:-1,pose=i?this.body.z:0
      // Hierarchical joints, not spatial bulges: shoulder, elbow, wrist.
      const upper=rot(s*this.body.y-.07*pose,s*.23*pose)
      const anew=bind(upper,sh),e=el.clone().applyMatrix4(anew)
      const lower=upper.clone().multiply(rot(-.09*Math.abs(this.body.y)-.28*pose,-s*.51*pose))
      const bnew=bind(lower,el,e),w=wr.clone().applyMatrix4(bnew)
      const palm=lower.clone().multiply(rot(.08*pose,s*.07*pose))
      this.bones[1+3*i].copy(anew);this.bones[2+3*i].copy(bnew);this.bones[3+3*i].copy(bind(palm,wr,w))
      // Two-link ankle IK maintains thigh and shin lengths. A fixed heel/toe
      // orientation in stance and a little ankle tilt in swing avoid skating.
      const hip=V(j.hip),knee=V(j.knee),ank=V(j.ankle),A=hip.distanceTo(knee),B=knee.distanceTo(ank)
      const z=i?this.feet.y:this.feet.x,y=i?this.feet.w:this.feet.z,base=7+3*i
      if(Math.abs(z)+Math.abs(y)<1e-7){this.bones[base].identity();this.bones[base+1].identity();this.bones[base+2].identity();continue}
      const target=ank.clone().add(new Vector3(0,y,z)),v=target.clone().sub(hip)
      const length=clamp(v.length(),Math.abs(A-B)+.001,A+B-.0005);v.normalize();target.copy(hip).addScaledVector(v,length)
      const a=(A*A-B*B+length*length)/(2*length),h=Math.sqrt(Math.max(0,A*A-a*a))
      // Transport the actual bind-pose bend plane to the target direction.
      // At zero displacement the solved knee exactly matches its rest knee;
      // no snap between a static straight limb and a reconstructed IK limb.
      const restD=dir(hip,ank),restBend=knee.clone().sub(hip)
      restBend.addScaledVector(restD,-restBend.dot(restD))
      if(restBend.length()<.00001)restBend.copy(front).addScaledVector(restD,-front.dot(restD))
      const bend=restBend.normalize().applyQuaternion(new Quaternion().setFromUnitVectors(restD,v))
      const kn=hip.clone().addScaledVector(v,a).addScaledVector(bend,h)
      const upperQ=new Quaternion().setFromUnitVectors(dir(hip,knee),dir(hip,kn))
      const lowerQ=new Quaternion().setFromUnitVectors(dir(knee,ank),dir(kn,target))
      this.bones[base].copy(bind(upperQ,hip));this.bones[base+1].copy(bind(lowerQ,knee,kn));this.bones[base+2].copy(bind(rot(-y*.95,0),ank,target))
    }
  }
  // Spatial weights for cloth and accessories; the body itself uses its
  // actual MPFB2 weights. Small-scope arm influence, matched leg joints.
  warp(x:number,y:number,z:number,out:Vector3){
    if(y>=.985)return out.set(x,y,z)
    const left=smooth(-.045,.045,x),leg=1-smooth(.80,.985,y)
    out.set(x*(1-leg),y*(1-leg),z*(1-leg))
    // No temporary vectors or array iteration in the 90 Hz collision loop.
    const r=leg*(1-left),l=leg*left,foot=1-smooth(.13,.21,y)
    if(r>1e-8){const c=1-smooth(.421,.611,y);this.addBone(out,7,r*(1-c),x,y,z);this.addBone(out,8,r*c*(1-foot),x,y,z);this.addBone(out,9,r*c*foot,x,y,z)}
    if(l>1e-8){const c=1-smooth(.420,.610,y);this.addBone(out,10,l*(1-c),x,y,z);this.addBone(out,11,l*c*(1-foot),x,y,z);this.addBone(out,12,l*c*foot,x,y,z)}
    return out
  }
  private addBone(out:Vector3,i:number,w:number,x:number,y:number,z:number){
    if(w<1e-8)return;const a=this.bones[i].elements
    out.x+=(a[0]*x+a[4]*y+a[8]*z+a[12])*w;out.y+=(a[1]*x+a[5]*y+a[9]*z+a[13])*w;out.z+=(a[2]*x+a[6]*y+a[10]*z+a[14])*w
  }
}
