import {Vector4} from 'three'
import {smooth,mix} from './geometry'

// A small catwalk, not a prerecorded animation. The two feet alternate
// support and swing; arm travel counterbalances the leg motion. Metres.
export const walkLength=7.4
export class Gait {
  readonly feet=new Vector4(0,0,0,0) // left/right fore-aft; left/right pickup
  readonly body=new Vector4(0,0,0,0) // world travel, arm swing, asymmetric pose, sway
  age=walkLength
  get active(){return this.age<walkLength}
  start(){this.age=0;this.sample()}
  stop(){this.age=walkLength;this.feet.set(0,0,0,0);this.body.set(0,0,0,0)}
  advance(dt:number){if(!this.active)return false;this.age=Math.min(walkLength,this.age+dt);this.sample();return true}
  private sample(){
    const t=this.age,walking=3.85,phase=t/1.24
    const amplitude=smooth(0,.52,t)*(1-smooth(3.24,walking,t))
    const step=(offset:number)=>{const p=(phase+offset)%1;return p<.58?[-.104+(.104*2)*(1-p/.58),0]:[mix(-.104,.104,smooth(.58,1,p)),.082*Math.sin(Math.PI*(p-.58)/.42)]}
    const l=step(0),r=step(.5)
    this.feet.set(l[0]*amplitude,r[0]*amplitude,l[1]*amplitude,r[1]*amplitude)
    const pose=smooth(3.6,4.48,t)*(1-smooth(6.20,7.37,t))
    const sway=.008*Math.cos(phase*Math.PI*2)*amplitude
    this.body.set(-.69*(1-smooth(0,walking,t)),.055*Math.sin(phase*Math.PI*2)*amplitude,pose,sway)
    if(!this.active)this.stop()
  }
  get neutral(){return !this.active&&this.body.x===0}
  // Identical to gaitWarp in materials.ts. Triangular transform keeps the
  // moving collision hulls and cloth attachment frame invertible.
  private poseArm(x:number,y:number){if(!this.body.z||x<=.12||y<=.69||y>=1.50)return 0;return smooth(.12,.205,x)*smooth(.69,.78,y)*(1-smooth(1.38,1.50,y))*this.body.z}
  handX(x:number,y:number){const w=this.poseArm(x,y);if(w===0)return 0;return w*(.091*Math.exp(-(((y-1.13)/.143)**2))-.025*Math.exp(-(((y-.83)/.12)**2)))}
  lift(x:number,y:number){const q=smooth(-.042,.042,x);return mix(this.feet.z,this.feet.w,q)*(1-smooth(.15,.83,y))+.112*this.poseArm(x,y)*(1-smooth(.88,1.35,y))}
  shift(x:number,y:number){const q=smooth(-.042,.042,x),a=Math.abs(x),arm=smooth(.128,.238,a)*smooth(.70,.81,y)*(1-smooth(1.19,1.46,y));return mix(this.feet.x,this.feet.y,q)*(1-smooth(.14,.91,y))+arm*((1-2*q)*this.body.y+this.body.z*(.055+.125*q))}
  sway(y:number){return this.body.w*smooth(.24,1.03,y)}
  lateral(x:number,y:number){return this.sway(y)+this.handX(x,y)}
}
