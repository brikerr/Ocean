// Motion groups are shared by both renderers. The first three retain the study poses.
window.plateMode=id=>({manta:0,angler:1,titanic:2,tuna:3,lantern:3,grenadier:3,snail:3,shark:3,gulper:3,whale:4,narwhal:4,vampire:5,dumbo:5,jelly:6,squid:7,turtle:8,penguin:8,amphipod:9,worms:10,bathysphere:11,trieste:11,alvin:11,roberts:11,uboat:11,scuba:13,gull:12})[id];
window.platePose={uboat:[.285,.49,-.023],scuba:[-.163,.312,.169],turtle:[.919,.23,-.116],penguin:[.221,.23,.24],tuna:[.194,.235,.099],whale:[.288,.227,.129],narwhal:[.27,.219,.042],squid:[.29,-.29,-.249],jelly:[.242,.34,-.125],dumbo:[.16,-.32,.145],vampire:[.24,.53,-.147],amphipod:[.19,.387,.078],bathysphere:[.176,.53,-.073],trieste:[.21,.461,0],alvin:[.265,.55,0],roberts:[.42,.55,0],worms:[.236,.26,0]};
// One transparent drawing surface, shared by the atlas plates and the detail viewer.
window.makePlateRenderer = function(cpuOnly=false){
 const T=THREE, cache={}, scene=new T.Scene(),camera=new T.OrthographicCamera(-3,3,2,-2,.01,60);
 let renderer;if(!cpuOnly)try{
 renderer=window.OceanSurface?OceanSurface.renderer(T,'low-power'):new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power'});
 renderer?.setClearColor(0,0)}catch{}camera.position.z=10;camera.updateMatrixWorld();
 const uniforms={sunlit:{value:0},time:{value:0},typeId:{value:0},etch:{value:0}};
 const shader=new T.ShaderMaterial({extensions:{derivatives:true},side:T.DoubleSide,uniforms,vertexShader:`
 attribute vec3 pigment;
 attribute float part,occlusion;
 uniform float time,typeId;
 varying vec3 shade,dir,local;
 varying float bulb,vExposure;
 void main(){
  vec3 p=position,n=normal;
  local=p;shade=pigment;bulb=part;vExposure=occlusion;
  if(typeId<.5){
    float s=abs(p.y)/1.95;
    float phase=time*1.25-s*1.82-p.x*.37;
    p.z+=.692*s*s*sin(phase);
    n.y-=sign(p.y)*n.z*.355*(2.*s*sin(phase)-1.82*s*s*cos(phase));
    p.y*=1.-.079*s*s*sin(phase)*sin(phase);
    p.y+=.19*pow(max(p.x-.82,0.)*.51,1.6)*sin(time*1.11-p.x);
  }else if(typeId<1.5){
    float f=max(0.,(p.x-.32)*.6);
    p.z+=.36*f*f*sin(2.12*time-p.x);
    n.x-=n.z*.42*f*sin(time*2.12-p.x);
    if(part>.5){float g=smoothstep(.32,1.7,-p.x);p.xy+=vec2(.074*sin(time*1.18),.057*sin(time*1.38))*g;}
  }
  if(typeId>2.5 && typeId<10.5){
   float f=clamp((p.x+.37)*.41,0.,1.);float phase=time*1.85-1.67*p.x;
   if(typeId<3.5){p.z+=.35*f*f*sin(phase);n.x-=.27*n.z*f*sin(phase);}
   else if(typeId<4.5){p.y+=.193*f*f*sin(phase*.69);n.x-=.15*n.y*f*sin(phase*.69);}
   else if(typeId<6.5){float d=clamp(.45-p.y,0.,1.7);p.xz*=1.+.067*d*sin(2.*time+p.y*2.);p.y+=.14*max(abs(p.x)-.6,0.)*sin(time*2.)*smoothstep(.25,.8,p.y);}
   else if(typeId<7.5){p.y+=.153*max(-p.x-.69,0.)*sin(time*1.71+p.x*2.+p.z);}
   else if(typeId<8.5){p.y+=.35*pow(max(0.,abs(p.z)-.507),1.45)*sin(time*1.65-abs(p.z));}
   else if(typeId<9.5){p.x+=.06*max(-p.y,0.)*sin(p.x*4.+time*3.);}
   else{p.x+=.025*max(p.y+.7,0.)*sin(time*1.5+p.z*3.);}
  }
  dir=normalMatrix*n;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 }`, fragmentShader:`
 uniform float time,typeId,etch,sunlit;
 varying vec3 shade,dir,local;
 varying float bulb,vExposure;
 float hash(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
 void main(){
  vec3 n=normalize(dir); if(n.z<0.)n=-n;
  vec3 L=normalize(vec3(-.46,.88,.39));
  float diffuse=max(0.,dot(n,L)), rim=pow(1.-n.z,3.);
  float spec=pow(max(0.,dot(n,normalize(vec3(-.46,.88,1.39)))),28.);
  bool hard=(typeId>10.5&&typeId<11.5)||(typeId>1.5&&typeId<2.5);
  bool tissue=(typeId>4.5&&typeId<7.5)||(typeId>8.5&&typeId<9.5);
  float ao=vExposure,gloss=hard?.15:tissue?.33:.245;
  float grain=(hash(floor(local*375.))-.5)*clamp(1.4-145.*length(fwidth(local)),.0,1.);
  // Banded scale edges fade below pixel resolution.
  float scales=0.;
  if(typeId>2.5&&typeId<3.5&&shade.b>shade.r){
    vec2 uv=vec2(local.x*39.,(local.y+.24*abs(local.z))*51.);
    float atten=1.-smoothstep(.28,.85,length(fwidth(uv)));
    uv.x+=.5*mod(floor(uv.y),2.);
    float ridge=fract(uv.x)-.32*pow(abs(fract(uv.y)*2.-1.),2.);
    scales=.062*cos(ridge*6.28318)*atten;
  }
  float fill=max(0.,dot(n,normalize(vec3(.76,.38,-.53))));
  float bounce=max(0.,dot(n,normalize(vec3(-.08,-.88,.47))));
  float wet=pow(max(0.,dot(n,normalize(vec3(-.31,.38,.873)))),105.);
  float key=.32+.805*diffuse+.139*n.y+.077*grain+scales;
  if(typeId<.5)key+=.192;
  vec3 base=shade*(key*vec3(1.045,1.012,.97)+bounce*vec3(.08,.18,.275));
  vec3 col=base*ao+vec3(.41,.79,1.)*(fill*.318+rim*.216)*ao;
  if(tissue)col+=shade*vec3(.48,.249,.175)*(rim+.44*bounce)*ao;
  col+=vec3(.83,.94,1.)*(spec*gloss+wet*(hard?.36:.175))*ao*ao;
  // Water filters the studio fill. Shallow subjects also receive a moving,
  // concentrated pattern on upward-facing surfaces, anchored to the mesh.
  if(etch<.5 && typeId<11.5){
    float edge=pow(max(0.,1.-n.z),2.);
    float sky=pow(max(0.,.61*n.y+.77*n.z-.18*n.x),8.);
    float top=max(n.y+.20*n.z,0.);
    float silver=typeId>2.5&&typeId<3.5&&shade.b>shade.r?1.:0.;
    float gleam=sky*(hard?.115:.069)+edge*(.054+.105*top)+silver*(.085*sky+.09*edge);
    col+=ao*vec3(.48,.82,1.)*gleam;
    if(tissue)col+=ao*vec3(.95,.36,.29)*(.21*edge+.13*bounce)*max(.15,shade.r);
    if(sunlit>.5){
      vec2 p=local.xz*vec2(6.,8.)+vec2(1.7,3.4)*local.y;
      float a=sin(p.x+.61*time+1.2*sin(p.y*.62-time*.45));
      float b=sin(p.y+cos(p.x*.83+.50*time)-.67*time);
      float line=1.-smoothstep(.0,.34,abs(a+.64*b+.24*sin(2.3*p.y+p.x+time)));
      col+=ao*top*(.18*line+.06*a)*(shade+vec3(.04,.11,.15));
    }
  }
  col=col-.72*max(col-.87,vec3(0.));
  if(typeId>11.5&&typeId<12.5)col=shade*(.695+.83*diffuse+.155*n.y)+vec3(.67,.85,1.)*(rim*.36+spec*.195);
  if(typeId>1.5&&typeId<2.5)col*=smoothstep(-1.2,.28,local.y)*.57+.45;
  if(etch>.5){
    float axis=(typeId>10.5||(typeId>1.5&&typeId<2.5))?local.y*14.:local.x*10.+local.y*2.+local.z*4.;
    float stripe=abs(fract(axis+.5)-.5)/max(.00001,fwidth(axis));
    float line=(1.-smoothstep(.09,.96,stripe))*.95;
    vec3 ink=typeId<.5?vec3(.04,.18,.26):vec3(.55,.91,.98);
    vec3 wash=typeId<.5?vec3(.63,.81,.89):vec3(.062,.176,.25);
    col=mix(wash*(.76+.28*diffuse),ink,clamp(line+rim*1.45+.12*spec,0.,1.));
    if(shade.r<.1)col*=.45;
  }
  if(typeId>.5&&typeId<1.5){
    col+=vec3(.03,.44,.33)*max(0.,dot(n,L))*.51*exp(-1.9*length(local-vec3(-1.55,.59,0.)));
    if(bulb>1.5)col=vec3(.6,1.,.88)+.29*n.z;
  }
  if(typeId>2.5&&bulb>1.5&&bulb<2.5)col=vec3(.49,1.,.9);
  gl_FragColor=vec4(col,1.);
 }`});
 let last,dim=0;
 function render(id,canvas,t,etched,yaw,pitch,z,detail){
  if(!cache[id]){
    if(Object.keys(cache).length>=7){let old=Object.keys(cache)[0];cache[old].geometry.dispose();delete cache[old]}
    cache[id]=new T.Mesh(oceanSpecimen(id),shader);
  }
  let m=cache[id];if(last!==m){if(last)scene.remove(last);scene.add(m);last=m}
  let k=plateMode(id);
  let w=detail?Math.min(1728,Math.round(canvas.clientWidth*Math.min(Math.max(devicePixelRatio,1.45),2))):Math.round(canvas.clientWidth*Math.min(2.5,Math.max(1.65,devicePixelRatio)));
  if(!w||!canvas.clientHeight)return;if(!renderer)w=Math.min(detail?1240:900,w);
  let h=Math.round(w*canvas.clientHeight/canvas.clientWidth);
  if(renderer&&(renderer.domElement.width!==w||renderer.domElement.height!==h))renderer.setSize(w,h,false);
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  uniforms.sunlit.value=['manta','tuna','turtle','scuba','penguin'].includes(id)?1:0;
  uniforms.time.value=t;uniforms.typeId.value=k;uniforms.etch.value=etched?1:0;
  let fw;
  if(k===12){
    poseGull(m,t);
    m.rotation.set(-.231+pitch+.064*Math.sin(.91*t),.957+yaw+.081*Math.sin(t*.73),-.047+.055*Math.sin(.887*t),'XYZ');
    m.position.set(0,-.217+.044*Math.sin(1.57*t),0);
    fw=Math.max(5.09,2.65*w/h)/z;
  }else if(k<=2){
  const pupil=[.765,.065,.37][k];
  m.rotation.set(pupil+pitch+(k===0?.062*Math.sin(t*.84):0),[.18,.245,.57][k]+yaw+(k===2?0:.068*Math.sin(.67*t)),[-.21,-.082,0][k]+(k===2?0:.035*Math.sin(t*.84)),'XYZ');
  m.position.set(0,0,0);
  const center=new T.Vector3(...[[.53,0,0],[.035,.332,0],[0,.052,0]][k]).applyQuaternion(m.quaternion);
  m.position.copy(center).negate();if(k!==2)m.position.y+=.047*Math.sin(t*1.28);
  fw=Math.max([4.98,4.41,5.31][k],[4.02,3.31,2.86][k]*w/h)/z;
  }else{
    const [ax,ay,az]=platePose[id]||[.14,.22,-.07], tt=k===11||k===10?0:t;
    m.rotation.set(ax+pitch+.031*Math.sin(tt*.82),ay+yaw+.07*Math.sin(tt*.68),az+.034*Math.sin(tt*.72),'XYZ');
    if(!m.userData.home){
      const q=new T.Quaternion().setFromEuler(new T.Euler(ax,ay,az)),base=new T.Box3(),a=m.geometry.attributes.position,v=new T.Vector3();
      for(let i=0;i<a.count;i++)base.expandByPoint(v.fromBufferAttribute(a,i).applyQuaternion(q));
      m.userData.home=base.getCenter(new T.Vector3()).applyQuaternion(q.invert());
      m.userData.size=base.getSize(new T.Vector3());
    }
    m.position.copy(m.userData.home).applyQuaternion(m.quaternion).negate();
    m.position.y+=.039*Math.sin(tt*1.24);
    let sz=m.userData.size;
    fw=Math.max(sz.x,sz.y*w/h)*(k===11?1.155:k===8?1.27:1.16)/z;
  }
  if(detail){
      const span=new T.Box3(),v=new T.Vector3(),a=m.geometry.attributes.position;
      for(let i=0;i<a.count;i+=5)span.expandByPoint(v.fromBufferAttribute(a,i).applyQuaternion(m.quaternion).add(m.position));
      fw=Math.max(fw,2.09*Math.max(-span.min.x,span.max.x,Math.max(-span.min.y,span.max.y)*w/h)/z)
  }
  camera.left=-fw/2;camera.right=fw/2;camera.top=fw*h/w/2;camera.bottom=-camera.top;camera.updateProjectionMatrix();
  if(renderer){
    renderer.render(scene,camera);
    if(renderer.info.programs.some(p=>p.diagnostics?.runnable===false))renderer=null;
  }else m.updateMatrixWorld();
  const ctx=canvas.getContext('2d');ctx.clearRect(0,0,w,h);if(renderer)ctx.drawImage(renderer.domElement,0,0);else drawSoftwarePlate(m,ctx,w,h,fw,k,t,etched,uniforms.sunlit.value);
  if(k===1){
   let pt=new T.Vector3(-1.8+.074*Math.sin(t*1.18),1.031+.057*Math.sin(t*1.38),.075).applyMatrix4(m.matrixWorld).project(camera);
   let x=(pt.x+1)*w*.5,y=(1-pt.y)*h*.5,r=w*(.552+.057*Math.sin(t*2))/fw;
   let glow=ctx.createRadialGradient(x,y,0,x,y,r);
   for(let [o,c] of [[0,'#e1ffff'],[.15,'#71ffdcaa'],[.38,'#4effc738'],[1,'#3affcc00']])glow.addColorStop(o,c);
   ctx.fillStyle=glow;ctx.fillRect(x-r,y-r,2*r,2*r)
  }
 }
 return {render,element:renderer?.domElement};
};
