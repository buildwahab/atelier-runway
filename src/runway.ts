import {Turn} from './turn'
import {Wind,Hz} from './wind'
import type {Look} from './couture'

const dt=1/Hz
// One simulation clock drives the stage and the clothes. A three-up test
// passes three looks here so every proxy sees the same wind on the same tick.
export class Runway {
  readonly turn=new Turn()
  readonly wind=new Wind()
  ticks=0
  private carry=0
  update(seconds:number,looks:Look[],rimOnly=false){
    let hold=false
    for(const look of looks)for(const cloth of look.cloths){
      if(cloth.holding)hold=true
      if(!cloth.options.fitted)cloth.attach(this.turn)
    }
    this.carry+=Math.min(seconds,dt*6)
    while(this.carry>=dt-1e-10){
      this.ticks++
      if(!hold)this.turn.advance(dt)
      this.wind.advance(dt)
      for(const look of looks)for(const cloth of look.cloths){
        if(!cloth.options.fitted)cloth.tick(this.wind)
      }
      this.carry-=dt
    }
    for(const look of looks)for(const cloth of look.cloths){
      if(cloth.options.fitted)cloth.update(seconds)
      cloth.project(rimOnly)
    }
  }
}
