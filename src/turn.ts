import {Vector3,Vector4} from 'three'
import {clamp,mix,smooth} from './geometry'

// A turntable carries both feet. The waist, shoulders and head lead or follow
// the turn at different rates. Using horizontal slices retains the measured
// cross sections of both legs, the shoes, pelvis and each hand independently.
export const turnAngle=40*Math.PI/180
const slices=400
const ease=(t:number)=>t*t*t*(10+t*(-15+t*6))
export class Turn {
  readonly angles=new Vector4(0,0,0,0)
  private start=new Vector4(0,0,0,0)
  private timer=0
  private duration=0
  private table=new Float32Array((slices+1)*4)
  destination=0
  revision=0
  constructor(){this.bake()}
  get moving(){return this.timer<this.duration}
  get neutral(){
    const a=this.angles
    return a.x===0&&a.y===0&&a.z===0&&a.w===0
  }
  to(side:number,instant=false){
    side=clamp(side,-1,1)
    if(side===this.destination&&!instant)return
    this.destination=side
    this.start.copy(this.angles)
    this.duration=instant?0:1.14+Math.abs(side*turnAngle-this.start.x)*1.76
    this.timer=0
    if(instant)this.set(side*turnAngle,side,side,-side)
  }
  advance(dt:number){
    if(!this.moving)return false
    this.timer=Math.min(this.duration,this.timer+dt)
    const t=this.timer/this.duration,a=this.start,b=this.destination
    if(t===1)this.set(b*turnAngle,b,b,-b)
    else {
      const lead=Math.sin(t*Math.PI)**2*(b-a.x/turnAngle)
      this.set(mix(a.x,b*turnAngle,ease(t)),mix(a.y,b,ease(smooth(.08,1,t))),
        mix(a.z,b,ease(t))+.43*lead,mix(a.w,-b,ease(t))+.86*lead)
    }
    return true
  }
  private set(heading:number,hip:number,shoulder:number,gaze:number){
    this.angles.set(heading,hip,shoulder,gaze)
    this.bake()
  }
  // Identical to turnPose in materials.ts. Store the affine inverse implicitly
  // via the transpose, evaluated at the height of each contact, not its rest Y.
  private bake(){
    const a=this.angles,cs=Math.cos(a.x),sn=Math.sin(a.x),T=this.table
    for(let j=0;j<=slices;j++){
      const y=j*.005
      const hips=smooth(.16,.89,y)*(1-smooth(1,1.47,y))
      const shoulder=smooth(.95,1.44,y),head=smooth(1.49,1.61,y)
      const angle=a.x-.034*hips*a.y+.069*shoulder*a.z+.18*head*a.w
      const c=Math.cos(angle),s=Math.sin(angle)
      const side=.019*hips*a.y-.010*shoulder*a.z
      T[j*4]=c;T[j*4+1]=s
      T[j*4+2]=cs*side-.026*s
      T[j*4+3]=.026*(1-c)-sn*side
    }
    this.revision++
  }
  transform(p:Float32Array,i:number,inverse:boolean,out=p){
    const T=this.table,u=clamp(p[i+1]*200,0,slices-.0001),a=u|0,t=u-a,j=a*4
    const c=mix(T[j],T[j+4],t),s=mix(T[j+1],T[j+5],t)
    const dx=mix(T[j+2],T[j+6],t),dz=mix(T[j+3],T[j+7],t)
    const x=p[i],z=p[i+2]
    out[i+1]=p[i+1]
    if(inverse){
      out[i]=c*(x-dx)-s*(z-dz);out[i+2]=s*(x-dx)+c*(z-dz)
    }else{
      out[i]=c*x+s*z+dx;out[i+2]=-s*x+c*z+dz
    }
  }
  map(p:Float32Array,inverse=false,out=p){
    if(this.neutral){if(p!==out)out.set(p);return out}
    for(let i=0;i<p.length;i+=3)this.transform(p,i,inverse,out)
    return out
  }
  point(p:Vector3,inverse=false,y=p.y,direction=false){
    const T=this.table,u=clamp(y*200,0,slices-.0001),a=u|0,t=u-a,j=a*4
    const c=mix(T[j],T[j+4],t),s=mix(T[j+1],T[j+5],t)
    const dx=direction?0:mix(T[j+2],T[j+6],t),dz=direction?0:mix(T[j+3],T[j+7],t)
    const {x,z}=p
    if(inverse)return p.set(c*(x-dx)-s*(z-dz),p.y,s*(x-dx)+c*(z-dz))
    return p.set(c*x+s*z+dx,p.y,-s*x+c*z+dz)
  }
}
