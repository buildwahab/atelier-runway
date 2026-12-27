import {settledURL,launch} from './browser.mjs'
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
mkdirSync('.work/looks',{recursive:true})
const url=settledURL()
const b=await launch()
try{
  const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2,reducedMotion:'reduce'})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())})
  await p.goto(url)
  await p.waitForFunction(()=>window.ready,null,{timeout:24000})
  assert(await p.evaluate(()=>window.wardrobe.reduced))
  const c=await p.context().newCDPSession(p)
  const touch=async (type,...coords)=>{
    const touchPoints=coords.map(([x,y],id)=>({x,y,id}))
    await c.send('Input.dispatchTouchEvent',{type,touchPoints})
    await p.waitForTimeout(29)
  }
  const view=name=>p.locator('[data-view="'+name+'"]').tap()
  const snap=name=>p.screenshot({path:'.work/looks/phone-'+name+'.png',scale:'css'})
  await snap('initial')
  await view('hem')
  await p.waitForTimeout(130)
  const start=await p.evaluate(()=>{
    const cloth=window.look.cloths[0],arr=cloth.panel.object.geometry.attributes.position.array
    window.start=arr.slice()
    return window.studio.framing
  })
  const moved=()=>p.evaluate(()=>{
    const cloth=window.look.cloths[0],p=cloth.panel.object.geometry.attributes.position.array
    let max=0
    for(let i=0;i<p.length;i+=3)max=Math.max(max,Math.hypot(p[i]-window.start[i],p[i+1]-window.start[i+1],p[i+2]-window.start[i+2]))
    return {mm:Math.round(max*1000),held:cloth.holding}
  })
  await touch('touchStart',[193,491])
  for(let i=1;i<=8;i++)await touch('touchMove',[193+11*i,491-7*i])
  await p.waitForTimeout(170)
  const bend=await moved()
  console.log('Finger drag',bend)
  assert(bend.held&&bend.mm>90)
  await snap('lift')
  await touch('touchEnd')
  await p.waitForTimeout(1750)
  const rest=await moved()
  assert(!rest.held&&rest.mm<13)
  console.log('Released',rest)
  await touch('touchStart',[74,416],[312,429])
  await touch('touchMove',[44,416],[351,429])
  await touch('touchEnd')
  const pinch=await p.evaluate(()=>window.studio.framing)
  console.log('Pinch',start,pinch)
  assert(pinch<start*.9)
  await view('full')
  await p.waitForTimeout(90)
  await touch('touchStart',[32,300])
  await touch('touchMove',[89,309])
  await touch('touchEnd')
  assert(Math.abs(await p.evaluate(()=>window.studio.yaw)-.175)>.3)
  await view('full')
  for(const [i,name] of ['Sillage','Contour','Rivet'].entries()){
    await p.locator('#rail button').nth(i).tap()
    await p.waitForTimeout(135)
    assert.equal(await p.locator('#name').innerText(),name)
    assert(await p.evaluate(i=>window.wardrobe.current===i&&!window.wardrobe.changing&&window.look.group.visible,i))
    await snap(name)
    await p.locator('#notes').tap()
    assert.equal(await p.locator('#subject').innerText(),name)
    if(i===1){
      const pose=()=>p.evaluate(()=>[window.wardrobe.current,window.studio.framing,window.studio.yaw])
      const prior=await pose()
      await snap('notes')
      await p.locator('#drawer .compare').tap()
      const embedded=p.frameLocator('#study iframe')
      await embedded.locator('[data-phase=rest]').tap()
      assert.equal(await embedded.locator('img[data-stage=rest]:visible').count(),3)
      await embedded.locator('[data-phase=held]').tap()
      await snap('study')
      await p.locator('#return-notes').tap()
      assert.deepEqual(await pose(),prior)
    }
    await p.locator('#close').tap()
  }
  await view('portrait')
  await p.waitForFunction(()=>window.studio.framing<.8&&window.studio.aim>1.51)
  await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
  await snap('portrait')
  await view('full')
  await p.locator('#guide').tap()
  assert((await p.locator('#content').innerText()).includes('Pinch'))
  await p.locator('#close').tap()
  await p.locator('#preferences').tap()
  await p.getByText('Light',{exact:true}).tap()
  await p.getByText('30 fps',{exact:true}).tap()
  await p.locator('#close').tap()
  await p.reload()
  await p.waitForFunction(()=>window.ready)
  assert.deepEqual(await p.evaluate(()=>[window.studio.quality,window.wardrobe.motes.object.geometry.instanceCount,window.wardrobe.reduced]),[0,13000,true])
  await p.locator('#runway-tab').tap()
  await p.locator('#air-menu').tap()
  await p.waitForTimeout(362)
  await p.locator('#reverse').tap()
  await p.locator('[data-turn="0"]').tap()
  await p.locator('#gust').tap()
  await p.waitForFunction(()=>window.wardrobe.runway.wind.speed>5.9)
  await snap('fan')
  await p.waitForFunction(()=>window.wardrobe.runway.turn.angles.x>.27)
  const gust=await p.evaluate(()=>{
    const {turn,wind}=window.wardrobe.runway
    return {yaw:turn.angles.x,direction:wind.x,travel:window.wardrobe.responses[0].peak}
  })
  assert(gust.direction<-.94&&gust.travel>85)
  await p.locator('#air .air-compare').tap()
  await p.waitForSelector('body.comparing')
  await p.waitForSelector('#again:enabled',{timeout:16000})
  assert(await p.evaluate(()=>window.salon.study.inWorker))
  await p.getByRole('button',{name:'Show wool peak'}).tap()
  await p.waitForFunction(()=>window.salon.study.index===window.salon.study.points[1])
  await snap('shared')
  const slider=await p.locator('#time').boundingBox()
  const a=slider.x+slider.width*.23,y=slider.y+slider.height*.5
  await touch('touchStart',[a,y])
  for(let i=1;i<=6;i++)await touch('touchMove',[a+i*slider.width*.09,y])
  await touch('touchEnd')
  await p.waitForFunction(()=>window.salon.study.index>80)
  const scrub=await p.evaluate(()=>window.salon.study.index)
  await p.locator('#end-study').tap()
  await p.waitForSelector('body.runway:not(.comparing)')
  assert.equal(await p.evaluate(()=>window.wardrobe.runway.turn.destination),1)
  await p.locator('#studio-tab').tap()
  console.log('Touch gust and scrub',gust,scrub)
  const sizes=[[320,568],[360,800],[430,932],[768,1024],[844,390],[1024,768],[1194,834]]
  for(const [width,height] of sizes){
    await p.setViewportSize({width,height})
    await p.locator('#rail button').nth(1).tap()
    await p.waitForTimeout(125)
    const bad=await p.evaluate(()=>{
      const all=Array.from(document.querySelectorAll('main button')).filter(b=>b.offsetWidth)
      const box=b=>b.getBoundingClientRect()
      return all.filter(b=>{
        const r=box(b)
        return r.left<-.4||r.top<-.4||r.right>innerWidth+.4||r.bottom>innerHeight+.4||all.some(o=>{
          if(o===b)return false
          const a=box(o)
          return Math.min(a.right,r.right)-Math.max(a.left,r.left)>1&&Math.min(a.bottom,r.bottom)-Math.max(a.top,r.top)>1
        })
      }).map(b=>b.id||b.textContent)
    })
    console.log(width,height,'control conflicts',bad)
    await snap('frame'+width)
    if(bad.length)errors.push([width,height,bad])
  }
  assert.deepEqual(errors,[])
  const out=process.env.OUT||'.work'
  mkdirSync(out,{recursive:true})
  writeFileSync(out+'/mobile.json',JSON.stringify({deviceScaleFactor:2,viewport:[390,844],bend,rest,zoom:{start,pinch},gust,scrub,sizes,errors},null,2)+'\n')
}finally{await b.close()}
