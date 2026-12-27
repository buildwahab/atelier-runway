// Visual review of the exact formerly failing mobile front view, throughout
// the walk. Use the live dev application's controls and real render output.
import {chromium} from 'playwright-core'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const out=process.env.ATELIER_REVIEW_DIR||'.work/collision-review';mkdirSync(out,{recursive:true})
const b=await chromium.launch({headless:true,executablePath:process.env.ATELIER_CHROME||undefined,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--in-process-gpu','--no-zygote','--disable-dev-shm-usage']})
try{
 const p=await b.newPage({viewport:{width:540,height:1000},deviceScaleFactor:1,isMobile:true,hasTouch:true});p.setDefaultTimeout(240000);const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,800))});await p.addInitScript(()=>localStorage.setItem('atelier-v2',JSON.stringify({quality:1,limit:30,reduced:false})))
 await p.goto((process.env.ATELIER_URL||'http://127.0.0.1:4827/')+'?runway&still&nocturne',{waitUntil:'domcontentloaded'});await p.waitForSelector('body.ready');await p.waitForSelector('#loading',{state:'hidden'});await p.evaluate(()=>window.freeze(0));await p.click('#catwalk');
 const step=n=>p.evaluate(n=>{for(let i=0;i<n;i++){window.wardrobe.update(1/30);window.salon.update(1/30)}},n)
 async function shot(name,yaw){const s=await p.evaluate(yaw=>{window.studio.yaw=yaw;window.studio.draw();return{age:window.wardrobe.runway.turn.gait.age,look:window.wardrobe.current,frame:window.wardrobe.hull.frame,quality:window.studio.quality,guard:Array.from(new Set(window.wardrobe.look.cloths[0].panel.object.geometry.getAttribute('clothGuard').array))}},yaw);await p.screenshot({path:out+'/'+name+'.png'});console.log(name,JSON.stringify(s));assert.equal(s.quality,0);assert(s.guard.some(x=>x>0));if(errors.length)throw Error(errors.join('\n'))}
 for(let n=1;n<=12;n++){await step(8);await shot('nocturne-'+String(n).padStart(2,'0'),0)}
 await step(125);await p.keyboard.press('5');await step(110);await p.click('#catwalk');for(let n=1;n<=6;n++){await step(15);await shot('opaline-'+n,n%2?.15:1.2)}
 await step(130);await p.keyboard.press('3');await step(110);await p.click('#catwalk');for(let n=1;n<=6;n++){await step(15);await shot('denim-'+n,n%2?0:1.3)}
 console.log('Done',errors)
}finally{await b.close()}
