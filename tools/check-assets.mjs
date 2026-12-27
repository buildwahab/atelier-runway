import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {blend,blink} from './design.mjs'

const json=p=>JSON.parse(readFileSync(p,'utf8'))
const sha=b=>createHash('sha256').update(b).digest('hex')
const {files}=json('assets/mpfb.json')
const skin=json('assets/skin.json')
for(const {file,path,sha256} of files){
  const data=readFileSync(file)
  const upstream=file.endsWith('.gz')&&!path.endsWith('.gz')?gunzipSync(data):data
  assert.equal(sha(upstream),sha256,'Check upstream file '+file)
}
const targets=files.filter(x=>x.path.endsWith('.target.gz')).map(x=>x.file).sort()
const expected=Object.keys({...blend,...blink}).map(name=>'assets/mpfb/targets/'+name+'.target.gz').sort()
assert.deepEqual(targets,expected,'Design target list differs from the source inventory')
assert.equal(sha(readFileSync(skin.master)),skin.masterSha256,'Check lossless texture master')
assert.equal(sha(readFileSync(skin.prepared)),skin.preparedSha256,'Check prepared atlas')
console.log(files.length,'MPFB files verified including',targets.length,'targets and two notices. Skin atlas verified.')
const inventory='assets/generated.json'
const product=['maelle.bin','rig.bin','gait-hull.bin','fit.bin','skin.webp','charmeuse.webp','herringbone.webp','indigo.webp','nocturne.webp','opaline.webp','mark.svg']
const checks=Object.fromEntries(product.map(file=>['public/'+file,sha(readFileSync('public/'+file))]))
if(process.argv.includes('--snapshot'))writeFileSync(inventory,JSON.stringify(checks,null,2)+'\n')
else assert.deepEqual(checks,json(inventory),'Output differs from the reference. Use --snapshot after inspecting intentional edits.')
const binary=gunzipSync(readFileSync('public/maelle.bin'))
const [bytes,vertices,count,stride]=new Uint32Array(binary.buffer,binary.byteOffset,4)
assert.equal(binary.length,16+4*Math.ceil(bytes/4)+4*(vertices*stride+count))
assert.equal(stride,13)
console.log(product.length,'runtime assets verified.',vertices,'body vertices and',count/3,'triangles.')
