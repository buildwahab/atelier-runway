// Optional retrieval from upstream. For normal builds the CC0 inputs are included.
import {readFileSync, writeFileSync, mkdirSync, existsSync} from 'node:fs'
import {gzipSync, gunzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
import {blend, blink} from './design.mjs'
const revision = '30c159e4632ce72a6c0c6ec9650987cf432608cc'
const base = 'https://raw.githubusercontent.com/makehumancommunity/mpfb2/'+revision+'/'
const paths = ['3dobjs/base.obj','rigs/standard/weights.game_engine.json','mesh_metadata/basemesh_vertex_groups.json',
 ...Object.keys({...blend,...blink}).map(t=>'targets/'+t+'.target.gz')].map(x=>'src/mpfb/data/'+x)
paths.push('LICENSE.md','LICENSE.ASSETS.md')
const inventory = existsSync('.work/mpfb-tree.json') ? JSON.parse(readFileSync('.work/mpfb-tree.json')).tree : []
const old = existsSync('assets/mpfb.json') ? JSON.parse(readFileSync('assets/mpfb.json')).files : []
const hash=(buffer)=>createHash('sha256').update(buffer).digest('hex')
let i=0
const files=[]
async function pull() {
  while(i<paths.length){
    const path=paths[i++]
    const file=path.startsWith('LICENSE')?'licenses/'+(path==='LICENSE.md'?'MPFB.md':'MPFB-CC0.md'):'assets/mpfb/'+path.slice(14)+(path.endsWith('.gz')?'':'.gz')
    mkdirSync(file.substring(0,file.lastIndexOf('/')),{recursive:true})
    let data
    const compress=file.endsWith('gz')&&!path.endsWith('gz')
    if(existsSync(file)) data=compress?gunzipSync(readFileSync(file)):readFileSync(file)
    else if (path.endsWith('base.obj')&&existsSync('.work/base.obj')) data=readFileSync('.work/base.obj')
    else for(let t=0;t<4;t++){
      try{
        const response=await fetch(base+path,{signal:AbortSignal.timeout(30000)})
        if(!response.ok)throw Error('HTTP '+response.status)
        data=Buffer.from(await response.arrayBuffer())
        break
      }catch(e){console.log(path,e.message); if(t===3)throw e}
    }
    const sha256=hash(data)
    const expected=old.find(item=>item.path===path)
    const gitHash=createHash('sha1').update('blob '+data.length+'\0').update(data).digest('hex')
    const item=inventory.find(f=>f.path===path)
    if((item&&gitHash!==item.sha)||(expected&&sha256!==expected.sha256)) throw Error('Source mismatch: '+path)
    files.push({file,path,sha256})
    writeFileSync(file,compress?gzipSync(data,{level:9}):data)
  }
}
await Promise.all(Array.from({length:5},pull))
files.sort((a,b)=>a.file<b.file?-1:1)
writeFileSync('assets/mpfb.json',JSON.stringify({base,license:'CC0-1.0 (assets)',files},null,2)+'\n')
console.log(files.length,'verified files including the upstream license statements.')
