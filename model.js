import * as T from 'three'
export async function init(canvas,select){
const bin=await (await fetch('/figure.bin')).arrayBuffer()
const n=new Uint16Array(bin)[0],p=Float32Array.from(new Int16Array(bin,2,3*n),v=>v/250),idx=new Uint16Array(bin,2+6*n)
const g=new T.BufferGeometry()
for(let i=0;i<p.length;i+=3){
 let x=Math.abs(p[i]),s=Math.sign(p[i]),y=p[i+1]
 if(x>10&&y>50){
  let a=-.42*T.MathUtils.smoothstep(x,10,16)
  p[i]=s*(11+Math.cos(a)*(x-11)-Math.sin(a)*(y-80))
  p[i+1]=80+Math.sin(a)*(x-11)+Math.cos(a)*(y-80)
 }else if(y<47)p[i]-=s*.094*(47-y)
 p[i+1]-=50
}
g.setAttribute('position',new T.BufferAttribute(p,3));g.setIndex(new T.BufferAttribute(idx,1));g.computeVertexNormals()
const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true})
renderer.setPixelRatio(Math.min(2,devicePixelRatio))
const scene=new T.Scene(),cam=new T.OrthographicCamera(-50,50,53,-53,.1,500)
cam.position.z=200
const mat=new T.ShaderMaterial({uniforms:{chosen:{value:-1}},vertexShader:`
 varying vec3 N,P;
 void main(){N=normalMatrix*normal; P=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
`,fragmentShader:`
 varying vec3 N,P;
 uniform float chosen;
 void main(){
 vec3 n=normalize(N);float x=abs(P.x),y=P.y+50.;
 bool arm=x>10.8&&y>41.;
 float part=y>84.?-2.:y>76.?0.:arm?1.:y>55.?2.:y>46.?3.:y>27.?4.:5.;
 float rim=pow(1.-max(n.z,0.),2.);
 float k=max(0.,dot(n,normalize(vec3(-.65,.75,.48))));
 float h=max(0.,dot(n,normalize(vec3(.75,.25,.35))));
 vec3 col=vec3(.23,.18,.38)+k*vec3(.53,.51,.64)+h*vec3(.32,.27,.56);
 col+=pow(k,14.)*.34+pow(h,20.)*.25;
 float upper=76.8+smoothstep(3.,6.,x)*7.-smoothstep(8.,10.5,x)*9.;
 bool suit=(!arm&&y>67.5&&y<upper)||(y<60.&&y>37.5&&x<12.4);
 if(suit){
 col*=vec3(.42,.33,.60);
 if(abs(y-59.)<.2||abs(y-38.2)<.16||abs(y-68.3)<.13||abs(y-upper)<.2)col+=vec3(.24,.2,.35);
 }
 if(part==chosen)col+=vec3(.39,.12,.48);
 col+=rim*vec3(.54,.52,.94);
 gl_FragColor=vec4(col,1.);
 }`})
const mesh=new T.Mesh(g,mat);scene.add(mesh)
let angle=.08,zoom=1,frame
function draw(){
 const w=canvas.clientWidth,b=canvas.clientHeight;if(!w||!b)return
 const v=Math.max(53,23*b/w)/zoom
 cam.top=v;cam.bottom=-v;cam.right=v*w/b;cam.left=-cam.right;cam.updateProjectionMatrix()
 mesh.rotation.y=angle;renderer.render(scene,cam)
}
new ResizeObserver(()=>{renderer.setSize(canvas.clientWidth,canvas.clientHeight,false);draw()}).observe(canvas)
let x,start
canvas.onpointerdown=e=>{cancelAnimationFrame(frame);start=x=e.clientX;canvas.setPointerCapture(e.pointerId)}
canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId)){angle+=(e.clientX-x)*.014;x=e.clientX;draw()}}
canvas.onpointerup=e=>{
 if(Math.abs(start-e.clientX)>5)return
 let b=canvas.getBoundingClientRect(),ray=new T.Raycaster()
 ray.setFromCamera({x:2*(e.clientX-b.left)/b.width-1,y:1-2*(e.clientY-b.top)/b.height},cam)
 let hit=ray.intersectObject(mesh)[0]
 if(hit){let {x,y}=mesh.worldToLocal(hit.point);y+=50;select(y>76?0:Math.abs(x)>10.8&&y>41?1:y>55?2:y>46?3:y>27?4:5)}
}
return {focus(i){mat.uniforms.chosen.value=i;draw()},rotate(target){
 cancelAnimationFrame(frame)
 let from=angle,delta=Math.atan2(Math.sin(target-angle),Math.cos(target-angle)),t=performance.now()
 function step(){let a=Math.min(1,(performance.now()-t)/460);angle=from+delta*a*a*(3-2*a);draw();if(a<1)frame=requestAnimationFrame(step)}step()
}}
}
