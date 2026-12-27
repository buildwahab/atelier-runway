import {clamp,smooth} from './geometry'

export const Hz=90
export const maxFlow=6
export const gustLength=2.4

// Peak free stream at the nozzle. A single cue is exactly 216 solver ticks.
// The reference trace and the interactive fan share the same envelope.
export function envelope(t:number){
  return smooth(0,.51,t)*(1-smooth(1.09,gustLength,t))
}

export class Wind {
  setpoint=0
  elapsed=0
  private base=0
  private pulse=gustLength
  private yaw=0
  private desired=0
  x=1
  z=0
  speed=0
  get gusting(){return this.pulse<gustLength}
  get phase(){return this.pulse/gustLength}
  get heading(){return this.desired}
  set(speed:number){this.setpoint=clamp(speed,0,maxFlow)}
  direct(radians:number){
    const delta=radians-this.yaw
    this.desired=this.yaw+Math.atan2(Math.sin(delta),Math.cos(delta))
  }
  gust(){if(!this.gusting)this.pulse=0}
  stop(){
    this.set(0)
    if(this.gusting){this.base=this.speed;this.pulse=gustLength}
  }
  clear(){
    this.elapsed=this.base=this.setpoint=this.speed=0
    this.yaw=this.desired=0;this.x=1;this.z=0;this.pulse=gustLength
  }
  advance(dt:number){
    this.elapsed+=dt
    this.pulse=Math.min(gustLength,this.pulse+dt)
    this.base+=(this.setpoint-this.base)*(1-Math.exp(-dt*4.15))
    if(Math.abs(this.base-this.setpoint)<.003)this.base=this.setpoint
    this.speed=this.base+(maxFlow-this.base)*envelope(this.pulse)
    const step=clamp(this.desired-this.yaw,-dt*4.9,dt*4.9)
    this.yaw+=step
    this.x=Math.cos(this.yaw);this.z=-Math.sin(this.yaw)
    return this.speed>.0001
  }
  // Double-sided dynamic pressure using the *current*, deformed warp and
  // weft tangents, plus tangential entrainment. 0.5 rho |u.n| (u.n) n is in
  // Pa, division by kg/m² gives m/s². Patch area cancels with patch mass.
  // Effective coefficients include leakage and partial coverage of the jet.
  // Changes in the air field never overwrite a position or a constraint.
  load(p:Float32Array,previous:Float32Array,cols:number,density:number,out:Float32Array){
    const stride=3*cols,last=p.length-stride
    const factor=.5*1.204*1000/density
    const speed=this.speed,ux=this.x,uz=this.z,time=this.elapsed
    for(let i=0;i<p.length;i+=3){
      const col=i%stride
      const l=i+(col===0?stride-3:-3),r=i+(col===stride-3?3-stride:3)
      const a=i<stride?i:i-stride,b=i>=last?i:i+stride
      const dx=p[r]-p[l],dy=p[r+1]-p[l+1],dz=p[r+2]-p[l+2]
      const ex=p[b]-p[a],ey=p[b+1]-p[a+1],ez=p[b+2]-p[a+2]
      let nx=dy*ez-dz*ey,ny=dz*ex-dx*ez,nz=dx*ey-dy*ex
      const inv=1/Math.max(.000001,Math.sqrt(nx*nx+ny*ny+nz*nz))
      nx*=inv;ny*=inv;nz*=inv
      const x=p[i],y=p[i+1],z=p[i+2]
      const down=x*ux+z*uz,across=x*uz-z*ux
      // A slightly rising, spreading jet with advected eddies. Slower in
      // the boundary layer at the floor, shielded on the leeward side.
      const phase=4.1*time-4.4*down
      const turbulence=Math.sin(phase+6.3*y-1.85*across)
      const eddy=Math.sin(1.4*phase-8.4*y+5.3*across)
      const u=speed*clamp(.84+.11*turbulence+.05*eddy,.65,1)*
        (.77+.23*smooth(.003,.085,y))*(1-.21*smooth(-.15,.23,down))*
        (1-.48*smooth(.49,.918,y))
      // The low outlet turns a stream up under the free, downwind edge.
      const curl=smooth(.32,.038,y)*smooth(-.21,.38,down)
      const cross=.105*turbulence+.045*eddy
      const vx=(ux+uz*cross)*u-(x-previous[i])*Hz
      const vy=(.22+.11*eddy+curl*(.246+.10*turbulence))*u-(y-previous[i+1])*Hz
      const vz=(uz-ux*cross)*u-(z-previous[i+2])*Hz
      const vn=vx*nx+vy*ny+vz*nz
      const windward=.171*vn*Math.abs(vn)
      const drag=(.046+curl*.008)*Math.sqrt(vx*vx+vy*vy+vz*vz)
      const coefficient=factor*smooth(0,.4,speed)
      out[i]=(windward*nx+drag*vx)*coefficient
      out[i+1]=(windward*ny+drag*vy)*coefficient
      out[i+2]=(windward*nz+drag*vz)*coefficient
    }
  }
}
