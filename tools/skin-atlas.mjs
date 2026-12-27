import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import sharp from 'sharp'

const source=JSON.parse(readFileSync('assets/skin.json'))
const size=2048
const raw={width:size,height:size,channels:3}
const input=source.master
const hash=b=>createHash('sha256').update(b).digest('hex')

// With no arguments the lossless exposed-skin master in the project is the
// input. An optional verified upstream PNG rebuilds the UV mask first.
if(process.argv[2]){
  const buf=readFileSync(process.argv[2])
  if(hash(buf)!==source.entrySha256)throw Error('Wrong source map. See docs/PROVENANCE.md.')
  const {skinFaces,st}=await import('./human.mjs')
  const {armWeights,p}=await import('./pose.mjs')
  const texels=await sharp(buf).removeAlpha().raw().toBuffer()
  const keep=new Uint8Array(size*size)
  for(const face of skinFaces){
    if(!face.verts.some(i=>(armWeights[i]>.08||p[i].y>1.325||p[i].y<.746)&&p[i].y>.12))continue
    const x=face.tex.map(i=>st[i][0]*size),y=face.tex.map(i=>(1-st[i][1])*size)
    const minX=Math.max(0,Math.floor(Math.min(...x))-6),minY=Math.max(0,Math.floor(Math.min(...y))-6)
    const maxX=Math.min(size,Math.ceil(Math.max(...x))+6),maxY=Math.min(size,Math.ceil(Math.max(...y))+6)
    for(let j=minY;j<maxY;j++)keep.fill(1,j*size+minX,j*size+maxX)
  }
  for(let i=0;i<size*size;i++)if(!keep[i]){
    texels[3*i]=41
    texels[3*i+1]=37
    texels[3*i+2]=35
  }
  const master=await sharp(texels,{raw}).png({compressionLevel:9}).toBuffer()
  writeFileSync(input,master)
  console.log(input,hash(master))
}
const pixels=await sharp(readFileSync(input)).removeAlpha().raw().toBuffer()
if(pixels.length!==size*size*3)throw Error('Expected a 2048px RGB master')
const atlas=await sharp(pixels,{raw}).webp({quality:96,smartSubsample:true}).toBuffer()
writeFileSync(source.prepared,atlas)
console.log(source.prepared,hash(atlas))
