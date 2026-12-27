import type {Look} from './couture'
import type {Panel} from './couture'

// Track the actual rendered rim, after interpolation and detail collision.
// The reference comes from the fitted garment with no applied wind. Measure
// in the wearer's local coordinates so the turntable never counts as deflection.
export class Response {
  private rims:{panel:Panel,rest:Float32Array}[]
  peak=0
  shift=0
  downwind=0
  constructor(look:Look){
    this.rims=look.cloths.filter(c=>!c.options.fitted).map(({panel})=>{
      const p=panel.object.geometry.attributes.position.array
      return {panel,rest:new Float32Array(p.slice(-3*(panel.columns+1)))}
    })
  }
  clear(){this.peak=this.shift=this.downwind=0}
  read(){
    let max=0,sum=0,n=0
    for(const {panel,rest} of this.rims){
      const p=panel.object.geometry.attributes.position.array
      const offset=p.length-rest.length
      for(let i=0;i<rest.length-3;i+=3){
        const x=p[offset+i]-rest[i],y=p[offset+i+1]-rest[i+1],z=p[offset+i+2]-rest[i+2]
        max=Math.max(max,x*x+y*y+z*z)
        sum+=x;n++
      }
    }
    this.downwind=1000*sum/n
    this.shift=1000*Math.sqrt(max)
    this.peak=Math.max(this.peak,this.shift)
    return this.shift
  }
}
