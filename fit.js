// A virtual tape follows the convex envelope of each cross section. Heights
// use coordinates of the original topology, so the tape follows the pose.
export const cuts=[79,71,62,50,40,17,72]
const clamp=(t,a,b)=>Math.min(b,Math.max(a,t))
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)}
const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
function hull(points){
 points.sort((a,b)=>a[0]-b[0]||a[1]-b[1])
 const half=seq=>{
  const side=[]
  for(const q of seq){
   while(side.length>1&&cross(side.at(-2),side.at(-1),q)<=0)side.pop()
   side.push(q)
  }
  side.pop()
  return side
 }
 return half(points).concat(half(points.reverse()))
}
export function tape(base,tri){
 const sections=cuts.map((y,j)=>{
  const edges=[]
  for(let i=0;i<tri.length;i+=3)for(let k=0;k<3;k++){
   const a=tri[i+k]*3,b=tri[i+(k+1)%3]*3
   if(!(base[a+1]<=y&&base[b+1]>y))continue
   const t=(y-base[a+1])/(base[b+1]-base[a+1])
   const x=base[a]+(base[b]-base[a])*t
   if(j===1?x<11.5:j===4||j===5?x<=0:j===0?false:Math.abs(x)>10.7)continue
   edges.push([a,b,t])
  }
  return edges
 })
 function measure(p,height){
  return sections.map((es,j)=>{
   const ring=hull(es.map(([a,b,t])=>[0,2,1].map(k=>p[a+k]+(p[b+k]-p[a+k])*t)))
   const cm=ring.reduce((s,q,i)=>{
    const prev=ring[(i+1)%ring.length]
    return s+Math.hypot(q[0]-prev[0],q[1]-prev[1])
   },0)*height/100
   const mid=k=>(Math.max(...ring.map(v=>v[k]))+Math.min(...ring.map(v=>v[k])))/2
   return {cm,ring,x:[1,4,5].includes(j)?mid(0):0,z:mid(1)}
  })
 }
 const bands=[[73,86],[60,78],[50,72],[40,62],[24,50],[5,29],[62,79]]
 const masks=cuts.map((y,j)=>{
  const [l,r]=bands[j],indices=[]
  for(let i=0;i<base.length;i+=3){
   const v=base[i+1],u=Math.abs(base[i])
   if(v<=l||v>=r)continue
   let w=smooth(v<y?(v-l)/(y-l):(r-v)/(r-y))
   const arm=smooth((u-9.7+Math.min(0,v-73)*.56)/2.6)
   if(j===1)w*=arm
   if(j===2||j===6)w*=1-arm
   if(j===3&&u>16)continue
   if(w>0)indices.push([i,w])
  }
  return indices
 })
 function fit(p,{height,m}){
  const h=height||168
  let rings=measure(p,h)
  const origin=rings.map(q=>q.cm)
  for(let iter=0;iter<3;iter++){
   let changed=false
   rings.forEach(({cm,x,z},j)=>{
    if(!m[j]||!cm)return
    const ratio=clamp(m[j],origin[j]*.71,origin[j]*1.36)/cm-1
    if(Math.abs(ratio)<.0004)return
    changed=true
    for(const [i,w] of masks[j]){
     const side=Math.sign(p[i])
     const cx=x+(j===1?.38*(cuts[j]-base[i+1]):0)
     const dx=(Math.abs(p[i])-cx)*w*ratio
     p[i]=side*Math.max(.001,Math.abs(p[i])+dx)
     p[i+2]+=(p[i+2]-z)*w*ratio
    }
   })
   if(!changed)break
   rings=measure(p,h)
  }
  return rings
 }
 return {fit,measure}
}
