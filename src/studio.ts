import {
  Group, Matrix4, Mesh, OrthographicCamera, PerspectiveCamera, PlaneGeometry, Scene, ShaderMaterial,
  LinearMipmapLinearFilter, Vector2, WebGLRenderer, WebGLRenderTarget, DepthTexture, NearestFilter, UnsignedIntType, NoColorSpace
} from 'three'
import {shadowFragment} from './dissolve'
import {keyLight, lightingGLSL, live, shadowMaterial} from './materials'
import {V,clamp} from './geometry'
import {stageGLSL} from './stage'
import type {Look} from './couture'

// A seamless cove with a softly graduated wash. Ground occlusion and the
// footprint of the key light are evaluated in world space as the lens orbits.
function cyclorama(){
  const uniforms={...live,uContact:{value:null as import("three").Texture|null},uSize:{value:new Vector2(1,1)},uInv:{value:new Matrix4()},uTrain:{value:1}}
  const shader=new ShaderMaterial({
    depthTest:false,depthWrite:false,uniforms,
    vertexShader:`varying vec2 st;
      void main(){ st=uv;gl_Position=vec4(position.xy,1.,1.); }`,
    fragmentShader:lightingGLSL+stageGLSL+`
    varying vec2 st;
    uniform vec2 uSize;
    uniform mat4 uInv;
    uniform float uTrain;
    uniform vec4 uTurn,uFeet,uWalk;
    uniform sampler2D uContact;
    void main(){
      vec2 uv=st;
      vec2 q=(uv-vec2(.47,.47))*vec2(.85,.68);
      float wash=smoothstep(0.,.73,length(q));
      vec3 bg=mix(vec3(.946,.933,.909),vec3(.758,.735,.702),wash);
      bg+=.044*bell((st.y-.23)*4.1)-.027*st.y;
      bg+=.049*(.59-st.x);
      vec4 wp=uInv*vec4(st*2.-1.,.5,1.);
      vec3 ray=normalize(wp.xyz/wp.w-cameraPosition);
      if(uSalon>0.)bg=mix(bg,gallery(ray),uSalon);
      if(ray.y<-.001){
        vec3 p=cameraPosition-ray*(cameraPosition.y/ray.y);
        float falloff=exp(-.55*dot(p.xz,p.xz));
        if(falloff>.002){
          vec3 pos=(uLightView*vec4(p,1.)).xyz*.5+.5;
          float s=0.;
          float phase=hash(floor(gl_FragCoord.xy)) * 6.283;
          vec2 d=vec2(cos(phase),sin(phase))*.064;
          int taps=uDetail<.6?9:24;
          for(int i=0;i<taps;i++){
            vec2 c=pos.xy+(sqrt((float(i)+.5)/float(taps)))*d;
            float z=textureLod(uShadow,c,0.).x;
            s+=sat((pos.z-z)*110.)*step(.01,min(c.x,c.y))*step(max(c.x,c.y),.99);
            d=mat2(-.7374,.6755,-.6755,-.7374)*d;
          }
          float a=uTurn.x;
          vec2 local=mat2(cos(a),sin(a),-sin(a),cos(a))*(p.xz-vec2(0.,.026+uWalk.x))+vec2(0.,.026);
          vec2 l=(local-vec2(-.079,.047+uFeet.x))/vec2(.049,.141);
          vec2 r=(local-vec2(.082,.129+uFeet.y))/vec2(.049,.15);
          vec2 feet=p.xz/2.+.5;
          vec3 density=vec3(0);
          vec2 e=vec2(.011,.005);
          for(int i=0;i<6;i++){
            vec2 off=e*(.65+float(i)*.11);
            density.x+=textureLod(uContact,feet+off,1.8).r;
            density.y+=textureLod(uContact,feet+3.6*off,3.45).r;
            density.z+=textureLod(uContact,feet+9.*off,4.75).r;
            e=mat2(.5,.866,-.866,.5)*e;
          }
          float under=dot(density,vec3(.31,.235,.125))/6.;
          float heels=.21*(exp(-dot(l,l))*exp(-uFeet.z*20.)+exp(-dot(r,r))*exp(-uFeet.w*20.));
          vec2 u=(local-vec2(-.02,-.035))/vec2(.39,.275);
          float gown=.093*exp(-dot(u,u))*uTrain;
          vec2 v=(p.xz-vec2(.064,-.067))/vec2(.66,.265);
          float pool=.103*exp(-dot(v,v));
          float penumbra=s/float(taps)*.173*falloff;
          bg*=vec3(1.)-vec3(.99,1.,1.045)*min(.8,heels+gown+pool+penumbra+under);
        }
      }
      bg+=(hash(gl_FragCoord.xy)-.5)*.009;
      gl_FragColor=vec4(bg,1.);
    }`
  })
  const plane=new Mesh(new PlaneGeometry(2,2),shader)
  plane.renderOrder=-1000
  plane.frustumCulled=false
  return {plane,uniforms}
}

export class Studio {
  renderer:WebGLRenderer
  scene=new Scene()
  camera=new PerspectiveCamera(22,1,.018,20)
  private detailCamera=new PerspectiveCamera(7,1,.03,25)
  private cropped:Mesh[]=[]
  actor=new Group()
  cove=cyclorama()
  lamp=new OrthographicCamera(-1.42,1.42,1.42,-1.42,1,6)
  depthMat=shadowMaterial()
  floorCam=new OrthographicCamera(-1,1,1,-1,.05,1.05)
  floorMat=shadowMaterial()
  contact=new WebGLRenderTarget(384,384,{generateMipmaps:true,minFilter:LinearMipmapLinearFilter})
  rt:WebGLRenderTarget
  width=0
  height=0
  yaw=.19
  tilt=.018
  aim=.896
  framing=2.085
  targetX=0
  targetZ=.02
  offset=0
  quality=1
  constructor(canvas:HTMLCanvasElement) {
    this.renderer=new WebGLRenderer({canvas,alpha:false,antialias:true,powerPreference:'high-performance'})
    this.renderer.outputColorSpace='srgb'
    this.scene.add(this.cove.plane,this.actor)
    const target=new V(0,.8,0)
    this.lamp.position.copy(keyLight).multiplyScalar(3.5).add(target)
    this.lamp.lookAt(target);this.lamp.updateMatrixWorld()
    this.lamp.layers.set(1)
    this.floorCam.position.set(0,-.05,0)
    this.floorCam.up.set(0,0,1)
    this.floorCam.lookAt(0,1,0)
    this.floorCam.layers.set(2)
    this.floorMat.colorWrite=true
    this.floorMat.fragmentShader=shadowFragment(true)
    this.cove.uniforms.uContact.value=this.contact.texture
    live.uLightView.value.multiplyMatrices(this.lamp.projectionMatrix,this.lamp.matrixWorldInverse)
    const depthTexture=new DepthTexture(1536,1536,UnsignedIntType)
    depthTexture.magFilter=depthTexture.minFilter=NearestFilter
    this.rt=new WebGLRenderTarget(1536,1536,{depthTexture,colorSpace:NoColorSpace})
    live.uShadow.value=depthTexture
  }
  prepareLight(){
    // Three.js normal compilation visits mesh materials. Queue the two
    // override programs separately in the output space of their passes.
    const r=this.renderer
    r.compile(this.scene,this.camera)
    const proxy=new Mesh(this.cove.plane.geometry,[this.depthMat,this.floorMat])
    r.setRenderTarget(this.rt)
    r.compile(proxy,this.lamp,this.scene)
    r.setRenderTarget(null)
  }
  resize(width:number,height:number,quality=this.quality){
    this.width=width;this.height=height;this.quality=quality
    const scale=Math.min(devicePixelRatio,[1,1.6,2.2][quality],Math.sqrt([1300000,2600000,4300000][quality]/(width*height)))
    this.renderer.setPixelRatio(scale)
    this.renderer.setSize(width,height,false)
    this.cove.uniforms.uSize.value.set(width,height)
    live.uDetail.value=quality===0?.45:1
    const dim=[1024,1536,2048][quality]
    this.rt.setSize(dim,dim);live.uShadowTexel.value=1/dim
    this.camera.aspect=width/height
    this.camera.updateProjectionMatrix()
  }
  place(){
    const c=this.camera, aim=new V(this.targetX,this.aim,this.targetZ)
    const dist=this.framing/(2*Math.tan(c.fov*Math.PI/360))
    // A low orbit must keep the lens above the physical floor.
    const low=Math.asin(clamp((.06-this.aim)/dist,-1,1))
    const incline=clamp(this.tilt,Math.max(-.23,low),.39)
    c.position.set(Math.sin(this.yaw)*Math.cos(incline),Math.sin(incline),Math.cos(this.yaw)*Math.cos(incline)).multiplyScalar(dist).add(aim)
    c.lookAt(aim)
    c.setViewOffset(this.width,this.height,-this.offset*this.width,0,this.width,this.height)
    c.updateMatrixWorld()
    this.cove.uniforms.uInv.value.multiplyMatrices(c.matrixWorld,c.projectionMatrixInverse)
  }
  private shadows(){
    this.renderer.setRenderTarget(this.rt)
    this.scene.overrideMaterial=this.depthMat
    this.renderer.render(this.scene,this.lamp)
    this.renderer.setRenderTarget(this.contact)
    this.scene.overrideMaterial=this.floorMat
    this.renderer.render(this.scene,this.floorCam)
    this.scene.overrideMaterial=null
    this.renderer.setRenderTarget(null)
  }
  draw(){
    this.place()
    this.shadows()
    this.renderer.render(this.scene,this.camera)
  }
  // The comparison never reaches the eyes or hair. Omit these fine meshes
  // and their shadow submissions while all three hemlines share one canvas.
  cropHeads(crop:boolean){
    if(crop){
      this.actor.traverse(obj=>{
        if(!(obj instanceof Mesh)||!obj.visible)return
        const geo=obj.geometry,p=geo.attributes.position
        if(!p||p.count<1200)return
        obj.updateWorldMatrix(true,false)
        if(!geo.boundingBox)geo.computeBoundingBox()
        const low=geo.boundingBox!.clone().applyMatrix4(obj.matrixWorld).min.y
        if(low>1.545){obj.visible=false;this.cropped.push(obj)}
      })
    }else{
      for(const obj of this.cropped)obj.visible=true
      this.cropped=[]
    }
  }
  // All three plates share the same focal length, camera distance, light,
  // pixel scale and GL context. Spend the pixel budget only inside the masks.
  compare(rects:DOMRect[],looks:Look[]){
    const r=this.renderer,c=this.detailCamera
    const detail=live.uDetail.value
    live.uDetail.value=.45
    r.setClearColor('#f5f2ec',1)
    r.clear()
    // Shadow and contact targets encode coverage on black.
    r.setClearColor(0,1)
    r.setScissorTest(true)
    const extent=Math.min(.81,Math.max(.61,.63*rects[0].width/rects[0].height))
    for(let i=0;i<3;i++){
      const box=rects[i]
      const aspect=box.width/box.height
      const vertical=Math.min(1.05,extent/aspect)
      // Keep the leading edge of the silk inside the frame as narrow mobile
      // apertures crop the opposite side. Use one fixed lens for the run.
      const narrow=Math.max(0,.682-aspect*vertical)
      const center=.368+.48*narrow
      const aim=new V(i===0?center:.005+.135*narrow,(i===1?.451:-.105)+vertical*.5,i===0?.16:.066)
      const distance=vertical/(2*Math.tan(c.fov*Math.PI/360))
      c.aspect=aspect
      c.position.set(.082,.063,1).normalize().multiplyScalar(distance).add(aim)
      c.lookAt(aim)
      c.updateProjectionMatrix()
      c.updateMatrixWorld()
      this.cove.uniforms.uInv.value.multiplyMatrices(c.matrixWorld,c.projectionMatrixInverse)
      this.cove.uniforms.uTrain.value=i===0?1:0
      looks.forEach((l,k)=>l.group.visible=i===k)
      this.shadows()
      const x=Math.round(box.left),y=Math.round(this.height-box.bottom)
      r.setViewport(x,y,Math.round(box.width),Math.round(box.height))
      r.setScissor(x,y,Math.round(box.width),Math.round(box.height))
      r.render(this.scene,c)
    }
    r.setScissorTest(false)
    r.setViewport(0,0,this.width,this.height)
    live.uDetail.value=detail
  }
}
