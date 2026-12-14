// A height field shared by the orbiting WebGL column and the fixed software projection.
// Coordinates are in column units. The first row is the far edge at z = -0.75.
window.OceanSurface = (function () {
  'use strict';
  const X = 192, Z = 96, stride = X + 1, count = stride * (Z + 1);
  const profiles = {
    tropical: [1, 8, 102, 134], polar: [.44, 53, 123, 156],
    upwelling: [1.13, 13, 109, 110], ventField: [.89, 16, 78, 115]
  };
  // Heading, wavelength, amplitude, phase, travel speed. Shorter ripples cross the swell.
  const waves = [
    [.32,2.20,.055,0,1.53], [2.58,1.44,.029,1.2,1.84],
    [1.12,.85,.013,2.7,2.24], [-.29,.59,.008,4.5,2.77],
    [1.89,.39,.0042,3.7,3.15], [.79,.24,.0026,.48,3.87],
    [2.91,.183,.0015,2,4.26], [1.25,.13,.0013,1,4.84],
    [2.16,.086,.00081,1.4,5.1], [1.45,.066,.0006,5,5.94]
  ];
  // Cache phases as sine/cosine pairs. Each frame then needs just two trig calls per wave.
  function create() {
    const bands = waves.map(([angle, period, amplitude, phase, speed], k) => {
      const a = 2*Math.PI/period, dx = a*Math.cos(angle), dz = a*Math.sin(angle);
      const sin = new Float32Array(count), cos = new Float32Array(count);
      for(let j=0,p=0;j<=Z;j++) for(let i=0;i<=X;i++,p++) {
        const x=i*3/X-1.5, z=j*1.5/Z-.75;
        const warp=k<3?0:.35*Math.sin(5*x+4*z+k)+.68*Math.sin(3*z-3*x-k);
        const q=dx*x+dz*z+phase+warp;
        sin[p]=amplitude*Math.sin(q); cos[p]=amplitude*Math.cos(q);
      }
      return {sin,cos,speed};
    });
    const heights = new Float32Array(count), rgb = new Float32Array(count*3);
    let lastTime, lastMode, lastYaw, lastPitch;
    function update(t,mode,yaw,pitch) {
      if(t===lastTime&&mode===lastMode&&lastYaw===yaw&&lastPitch===pitch) return false;
      lastTime=t; lastMode=mode; lastYaw=yaw; lastPitch=pitch;
      const [strength,r,g,b]=profiles[mode]||profiles.tropical;
      heights.fill(0);
      for(const band of bands) {
        const c = strength*Math.cos(t*band.speed), s = strength*Math.sin(t*band.speed);
        for(let p=0;p<count;p++) heights[p]+=band.sin[p]*c-band.cos[p]*s;
      }
      // Schlick reflection, soft sky, and a broken specular path toward the light.
      const vx=Math.sin(yaw)*Math.sin(pitch), vy=Math.cos(pitch), vz=Math.cos(yaw)*Math.sin(pitch);
      const hx=vx-.57, hy=vy+.59, hz=vz-.57, hs=1/Math.hypot(hx,hy,hz);
      for(let j=0,p=0;j<=Z;j++) for(let i=0;i<=X;i++,p++) {
        const nx=(heights[p-(i?1:0)]-heights[p+(i<X?1:0)])*(i&&i<X?32:64);
        const nz=(heights[p-(j?stride:0)]-heights[p+(j<Z?stride:0)])*(j&&j<Z?32:64);
        const inv=1/Math.sqrt(1+nx*nx+nz*nz);
        const v=Math.max(0,(nx*vx+vy+nz*vz)*inv);
        const fresnel=.025+.975*(1-v)**5;
        const shine=Math.max(0,(nx*hx+hy+nz*hz)*hs*inv);
        let l=shine*shine; l*=l;l*=l;l*=l;l*=l;
        const sun=l*l*(.30+.97*l*l*l*l);
        const sky=(.12+.80*fresnel)*(.80+.20*Math.min(1,Math.abs(2*v*inv-vy)*3));
        const water=.78+.26*inv*(.6-.5*nx-.6*nz)+2.3*heights[p];
        rgb[3*p]   = Math.min(1,(r*water*(1-sky)+sky*174)/255+sun);
        rgb[3*p+1] = Math.min(1,(g*water*(1-sky)+sky*222)/255+sun*.97);
        rgb[3*p+2] = Math.min(1,(b*water*(1-sky)+sky*250)/255+sun*.89);
      }
      return true;
    }
    function sample(x,z) {
      const u=Math.min(X,Math.max(0,64*(x+1.5))),v=Math.min(Z,Math.max(0,64*(z+.75)));
      const i=Math.min(X-1,Math.floor(u)),j=Math.min(Z-1,Math.floor(v)),p=j*stride+i;
      const a=u-i, b=v-j;
      return (1-b)*((1-a)*heights[p]+a*heights[p+1])+b*((1-a)*heights[p+stride]+a*heights[p+stride+1]);
    }
    return {heights,rgb,update,sample};
  }

  // Rasterise the same wave field by vertical screen columns, far to near.
  // A reusable, supersampled tile keeps the work independent of display pixel ratio.
  function project(field,rx,dx,dy) {
    const scale=X/rx, width=Math.ceil((2*rx+dx)*scale)+1, pad=28;
    const height=Math.ceil(-dy*scale)+2*pad, front=height-pad;
    if(!field.tile||field.tile.width!==width||field.tile.height!==height) {
      const tile=field.tile=document.createElement('canvas');
      tile.width=width;tile.height=height;
      field.ctx=tile.getContext('2d'); field.image=field.ctx.createImageData(width,height);
    }
    const pixels=field.image.data,h=field.heights,c=field.rgb;
    pixels.fill(0);
    for(let col=0;col<width;col++){
      let prev=-1,pr=0,pg=0,pb=0;
      for(let j=0;j<=Z;j++){
        const k=1-j/Z,u=(col-k*dx*scale)*.5;
        if(u<0||u>X)continue;
        const left=Math.min(X-1,Math.floor(u)),p=j*stride+left,a=u-left,b=1-a;
        const y=Math.round(front+dy*scale*k-(b*h[p]+a*h[p+1])*128);
        const r=(b*c[p*3]+a*c[p*3+3])*255,g=(b*c[p*3+1]+a*c[p*3+4])*255,bl=(b*c[p*3+2]+a*c[p*3+5])*255;
        const start=prev<0?y:Math.min(y,prev+1);
        for(let row=start;row<=y;row++){
          const weight=row===y?1:(row-prev)/(y-prev),offset=(row*width+col)*4;
          pixels[offset]=pr+(r-pr)*weight; pixels[offset+1]=pg+(g-pg)*weight;
          pixels[offset+2]=pb+(bl-pb)*weight; pixels[offset+3]=255;
        }
        prev=y;pr=r;pg=g;pb=bl;
      }
    }
    field.ctx.putImageData(field.image,0,0);
    field.front=front;
  }
  function draw(ctx,f,mode,opacity){
    const {cx,rx,dx,dy,topY}=f.geo;
    const field=f.water||(f.water=create());
    if(field.projectTime!==f.t||field.mode!==mode||field.yaw!==f.yaw||field.tilt!==f.tilt){
      project(field,rx,dx,dy);
      field.projectTime=f.t;field.mode=mode;field.yaw=f.yaw;field.tilt=f.tilt;
    }
    const unit=rx/X, left=cx-rx;
    ctx.save();ctx.globalAlpha=opacity;
    ctx.drawImage(field.tile,left,topY-field.front*unit,field.tile.width*unit,field.tile.height*unit);
    if(mode==='polar') {
      // Thin floes at the same coordinates as the orbiting view.
      for(const [x,z,r] of [[-.9,-.3,.38],[.2,.35,.30],[.95,-.2,.26],[-.25,-.45,.18],[.6,.45,.16]]) {
        const u=(.75-z)/1.5, px=cx+rx*x/1.5+dx*u, py=topY+dy*u-field.sample(x,z)*rx/1.5;
        ctx.save();ctx.translate(px,py);ctx.transform(rx/1.5,0,-dx/1.5,-dy/1.5,0,0);
        function floe(){
        ctx.beginPath();
        for(let i=0;i<9;i++) {
          const a=i*2*Math.PI/9+x, radius=r*(.89+.10*Math.sin(i*25.9+x*7));
          ctx.lineTo(radius*Math.cos(a),radius*Math.sin(a));
        }
        ctx.closePath();ctx.fill();
        }
        ctx.fillStyle='#8bb6ca';floe();
        ctx.translate(0,-.067);
        const ice=ctx.createLinearGradient(-r,-r,.5*r,r);
        ice.addColorStop(0,'#f7fdff');ice.addColorStop(1,'#bddcea');
        ctx.fillStyle=ice;floe();ctx.restore();
      }
    }
    // Bright meniscus and a narrow translucent band just underneath it.
    ctx.beginPath();
    for(let i=0;i<=X;i++)ctx.lineTo(left+rx*2*i/X,topY-field.heights[Z*stride+i]*rx/1.5);
    for(let j=Z-1;j>=0;j--)ctx.lineTo(cx+rx+dx*(1-j/Z),topY+dy*(1-j/Z)-field.heights[j*stride+X]*rx/1.5);
    ctx.strokeStyle='rgba(170,244,253,.78)';ctx.lineWidth=1.1;ctx.stroke();
    ctx.translate(0,1.6);ctx.strokeStyle='rgba(130,229,245,.24)';ctx.lineWidth=2;ctx.stroke();
    ctx.restore();
  }
  function rays(ctx,geo,time,depth,alpha) {
    const {cx,rx,topY,dx,dy}=geo;
    ctx.save();ctx.globalCompositeOperation='lighter';
    const glow=ctx.createLinearGradient(0,topY+dy,0,topY+depth);
    glow.addColorStop(0,'rgba(65,208,239,.38)');glow.addColorStop(.36,'rgba(56,175,204,.19)');glow.addColorStop(1,'rgba(10,85,108,0)');
    ctx.globalAlpha=Math.min(1,alpha);ctx.fillStyle=glow;
    ctx.fillRect(cx-rx,topY+dy-rx*.1,rx*2+dx,depth-dy+rx*.1);
    for(let k=0;k<17;k++){
      const ph=2.4*k+.72*time,x=cx-rx+(rx*2+dx)*((k+.2)/17+.023*Math.sin(ph));
      const y=topY+dy-rx*.10,len=depth*(.57+.41*Math.sin(k*5.36)**2)-dy;
      const w=rx*(.018+.093*Math.sin(7.35*k)**2),slope=.21+.046*Math.sin(ph*.51);
      ctx.save();ctx.translate(x,y);ctx.transform(1,0,slope,1,0,0);
      const beam=ctx.createLinearGradient(0,0,0,len);
      beam.addColorStop(0,'rgba(205,248,255,.17)');beam.addColorStop(.58,'rgba(112,216,247,.045)');beam.addColorStop(1,'rgba(64,156,243,0)');
      ctx.fillStyle=beam;ctx.globalAlpha=Math.min(1,alpha*(.62+.32*Math.sin(ph)));
      ctx.beginPath();ctx.moveTo(-.48*w,0);ctx.lineTo(.48*w,0);ctx.lineTo(w,len);ctx.lineTo(-w,len);ctx.fill();ctx.restore();
    }
    ctx.restore();
  }
  // Use the actual drawing canvas for capability detection. Some environments
  // expose WebGL 2 only, or allow a context only without multisampling.
  function renderer(three, preference) {
    const canvas=document.createElement('canvas');
    for (const antialias of [true,false]) {
      const options={alpha:true,antialias,powerPreference:antialias?preference:'low-power'};
      for (const api of ['webgl2','webgl','experimental-webgl']) {
        let context;
        try { context=canvas.getContext(api,options); } catch (_) { continue; }
        if (context) return new three.WebGLRenderer({...options,canvas,context});
      }
    }
    return null;
  }
  return {create,draw,rays,renderer,X,Z};
})();
