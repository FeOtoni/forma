import {tape} from './fit.js'
import * as T from 'three'
import {shape,reshape,palette} from './avatar.js'
const vertexShader=`
 attribute vec3 rest;
 varying vec3 N,P;
 void main(){N=normalMatrix*normal; P=rest;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
`
const fragmentShader=`
 varying vec3 N,P;
 uniform float chosen;
 uniform float levels[8];
 uniform vec3 hues[8];
 uniform float showMap;
 float band(float x,float a,float b,float softness){
   return smoothstep(a-softness,a+softness,x)*(1.-smoothstep(b-softness,b+softness,x));
 }
 float oval(vec2 p,vec2 center,vec2 radius){
   return 1.-smoothstep(.65,1.14,length((p-center)/radius));
 }
 void main(){
  vec3 n=normalize(N);float x=abs(P.x),y=P.y,z=P.z;
  bool arm=x>10.9&&y>51.;
  float rim=pow(1.-max(n.z,0.),2.);
  float k=max(0.,dot(n,normalize(vec3(-.65,.78,.48))));
  float h=max(0.,dot(n,normalize(vec3(.8,.25,.35))));
  float sheen=pow(k,13.)*.32+pow(h,16.)*.23;
  vec3 col=vec3(.29,.21,.43)+k*vec3(.56,.52,.61)+h*vec3(.32,.30,.49)+sheen;
  float upper=78.2+smoothstep(1.,7.,x)*5.8-smoothstep(7.,10.,x)*10.;
  bool shirt=!arm&&y>67.&&y<upper;
  bool leggings=!arm&&y<60.5&&y>6.2;
  if(shirt||leggings){
   col=vec3(.105,.085,.20)+vec3(.3,.26,.41)*(k+.68*h)+sheen*.44;
   float seam=min(min(abs(y-59.7),abs(y-6.8)),min(abs(y-68.),abs(y-upper)));
   col+=vec3(.38,.33,.58)*(1.-smoothstep(.03,.26,seam));
   if(leggings&&y>56.)col*=.65;
   if(shirt)col*=.83;
   if(leggings&&y<45.)col+=vec3(.13,.11,.24)*smoothstep(10.,11.4,x);
  }
  if(y>96.8-(1.-smoothstep(-1.,4.,z))*8.-x*.28){
   col=vec3(.075,.045,.14)+vec3(.22,.14,.32)*(k*.8+h*.6+sheen+.05*sin(x*19.+z*6.));
  }
  vec2 p=vec2(x,y);
  bool front=z>2.4;
  int id=0; float mask=0.;
  if(y>76.&&y<85.&&x>8.){
   id=0;mask=oval(p,vec2(12.2,79.4),vec2(4.,4.1));
  }else if(arm){
   id=1;mask=band(y,67.,76.2,1.25)*band(x+.64*y,57.,67.,1.);
  }else if(y>=66.4&&y<84.){
   id=front?6:7;
   mask=front?oval(p,vec2(4.6,72.8),vec2(5.,4.5)):band(y,66.4,81.,2.)*band(x,1.,9.,1.2);
  }else if(y>=55.){
   id=2;mask=band(y,55.,66.7,1.3)*(front?1.:.5);
  }else if(y>=45.){
   id=3;mask=band(y,45.,54.8,1.6)*(front?.59:1.);
  }else if(y>=26.){
   id=4;mask=band(y,28.4,44.6,2.)*band(x,2.7,11.,1.6);
  }else{
   id=5;mask=band(y,11.,24.,2.5);
  }
  float progress=levels[id];
  float highlight=chosen==float(id)?1.:0.;
  if(y>=81.&&x<7.)mask=0.;
  float tint=max(highlight,showMap*(.13+.87*sqrt(progress)));
  vec3 color=hues[id]*(.48+.56*k+.36*h)+sheen*.6;
  col=mix(col,color,mask*tint);
  col+=mix(vec3(.50,.43,.86),hues[id],mask*tint)*rim*.87;
  gl_FragColor=vec4(col,1.);
 }`
export async function init(canvas,select,side){
 const [bin,delta]=await Promise.all(['figure','morph'].map(async n=>(await fetch('/'+n+'.bin')).arrayBuffer()))
 const n=new Uint16Array(bin)[0],base=Float32Array.from(new Int16Array(bin,2,3*n),v=>v/250),idx=new Uint16Array(bin,2+6*n)
 const g=new T.BufferGeometry(),p=base.slice(),morphs=new Int16Array(delta)
 g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('rest',new T.BufferAttribute(base,3));g.setIndex(new T.BufferAttribute(idx,1))
 const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true})
 renderer.setPixelRatio(Math.min(2,devicePixelRatio))
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-50,50,55,-55,.1,500)
 cam.position.z=200
 const uniforms={chosen:{value:-1},showMap:{value:1},levels:{value:Array(8).fill(0)},hues:{value:palette.map(hex=>new T.Color(hex).convertLinearToSRGB())}}
 const mesh=new T.Mesh(g,new T.ShaderMaterial({uniforms,vertexShader,fragmentShader}))
 const root=new T.Group();scene.add(root);root.add(mesh)
 const hair=new T.MeshPhongMaterial({color:0x322052,specular:0x6954a1,shininess:32})
 for(const [y,z,a,b,d] of [[45.95,2.35,5.03,4.62,5.46],[49.4,-1.6,3.8,3.66,3.7]]){
  const bun=new T.Mesh(new T.SphereGeometry(1,40,24),hair)
  bun.position.set(0,y,z);bun.scale.set(a,b,d);root.add(bun)
 }
 scene.add(new T.AmbientLight(0xffffff,.95))
 const sun=new T.DirectionalLight(0xededff,2);sun.position.set(-3,4,3);scene.add(sun)
 const neighbors=Array.from({length:n},()=>new Set())
 for(let i=0;i<idx.length;i+=3)for(let j=0;j<3;j++){
  let a=idx[i+j],b=idx[i+(j+1)%3];neighbors[a].add(b);neighbors[b].add(a)
 }
 const fitter=tape(base,idx)
 const ribbon=new T.LineLoop(new T.BufferGeometry(),new T.LineBasicMaterial({color:0xfffbdd,transparent:true,opacity:.9,depthTest:false}))
 root.add(ribbon);ribbon.visible=false;ribbon.renderOrder=5
 let rings,measuring=-1
 function highlightTape(j){
  measuring=j
  const section=rings?.[j]
  ribbon.visible=!!section
  if(!section)return
  ribbon.geometry.dispose()
  ribbon.geometry=new T.BufferGeometry().setFromPoints(section.ring.map(([x,z,y])=>new T.Vector3(x,y,z)))
 }
 const tmp=p.slice()
 function relax(){
  for(let pass=0;pass<5;pass++){
   tmp.set(p)
   for(let i=0;i<n;i++){
    const y=base[i*3+1]
    if(y>85||y<6||(y>50&&Math.abs(base[i*3])>24))continue
    const w=y>40&&y<58?.62:y>67&&y<79?.72:.36
    for(let j=0;j<3;j++){
     let v=0;for(let a of neighbors[i])v+=tmp[a*3+j]
     p[i*3+j]=tmp[i*3+j]*(1-w)+v/neighbors[i].size*w
    }
   }
  }
 }
 let angle=.03,frame,geometryFrame,last='',hasShape=false
 function draw(){
  const w=canvas.clientWidth,b=canvas.clientHeight;if(!w||!b||!hasShape)return
  const v=Math.max(54.5,26*b/w)
  cam.top=v+1;cam.bottom=1-v;cam.right=v*w/b;cam.left=-cam.right;cam.updateProjectionMatrix()
  root.rotation.y=angle;renderer.render(scene,cam)
 }
 function update(s,map){
  uniforms.levels.value=s.levels;uniforms.showMap.value=+map
  const config=shape(s),key=JSON.stringify(config)
  if(key===last){draw();return rings}
  last=key;cancelAnimationFrame(geometryFrame)
  const prev=p.slice()
  reshape(base,morphs,p,config);relax();rings=fitter.fit(p,config);highlightTape(measuring)
  const target=p.slice(),start=performance.now(),animate=hasShape&&!matchMedia('(prefers-reduced-motion: reduce)').matches
  hasShape=true
  function step(){
   const t=animate?T.MathUtils.smoothstep(performance.now()-start,0,360):1
   for(let i=0;i<p.length;i++)p[i]=prev[i]+(target[i]-prev[i])*t
   g.attributes.position.needsUpdate=true;g.computeVertexNormals();g.computeBoundingSphere();draw()
   if(t<1)geometryFrame=requestAnimationFrame(step)
  }
  step();return rings
 }
 new ResizeObserver(()=>{if(canvas.clientWidth&&canvas.clientHeight){renderer.setSize(canvas.clientWidth,canvas.clientHeight,false);draw()}}).observe(canvas)
 let x,start
 canvas.onpointerdown=e=>{cancelAnimationFrame(frame);start=x=e.clientX;canvas.setPointerCapture(e.pointerId)}
 canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId)){angle+=(e.clientX-x)*.014;x=e.clientX;draw()}}
 canvas.onpointerup=e=>{
  if(canvas.closest('dialog'))return
  if(Math.abs(start-e.clientX)>5){side(Math.cos(angle)<0);return}
  let b=canvas.getBoundingClientRect(),ray=new T.Raycaster()
  ray.setFromCamera({x:2*(e.clientX-b.left)/b.width-1,y:1-2*(e.clientY-b.top)/b.height},cam)
  const hit=ray.intersectObject(mesh)[0]
  if(!hit)return
  let {x,y,z}=new T.Vector3().fromBufferAttribute(g.attributes.rest,hit.face.a)
  if(y>84||y<6)return
  select(y>76&&Math.abs(x)>8?0:Math.abs(x)>10.9&&y>51?1:y>=66.4?(z>2.4?6:7):y>=55?2:y>=45?3:y>=26?4:5)
 }
 return {update,measure(j){highlightTape(j);draw()},focus(i){uniforms.chosen.value=i;draw()},rotate(target){
  cancelAnimationFrame(frame)
  let from=angle,delta=Math.atan2(Math.sin(target-angle),Math.cos(target-angle)),t=performance.now()
  function step(){let a=Math.min(1,(performance.now()-t)/460);angle=from+delta*a*a*(3-2*a);draw();if(a<1)frame=requestAnimationFrame(step)}step()
 }}
}
