import {chromium} from 'playwright-core'
import {mkdirSync} from 'node:fs'
const b=await chromium.launch({headless:true,executablePath:process.env.ATELIER_CHROME||undefined,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
try{
  const p=await b.newPage({viewport:{width:1000,height:700},deviceScaleFactor:1});p.setDefaultTimeout(180000)
  await p.addInitScript(()=>localStorage.setItem('atelier-v2',JSON.stringify({quality:0,limit:30,reduced:false})))
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,800))})
  await p.goto((process.env.ATELIER_URL||'http://127.0.0.1:4827/')+'?runway&still&nocturne',{waitUntil:'domcontentloaded'});await p.waitForSelector('body.ready');await p.waitForSelector('#loading',{state:'hidden'});mkdirSync('docs/v3-preview',{recursive:true});
  const step=async (n)=>p.evaluate(n=>{for(let i=0;i<n;i++){window.wardrobe.update(1/30);window.salon.update(1/30)}window.studio.draw()},n)
  await p.evaluate(()=>window.freeze(0));await step(3);await p.screenshot({path:'docs/v3-preview/nocturne.png'});console.log('nocturne',await p.locator('#name').textContent(), 'errors',errors)
  await p.click('#catwalk');await step(42);await p.screenshot({path:'docs/v3-preview/walk.png'});
  console.log('walk',await p.evaluate(()=>({age:window.wardrobe.runway.turn.gait.age,feet:window.wardrobe.runway.turn.gait.feet.toArray(),root:window.wardrobe.runway.turn.gait.body.toArray()})))
  await step(108);await p.screenshot({path:'docs/v3-preview/pose.png'});console.log('pose',await p.evaluate(()=>window.wardrobe.runway.turn.gait.age))
  await step(90);await p.keyboard.press('5');await step(120);await p.screenshot({path:'docs/v3-preview/opaline.png'}); console.log('opaline',await p.locator('#name').textContent(),'errors',errors)
  await p.click('#gust');await step(36);await p.screenshot({path:'docs/v3-preview/opaline-gust.png'});console.log('gust',await p.evaluate(()=>({speed:window.wardrobe.runway.wind.speed,shift:window.wardrobe.responses[4].shift})),errors);if(errors.length)process.exitCode=1;
}finally{await b.close()}
