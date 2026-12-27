import {readFileSync,writeFileSync} from 'node:fs'
import {figure,check} from '../tests/intersections.ts'
import {createNocturne,createOpaline} from '../src/evening.ts'
import {Mesh} from 'three'
const old=readFileSync('public/fit.bin').subarray(0,63744),out:Buffer[]=[old]
for(const cut of [createNocturne,createOpaline]){
  const look=cut(figure.body)
  for(const cloth of look.cloths){for(let i=0;i<270;i++)cloth.update(1/60);cloth.project();out.push(Buffer.from(cloth.current.buffer))}
  let intersections=0;look.group.traverse(obj=>{if(obj instanceof Mesh)intersections+=check(obj,true)})
  console.log(cut.name,'proxy vertices',look.cloths.reduce((sum,c)=>sum+c.count,0),'intersections',intersections)
  if(intersections) throw Error('Contact validation failed')
}
writeFileSync('public/fit.bin',Buffer.concat(out))
