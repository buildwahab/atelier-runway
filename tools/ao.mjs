// Integrate visibility at each welded vertex using stratified orthographic
// depth buffers. These are local material attributes, independent of the camera.
import {Vector3 as V} from 'three'
export function occlusion(verts,quads,normals,samples=80) {
  const res=1536, depth=new Float32Array(res*res), size=verts.length
  const sx=new Float32Array(size),sy=new Float32Array(size),sz=new Float32Array(size)
  const ao=new Float32Array(size), total=new Float32Array(size)
  function raster(a,b,c){
    const x=sx[a],y=sy[a],e=sx[b]-x,f=sy[b]-y,g=sx[c]-x,h=sy[c]-y
    const det=e*h-f*g
    if(Math.abs(det)<.001)return
    const x0=Math.ceil(Math.min(x,sx[b],sx[c])),x1=Math.floor(Math.max(x,sx[b],sx[c]))
    const y0=Math.ceil(Math.min(y,sy[b],sy[c])),y1=Math.floor(Math.max(y,sy[b],sy[c]))
    for(let j=y0;j<=y1;j++){
      let idx=j*res+x0
      for(let i=x0;i<=x1;i++,idx++){
        const u=((i-x)*h-(j-y)*g)/det, v=((j-y)*e-(i-x)*f)/det
        if(u>=0&&v>=0&&u+v<=1){
          const z=sz[a]+u*(sz[b]-sz[a])+v*(sz[c]-sz[a])
          if(z>depth[idx])depth[idx]=z
        }
      }
    }
  }
  for(let s=0;s<samples;s++){
    const angle=s*2.3999632297, y=(s+.5)*2/samples-1, r=Math.sqrt(1-y*y)
    const w=new V(r*Math.sin(angle),y,r*Math.cos(angle))
    const u=new V(w.z,0,-w.x).normalize(),v=new V().crossVectors(w,u)
    let minX=1e4,minY=1e4,maxX=-1e4,maxY=-1e4
    for(let i=0;i<size;i++){
      const [x,y,z]=verts[i]
      sx[i]=x*u.x+y*u.y+z*u.z
      sy[i]=x*v.x+y*v.y+z*v.z
      sz[i]=x*w.x+y*w.y+z*w.z
      minX=Math.min(minX,sx[i]);maxX=Math.max(maxX,sx[i])
      minY=Math.min(minY,sy[i]);maxY=Math.max(maxY,sy[i])
    }
    for(let i=0;i<size;i++){
      sx[i]=2+(sx[i]-minX)*(res-4)/(maxX-minX)
      sy[i]=2+(sy[i]-minY)*(res-4)/(maxY-minY)
    }
    depth.fill(-20)
    for(const {v:t} of quads){raster(t[0],t[1],t[2]);raster(t[2],t[3],t[0])}
    for(let i=0;i<size;i++){
      const n=normals[i],cos=n[0]*w.x+n[1]*w.y+n[2]*w.z
      if(cos<=0)continue
      const d=depth[Math.round(sy[i])*res+Math.round(sx[i])]-sz[i]
      if(d>.00064/cos+.0001)ao[i]+=cos*Math.max(.2,1-d*3.5)
      total[i]+=cos
    }
  }
  const values=ao.map((a,i)=>1-a/(total[i]||1))
  const smooth=new Float32Array(size),num=new Uint16Array(size)
  for(const {v} of quads)for(let j=0;j<4;j++){
    const a=v[j],b=v[(j+1)%4]
    smooth[a]+=values[b];smooth[b]+=values[a];num[a]++;num[b]++
  }
  return values.map((val,i)=>val*.62+.38*smooth[i]/(num[i]||1))
}
