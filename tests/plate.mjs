import {launch} from './browser.mjs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
const b=await launch()
mkdirSync('.work/looks',{recursive:true})
try{
 const p=await b.newPage()
 await p.goto(pathToFileURL('docs/motion.html').href)
 await p.evaluate(()=>document.fonts.ready)
 for(const [width,height] of [[1250,1010],[390,844]]){
   await p.setViewportSize({width,height})
   for(const phase of ['rest','settled','held']){
     await p.locator('[data-phase='+phase+']').click()
     assert.equal(await p.locator('img:visible[data-stage='+phase+']').count(),3)
     assert(await p.evaluate(()=>Array.from(document.images).every(im=>im.complete&&im.naturalWidth)))
   }
   assert(await p.evaluate(()=>document.documentElement.scrollWidth===innerWidth))
   await p.screenshot({path:'.work/looks/plate'+width+'.png'})
 }
}finally{await b.close()}
