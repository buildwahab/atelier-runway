import {type BufferAttribute, type BufferGeometry, Vector3} from 'three'
import type {Panel} from './couture'
import type {Body} from './body'
import {clamp, smooth, V, weldEdge} from './geometry'
import type {Turn} from './turn'
import {Hz,type Wind} from './wind'
import {Separation} from './separation'
import {Gores} from './gores'

export type Fabric={
  density:number       // g/m²
  stretch:number       // XPBD compliances in normalised particle mass units
  bias:number
  bend:number
  damping:number       // velocity decay rate, /s
  memory:number        // distributed support from the cut and lining, /s²
  radius:number
  lift:number
  pull:number
  clearance:number
}
export const charmeuse:Fabric={
  density:82,stretch:2.7e-5,bias:2.1e-4,bend:1.9e-3,damping:5.2,
  memory:92,radius:.137,lift:.041,pull:.255,clearance:.004
}
export type Options={
  cols:number, rows:number, pin:(x:number,y:number,z:number,u:number,v:number)=>number
  fitted?:boolean, travel?:number, limb?:0|1|2|3, train?:boolean
}
const dt=1/Hz, dt2=dt*dt
const iterations=5
// Material directions at the original cut. A nearest-point projection alone
// can flip by 180 degrees when the grip crosses the centre of a thin hull.
// Keep each sample on its own side, with room for the fabric to slide.
function directions(p:Float32Array,body:Body){
  const out=new Float32Array(p.length)
  for(let i=0;i<p.length;i+=3){
    const y=p[i+1]
    const x=p[i]-body.at(y,0),z=p[i+2]-body.at(y,1)
    const r=Math.hypot(x,z)||1
    out[i]=x/r;out[i+2]=z/r
    out[i+1]=.67*Math.min(r,body.radius(y,Math.atan2(x,z)))
  }
  return out
}

// Tensor product cubic B-spline interpolation of proxy displacements. The
// detailed rest cut, hems, and seam geometry are never flattened to the cage.
class Binding {
  radii?:Float32Array
  ids:Int32Array
  weights:Float32Array
  pos:BufferAttribute
  count:number
  constructor(public geo:BufferGeometry, public rest:Float32Array, panel:Panel, cols:number,rows:number, coords?:Float32Array){
    this.pos=geo.getAttribute('position') as BufferAttribute
    this.count=this.pos.count
    // Keep conservative picking bounds for the entire range of motion.
    // Rendering never culls a moving panel. Only its ray query uses these.
    geo.computeBoundingBox()
    geo.boundingBox!.expandByScalar(.55)
    geo.computeBoundingSphere()
    geo.boundingSphere!.radius+=.55
    this.ids=new Int32Array(this.count*8)
    this.weights=new Float32Array(this.count*8)
    const axis=(i:number,value:number,n:number,horizontal:boolean)=>{
      const a=value*n,k=Math.floor(a),t=a-k,f=1-t
      for(let j=0;j<4;j++){
        const idx=k+j-1
        const ci=horizontal&&panel.closed?(idx+n)%n:clamp(idx,0,n)
        this.ids[i+j]=ci*3*(horizontal?1:cols+(panel.closed?0:1))
      }
      this.weights[i]=f*f*f/6
      this.weights[i+1]=(4-6*t*t+3*t*t*t)/6
      this.weights[i+2]=(4-6*f*f+3*f*f*f)/6
      this.weights[i+3]=t*t*t/6
    }
    for(let i=0;i<this.count;i++){
      const x=coords?coords[2*i]:(i%(panel.columns+1))/panel.columns
      const y=coords?coords[2*i+1]:Math.floor(i/(panel.columns+1))/panel.rows
      axis(8*i,x,cols,true);axis(8*i+4,y,rows,false)
    }
  }
  normals(){
    const p=this.pos.array,attr=this.geo.getAttribute('normal') as BufferAttribute
    const n=attr.array,index=this.geo.index!.array
    // In-place, area-weighted normals on the deformed triangle mesh.
    n.fill(0)
    for(let i=0;i<index.length;i+=3){
      const a=3*index[i],b=3*index[i+1],c=3*index[i+2]
      const ex=p[b]-p[a],ey=p[b+1]-p[a+1],ez=p[b+2]-p[a+2]
      const fx=p[c]-p[a],fy=p[c+1]-p[a+1],fz=p[c+2]-p[a+2]
      const x=ey*fz-ez*fy,y=ez*fx-ex*fz,z=ex*fy-ey*fx
      n[a]+=x;n[a+1]+=y;n[a+2]+=z
      n[b]+=x;n[b+1]+=y;n[b+2]+=z
      n[c]+=x;n[c+1]+=y;n[c+2]+=z
    }
    for(let i=0;i<n.length;i+=3){
      const x=n[i],y=n[i+1],z=n[i+2]
      const len=1/(Math.sqrt(x*x+y*y+z*z)||1)
      n[i]=x*len;n[i+1]=y*len;n[i+2]=z*len
    }
    attr.needsUpdate=true
  }
  update(delta:Float32Array,first=0) {
    const {ids,weights,pos,rest}=this, out=pos.array
    for(let i=first,k=first*8,c=first*3;i<this.count;i++,k+=8,c+=3){
      let x=0,y=0,z=0
      for(let j=k+4;j<k+8;j++){
        const off=ids[j]
        const w=weights[j]
        for(let h=k;h<k+4;h++){
          const s=w*weights[h],l=off+ids[h]
          x+=s*delta[l];y+=s*delta[l+1];z+=s*delta[l+2]
        }
      }
      out[c]=rest[c]+x;out[c+1]=rest[c+1]+y;out[c+2]=rest[c+2]+z
    }
    pos.needsUpdate=true
  }
}
type Patch={i:number,weight:number,x:number,y:number,z:number}[]
type Grab={patch:Patch,goal:Vector3,offset:Vector3,normal:Vector3}

export class Cloth {
  readonly initial:Float32Array
  readonly current:Float32Array
  readonly previous:Float32Array
  readonly invMass:Float32Array
  private support:Float32Array
  private deltas:Float32Array
  private edges:Float32Array
  private hinges:Uint16Array
  private followers:Binding[]
  private grab?:Grab
  private carry=0
  private cols:number
  private height:number
  private dragScale:number
  private active=4
  private visibleChanges=true
  private point=new V()
  private tension:number
  private radii?:Float32Array
  private frame?:Turn
  private revision=-1
  private movingRest:Float32Array
  private movingFit:Float32Array
  private pressure:Float32Array
  readonly separation?:Separation
  readonly gores?:Gores
  constructor(public panel:Panel, public body:Body,public fabric:Fabric, public options:Options) {
    const {cols,rows,pin,fitted}=options
    this.cols=cols+(panel.closed?0:1)
    this.height=rows+1
    const width=this.cols,n=width*this.height
    this.initial=new Float32Array(n*3)
    this.movingRest=new Float32Array(n*3)
    this.movingFit=new Float32Array(n*3)
    this.pressure=new Float32Array(n*3)
    if(!fitted&&panel.closed)this.separation=new Separation(width,n,options.limb===undefined?.021:.015)
    if(!fitted&&panel.closed)this.gores=new Gores(panel,body,options.limb,!!options.train)
    this.invMass=new Float32Array(n)
    this.support=new Float32Array(n)
    this.deltas=new Float32Array(n*3)
    this.dragScale=options.travel??(fitted?.044:fabric.pull)
    this.tension=fitted?3.8:1
    for(let j=0;j<=rows;j++)for(let i=0;i<width;i++){
      const u=i/cols,v=j/rows,k=j*width+i
      const p=panel.cut(u,v)
      p.toArray(this.initial,k*3)
      const mobility=clamp(pin(p.x,p.y,p.z,u,v))
      this.invMass[k]=mobility*90/fabric.density
      this.support[k]=fabric.memory*this.tension+Math.min(1800,(1-mobility)*760)
    }
    const points=this.initial
    const edges:number[]=[],hinges:number[]=[]
    const connect=(a:number,b:number,compliance:number)=>{
      const mass=this.invMass[a]+this.invMass[b]
      if(!mass)return
      a*=3;b*=3
      const len=Math.hypot(points[b]-points[a],points[b+1]-points[a+1],points[b+2]-points[a+2])
      if(len<.00004)return
      const alpha=compliance/dt2
      edges.push(a,b,len,alpha,1/(mass+alpha),0)
    }
    // Warp and weft, both shear diagonals, and two-edge chord bending.
    // Longitudinal and transverse bend constraints preserve the authored folds.
    for(const [di,dj,softness] of [[1,0,fabric.stretch],[0,1,fabric.stretch*.55],
      [1,1,fabric.bias],[-1,1,fabric.bias],[2,0,fabric.bend],[0,2,fabric.bend*.75]]){
      for(let j=0;j<=rows-dj;j++)for(let i=0;i<width;i++){
        const next=i+di
        if(!panel.closed&&(next<0||next>=width))continue
        const a=j*width+i,b=(j+dj)*width+(next+width)%width
        connect(a,b,softness)
        if(di===2||dj===2){
          const mid=di===2?j*width+(i+1)%width:a+width
          if(this.invMass[mid])hinges.push(a*3,mid*3,b*3)
        }
      }
    }
    this.edges=Float32Array.from(edges)
    this.hinges=Uint16Array.from(hinges)
    this.current=this.initial.slice()
    this.previous=this.initial.slice()
    if(options.limb===undefined)this.radii=directions(this.initial,body)
    this.followers=[new Binding(panel.object.geometry,panel.rest,panel,cols,rows)]
    for(const seam of panel.seams)this.bind(seam.object.geometry,seam.rest,seam.coords)
    if(this.radii)for(const f of this.followers)f.radii=directions(f.rest,body)
  }
  private settled?:Float32Array
  restore(rest?:Float32Array){
    if(rest)this.settled=rest
    if(!this.settled)return
    if(this.settled.length!==this.current.length)throw Error('Regenerate cloth rest states with npm run fit')
    this.frame=undefined
    this.revision=-1
    this.previous.set(this.settled)
    this.current.set(this.settled)
    this.active=0
    this.grab=undefined
    this.carry=0
    this.visibleChanges=true
    this.project()
  }
  get count(){return this.invMass.length}
  // Playback only. Resume live simulation from a restored cut, never from
  // a scrubbed snapshot without its original velocity history.
  showFrame(points:Float32Array){
    this.current.set(points)
    this.visibleChanges=true
    this.project()
  }
  get constraints(){return this.edges.length/6}
  get holding(){return !!this.grab}
  get worldSpace(){return !!this.frame}
  get sleeping(){return !this.grab&&this.active<=0}
  // Free vertices retain their inertia in world space. Only the anchors,
  // body hulls and the reference shape follow the moving installation.
  attach(frame:Turn){
    if(this.frame===frame||this.options.fitted)return
    if(this.frame){
      this.frame.map(this.current,true)
      this.frame.map(this.previous,true)
    }
    this.frame=frame
    frame.map(this.current)
    frame.map(this.previous)
    this.updateAnchors()
  }
  private updateAnchors(){
    const frame=this.frame!
    this.revision=frame.revision
    frame.map(this.initial,false,this.movingRest)
    frame.map(this.settled??this.initial,false,this.movingFit)
  }
  // Called once per fixed 1/90 s step for every exposed panel.
  tick(wind:Wind){
    const turn=this.frame&&this.frame.revision!==this.revision
    if(turn)this.updateAnchors()
    const blow=wind.speed>.0001
    if(turn||blow)this.active=3.2
    if(this.sleeping)return
    this.step(blow?wind:undefined)
    if(!this.grab)this.active-=dt
  }
  bind(geo:BufferGeometry,rest:Float32Array,coords:Float32Array){
    this.followers.push(new Binding(geo,rest,this.panel,this.options.cols,this.options.rows,coords))
  }
  // Capture an actual 3D neighbourhood in the current configuration.
  private around(vertex:Vector3,radius:number):Patch{
    const patch:Patch=[]
    const p=this.current
    for(let j=0;j<this.count;j++){
      if(!this.invMass[j])continue
      const i=j*3
      const dx=p[i]-vertex.x,dy=p[i+1]-vertex.y,dz=p[i+2]-vertex.z
      const r2=(dx*dx+dy*dy+dz*dz)/(radius*radius)
      if(r2<1){
        patch.push({i,weight:(1-r2)**2,x:p[i],y:p[i+1],z:p[i+2]})
      }
    }
    return patch
  }
  canHold(vertex:Vector3){
    const r=this.options.fitted?.098:this.fabric.radius
    for(let j=0;j<this.count;j++){
      if(!this.invMass[j])continue
      const i=3*j
      const x=this.current[i]-vertex.x,y=this.current[i+1]-vertex.y,z=this.current[i+2]-vertex.z
      if(x*x+y*y+z*z<r*r)return true
    }
    return false
  }
  hold(vertex:Vector3){
    const patch=this.around(vertex,this.options.fitted?.098:this.fabric.radius)
    if(!patch.length)return false
    const normal=vertex.clone()
    if(this.frame)this.frame.point(normal,true)
    const limb=this.options.limb,hull=limb===undefined?this.body:this.body.limbs[limb]
    normal.set(normal.x-hull.at(vertex.y,0),0,normal.z-hull.at(vertex.y,1)).normalize()
    if(this.frame)this.frame.point(normal,false,vertex.y,true)
    this.grab={patch,goal:new V(),offset:new V(),normal}
    this.active=4
    return true
  }
  move(change:Vector3,outward:Vector3) {
    if(!this.grab)return
    const len=change.length()
    this.grab.goal.copy(change).clampLength(0,this.dragScale)
    this.grab.goal.addScaledVector(outward,(this.options.fitted?.012:this.fabric.lift)*smooth(0,.065,len))
    if(!this.options.fitted){
      // Fingers may gather material and slide it along the body. Discard
      // the inward part of a pull once a small indentation has been made.
      const {goal,normal}=this.grab
      const inward=-goal.dot(normal)
      const indentation=.11*this.dragScale
      if(inward>indentation)goal.addScaledVector(normal,inward-indentation)
      const rise=.412*this.dragScale+.012
      goal.y=clamp(goal.y,-Math.min(.051,rise*.82),rise)
    }
  }
  release(){
    this.grab=undefined
    this.active=3.2
  }
  brush(vertex:Vector3,change:Vector3){
    if(this.grab)return
    const push=this.point.copy(change).clampLength(0,.068)
    const force=82/this.fabric.density*(this.options.fitted?.021:.061)
    const patch=this.around(vertex,this.fabric.radius*.93)
    if(!patch.length)return
    for(const {i,weight} of patch){
      const w=weight*force
      this.previous[i]-=push.x*w;this.previous[i+1]-=push.y*w;this.previous[i+2]-=push.z*w
    }
    this.active=Math.max(this.active,3.1)
  }

  private collide(p:Float32Array,i:number,margin:number,radii?:Float32Array,axisX?:number,axisZ?:number){
    const b=this.body
    const y=Math.max(.0035,p[i+1])
    let x=p[i],z=p[i+2]
    p[i+1]=y
    const limb=this.options.limb
    if(limb!==undefined){
      if(limb>=2){
        if(y>1.30)return
        b.limbs[limb].project(p,i,margin)
        const minX=b.at(y,0)+(limb>2?1:-1)*(b.radius(y,limb>2?Math.PI*.5:-Math.PI*.5)+margin)
        p[i]=limb>2?Math.max(p[i],minX):Math.min(p[i],minX)
      }else{
        const sign=limb?1:-1
        const mid=b.at(y,0)
        const divide=mid-(p[i+2]-b.at(y,1))*.27*smooth(.805,.47,y)
        if(y<.75)p[i]=divide+sign*Math.max(.0015,(p[i]-divide)*sign)
        b.limbs[limb].project(p,i,margin)
        b.limbs[1-limb].project(p,i,margin*.85)
        const px=p[i],pz=p[i+2]
        if(y<.224){
          const a=limb?.074:-.081, h=smooth(.142,.007,y)
          const f=(limb?.072:-.01)+.1*h
          const q=((px-a)/(.054+margin))**2+((pz-f)/(.072+.076*h+margin))**2
          if(q<1&&q>.00001){p[i]=a+(px-a)/Math.sqrt(q);p[i+2]=f+(pz-f)/Math.sqrt(q)}
        }
      }
      return
    }
    // The armhole and stitched shoulder are attached to the body frame.
    if(y>1.356)return
    // Leave enough room for the chord of a stretched triangle around
    // the tighter curvature of the two shins.
    if(!this.options.fitted)margin+=.008*smooth(.706,.55,y)
    const cx=b.at(y,0),cz=b.at(y,1)
    let dx=x-cx,dz=z-cz
    if(radii){
      const nx=radii[i],nz=radii[i+2],along=nx*dx+nz*dz
      const limit=Math.max(radii[i+1],.56*Math.abs(nz*dx-nx*dz))
      if(along<limit){
        dx+=(limit-along)*nx;dz+=(limit-along)*nz
        x=cx+dx;z=cz+dz
      }
    }
    const d2=dx*dx+dz*dz
    if(d2<.069){
      const min=b.radius(y,Math.atan2(dx,dz))+margin
      if(d2<min*min&&d2>1e-12){
        const k=min/Math.sqrt(d2)
        x=cx+dx*k;z=cz+dz*k
      }
    }
    // Two separate hand/forearm volumes, interpolated every 5 mm in height.
    if(y>.695&&y<1.355&&Math.abs(x)>.117){
      const start=x>0?6:2
      let l=b.at(y,start),r=b.at(y,start+1),back=b.at(y,start+2),front=b.at(y,start+3)
      // Near a fingertip, an adjacent slice can be much wider. Include a
      // short swept interval so a large moving triangle cannot span the tip.
      if(y<.925){
        const reach=.017*smooth(.925,.874,y)
        l=Math.min(l,b.at(y+reach,start),b.at(y-reach,start))
        r=Math.max(r,b.at(y+reach,start+1),b.at(y-reach,start+1))
        back=Math.min(back,b.at(y+reach,start+2),b.at(y-reach,start+2))-.018
        front=Math.max(front,b.at(y+reach,start+3),b.at(y-reach,start+3))+.018
      }
      if(r-l>.0005&&Math.abs(l)>.112&&z>back-.085&&z<front+.085){
        const away=Math.max(0,back-z-margin, z-front-margin)
        const limit=away*away*35
        if(x>0)x=Math.min(x,l-margin+limit)
        else x=Math.max(x,r+margin-limit)
      }
    }
    // Stiletto last, including the projected toe which is longer than the foot.
    if(y<.23&&Math.abs(x)<.163){
      const a=x>0?.075:-.081
      const h=smooth(.142,.014,y)
      const f=(x>0?.072:-.01)+.101*h
      const rx=.056+margin,rz=.073+.076*h+margin
      const q=((x-a)/rx)**2+((z-f)/rz)**2
      if(q<1&&axisX!==undefined&&axisZ!==undefined){
        // Leave the toe ellipsoid along the corrected material bearing.
        // A closest-point push here could reverse the order of a pleat.
        const ux=(x-axisX)/rx,uz=(z-axisZ)/rz
        const A=ux*ux+uz*uz,B=ux*(x-a)/rx+uz*(z-f)/rz
        const t=(Math.sqrt(B*B+A*(1-q))-B)/Math.max(A,1e-9)
        x+=ux*rx*t;z+=uz*rz*t
      }else if(q<1&&q>.00001){x=a+(x-a)/Math.sqrt(q);z=f+(z-f)/Math.sqrt(q)}
    }
    p[i]=x;p[i+2]=z
  }
  // The chord length of an inverted pleat is identical to the original.
  // As the fabric relaxes, restore signed curvature in the fitted frame.
  // This is a three-point constraint, so translation of a whole fold is free.
  private creaseMemory(amount:number,r:Float32Array){
    const p=this.current,w=this.invMass,h=this.hinges
    const compliance=this.fabric.bend/dt2
    for(let k=0;k<h.length;k+=3){
      const a=h[k],m=h[k+1],b=h[k+2]
      const x=(r[a]-p[a])+(r[b]-p[b])-2*(r[m]-p[m])
      const y=(r[a+1]-p[a+1])+(r[b+1]-p[b+1])-2*(r[m+1]-p[m+1])
      const z=(r[a+2]-p[a+2])+(r[b+2]-p[b+2])-2*(r[m+2]-p[m+2])
      if(x*x+y*y+z*z<1e-10)continue
      const wa=w[a/3],wm=w[m/3],wb=w[b/3]
      const impulse=amount/(wa+4*wm+wb+compliance)
      const va=wa*impulse,vm=-2*wm*impulse,vb=wb*impulse
      p[a]+=va*x;p[a+1]+=va*y;p[a+2]+=va*z
      p[m]+=vm*x;p[m+1]+=vm*y;p[m+2]+=vm*z
      p[b]+=vb*x;p[b+1]+=vb*y;p[b+2]+=vb*z
    }
  }
  private step(wind?:Wind){
    const p=this.current,prev=this.previous,w=this.invMass
    const frame=this.frame&&!this.frame.neutral?this.frame:undefined
    const rest=frame?this.movingRest:this.initial
    const anchor=frame?this.movingFit:(this.settled??rest)
    const air=wind?this.pressure:undefined
    if(wind)wind.load(p,prev,this.cols,this.fabric.density,this.pressure)
    const damping=Math.exp(-dt*this.fabric.damping*(this.options.fitted?1.55:1))
    const grav=9.81*dt2
    for(let j=0;j<this.count;j++){
      const i=j*3,k=this.support[j]*dt2
      if(!w[j]){
        if(this.frame)for(let a=i;a<i+3;a++){prev[a]=p[a];p[a]=rest[a]}
        continue
      }
      for(let a=i;a<i+3;a++){
        const x=p[a]
        const v=clamp((x-prev[a])*damping,-.033,.033)
        prev[a]=x
        p[a]=x+v+(rest[a]-x)*k+(air?clamp(air[a],-68,68)*dt2:0)
      }
      p[i+1]-=grav
    }
    const e=this.edges
    const leash=this.dragScale*1.13+.013
    if(this.grab)this.grab.offset.lerp(this.grab.goal,.284)
    for(let iter=0;iter<iterations;iter++){
      if(this.grab){
        const {patch,offset}=this.grab
        for(let j=0;j<patch.length;j++){
          const {i,weight,x,y,z}=patch[j]
          const scale=Math.min(1,w[i/3])*.242*weight
          p[i]+=(x+offset.x-p[i])*scale
          p[i+1]+=(y+offset.y-p[i+1])*scale
          p[i+2]+=(z+offset.z-p[i+2])*scale
        }
      }
      for(let k=0;k<e.length;k+=6){
        const i=e[k]|0,j=e[k+1]|0
        const x=p[i]-p[j],y=p[i+1]-p[j+1],z=p[i+2]-p[j+2]
        const d=Math.sqrt(x*x+y*y+z*z)
        if(d<1e-8)continue
        const lambda=iter?e[k+5]:0
        const increment=(e[k+2]-d-e[k+3]*lambda)*e[k+4]
        e[k+5]=lambda+increment
        const s=increment/d
        const a=w[i/3]*s,b=w[j/3]*s
        p[i]+=a*x;p[i+1]+=a*y;p[i+2]+=a*z
        p[j]-=b*x;p[j+1]-=b*y;p[j+2]-=b*z
      }
      if(iter===iterations-1&&this.settled&&!this.grab)
        this.creaseMemory(Math.max(wind?.53:0,smooth(2.62,1.62,this.active)),anchor)
      if(iter===iterations-1&&this.separation)this.separation.solve(p,anchor,w)
      if(iter===2||iter===iterations-1)for(let j=0;j<this.count;j++){
        if(!w[j])continue
        // Limit accumulated travel under successive changing grabs.
        // This tether is slack over the entire normal grip trajectory.
        const i=3*j
        const x=p[i]-anchor[i],y=p[i+1]-anchor[i+1],z=p[i+2]-anchor[i+2]
        const d2=x*x+y*y+z*z
        if(d2>leash*leash){
          const ratio=leash/Math.sqrt(d2)
          p[i]=anchor[i]+ratio*x;p[i+1]=anchor[i+1]+ratio*y;p[i+2]=anchor[i+2]+ratio*z
        }
        if(frame)frame.transform(p,i,true)
        this.collide(p,i,this.fabric.clearance+.002,this.radii)
        if(frame)frame.transform(p,i,false)
      }
    }
    this.visibleChanges=true
  }
  update(seconds:number){
    if(!this.grab&&this.active<=0)return false
    this.carry+=Math.min(seconds,dt*6)
    while(this.carry>=dt){
      this.step()
      this.carry-=dt
      if(!this.grab)this.active-=dt
    }
    return this.visibleChanges
  }
  project(rimOnly=false){
    if(!this.visibleChanges)return
    this.visibleChanges=false
    const p=this.current,r=this.initial
    // The visible cut, seams and particle sampler are expressed in the
    // figure's frame. The shared vertex shader reapplies the current pose.
    if(this.frame&&!this.frame.neutral){
      this.frame.map(p,true,this.deltas)
      for(let i=0;i<p.length;i++)this.deltas[i]-=r[i]
    }else for(let i=0;i<p.length;i++)this.deltas[i]=p[i]-r[i]
    for(const f of this.followers){
      const first=rimOnly?this.panel.rows*(this.panel.columns+1):0
      f.update(this.deltas,first)
      const out=f.pos.array as Float32Array
      // Detail can protrude between cage vertices. Protect the actual surface.
      const train=f===this.followers[0]&&this.gores
      const rim=f!==this.followers[0]&&this.gores?.rim
      const stride=3*(this.panel.columns+1)
      for(let i=first*3;i<out.length;i+=3){
        if(this.options.fitted&&f.rest[i+1]>1.334)continue
        if(f.rest[i+1]>.767&&(this.options.limb??2)<2)continue
        if(rim){
          // Each of the eight return courses follows the same rim.
          const id=i%stride
          out[i]+=rim[id];out[i+2]+=rim[id+2]
        }
        // Keep a small rise between courses that pool on the floor. A flat
        // clamp would squash several rows onto the exact same plane.
        if(this.options.train&&train&&out[i+1]<.028){
          const course=Math.min(9,this.panel.rows-Math.floor(i/stride))
          out[i+1]=Math.max(out[i+1],.0035+.0019*course)
        }
        this.collide(out,i,this.fabric.clearance,f.radii)
      }
      if(train)train.constrain(out,(p,i,x,z)=>this.collide(p,i,this.fabric.clearance,undefined,x,z),rimOnly)
      if(rimOnly){this.visibleChanges=true;break}
      f.normals()
      if(f===this.followers[0]){
        if(this.panel.closed)weldEdge(f.geo,this.panel.columns,this.panel.rows)
        this.panel.join?.()
      }
    }
  }
}
