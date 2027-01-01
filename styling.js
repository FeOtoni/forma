import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
// A bundle of tapered, independently swept locks and smaller loose strands.
const vector=([x,y,z])=>new T.Vector3(x,y,z)
export function style(root){
 const groups=new Map()
 function add(geo,color){
  if(!groups.has(color))groups.set(color,[])
  groups.get(color).push(geo)
 }
 function lock(points,width,color,tip=.09){
  const curve=new T.CatmullRomCurve3(points.map(vector))
  const g=new T.TubeGeometry(curve,22,width,7,false),a=g.attributes.position
  for(let i=0;i<=22;i++){
   const center=curve.getPointAt(i/22)
   const factor=1-(1-tip)*T.MathUtils.smoothstep(i/22,.6,1)
   for(let j=0;j<8;j++){
    let n=i*8+j,p=new T.Vector3().fromBufferAttribute(a,n).lerp(center,1-factor)
    a.setXYZ(n,p.x,p.y,p.z)
   }
  }
  add(g,color)
 }
 let seed=1842
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 const shades=[0x38241d,0x422d24,0x2e1b17,0x35221c,0x493229]
 for(let i=0;i<148;i++){
  const f=i/148,theta=f*Math.PI*2,rx=Math.cos(theta),ry=Math.sin(theta)
  const front=[rx*4.31,95.65-1.88*Math.abs(rx)**3,6.55-2.52*Math.abs(rx)**2]
  const h=rand()*.18
  const s=Math.sign(rx),abs=Math.abs(rx)
  const cap=ry>0?[front,[rx*4.53+.22,98.12-abs**2*3.38+h,5.6-2.73*abs**2],[rx*4.91+.1,100.25-abs**2*4.35+h,2.1],[rx*4.72,99.5-abs**2*3.42+h,-1.51]]:
   [[rx*4.61,88.55+abs*4.3,-2.7+abs**2*4.55],[rx*4.95,92.7+abs*1.4,-4.72+abs**2*4.9],[rx*5.02,95.25,-5.12+abs**2*4.5],[rx*4.51,96.2,-5.+abs**2*2.75]]
  lock([...cap,[rx*2.4,97.4+ry*1.66,-4.9],[rx*1.23,97.2+ry,-6.2]],.19+rand()*.18,shades[i%5],.5)
 }
 // Part the front away from the eyes, with tapered wisps at the temples.
 for(let j=0;j<52;j++){
  const t=j/52,step=rand()*.11
  lock([[-2.7-.3*t,95.73+t*.29,6.10],[.25-t*1.7,96.85+1.58*t+step,6.88-1.05*t],[3.1-.99*t,96.3+t*2.25,6.11-1.22*t],[4.8-.41*t,94.73+2.46*t,3.66-.75*t],[4.76-.20*t,94.57+2.4*t,1.24],[3.1,96.41,-3.36]],.10+rand()*.13,shades[j%5])
 }
 for(let i=0;i<47;i++){
  const t=i*2.4,r=2.15*Math.sqrt(rand()),a=Math.cos(t)*r,b=Math.sin(t)*r
  lock([[a*.4,97+b*.4,-6.3],[a*.78,97.48+b*.65,-8.25],[a,97.1+b,-10.55],[a+.35,95+b,-11.8+b*.4],[a-.3,91+b,-11.35+b*.75],[a+1.35,87+b,-10.15+b],[a+.8,80.55+rand()*6,-10.37+b]],.34+rand()*.55,shades[i%5])
 }
 add(new T.SphereGeometry(1,24,14).scale(1.74,1.65,1.19).translate(0,97.1,-6.4),0x272434)
 for(let s of [-1,1]){
  for(let j=0;j<4;j++){
   const x=4.6+j*.09
   lock([[s*3.55,96,4.9],[s*x,94.35,3.97],[s*(x+.11),91.65,4.1-j*.28],[s*(x-.42),89.7+j*.37,4.2],[s*4.16,88.4+j*.57,4.6]],.10,shades[j])
  }
  // Low profile running shoes, shaped knit upper and outsole
  const center=6.9*s
  for(let layer=0;layer<2;layer++){
   const sections=[[-3.45,.28,2.35],[-3.15,1.66,4.82],[-1.3,2.2,5.85],[.8,2.4,5.44],[2.8,2.38,5.55],[5.4,2.43,3.55],[7.6,2.72,2.65],[9.8,2.55,2.35],[11.2,1.68,2.13],[11.64,.12,2.09]]
   const pts=[],idx=[],N=28
   for(let i=0;i<sections.length;i++){
    let [z,w,high]=sections[i]
    const lift=Math.max(0,z-8)*.23+Math.max(0,-z-1.8)*.44
    const lo=(layer?.86:-.52)+lift,hi=layer?high+.23:1.16+.83*Math.exp(-((z+1)**2)/11)+lift
    for(let j=0;j<N;j++){
     const a=j*Math.PI*2/N,flat=x=>Math.sign(x)*Math.pow(Math.abs(x),layer?.8:.5)
     pts.push(center+s*.061*z+flat(Math.cos(a))*(w+(layer?0:.18)),lo+(hi-lo)*(.5+.5*flat(Math.sin(a))),z)
     if(i){
      const m=i*N+j,n=i*N+(j+1)%N
      idx.push(m-N,n-N,m,m,n-N,n)
     }
    }
   }
   for(let j=1;j<N-1;j++){
    const m=(sections.length-1)*N
    idx.push(0,j+1,j,m,m+j,m+j+1)
   }
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setIndex(idx);g.computeVertexNormals()
   add(g,layer?0xb0acbb:0xf2eee9)
  }
  lock([[center-1.45,3.4,-2.93],[center,3.87,-3.24],[center+1.45,3.4,-2.93]],.19,0x68637d,.9)
  for(let o of [-1,1])for(let j=0;j<3;j++){
   lock([[center+o*2.36+s*.19,1.54,3+j*.75],[center+o*2.31+s*.18,2.56,2.31+j*.75],[center+o*2.09+s*.12,3.29,1.77+j*.75]],.125,0xe8e5ee,.88)
  }
  for(let j=0;j<4;j++)lock([[-1.13+center,4.6-.54*j,3.3+j*.89],[center,5.4-.59*j,3.3+j*.89],[center+1.1,4.6-.54*j,3.3+j*.89]],.119,0xffffff,.9)
 }
 for(const [color,list] of groups){
  list.forEach(g=>g.deleteAttribute('uv'))
  const mesh=new T.Mesh(mergeGeometries(list),new T.MeshStandardMaterial({color,roughness:.73,side:T.DoubleSide}))
  root.add(mesh)
 }
}
