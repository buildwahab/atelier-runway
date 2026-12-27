import {gunzipSync} from 'node:zlib'
import {readFileSync} from 'node:fs'
import {Matrix4,Mesh,Box3,Vector3,Line3} from 'three'
import {MeshBVH} from 'three-mesh-bvh'
import {decodeBody} from '../src/body.ts'
import {createDenim} from '../src/denim.ts'
import {createWool} from '../src/wool.ts'
import {createSilk} from '../src/silk.ts'
const bytes=gunzipSync(readFileSync('public/maelle.bin'))
export const figure=decodeBody(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length) as ArrayBuffer)
const body=new MeshBVH(figure.geometry,{indirect:true})
export function check(obj:Mesh,verbose=false){
  const tree=new MeshBVH(obj.geometry,{indirect:true})
  const boxes:Record<string,Box3>={}
  const line=new Line3()
  let num=0
  obj.updateMatrixWorld()
  body.bvhcast(tree,obj.matrixWorld,{
    intersectsTriangles(a,b,i,j){
      if (a.intersectsTriangle(b,line,true)){
        num++
        if(process.env.CONTACT_DETAIL&&num<=4){
          console.log('cell',j,[b.a,b.b,b.c].map(v=>v.toArray().map(x=>Math.round(1000*x)).join(' ')).join(' | '))
        }
        const p=line.start
        const k=[p.x>0?'L':'R',p.z>.035?'front':'back',Math.floor(p.y*10)].join('-')
        ;(boxes[k]??=new Box3()).expandByPoint(p)
      }
      return false
    }
  })
  if(num&&verbose){
    console.log(obj.name,num,'intersecting pairs')
    const fmt=(v:Vector3)=>v.toArray().map(x=>Math.round(1000*x)).join(' ')
    for(let [k,box] of Object.entries(boxes))console.log(k,fmt(box.min),'to',fmt(box.max))
  }
  return num
}
if(process.argv[1]?.endsWith('intersections.ts')){
  const look=(process.argv.includes('denim')?createDenim:process.argv.includes('wool')?createWool:createSilk)(figure.body)
  let total=0
  look.group.traverse(o=>{if(o instanceof Mesh)total+=check(o,true)})
  console.log('total',total)
  if(total>0)process.exitCode=1
}
