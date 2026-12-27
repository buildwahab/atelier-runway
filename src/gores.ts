import type {Body} from './body'
import type {Panel} from './couture'
import {TAU,mix,smooth} from './geometry'

// When a concave pleat is compressed against a knee its fine vertices can
// cross between two well separated proxy nodes. Keep the circular order of
// each course of the gored skirt, pleated wool or an individual trouser leg.
// Only violating arcs are changed, using a
// least-squares isotonic projection, with a small positive angular spacing.
export class Gores {
  private axis:Float32Array
  private angles:Float64Array
  private weight:Uint16Array
  private value:Float64Array
  private sin:Float64Array
  private cos:Float64Array
  private radii:Float32Array
  private gap:number
  corrections=0
  readonly rim:Float32Array
  constructor(private panel:Panel,body:Body,limb:number|undefined,train:boolean){
    const {columns:n,rows,rest}=panel
    this.axis=new Float32Array(2*(rows+1))
    this.angles=new Float64Array(n)
    this.weight=new Uint16Array(3*n)
    this.value=new Float64Array(3*n)
    this.sin=new Float64Array(n)
    this.cos=new Float64Array(n)
    this.radii=new Float32Array(n)
    this.rim=new Float32Array(3*(n+1))
    this.gap=(train?.72:limb===undefined?.48:.43)*TAU/n
    for(let i=0;i<n;i++){
      const a=(i/n-.5)*TAU
      this.sin[i]=Math.sin(a);this.cos[i]=Math.cos(a)
    }
    for(let r=0;r<=rows;r++){
      let x=0,y=0,z=0
      for(let c=0;c<n;c++){
        const i=3*((n+1)*r+c)
        x+=rest[i];y+=rest[i+1];z+=rest[i+2]
      }
      y/=n
      const flare=train?smooth(.33,.045,y):0
      const region=limb===undefined?body:body.limbs[limb]
      this.axis[2*r]=mix(region.at(y,0),x/n,flare)
      this.axis[2*r+1]=mix(region.at(y,1),z/n,flare)
    }
  }
  constrain(p:Float32Array,collide:(p:Float32Array,i:number,x:number,z:number)=>void,rimOnly=false){
    const {axis,angles,weight,value,sin,cos,gap,radii,rim}=this
    const {columns:n,rows}=this.panel
    rim.fill(0)
    const step=TAU/n
    for(let row=rimOnly?rows:12;row<=rows;row++){
      const start=3*row*(n+1),x0=axis[row*2],z0=axis[row*2+1]
      let x=p[start+3*(n-1)]-x0,z=p[start+3*(n-1)+2]-z0
      let r=Math.sqrt(x*x+z*z)
      let folded=false
      for(let j=0;j<n;j++){
        const i=start+j*3
        const u=p[i]-x0,v=p[i+2]-z0
        const d=Math.sqrt(u*u+v*v)
        radii[j]=d
        const sweep=(z*u-x*v)/(r*d+.00000001)
        if(sweep<gap)folded=true
        x=u;z=v;r=d
      }
      if(!folded)continue
      // Extend the ring across both sides of its sewn edge. Subtract the
      // minimum increment, then pool adjacent out-of-order intervals.
      let k=0
      for(let j=0;j<n;j++){
        const h=j,i=start+3*h
        const u=p[i]-x0,v=p[i+2]-z0
        const shift=Math.atan2(u*cos[h]-v*sin[h],u*sin[h]+v*cos[h])
        angles[j]=j*(step-gap)+shift
      }
      const slack=(step-gap)*n
      let overflow=0
      for(;;){
        k=0
        for(let turn=-overflow;turn<=overflow;turn++)for(let j=0;j<n;j++){
          value[k]=angles[j]+turn*slack
          weight[k]=1
          while(k>0&&value[k-1]>value[k]){
            const sum=weight[k]+weight[k-1]
            value[k-1]+=(value[k]-value[k-1])*weight[k]/sum
            weight[k-1]=sum
            k--
          }
          k++
        }
        // Most arcs leave the stitched edge ordered. Only open the two
        // neighbouring periods when a violation crosses that edge.
        if(overflow||value[k-1]<=value[0]+slack)break
        overflow=1
      }
      let j=-n*overflow
      for(let b=0;b<k&&j<n;b++)for(let t=0;t<weight[b]&&j<n;t++,j++){
        if(j<0)continue
        if(Math.abs(value[b]-angles[j])<1e-6)continue
        const h=j,i=start+3*h
        const a=(h-n/2)*step+value[b]-j*(step-gap)
        const x=p[i],z=p[i+2]
        p[i]=x0+Math.sin(a)*radii[h];p[i+2]=z0+Math.cos(a)*radii[h]
        collide(p,i,x0,z0)
        this.corrections++
        if(row===rows){rim[h*3]=p[i]-x;rim[h*3+2]=p[i+2]-z}
      }
      p[start+3*n]=p[start];p[start+3*n+2]=p[start+2]
    }
    rim[3*n]=rim[0];rim[3*n+2]=rim[2]
  }
}
