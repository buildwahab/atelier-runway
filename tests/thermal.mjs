import {thermalService,ThermalLatch} from '../tools/thermal.mjs'
import assert from 'node:assert/strict'
const latch=new ThermalLatch()
assert.deepEqual([50,74,75,74,68,67,72,65,68,68].map(n=>latch.sample(n)),
  [false,false,true,true,true,true,true,true,true,false])
const guard=thermalService()
try{
  const state=await guard.read()
  console.log('Monitor',state,'samples',guard.history)
  if(process.platform==='win32')assert(state.monitored)
}finally{guard.stop()}
