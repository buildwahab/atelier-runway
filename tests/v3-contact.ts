import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {Mesh} from 'three'
import {figure,check} from './intersections.ts'
import {cuts,applyFit} from '../src/collection.ts'
import {Runway} from '../src/runway.ts'
const looks=cuts.map(c=>c(figure.body)),fit=readFileSync('public/fit.bin');applyFit(looks,fit.buffer.slice(fit.byteOffset,fit.byteOffset+fit.byteLength) as ArrayBuffer)
for(const i of [3,4]){
 const l=looks[i],r=new Runway();r.turn.startWalk();r.wind.set(2.5);r.update(0,[l]);r.wind.gust();
 for(let t=0;t<150;t++){r.update(1/30,[l]);if([30,70,135].includes(t)){let n=0;l.group.traverse(o=>{if(o instanceof Mesh)n+=check(o,true)});console.log('look',i+1,'frame',t,'canonical garment/body crossings',n);assert.equal(n,0)}}
}
