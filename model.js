import {tape} from './fit.js'
import * as T from 'three'
import {shape,reshape,decode,palette} from './avatar.js'
import {vertexShader,fragmentShader} from './studio.js'
import {style} from './styling.js'
import {anchors} from './anchors.js'
export async function init(canvas,select,side){
 const [bin,face]=await Promise.all([fetch('/studio.bin').then(r=>r.arrayBuffer()),new T.TextureLoader().loadAsync('/face.webp')])
 const {base,targets,idx,uv,info}=decode(bin)
 const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true})
 renderer.setPixelRatio(Math.min(2.5,devicePixelRatio))
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-50,50,55,-55,.1,500)
 cam.position.z=200
 const fitter=tape(base,idx,info)
 const root=new T.Group()
 style(root)
 scene.add(new T.HemisphereLight(0xffeee3,0xffe0e0,1.48))
 const sun=new T.DirectionalLight(0xfff4ec,2.02);sun.position.set(-3,5,4);scene.add(sun)
 const rim=new T.DirectionalLight(0xe1e5ff,2.11);rim.position.set(4,4,-4);scene.add(rim)
 function figure(group){
  const g=new T.BufferGeometry(),p=base.slice()
  g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('rest',new T.BufferAttribute(base,3));g.setIndex(new T.BufferAttribute(idx,1))
  g.setAttribute('uv',new T.BufferAttribute(uv,2))
  g.setAttribute('tag',new T.Uint8BufferAttribute(info,2))
  const uniforms={portrait:{value:face},chosen:{value:-1},showMap:{value:1},levels:{value:Array(8).fill(0)},hues:{value:palette.map(hex=>new T.Color(hex).convertLinearToSRGB())}}
  const mesh=new T.Mesh(g,new T.ShaderMaterial({uniforms,vertexShader,fragmentShader}))
  group.add(mesh);scene.add(group)
  let last='',rings,animation
  function update(s,map){
   uniforms.levels.value=s.levels;uniforms.showMap.value=+map
   const config=shape(s),key=JSON.stringify(config)
   if(key!==last){
    cancelAnimationFrame(animation)
    const tween=last!==''&&group===root&&group.visible&&!canvas.closest('dialog')&&!before.group.visible&&!matchMedia('(prefers-reduced-motion: reduce)').matches
    const start=tween?p.slice():null
    last=key;reshape(base,targets,p,config);rings=fitter.fit(p,config)
    if(tween){
     const end=p.slice(),begin=performance.now()
     p.set(start)
     function morph(now){
      const w=T.MathUtils.smoothstep(now-begin,0,310)
      for(let i=0;i<p.length;i++)p[i]=start[i]+(end[i]-start[i])*w
      g.attributes.position.needsUpdate=true;g.computeVertexNormals();g.computeBoundingSphere();draw()
      if(w<1)animation=requestAnimationFrame(morph)
     }
     animation=requestAnimationFrame(morph)
    }
    g.attributes.position.needsUpdate=true;g.computeVertexNormals();g.computeBoundingSphere()
   }
   return rings
  }
  return {group,update,mesh,uniforms}
 }
 const before=figure(root.clone()),current=figure(root),{mesh,uniforms}=current
 before.group.visible=false
 const labels=anchors(mesh,info,canvas)
 const ribbon=new T.LineLoop(new T.BufferGeometry(),new T.LineBasicMaterial({color:0xfffbdd,transparent:true,opacity:.88,depthTest:false}))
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
 let angle=0,frame
 function draw(){
  const w=canvas.clientWidth,b=canvas.clientHeight;if(!w||!b||!rings)return
  const pair=before.group.visible
  const v=Math.max(54, (pair?48:24)*b/w),dx=pair?v*w/b*.5:0
  cam.top=v+50.6;cam.bottom=50.6-v;cam.right=v*w/b;cam.left=-cam.right;cam.updateProjectionMatrix()
  root.position.x=dx;before.group.position.x=-dx
  root.rotation.y=before.group.rotation.y=angle;renderer.render(scene,cam)
  if(!pair&&!canvas.closest('dialog'))labels.project(angle,b/(2*v),w,b)
 }
 function update(s,map,compare){
  before.group.visible=!!compare
  if(compare)before.update(compare,false)
  rings=current.update(s,map);highlightTape(measuring);draw();return rings
 }
 new ResizeObserver(()=>{if(canvas.clientWidth&&canvas.clientHeight){renderer.setSize(canvas.clientWidth,canvas.clientHeight,false);draw()}}).observe(canvas)
 let x,start
 canvas.onpointerdown=e=>{cancelAnimationFrame(frame);start=x=e.clientX;canvas.setPointerCapture(e.pointerId)}
 canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId)){angle+=(e.clientX-x)*.014;x=e.clientX;draw()}}
 canvas.onpointerup=e=>{
  if(canvas.closest('dialog'))return
  if(Math.abs(start-e.clientX)>5){side(Math.cos(angle)<0);return}
  if(before.group.visible)return
  let b=canvas.getBoundingClientRect(),ray=new T.Raycaster()
  ray.setFromCamera({x:2*(e.clientX-b.left)/b.width-1,y:1-2*(e.clientY-b.top)/b.height},cam)
  const hit=ray.intersectObject(mesh)[0]
  if(!hit)return
  const part=labels.part(hit.face.a)
  if(part>=0)select(part)
 }
 return {update,measure(j){highlightTape(j);draw()},focus(i){uniforms.chosen.value=i;draw()},rotate(target){
  cancelAnimationFrame(frame)
  let from=angle,delta=Math.atan2(Math.sin(target-angle),Math.cos(target-angle)),t=performance.now()
  function step(){let a=Math.min(1,(performance.now()-t)/420);angle=from+delta*a*a*(3-2*a);draw();if(a<1)frame=requestAnimationFrame(step)}step()
 }}
}
