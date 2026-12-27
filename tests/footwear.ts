import {MeshBVH} from 'three-mesh-bvh'
import {Group,Mesh,Vector3,Box3,Line3} from 'three'
import {createShoes} from '../src/shoes.ts'
import {figure} from './intersections.ts'
import {cuts,applyFit} from '../src/collection.ts'
import {readFileSync} from 'node:fs'

const boots=new Group()
createShoes(boots,figure)
const trees=boots.children.map(b=>new MeshBVH((b as Mesh).geometry,{indirect:true}))
export function checkShoes(obj:Mesh,verbose=false){
  if(obj.geometry.boundingBox&&obj.geometry.boundingBox.min.y>.22)return 0
  const garment=new MeshBVH(obj.geometry,{indirect:true})
  const line=new Line3(),right=new Box3(),left=new Box3()
  let n=0
  for(const tree of trees){
    tree.bvhcast(garment,obj.matrixWorld,{
      intersectsTriangles(a,b){
        if(a.intersectsTriangle(b,line,true)){
          n++
          ;(line.start.x>0?left:right).expandByPoint(line.start)
        }
        return false
      }
    })
  }
  const mm=(v:Vector3)=>v.toArray().map(x=>Math.round(x*1000)).join(' ')
  if(n&&verbose)for(const box of [left,right])if(!box.isEmpty())console.log(obj.name,n,'boot overlaps',mm(box.min),'to',mm(box.max))
  return n
}
if(process.argv[1]?.endsWith('footwear.ts')){
  const looks=cuts.map(cut=>cut(figure.body))
  const bin=readFileSync('public/fit.bin')
  applyFit(looks,bin.buffer.slice(bin.byteOffset,bin.byteOffset+bin.length) as ArrayBuffer)
  let count=0
  for(const look of [looks[0],looks[2]]){
    for(const cloth of look.cloths){
      if(cloth.options.fitted)continue
      const probe=()=>{
        count+=checkShoes(cloth.panel.object,true)
        for(const item of cloth.panel.seams)count+=checkShoes(item.object,true)
      }
      probe()
      for(const [u,v] of [[.51,.81],[.45,.97],[.28,.855],[.82,.88]]){
        const {panel}=cloth
        const index=Math.round(panel.rows*v)*(1+panel.columns)+Math.round(panel.columns*u)
        const at=new Vector3().fromBufferAttribute(panel.object.geometry.attributes.position,index)
        if(!cloth.hold(at))throw Error('Expected free hem')
        cloth.move(new Vector3(-.21,.07,-.236),new Vector3(0,0,1))
        cloth.update(.06);cloth.update(.06);cloth.update(.06);cloth.project()
        probe()
        cloth.release()
        for(let i=0;i<5;i++)cloth.update(1/30)
        cloth.project()
        probe()
        cloth.restore()
      }
    }
  }
  console.log('Garment and boot intersections',count)
  if(count>0)process.exitCode=1
}
