import {Raycaster,Vector3} from 'three'
// Select surface vertices once in the neutral pose. A marker always follows
// the same vertex through weight, circumference and orientation changes.
export function anchors(mesh,info,canvas){
 const {rest,position}=mesh.geometry.attributes
 function part(i){
  const x=Math.abs(rest.getX(i)),y=rest.getY(i),front=rest.getZ(i)>1
  if(y>84||y<6)return -1
  if(y>76&&x>8)return 0
  if(info[2*i+1]>100)return y>56?1:-1
  return y>=66.7?(front?6:7):y>56?2:y>47&&!front?3:y>27?4:5
 }
 const marks=[
  [11.3,80.35,2,-3.5], [12.3,73,1.65,-4.1], [2.75,63.7,7.2,null],
  [5.4,54.1,null,-7.2], [5.71,40.4,5.25,-4.55], [6.2,21.65,2.65,-4.4],
  [4.6,74.4,9.5,null], [4.95,75,null,-6]
 ]
 function closest(x,y,z,id,check){
  let best=Infinity,hit=-1
  for(let i=0;i<rest.count;i++){
   if(Math.abs(rest.getY(i)-y)>2.8||check&&part(i)!==id)continue
   const d=(rest.getX(i)-x)**2+(rest.getY(i)-y)**2+(rest.getZ(i)-z)**2
   if(d<best){best=d;hit=i}
  }
  return hit
 }
 const build=measure=>marks.map(([x,y,front,back],i)=>{
  if(measure&&i===3)front=5.3
  if(measure&&i===2)back=-4
  const list=[]
  for(const s of [-1,1]){
   for(const z of [front,back])if(z!=null)list.push(closest(s*x,y,z,i,!measure||i===1))
   if([0,1,4,5].includes(i)||measure&&i!==7)
    list.push(closest(s*[13,15.3,8,11.4,10,9.65,9][i],y,i===1?-1:0,i,!measure||i===1))
  }
  return list.filter(n=>n>=0)
 })
 const heat=build(false),size=build(true)
 const ray=new Raycaster(),world=new Vector3(),ns=new Vector3(),down=new Vector3(0,0,-1)
 const pins=document.getElementById('pins')
 function visible(i){
  world.fromBufferAttribute(position,i).applyMatrix4(mesh.matrixWorld)
  ray.set(world.clone().addScaledVector(down,-130),down)
  ray.far=129.94
  return !ray.intersectObject(mesh,false).length
 }
 function project(angle,k,w,h){
  if(pins.hidden||!pins.children.length)return
  let svg=pins.querySelector('svg')
  if(!svg){
   svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
   pins.prepend(svg)
  }
  const list=document.getElementById('heat').classList.contains('selected')?heat:size
  const rows=[[],[]]
  for(const pin of pins.querySelectorAll('button')){
   const id=+pin.dataset.part,right=pin.classList.contains('right')
   if(list===heat&&[2,3,6,7].includes(id)&&Math.abs(Math.cos(angle))<.32){pin.hidden=true;continue}
   const ranks=list[id].map(i=>{
    ns.fromBufferAttribute(mesh.geometry.attributes.normal,i).transformDirection(mesh.matrixWorld)
    const x=position.getX(i)*Math.cos(angle)+position.getZ(i)*Math.sin(angle)
    return {i,score:ns.z>.18?ns.z+(right?x:-x)*.078:-100}
   }).filter(n=>n.score>-2).sort((a,b)=>b.score-a.score)
   const mark=ranks.find(n=>visible(n.i))
   pin.hidden=!mark
   if(!mark)continue
   const x=w*.5+world.x*k,y=h*.5+(50.6-world.y)*k
   rows[+right].push({pin,x,y,color:pin.style.getPropertyValue('--accent')})
  }
  let lines=''
  for(const [index,group] of rows.entries()){
   group.sort((a,b)=>a.y-b.y)
   let end=0
   for(const {pin,x,y,color} of group){
    const ty=Math.max(end+pin.offsetHeight*.5,y)
    end=ty+pin.offsetHeight*.5+5
    pin.style.top=ty+'px'
    const ox=pin.offsetLeft+(index?0:pin.offsetWidth)
    lines+='<path d="M'+ox+' '+ty+' L'+x+' '+y+'" stroke="'+color+'" stroke-opacity=".78" stroke-width="1.1"/><circle cx="'+x+'" cy="'+y+'" r="3.4" fill="'+color+'" stroke="#15151b" stroke-width="1.2"/>'
   }
  }
  svg.innerHTML=lines
 }
 return {project,part}
}
