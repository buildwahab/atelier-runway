// Real-time capture of only the ATELIER Chromium viewport. No frame stepping,
// canvas export, simulation clock override, or offline scene rendering.
import {launch,renderer} from './browser.mjs'
import {serve} from '../tools/serve.mjs'
import {once} from 'node:events'
import {setTimeout as pause} from 'node:timers/promises'
import {spawn} from 'node:child_process'
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import sharp from 'sharp'
import ffmpeg from '@ffmpeg-installer/ffmpeg'
import assert from 'node:assert/strict'

const width=1920,height=1080,fps=30
const server=serve(0)
await once(server,'listening')
const root='http://127.0.0.1:'+server.address().port+'/'
const frames=[],actions=[],errors=[]
const b=await launch()
const output=process.argv[2]||process.env.OUT||'media'
mkdirSync(output,{recursive:true})
mkdirSync('.work',{recursive:true})
const video=output+'/ATELIER-V2-1080p.mp4'
const samples=[]
let device,grips,readings
try{
  const p=await b.newPage({viewport:{width,height},deviceScaleFactor:1,reducedMotion:'no-preference'})
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,500))})
  p.on('requestfailed',r=>errors.push(r.url()+' '+r.failure().errorText))
  const c=await p.context().newCDPSession(p)
  c.on('Page.screencastFrame',({data,metadata,sessionId})=>{
    c.send('Page.screencastFrameAck',{sessionId}).catch(()=>{})
    if(metadata.timestamp)frames.push({t:metadata.timestamp,jpeg:Buffer.from(data,'base64')})
  })
  // Browser screencasting excludes the OS pointer. This small pointer follows
  // actual trusted mouse events, yielding to the studio's cloth cursor on hover.
  await p.addInitScript(()=>{
    document.addEventListener('DOMContentLoaded',()=>{
      const el=document.createElement('div')
      el.innerHTML='<svg width="22" height="26" viewBox="0 0 22 26"><path d="M2 2L19 14l-8.2 1.4L6 22z" stroke="#fff" stroke-width="1.4" stroke-linejoin="round" fill="#161512"/></svg>'
      el.id='record-pointer'
      const style=document.createElement('style')
      style.textContent='#record-pointer{position:fixed;top:-2px;left:-2px;z-index:10;pointer-events:none;transition:opacity .16s;opacity:0;will-change:transform,opacity}#record-pointer svg{width:22px;height:26px}#pointer.on~#record-pointer{opacity:0!important;transition:none}'
      document.head.append(style)
      document.body.append(el)
      let timer
      document.addEventListener('pointermove',event=>{
        if(!event.isTrusted)return
        clearTimeout(timer)
        if(event.buttons&&event.target.id==='studio'){el.style.opacity='0';return}
        el.style.transform='translate3d('+event.clientX+'px,'+event.clientY+'px,0)'
        el.style.opacity='1'
        timer=setTimeout(()=>el.style.opacity='0',780)
      },true)
      window.grips=[]
      document.addEventListener('pointerdown',event=>{
        if(event.target.id==='studio')window.grips.push({x:event.clientX,y:event.clientY,grab:document.querySelector('#pointer').classList.contains('on'),trusted:event.isTrusted})
      })
      document.addEventListener('pointerup',event=>{
        if(event.target.id==='studio'&&window.grips.length){
          window.grips.at(-1).end=[event.clientX,event.clientY]
        }
      })
    })
  })
  await p.goto(root+'?reveal',{waitUntil:'domcontentloaded'})
  device=await p.evaluate(renderer)
  await p.waitForSelector('body.ready',{timeout:24000})
  if(process.platform==='win32')assert.equal(await p.getAttribute('body','data-thermal'),'monitored')
  assert.deepEqual(await p.locator('canvas').evaluate(el=>[el.width,el.height]),[width,height])
  assert(!await p.evaluate(()=>Boolean(window.freeze)))
  await c.send('Page.startScreencast',{format:'jpeg',quality:90,maxWidth:width,maxHeight:height,everyNthFrame:1})
  const mark=name=>{actions.push({name,wall:Date.now()*.001});console.log(name)}
  let x=width-6,y=height-18
  async function move(tx,ty,duration=530,arc=0){
    const start=performance.now(),x0=x,y0=y
    let f=0
    while(f<1){
      f=Math.min(1,(performance.now()-start)/duration)
      const k=.5-.5*Math.cos(f*Math.PI)
      x=x0+(tx-x0)*k
      y=y0+(ty-y0)*k+arc*Math.sin(k*Math.PI)
      await p.mouse.move(x,y)
      if(f<1)await pause(5)
    }
    x=tx;y=ty
  }
  async function button(locator,ms=490,arc=-20){
    const bounds=await locator.boundingBox()
    assert(bounds)
    await move(bounds.x+bounds.width*.5,bounds.y+bounds.height*.5,ms,arc)
    await pause(57)
    await p.mouse.down()
    await pause(61)
    await p.mouse.up()
  }
  const view=async(name,ms=420)=>{
    await button(p.locator('[data-view="'+name+'"]'),ms)
    mark(name+' camera')
    assert.equal(await p.locator('[data-view="'+name+'"]').getAttribute('aria-pressed'),'true')
    await pause(548)
  }
  const change=async i=>{
    await button(p.locator('#rail img').nth(i),535,-38)
    mark(['Silk','Wool','Denim'][i]+' transformation')
    await p.waitForFunction(()=>!document.body.classList.contains('changing'),null,{timeout:7500})
    assert.equal(await p.locator('#rail button').nth(i).getAttribute('aria-pressed'),'true')
    mark('Surface complete')
    await pause(305)
  }
  const pull=async name=>{
    await view('hem')
    await move(967,713,510,-32)
    await pause(125)
    await p.mouse.down()
    assert(await p.locator('#pointer.on.pull').count(),name+' did not catch')
    mark(name+' pick')
    await move(1169,574,875,10)
    await pause(357)
    samples.push(frames.length-1)
    await p.mouse.up()
    mark(name+' release')
    await pause(1150)
    await p.keyboard.press('r')
    mark('Full look')
    await pause(403)
  }
  mark('Opening assembly')
  await p.waitForFunction(()=>!document.body.classList.contains('assembling'))
  await pause(328)
  samples.push(frames.length-1)
  // Real camera cue. Let the first gust travel across the skirt, then see
  // the second one reverse at the hem before returning to the controls.
  await button(p.locator('#watch'),475,-26)
  await p.waitForSelector('body.filming')
  mark('Silk runway film')
  await pause(6960)
  await button(p.locator('#stop-film'),396)
  await p.waitForSelector('body:not(.filming)')
  mark('Exit runway film')
  await pause(290)
  const fan=await p.locator('#force').boundingBox()
  assert(fan)
  await move(fan.x+fan.width*.5,fan.y+fan.height*.5,735,-282)
  await p.mouse.down()
  await move(fan.x+1,fan.y+fan.height*.5,360)
  await p.mouse.up()
  assert.equal(await p.inputValue('#force'),'0')
  mark('Fan at rest')
  await pull('Silk')
  await change(1)
  await pull('Wool')
  await change(2)
  await button(p.locator('[data-turn="1"]'),640,-177)
  mark('Denim turn')
  await button(p.locator('#gust'),396)
  mark('Denim gust')
  await pause(1910)
  await button(p.locator('footer .air-compare'),430)
  await p.waitForSelector('body.comparing')
  mark('Same gust')
  await p.waitForFunction(()=>Number(document.querySelector('#time').value)>86)
  const peak=p.locator('#at-peak'),target=await peak.boundingBox()
  await move(target.x-132,target.y+16,718,50)
  await p.waitForSelector('#again:enabled',{timeout:12000})
  await p.waitForFunction(()=>document.getElementById('time').value==='120')
  mark('Measured hems')
  readings=await p.locator('.panel .readings button strong').allTextContents()
  assert.equal(readings.length,3)
  await button(peak,277)
  mark('Silk peak')
  await p.waitForFunction(()=>Number(document.querySelector('#time').value)<45)
  await pause(228)
  const slider=await p.locator('#time').boundingBox()
  const point=+await p.inputValue('#time')/120
  await move(slider.x+6+(slider.width-12)*point,slider.y+slider.height*.5,604,15)
  await p.mouse.down()
  await move(slider.x+7,slider.y+slider.height*.5,604)
  mark('At rest')
  await move(slider.x+slider.width*.235,slider.y+slider.height*.5,785)
  await p.mouse.up()
  mark('Hem scrub')
  await button(p.locator('#end-study'),725,42)
  await p.waitForSelector('body:not(.comparing)')
  mark('Return to runway')
  await pause(208)
  await view('portrait',448)
  await pause(854)
  await c.send('Page.stopScreencast')
  await c.detach()
  grips=await p.evaluate(()=>window.grips)
  if(process.platform==='win32'){
    assert(server.thermal.history.length>=3)
    assert(!server.thermal.history.some(sample=>sample.paused),'Cooling guard paused this take')
    assert.equal(await p.getAttribute('body','data-thermal'),'monitored')
  }
  assert.equal(grips.filter(g=>g.grab&&g.trusted).length,2)
  assert.deepEqual(grips[0],grips[1])
  assert.deepEqual(errors,[])
}finally{
  await b.close()
  server.close()
}
// JPEG callbacks can finish out of order. Order by the presentation timestamp,
// advance over ties, and trim the loading overlay before sampling.
const reordered=frames.slice(1).filter((frame,i)=>frame.t<=frames[i].t).length
frames.sort((a,b)=>a.t-b.t)
const trim=frames.findIndex(frame=>frame.t>=actions[0].wall+.478)
assert(trim>=0&&trim<frames.length)
const first=frames[trim].t
const duration=frames.at(-1).t-first
const count=Math.round(duration*fps)
const info=await sharp(frames[0].jpeg).metadata()
assert(info.width===width&&info.height===height)
const intervals=frames.slice(trim+1).map((f,i)=>({t:+(f.t-first).toFixed(3),ms:Math.round(1000*(f.t-frames[i+trim].t))}))
const gaps=intervals.map(v=>v.ms).sort((a,b)=>a-b)
const summary={device,viewport:[width,height],capture:'Chromium Page.startScreencast, JPEG quality 90',rawFrames:frames.length-trim,nonIncreasing:reordered,elapsedSeconds:+duration.toFixed(3),
  rawFps:+((frames.length-trim)/duration).toFixed(2),p95GapMs:+gaps[Math.floor(.95*gaps.length)].toFixed(2),worstGapMs:+gaps.at(-1).toFixed(2),
  gapsOver100ms:intervals.filter(i=>i.ms>=100),videoFps:fps,videoFrames:count,events:actions.map(item=>({seconds:Math.max(0,+(item.wall-first).toFixed(3)),name:item.name}))}
console.log(summary)
assert(duration>28&&duration<56)
for(const [i,k] of samples.entries())writeFileSync('.work/held-'+i+'.jpg',frames[k].jpeg)
const indices=[]
let selected=trim
for(let frame=0;frame<count;frame++){
  const stamp=first+frame/fps
  while(selected+1<frames.length&&frames[selected].t+frames[selected+1].t<=2*stamp)selected++
  indices.push(selected)
}
assert(selected>frames.length-10)
const errorsMs=indices.map((k,n)=>Math.abs(frames[k].t-first-n/fps)*1000)
const timing={uniqueImages:new Set(indices).size,maxSyncErrorMs:+Math.max(...errorsMs).toFixed(2)}
console.log(timing)
assert(timing.uniqueImages>count*.67)
assert(timing.maxSyncErrorMs<250)
// Keep the presentation times and the exact frame selection. This also
// documents still intervals when Chromium emits no new composited image.
const frameTimesMs=frames.slice(trim).map(frame=>+((frame.t-first)*1000).toFixed(3))
const sourceIndices=indices.map(i=>i-trim)
const proc=spawn(ffmpeg.path,['-loglevel','error','-y','-framerate',String(fps),'-f','image2pipe','-vcodec','mjpeg','-i','pipe:0',
  '-an','-vf','scale=in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p',
  '-c:v','libx264','-threads','4','-crf','15','-preset','veryfast','-colorspace','bt709','-color_primaries','bt709',
  '-color_trc','bt709','-movflags','+faststart','-metadata','title=ATELIER II — One gust, three hems',video],{windowsHide:true,stdio:['pipe','ignore','inherit']})
const done=once(proc,'exit')
for(const k of indices){
  // Sample the nearest captured frame without interpolation or retiming.
  if(!proc.stdin.write(frames[k].jpeg))await once(proc.stdin,'drain')
}
proc.stdin.end()
assert.equal((await done)[0],0)
const result=readFileSync(video)
const thermal=server.thermal.history.map(({ms,readings,paused})=>({seconds:+(ms*.001-first).toFixed(3),highestC:Math.max(...readings),paused}))
const report={...summary,...timing,grips,studyPeakMm:readings.map(Number),thermal,bytes:result.length,
  sha256:createHash('sha256').update(result).digest('hex'),frameTimesMs,sourceIndices}
writeFileSync(output+'/capture.json',JSON.stringify(report,null,2)+'\n')
console.log(video,report.bytes,'bytes')
