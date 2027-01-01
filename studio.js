// Warm key, broad fill and soft cool back light. All swatches below are sRGB.
export const vertexShader=`
 attribute vec3 rest;
 attribute vec2 tag;
 varying vec2 coord,meta;
 varying vec3 N,P,F;
 void main(){
  N=normalMatrix*normal;P=rest;F=position;coord=uv;meta=tag;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`
export const fragmentShader=`
 varying vec3 N,P,F;
 varying vec2 coord,meta;
 uniform sampler2D portrait;
 uniform float chosen,levels[8],showMap;
 uniform vec3 hues[8];
 float ss(float a,float b,float v){return smoothstep(a,b,v);}
 float band(float x,float a,float b,float s){return ss(a-s,a+s,x)*(1.-ss(b-s,b+s,x));}
 float ellipse(vec2 p,vec2 c,vec2 r){return 1.-ss(.56,1.07,length((p-c)/r));}
 float line(float d,float w){return 1.-ss(w,w+max(fwidth(d),.045),abs(d));}
 float sq(float x){return x*x;}
 void main(){
  vec3 n=normalize(N);
  float x=abs(P.x), y=P.y, z=P.z,arm=meta.y/255.;
  bool front=z>1.;
  float k=dot(n,normalize(vec3(-.62,.88,.74)));
  float fill=dot(n,normalize(vec3(.86,.42,.54)));
  float edge=max(0.,dot(n,normalize(vec3(.76,.42,-.52))));
  float soft=.76*ss(-.75,1.,k)+.34*ss(-.7,1.,fill);
  vec3 shade=vec3(.50,.425,.41)+vec3(.52,.575,.60)*soft+vec3(.31,.31,.34)*edge*edge;
  float spec=.045*pow(max(0.,dot(n,normalize(vec3(-.31,.58,.90)))),12.);
  vec3 skin=vec3(.89,.664,.54);
  vec3 base=skin;
  if(meta.x>3.5&&meta.x<4.5){
   vec3 tex=texture2D(portrait,coord).rgb;
   base=mix(skin,tex*vec3(1.04,.94,.88),ss(85.,87.,y));
   spec*=.5;
   base*=1.-.32*ellipse(vec2(x,y),vec2(1.83,93.75),vec2(1.21,.39))*ss(4.,6.,z);
   base*=1.-vec3(.04,.155,.13)*ellipse(vec2(x,y),vec2(.6,89.9),vec2(1.1,.62))*ss(4.,6.,z);
  }else if(meta.x>.5&&meta.x<3.5){
   base=meta.x>2.5?vec3(.83,.76,.68):meta.x>1.5?vec3(.055,.027,.025):vec3(.155,.09,.06);
   spec+=.5*pow(max(0.,dot(n,normalize(vec3(-.21,.34,1.)))),90.);
  }else if(meta.x>4.5){base=vec3(.79,.45,.4);}
  float ao=1.-.15*ss(82.,85.,y)*(1.-ss(88.,90.,y))*(1.-ss(3.,5.,x));
  ao-=.14*band(y,67.,80.,4.)*band(x,8.,11.,2.);
  ao-=.24*band(y,30.,52.,6.)*(1.-ss(0.,3.5,x));
  ao-=.14*exp(-sq((y-39.8)/.72))*(1.-arm);
  ao-=.13*exp(-sq((y-5.1)/1.55));
  ao-=.045*exp(-sq((y-28.)/1.6));
  ao-=.10*exp(-sq((y-66.6)/.70))*(1.-arm);
  float cup=exp(-sq((y-74.)/4.));
  float bandEdge=66.8+.24*sq(x/10.);
  float neck=78.45+8.8*pow(min(1.,x/5.8),3.1);
  float outer=75.7+11.4*(1.-ss(6.6,9.4,x));
  float backNeck=80.+7.*ss(1.,5.8,x);
  float cut=min(mix(backNeck,neck,ss(-1.,1.,z)),outer);
  float bib=min(F.y-bandEdge,cut-y);
  float waist=62.3-.5*ss(3.,9.,x);
  float hem=40.5+.55*ss(7.,10.,x);
  float shortD=min(waist-F.y,F.y-hem);
  if(arm<.5&&(bib>-.12||shortD>-.12)){
   bool top=bib>-.12;
   float seam=top?bib:shortD;
   vec3 cloth=top?vec3(.34,.33,.465):vec3(.18,.19,.263);
   vec3 trim=top?vec3(.58,.55,.735):vec3(.39,.39,.51);
   float panel=top?x-(7.05+.12*(y-74.)):z+.8-.10*(y-46.);
   float elastic=top?F.y-bandEdge-1.72:waist-F.y-3.8;
   cloth*=.80+.20*ss(-.1,.1,elastic);
   cloth=mix(cloth,trim,top?.32*ss(-.08,.08,panel):.24*band(panel,-1.,.55,.12)*ss(5.,7.,x));
   cloth=mix(cloth,trim,.46*line(panel,.05)*ss(5.,7.,x)+.27*line(elastic,.07));
   cloth=mix(cloth,trim,.78*line(seam-.26,.072));
   cloth*=.79+.21*ss(.02,.19,seam);
   cloth*=1.+.02*sin(42.*y+2.*sin(P.x));
   if(front&&top&&abs(y-76.8)<.48&&abs(P.x-4.72)<.68){
    if(abs(P.x-4.72-.47*(y-76.8))<.46&&mod(y-76.32,.32)<.19)cloth=vec3(.95);
   }
   base=mix(base,cloth,ss(-.12,.12,seam));
   spec*=.28;
   shade+=.085*max(n.y,0.);
   ao*=1.-.16*exp(-sq((y-70.1)/1.2))*ss(2.,7.,z);
  }
  // Swept-back crown follows the skull. Individual locks are separate geometry.
  float hairline=88.8+7.05*ss(-1.,6.4,z)-.94*ss(3.8,5.3,x)-.42*ss(5.,6.,z)*exp(-sq(x/1.4));
  if(y>hairline&&meta.x>3.5){
   float strand=atan(P.x,y-94.)*58.+.32*z;
   base=vec3(.20,.123,.093)*(.88+.15*sin(strand)+.11*sin(strand*2.71));
   spec*=.6;
  }
  vec2 q=vec2(x,y);
  float mask=0.;int id=0;
  // Paired muscle bellies, traced in the rest mesh so flex regions follow
  // both circumference morphs and rotation. The rest normals separate sides.
  if(y>76.&&x>8.&&y<85.){
   float cap=ellipse(q,vec2(11.1,80.98),vec2(3.65,3.64));
   float flank=ellipse(q,vec2(12.2,79.3),vec2(1.87,3.38));
   mask=max(cap,flank)*ss(76.,77.,y);
  }else if(arm>.36){
   id=1;
   float dx=x-12.15-.24*(74.-y);
   float biceps=ellipse(vec2(dx,y),vec2(-.1,72.55),vec2(2.76,5.35))*ss(-2.,.7,z);
   float triceps=ellipse(vec2(dx,y),vec2(.44,72.26),vec2(2.82,6.15))*(1.-ss(-2.5,.5,z));
   mask=max(biceps,triceps)*ss(66.2,68.,y)*(1.-ss(75.,76.5,y));
  }else if(y>66.7&&y<84.){
   id=front?6:7;
   float pec=ellipse(vec2(x,y-.32*x),vec2(4.,73.2),vec2(5.23,4.52))*ss(0.,1.,x);
   float lat=ellipse(vec2(x-.32*(y-72.),y),vec2(4.53,73.2),vec2(4.,6.32));
   float trap=ellipse(vec2(x, y+.47*x),vec2(2.14,79.7),vec2(5.17,4.9));
   mask=front?pec:max(lat,trap)*ss(0.,1.,x);
  }else if(y>=56.&&front){
   id=2;
   float rectus=ellipse(q,vec2(1.69,62.13),vec2(2.24,5.73))*ss(.05,.47,x);
   rectus*=.78+.22*ss(.02,.45,abs(mod(y+.1*x,2.48)-1.24));
   float oblique=ellipse(vec2(x-.19*(y-62.),y),vec2(5.58,62.8),vec2(2.12,5.74));
   mask=max(rectus,.78*oblique)*ss(1.,4.2,z);
  }else if(y>=47.&&!front){
   id=3;
   mask=ellipse(vec2(x,y-.33*x),vec2(5.22,51.57),vec2(5.8,6.07))*ss(0.,3.,-z)*ss(0.,1.45,x);
  }else if(y>27.&&y<51.){
   id=4;
   float inner=ellipse(vec2(x+.09*(y-40.),y),vec2(3.65,38.65),vec2(2.86,8.65));
   float outer=ellipse(vec2(x-.14*(y-40.),y),vec2(7.,40.17),vec2(2.87,9.77));
   mask=max(inner,outer)*ss(.3,1.85,abs(z));
  }else if(y<27.){
   id=5;
   mask=max(ellipse(q,vec2(4.89,21.8),vec2(2.5,6.6)),ellipse(q,vec2(7.5,20.85),vec2(2.28,6.23)));
   mask*=.66+.34*(1.-ss(-3.,2.,z));
  }
  float level=levels[id];
  float tint=max(chosen==float(id)?.83:0.,showMap*(level>0.?.31+.59*sqrt(level):0.));
  vec3 col=mix(base,hues[id],mask*tint)*shade*ao+vec3(spec);
  gl_FragColor=vec4(col,1.);
 }`
