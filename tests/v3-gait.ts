import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {figure} from './intersections.ts'
import {cuts,applyFit} from '../src/collection.ts'
import {Runway} from '../src/runway.ts'
import {Response} from '../src/response.ts'
const looks=cuts.map(c=>c(figure.body)),buf=readFileSync('public/fit.bin');applyFit(looks,buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength) as ArrayBuffer)
for(let i=0;i<looks.length;i++){
  const look=looks[i],r=new Runway(),response=new Response(look)
  r.turn.startWalk();r.wind.set(2.5);r.update(0,[look]);r.wind.gust()
  let peak=0,err=0
  const points=new Float32Array([-.079,.02,.047,.082,.025,.129,.21,.9,.09,-.21,1.02,.04,.11,1.42,.05,0,1.7,.10]);const data=points.slice()
  for(let frame=0;frame<240;frame++){
    r.update(1/30,[look]);peak=Math.max(peak,response.read())
    r.turn.map(points,false,data);r.turn.map(data,true,data)
    for(let j=0;j<data.length;j++)err=Math.max(err,Math.abs(points[j]-data[j]))
    for(const cloth of look.cloths)assert(cloth.current.every(Number.isFinite),'Nonfinite physics coordinates')
  }
  assert(err<.006,`Inverse pose error ${err}`);assert(peak>5&&peak<700,`Unexpected displacement ${peak}`);assert(!r.turn.gait.active)
  console.log(`Look ${i+1}: peak simulated hem travel ${peak.toFixed(1)}mm, pose inverse error ${(err*1000).toFixed(2)}mm`)
}
