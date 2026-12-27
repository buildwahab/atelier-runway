import {settledURL,launch,renderer} from './browser.mjs'
import {mkdirSync} from 'node:fs'
const b=await launch()
const dest=process.env.OUT||'.work/looks'
mkdirSync(dest,{recursive:true})
try{
 const p=await b.newPage({viewport:{width:+process.env.W||850,height:+process.env.H||1030}})
 p.on('pageerror',e=>console.log('Page',e.message,e.stack))
 p.on('console',m=>{if(m.type()==='error'||m.type()==='warning')console.log(m.text().slice(0,3800))})
 await p.goto(settledURL(process.argv[2].startsWith('denim')?'denim':process.argv[2].startsWith('wool')?'wool':''))
 await p.waitForFunction(()=>window.ready,null,{timeout:12000})
 console.log(await p.evaluate(renderer))
 await p.addStyleTag({content:'#interface,#loading,#pointer{display:none!important}'})
 await p.waitForTimeout(1230)
 for(let spec of process.argv.slice(2)){
  const [name,aim=1.671,framing=.345,yaw=.05,tilt=.03,z=.066,x=0,blink=0]=spec.split(',').map((v,i)=>i?+v:v)
  await p.evaluate(async(set)=>{
    if(document.body.dataset.thermal==='cooling')throw Error('Thermal guard active')
    Object.assign(window.studio,set)
    if(window.freeze)window.freeze(set.blink)
    window.studio.draw()
    await new Promise(requestAnimationFrame)
  },{aim,framing,yaw,tilt,targetZ:z,targetX:x,blink})
  await p.screenshot({path:dest+'/'+name+'.png'})
 }
}finally{await b.close()}
