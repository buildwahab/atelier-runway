// Non-adjacent triangle intersections on the displayed shell. Rolled edging
// is sewn to the shell, and sharing a vertex or welded seam is intentional.
import {MeshBVH} from 'three-mesh-bvh'
import {Matrix4,Line3} from 'three'
import type {Panel} from '../src/couture.ts'

export function checkFolds(panel:Panel,limit=0){
  const mesh=panel.object.geometry
  const tree=new MeshBVH(mesh,{indirect:true,maxLeafSize:4})
  const line=new Line3()
  const {columns}=panel
  const idx=mesh.index!.array
  const canonical=(i:number)=>panel.closed&&i%(columns+1)===columns?i-columns:i
  let hits=0,maxSpan=0,minSpan=Infinity,area=0
  const stages=new Map<string,number>()
  tree.bvhcast(tree,new Matrix4(),{
    intersectsTriangles(a,b,ia,ib){
      if(ia>=ib)return false
      const i=ia*3,j=ib*3
      for(let h=0;h<3;h++)for(let k=0;k<3;k++)if(canonical(idx[i+h])===canonical(idx[j+k]))return false
      if(!a.intersectsTriangle(b,line,true)||line.distanceSq()<1e-14)return false
      const col=Math.abs(idx[i]%(columns+1)-idx[j]%(columns+1))
      const row=Math.abs(Math.floor(idx[i]/(columns+1))-Math.floor(idx[j]/(columns+1)))
      const span=Math.max(row,Math.min(col,columns-col))
      minSpan=Math.min(minSpan,span);maxSpan=Math.max(maxSpan,span)
      const key=Math.floor(10*line.start.y)+''
      stages.set(key,(stages.get(key)??0)+1)
      area+=line.distance()
      if(hits++<limit)console.log('Fold',i/3,j/3,'cells',span,line.start.toArray().map(x=>Math.round(1000*x)))
      return false
    }
  })
  return {hits,maxSpan,minSpan,mm:Math.round(area*1000),areas:Object.fromEntries(stages)}
}
