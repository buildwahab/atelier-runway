// Same-panel unilateral contacts. A grid cell is two diameters wide, so each
// node needs only the nearest eight cells. Neighbours sharing a triangle and
// the wrapped seam are excluded. This is a discrete proxy constraint, not CCD.
const size=4096
function cell(x:number,y:number,z:number){
  return (Math.imul(x,73856093)^Math.imul(y,19349663)^Math.imul(z,83492791))&(size-1)
}
export class Separation {
  private head=new Int32Array(size)
  private next:Int32Array
  private row:Int32Array
  contacts=0
  constructor(private cols:number,count:number,private gap:number){
    this.next=new Int32Array(count)
    this.row=Int32Array.from({length:count},(_,i)=>Math.floor(i/cols))
  }
  solve(p:Float32Array,rest:Float32Array,w:Float32Array){
    const {head,next,row,gap,cols}=this
    const scale=.5/gap,gap2=gap*gap
    head.fill(-1)
    let count=0
    for(let a=0;a<w.length;a++){
      const i=3*a
      const x=p[i]*scale,y=p[i+1]*scale,z=p[i+2]*scale
      const cx=Math.floor(x-.5),cy=Math.floor(y-.5),cz=Math.floor(z-.5)
      for(let n=0;n<8;n++){
        const h=cell(cx+(n&1),cy+((n>>1)&1),cz+(n>>2))
        for(let b=head[h];b>=0;b=next[b]){
          const j=3*b
          const u=p[i]-p[j],v=p[i+1]-p[j+1],t=p[i+2]-p[j+2]
          const d2=u*u+v*v+t*t
          if(d2>=gap2)continue
          const dy=row[a]-row[b],dx=Math.abs(a-b-dy*cols)
          if(dy<2&&(dx<=1||dx===cols-1))continue
          const sum=w[a]+w[b]
          if(!sum)continue
          const rx=rest[i]-rest[j],ry=rest[i+1]-rest[j+1],rz=rest[i+2]-rest[j+2]
          const rest2=rx*rx+ry*ry+rz*rz
          const limit=Math.min(gap2,.68*rest2)
          if(d2>=limit)continue
          const d=Math.sqrt(d2),q=.84*(Math.sqrt(limit)-d)/sum
          let nx:number,ny:number,nz:number
          if(d>.000001){nx=u/d;ny=v/d;nz=t/d}
          else {const r=Math.sqrt(rest2);nx=rx/r;ny=ry/r;nz=rz/r}
          p[i]+=w[a]*q*nx;p[i+1]+=w[a]*q*ny;p[i+2]+=w[a]*q*nz
          p[j]-=w[b]*q*nx;p[j+1]-=w[b]*q*ny;p[j+2]-=w[b]*q*nz
          count++
        }
      }
      const h=cell(Math.floor(x),Math.floor(y),Math.floor(z))
      next[a]=head[h];head[h]=a
    }
    this.contacts+=count
    return count
  }
}
