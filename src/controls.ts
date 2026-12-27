import {Mesh,Plane,Raycaster,Vector2,Vector3} from 'three'
import {pickSurface} from './picking'
import type {Studio} from './studio'
import type {Cloth} from './cloth'
import type {Turn} from './turn'
import type {Wind} from './wind'
import type {Panel} from './couture'
import {clamp,mix,smooth,V} from './geometry'

export type Framing='full'|'hem'|'portrait'|'detail'
type Drag={id:number,last:Vector2,style:'orbit'|'pull'|'pan',cloth?:Cloth}
export class Controls {
  private ray=new Raycaster()
  private plane=new Plane()
  private down=new Vector3()
  private normal=new Vector3()
  private drag?:Drag
  private touch=new Map<number,Vector2>()
  private pinch=0
  private last?:Vector2
  private hover?:{p:Vector2,id:number}
  private previous=0
  private canvas:HTMLCanvasElement
  private pointer?:HTMLElement
  private focusOffset=0
  private styleIndex=0
  private yaw=.24
  private tilt=.026
  private aim=.902
  private frame=2.07
  private center=.026
  private panning=0
  private resetVelocity=0
  private velocity=0
  private focus:Framing='full'
  private free=false
  private reduction=false
  private entrance=0
  private train:Float32Array
  private limits={height:0,offset:0,aim:0}
  onfocus:(mode:Framing|'free')=>void=()=>{}
  oninteract:(kind:string)=>void=()=>{}
  brushActive=true
  constructor(private studio:Studio,public cloths:Cloth[],train:Panel,private pose:Turn,private wind:Wind){
    const positions=train.object.geometry.attributes.position
    this.train=new Float32Array(positions.array.slice(-3*(train.columns+1)))
    this.canvas=studio.renderer.domElement
    this.pointer=document.querySelector<HTMLElement>('#pointer')??undefined
    const c=this.canvas
    c.style.touchAction='none'
    c.addEventListener('pointerdown',this.start)
    c.addEventListener('pointermove',this.move)
    c.addEventListener('pointerup',this.end)
    c.addEventListener('pointercancel',this.end)
    c.addEventListener('lostpointercapture',this.end)
    c.addEventListener('pointerleave',()=>{if(!this.drag)this.clearHover()})
    c.addEventListener('contextmenu',e=>e.preventDefault())
    c.addEventListener('wheel',this.wheel,{passive:false})
    window.addEventListener('blur',()=>this.cancel())
    this.home(true)
  }
  get compact(){
    const {width:w,height:h}=this.studio
    return w/h<=.9||(w<=670&&w<=h)
  }
  private get centerY(){
    return this.compact?.903-this.fullHeight*clamp(.068+12/this.studio.height,.074,.092):.903
  }
  get fullHeight(){
    const aspect=this.studio.width/this.studio.height
    if(this.compact)return Math.max(1.91/(.81-Math.max(139,this.studio.height*.186)/this.studio.height),1.247/aspect)
    if(aspect<1.3)return Math.max(2.10,2.31/aspect)
    return 2.124
  }
  // Fit the asymmetric train at a new viewing angle. Work in the horizontal
  // camera basis and retain the perspective division for each boundary point.
  // Use the relaxed hem so a hand lifting fabric never pushes the camera away.
  private frameTrain(){
    const {width,height,camera}=this.studio
    const aspect=width/height, aperture=2*Math.tan(camera.fov*Math.PI/360)
    const pitch=Math.max(this.tilt,Math.asin((.06-this.aim)*aperture/this.frame))
    const yaw=this.yaw-this.pose.angles.x
    const s=Math.sin(yaw),c=Math.cos(yaw),up=Math.sin(pitch),fwd=Math.cos(pitch)
    const bottom=this.compact?Math.min(.259,.438-126/height):.476
    let requirement=this.frame,near=0,left=0,right=0
    const a=this.train
    for(let i=0;i<a.length;i+=3){
      const x=a[i],y=a[i+1]-this.aim,z=a[i+2]-this.center
      const distance=x*s+z*c,across=x*c-z*s
      const depth=aperture*(distance*fwd+y*up)
      requirement=Math.max(requirement,(distance*up-y*fwd)/Math.max(.12,bottom)+depth)
      near=Math.max(near,depth)
      left=Math.min(left,across)
      right=Math.max(right,across)
    }
    // On narrow screens reserve space for the windward turn before the
    // trailing edge leaves the picture. The free-stream heading (world
    // space, independent of body pose) sets a smooth lens allowance.
    // A hand pulling the train has no effect on the camera.
    if(aspect<.72&&this.wind.speed>1.7){
      const allowance=.216*smooth(1.7,5.45,this.wind.speed)
      const horizontal=allowance*(this.wind.x*Math.cos(this.yaw)-this.wind.z*Math.sin(this.yaw))
      near+=aperture*allowance*Math.max(0,this.wind.x*Math.sin(this.yaw)+this.wind.z*Math.cos(this.yaw))
      left+=Math.min(0,horizontal)
      right+=Math.max(0,horizontal)
    }
    // Share the vertical correction between a small reframe and a dolly.
    const extra=requirement-this.frame
    const limit=this.limits
    limit.aim=this.aim-.49*extra*bottom
    const front=near+aperture*(this.aim-limit.aim)*up
    limit.height=Math.max(this.frame+.59*extra,(right-left)/(.948*aspect)+front)
    const span=aspect*(limit.height-front)
    limit.offset=clamp(this.focusOffset,-.474-left/span,.474-right/span)
    return limit
  }
  garment(index:number){
    this.styleIndex=index
    if(!this.free&&this.focus==='hem')this.select('hem')
  }
  resize(){
    if(!this.free)this.select(this.focus,true)
    else this.onfocus('free')
  }
  reduce(on:boolean){this.reduction=on}
  introduce(){
    if(this.reduction)return
    this.studio.yaw=this.yaw-.52
    this.studio.framing=this.frame*1.085
    this.entrance=2.16
  }
  home(immediate=false){
    this.select('full',immediate)
  }
  turn(direction:number){
    this.velocity=0
    this.yaw+=direction
  }
  select(frame:Framing,immediate=false){
    this.cancel()
    this.free=false
    this.focus=frame
    this.onfocus(frame)
    this.velocity=0
    this.panning=0
    this.focusOffset=0
    const aspect=this.studio.width/this.studio.height
    const reduce=Math.min(1,aspect/.9)
    switch(frame){
      case 'portrait':
        this.frame=Math.max(.608,.33/aspect)
        this.aim=1.57-.016*(1-reduce)
        this.center=.079
        this.tilt=.021
        this.yaw=.22
        break
      case 'hem':
        this.frame=Math.max(1.078,.731/aspect)
        this.aim=this.styleIndex===1?.84:this.compact?.34:.359
        this.center=this.styleIndex===0?.14:.085
        this.tilt=.063
        this.yaw=.132
        this.focusOffset=this.styleIndex===0?.023:0
        break
      case 'detail':
        this.frame=Math.max(.84,.57/aspect)
        this.aim=1.121
        this.center=.058
        this.tilt=.091
        this.yaw=-.39
        break
      case 'full':
        this.frame=this.fullHeight
        this.focusOffset=this.compact?.027:0
        this.aim=this.centerY
        this.center=.018
        this.tilt=.022
        this.yaw=.175
        break
    }
    const t=Math.PI*2
    this.yaw+=t*Math.round((this.studio.yaw-this.yaw)/t)
    if(immediate)this.update(1,true)
  }
  private changeFocus(){
    if(!this.free){this.free=true;this.onfocus('free')}
  }
  private zoom(factor:number,mouseY:number){
    this.entrance=0
    const height=this.frame
    this.frame=clamp(height*factor,.307,this.fullHeight*1.165)
    this.aim=clamp(this.aim+(height-this.frame)*(.5-mouseY/this.studio.height),.2,1.686)
    const reset=smooth(this.fullHeight*.77,this.fullHeight,this.frame)
    this.aim=mix(this.aim,this.centerY,reset)
    this.center=mix(this.center,.018,reset)
    this.focusOffset=this.compact?.027*reset:0
    this.panning*=1-reset
    if(reset>.99){this.free=false;this.focus='full';this.onfocus('full');return}
    this.changeFocus()
  }
  zoomIn(delta:number) {this.zoom(Math.exp(delta*.229),this.studio.height*.428)}
  private wheel=(e:WheelEvent)=>{
    e.preventDefault()
    if(!this.drag)this.zoom(Math.exp(clamp(e.deltaY*(e.deltaMode===1?.024:.0013),-.36,.36)),e.clientY)
  }
  private rayThrough(p:Vector2) {
    this.ray.setFromCamera(new Vector2(2*p.x/this.studio.width-1,1-2*p.y/this.studio.height),this.studio.camera)
    return this.ray.ray
  }
  private pick(p:Vector2){
    const ray=this.rayThrough(p)
    if(!this.pose.neutral){
      // The CPU geometry is in the coordinates of the garment patterns.
      // Intersect a local tangent slice, then refine at the actual hit height.
      const origin=ray.origin.clone(),dir=ray.direction.clone()
      const distance=-(origin.x*dir.x+origin.z*dir.z)/(dir.x*dir.x+dir.z*dir.z)
      let h=origin.y+distance*dir.y
      for(let n=0;n<3;n++){
        this.pose.point(ray.origin.copy(origin),true,h)
        this.pose.point(ray.direction.copy(dir),true,h,true).normalize()
        const hit=this.pickLocal()
        if(!hit)return
        if(Math.abs(hit.point.y-h)<.0005||n===2){
          if(hit.cloth.worldSpace)this.pose.point(hit.point)
          return hit
        }
        h=hit.point.y
      }
      return
    }
    return this.pickLocal()
  }
  private pickLocal(){
    let best:{distance:number,point:Vector3,cloth:Cloth}|undefined
    for(const cloth of this.cloths){
      const hit=pickSurface(cloth.panel.object,this.ray.ray)
      if(hit&&(!best||hit.distance<best.distance))best={distance:hit.distance,point:hit.point,cloth}
    }
    const body=this.studio.actor.children[0]
    if(best&&body instanceof Mesh){
      const cover=pickSurface(body,this.ray.ray)
      if(cover&&cover.distance<best.distance-.002)return
    }
    return best
  }
  private start=(e:PointerEvent)=>{
    if(this.touch.size>1||e.button>2)return
    this.entrance=0
    const last=new Vector2(e.clientX,e.clientY)
    this.touch.set(e.pointerId,last.clone())
    this.canvas.setPointerCapture(e.pointerId)
    this.velocity=0
    this.hover=undefined
    if(this.touch.size===2){
      this.release()
      const [a,b]=this.touch.values()
      this.pinch=a.distanceTo(b)
      this.drag=undefined
      return
    }
    const style=e.button===1||e.shiftKey?'pan':'orbit'
    this.drag={id:e.pointerId,last,style}
    if(this.brushActive&&!e.shiftKey&&!e.altKey&&e.button===0){
      const hit=this.pick(last)
      if(hit&&hit.cloth.hold(hit.point)){
        this.drag.style='pull';this.drag.cloth=hit.cloth
        this.studio.camera.getWorldDirection(this.normal).negate()
        this.down.copy(hit.point)
        if(!hit.cloth.worldSpace)this.pose.point(this.down)
        this.plane.setFromNormalAndCoplanarPoint(this.normal,this.down)
      }
    }
    this.oninteract(this.drag.style)
    if(e.pointerType!=='touch')this.setHint(last,this.drag.style==='pull',true)
  }
  private move=(e:PointerEvent)=>{
    const v=new Vector2(e.clientX,e.clientY)
    this.touch.get(e.pointerId)?.copy(v)
    if(this.touch.size===2){
      const [a,b]=this.touch.values(),span=a.distanceTo(b)
      if(span>5&&this.pinch>5)this.zoom(this.pinch/span,(a.y+b.y)/2)
      this.pinch=span
      return
    }
    if(!this.drag){
      if(e.pointerType!=='touch')this.hover={p:v,id:e.pointerId}
      return
    }
    if(e.pointerId!==this.drag.id)return
    const {last,style,cloth}=this.drag
    const dx=v.x-last.x,dy=v.y-last.y
    if(style==='pull'&&cloth){
      const point=this.rayThrough(v).intersectPlane(this.plane,new V())
      if(point){
        point.sub(this.down)
        if(cloth.worldSpace)cloth.move(point,this.normal)
        else cloth.move(this.pose.point(point,true,this.down.y,true),
          this.pose.point(this.normal.clone(),true,this.down.y,true))
      }
    }else if(style==='pan'){
      this.aim=clamp(this.aim+dy*this.frame/this.studio.height,.16,1.701)
      this.panning=clamp(this.panning+dx/this.studio.width,-.31,.31)
      this.changeFocus()
    }else{
      const d=-dx*4.2/Math.min(this.studio.width,1000)
      this.yaw+=d
      this.tilt=clamp(this.tilt+dy*.0032,-.226,.37)
      this.velocity=clamp(d,-.084,.084)
      this.resetVelocity=performance.now()
    }
    last.copy(v)
    if(e.pointerType!=='touch')this.setHint(v,style==='pull',true)
  }
  private end=(e:PointerEvent)=>{
    if(!this.touch.delete(e.pointerId))return
    if(this.touch.size===0){
      if(performance.now()-this.resetVelocity>72)this.velocity=0
      const pulled=this.drag?.style==='pull'
      this.release()
      this.drag=undefined;this.last=undefined
      // Let the ring fade while the hem recoils. Resume picking at the next
      // real pointer move, when the cloth can be in a different place.
      if(!pulled&&e.pointerType!=='touch')this.hover={p:new Vector2(e.clientX,e.clientY),id:e.pointerId}
    }
  }
  private release(){
    this.drag?.cloth?.release()
    this.clearHover()
  }
  cancel(){
    this.release()
    this.touch.clear();this.drag=undefined;this.velocity=0;this.pinch=0;this.entrance=0
  }
  private clearHover(){
    this.pointer?.classList.remove('on','pull')
    this.last=undefined;this.hover=undefined
    this.canvas.style.cursor='grab'
  }
  private setHint(p:Vector2,over:boolean,held:boolean) {
    const el=this.pointer
    this.canvas.style.cursor=over&&el?'none':held?'grabbing':'grab'
    if(el){
      el.style.transform='translate3d('+p.x+'px,'+p.y+'px,0)'
      el.classList.toggle('on',over)
      el.classList.toggle('pull',held)
    }
  }
  update(seconds:number,instant=false){
    if(!this.drag&&Math.abs(this.velocity)>.0001&&!this.reduction){
      this.yaw+=this.velocity*seconds*37
      this.velocity*=Math.exp(-seconds*7.9)
    }
    const s=this.studio
    let k=(instant||this.reduction)?1:1-Math.exp(-(this.drag?17:8)*seconds)
    if(this.entrance){
      const remaining=Math.max(0,this.entrance-seconds)
      k=1-(remaining/this.entrance)**2
      this.entrance=remaining
    }
    s.yaw=mix(s.yaw,this.yaw,k)
    s.tilt=mix(s.tilt,this.tilt,k)
    const fit=!this.free&&this.focus==='full'&&this.styleIndex===0?this.frameTrain():null
    s.aim=mix(s.aim,fit?.aim??this.aim,k)
    s.targetZ=mix(s.targetZ,this.center,k)
    s.framing=mix(s.framing,fit?.height??this.frame,k)
    s.offset=mix(s.offset,(fit?.offset??this.focusOffset)+this.panning,k)
    if(!this.drag&&this.hover){
      const {p}=this.hover
      const hit=this.brushActive?this.pick(p):undefined
      this.setHint(p,!!hit&&hit.cloth.canHold(hit.point),false)
      const time=performance.now()
      if(hit&&this.last&&time-this.previous<130){
        const q=this.studio.camera.quaternion
        const diff=new V(p.x-this.last.x,this.last.y-p.y,0).multiplyScalar(s.framing/s.height).applyQuaternion(q)
        if(!hit.cloth.worldSpace)this.pose.point(diff,true,hit.point.y,true)
        hit.cloth.brush(hit.point,diff)
      }
      this.hover=undefined;this.last=p;this.previous=time
    }
  }
}
