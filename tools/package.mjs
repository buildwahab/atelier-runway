// Assemble only public project files, in an explicit top-level allowlist.
// Runs locally with the compression library included by Three.js.
import {mkdirSync,readFileSync,readdirSync,writeFileSync,statSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {zipSync,unzipSync} from 'three/addons/libs/fflate.module.js'
import assert from 'node:assert/strict'
const list=['.gitattributes','.gitignore','index.html','package.json','package-lock.json','README.md','tsconfig.json','vite.config.mjs']
const walk=dir=>{
  for(const f of readdirSync(dir,{withFileTypes:true})){
    const path=dir+'/'+f.name
    if(f.isDirectory())walk(path)
    else if(f.isFile())list.push(path)
    else throw Error('Refusing to package special entry '+path)
  }
}
for(const dir of ['assets','dist','docs','licenses','media','public','src','tests','tools'])walk(dir)
for(const file of ['media/ATELIER-V2-1080p.mp4','media/capture.json','media/verification.json','docs/VALIDATION.md']){
  assert(list.includes(file),'Missing verified V2 delivery file '+file)
}
const sha=buf=>createHash('sha256').update(buf).digest('hex')
const index=[],files={}
const entry=(name,data)=>{
  const level=/\.(mp4|webp|png|gz|woff2|bin)$/i.test(name)?0:7
  files['ATELIER-V2/'+name]=[data,{level,mtime:statSync('package.json').mtime}]
}
for(const name of list.sort()){
  assert(!name.split('/').some(p=>['.work','node_modules','.git','.env','..'].includes(p)))
  const data=readFileSync(name)
  if(name.startsWith('public/'))assert(data.equals(readFileSync('dist/'+name.slice(7))),'Build out of date for '+name)
  if(name==='media/ATELIER-V2-1080p.mp4'){
    assert.equal(sha(data),JSON.parse(readFileSync('media/verification.json')).sha256)
    assert.equal(sha(data),JSON.parse(readFileSync('media/capture.json')).sha256)
  }
  index.push(sha(data)+'  '+name)
  entry(name,data)
}
entry('SHA256SUMS.txt',Buffer.from(index.join('\n')+'\n'))
const packed=zipSync(files)
mkdirSync('release',{recursive:true})
const file='release/ATELIER-V2.zip'
writeFileSync(file,packed)
const fresh=readFileSync(file),entries=unzipSync(fresh)
assert.deepEqual(Object.keys(entries).sort(),Object.keys(files).sort())
for(const [name,data] of Object.entries(entries)){
  assert.equal(sha(data),sha(files[name][0]),name)
}
writeFileSync(file+'.sha256',sha(fresh)+'  ATELIER-V2.zip\n')
console.log(file,packed.length,'bytes and',Object.keys(entries).length,'entries verified after extraction.')
console.log(sha(fresh))
