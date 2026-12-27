// Independent copy of the position transform for triangle-level probes.
// Use the analytic shader expression, not the solver's 5 mm lookup tables.
import {BufferAttribute,BufferGeometry,Group,Mesh,Matrix4,Vector3,Line3} from 'three'
import {MeshBVH} from 'three-mesh-bvh'
import {figure} from './intersections.ts'
import {smooth} from '../src/geometry.ts'
import {createShoes} from '../src/shoes.ts'
import {type Turn} from '../src/turn.ts'
import {idle,live} from '../src/materials.ts'

const boots=new Group()
createShoes(boots,figure)
const body=new Mesh(figure.geometry)
const identity=new Matrix4()

export function posePoint(v:Vector3,turn:Turn,breath=false){
  const a=turn.angles,m=live.uMove.value
  let {x,y,z}=v
  if(breath){
    const rib=smooth(1.085,1.34,y)*(1-smooth(1.36,1.55,y))
    const neck=smooth(1.499,1.593,y),up=smooth(.86,1.55,y)
    if(neck){
      const yaw=neck*m.z,lean=(-.033+.013*m.y)*neck
      const xx=x-.002,yy=y-1.575,zz=z-.025
      const q=xx*Math.cos(yaw)+zz*Math.sin(yaw)
      z=.025-xx*Math.sin(yaw)+zz*Math.cos(yaw)
      x=.002+q*Math.cos(lean)+yy*Math.sin(lean)
      y=1.575-q*Math.sin(lean)+yy*Math.cos(lean)
    }
    z+=(z-.03)*.016*rib*m.x
    x+=.0045*up*m.y+.0015*m.x*rib*x
    y+=.0029*up*m.x
  }
  const h=smooth(.16,.89,y)*(1-smooth(1,1.47,y))
  const sh=smooth(.95,1.44,y)
  const angle=a.x-.034*h*a.y+.069*sh*a.z+.18*smooth(1.49,1.61,y)*a.w
  const side=.019*h*a.y-.010*sh*a.z
  return v.set(Math.cos(angle)*x+Math.sin(angle)*(z-.026)+Math.cos(a.x)*side,y,
    -Math.sin(angle)*x+Math.cos(angle)*(z-.026)-Math.sin(a.x)*side+.026)
}
function world(source:Mesh,turn:Turn){
  source.updateWorldMatrix(true,false)
  const geo=source.geometry
  const pos=geo.attributes.position
  const out=new Float32Array(pos.count*3)
  const v=new Vector3()
  for(let i=0;i<pos.count;i++){
    v.fromBufferAttribute(pos,i).applyMatrix4(source.matrixWorld)
    posePoint(v,turn,true).toArray(out,3*i)
  }
  const g=new BufferGeometry()
  g.setAttribute('position',new BufferAttribute(out,3))
  g.setIndex(geo.index)
  return new MeshBVH(g,{indirect:true})
}
export function worldCheck(turn:Turn,clock:number){
  idle(clock,1)
  const skin=world(body,turn)
  const shoes=boots.children.map(m=>world(m as Mesh,turn))
  const line=new Line3()
  return (obj:Mesh)=>{
    const garment=world(obj,turn)
    let hits=0
    for(const hull of [skin,...shoes])hull.bvhcast(garment,identity,{
      intersectsTriangles(a,b){
        if(a.intersectsTriangle(b,line,true)){
          if(hits<2)console.log('Contact',obj.name,hull===skin?'body':'shoe',line.start.toArray().map(x=>Math.round(x*1000)))
          hits++
        }
        return false
      }
    })
    return hits
  }
}
