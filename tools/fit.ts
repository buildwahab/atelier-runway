// Save a single physically relaxed starting pose, not a motion sequence.
import {readFileSync,writeFileSync} from 'node:fs'
import {figure,check} from '../tests/intersections.ts'
import {cuts} from '../src/collection.ts'
import {Mesh} from 'three'
const out:Buffer[]=[]
for(const cut of cuts){
  const look=cut(figure.body)
  for(const cloth of look.cloths){
    for(let i=0;i<270;i++)cloth.update(1/60)
    cloth.project()
    out.push(Buffer.from(cloth.current.buffer))
  }
  let intersections=0
  look.group.traverse(obj=>{if(obj instanceof Mesh)intersections+=check(obj,true)})
  if(intersections)throw Error(cut.name+' fails contact check')
  console.log(cut.name,look.cloths.reduce((sum,c)=>sum+c.count,0),'proxy vertices')
}
const fit=Buffer.concat(out)
if(process.argv.includes('--verify')){
  if(!fit.equals(readFileSync('public/fit.bin')))throw Error('The packaged fit differs from the solver output')
  console.log('The nine relaxed cages match fit.bin byte for byte.')
}else writeFileSync('public/fit.bin',fit)
