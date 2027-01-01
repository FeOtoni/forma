// A virtual tape follows the convex envelope of each cross section. Heights
// use coordinates of the original topology, so the tape follows the pose.
export const cuts=[80,73,65,54,44,22,74]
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
export function tape(base,tri,info){
 const sections=cuts.map((y,j)=>{
  const edges=[]
  for(let i=0;i<tri.length;i+=3)for(let k=0;k<3;k++){
   const a=tri[i+k]*3,b=tri[i+(k+1)%3]*3
   if(!(base[a+1]<=y&&base[b+1]>y))continue
   const t=(y-base[a+1])/(base[b+1]-base[a+1])
   const x=base[a]+(base[b]-base[a])*t
   const arm=info[2*tri[i+k]+1]>128
   if(j===1?!arm||x<=0:j===0?false:arm||((j===4||j===5)&&x<=0))continue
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
 // Precompute seven overlapping smooth regional displacement targets.
 // Each vertex moves along the cross-section radius with a shared falloff.
 const ranges=[[74,86],[62,82],[51,75],[43,66],[28,53],[6,31],[65,84]]
 const rest=measure(base,100)
 const targets=cuts.map((level,j)=>{
  const [l,h]=ranges[j],list=[]
  const limb=[1,4,5].includes(j)
  for(let i=0;i<base.length;i+=3){
   const y=base[i+1],arm=info[i/3*2+1]/255
   if(y<=l||y>=h)continue
   const sign=Math.sign(base[i]),x=Math.abs(base[i])
   let w=smooth(y<level?(y-l)/(level-l):(h-y)/(h-level))
   if(j!==0)w*=j===1?arm:1-arm
   if(!w)continue
   let cx=limb?rest[j].x:0
   if(j===1)cx+=(level-y)*.22
   let dx=x-cx,dz=base[i+2]-rest[j].z
   const len=Math.hypot(dx,dz)
   if(len<.1)continue
   const amount=w/(len*2*Math.PI)
   list.push([i,sign*dx*amount,dz*amount])
  }
  return list
 })
 function fit(p,{height,m}){
  const h=height||168
  let rings=measure(p,h)
  const origin=rings.map(q=>q.cm)
  for(let iter=0;iter<6;iter++){
   let changed=false
   rings.forEach(({cm},j)=>{
    if(!m[j]||!cm)return
    const error=clamp(m[j],origin[j]*.81,origin[j]*1.22)-cm
    if(Math.abs(error)<.05)return
    changed=true
    for(const [i,dx,dz] of targets[j]){
     p[i]+=dx*error*90/h;p[i+2]+=dz*error*90/h
     if(j===4||j===5)p[i]=Math.sign(base[i])*Math.max(.04,Math.sign(base[i])*p[i])
    }
   })
   if(!changed)break
   rings=measure(p,h)
  }
  return rings
 }
 return {fit,measure}
}
