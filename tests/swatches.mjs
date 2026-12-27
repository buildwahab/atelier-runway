import {settledURL,launch} from './browser.mjs'
import sharp from 'sharp'
const b=await launch()
const pictures=[]
try{
  const p=await b.newPage({viewport:{width:512,height:576}})
  p.on('pageerror',console.error)
  await p.goto(settledURL())
  await p.waitForFunction(()=>window.ready)
  await p.evaluate(()=>{
    window.freeze(0)
    document.querySelectorAll('body > :not(canvas)').forEach(el=>el.hidden=true)
    document.querySelector('canvas').style.opacity='1'
  })
  for(const [i,name] of ['charmeuse','herringbone','indigo'].entries()){
    const url=await p.evaluate(async index=>{
      const {photograph}=await import('/tools/study.ts')
      photograph(window.studio,window.wardrobe,index)
      return window.studio.renderer.domElement.toDataURL('image/png')
    },i)
    pictures.push([name,Buffer.from(url.split(',')[1],'base64')])
  }
}finally{await b.close()}
// Finish all captures before touching public, which Vite watches for changes.
for(const [name,buffer] of pictures){
  await sharp(buffer).resize(320,360).webp({quality:91}).toFile('public/'+name+'.webp')
}
