import {BackSide,Box3,DoubleSide,InterleavedBufferAttribute,Matrix4,Ray,Vector3,type Mesh} from 'three'

// These indexed surfaces have static topology. Consecutive triangles cover
// short strips within a pattern row or a patch of the subdivided body.
// Refit only the changed position buffers on an actual pointer query.
const stride=32*3
class Patches {
  boxes:Box3[]=[]
  version=-1
  private inverse=new Matrix4()
  private local=new Ray()
  private a=new Vector3()
  private b=new Vector3()
  private c=new Vector3()
  private point=new Vector3()
  private best=new Vector3()
  constructor(private mesh:Mesh){}
  hit(ray:Ray){
    const m=this.mesh,geo=m.geometry,index=geo.index!.array
    const attr=geo.attributes.position
    const data=attr.array
    const interleaved=attr instanceof InterleavedBufferAttribute
    const pitch=interleaved?attr.data.stride:attr.itemSize
    const offset=interleaved?attr.offset:0
    const revision=interleaved?attr.data.version:attr.version
    const blocks=this.boxes
    if(revision!==this.version){
      for(let start=0,i=0;start<index.length;start+=stride,i++){
        const end=Math.min(index.length,start+stride)
        const box=blocks[i]??(blocks[i]=new Box3())
        let ax=Infinity,ay=Infinity,az=Infinity,bx=-Infinity,by=-Infinity,bz=-Infinity
        for(let k=start;k<end;k++){
          const j=index[k]*pitch+offset,x=data[j],y=data[j+1],z=data[j+2]
          if(x<ax)ax=x
          if(y<ay)ay=y
          if(z<az)az=z
          if(x>bx)bx=x
          if(y>by)by=y
          if(z>bz)bz=z
        }
        box.min.set(ax,ay,az);box.max.set(bx,by,bz)
      }
      this.version=revision
    }
    const {a,b,c,point,local,best}=this
    local.copy(ray).applyMatrix4(this.inverse.copy(m.matrixWorld).invert())
    const mat=Array.isArray(m.material)?m.material[0]:m.material
    const back=mat.side===BackSide,two=mat.side===DoubleSide
    let min=Infinity
    for(let i=0;i<blocks.length;i++){
      if(!local.intersectsBox(blocks[i]))continue
      const end=Math.min(index.length,(i+1)*stride)
      for(let k=i*stride;k<end;k+=3){
        a.fromArray(data,index[k]*pitch+offset)
        b.fromArray(data,index[k+1]*pitch+offset)
        c.fromArray(data,index[k+2]*pitch+offset)
        if(!local.intersectTriangle(back?c:a,b,back?a:c,!two,point))continue
        const distance=local.origin.distanceToSquared(point)
        if(distance<min){best.copy(point);min=distance}
      }
    }
    if(min===Infinity)return
    const p=best.clone().applyMatrix4(m.matrixWorld)
    return {point:p,distance:ray.origin.distanceTo(p)}
  }
}
const surfaces=new WeakMap<Mesh,Patches>()
export function pickSurface(mesh:Mesh,ray:Ray){
  let target=surfaces.get(mesh)
  if(!target){target=new Patches(mesh);surfaces.set(mesh,target)}
  return target.hit(ray)
}
