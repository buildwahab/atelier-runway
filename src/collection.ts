import {BufferAttribute,Float32BufferAttribute} from 'three'
import {smooth} from './geometry'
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

// Only the fitted jacket sleeves use arm weights. Free skirts continue to
// use the leg-cage field, never a spatial shoulder/elbow warp.
export function weightSleeves(looks:Look[]){
  for(const look of looks)for(const panel of look.panels){
    if(!panel.object.name.includes('wool sleeve'))continue
    const side=panel.rest[0]>0?1:0,base=1+3*side,elbow=side?1.184:1.165,wrist=side?.955:.930
    for(const [obj,rest] of [[panel.object,panel.rest] as const,...panel.seams.map(s=>[s.object,s.rest] as const)]){
      const n=rest.length/3,indices=new Uint8Array(n*4),weights=new Float32Array(n*4)
      for(let i=0;i<n;i++){
        const y=rest[3*i+1],arm=1-smooth(1.41,1.53,y),lower=1-smooth(elbow-.085,elbow+.085,y),hand=1-smooth(wrist-.036,wrist+.036,y)
        indices.set([0,base,base+1,base+2],4*i);weights.set([1-arm,arm*(1-lower),arm*lower*(1-hand),arm*lower*hand],4*i)
      }
      obj.geometry.setAttribute('jointIds',new BufferAttribute(indices,4));obj.geometry.setAttribute('jointWeights',new Float32BufferAttribute(weights,4))
    }
  }
}

export function markCollisionGuards(looks:Look[]){
  for(const look of looks)for(const cloth of look.cloths){
    if(cloth.options.fitted)continue
    const id=cloth.options.limb===undefined?1:cloth.options.limb===0?2:cloth.options.limb===1?3:0
    if(!id)continue
    // Guard is continuous across the fitted/free seam, instead of expanding
    // the first free row independently of its sewn yoke or waistband.
    const {panel}=cloth
    const objects=[{object:panel.object,coords:undefined as Float32Array|undefined},...panel.seams]
    for(const {object:obj,coords} of objects){
      const n=obj.geometry.getAttribute('position').count
      const weight=new Float32Array(n)
      for(let i=0;i<n;i++){
        const v=coords?coords[2*i+1]:Math.floor(i/(panel.columns+1))/panel.rows
        weight[i]=id===1?smooth(.025,.18,v):smooth(.018,.23,v)
      }
      obj.geometry.setAttribute('clothGuard',new BufferAttribute(new Uint8Array(n).fill(id),1))
      obj.geometry.setAttribute('guardWeight',new BufferAttribute(weight,1))
    }
  }
}
