import {createDenim} from './denim'
import {createSilk} from './silk'
import {createWool} from './wool'
import type {Look} from './couture'
import {createNocturne,createOpaline} from './evening'

export const originalCuts=[createSilk,createWool,createDenim]
export const cuts=[...originalCuts,createNocturne,createOpaline]

export function applyFit(looks:Look[],data:ArrayBuffer) {
  const typed=new Float32Array(data)
  let offset=0
  for(const look of looks)for(const cloth of look.cloths){
    const n=cloth.initial.length
    cloth.restore(typed.subarray(offset,offset+n))
    offset+=n
  }
  if(offset>typed.length||(looks.length===cuts.length&&offset!==typed.length))throw Error('Bad fit data')
}
