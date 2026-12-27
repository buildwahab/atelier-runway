// Slice the posed surface in metres. Store a convex radial support field for
// skirts around both legs, plus separate arm bounds and upper-body landmarks.
export function sections(verts,quads) {
  const n=96, min=.04, step=.005, rows=299
  const body=Array.from({length:rows},()=>[]), left=body.map(()=>[]),right=body.map(()=>[]),legs=[body.map(()=>[]),body.map(()=>[])]
  for(let {v} of quads) {
    for(let j=0;j<4;j++){
      const a=verts[v[j]],b=verts[v[(j+1)%4]]
      if(a[1]>=b[1]) continue
      const first=Math.max(0,Math.ceil((a[1]-min)/step)),last=Math.min(rows,Math.ceil((b[1]-min)/step))
      for(let i=first;i<last;i++){
        const y=min+step*i,t=(y-a[1])/(b[1]-a[1]),x=a[0]+(b[0]-a[0])*t,z=a[2]+(b[2]-a[2])*t,arm=a[6]+(b[6]-a[6])*t
        if(arm>.42)(x<0?left:right)[i].push([x,z])
        else {
          body[i].push([x,z])
          if(y<.87)legs[+(a[7]+(b[7]-a[7])*t>0)][i].push([x,z])
        }
      }
    }
  }
  const dx=Array.from({length:n},(_,i)=>Math.sin(2*Math.PI*i/n)), dz=dx.map((_,i)=>Math.cos(2*Math.PI*i/n))
  const bounds=(line)=>{
    const xs=line.map(p=>p[0]),zs=line.map(p=>p[1])
    return line.length?[Math.min(...xs),Math.max(...xs),Math.min(...zs),Math.max(...zs)]:[0,0,0,0]
  }
  const data=body.map((points,idx)=>{
    const [x1,x2,z1,z2]=bounds(points)
    const x=(x1+x2)/2,z=(z1+z2)/2
    const limits=dx.map((a,i)=>Math.max(...points.map(([px,pz])=>a*(px-x)+dz[i]*(pz-z))))
    const radius=dx.map((a,i)=>{
      let min=2
      for(let j=0;j<n;j++){
        const d=a*dx[j]+dz[i]*dz[j]
        if(d>0)min=Math.min(min,limits[j]/d)
      }
      return min
    })
    return [x,z,...bounds(left[idx]),...bounds(right[idx]),...radius]
  })
  // Narrower hulls for a pair of separate leg or sleeve simulations.
  function limb(points,start,end) {
    const out=[],count=48
    const round=x=>Math.round(x*1e5)
    for(let i=start;i<=end;i++){
      const line=points[i]
      const [x1,x2,z1,z2]=bounds(line),x=(x1+x2)/2,z=(z1+z2)/2
      const support=Array.from({length:count},(_,k)=>Math.max(...line.map(([a,b])=>dx[k*2]*(a-x)+dz[k*2]*(b-z))))
      const radius=Array.from({length:count},(_,k)=>{
        let d=2
        for(let j=0;j<count;j++){
          const mul=dx[2*k]*dx[2*j]+dz[2*k]*dz[2*j]
          if(mul>0)d=Math.min(d,support[j]/mul)
        }
        return d
      })
      out.push([x,z,...radius].map(round))
    }
    return {min:min+start*step,data:out}
  }
  const limbs=[limb(legs[0],12,162),limb(legs[1],12,162),limb(left,167,260),limb(right,167,260)]
  return {min,step,n,rows,limbs,data:data.map(line=>line.map(v=>Math.round(v*100000)))}
}
