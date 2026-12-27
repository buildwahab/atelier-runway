import type {Studio} from './studio'
import type {Wardrobe} from './wardrobe'
import {live} from './materials'
import {Study} from './study'
import {Film} from './film'
import {clamp} from './geometry'

const el=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T
const button=(id:string)=>el<HTMLButtonElement>(id)
const toggle=(node:HTMLElement,on:boolean)=>node.setAttribute('aria-pressed',String(on))

export class Salon {
  readonly study:Study
  readonly film:Film
  private active=false
  private air=el('air')
  private range=el<HTMLInputElement>('force')
  private speed=el('airspeed')
  private gust=button('gust')
  private direction=el('heading')
  private menu=button('air-menu')
  private turns=Array.from(document.querySelectorAll<HTMLButtonElement>('[data-turn]'))
  private compare=Array.from(document.querySelectorAll<HTMLButtonElement>('.air-compare'))
  private blocked?:boolean
  private value=2.5
  private startFilm=false
  constructor(private studio:Studio,private w:Wardrobe,params:URLSearchParams){
    const {wind,turn}=w.runway
    this.study=new Study(studio,w)
    this.film=new Film(studio,w)
    const first=params.has('runway')||params.has('cinema')||(!params.has('still')&&!params.has('studio'))
    this.startFilm=params.has('cinema')&&!w.reduced
    if(w.reduced)this.value=0
    this.room(first,true)
    button('catwalk').onclick=()=>{if(w.walking)w.stopWalk();else w.walk()}
    button('runway-tab').onclick=()=>this.room(true)
    button('studio-tab').onclick=()=>this.room(false)
    this.range.oninput=()=>{
      this.value=+this.range.value
      this.wind()
    }
    this.gust.onclick=()=>{if(!w.changing)wind.gust()}
    button('reverse').onclick=()=>wind.direct(wind.heading+Math.PI)
    this.turns.forEach(b=>b.onclick=()=>{
      if(w.changing||w.walking)return
      const target=+b.dataset.turn!
      turn.to(!target&&!turn.destination?1:target)
      this.mark()
    })
    this.menu.onclick=()=>this.expand(!document.body.classList.contains('air-open'))
    button('air-close').onclick=()=>{this.expand(false);this.menu.focus()}
    this.compare.forEach(b=>b.onclick=()=>{
      if(w.changing)return
      this.expand(false)
      this.study.open()
    })
    document.addEventListener('pointerdown',e=>{
      if(!this.air.contains(e.target as Node)&&!this.menu.contains(e.target as Node))this.expand(false)
    },true)
    window.addEventListener('keydown',e=>{
      if(e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey||this.study.active||this.film.active||
        el<HTMLDialogElement>('drawer').open||!this.active)return
      if(e.key==='Escape'&&document.body.classList.contains('air-open')){
        e.preventDefault()
        this.expand(false)
      }
      if(e.key===' '&&(e.target===document.body||e.target===el('studio'))){
        e.preventDefault()
        if(!e.repeat)this.gust.click()
      }
    })
  }
  private expand(on:boolean){
    document.body.classList.toggle('air-open',on)
    this.menu.setAttribute('aria-expanded',String(on))
  }
  private mark(){
    const position=this.w.runway.turn.destination
    this.turns.forEach(b=>{
      if(+b.dataset.turn!)toggle(b,position===+b.dataset.turn!)
      else {
        b.textContent=position?'Front':'Turn'
        b.setAttribute('aria-label',position?'Face front':'Turn model')
      }
    })
  }
  private wind(){
    this.range.value=String(this.value)
    this.range.setAttribute('aria-valuetext',this.value.toFixed(1)+' metres per second')
    this.range.style.setProperty('--fill',100*this.value/Number(this.range.max)+'%')
    this.w.runway.wind.set(this.value)
  }
  motion(reduced:boolean){
    if(reduced){
      this.w.stopWalk()
      this.value=0
      this.wind()
      this.w.runway.wind.stop()
      this.w.runway.turn.to(0)
      this.mark()
    }
  }
  private room(on:boolean,first=false){
    if(!on)this.w.stopWalk()
    this.active=on
    document.body.classList.toggle('runway',on)
    toggle(button('runway-tab'),on)
    toggle(button('studio-tab'),!on)
    if(first||this.w.reduced)live.uSalon.value=on?1:0
    if(on)this.wind()
    else{
      this.w.runway.wind.stop()
      this.w.runway.turn.to(0)
    }
    this.expand(false)
    this.mark()
  }
  update(dt:number){
    const {wind}=this.w.runway
    if(this.startFilm&&!this.w.changing){
      this.startFilm=false
      this.film.play()
    }
    if(this.film.active){this.film.apply(dt);return}
    live.uSalon.value=clamp(live.uSalon.value+(this.active?1:-1)*dt*1.78)
    if(!this.active){this.blocked=undefined;return}
    const speed=wind.speed.toFixed(1)+' m/s'
    if(this.speed.textContent!==speed)this.speed.textContent=speed
    const count=wind.gusting?wind.phase:0
    this.gust.style.setProperty('--pulse',String(count))
    this.gust.setAttribute('aria-busy',String(wind.gusting))
    const {yaw}=this.studio
    const x=wind.x*Math.cos(yaw)-wind.z*Math.sin(yaw)
    const z=wind.x*Math.sin(yaw)+wind.z*Math.cos(yaw)
    this.direction.style.transform='rotate('+Math.atan2(.59*z,x)+'rad)'
    button('catwalk').textContent=this.w.walking?'Stop walk':'Catwalk'
    button('catwalk').disabled=this.w.changing||this.w.reduced||!this.active
    const blocked=this.w.changing
    if(blocked!==this.blocked){
      this.blocked=blocked
      this.air.inert=blocked
      button('watch').disabled=blocked
      this.compare.forEach(b=>b.disabled=blocked)
    }
  }
}
