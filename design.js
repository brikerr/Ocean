// The hosted page is a separate document. The single-file edition routes to
// the same markup in a full-window dialog, preserving atlas position on return.
(()=>{
 const route=document.getElementById('ds-route');
 let root,paint,stop;
 const title=document.title;
 function navigate(){
  if(!route){start(document.querySelector('.ds'));return}
  if(location.hash==='#design-system'){
   if(!root){
    route.append(document.getElementById('ds-template').content.cloneNode(true));
    start(route.querySelector('.ds'));
   }
   if(!route.open)route.showModal();
   document.title='Design system · Ocean Depths';
   route.scrollTop=0;root.querySelector('h1').focus({preventScroll:true});paint()
  }else if(route.open){
   stop();route.close();document.title=title;
   document.getElementById('design-link').focus({preventScroll:true})
  }
 }
 if(route){
  route.addEventListener('cancel',e=>{e.preventDefault();location.hash='design-link'});
  addEventListener('hashchange',navigate)
 }
 function start(container){
  root=container;
  const $=sel=>root.querySelector(sel),buttons=sel=>[...root.querySelectorAll(sel)];
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const cv=$('canvas'),modelButtons=buttons('[data-specimen]'),looks=buttons('[data-look]');
  function pick(set,b){set.forEach(x=>x.setAttribute('aria-pressed',String(x===b)))}
  function top(){
   if(route)route.scrollTo({top:0,behavior:'instant'});
   else scrollTo({top:0,behavior:'instant'})
  }
  if(route){
   buttons('.ds-return').forEach(a=>a.href='#design-link');
   buttons('a[href^="#ds-"]').forEach(a=>a.onclick=e=>{
    e.preventDefault();const target=$(a.hash);
    if(target===root)top();else target.scrollIntoView({block:'start'});
   })
  }
  function glyphs(){
   root.classList.toggle('ds-fallback',![...document.fonts].some(f=>f.family.includes('Material Symbols')&&f.status==='loaded'))
  }
  glyphs();document.fonts.ready.then(glyphs);document.fonts.addEventListener('loadingdone',glyphs);
  let id='manta',contour=false,yaw=0,pitch=0,engine,drag,frame;
  paint=()=>{
   if(frame)return;
   frame=requestAnimationFrame(()=>{
    frame=0;if(!cv.clientWidth||!cv.clientHeight)return;
    try{
     engine??=makePlateRenderer();
     engine.render(id,cv,.55,contour,yaw,pitch,.97,true);
    }catch{
     engine=makePlateRenderer(true);
     engine.render(id,cv,.55,contour,yaw,pitch,.97,true)
    }
    cv.classList.add('painted')
   })
  };
  function reset(){yaw=pitch=0;paint()}
  $('#ds-reset').onclick=reset;
  looks.forEach(b=>b.onclick=()=>{pick(looks,b);contour=b.dataset.look==='2';paint()});
  modelButtons.forEach(b=>b.onclick=()=>{
   pick(modelButtons,b);id=b.dataset.specimen;
   $('#ds-name').textContent=b.querySelector('b').textContent+' · '+b.querySelector('small').textContent;
   top();reset();cv.focus({preventScroll:true});
   if(cv.getBoundingClientRect().bottom>innerHeight)cv.scrollIntoView({block:'center'})
  });
  cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY]};
  cv.onpointermove=e=>{if(drag){yaw+=(e.clientX-drag[0])*.009;pitch+=(e.clientY-drag[1])*.009;drag=[e.clientX,e.clientY];paint()}};
  cv.onlostpointercapture=()=>drag=null;
  cv.onkeydown=e=>{
   if(!e.key.startsWith('Arrow'))return;
   e.preventDefault();yaw+=e.key==='ArrowRight'?.15:e.key==='ArrowLeft'?-.15:0;
   pitch+=e.key==='ArrowDown'?.15:e.key==='ArrowUp'?-.15:0;paint()
  };
  if('ResizeObserver' in window)new ResizeObserver(paint).observe(cv);
  else addEventListener('resize',paint);
  paint();
  const water=buttons('[data-water]'),sample=$('.ds-sample');
  water.forEach(b=>b.onclick=()=>{
   pick(water,b);sample.style.background=b.dataset.water;sample.style.color=b.style.color;
   sample.querySelector('small').style.color='inherit';
   const depth=b.querySelector('b').textContent,z=parseInt(depth.replaceAll(',',''));
   sample.querySelector('strong').textContent=depth;
   sample.querySelector('em').textContent=z<200?'The sunlight zone':z<1000?'The twilight zone':z<4000?'The midnight zone':z<6000?'The abyss':'The trenches';
   sample.querySelector('code').textContent=b.dataset.water.toUpperCase()
  });
  const lm=$('#ds-landmarks'),marker=$('.ds-track span'),dive=$('#ds-dive'),bar=$('.ds-track i');
  lm.onclick=()=>{marker.hidden=!marker.hidden;lm.setAttribute('aria-pressed',String(!marker.hidden))};
  buttons('.chip').forEach(b=>b.onclick=()=>b.setAttribute('aria-pressed',String(b.classList.toggle('on'))));
  let progress=0,running=false,last=0,request;
  stop=()=>{cancelAnimationFrame(request);running=false;dive.textContent=progress===1?'Dive again':'↓  Dive'};
  function advance(t){
   if(!running)return;
   progress=motion.matches?1:Math.min(1,progress+(t-last)/6500);
   bar.style.width=progress*100+'%';last=t;
   if(progress===1)stop();else request=requestAnimationFrame(advance)
  }
  dive.onclick=()=>{
   if(running){stop();return}
   if(progress===1)progress=0;
   running=true;dive.textContent='Ⅱ  Pause';last=performance.now();advance(last)
  }
 }
 navigate()
})();
