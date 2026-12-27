// Dependency-free local preview of the built collection. Serve only files
// present in dist at launch. No route accepts a filesystem path from the client.
import {createServer} from 'node:http'
import {readdirSync,createReadStream,statSync} from 'node:fs'
import {dirname,join,extname} from 'node:path'
import {fileURLToPath} from 'node:url'
import {thermalService} from './thermal.mjs'

export function serve(port=4828){
  const root=join(dirname(fileURLToPath(import.meta.url)),'..','dist')
  const paths=new Map()
  function scan(dir,prefix){
    for(const item of readdirSync(dir,{withFileTypes:true})){
      const path=join(dir,item.name),route=prefix+item.name
      if(item.isFile())paths.set(route,path)
      else if(item.isDirectory())scan(path,route+'/')
    }
  }
  scan(root,'/')
  paths.set('/',paths.get('/index.html'))
  const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8',
    '.txt':'text/plain; charset=utf-8','.json':'application/json','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2'}
  const guard=thermalService()
  const server=createServer((req,res)=>guard.middleware(req,res,()=>{
    const path=paths.get(req.url.split('?')[0])
    if(!path||!['GET','HEAD'].includes(req.method)){
      res.writeHead(404);res.end();return
    }
    const info=statSync(path,{throwIfNoEntry:false})
    if(!info){res.writeHead(404);res.end();return}
    res.writeHead(200,{'Content-Type':types[extname(path)]||'application/octet-stream',
      'Content-Length':info.size,'Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'})
    if(req.method==='HEAD')res.end()
    else createReadStream(path).on('error',()=>res.destroy()).pipe(res)
  }))
  server.thermal=guard
  server.once('close',guard.stop)
  server.listen(port,'127.0.0.1')
  return server
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const server=serve(Number(process.argv[2]||4828))
  server.on('listening',()=>console.log('ATELIER · http://127.0.0.1:'+server.address().port+'/'))
  server.on('error',error=>{
    console.error(error.code==='EADDRINUSE'?'This port is in use. Choose another port with node tools/serve.mjs 4820.':error.message)
    process.exitCode=1
  })
}
