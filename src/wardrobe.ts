import {Studio} from './studio'
import type {Figure} from './body'
import {Controls} from './controls'
import {WardrobeSample, Motes} from './particles'
import {cuts,applyFit,weightSleeves,markCollisionGuards} from './collection'
import {live} from './materials'
import {clamp,smooth} from './geometry'
import type {Look} from './couture'
import {Runway} from './runway'
import {Response} from './response'
import {GaitCollisionHull} from './collision-hull'

export class Wardrobe{
  readonly looks:Look[]
  readonly samples:WardrobeSample[]
  readonly motes=new Motes()
  readonly controls:Controls
  readonly runway=new Runway()
  readonly reference:Pick<Figure,'sections'>&{fit:ArrayBuffer}
  readonly responses:Response[]
  current:number
  next:number
  queued?:number
  duration=3.42
  reduced=false
  elapsed=0
  private revealing=false
  private catwalk=false
  private hull:GaitCollisionHull
  private walkQuality?:number
  get walking(){return this.catwalk}
  onChange: (index:number)=>void=()=>{}
  onFinish: (index:number)=>void=()=>{}
  onProgress: (amount:number)=>void=()=>{}
  constructor(private studio:Studio,figure:Figure,fit:ArrayBuffer,initial=0){
    this.current=this.next=initial
    this.reference={sections:figure.sections,fit}
    this.looks=cuts.map(f=>f(figure.body))
    applyFit(this.looks,fit)
    weightSleeves(this.looks)
    markCollisionGuards(this.looks)
    this.hull=new GaitCollisionHull(figure.collision);live.uHull.value=this.hull.texture
    this.responses=this.looks.map(look=>new Response(look))
    this.samples=this.looks.map((look,index)=>{
      studio.actor.add(look.group)
      look.group.visible=index===initial
      return new WardrobeSample(look,index+1)
    })
    this.controls=new Controls(studio,this.looks[initial].cloths,this.looks[0].cloths[0].panel,this.runway.turn,this.runway.wind)
    this.runway.update(0,[this.look])
    this.controls.garment(initial)
    studio.scene.add(this.motes.object)
    studio.cove.uniforms.uTrain.value=initial===0?1:0
  }
  get changing(){return this.current!==this.next||this.revealing}
  async prepare(){
    // Compile all looks before the first gesture, including the instanced pass.
    this.motes.begin(this.samples[0],this.samples[1])
    this.looks.forEach(look=>look.group.visible=true)
    this.studio.place()
    await this.studio.renderer.compileAsync(this.studio.scene,this.studio.camera)
    this.looks.forEach((look,i)=>look.group.visible=i===this.current)
    this.motes.object.visible=false
  }
  reveal(){
    if(this.changing||this.reduced)return
    this.controls.cancel()
    this.controls.brushActive=false
    this.revealing=true
    this.elapsed=this.duration*.39
    const source=(this.current+this.looks.length-1)%this.looks.length
    this.controls.introduce()
    this.motes.begin(this.samples[this.current],this.samples[this.current])
    live.uTravel.value.set(source+1,this.current+1,.39)
    this.studio.cove.uniforms.uTrain.value=0
  }
  get selected(){return this.queued??this.next}
  get look(){return this.looks[this.current]}
  walk(){
    if(this.changing||this.catwalk||this.reduced)return false
    this.controls.cancel();this.controls.home(true);this.controls.brushActive=false
    if(this.studio.width/this.studio.height<.91&&this.studio.quality>0){this.walkQuality=this.studio.quality;this.studio.resize(this.studio.width,this.studio.height,0)}
    this.runway.turn.startWalk()
    this.hull.set(0);live.uGuard.value=0
    for(const c of this.look.cloths)c.restore()
    this.runway.update(0,[this.look])
    this.catwalk=true
    return true
  }
  stopWalk(){
    if(!this.catwalk)return
    this.catwalk=false;this.runway.turn.stopWalk();this.controls.brushActive=true;live.uGuard.value=0;this.restoreQuality()
    for(const c of this.look.cloths)c.restore()
    this.runway.update(0,[this.look]);live.uTurn.value.copy(this.runway.turn.angles);live.uFeet.value.set(0,0,0,0);live.uWalk.value.set(0,0,0,0);live.uRig.value.forEach(m=>m.identity())
  }
  private restoreQuality(){if(this.walkQuality!==undefined){this.studio.resize(this.studio.width,this.studio.height,this.walkQuality);this.walkQuality=undefined}}
  select(index:number){
    this.stopWalk()
    index=(index%this.looks.length+this.looks.length)%this.looks.length
    if(this.changing){this.queued=this.next===index?undefined:index;return}
    if(index===this.current)return
    this.next=index
    this.elapsed=0
    this.controls.cancel()
    this.controls.brushActive=false
    this.looks[index].group.visible=true
    this.controls.garment(index)
    this.onChange(index)
    if(this.reduced){this.finish();return}
    this.motes.begin(this.samples[this.current],this.samples[this.next])
    live.uTravel.value.set(this.current+1,index+1,0)
  }
  private finish(){
    if(!this.revealing)this.look.group.visible=false
    if(!this.revealing)for(const c of this.look.cloths)c.restore()
    this.revealing=false
    this.current=this.next
    this.look.group.visible=true
    this.controls.cloths=this.look.cloths
    this.runway.update(0,[this.look])
    this.controls.brushActive=true
    this.motes.object.visible=false
    live.uTravel.value.set(0,0,0)
    this.studio.cove.uniforms.uTrain.value=this.current===0?1:0
    this.onProgress(1)
    this.onFinish(this.current)
    const queued=this.queued
    this.queued=undefined
    if(queued!==undefined)this.select(queued)
  }
  update(dt:number){
    this.controls.update(dt)
    if(this.changing){
      this.elapsed+=dt
      const t=clamp(this.elapsed/this.duration)
      live.uTravel.value.z=t
      // Past the dissolve front the whole group is empty. Skip all of its
      // draw calls, including the contact and directional shadow passes.
      if(!this.revealing)this.look.group.visible=t<=.402
      this.looks[this.next].group.visible=t>=.598
      this.studio.cove.uniforms.uTrain.value=this.current===0&&!this.revealing?1-smooth(.012,.21,t):this.next===0?smooth(.815,1,t):0
      this.onProgress(t)
      if(t===1||this.reduced)this.finish()
    }else{
      this.runway.update(dt,[this.look])
      live.uTurn.value.copy(this.runway.turn.angles)
      live.uFeet.value.copy(this.runway.turn.gait.feet);live.uWalk.value.copy(this.runway.turn.gait.body);live.uRig.value.forEach((m,i)=>m.copy(this.runway.turn.gait.bones[i]))
      if(this.catwalk){if(this.runway.turn.gait.active){this.hull.set(this.runway.turn.gait.age);const f=this.runway.turn.gait.feet;live.uGuard.value=smooth(0,.008,Math.max(Math.abs(f.x),Math.abs(f.y),f.z,f.w))}else{this.catwalk=false;this.controls.brushActive=true;live.uGuard.value=0;this.restoreQuality()}}
      this.responses[this.current].read()
    }
  }
}
