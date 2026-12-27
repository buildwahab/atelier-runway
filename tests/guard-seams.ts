import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {decodeBody} from '../src/body'
import {cuts,markCollisionGuards} from '../src/collection'
const raw=gunzipSync(readFileSync('public/maelle.bin'))
const figure=decodeBody(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength) as ArrayBuffer)
const looks=cuts.map(c=>c(figure.body));markCollisionGuards(looks)
for(const [i,look] of looks.entries())for(const c of look.cloths){
  if(c.options.fitted)continue
  const p=c.panel,a=p.object.geometry.getAttribute('guardWeight'),g=p.object.geometry.getAttribute('clothGuard')
  if(!a)continue
  const width=p.columns+1
  for(let x=0;x<width;x++)assert.equal(a.getX(x),0,'A sewn top edge must not receive unilateral collision push')
  for(let x=0;x<width;x++)assert.equal(a.getX(p.rows*width+x),1,'Unattached hem retains full protection')
  for(let y=1;y<=p.rows;y++){const prev=a.getX((y-1)*width),curr=a.getX(y*width);assert(curr>=prev&&curr-prev<.7)}
  for(const s of p.seams){const w=s.object.geometry.getAttribute('guardWeight');for(let n=0;n<w.count;n++)if(s.coords[n*2+1]===0)assert.equal(w.getX(n),0)}
  console.log(`Look ${i+1}: ${p.object.name}, ${g.getX(0)}, sewn edge 0, hem 1`)
}
