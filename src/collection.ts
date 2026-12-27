import {createDenim} from './denim'
import {createSilk} from './silk'
import {createWool} from './wool'
import type {Look} from './couture'

export const cuts=[createSilk,createWool,createDenim]

export function applyFit(looks:Look[],data:ArrayBuffer) {
  const typed=new Float32Array(data)
  let offset=0
  for(const look of looks)for(const cloth of look.cloths){
    const n=cloth.initial.length
    cloth.restore(typed.subarray(offset,offset+n))
    offset+=n
  }
  if(offset!==typed.length)throw Error('Bad fit data')
}
