import {DataTexture,RGBAFormat,UnsignedByteType,NearestFilter,RepeatWrapping,ClampToEdgeWrapping} from 'three'
import {clamp} from './geometry'
// Cross-sections of the actual weighted body and boots over the deterministic
// gait. These are collision bounds, not pre-rendered fabric or animation.
export const HULL_W=40,HULL_H=64,HULL_GROUPS=3,HULL_FPS=90,HULL_MIN=.002,HULL_MAX=1.15,HULL_SCALE=.6
export const HULL_FRAME=HULL_W*HULL_H*HULL_GROUPS*4
export class GaitCollisionHull{
  readonly texture:DataTexture
  private readonly pixels=new Uint8Array(HULL_FRAME)
  constructor(private readonly data:Uint8Array){
    if(data.length%HULL_FRAME!==0||data.length/HULL_FRAME<600)throw Error('Invalid gait collision table')
    // Temporal delta decoding retains full 90 Hz bounds with a smaller transfer.
    for(let i=HULL_FRAME;i<data.length;i++)data[i]=(data[i]+data[i-HULL_FRAME])&255
    this.texture=new DataTexture(this.pixels,HULL_W,HULL_H*HULL_GROUPS,RGBAFormat,UnsignedByteType)
    this.texture.magFilter=this.texture.minFilter=NearestFilter;this.texture.wrapS=RepeatWrapping;this.texture.wrapT=ClampToEdgeWrapping;this.texture.needsUpdate=true
  }
  private frame=-1
  frameAt(age:number){return clamp(Math.round(age*HULL_FPS),0,this.data.length/HULL_FRAME-1)}
  set(age:number){const i=this.frameAt(age);if(i===this.frame)return;this.frame=i;this.pixels.set(this.data.subarray(i*HULL_FRAME,(i+1)*HULL_FRAME));this.texture.needsUpdate=true}
}
