// Short live inspection of a solver or camera cue in the development build.
import {launch,settledURL,renderer} from './browser.mjs'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const [look='silk',cue='gust',width=1380,height=848,dest=cue]=process.argv.slice(2)
mkdirSync('.work/previews',{recursive:true})
const browser=await launch()
try{
 const page=await browser.newPage({viewport:{width:+width,height:+height}})
 page.on('console',m=>{if(m.type()==='error')console.log(m.text())})
 page.on('pageerror',e=>console.log(e))
 const url=new URL(settledURL(look))
 if(cue!=='studio')url.searchParams.set('runway','')
 await page.goto(url.href)
 await page.waitForSelector('body.ready',{timeout:18000})
 const status=await page.evaluate(()=>document.body.dataset.thermal)
 console.log(await page.evaluate(renderer),status)
 if(process.platform==='win32')assert.equal(status,'monitored')
 const shot=async(n)=>page.screenshot({path:'.work/previews/'+dest+n+'.png'})
 await page.waitForTimeout(700)
 await shot('0')
 if(['gust','turn','hem'].includes(cue)){
   await page.evaluate(cue=>{
     const {turn,wind}=window.wardrobe.runway
     wind.clear()
     if(cue==='turn')turn.to(-1)
     if(cue==='hem')window.controls.select('hem',true)
     wind.gust()
   },cue)
   await page.waitForFunction(()=>window.wardrobe.runway.wind.phase>=.276)
   await shot('1')
   await page.waitForFunction(()=>window.wardrobe.runway.wind.phase>=.87)
   console.log(await page.evaluate(()=>({shift:window.wardrobe.responses[window.wardrobe.current].peak,turn:window.wardrobe.runway.turn.angles.x})))
   await shot('2')
 }
}finally{await browser.close()}
