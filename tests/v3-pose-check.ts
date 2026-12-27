import assert from 'node:assert/strict'
import {Turn} from '../src/turn.ts'
const turn=new Turn();turn.startWalk();for(let i=0;i<460;i++)turn.advance(1/90)
const points:number[]=[]
for(let x=.09;x<.34;x+=.01)for(let y=.70;y<1.51;y+=.012)for(let z=-.06;z<.16;z+=.05)points.push(x,y,z)
const original=Float32Array.from(points),fixture=turn.map(original,false,new Float32Array(original.length));turn.map(fixture,true,fixture)
let max=0;for(let i=0;i<fixture.length;i++)max=Math.max(max,Math.abs(fixture[i]-original[i]));console.log('Dense pose inverse grid:',fixture.length/3,'points; max error',max*1000,'mm');assert(max<.006)
