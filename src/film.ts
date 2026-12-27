import type {Studio} from './studio'
import type {Wardrobe} from './wardrobe'
import {curve,mix,smooth} from './geometry'
import {icon} from './glyphs'

const get=(id:string)=>document.getElementById(id)!
const length=14.6
// A live camera cue for the current fabric. Only the camera, turntable and
// fan are choreographed. All hem and fold motion still comes from XPBD.
export class Film {
  private element=get('film')
  private bar=this.element.querySelector<HTMLElement>('.progress b')!
  private time=0
  private lastWind=0
  private lastAngle=0
  private lastTurn=0
  private start:number[]=[]
  private lens:number[][]=[]
  private offsetYaw=0
  paused=false
  get active(){return !this.element.hidden}
  constructor(private studio:Studio,private w:Wardrobe){
    get('watch').onclick=()=>this.play()
    get('stop-film').onclick=()=>this.end()
    get('pause-film').onclick=()=>this.pause(!this.paused)
    window.addEventListener('keydown',e=>{
      if(!this.active)return
      if(e.key==='Escape'){e.preventDefault();this.end()}
      if(e.key===' '&&e.target===document.body){e.preventDefault();this.pause(!this.paused)}
      if(e.key==='Tab'){
        e.preventDefault()
        get(document.activeElement===get('stop-film')?'pause-film':'stop-film').focus()
      }
    })
    window.addEventListener('resize',()=>{if(this.active)this.setup()})
  }
  private setup(){
    const w=this.w,s=this.studio
    const compact=s.width/s.height<.83
    const wool=w.current===1,denim=w.current===2
    const full=compact?Math.max(2.36,1.37*s.height/s.width):2.22
    const width=wool?1.06:denim?.91:1.82
    const detail=compact?1.12:Math.min(1.49,Math.max(wool?.767:denim?.85:1,width*s.height/s.width))
    const hem=wool?.795:denim?.32:w.current===3?.49:.258
    const bodice=compact?1.394:1.477
    // Time, azimuth, field height, target height, pitch, lateral frame shift,
    // and depth of the point of interest. Keep the horizon low on the train.
    const edge=compact?0:.095
    // Leave the downwind side of the train room to unfurl on the return gust.
    const follow=w.current===0?edge*1.03:edge*.35
    this.lens=[
      [0,.18,full,.89,.048,0,.015],
      [1.7,.06,full*.992,.898,.042,.01,.026],
      [3.6,-.31,full*.983,.883,.018,edge*.44,.018],
      [6.2,-.18,detail,hem+.026,.048,follow,.131],
      [8.15,.18,detail*1.03,hem,.032,follow*.73,.096],
      [10.7,.46,compact?1.04:.866,bodice,.065,edge*.54,.066],
      [12.1,.27,compact?1.11:.938,bodice-.024,.045,edge*.34,.058],
      [14.2,.087,full,.895,.034,0,.026],
      [length,.074,full,.896,.036,0,.026]
    ]
  }
  play(){
    const w=this.w,s=this.studio
    if(w.changing||this.active)return
    w.stopWalk();w.controls.cancel()
    w.controls.brushActive=false
    const {turn,wind}=w.runway
    this.lastWind=wind.setpoint
    this.lastAngle=wind.heading
    this.lastTurn=turn.destination
    wind.stop();wind.direct(0);wind.set(1.4)
    turn.to(-.72)
    this.offsetYaw=Math.PI*2*Math.round((s.yaw-.18)/(Math.PI*2))
    this.start=[0,s.yaw-this.offsetYaw,s.framing,s.aim,s.tilt,s.offset,s.targetZ]
    this.setup()
    this.time=0
    this.element.hidden=false
    this.pause(false)
    get('film-name').textContent=get('name').textContent
    get('film-look').textContent='Runway     /     0'+(w.current+1)
    get('interface').inert=true
    get('studio').inert=true
    document.body.classList.add('filming')
    get('pause-film').focus({preventScroll:true})
  }
  private pause(on:boolean){
    this.paused=on
    const button=get('pause-film')
    button.setAttribute('aria-label',on?'Resume film':'Pause film')
    button.innerHTML=icon(on?'play':'pause')
  }
  apply(dt:number){
    const t=this.time+dt,from=this.time
    this.time=t
    const s=this.studio,{turn,wind}=this.w.runway
    const cue=(at:number)=>t>=at&&from<at
    if(cue(.8))wind.gust()
    if(cue(3.42)){turn.to(.73);wind.direct(Math.PI)}
    if(cue(5.75))wind.gust()
    if(cue(8.83)){turn.to(.1);wind.direct(.14)}
    if(cue(11.5)){turn.to(-.31);wind.gust()}
    const blend=smooth(0,1.42,t)
    const value=(j:number)=>mix(this.start[j],curve(this.lens,t,j),blend)
    s.yaw=value(1)+this.offsetYaw;s.framing=value(2);s.aim=value(3)
    s.tilt=value(4);s.offset=value(5);s.targetZ=value(6)
    this.bar.style.transform='scaleX('+Math.min(1,t/length)+')'
    get('film-speed').textContent=wind.speed.toFixed(1)+' m/s'
    this.element.style.setProperty('--title',String(smooth(.05,1.02,t)*(1-smooth(3.65,4.8,t))))
    if(t>=length)this.end()
  }
  end(){
    const {wind,turn}=this.w.runway
    wind.stop()
    wind.direct(this.lastAngle)
    wind.set(this.lastWind)
    turn.to(this.lastTurn)
    this.element.hidden=true
    this.paused=false
    get('interface').inert=false
    get('studio').inert=false
    this.w.controls.brushActive=true
    this.w.controls.home()
    document.body.classList.remove('filming')
    get('watch').focus({preventScroll:true})
  }
}
