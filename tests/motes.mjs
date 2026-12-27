import {settledURL,launch,renderer} from './browser.mjs'
import {mkdirSync} from 'node:fs'
const b=await launch()
const folder='.work/looks/'
mkdirSync(folder,{recursive:true})
try{
  const p=await b.newPage({viewport:{width:1280,height:820}})
  p.on('pageerror',e=>console.log('Page',e.message,e.stack))
  p.on('console',m=>{if(['error','warning'].includes(m.type()))console.log(m.text().slice(0,2000))})
  await p.goto(settledURL())
  await p.waitForFunction(()=>window.ready,null,{timeout:18000})
  console.log(await p.evaluate(renderer))
  await p.addStyleTag({content:'#interface,#loading,#pointer{display:none!important}'})
  await p.evaluate(()=>{
    window.freeze(0)
    window.wardrobe.select(1)
  })
  for(let t of [.01,.18,.30,.44,.55,.71,.88,1]){
    await p.evaluate(q=>{
      const {wardrobe,studio}=window
      wardrobe.elapsed=q*wardrobe.duration
      wardrobe.update(0)
      studio.draw()
    },t)
    await p.screenshot({path:folder+'phase'+Math.round(t*100)+'.png'})
  }
}finally{await b.close()}
