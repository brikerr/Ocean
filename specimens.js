/* Ocean Depths | procedural study meshes. Units are local to each plate.
   X runs from nose to tail, with Z facing the visitor at rest. */
window.oceanSpecimen = function(kind) {
 const T=THREE, V=(...a)=>new T.Vector3(...a), {sin,cos,sqrt,abs,pow,exp,PI}=Math, tau=2*PI;
 let seed=5745, rnd=()=>((seed=seed*16807%2147483647)/2147483647);
 const P=[], N=[], C=[], I=[], U=[], scale=(a,f)=>a.map(x=>x*f),mix=(a,b,f)=>a.map((v,k)=>v+(b[k]-v)*f);
 const black=[.025,.054,.08], ivory=[.85,.92,.94], blue=[.26,.4,.53];
 function add(g,col,tag=0){
   let base=P.length/3,p=g.attributes.position,n=g.attributes.normal;
   for(let i=0;i<p.count;i++){
     P.push(p.getX(i),p.getY(i),p.getZ(i)); N.push(n.getX(i),n.getY(i),n.getZ(i));
     C.push(...(typeof col==='function'?col(i,p.getX(i),p.getY(i),p.getZ(i)):col));U.push(tag);
   }
   for(let i=0;i<(g.index?g.index.count:p.count);i++)I.push(base+(g.index?g.index.getX(i):i));
   g.dispose();
 }
 function grid(w,h,fn,c,tag=0,join=false){
   const g=new T.PlaneGeometry(1,1,w,h),p=g.attributes.position;
   for(let i=0;i<p.count;i++)p.setXYZ(i,...fn((i%(w+1))/w,Math.floor(i/(w+1))/h));
   g.computeVertexNormals();
   if(join){const n=g.attributes.normal;for(let j=0;j<=h;j++){
     let a=j*(w+1),b=a+w,v=V().fromBufferAttribute(n,a).add(V().fromBufferAttribute(n,b)).normalize();
     for(let i of [a,b])n.setXYZ(i,v.x,v.y,v.z)
   }}
   add(g,c,tag);
 }
 function ball(x,y,z,a,b,d,c,ang=0,tag=0,r=16){
  add(new T.SphereGeometry(1,r,Math.ceil(r*.7)).scale(a,b,d).rotateZ(ang).translate(x,y,z),c,tag)
 }
 function path(points,rad,c,tag=0,n=18,sides=7){
   let curve=new T.CatmullRomCurve3(points.map(p=>V(...p))),frames=curve.computeFrenetFrames(n,false);
   let centers=curve.getSpacedPoints(n);
   grid(sides,n,(u,v)=>{let i=Math.round(v*n),r=typeof rad==='function'?rad(v):rad;
    return centers[i].clone().addScaledVector(frames.normals[i],cos(tau*u)*r).addScaledVector(frames.binormals[i],sin(tau*u)*r).toArray()},c,tag,true)
 }
 function rod(a,b,r,c,end=r,s=7){let u=V(...a),v=V(...b),d=v.clone().sub(u),m=u.add(v).multiplyScalar(.5);
  add(new T.CylinderGeometry(end,r,d.length(),s).applyMatrix4(new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),d.normalize()))).translate(...m.toArray()),c)}
 function box(x,y,z,l,h,w,c,angle=0,tilt=0){add(new T.BoxGeometry(l,h,w).rotateZ(angle).rotateY(tilt).translate(x,y,z),c)}
 function eye(x,y,z,r,s,tag=0){
  // Recessed eyes with a limbal ring, radial iris and a convex cornea.
  let warm=kind==='turtle'||kind==='tuna'||kind==='penguin';
  ball(x,y,z,r*1.32,r*1.26,r*.75,[.15,.212,.231],0,tag,32);
  ball(x,y,z+s*r*.32,r*1.13,r*1.12,r*.79,black,0,tag,24);
  grid(84,9,(u,v)=>{
   let a=u*tau,w=r*(.57+.46*v);
   return [x+w*cos(a),y+.98*w*sin(a),z+s*r*(1.165-.386*v*v)]
  },(i,X,Y,Z)=>{
   let a=Math.atan2(Y-y,X-x),k=(i/85|0)/9;
   return scale(warm?[.51,.353,.157]:[.25,.468,.53],(.84+.12*sin(a*31)+.08*sin(a*13)-.27*sin(a))*(1-.66*k**5))
  },tag,true);
  ball(x-.07*r,y+.02*r,z+s*r*.83,.737*r,.72*r,.52*r,[.008,.017,.027],0,tag,42);
  ball(x-.27*r,y+.32*r,z+s*r*1.29,.104*r,.077*r,.062*r,ivory,-.34,tag,14)
 }
 if(kind==='manta'){
   // Continuous cambered disc. The two surfaces meet along the leading and trailing edges.
   function disc(u,v,side){
    let t=abs(v),f=exp(-pow(t*4.6,2)),a=-1.06+1.46*pow(t,1.38)-.063*sin(PI*t*2),
        b=.4+.57*pow(1-t,2.54)-.215*sin(PI*t), x=a+(b-a)*u;
    let z=(.32*f+.125*(1-t))*pow(Math.max(0,sin(PI*u)),.58)*(1.22-.62*u);
    return [x,1.95*v,(side>0?1:-.6)*z+.24*t*t-.09*t-.13*u*t+.024*cos(t*10)*sin(PI*u)]
   }
   for(let side of [1,-1])grid(72,116,(u,v)=>disc(.5-.5*cos(u*PI),v*2-1,side),(i,x,y,z)=>{
     let t=abs(y)/1.95, k=(i%73)/72;
     if(side<0)return mix([.78,.86,.88],blue,Math.min(1,t*t+.36*pow(k,4)));
     let wing=.88+.08*cos(11*t)+.05*rnd()+.16*sin(k*PI);
     let stripe=exp(-pow((k-.37+.26*t+.049*sin(13*t))/.106,2))*exp(-pow((t-.31)/.17,2));
     return mix(scale([.189,.313,.427],wing),[.74,.82,.84],Math.min(1, stripe*1.29+.39*pow(k,15)+.22*pow(1-k,12)))
   });
   for(let s of [-1,1]){
     // The belly carries an asymmetric constellation of identification marks.
     for(let j=0;j<36;j++){
      let p=disc(.31+.54*rnd(),s*(.075+rnd()**1.7*.26),-1),r=.009+.028*rnd();
      ball(...p,r,r*.77,r*.41,[.082,.149,.173],rnd(),0,8)
     }
     // Curled cephalic lobes and anterior mouth
     grid(30,24,(u,v)=>{let a=v*3.9-.74+u*.73,r=.15-.072*u;
       return [-.86-.71*u+.055*cos(a),s*(.243+.13*sin(PI*u)-.12*u+.87*r*cos(a)),.04+r*sin(a)-.06*u+.119*u**4]},
       (i,x,y,z)=>mix(blue,ivory,.79*(i%31)/30));
     path([[-.79,.324*s,.09],[-1.09,.377*s,.13],[-1.39,.307*s,.09],[-1.56,.118*s,.116]],v=>.045-.034*v,[.36,.5,.61]);
     ball(-.98,s*.302,.034,.17,.102,.106,[.18,.29,.39]);eye(-1.035,s*.336,.1,.055,1);
     for(let j=0;j<5;j++)path([[-.69+.145*j,s*.061,-.162],[-.64+.15*j,s*.209,-.161],[-.57+.142*j,s*.349,-.123]],.009,blue);
     for(let j=0;j<60;j++){
       let p=disc(.22+.51*rnd(),s*(.095+rnd()*.34),1),r=.004+.012*rnd();ball(...p,r,r*.84,r*.44,[.46,.59,.66],0,0,6)
     }
   }
   ball(-1.035,0,.022,.089,.275,.095,black);
   path([[-.99,-.26,.1],[-1.09,0,.116],[-.99,.26,.1]],.024,[.42,.57,.63]);
   path([[-.99,-.26,-.025],[-1.099,0,-.045],[-.99,.26,-.025]],.026,ivory);
   path([[.65,0,.032],[1.02,0,-.012],[1.55,-.058,-.14],[2.15,-.092,-.06],[2.63,.083,.07],[2.8,.38,.12],[2.73,.55,.116]],v=>.048*pow(1-v,2.6)+.005,[.16,.26,.36],0,64,10);
   grid(16,12,(u,v)=>[.42+.48*u+.17*v*sin(PI*u),.026*(1-v)*sin(PI*u),.12*(1-u)+v*.29*sin(PI*u)],blue)
 }
 if(kind==='angler'){
   const skin=[.218,.316,.405],lip=[.376,.478,.52];
   // Rings transition from the deeply recessed mouth corners to a narrowing caudal peduncle.
   function rim(a){let y=cos(a),z=sin(a);return [-.64-.764*y*y+.178*y,.492*y-.134,.597*z*(1-.16*y)]}
   function body(a,t){
     let [x,y,z]=rim(a),f=Math.pow(t,.72),q=sin(a),j=cos(a);
     let shape=(.53+.44*sin(PI*Math.pow(t,.63)))*(.18+.82*(1-pow(t,3)));
     let k=1-exp(-9*t);
     return [x+(1.188-x)*(.58*t+.42*f),y*(1-k)+(.08+.04*t+shape*j)*k,z*(1-k)+shape*.87*q*k]
   }
   grid(96,70,(u,t)=>body(tau*u,t),(i,x,y,z)=>scale(skin,.97+.1*rnd()+.12*sin(5*x+7*y)+.07*sin(13*z-9*y)+.12*y),0,true);
   grid(80,25,(u,v)=>{let [x,y,z]=rim(u*tau);return [x*(1-v)-.16*v+.17*sin(v*PI),y*(1-v)-.115*v,z*(1-v)]},(i)=>scale([.095,.095,.136],1.2-.82*Math.floor(i/81)/25),0,true);
   path(Array.from({length:61},(_,i)=>rim(tau*i/60)),v=>.045+.028*sin(v*PI)**2,lip,0,104,12);
   for(let s of [-1,1]){
     for(let j=0;j<27;j++){
       let a=(j+.24)*PI/27*s,[x,y,z]=rim(a),h=(.08+.212*rnd())*pow(abs(cos(a)),.73),dir=y>-.134?-1:1;
       path([[x,y,z],[x+.016,y+dir*h*.5,z*.931],[x+h*.38,y+dir*h,z*.78]],v=>.016*(1-v)+.001,[.78,.883,.848],0,5,5)
     }
     let e=body(s*.98,.166);eye(e[0]-.036,e[1]+.042,e[2],.108,s);
     path([body(s*.66,.092),[e[0]-.085,e[1]+.13,e[2]+s*.014],[e[0]+.11,e[1]+.15,e[2]+s*.09],body(s*1.22,.31)],v=>.064*sin(v*PI),skin);
     for(let i=0;i<230;i++){
      let a=s*(.22+rnd()*2.68),t=.075+.824*rnd(),p=body(a,t),r=(.006+.03*rnd()**2);
      ball(...p,r*1.28,r,r,scale(skin,.87+.34*rnd()),0,0,6)
     }
     path([body(s*1.28,.43),body(s*1.51,.47),body(s*1.9,.5),body(s*2.16,.51)],v=>.021*sin(v*PI),[.095,.15,.22])
   }
   function fin(fn,k){
    grid(k*3,12,(u,v)=>fn(u,v),(i)=>scale([.346,.478,.57],.81+.16*cos(i%(k*3+1)*tau/3)));
    for(let j=0;j<=k;j++)path([0,.36,.7,1].map(t=>fn(j/k,t)),v=>.013-.008*v,[.44,.567,.643],0,8,5)
   }
   fin((u,v)=>[1.04+v*(.825+.106*sin(PI*u)+.018*cos(u*24)),.104+(.091+v*.412)*(2*u-1),.085*v*sin(u*PI)],15);
   for(let s of [-1,1]){
    fin((u,v)=>[.29+u*.79+v*.33,.102+s*((.69-.6*u)+v*(.19+.21*sin(u*PI))-.028*cos(u*36)*v),.052*v*sin(u*PI)],11);
    fin((u,v)=>[-.12+.116*u+v*(.4+.22*sin(u*PI)),-.159+.121*u+v*(.451*u-.48),s*(.746+.122*v-.178*v*v)],10)
   }
   path([[-.306,.844,0],[-.528,1.235,0],[-1.02,1.527,.013],[-1.54,1.44,.049],[-1.797,1.056,.075]],v=>.039-.025*sin(PI*v),[.427,.61,.643],1,45,10);
   ball(-1.8,1.031,.075,.086,.117,.083,[.662,1,.895],-.32,2,24);
 }

 if(kind==='titanic'){
   const steel=[.29,.409,.507],rim=[.53,.645,.702],dark=[.107,.168,.23],rust=[.411,.36,.31],deck=[.395,.478,.524];
   function width(t){return .758*(1-pow(1-t,3.21))+.015}
   function high(t){return .29+.24*(1-t)**3-(t>.48?.091:0)}
   function hull(u,v,s){
     let r=pow(u,19)*(.12*sin(23*v)+.069*sin(47*v)+.06*sin(15*v+3*s));
     return [-2.31+4.27*u+.264*v*v*(1-u)**3+r,high(u)-v*(high(u)+.732),s*width(u)*(1-.184*v**4)]
   }
   for(let s of [-1,1]){
     grid(195,49,(u,v)=>hull(u,v,s),(i,x,y,z)=>{
      let c=mix(steel,rust,rnd()*.31+.16*(y<-.28));return scale(c,(.92+.16*rnd())*(.91+.32*y))
     });
     for(let j=0;j<8;j++)path(Array.from({length:40},(_,i)=>hull(i/39,j*.116,s)),j?.005:.019,j?steel:rim,0,55,4);
     for(let j=0;j<2;j++)for(let i=0;i<28;i++){
       let u=.073+i*.032,t=.24+j*.134;
       if(i<4&&!j)continue;
       let [x,y,z]=hull(u,t,s),n=width(u+.01)-width(u);
       let r=.025+.005*rnd();
       rod([x+.015*n,y,z-.002*s],[x-n*.14,y,z+.014*s],r*1.32,rim,r*1.32,10);
       rod([x-n*.14,y,z+.014*s],[x-n*.19,y,z+.02*s],r,black,r,10);
       if(rnd()>.4)rod([x,y,z+.009*s],[x+.004,y-.18*rnd(),z+.01*s],.009,rust,.001,4)
     }
     for(let j=0;j<25;j++){
       let u=j*.019,[x,y,z]=hull(u,0,s),[a,b,d]=hull(u+.019,0,s),h=.108+.013*sin(40*u);
       rod([x,y,z],[x,y+h,z],.008,rim);
       for(let f of [.5,1])rod([x,y+h*f,z],[a,b+(.108+.013*sin(40*(u+.019)))*f,d],.006,rim)
     }
     for(let j=0;j<5;j++){
       let t=.11+j*.07,x=-2.31+4.27*t,y=high(t),z=s*width(t)*.66;
       rod([x,y,z],[x,y+.087,z],.046,steel);rod([x,y+.08,z],[x,y+.097,z],.061,rim)
     }
     let [x,y,z]=hull(.064,.174,s);
     ball(x,y,z,.08,.065,.06,black);
     rod([x,y,z+s*.02],[x+.055,y-.24,z+s*.07],.028,dark);
     path([[x-.055,y-.178,z+s*.039],[x+.056,y-.251,z+s*.074],[x+.181,y-.192,z+s*.125]],.028,dark);
   }
   grid(122,36,(u,v)=>[-2.31+4.27*u+.1*u**10*cos(27*v),high(u),width(u)*(v*2-1)],(i)=>scale(deck,.84+.21*rnd()));
   for(let j=0;j<7;j++){
     let x=-1.47+j*.392,y=high((x+2.31)/4.27);
     box(x,y+.024,0,.295,.055,.4,dark);box(x,y+.072,0,.28,.042,.379,deck);
     for(let k=-2;k<=2;k++)box(x,y+.094,.069*k,.282,.012,.012,rim)
   }
   for(let j=0;j<3;j++){
     let x=.293+j*.261,y=.202+j*.179,l=1.618-.368*j,w=1.372-.08*j;
     box(x+l/2,y+.091,0,l,.175,w,scale(steel,.91+.05*j));
     box(x+l/2,y+.18,0,l+.042,.031,w+.063,scale(deck,.73));
     for(let i=0;i<9;i++)box(x-.002,y+.1,(i-4)*.136,.016,.078,.095,black);
     for(let s of [-1,1])for(let i=0;i<l/.122-1;i++)box(x+.082+.122*i,y+.098,s*w/2,.072,.071,.019,black)
   }
   for(let s of [1,-1])for(let j=0;j<136;j++){
     let u=.041+.92*rnd(),[x,y,z]=hull(u,0,s);
     let r=.003+.013*rnd(),h=.02+.26*rnd()**3;
     rod([x,y+.012,z+s*.008],[x-.01,y-h,z+s*.009],r,scale(rust,.56+.48*rnd()),.001,4)
   }
   for(let j=0;j<69;j++){
     let x=1.146+.877*rnd(),z=(rnd()-.5)*1.38;
     box(x,.638+rnd()*.122,z,.07+.34*rnd(),.056+.215*rnd(),.084,scale(steel,.65+.68*rnd()),rnd()-.5,rnd()*2)
   }
   rod([-.653,.322,0],[1.53,1.09,-.137],.061,steel,.031,16);
   rod([.91,.875,-.31],[.91,.875,.219],.025,steel);
   for(let s of [-1,1])path([[-.672,.34,.17*s],[.472,.639,.254*s],[1.433,1.057,-.126]],.007,steel);
   for(let j=0;j<270;j++){
     let x=-2.2+4.45*rnd(),z=(rnd()-.5)*2.1*sqrt(1-x*x/6),r=.027+.13*rnd()**3;
     ball(x,-.675+.047*rnd(),z,r,r*.38,r*.87,scale(dark,.63+.77*rnd()),0,0,5)
   }
   ball(0,-.773,0,2.48,.168,1.25,(i)=>scale([.168,.229,.274],.77+.4*rnd()),0,0,48);
   for(let i=0;i<20;i++)box(1.96,-.18,(rnd()-.5)*1.34,.25+.36*rnd(),.09+.73*rnd(),.079,scale(dark,.74+.54*rnd()),rnd()*2,rnd()-.5);
 }
// Shared anatomy tools. The rows of a loft are x, centre height, vertical radius and half breadth.
const sides=[-1,1], mist=[.61,.745,.81],deep=[.108,.203,.29],gold=[.958,.701,.274],coral=[.823,.331,.324], rose=[.841,.54,.521],teal=[.23,.488,.52], steel=[.39,.545,.652], glow=[.46,.996,.852];
function loft(rows,c,detail=44){
 const curve=new T.CatmullRomCurve3(rows.map(a=>V(a[0],a[1],a[2]))),breadth=new T.CatmullRomCurve3(rows.map(a=>V(a[0],a[1],a[3])));
 function profile(t,a){let p=curve.getPoint(t),w=breadth.getPoint(t).z;return [p.x,p.y+Math.max(0,p.z)*cos(a),Math.max(0,w)*sin(a)]}
 grid(detail+16,rows.length*11,(u,v)=>profile(v,tau*u),c,0,true);return profile
}
function fin(a,b,c,d,col,thick=.06,lines=0){
 // A curved foil with paired skins, tapered leading edge and fine raised rays.
 function at(u,v,s=1){let t=1-v,e=mix(a,b,u),tip=mix(c,d,u);let p=mix(e,tip,v);
  const fan=(kind==='turtle'||kind==='penguin'||kind==='narwhal'||kind==='whale');
  if(fan) {
    const f=.29*sin(PI*v)*(2*u-1),sweep=(kind==='turtle'?.156:.086)*sin(PI*v);
    for(let j=0;j<3;j++)p[j]+=(b[j]-a[j])*f;
    p[0]-=sweep;
  }else if(kind!=='trieste'&&kind!=='squid'){
    p[0]-=(.04+.159*Math.abs(b[0]-a[0])*u)*sin(PI*v);
  }
  let n=V(...b).sub(V(...a)).cross(V(...c).sub(V(...a))).normalize();
  let bump=thick*pow(sin(PI*u),.68)*t*(s+.67*sin(v*PI))+.009*sin(PI*v)*cos(u*lines*tau);
  return V(...p).addScaledVector(n,bump).toArray()}
 for(let s of sides)grid(44,25,(u,v)=>at(u,v,s),(i)=>{
  let t=(i/45|0)/25,ray=lines?cos(i%45/44*lines*tau):0;
  return scale(mix(col,mist,.19*t),.99+.082*ray*t)
 });
 for(let j=0;j<lines;j++)path([0,.25,.55,.86,1].map(v=>at((j+.5)/lines,v)),t=>.008-.005*t,mix(col,ivory,.33),0,7,4);
}
function flukes(x,y,s,clr){for(let dir of sides){
 grid(36,24,(u,t)=>[x+s*(.87*t*t-.08*t+u*(.36+.22*sin(PI*t))*(1-t**3)),y+s*(.12*sin(PI*t)+.06*cos(t*4)+.06*sin(u*PI)),s*dir*.83*t],clr);
 path([[x,y,0],[x+.024*s,y+.1*s,.19*s*dir],[x+.254*s,y+.14*s,.49*s*dir],[x+.79*s,y-.039*s,.83*s*dir]],v=>.043*s*(1-v),clr)
}}
function speck(c,k=.12){return scale(c,1+k*(rnd()-.5))}
function skin(top,bottom,h=.3){return (i,x,y,z)=>speck(mix(top,bottom,1/(1+exp((y+h*.32)*8/h))),.095)}
function dot(p,r,c,tag=0){ball(...p,r,r,r,c,0,tag,8)}
function streak(p,r,c){path(p,v=>r*(.14+.86*sin(PI*v)**.6),c)}
function lamp(p,r){dot(p,r,glow,2)}
if(kind==='turtle'){
 const shell=[.275,.271,.144],edge=[.782,.706,.459],skincol=[.429,.478,.294];
 function dome(r,a){return [.19+1.29*r*cos(a),.033+.59*(1-r*r)**.67-.068*r*cos(a),.914*r*sin(a)*(1-.168*r*cos(a))]}
 grid(88,30,(u,v)=>dome(v,tau*u),(i,x,y,z)=>speck(scale(shell,.86+.09*sin(x*18+z*15))),0,true);
 // Individual carapace scutes, separated by fine recessed channels.
 
 const patch=(corners,n)=>{
 let mid=corners.reduce((a,p)=>a.map((v,i)=>v+p[i]/corners.length),[0,0]);
 let col=mix(shell,edge,.08+.21*rnd());
 grid(corners.length*10,27,(u,v)=>{
  let j=u*corners.length,k=Math.floor(j),p=mix(mid,mix(corners[k%corners.length],corners[(k+1)%corners.length],j-k),v*.987);
  let q=dome(Math.min(1,Math.hypot(...p)),Math.atan2(p[1],p[0]));q[1]+=.007+.012*(1-v*v)+.0008*sin(v*39);return q
 },(i,x,y,z)=>(()=>{
   let u=i%(corners.length*10+1)/(corners.length*10),v=(i/(corners.length*10+1)|0)/27;
   let lines=.19*sin(u*119+v*1.91+sin(u*27))+.116*cos(u*61-2*v);
   return speck(mix(col,edge,.39*v**12+v*lines+.023*sin(44*v)+.091*cos(11*z+8*x)),.07)
 })(),0,true)
 };
 // Shared boundaries keep the central and lateral scutes fitted together.
 const spine=[[-.87,0],[-.698,.244],[-.556,.19],[-.404,.298],[-.201,.207],[0,.321],[.201,.207],[.404,.298],[.556,.19],[.698,.244],[.87,0]];
 const mirror=([x,z])=>[x,-z];
 for(let j=0;j<10;j+=2){
  let [a,b,c]=spine.slice(j,j+3);
  patch([a,b,c,...(j===8?[]:[mirror(c)]),mirror(b),...(j===0?[]:[mirror(a)])])
 }
 for(let s of sides)for(let j=0;j<4;j++){
  let edge=spine.slice(2*j+1,2*j+4);
  if(j===0)edge.unshift(spine[0]);
  if(j===3)edge.push(spine[10]);
  for(let k=Math.min(23,(j+1)*6);k>=Math.max(1,j*6);k--)edge.push([-.87*cos(k*PI/24),.87*sin(k*PI/24)]);
  patch(s===1?edge:edge.map(mirror))
 }
 for(let j=0;j<26;j++){let a=tau*j/26,b=a+tau/26;patch([[.87*cos(a),.87*sin(a)],[cos(a),sin(a)],[cos(b),sin(b)],[.87*cos(b),.87*sin(b)]])}
 ball(.13,-.032,0,1.27,.325,.89,[.68,.771,.656],0,0,44);
 path(Array.from({length:65},(_,i)=>dome(1,tau*i/64)),.034,edge,0,84);
 for(let s of sides){
 fin([-.83,-.02,s*.38],[-.18,-.1,s*.63],[-.374,-.52,s*1.91],[-.311,-.54,s*1.92],skincol,.106);
 fin([.46,-.13,s*.43],[1,-.07,s*.31],[1.38,-.23,s*.91],[1.48,-.19,s*.79],skincol,.081);
 
 }
 ball(-1.02,.008,0,.49,.23,.251,skincol,-.12);
 ball(-1.405,.072,0,.396,.286,.283,skin(skincol,edge),-.045,0,36);
 for(let s of sides){eye(-1.545,.14,s*.244,.062,s);streak([[-1.81,.021,0],[-1.733,.001,s*.165],[-1.438,-.017,s*.278]],.015,deep);
 dot([-1.752,.18,s*.071],.024,deep);
 for(let j=0;j<6;j++)ball(-1.38+.125*(j%3),.1-.121*(j%2),s*(.276-.027*(j%3)),.048,.039,.022,shell)}
}
if(kind==='penguin'){
 const ink=[.074,.147,.216];
 loft([[-1.38,.071,.01,.01],[-1.23,.075,.233,.223],[-.81,.034,.253,.245],[-.45,.005,.381,.327],[.2,0,.445,.374],[.88,.015,.316,.311],[1.39,.071,.023,.026]],(i,x,y,z)=>mix(ink,mix(ivory,gold,.86*exp(-((x+.698)**2)*18)),1/(1+exp(47*(y-.016+.027*cos(2.8*x)+.223*(x<-.79))))));
 ball(-1.157,.079,0,.363,.292,.256,ink,0,0,32);
 loft([[-2.016,.011,.005,.004],[-1.814,.027,.062,.06],[-1.41,.064,.084,.104],[-1.29,.041,.035,.071]],skin(ink,gold,.13));
 for(let s of sides){
  eye(-1.323,.139,s*.22,.036,s);
  path([[-1.936,.005,.041*s],[-1.714,.009,.076*s],[-1.512,.027,.094*s]],t=>.018*sin(PI*t),[.97,.485,.251]);
  ball(-.938,.044,s*.191,.11,.185,.081,(i,x,y,z)=>mix(gold,[.991,.456,.035],.48+.41*sin(y*19)),-.63);
  fin([-.583,.061,s*.22],[-.199,-.095,s*.337],[.423,-.346,s*1.31],[.489,-.338,s*1.29],ink,.065);
  ball(1.268,-.052,s*.145,.31,.076,.123,ink,-.09);
  for(let j=-1;j<=1;j++)rod([1.38,-.08,s*.144+.042*j],[1.612,-.073,s*.154+.083*j],.043,ink,.005);
 }
 fin([.98,.123,-.178],[.98,.123,.178],[1.64,.15,-.065],[1.64,.15,.065],ink)
}
if(['tuna','shark','lantern','grenadier','snail'].includes(kind)){
 let tuna=kind==='tuna', shark=kind==='shark', lantern=kind==='lantern',rat=kind==='grenadier',pale=kind==='snail';
 let top=tuna?[.078,.278,.433]:shark?[.258,.36,.43]:pale?[.82,.62,.623]:rat?[.36,.436,.502]:[.16,.31,.446],belly=pale?[.956,.799,.746]:mist;
 let base=skin(top,belly,.53),flank=(i,x,y,z)=>speck(mix(base(i,x,y,z),tuna?gold:mist,(tuna?.61:.16)*exp(-((y-.07*cos(x*2))**2)*850)),.18);
 let rows=shark?[[-2.16,.024,.01,.01],[-1.92,.014,.19,.287],[-1.2,0,.339,.37],[-.46,0,.385,.368],[.53,0,.281,.245],[1.51,0,.096,.07],[1.9,.152,.05,.031],[2.18,.43,.002,.002]]:
 rat||pale?[[-1.92,.08,.011,.01],[-1.71,.013,.29,.32],[-1.314,.05,.425,.411],[-.888,.012,.439,.38],[-.282,-.046,.306,.22],[.71,-.145,.161,.115],[1.65,-.087,.073,.052],[2.18,.097,.005,.003]]:
 [[-1.99,.01,.006,.007],[-1.66,0,.289,.219],[-1.12,.017,.495,.309],[-.45,.009,.553,.36],[.41,.007,.439,.284],[1.14,.038,.186,.134],[1.55,.023,.078,.064],[1.73,.026,.01,.01]];
 let surface=loft(rows,flank,84),fincol=tuna?gold:pale?rose:mix(top,steel,.48);
 for(let s of sides){
  let pos=shark?[-1.728,.064,.314,.049]:pale||rat?[-1.543,.141,.356,pale?.064:.133]:[-1.529,.078,.257,lantern?.172:.084];
  eye(pos[0],pos[1],s*pos[2],pos[3],s);
  if(!shark){
   streak([surface(.276,s*.72),surface(.331,s*1.46),surface(.308,s*2.15),surface(.246,s*2.59)],.024,deep);
   streak([surface(.291,s*.72),surface(.349,s*1.46),surface(.327,s*2.15),surface(.266,s*2.59)],.016,mist);
  }else for(let j=0;j<5;j++)streak([surface(.289+j*.021,s*1.02),surface(.305+j*.021,s*1.51),surface(.292+j*.021,s*2.06)],.015,deep);
  streak([surface(.013,s*1.57),surface(.092,s*1.92),surface(lantern?.285:.183,s*(shark?2.32:2.03))],.018,black);
  fin(surface(.338,s*1.46),surface(.405,s*2.05),[pale?-.415:shark?-.26:.21,tuna?.09:-.41,s*(shark?.78:.58)],[pale?-.395:shark?-.19:.245,pale?-.417:tuna?.082:-.426,s*(shark?.767:.57)],tuna?steel:fincol,.051,pale?15:shark?0:7);
  if(tuna||rat||lantern){
   path(Array.from({length:49},(_,j)=>surface(.341+j*.0116,s*(1.487-.243*exp(-((j-10)**2)/84)))),v=>.006*(1-v**4),mix(top,belly,.41),0,54,5);
   if(tuna)for(let j=0;j<16;j++){
    for(let h=0;h<7;h++){
     let t=.375+j*.017+h*.0029;
     let p=surface(t,s*(1.81+.114*h));
     ball(...p,.008,.015,.006,[.82,.885,.789],-.29,0,6)
    }
   }
  }
  if(lantern){for(let j=0;j<17;j++){let p=surface(.22+j*.037,s*(2.264+.11*cos(j*1.65)));dot(p,.044,deep);lamp([p[0],p[1]-.012,p[2]+s*.023],.028)}}
  if(tuna){for(let j=0;j<10;j++){let t=.609+.025*j,p=surface(t,s>0?0:PI);
   fin(p,[p[0]+.103,p[1]-.035*s,0],[p[0]+.157,p[1]+.094*s,0],[p[0]+.17,p[1]+.085*s,0],gold,.017)}
   fin([-.436,.393*s,0],[.46,.332*s,0],[.819,1.005*s,0],[.842,1.014*s,0],gold,.033,8)}
  if(!rat&&!pale){
   let h=shark?(s>0?.696:.36):lantern?.498:.84;
   fin([1.41,0,0],[1.815,0,0],[2.08,h*s,0],[2.16,h*s,0],tuna?mix(top,gold,.31):fincol,.048,10)
  }else{
   grid(104,12,(u,v)=>{let p=surface(.345+.655*u,s===1?0:PI);
   return [p[0]+.114*v,p[1]+s*v*(pale?.12:.171)*(1-u**5)*(.955+.042*sin(154*u)),.013*sin(142*u)*v]},(i)=>mix(fincol,belly,.45+.26*cos(i%105*1.4)));
  }
 }
 if(!pale)fin(shark?[.02,.276,0]:[-1.003,.352,0],shark?[.731,.198,0]:[-.249,.32,0],shark?[.461,.65,0]:[-.494,.887,0],shark?[.516,.655,0]:[-.422,.871,0],fincol,.051,10);
 if(shark)fin([1,.157,0],[1.35,.08,0],[1.29,.349,0],[1.32,.344,0],top,.036);
 if(rat)path([[-1.662,-.201,0],[-1.674,-.394,0],[-1.61,-.521,0]],v=>.019*(1-v),mist);
}
if(kind==='narwhal'||kind==='whale'){
 let nar=kind==='narwhal',clr=nar?steel:[.227,.351,.435],base=skin(clr,nar?ivory:steel,.65);
 let surf=loft(nar?[[-1.228,0,.003,.004],[-1.127,.027,.215,.204],[-.903,.051,.318,.3],[-.245,.018,.341,.315],[.41,0,.261,.23],[1.11,-.055,.129,.101],[1.565,-.084,.045,.026]]:
 [[-2.15,.048,.012,.01],[-2.091,.04,.393,.312],[-1.902,.037,.479,.426],[-1.271,.022,.487,.436],[-.563,.005,.48,.417],[.193,.018,.396,.311],[.912,.032,.218,.171],[1.57,-.038,.072,.039]],
 (i,x,y,z)=>{let p=base(i,x,y,z);return nar?scale(p,.74+.3*rnd()+.17*sin(27*x+sin(y*46))*sin(32*y)):scale(p,1+.052*cos(x*48+sin(y*12)*2)*Math.min(1,x+2.18))},72);
 flukes(1.46,nar?-.082:-.035,nar?.751:.895,clr);
 for(let s of sides){
  let x=nar?-.74:-.717,y=nar?-.005:-.228,z=s*(nar?.331:.383);
  eye(x,y,z,.048,s);
  fin([x+.068,y-.026,z*.86],[x+.429,y-.064,z*.89],[x+.651,y-.285,z*2.04],[x+.779,y-.282,z*1.906],clr,.086);
  if(nar){streak([[-1.219,-.031,0],[-1.13,-.084,s*.182],[-.916,-.11,s*.264]],.012,deep);
   for(let i=0;i<390;i++){let p=surf(.258+rnd()*.659,s*(.048+2.261*rnd())),r=.005+.017*rnd();ball(...p,r*1.45,r*.57,r*.55,scale(deep,.81+rnd()*.68),0,0,5)}
  }else{streak([[-2.087,-.333,s*.09],[-1.811,-.377,s*.221],[-1.238,-.373,s*.242],[-.851,-.294,s*.321]],.022,black);
   if(s>0)for(let j=0;j<7;j++){
    let x=.369+.155*j;
    let step=.138-.01*j;
    grid(18,16,(u,v)=>[x+step*(u-.5)+.035*v,.355-.046*j+.097*(1-j*.089)*sin(u*PI)*sin(PI*v)-.051*abs(2*v-1),step*(v-.5)],clr)
   }
   path(Array.from({length:17},(_,i)=>surf(.066+i*.017,s*(2.47-.162*i/16))),t=>.019*sin(t*PI),black);
  }
 }
 if(nar){
  rod([-1.132,-.018,.058],[-2.518,.065,.058],.068,ivory,.005,20);
  path(Array.from({length:180},(_,i)=>{let f=i/179,r=.064-.058*f;return [-1.166-1.335*f,-.017+.082*f+r*sin(f*102),.058+r*cos(f*102)]}),v=>.011-.01*v,[.688,.647,.553],0,234,5);
 }else{ball(-1.518,-.39,0,.602,.097,.194,mist,-.011);ball(-1.836,.506,.095,.084,.012,.045,black)}
}
if(kind==='squid'){
 let col=[.712,.346,.282],skincol=[.857,.549,.431];
 let surf=loft([[-.473,.01,.219,.214],[-.19,0,.317,.296],[.235,.009,.345,.341],[.908,.012,.281,.28],[1.626,.03,.142,.128],[1.946,.025,.005,.005]],(i,x,y,z)=>speck(mix(col,skincol,.28+.24*sin(y*8)),.25));
 ball(-.582,0,0,.355,.273,.262,skincol);
 for(let s of sides){
  eye(-.582,.044,s*.234,.143,s);
  fin([.931,.035,s*.15],[1.903,.023,s*.008],[1.63,.057,s*.553],[1.84,.046,s*.423],col,.062);
  for(let i=0;i<114;i++){let p=surf(.16+.666*rnd(),s*PI*rnd());dot(p,.004+.014*rnd(),col)}
  let ext=[[-.687,-.1,s*.136],[-1.208,-.361,s*.497],[-1.92,-.42,s*.499],[-2.41,-.697,s*.381],[-2.928,-.605,s*.231],[-3.1,-.384,s*.28]];
  path(ext,v=>.027+.038*exp(-((v-.892)**2)*295),skincol,0,48,10);
  for(let j=0;j<12;j++){let a=new T.CatmullRomCurve3(ext.map(p=>V(...p))).getPointAt(.806+.015*j);dot([a.x+.034,a.y+.021,a.z+s*.033],.021,ivory)}
 }
 for(let j=0;j<8;j++){let a=j*PI/4,arm=t=>[-.709-t*(1.02+.27*sin(a*3.12)),cos(a)*(.12+.44*t)+.121*t*sin(7*t+a)+.159*t*t,sin(a)*(.139+.26*t)+.116*t*cos(7*t+a)];
 path(Array.from({length:18},(_,i)=>arm(i/17)),t=>.077*(1-t)**.78+.004,speck(col,.38),0,30,9);
 for(let m=0;m<15;m++){let t=.137+.051*m,p=arm(t),r=.066*(1-t);dot([p[0],p[1]-r*cos(a),p[2]-r*sin(a)],.025*(1-t)+.004,ivory)}
 }
}
if(kind==='dumbo'||kind==='vampire'){
 let dum=kind==='dumbo',c=dum?[.95,.593,.454]:[.605,.195,.24],tip=dum?[.99,.807,.648]:[.888,.443,.36];
 // One mantle with a soft constriction behind the eyes.
 grid(92,72,(u,v)=>{
  let a=u*tau,y=-.55+1.86*v,w=.689*pow(sin(PI*v),.51)*(1.07-.186*v+.115*exp(-((v-.264)**2)*108));
  return [w*cos(a),y,w*.946*sin(a)]
 },(i,x,y,z)=>speck(mix(c,tip,.195+.17*y+.052*cos(19*x+7*z)),.085),0,true);
 for(let s of sides){
  eye(.437*s,.103,.422,dum?.107:.153,1);
  grid(48,26,(u,t)=>{let a=tau*u,w=(.126+.19*sin(PI*t))*Math.sqrt(1-t);
   return [s*(.43+t*(dum?.978:.65)),.676+t*.31+.128*sin(t*3.8)+w*cos(a),.026+w*1.24*sin(a)+.21*t*t]},
   (i,x,y,z)=>mix(c,tip,.41+.34*cos(z*12)),0,true);
 }
 let arm=(a,t)=>{let r=.394+.917*t-.252*t**3+.12*t*sin(3*a+2*t);return [r*cos(a+.28*t),-.105-1.128*t+.17*t*sin(a*3+4*t)+.24*t**5,r*sin(a+.28*t)]};
 for(let j=0;j<8;j++){
  let a=j*PI/4;
  grid(24,23,(u,v)=>{let t=v*((dum?.667:.845)-.171*sin(PI*u));let p=arm(a+u*PI/4,t);
   p[1]+=.051*sin(PI*u*5)*t;return p},(i,x,y,z)=>speck(mix(c,tip,.231+.133*cos(i%25*PI/4))));
  path(Array.from({length:17},(_,m)=>arm(a,m/16)),t=>.12*(1-t)**.821+.016,mix(c,tip,.31),0,32,10);
  for(let m=0;m<11;m++){
   let p=arm(a,.386+m*.053),r=.039-m*.0021;
   let ring=new T.TorusGeometry(r,r*.31,6,12).rotateX(1.07).rotateY(-a-PI/2);
   add(ring.translate(p[0]*.94,p[1]-.058,p[2]*.94),tip);
   for(let d of [-1,1]){let b=a+d*.053;
    rod([p[0]*.954,p[1]-.018,p[2]*.954],[p[0]*.913+d*.055*sin(b),p[1]-.091,p[2]*.913-d*.055*cos(b)],.009,tip,.001,5)}
  }
  if(!dum)lamp(arm(a,1),.034)
 }
 if(!dum)for(let s of sides)path([[.355*s,-.019,.391],[1.083*s,-.226,.799],[1.56*s,-.695,.733],[1.7*s,-1.365,.505],[1.412*s,-1.514,.297]],.009,rose,0,48);
}
if(kind==='jelly'){
 let wine=[.484,.068,.143];
 grid(144,36,(u,v)=>{let a=tau*u,r=1.094*v+.037*cos(22*a)*v**4;
  return [r*cos(a),.281+.762*sqrt(1-v*v)-.131*exp(-((v-.685)**2)*302)+.038*cos(22*a)*v**4,r*sin(a)]},
 (i,x,y,z)=>mix(wine,coral,.48+.32*cos(11*Math.atan2(z,x))+.152*cos(y*38)),0,true);
 ball(0,.312,0,.997,.199,1.01,wine,0,0,48);
 for(let i=0;i<22;i++){
  let a=tau*i/22;
  let p=t=>{let r=1.031+.24*sin(t*5+.78)*t+.18*t;return [r*cos(a+.139*t),.388-t*(1.087+.331*cos(a*4))+.082*sin(t*6+a)*t,r*sin(a+.139*t)]};
  path(Array.from({length:17},(_,j)=>{
   let v=.14+j*.052,r=1.094*v+.037*v**4;
   return [r*cos(a),.28+.762*sqrt(1-v*v)-.131*exp(-((v-.685)**2)*302)+.038*v**4,r*sin(a)]
  }),t=>.004+.006*t,rose,0,36,6);
  ball(cos(a)*.99,.387,sin(a)*.99,.143,.161,.139,coral,0,0,13);
  lamp([1.104*cos(a),.45,1.104*sin(a)],.033);
  path(Array.from({length:22},(_,j)=>p(j/21)),v=>.029-.026*v,rose,0,26,6);
  if(!(i%2))path([[.271*cos(a),.26,.271*sin(a)],[.461*cos(a),-.113,.461*sin(a)],[.36*cos(a),-.258,.36*sin(a)]],v=>.105-.097*v,coral)
 }
 path([[.963,.321,.29],[1.38,-.342,.53],[1.28,-1.108,.426],[.42,-1.59,.023],[-.716,-1.39,-.205],[-1.629,-1.525,-.39]],t=>.026-.02*t,rose,0,79);
}
if(kind==='worms'){
 for(let i=0;i<58;i++){let x=1.43*(rnd()*2-1),z=.83*(rnd()*2-1),r=.176+.223*rnd();ball(x,-1.18+rnd()*.15,z,r,r*.673,r,speck(deep,.78),0,0,9)}
 for(let i=0;i<25;i++){
  let x=(i%6-2.56)*.371+.146*rnd(),z=-.675+Math.floor(i/6)*.387;
  let h=.834+1.24*rnd()-.293*z,r=.061+.043*rnd(),k=x*1.16+.317*(rnd()-.5);
  let p=[k,h-1.12,z+.125];
  path([[x,-1.186,z],[x-.121,h*.33-1.151,z+.051],[k,h*.76-1.116,z+.136],p],v=>r*(.877+.146*v+.032*cos(v*118)),(i,x,y,z)=>speck(mix(steel,ivory,Math.min(1,(y+1.23)*.6))),0,43,13);
  ball(...p,r*1.14,.057,r*1.14,mist);
  for(let j=-3;j<=3;j++)path([p,[k+j*.029,p[1]+.184+.09*rnd(),p[2]-.042*cos(j)],[k+j*.026+.05,p[1]+.403-.013*j*j,p[2]+.06]],v=>.033*sqrt(1-v),speck([.899,.231,.18],.5),0,9,5)
 }
}
if(kind==='gulper'){
 const slate=[.16,.239,.334];
 loft([[-1.837,.35,.011,.011],[-1.37,.286,.14,.199],[-.767,.156,.22,.28],[-.348,.089,.319,.303],[.11,.124,.206,.194],[.75,.22,.079,.077],[1.53,.333,.007,.01]],skin(slate,steel,.18));
 let pouch=(u,v,s)=>[-1.89+1.739*u-.093*sin(PI*v)+.087*v,.321-.4*u-v*(.635+.446*sin(u*PI))*(1-.861*u*u),s*.473*(.137*(1-u)+sin(u*PI)**.62)*(.657+.742*sin(PI*v))];
 for(let s of sides){
  grid(54,22,(u,v)=>pouch(u,v,s),(i,x,y,z)=>speck(mix(slate,steel,.3+.189*sin(36*x+21*y))));
  for(let j of [0,1])path(Array.from({length:33},(_,m)=>pouch(m/32,j,s)),v=>.034-.013*v,steel,0,45);
  eye(-1.375,.389,.151*s,.039,s)
 }
 grid(46,16,(u,v)=>mix(pouch(u,1,1),pouch(u,1,-1),v),slate);
 grid(29,22,(u,v)=>mix(pouch(0,v,-1),pouch(0,v,1),u),deep);
 path([[.397,.172,0],[1.063,.303,0],[1.964,.35,.085],[2.441,-.243,.15],[2.228,-.812,.079],[1.567,-.85,.012],[1.284,-.659,.055]],v=>.111*(1-v)**2+.011,steel,0,74,11);
 lamp([1.284,-.659,.055],.049)
}
if(kind==='amphipod'){
 let shell=[.774,.53,.412],c=[.927,.757,.612];
 let back=t=>[-1.378+2.995*sin(1.937*t),.133+.744*sin(t*PI)-1.114*t*t,0];
 for(let i=0;i<14;i++){let t=i/14,p=back(t),b=back(t+.014),a=Math.atan2(b[1]-p[1],b[0]-p[0]),w=.406-.218*t;
  ball(...p,.309-.144*t,w,w*.785,mix(shell,c,.44+.31*cos(13*t)),a,0,25);
  path(Array.from({length:25},(_,m)=>{let k=m/24*tau;return [p[0]+.079*cos(a)-w*.99*cos(k)*sin(a),p[1]+.079*sin(a)+w*.99*cos(k)*cos(a),w*.778*sin(k)]}),.02,c,0,29,6)
 }
 for(let s of sides){
  for(let j=0;j<7;j++){let x=-.967+j*.339,y=.151+.214*sin(j*.632),v=(j-2.5)*.163;
   let pts=[[x,y,s*.181],[x-.113,y-.293,s*.367],[x+v,y-.59,s*.44],[x+v*1.64-.142,y-.934,s*.398],[x+v*1.68-.338,y-1.105,s*.36]];
   for(let h=0;h<4;h++){rod(pts[h],pts[h+1],.064-.011*h,c,.047-.011*h);dot(pts[h],.064-.01*h,shell)}
  }
  for(let j=0;j<2;j++)path([[-1.536,.206,s*.112],[-1.856,.308-j*.279,s*.178],[-2.115,.373-j*.574,s*.306],[-2.496,.262-j*.855,s*.466]],t=>.029-.025*t,c);
  for(let j=0;j<3;j++)path([[1.511,-.782,0],[1.301,-1.053,s*.128],[.916-.089*j,-1.036-.147*j,s*.237]],t=>.066-.061*t,c)
 }
}
const copper=[.69,.42,.247],paint=[.799,.851,.865],orange=[.928,.462,.198];
function port(x,y,z,r,s){
 let rz=(f,d,c)=>rod([x,y,z+s*r*f],[x,y,z+s*r*(f+.13)],d*r,c,d*r,32);
 rz(-.27,1.32,deep);rz(-.14,1.24,steel);rz(-.01,1.02,black);rz(.012,.83,deep);
 for(let j=0;j<12;j++){let a=j*PI/6;dot([x+1.129*r*cos(a),y+1.129*r*sin(a),z+s*.01],r*.076,paint)}
 ball(x-r*.264,y+r*.29,z+s*r*.15,.32*r,.105*r,.044*r,mist,.53)
}
function rails(x,y,z,l,n,h=.163){
 for(let j=0;j<=n;j++){let p=x+l*j/n;rod([p,y,z],[p,y+h,z],.011,steel)}
 for(let k of [.51,1])rod([x,y+h*k,z],[x+l,y+h*k,z],.009,mist)
}
if(kind==='bathysphere'){
 ball(0,0,0,1,1,1,(i,x,y,z)=>speck(mix(blue,steel,.31+.31*y)),0,0,76);
 for(let i of [-1,1]){
 port(.081,-.023,.957*i,.291,i);
 for(let j of [-1,1])path(Array.from({length:40},(_,h)=>[.98*cos(h*tau/39),j*.233,.98*sin(h*tau/39)]),.013,blue,0,79);
 }
 rod([-1.012,0,0],[-.875,0,0],.537,deep,.537,44);rod([-1.048,0,0],[-1.009,0,0],.478,steel,.478,44);
 for(let i=0;i<18;i++)dot([-1.051,.422*cos(i*PI/9),.422*sin(i*PI/9)],.038,mist);
 rod([.911,0,0],[1.053,0,0],.359,blue,.355,40);rod([1.053,0,0],[1.069,0,0],.292,black,.292,30);
 rod([0,.913,0],[0,1.04,0],.293,steel,.283,30);
 for(let s of sides)box(s*.136,1.139,0,.071,.265,.225,deep);
 rod([-.242,1.199,0],[.242,1.199,0],.061,mist);
 add(new T.TorusGeometry(.117,.036,10,36).rotateY(PI/2).translate(0,1.275,0),steel);
 rod([0,1.363,0],[0,1.735,0],.036,steel);
 path([[.68,.68,.194],[.574,1.161,.09],[.138,1.425,.056],[.043,1.744,.016]],.03,copper);
 for(let s of sides)box(0,-.958,s*.311,1.103,.119,.112,blue)
}
if(kind==='trieste'){
 loft([[-2.41,.238,.001,.001],[-2.31,.234,.231,.24],[-1.94,.217,.396,.415],[-1.332,.199,.439,.464],[1.357,.199,.439,.464],[2,.188,.349,.362],[2.26,.217,.01,.01]],(i,x,y,z)=>speck(y>.264?paint:deep));
 for(let x=-1.56;x<1.83;x+=.345)path(Array.from({length:37},(_,i)=>[x,.199+.436*cos(tau*i/36),.466*sin(tau*i/36)]),.009,steel,0,48,5);
 box(0,.644,0,3.81,.094,.472,blue);
 for(let s of sides){
  rails(-1.88,.677,s*.228,3.76,20,.146);
  let x=.939*s;
  rod([x,-.561,0],[x,-.126,0],.166,blue,.314,32);
  rod([x,-.591,0],[x,-.529,0],.154,steel);
  box(.057,.888,.238*s,.397,.529,.023,paint);
  for(let j=0;j<11;j++)dot([-1.576+j*.303,.409,.407*s],.018,deep)
 }
 ball(0,-.46,0,.379,.379,.379,paint,0,0,36);
 port(-.096,-.463,.363,.099,1);
 rod([0,.603,0],[0,1.161,0],.284,paint,.282,24);
 rod([0,1.147,0],[0,1.196,0],.298,steel,.302,26);
 for(let x of [-.155,.066,.171])rod([x,1.176,0],[x,1.4+x,0],.014,blue);
 for(let x of [-1.23,1.221]){box(x,.803,0,.319,.211,.274,steel);rod([x-.31,.899,0],[x+.29,.899,0],.091,deep)}
 fin([1.78,.431,0],[2.25,.207,0],[2.16,.715,0],[2.289,.713,0],paint)
}
if(kind==='alvin'){
 loft([[-1.279,-.092,.005,.008],[-1.12,-.032,.421,.526],[-.742,.062,.624,.706],[-.027,.033,.623,.64],[1.273,-.083,.449,.446],[1.78,-.165,.131,.226],[1.849,-.169,.002,.002]],(i,x,y,z)=>speck(y<-.347?blue:y>.408?orange:paint,.044));
 box(.092,-.571,0,2.703,.157,1.081,deep);
 box(.662,.421,0,1.312,.256,.811,paint);
 rod([-.43,.406,0],[-.43,.901,0],.52,orange,.392,32);
 rod([-.43,.891,0],[-.43,.97,0],.333,steel,.333,30);
 for(let s of sides){
  port(-.812,.128,s*.684,.147,s);
  box(.05,-.745,.467*s,2.919,.085,.095,steel);
  for(let x of [-1.024,.978])rod([x,-.747,.465*s],[x,-.459,.465*s],.045,steel);
  for(let x of [.108,.996]){
   rod([x,-.057,s*.481],[x,-.057,s*.731],.239,deep,.239,32);port(x,-.057,s*.745,.192,s);
   for(let j=0;j<5;j++){let a=tau*j/5;box(x+.085*cos(a),-.057+.085*sin(a),s*.781,.166,.046,.028,steel,a+.429)}
  }
  rails(.114,.533,s*.324,1.099,6);
  let p=[[-.963,-.198,.507*s],[-1.426,.104,.688*s],[-1.838,-.241+s*.106,.684*s],[-2.09,-.21+s*.164,.49*s]];
  for(let i=0;i<3;i++){rod(p[i],p[i+1],.068,i===1?orange:steel);dot(p[i],.103,deep)}
  path(p.map(q=>[q[0],q[1]+.076,q[2]]),.022,black);
  for(let j of sides)path([p[3],[-2.218,p[3][1]+.084*j,s*.476],[-2.297,p[3][1]+.032*j,s*.465]],.027,steel);
  rod([-1.057,.373,s*.333],[-1.373,.373,s*.333],.109,deep,.109,16);
  dot([-1.368,.373,s*.333],.094,ivory);
 }
 box(-1.64,-.572,0,.853,.072,1.05,steel);
 for(let j=0;j<7;j++)box(-1.63,-.435,j*.15-.455,.812,.268,.023,blue);
 for(let j=0;j<3;j++)rod([.2*j,.528,.07],[.2*j,1.398-.173*j,.07],.022,steel);
 rod([1.643,-.145,0],[1.976,-.145,0],.236,deep,.252,25);
}
if(kind==='roberts'){
 const rust=[.474,.364,.321];
 for(let s of sides){
  let shape=(u,v)=>[-2.493+4.83*u+.37*v*(1-u)**3,.233+.219*(1-u)**4-.712*v+.037*sin(u*22)+.051*rnd()*exp(-((u-.786)**2)*499),s*(.433*(1-(1-u)**6)-.164*u**8)*sqrt(1-v**4)];
  grid(101,23,shape,()=>speck(mix(blue,rust,rnd()*.626)));
  for(let j=0;j<36;j++){let u=.083+j*.024,p=shape(u,.19);dot(p,.027,deep);
   if(j%7<5){let a=shape(u,0),b=shape(u+.024,0);rod(a,[a[0],a[1]+.096,a[2]],.008,steel);rod([a[0],a[1]+.096,a[2]],[b[0],b[1]+.089,b[2]],.008,steel)}}
  for(let i=0;i<96;i++){let p=shape(rnd(),0);rod(p,[p[0],p[1]-.201*rnd(),p[2]+s*.026],.012,rust,.003,4)}
 }
 grid(80,16,(u,v)=>[-2.493+4.83*u,.233+.219*(1-u)**4+.037*sin(u*22),(v*2-1)*(.433*(1-(1-u)**6)-.164*u**8)],()=>speck(blue,.43));
 for(let j=0;j<3;j++){
 let w=.679-.104*j,x=-.279-j*.151,y=.324+.179*j;
 box(x,y,0,2.31-.889*j,.194,w,steel);
 box(x,y+.093,0,2.36-.889*j,.032,w+.071,blue);
 for(let s of sides)for(let i=0;i<6;i++)box(x-.253+i*.094,y,s*w*.5,.068,.061,.012,black)
 }
 rod([.157,.398,0],[.3,1.012,0],.159,blue,.137,21);
 rod([.286,.967,0],[.317,1.042,0],.147,black,.146,22);
 rod([-.518,.769,0],[.415,1.321,.16],.039,steel,.015);
 for(let i=0;i<50;i++)box(.688+1.494*rnd(),.255+.117*rnd(),rnd()*.612-.312,.148+rnd()*.266,.047+rnd()*.13,.092,speck(blue,.55),rnd()-.5,rnd()*2);
 for(let i=0;i<147;i++){let x=rnd()*4.94-2.471,r=.051+.156*rnd();ball(x,-.541+.088*rnd(),(rnd()-.5)*1.737,r,r*.61,r,speck(deep,.751),0,0,7)}
 ball(0,-.61,0,2.71,.133,1.043,deep,0,0,46)
}

if(kind==='gull'){
 const white=[.951,.964,.952],gray=[.502,.601,.707],end=[.091,.135,.191];
 // Head, breast, mantle and the tapered tail.
 loft([[-.73,.093,.008,.009],[-.628,.134,.134,.137],[-.508,.12,.143,.139],[-.388,.04,.155,.147],[-.194,-.002,.207,.189],[.058,-.014,.201,.185],[.409,-.022,.111,.113],[.731,.048,.022,.045]],(i,x,y,z)=>mix(white,gray,Math.min(1,Math.max(0,(y+.015)*9))*Math.min(1,Math.max(0,(x+.45)*5))));
 ball(-.585,.151,0,.181,.156,.143,white,0,0,24);
 loft([[-1.028,.068,.004,.004],[-.997,.104,.046,.021],[-.934,.11,.049,.044],[-.775,.127,.049,.061],[-.691,.128,.067,.073]],(i,x,y,z)=>y<.094&&x<-.93?coral:gold,18);
 for(let s of sides){
  dot([-.643,.184,s*.131],.027,end);
  dot([-.652,.193,s*.15],.007,ivory);
  path([[-1.006,.086,s*.021],[-.948,.097,s*.044],[-.769,.11,s*.062]],.004,copper,0,8,4);
  path([[.261,-.098,.07*s],[.477,-.118,.093*s],[.584,-.072,.11*s]],.013,rose,0,8,5);
  // A folded wrist: the leading edge projects ahead of the shoulder and sweeps back at the tip.
  const wing=(u,t,face)=>{
   let lead=-.222-.186*sin(PI*t)+.842*t**4, chord=(.612+.049*sin(PI*t*2))*(1-t**5.8);
   let a=lead+chord*u,arc=.374*sin(PI*t*.92)+.029*t-.132*t**3;
   return [a,arc+.042+(.077*(1-t)+.014)*sin(PI*u)*face-.051*u,.109*s+2.081*t*s]
  };
  for(let face of sides)grid(18,54,(u,t)=>wing(u,t,face),(i,x,y,z)=>{
    let t=abs(z)/2.19;
    return mix(face>0?gray:[.817,.857,.886],end,Math.min(1,Math.max(0,(t-.755)*14)))},3);
  for(let j=0;j<24;j++){
   let t=.055+j*.0376,q=j/24;
   let a=wing(.42,t,1),l=.153+.241*q*q;
   grid(8,9,(u,v)=>{
    let w=((u-.5)*.151)*sqrt(1-v**11);
    return [a[0]+v*(.428-.113*q)+w*q,a[1]-.081*v+.012*sin(PI*u)-.022*v**3,a[2]+s*(w+v*(.009+.289*q**4))];
   },(i,x,y,z)=>mix(j>17?end:gray,white,(i%9===0?.21:.036)+(j>20&&Math.floor(i/9)>7?.82:0)),3)
  }
 }
 for(let j=-5;j<=5;j++)grid(6,8,(u,t)=>[.316+.616*t-.004*j*j*t,.002+.046*t+.017*cos(u*PI)-.008*abs(j),j*(.013+t*.032)+(u-.5)*.077*sqrt(1-t**9)],(i)=>i%7===0?mist:white)
}
if(kind==='scuba'){
 const suit=[.045,.113,.157],wet=[.088,.168,.221],trim=[.939,.483,.112],glass=[.063,.359,.453],metal=[.652,.731,.754];
 function limb(a,b,r1,r2,c){rod(a,b,r1,c,r2,20);dot(a,r1,c);dot(b,r2,c)}
 // A generic technical diver in a horizontal swimming posture.
 loft([[-1.06,.004,.103,.101],[-.894,.021,.208,.317],[-.534,-.003,.202,.289],[-.117,-.02,.151,.224],[.178,-.035,.161,.239],[.254,-.017,.041,.093]],skin(wet,suit,.23));
 ball(-1.209,.035,0,.273,.277,.241,suit,.1,0,32);
 ball(-1.281,.013,0,.226,.223,.221,wet,-.136,0,24);
 ball(-1.431,.045,0,.121,.147,.233,trim,-.121,0,28);
 ball(-1.454,.042,0,.118,.122,.224,deep,-.12,0,28);
 ball(-1.483,.032,0,.101,.097,.211,glass,-.077,0,28);
 path([[-1.546,.092,-.155],[-1.569,.087,0],[-1.546,.092,.155]],.01,mist);
 ball(-1.405,-.126,0,.105,.088,.097,black);
 rod([-1.447,-.147,0],[-1.55,-.162,0],.088,steel,.082,20);
 rod([-1.546,-.162,0],[-1.561,-.165,0],.064,deep,.062,20);
 ball(-.493,.215,0,.563,.161,.386,black);
 for(let s of sides){
  let z=.144*s;
  // Double cylinders with rounded shoulders, valves, bands and hoses.
  limb([-.883,.344,z],[.019,.35,z],.128,.127,metal);
  for(let x of [-.79,-.54,-.109,-.01])rod([x,.349,z],[x+.046,.349,z],.132,x===-.79?trim:suit,.132,24);
  rod([-.995,.344,z],[-1.077,.344,z],.058,steel,.05,12);
  rod([-1.045,.344,z],[-1.045,.413,z],.028,black);
  dot([-1.045,.418,z],.035,trim);
  path([[-1.059,.357,z],[-1.231,.312,.267*s],[-1.28,.128,.29*s],[-1.332,-.071,.235*s],[-1.47,-.143,.034*s]],.022,s===1?gold:black,0,30);
  path([[-1.416,.051,.201*s],[-1.192,.073,.241*s],[-1.015,.089,.174*s]],.029,black);
  path([[-.859,.251,.173*s],[-.878,.116,.287*s],[-.644,-.156,.216*s],[-.29,-.143,.155*s]],.036,black);
  const sh=[-.86,.019,.302*s],el=[-.684,-.341,s*.394],wr=[-1.091,-.484,s*.218],hand=[-1.265,-.485,s*.12];
  limb(sh,el,.14,.097,wet);limb(el,wr,.108,.074,suit);limb(wr,hand,.078,.061,black);
  rod([-.867,-.405,.31*s],[-.955,-.436,.279*s],.101,trim,.095,15);
  box(-1.025,-.444,s*.288,.118,.095,.076,steel,.318);
  box(-1.025,-.444,s*.331,.092,.067,.015,glass,.318);
  for(let i=0;i<4;i++)limb([-1.236,-.528+i*.029,.134*s],[-1.355,-.534+i*.031,.091*s],.022,.018,wet);
  const hip=[.09,-.019,.126*s],knee=[.71,-.092+s*.106,s*.174],foot=[1.215,.192+s*.214,s*.259];
  limb(hip,knee,.13,.101,suit);limb(knee,foot,.106,.069,wet);
  ball(.473,-.046+s*.079,.229*s,.186,.083,.041,wet,.071*s);
  box(.421,-.027+s*.071,.271*s,.152,.022,.014,trim);
  ball(...foot,.171,.079,.09,black,.249+.241*s);
  let blade=(u,v)=>[foot[0]+.678*v,foot[1]+(.098+.228*s)*v+.097*sin(v*PI)+.015*cos(u*PI*4),foot[2]+(u-.5)*(.14+.248*v)+.129*v*s];
  grid(18,23,blade,(i)=>i%19<3||i%19>15?trim:wet);
  for(let u of [.12,.88])path([0,.25,.5,.75,1].map(v=>blade(u,v)),v=>.019-.011*v,trim)
 }
 for(let j=0;j<10;j++){let a=j*tau/10;box(-.137,-.017+.166*cos(a),.234*sin(a),.111,.063,.073,j%3?steel:black)}
 for(let j=0;j<15;j++){
  let x=-1.281+.344*rnd()+.286*j/15,y=.308+.064*j,z=.32*rnd()-.16,r=.023+.039*rnd();
  add(new T.TorusGeometry(r,.005,4,16).translate(x,y,z),[.649,.879,.979]);dot([x-r*.562,y+r*.691,z],.009,ivory)
 }
}
if(kind==='uboat'){
 // Interpretive museum silhouette. No weapons or internal systems.
 const hull=[.205,.298,.367],pale=[.526,.612,.66],gray=[.353,.453,.507];
 let surface=loft([[-2.547,.109,.003,.002],[-2.425,.037,.11,.046],[-2.081,.001,.183,.133],[-1.566,-.009,.212,.216],[-.601,-.022,.239,.263],[.527,-.022,.237,.256],[1.326,-.024,.203,.213],[1.982,-.014,.144,.104],[2.368,.005,.072,.041],[2.509,.016,.003,.002]],(i,x,y,z)=>speck(y>.035?gray:hull,.084));
 for(let s of sides){
  grid(94,9,(u,v)=>[-2.547+5*u,.071+.144*v+.073*(1-u)**12-.047*u**7,s*(.173+.03*sin(PI*u))*sin(PI*u)**.586*(1-.133*v)],(i,x,y,z)=>speck(y<.106?gray:pale,.076));
  for(let j=0;j<64;j++){let u=.112+.012*j;box(-2.547+5*u,.155,s*(.173+.03*sin(PI*u))*sin(PI*u)**.586*.934,.041,.015,.009,deep)}
  for(let j=0;j<9;j++){let t=.237+j*.066;path(Array.from({length:19},(_,h)=>surface(t,s*(.93+h*.126))),.0037,gray,0,21,4)}
  for(let j=0;j<5;j++)rod([.122+j*.069,.417,.127*s],[.122+j*.069,.546,.127*s],.005,gray);
  rod([.122,.543,.127*s],[.397,.543,.127*s],.007,gray);
  for(let j=0;j<3;j++)box(-.237+j*.058,.471,.108*s,.036,.026,.015,deep);
  fin([1.909,.008,s*.033],[2.298,.007,s*.017],[2.146,.001,s*.406],[2.265,.002,s*.372],gray,.028)
 }
 grid(120,14,(u,v)=>[-2.547+5*u,.215+.073*(1-u)**12-.047*u**7,(v*2-1)*.867*(.173+.03*sin(PI*u))*sin(PI*u)**.586],(i)=>i%121%4===0?gray:hull);
 ball(-.05,.243,0,.493,.153,.157,gray,0,0,32);
 grid(56,16,(u,v)=>[-.046+.288*cos(u*tau)-.053*v,.201+v*.338,.121*sin(u*tau)*(1-.056*v)],pale,0,true);
 ball(-.099,.535,0,.286,.013,.119,hull,0,0,30);
 box(.235,.405,0,.349,.032,.262,gray);
 for(let j=0;j<3;j++){let x=-.173+.117*j;rod([x,.516,0],[x,.876-.053*j,0],.018,gray,.012,11);box(x-.014,.877-.053*j,0,.05,.028,.025,hull)}
 fin([1.951,0,0],[2.411,0,0],[2.32,-.253,0],[2.392,-.25,0],hull,.017);
}

 let geom=new T.BufferGeometry();
 if(kind!=='gull')finishSurface(kind,P,C,U);
 const baked=window.oceanOcclusion?.[kind],map=baked?atob(baked):'';
 const ao=new Uint8Array(U.length).fill(255);
 if(map.length===U.length)for(let i=0;i<U.length;i++)ao[i]=map.charCodeAt(i);
 geom.setAttribute('occlusion',new T.BufferAttribute(ao,1,true));
 for(let [name,a,n] of [['position',P,3],['normal',N,3],['pigment',C,3],['part',U,1]])geom.setAttribute(name,new T.Float32BufferAttribute(a,n));
 geom.setIndex(I);geom.computeBoundingSphere();
 return geom
};

// Rotate from shoulder to wrist and let the outer feathers follow a fraction later.
window.poseGull=function(mesh,t){
 const g=mesh.geometry,p=g.attributes.position,n=g.attributes.normal;
 const src=mesh.userData.feathers??=(function(){
   const list=[];
   for(let i=0;i<p.count;i++)if(g.attributes.part.getX(i)===3)list.push([i,p.getY(i),p.getZ(i),n.getY(i),n.getZ(i)]);
   return list;
 })();
 const {sin,cos,abs,sign,max,PI}=Math;
 let phase=t*2*PI/6,beat=cos(phase)**10,root=.063+.3*beat*sin(phase*9),outer=.057+.399*beat*sin(phase*9-.94);
 let r=sin(root),q=cos(root),o=sin(outer),b=cos(outer);
 for(const [i,y,z,ny,nz] of src){
   const s=sign(z),span=abs(z)-.11,arm=Math.min(span,.915),tip=max(0,span-.915),a=tip>0?o:r,c=tip>0?b:q;
   p.setY(i,.05+(y-.05)*c+arm*r+tip*o);
   p.setZ(i,s*(.11+arm*q+tip*b-(y-.05)*a));
   n.setY(i,ny*c+s*nz*a);n.setZ(i,nz*c-s*ny*a)
 }
 p.needsUpdate=n.needsUpdate=true;
};

// Continuous, model-space pigment fields. The software and GPU paths share them.
function finishSurface(id,p,c,parts){
 const {floor,sin,cos,min,max,abs,exp}=Math;
 const wreck=id==='titanic'||id==='roberts',metal=wreck||['bathysphere','trieste','alvin','uboat'].includes(id);
 const soft=['dumbo','squid','vampire','snail','jelly','amphipod'].includes(id);
 const fish=['grenadier','tuna','lantern'].includes(id);
 const mottled=['angler','shark','narwhal','whale','gulper'].includes(id);
 function hash(x,y,z){
  let a=Math.imul(x,1597334677)^Math.imul(y,3812015801)^Math.imul(z,2798796415);
  a=Math.imul(a^(a>>>16),0x7feb352d);
  return ((a^(a>>>15))>>>0)/4294967295
 }
 function noise(x,y,z){
  let a=floor(x),b=floor(y),d=floor(z),u=x-a,v=y-b,w=z-d;
  u*=u*(3-2*u);v*=v*(3-2*v);w*=w*(3-2*w);
  function row(b,d){return hash(a,b,d)*(1-u)+hash(a+1,b,d)*u}
  return (row(b,d)*(1-v)+row(b+1,d)*v)*(1-w)+(row(b,d+1)*(1-v)+row(b+1,d+1)*v)*w
 }
 for(let j=0,i=0;j<parts.length;j++,i+=3){
  if(parts[j]===2)continue;
  let x=p[i],y=p[i+1],z=p[i+2],r=c[i],g=c[i+1],b=c[i+2];
  let wide=noise(x*4,y*5,z*5)-.5,mid=noise(x*13,y*15,z*15)-.5,fine=noise(x*51,y*51,z*51)-.5;
  let k=1+(wide*.29+mid*.28+fine*.19)*(wreck?1.75:metal?.44:mottled?1.2:.7);
  if(wreck){
   let oxide=min(.87,max(0,.46+wide*.61+mid*.57+noise(x*28,y*2,z*28)*.27));
   r+=oxide*(.422-r*.61);g+=oxide*(.227-g*.63);b+=oxide*(.115-b*.79);
  }else if(metal){
   let stain=max(0,mid+wide*.7-.14);
   r+=.074*stain;b-=.09*stain;
  }else if(id==='turtle' && (x<-1.113 || abs(z)>.78 || y<-.035)){
   // Darker polygonal scales divided by pale seams on the head and flippers.
   let a=x*7+wide*.44,d=(abs(z)>.65?z:y+abs(z)*.6)*7+mid*.23;
   let t=abs(a+.5*(floor(d)%2)-Math.round(a+.5*(floor(d)%2))),f=abs(d-floor(d)-.5);
   let q=min(1,max(0,(max(t,f*.85+t*.4)-.327)*7));
   if(g>.22){k*=.77+q*.42;r+=q*.091;g+=q*.091}
  }else if(fish && g>.12){
   let band=exp(-((y+.103)**2)*15);
   r+=.158*band;g+=.101*band;b+=.058*band;
   k+=.072*cos(41*x+4*sin(11*y))*band;
  }else if(soft){
   let spots=max(0,fine+mid*.44-.165);
   k-=spots*.43;g-=.072*spots;b-=.039*spots;
  }else if(id==='penguin'){
   k+=.052*sin(106*x+sin(43*y)+2*wide)*cos(89*z+sin(39*y));
  }else if(id==='whale'){
   k+=min(1,max(0,x+1.1))*.086*sin(59*x+sin(14*y)*1.76+mid*3);
  }else if(id==='narwhal' && x>-1.12){
   k*=1.13+min(.39,mid*.87+wide*.28);
  }else if(id==='angler'){r*=.77;g*=.744;b*=.708}
  c[i]=max(.003,r*k);c[i+1]=max(.004,g*k);c[i+2]=max(.006,b*k)
 }
}
