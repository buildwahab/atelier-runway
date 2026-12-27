import {Vector3,Vector4} from 'three'
import {clamp,mix,smooth} from './geometry'
import {Gait} from './gait'

// A turntable carries both feet. The waist, shoulders and head lead or follow
// the turn at different rates. Using horizontal slices retains the measured
// cross sections of both legs, the shoes, pelvis and each hand independently.
export const turnAngle=40*Math.PI/180
const slices=400
const ease=(t:number)=>t*t*t*(10+t*(-15+t*6))
export class Turn {
  readonly angles=new Vector4(0,0,0,0)
  readonly gait=new Gait()
  private temp=new Vector3()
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
    return a.x===0&&a.y===0&&a.z===0&&a.w===0&&this.gait.neutral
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
  startWalk(){this.to(0,true);this.gait.start();this.revision++}
  stopWalk(){this.gait.stop();this.to(0,true);this.revision++}
  advance(dt:number){
    const walked=this.gait.advance(dt)
    if(walked){const pose=this.gait.body.z,arm=this.gait.body.y/.155;this.set(.27*pose,.72*pose+.32*arm,-.58*pose-.32*arm,-.75*pose)}
    if(!this.moving)return walked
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
    const G=this.gait,walk=!G.neutral
    let x=p[i],y=p[i+1],z=p[i+2]
    if(walk&&!inverse){const v=G.warp(x,y,z,this.temp);x=v.x;y=v.y;z=v.z}
    const T=this.table,u=clamp(y*200,0,slices-.0001),a=u|0,t=u-a,j=a*4
    const c=mix(T[j],T[j+4],t),s=mix(T[j+1],T[j+5],t)
    const dx=mix(T[j+2],T[j+6],t),dz=mix(T[j+3],T[j+7],t)
    if(inverse){
      z-=G.body.x
      const tx=c*(x-dx)-s*(z-dz),tz=s*(x-dx)+c*(z-dz)
      x=tx;z=tz
      if(walk){
        const wy=y
        // Bounded fixed-point inverse for nearby, small-angle attachment
        // transforms. The body uses exact bind weights; this is the cage map.
        for(let k=0;k<9;k++){const v=G.warp(x,y,z,this.temp),ex=tx-v.x,ey=wy-v.y,ez=tz-v.z;x+=clamp(ex,-.05,.05);y+=clamp(ey,-.05,.05);z+=clamp(ez,-.05,.05);if(Math.abs(ex)+Math.abs(ey)+Math.abs(ez)<2e-6)break}
      }
    }else {const tx=c*x+s*z+dx,tz=-s*x+c*z+dz+G.body.x;x=tx;z=tz}
    out[i]=x;out[i+1]=y;out[i+2]=z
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
