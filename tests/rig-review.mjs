import {chromium} from 'playwright-core'
import {mkdirSync} from 'node:fs'
const b=await chromium.launch({headless:true,executablePath:process.env.ATELIER_CHROME||undefined,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--in-process-gpu','--no-zygote','--disable-dev-shm-usage']})
const out=process.env.ATELIER_REVIEW_DIR||'.work/rig-review';mkdirSync(out,{recursive:true})
try{
 const p=await b.newPage({viewport:process.env.ATELIER_REVIEW_MOBILE?{width:390,height:844}:{width:820,height:670},deviceScaleFactor:1});p.setDefaultTimeout(240000);const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,800))});await p.addInitScript(()=>localStorage.setItem('atelier-v2',JSON.stringify({quality:0,limit:30,reduced:false})))
 await p.goto((process.env.ATELIER_URL||'http://127.0.0.1:4827/')+'?runway&still&'+(process.env.ATELIER_REVIEW_LOOK||'nocturne'),{waitUntil:'domcontentloaded'});await p.waitForSelector('body.ready');await p.waitForSelector('#loading',{state:'hidden'});await p.evaluate(()=>window.freeze(0))
 const shot=async(name,yaw)=>{await p.evaluate(yaw=>{window.studio.yaw=yaw;window.studio.draw()},yaw);await p.screenshot({path:out+'/'+name+'.png'});console.log(name,await p.evaluate(()=>({age:window.wardrobe.runway.turn.gait.age,look:window.wardrobe.current,feet:window.wardrobe.runway.turn.gait.feet.toArray()})),errors)}
 const step=async(n)=>p.evaluate(n=>{for(let i=0;i<n;i++){window.wardrobe.update(1/30);window.salon.update(1/30)}},n)
 await shot('neutral',0);await p.click('#catwalk');await step(41);await shot('walk-side',1.45);await shot('walk-front',0);await step(104);await shot('pose-front',0);await shot('pose-side',1.45);
 await p.setViewportSize({width:390,height:844});await p.evaluate(()=>window.studio.resize(innerWidth,innerHeight,0));await shot('mobile-side',1.45);
 console.log('Mobile header',await p.evaluate(()=>({innerWidth,header:document.querySelector('header').getBoundingClientRect().toJSON(),last:document.querySelector('#preferences').getBoundingClientRect().toJSON()})),errors)
 if(errors.length)throw Error(errors.join('\n'))
}finally{await b.close()}
