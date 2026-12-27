import {settledURL,launch,renderer} from './browser.mjs'
import {writeFileSync,mkdirSync} from 'node:fs'
import sharp from 'sharp'
import assert from 'node:assert/strict'
mkdirSync('.work',{recursive:true})
const b=await launch()
try{
 const p=await b.newPage({viewport:{width:1920,height:1080}})
 await p.goto(settledURL())
 await p.waitForSelector('body.ready',{timeout:16000})
 console.log(await p.evaluate(renderer))
 await p.waitForTimeout(850)
 const c=await p.context().newCDPSession(p)
 const frames=[]
 c.on('Page.screencastFrame',({data,metadata,sessionId})=>{
   c.send('Page.screencastFrameAck',{sessionId}).catch(()=>{})
   frames.push([metadata.timestamp,Buffer.from(data,'base64')])
 })
 await c.send('Page.startScreencast',{format:'jpeg',quality:+process.argv[2]||94,maxWidth:1920,maxHeight:1080,everyNthFrame:1})
 await p.waitForTimeout(450)
 await p.locator('#rail button').nth(1).click()
 await p.waitForTimeout(3100)
 await c.send('Page.stopScreencast')
 await c.detach()
 const count=frames.length
 const dt=frames.at(-1)[0]-frames[0][0]
 const {width,height}=await sharp(frames[0][1]).metadata()
 const diffs=frames.slice(1).map(([t],i)=>Math.round((t-frames[i][0])*1000)).sort((a,b)=>a-b)
 console.log({count,width,height,dt,fps:count/dt,mb:frames.reduce((n,[,v])=>n+v.length,0)/1e6,median:diffs[count>>1],p95:diffs[Math.floor(count*.95)],worst:diffs.at(-1)})
 assert(width===1920&&height===1080)
 writeFileSync('.work/screen.jpg',frames[count>>1][1])
}finally{await b.close()}
