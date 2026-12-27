// Time-stepped demonstration of the actual WebGL application. No image/video
// generation, no separate 3D renderer, no manufactured cloth measurements.
// Use a dev server, ATELIER_URL, and optionally ATELIER_CHROME.
import {chromium} from 'playwright-core'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const fps=24,frames=360,output=process.env.ATELIER_CAPTURE_DIR||'.work/v3-frames'
mkdirSync(output,{recursive:true})
const browser=await chromium.launch({headless:true,executablePath:process.env.ATELIER_CHROME||undefined,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--in-process-gpu','--no-zygote','--disable-dev-shm-usage']})
const errors=[],stages=[]
try{
 const p=await browser.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:1});p.setDefaultTimeout(240000)
 await p.addInitScript(()=>localStorage.setItem('atelier-v2',JSON.stringify({quality:1,limit:30,reduced:false})))
 p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,600))})
 await p.goto((process.env.ATELIER_URL||'http://127.0.0.1:4827/')+'?runway&still&nocturne',{waitUntil:'domcontentloaded'});await p.waitForSelector('body.ready');await p.waitForSelector('#loading',{state:'hidden'});
 assert.deepEqual(await p.locator('canvas').evaluate(c=>[c.width,c.height]),[1920,1080]);
 await p.evaluate(()=>window.freeze(0));await p.click('#catwalk');
 for(let i=0;i<frames;i++){
   if(i===182)await p.locator('#rail button').nth(4).click()
   if(i===268)await p.click('#gust')
   const sample=await p.evaluate(({i,fps})=>{
     window.wardrobe.update(1/fps);window.salon.update(1/fps);window.idle(i/fps,1);window.studio.draw();
     return {frame:i,look:window.wardrobe.current,gait:window.wardrobe.runway.turn.gait.age,wind:window.wardrobe.runway.wind.speed,travel:window.wardrobe.responses[window.wardrobe.current].shift}
   },{i,fps})
   await p.screenshot({path:output+'/'+String(i).padStart(4,'0')+'.jpg',type:'jpeg',quality:90,timeout:240000});
   if(i%24===0||i===frames-1){stages.push(sample);console.log(JSON.stringify(sample));writeFileSync(output+'/progress.json',JSON.stringify({frames:i+1,total:frames,stages,errors},null,2))}
   if(errors.length)throw Error(errors.join('\n'))
 }
 console.log('Captured',frames,'real browser frames at',fps,'fps')
}finally{await browser.close()}
