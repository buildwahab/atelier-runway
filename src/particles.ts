import {
  Color, Float32BufferAttribute, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, ShaderMaterial, Uint8BufferAttribute
} from 'three'
import type {Look} from './couture'
import {random,V} from './geometry'
import {live,poseGLSL,keyLight} from './materials'
import {frontGLSL} from './dissolve'

const counts=[13000,26000,42000],capacity=counts[2]
type Samples={mesh:Mesh,triangles:Uint32Array,indices:Uint32Array,weights:Float32Array,tint:Color}

// Sample area in the relaxed geometry. Keep the face ID and barycentrics,
// so a drag just before a change is reflected in the departing cloud.
export class WardrobeSample {
  private portions:Samples[]=[]
  positions=new InstancedBufferAttribute(new Float32Array(3*capacity),3)
  colors=new InstancedBufferAttribute(new Float32Array(3*capacity),3)
  constructor(look:Look,public id:number){
    const rng=random(id*44101+37)
    let total=0
    const pieces:{mesh:Mesh,area:Float64Array}[]=[]
    look.group.updateMatrixWorld(true)
    const a=new V(),b=new V(),c=new V()
    look.group.traverse(mesh=>{
      if(!(mesh instanceof Mesh))return
      const g=mesh.geometry,index=g.index,p=g.attributes.position
      g.setAttribute('piece',new Uint8BufferAttribute(new Uint8Array(p.count).fill(id),1))
      const area=new Float64Array(index.count/3)
      for(let i=0,j=0;i<index.count;i+=3,j++){
        a.fromBufferAttribute(p,index.getX(i)).applyMatrix4(mesh.matrixWorld)
        b.fromBufferAttribute(p,index.getX(i+1)).applyMatrix4(mesh.matrixWorld).sub(a)
        c.fromBufferAttribute(p,index.getX(i+2)).applyMatrix4(mesh.matrixWorld).sub(a)
        total+=b.cross(c).length()*.5
        area[j]=total
      }
      pieces.push({mesh,area})
    })
    let k=0
    for(const {mesh,area} of pieces){
      const face:number[]=[],weights:number[]=[],instances:number[]=[]
      let j=0
      while(k<capacity){
        const t=(k+.5)/capacity*total
        if(t>area[area.length-1])break
        while(area[j]<t)j++
        face.push(j*3)
        // A prime stride spreads quality tiers over the entire mesh.
        instances.push(((k*15619+id*3919)%capacity)*3)
        const r=Math.sqrt(rng())
        weights.push(1-r,r*rng())
        k++
      }
      const tint=(mesh.material as ShaderMaterial).uniforms.uColor.value.clone()
      if(mesh.name.includes('button'))tint.set('#ac8343')
      this.portions.push({mesh,triangles:Uint32Array.from(face),indices:Uint32Array.from(instances),weights:Float32Array.from(weights),tint})
    }
    this.read()
  }
  read(){
    const a=new V(),b=new V(),c=new V(),pt=new V(),n=new V()
    for(const {mesh,triangles,indices,weights,tint} of this.portions){
      const geo=mesh.geometry,ix=geo.index!,pos=geo.attributes.position
      for(let i=0;i<triangles.length;i++){
        const j=triangles[i],o=indices[i],w0=weights[2*i],w1=weights[2*i+1]
        a.fromBufferAttribute(pos,ix.getX(j)).applyMatrix4(mesh.matrixWorld)
        b.fromBufferAttribute(pos,ix.getX(j+1)).applyMatrix4(mesh.matrixWorld)
        c.fromBufferAttribute(pos,ix.getX(j+2)).applyMatrix4(mesh.matrixWorld)
        pt.copy(a).multiplyScalar(w0).addScaledVector(b,w1).addScaledVector(c,1-w0-w1)
        n.copy(b).sub(a).cross(c.sub(a)).normalize()
        pt.toArray(this.positions.array,o)
        const light=.32+.84*Math.max(0,n.dot(keyLight))+.13*n.y
        this.colors.array[o]=tint.r*light
        this.colors.array[o+1]=tint.g*light
        this.colors.array[o+2]=tint.b*light
      }
    }
    this.positions.needsUpdate=true
    this.colors.needsUpdate=true
  }
}
const vertex=poseGLSL+frontGLSL+`
attribute vec3 sourcePoint,targetPoint,sourceRGB,targetRGB;
attribute vec4 seed;
uniform float uSize;
varying vec3 vTint;
varying float vAlpha;
varying vec2 vQuad;
const float tau=6.283185307;
void main(){
  float start=depart(sourcePoint,uTravel.x);
  float end=arrive(targetPoint,uTravel.y);
  float t=uTravel.z;
  float raw=(t-start)/(end-start);
  float life=smoothstep(-.041,.008,t-start)*(1.-smoothstep(-.008,.041,t-end));
  vec3 s=sourcePoint,d=targetPoint,n=vec3(0,1,0);
  pose(s,n);pose(d,n);
  float g=smoothstep(.026,.968,raw);
  float swell=sin(3.14159265*g);
  float phi=atan(s.x,s.z);
  float dest=atan(d.x,d.z);
  float advance=mod(dest-phi+tau,tau);
  float slice=floor(seed.w*3.);
  float bias=(seed.x-.5)*2.;
  float treble=seed.z*tau;
  float orbit=phi+advance*g;
  float twist=(1.65+1.87*s.y+.525*slice)*swell;
  float theta=orbit+twist+sin(g*tau+treble)*.18*swell;
  float path=mix(length(s.xz),length(d.xz),g);
  float scatter=pow(seed.y,4.);
  float radius=path+swell*(.213+.131*slice+.162*scatter+.084*sin(phi+s.y*5.)+.022*bias);
  float h=mix(s.y,d.y,g);
  float rising=.187+.147*sin(theta*1.35+g*tau+.269*slice);
  h+=swell*(rising+.061*sin(orbit*2.+treble+g*tau)+scatter*.154*bias);
  vec3 p=vec3(sin(theta)*radius,h,cos(theta)*radius);
  p.x+=swell*.10*sin(h*5.+g*3.);
  p.y=max(.004,p.y);
  float flicker=.5+.5*sin(seed.x*54.+g*41.+seed.y*22.);
  float flash=pow(flicker,9.)*pow(seed.y,3.);
  float gold=smoothstep(.74,1.,seed.z)*(.2+.72*swell);
  vTint=mix(sourceRGB,targetRGB,smoothstep(.22,.79,g));
  vTint=mix(vTint,vec3(.88,.57,.265),gold);
  vTint=vTint*(.77+seed.y*.39)+vec3(1.,.83,.51)*(.044+flash*.9)*swell;
  vAlpha=life*(.96-.22*swell);
  vQuad=position.xy;
  float size=uSize*(.0012+.00245*seed.x+.001*flash);
  vec2 edge=position.xy*size;
  edge.x*=1.+swell*(.8+3.4*pow(seed.w,5.));
  edge.y*=.84-.37*swell;
  vec3 along=mat3(viewMatrix)*vec3(cos(theta),.19*cos(h*9.),-sin(theta));
  float angle=atan(along.y,along.x)+(1.-swell)*seed.z*tau+.22*sin(seed.w*44.+t*27.);
  vec4 pos=viewMatrix*vec4(p,1.);
  pos.xy+=spin(-angle)*edge;
  gl_Position=projectionMatrix*pos;
  if(life<.001)gl_Position=vec4(2.,2.,2.,1.);
}`
const fragment=`
varying vec2 vQuad;
varying vec3 vTint;
varying float vAlpha;
void main(){
  float r=dot(vQuad,vQuad);
  float a=(1.-smoothstep(.45,1.,r))*vAlpha;
  if(a<.028) discard;
  gl_FragColor=vec4(vTint,a);
  #include <colorspace_fragment>
}`

export class Motes {
  private geometry=new InstancedBufferGeometry()
  private shader=new ShaderMaterial({
    uniforms:{uTravel:live.uTravel,uMove:live.uMove,uBlink:live.uBlink,uTurn:live.uTurn,uFeet:live.uFeet,uWalk:live.uWalk,uRig:live.uRig,uHull:live.uHull,uGuard:live.uGuard,uSize:{value:1}},
    vertexShader:vertex,fragmentShader:fragment,transparent:true,depthWrite:false
  })
  object=new Mesh(this.geometry,this.shader)
  constructor(){
    this.geometry.setAttribute('position',new Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3))
    this.geometry.setIndex([0,1,2,0,2,3])
    this.geometry.setAttribute('seed',new InstancedBufferAttribute(Float32Array.from({length:capacity*4},random(914)),4))
    this.object.frustumCulled=false
    this.object.visible=false
    this.object.name='Suspended fibres'
    this.object.renderOrder=8
    this.quality(1)
  }
  begin(from:WardrobeSample,to:WardrobeSample){
    from.read()
    if(from!==to)to.read()
    this.geometry.setAttribute('sourcePoint',from.positions)
    this.geometry.setAttribute('targetPoint',to.positions)
    this.geometry.setAttribute('sourceRGB',from.colors)
    this.geometry.setAttribute('targetRGB',to.colors)
    this.object.visible=true
  }
  quality(level:number){
    this.geometry.instanceCount=counts[level]
    this.shader.uniforms.uSize.value=[1.39,1.12,.955][level]
  }
}
