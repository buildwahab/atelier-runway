// Catmull-Clark on the welded surface. UVs are face-varying, so seams remain split.
export function subdivide(points,faces,uvs) {
  const size=points[0].length
  const empty=()=>new Float64Array(size)
  function combine(list) {
    const out=empty()
    for(let v of list)for(let i=0;i<size;i++)out[i]+=v[i]/list.length
    return out
  }
  const links=points.map(()=>new Set()), adj=points.map(()=>[])
  const centers=faces.map(f=>combine(f.verts.map(i=>points[i])))
  const ids=new Map(),edges=[]
  const key=(a,b)=>a<b?a*points.length+b:b*points.length+a
  for(let fi=0;fi<faces.length;fi++){
    const {verts}=faces[fi]
    for(let j=0;j<verts.length;j++){
      const a=verts[j],b=verts[(j+1)%verts.length],k=key(a,b)
      if(!ids.has(k)){
        ids.set(k,edges.length)
        edges.push([points[a],points[b]])
        links[a].add(points[b]);links[b].add(points[a])
      }
      edges[ids.get(k)].push(centers[fi])
      adj[a].push(centers[fi])
    }
  }
  const verts=points.map((v,i)=>{
    const count=links[i].size
    const avg=combine(links[i].size?[...links[i]]:[]),mid=combine(adj[i])
    return Float64Array.from(v,(x,j)=>count?(mid[j]+avg[j]+(count-2)*x)/count:x)
  })
  const edgeStart=verts.length
  for(const pair of edges)verts.push(combine(pair))
  const faceStart=verts.length,quads=[]
  const uvMid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2]
  for(let fi=0;fi<faces.length;fi++){
    const {verts:v,tex}=faces[fi],uv=tex.map(i=>uvs[i])
    const center=uvMid(uvMid(uv[0],uv[1]),uvMid(uv[2],uv[3]))
    verts.push(centers[fi])
    for(let j=0;j<4;j++){
      const a=(j+1)%4,b=(j+3)%4
      quads.push({v:[v[j],edgeStart+ids.get(key(v[j],v[a])),faceStart+fi,edgeStart+ids.get(key(v[b],v[j]))],
        uv:[uv[j],uvMid(uv[j],uv[a]),center,uvMid(uv[b],uv[j])]})
    }
  }
  return {verts,quads}
}

export function normals(verts,quads) {
  const n = verts.map(()=>[0,0,0])
  for(const {v} of quads) {
    const a=verts[v[0]],b=verts[v[1]],c=verts[v[2]],d=verts[v[3]]
    const ax=c[0]-a[0],ay=c[1]-a[1],az=c[2]-a[2],bx=d[0]-b[0],by=d[1]-b[1],bz=d[2]-b[2]
    for(let i of v){
      n[i][0]+=ay*bz-az*by
      n[i][1]+=az*bx-ax*bz
      n[i][2]+=ax*by-ay*bx
    }
  }
  for(let v of n){const l=Math.hypot(...v)||1;for(let i=0;i<3;i++)v[i]/=l}
  return n
}
