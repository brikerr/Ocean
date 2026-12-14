// Orthographic CPU path for browsers without WebGL. Same indexed meshes and material coordinates.
window.drawSoftwarePlate=function(mesh,ctx,w,h,fw,k,t,etched,sunlit){
 const g=mesh.geometry,a=g.attributes,p=a.position.array,n=a.normal.array,c=a.pigment.array,tags=a.part.array;
 const hard=k===2||k===11, tissue=k===5||k===6||k===7||k===9,ambient=a.occlusion.array;
 let e=mesh.matrixWorld.elements,idx=g.index.array,sc=w/fw,buf=new Float32Array(p.length/3*8);
 let img=ctx.createImageData(w,h),pixels=img.data,depth=new Float32Array(w*h).fill(-100);
 const {pow,sin,cos,sqrt,abs,exp,max,min,floor,ceil}=Math;
 for(let i=0,j=0;i<p.length;i+=3,j+=8){
  let x=p[i],y=p[i+1],z=p[i+2],nx=n[i],ny=n[i+1],nz=n[i+2],tag=tags[i/3];
  buf[j+6]=k===2||k===11?y*14:x*10+y*2+z*4;
  if(k===0){
   let s=abs(y)/1.95,q=t*1.25-s*1.82-x*.37;
   z+=.692*s*s*sin(q);ny-=Math.sign(y)*nz*.355*(2*s*sin(q)-1.82*s*s*cos(q));
   y*=1-.079*s*s*sin(q)**2;y+=.19*pow(max(x-.82,0)*.51,1.6)*sin(t*1.11-x)
  }else if(k===1){
   let f=max(0,(x-.32)*.6);z+=.36*f*f*sin(2.12*t-x);nx-=nz*.42*f*sin(2.12*t-x);
   if(tag>.5){let u=min(1,max(0,(-x-.32)/1.38));u=u*u*(3-2*u);x+=u*.074*sin(t*1.18);y+=u*.057*sin(t*1.38)}
  }
  if(k>=3&&k<=10){
    let f=min(1,max(0,(x+.37)*.41)),q=t*1.85-1.67*x;
    if(k===3){z+=.35*f*f*sin(q);nx-=.27*nz*f*sin(q)}
    if(k===4){y+=.193*f*f*sin(q*.69);nx-=.15*ny*f*sin(q*.69)}
    if(k===5||k===6){let d=1+.067*min(1.7,max(.45-y,0))*sin(2*t+y*2);x*=d;z*=d;y+=.14*max(abs(x)-.6,0)*sin(t*2)*min(1,max(0,(y-.25)/.55))}
    if(k===7)y+=.153*max(-x-.69,0)*sin(t*1.71+x*2+z);
    if(k===8)y+=.35*pow(max(0,abs(z)-.507),1.45)*sin(t*1.65-abs(z));
    if(k===9)x+=.06*max(-y,0)*sin(x*4+t*3);
    if(k===10)x+=.025*max(y+.7,0)*sin(t*1.5+z*3);
  }
  buf[j]=(e[0]*x+e[4]*y+e[8]*z+e[12])*sc+w*.5;buf[j+1]=h*.5-(e[1]*x+e[5]*y+e[9]*z+e[13])*sc;
  buf[j+2]=e[2]*x+e[6]*y+e[10]*z+e[14];
  let X=e[0]*nx+e[4]*ny+e[8]*nz,Y=e[1]*nx+e[5]*ny+e[9]*nz,Z=e[2]*nx+e[6]*ny+e[10]*nz;
  let f=(Z<0?-1:1)/max(.001,sqrt(X*X+Y*Y+Z*Z));X*=f;Y*=f;Z*=f;
  let d=max(0,-.431*X+.825*Y+.366*Z),r=(1-Z)**3,l=pow(max(0,-.269*X+.515*Y+.814*Z),28);
  const ao=ambient[i/3]/255,fill=max(0,.759*X+.379*Y-.529*Z),bounce=max(0,-.08*X-.879*Y+.47*Z);
  let wet=pow(max(0,-.31*X+.38*Y+.873*Z),105);
  let key=.32+.805*d+.139*Y+(k===0?.192:0),reflect=fill*.318+r*.216;
  let gloss=(l*(hard?.15:tissue?.33:.245)+wet*(hard?.36:.175))*ao;
  let soft=tissue?r+.44*bounce:0;
  let R=(c[i]*(key*1.045+bounce*.08+soft*.48)+reflect*.41+gloss*.83)*ao;
  let G=(c[i+1]*(key*1.012+bounce*.18+soft*.249)+reflect*.79+gloss*.94)*ao;
  let B=(c[i+2]*(key*.97+bounce*.275+soft*.175)+reflect+gloss)*ao;
  // Match the soft sky reflection, transmission and shallow-water light in render.js.
  if(!etched&&k<12){
   const edge=(1-Z)**2,sky=max(0,.61*Y+.77*Z-.18*X)**8,top=max(Y+.20*Z,0);
   const silver=k===3&&c[i+2]>c[i];
   const gleam=ao*(sky*(hard?.115:.069)+edge*(.054+.105*top)+(silver?.085*sky+.09*edge:0));
   R+=.48*gleam;G+=.82*gleam;B+=gleam;
   if(tissue){let glow=ao*(.21*edge+.13*bounce)*max(.15,c[i]);R+=.95*glow;G+=.36*glow;B+=.29*glow}
   if(sunlit&&top>0){
    const u=p[i]*6+1.7*p[i+1],v=p[i+2]*8+3.4*p[i+1];
    const a=sin(u+.61*t+1.2*sin(v*.62-t*.45)),b=sin(v+cos(u*.83+.50*t)-.67*t);
    const f=min(1,abs(a+.64*b+.24*sin(2.3*v+u+t))/.34);
    const light=ao*top*(.18*(1-f*f*(3-2*f))+.06*a);
    R+=light*(c[i]+.04);G+=light*(c[i+1]+.11);B+=light*(c[i+2]+.15);
   }
  }
  R-=.72*max(0,R-.87);G-=.72*max(0,G-.87);B-=.72*max(0,B-.87);
  if(k===12){
   let f1=.695+.83*d+.155*Y,f2=r*.36+l*.195,f3=.23*max(0,.94*X+.15*Y-.298*Z);
   R=c[i]*f1+.67*f2+.3*f3;G=c[i+1]*f1+.85*f2+.55*f3;B=c[i+2]*f1+f2+.74*f3
  }
  if(k===2){let v=min(1,max(0,(y+1.2)/1.48));v=.45+.57*v*v*(3-2*v);R*=v;G*=v;B*=v}
  if(etched){
   let a=.76+.28*d,b=min(1,r*1.45+.12*l);a*=(1-b);
   R=k?.062*a+.55*b:.63*a+.04*b;G=k?.176*a+.91*b:.81*a+.18*b;B=k?.25*a+.98*b:.89*a+.26*b;
   if(c[i]<.1){R*=.45;G*=.45;B*=.45}
  }
  if(k===1){let v=d*.51*exp(-1.9*sqrt((x+1.55)**2+(y-.59)**2+z*z));R+=.03*v;G+=.44*v;B+=.33*v;if(tag>1.5){R=.6+.29*Z;G=1;B=.92}}
  if(k>2&&tag===2){R=.49;G=1;B=.9}
  buf[j+3]=R*255;buf[j+4]=G*255;buf[j+5]=B*255
 }
 for(let j=0;j<idx.length;j+=3){
   let a=idx[j]*8,b=idx[j+1]*8,c=idx[j+2]*8;
   let x=buf[a],y=buf[a+1],X=buf[b],Y=buf[b+1],u=buf[c],v=buf[c+1];
   let left=max(ceil(min(x,X,u)),0),right=min(floor(max(x,X,u)),w-1),top=max(ceil(min(y,Y,v)),0),bottom=min(floor(max(y,Y,v)),h-1);
   if(left>right||top>bottom)continue;
   let dx=X-x,dy=Y-y,ex=u-x,ey=v-y,den=dx*ey-ex*dy;
   if(abs(den)<.00001)continue;
   dx/=den;dy/=den;ex/=den;ey/=den;
   let s0=buf[a+6],s1=buf[b+6]-s0,s2=buf[c+6]-s0;
   let thick=.92*(abs(ey*s1-dy*s2)+abs(dx*s2-ex*s1));
   for(let iy=top;iy<=bottom;iy++){
    for(let ix=left;ix<=right;ix++){
      let l=(ix-x)*ey-(iy-y)*ex,m=(iy-y)*dx-(ix-x)*dy,q=1-l-m;
      if(l<0||m<0||q<0)continue;
      let d=q*buf[a+2]+l*buf[b+2]+m*buf[c+2],off=iy*w+ix;
      if(d<depth[off])continue;depth[off]=d;
      let line=0,s=s0+s1*l+s2*m;
      if(etched)line=.95*max(0,1-abs(s-Math.round(s))/max(thick,.0001));
      // Local coordinates keep fine texture attached to the turning mesh.
      let noise=0;
      if(!etched){
       let i=(a>>3)*3,j=(b>>3)*3,k0=(c>>3)*3;
       let u=q*p[i]+l*p[j]+m*p[k0],v=q*p[i+1]+l*p[j+1]+m*p[k0+1],w=q*p[i+2]+l*p[j+2]+m*p[k0+2];
       let hash=Math.imul(floor(u*375),1597334677)^Math.imul(floor(v*375),3812015801)^Math.imul(floor(w*375),2798796415);
       noise=((hash&255)-127.5)*(hard?.033:.046);
       if(k===3&&sc>100&&buf[a+5]>buf[a+3]){
        let y=(v+.24*abs(w))*51,x=u*39+.5*(floor(y)&1);
        noise+=6*min(1,(sc-100)/120)*cos((x-.32*((y-floor(y))*2-1)**2)*6.28318);
       }
      }
      for(let ch=0;ch<3;ch++){
        let ink=k?(ch===0?140:ch===1?232:250):(ch===0?10:ch===1?46:66);
        pixels[4*off+ch]=(q*buf[a+3+ch]+l*buf[b+3+ch]+m*buf[c+3+ch])*(1-line)+ink*line+noise
      }
      pixels[4*off+3]=255
    }
   }
 }
 ctx.putImageData(img,0,0)
};
