import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {Runway} from '../src/runway.ts'
import {cuts,applyFit} from '../src/collection.ts'
import {checkFolds} from './folds.ts'
import {figure,check} from './intersections.ts'
import {checkShoes} from './footwear.ts'

const looks=cuts.map(f=>f(figure.body))
const fit=readFileSync('public/fit.bin')
applyFit(looks,fit.buffer.slice(fit.byteOffset,fit.byteOffset+fit.byteLength) as ArrayBuffer)
const directions=[
  [.516,.819,.092,.074,0],[.5,.79,.185,.12,0],[.25,.96,.25,.174,.05],
  [.75,.71,-.18,.153,.04],[.587,.944,-.116,.102,.014],[.49,.665,.13,-.12,-.12]
]
let checked=0,body=0,crossings=0
const cases:object[]=[]
for(const l of looks)for(const c of l.cloths.filter(a=>!a.options.fitted)){
  const {panel}=c
  for(const [u,v,x,y,z] of directions){
    const run=new Runway()
    c.restore()
    const id=Math.round(v*panel.rows)*(panel.columns+1)+Math.round(u*panel.columns)
    const point=new Vector3().fromBufferAttribute(panel.object.geometry.attributes.position,id)
    assert(c.hold(point))
    const outward=new Vector3(0,0,1)
    for(let j=1;j<=27;j++){
      c.move(new Vector3(x,y,z).multiplyScalar(Math.sin(Math.min(1,j/16)*Math.PI*.5)**2),outward)
      run.update(1/30,[l],j<27)
    }
    const {hits}=checkFolds(panel)
    const pairs=check(panel.object)+checkShoes(panel.object)
    console.log(panel.object.name,u,v,'skin and shoes',pairs,'self',hits)
    cases.push({panel:panel.object.name,uv:[u,v],offset:[x,y,z],bodyOrShoe:pairs,self:hits})
    body+=pairs;crossings+=hits;checked++
    c.release()
  }
}
console.log({checked,body,crossings})
assert.equal(checked,24)
assert.equal(body+crossings,0)
if(process.env.OUT){
  mkdirSync(process.env.OUT,{recursive:true})
  writeFileSync(process.env.OUT+'/grips.json',JSON.stringify({checked,body,crossings,cases},null,2)+'\n')
}
