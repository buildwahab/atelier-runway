import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {settledURL,launch} from './browser.mjs'

const b=await launch()
const sizes=[[320,568],[375,667],[390,844],[768,1024],[820,890],[844,390],[1133,744],[1024,768],[1280,800],[1366,768],[1440,900],[1920,1080]]
const out=process.env.OUT||'.work/results'
mkdirSync('.work/layout',{recursive:true})
mkdirSync(out,{recursive:true})
try{
  const p=await b.newPage({viewport:{width:1280,height:800},reducedMotion:'reduce'})
  const errors=[],conflicts=[],states=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await p.goto(settledURL('runway'))
  await p.waitForFunction(()=>window.ready&&document.getElementById('loading').hidden)
  const real=await p.evaluate(()=>document.body.dataset.thermal)
  if(process.platform==='win32')assert.equal(real,'monitored')
  const inspect=async (width,height,state)=>{
    const result=await p.evaluate(()=>{
      const rect=x=>x.getBoundingClientRect()
      const available=[...document.querySelectorAll('main button,main input,main #pull-help')].filter(x=>{
        const css=getComputedStyle(x)
        return x.offsetWidth>0&&css.visibility==='visible'&&!x.disabled
      })
      const bad=[]
      for(const b of available){
        const r=rect(b),id=b.id||b.getAttribute('aria-label')||b.textContent
        if(r.left<-.8||r.right>innerWidth+.8||r.top<-.8||r.bottom>innerHeight+.8)bad.push('outside '+id)
        const at=document.elementFromPoint(r.x+r.width*.5,r.y+r.height*.5)
        if(b.id!=='pull-help'&&!b.contains(at)&&!document.body.classList.contains('air-open'))bad.push('obstructed '+id)
        if(document.body.classList.contains('air-open')&&!b.closest('#air'))continue
        for(const b2 of available){
          if(b===b2||document.body.classList.contains('air-open')&&!b2.closest('#air'))continue
          const q=rect(b2)
          if(Math.min(q.right,r.right)-Math.max(q.left,r.left)>1.4&&Math.min(q.bottom,r.bottom)-Math.max(q.top,r.top)>1.4)bad.push('overlap '+id)
        }
      }
      return {buttons:available.length,bad}
    })
    states.push({width,height,state,...result})
    if(result.bad.length)conflicts.push(states.at(-1))
    if(state==='full'||state==='menu'||[320,844,1133,1366].includes(width)&&state==='hem')await p.screenshot({path:'.work/layout/'+width+'-'+state+'.png'})
  }
  for(const [width,height] of sizes){
    await p.setViewportSize({width,height})
    await p.waitForFunction(()=>window.studio.width===innerWidth)
    await p.keyboard.press('r')
    await p.keyboard.press('2')
    await p.waitForTimeout(86)
    await inspect(width,height,'full')
    if(await p.locator('#air-menu').isVisible()){
      await p.click('#air-menu')
      await p.waitForTimeout(75)
      await inspect(width,height,'menu')
      await p.click('#air-close')
    }
    await p.keyboard.press('d')
    await p.waitForTimeout(71)
    await inspect(width,height,'hem')
  }
  console.log('Layouts',states.length,'conflicts',JSON.stringify(conflicts))
  writeFileSync(out+'/responsive.json',JSON.stringify({states,errors},null,2))
  assert.deepEqual(conflicts,[])
  assert.deepEqual(errors,[])
}finally{await b.close()}
