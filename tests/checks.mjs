import {execFileSync} from 'node:child_process'
import {mkdirSync,writeFileSync} from 'node:fs'
const results=[]
function check(name,...args){
  console.log(name,args.join(' '))
  const out=execFileSync(process.execPath,['--import','tsx','tests/'+name+'.ts',...args],{encoding:'utf8',windowsHide:true})
  results.push([name,...args].join(' ')+'\n'+out.trim()+'\n')
  console.log(out.trim().split('\n').at(-1))
}
for(const name of ['silk','wool','denim']){
  check('intersections',name)
  check('physics',name)
}
check('cut','raw')
check('cut')
check('footwear')
check('picking')
check('stress')
if(process.env.OUT){
  mkdirSync(process.env.OUT,{recursive:true})
  writeFileSync(process.env.OUT+'/physics.txt',results.join('\n'))
}
console.log('Raw geometry, pinned anchors, XPBD pulls, releases, lapels and boots passed.')
if(process.argv.includes('--extra')){
  const base=results.length
  for(const seed of [14736,252,660,28888])check('stress',String(seed))
  if(process.env.OUT)writeFileSync(process.env.OUT+'/reversals.txt',results.slice(base).join('\n'))
}
