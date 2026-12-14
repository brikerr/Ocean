// Each gull has its own beat, bank and flight path. The sky is decorative.
window.flyAboveSurface=function(draw,birds,t){
 const {sin,cos}=Math;
 t*=.83;
 const poses=[
   [t+.14,.069*sin(t*.453),-.077+.062*sin(.71*t),-3.9*sin(t*.307),2.8*sin(t*.84)],
   [t*1.095+1.336,.105+.061*sin(.433*t),.172+.135*sin(.72*t),6*cos(t*.402),6*sin(.94*t)],
   [t*.944+2.845,-.172+.081*sin(.51*t),-.09+.096*sin(.81*t),5*sin(.35*t),4*cos(.698*t)]
 ];
 birds.forEach((canvas,i)=>{
   const [phase,turn,tilt,x,y]=poses[i];
   canvas.style.transform='translate('+x+'%,'+y+'%)';
   draw('gull',canvas,phase,false,turn,tilt,1,false)
 });
};
document.addEventListener('DOMContentLoaded',()=>{
 const $=q=>document.querySelector(q),atlas=window.OceanAtlas,motion=matchMedia('(prefers-reduced-motion: reduce)');
 const entries=atlas.entries.filter(e=>e.kind==='plate'),ids=entries.map(e=>e.id), stories=window.oceanStories;
 const icon=path=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+path+'"/></svg>';
 const book=icon('M12 6C9 4 5 4 2 5V19Q7 17 12 20Q17 17 22 19V5Q17 3 12 6V20');
 const styles='<div class="studySet styles" role="group" aria-label="Artwork style"><button type="button" data-style="1">'+icon('M12 2L21 7V17L12 22L3 17V7ZM3 7L12 12L21 7M12 12V22')+'Sculpted</button><button type="button" data-style="2">'+icon('M3 8Q10 2 21 8M3 12Q10 6 21 12M3 16Q10 10 21 16')+'Contour</button></div>';
 const pause=icon('M8 5V19 M16 5V19'),play=icon('M7 4L20 12L7 20Z');
 $('.at-hbtns').insertAdjacentHTML('beforeend',styles);
 document.body.insertAdjacentHTML('beforeend','<dialog class="studyModal" aria-labelledby="studyTitle"><div class="studyHead">'+styles+'<button id="more" aria-controls="reading" aria-expanded="false">'+book+'<span>Learn more</span></button><button aria-label="Close detail" class="circle" id="studyClose">'+icon('M5 5L19 19M19 5L5 19')+'</button></div><div class="stage"><canvas class="viewArea" tabindex="0" role="img" aria-label="Drag or use arrow keys to rotate"></canvas><aside id="reading" hidden aria-labelledby="noteTitle" tabindex="0"><div class="noteName"></div><h3 id="noteTitle"></h3><div class="specSize"></div><p id="inspect"></p><p id="detail"></p><section class="fieldNote"><h4 id="fieldTitle"></h4><p id="fieldBody"></p></section><div class="references"><span>Further reading</span><a id="source" target="_blank" rel="noopener noreferrer"></a><a id="secondSource" target="_blank" rel="noopener noreferrer" hidden></a></div><div class="compare"><span>Explore next</span><button id="related"></button></div></aside></div><div class="studyFoot"><div class="studyMeta"><div class="depthLine"></div><h2 id="studyTitle" aria-live="polite"></h2><p></p></div><div class="studyActions"><span>Drag to rotate</span><input type="range" aria-label="Zoom" min=".65" max="2.5" step=".01"><button class="circle" id="studyPlay"></button><button class="reset">Reset view</button></div></div></dialog>');
 const modal=$('.studyModal'),view=$('.viewArea'),zoom=$('.studyModal input'),pp=$('#studyPlay'),panel=$('#reading'),more=$('#more');
 let style=1,focus=-1,yaw=0,pitch=0,paused=motion.matches,clock=0,last=0,dirty=true,engine,drag,origin,visible=[];
 function addModel(art,i){
  const e=entries[i];
  art.classList.add('hasModel');
  art.insertAdjacentHTML('beforeend','<canvas aria-hidden="true"></canvas><button type="button" class="studyView" aria-label="Inspect '+e.name+' in 3D"><span class="enlarge">'+icon('M4 10V4H10 M14 4H20V10 M20 14V20H14 M10 20H4V14')+'</span></button>');
  art.querySelector('button').onclick=()=>open(i);
  return {i,id:e.id,art,e,canvas:art.querySelector('canvas'),rendered:0}
 }
 const cards=entries.map((e,i)=>addModel($('#atlas-'+e.id+' .at-art'),i));
 const hero={art:$('#heroModel'),id:'gull',e:{},rendered:0},all=[hero,...cards];
 const birds=[$('#gullLead'),$('#gullFar'),$('#gullNear')];
 function jumpTo(i){
  let root=cards[i].art.parentElement,r=root.getBoundingClientRect(),top=parseFloat(getComputedStyle($('.at-hudwrap')).top)+$('.at-hud').offsetHeight;
  atlas.cancelGlide();atlas.stopDive();
  window.scrollTo({top:scrollY+r.top-Math.max(top+8,(innerHeight+top-r.height)/2),behavior:'instant'});sync()
 }
 function choose(v){
  style=v;document.querySelectorAll('.studySet [data-style]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.style===v));
  all.forEach(c=>c.rendered=0);dirty=true;
 }
 function sync(){
  visible=all.filter(({art})=>{let r=art.getBoundingClientRect();return r.bottom>-40&&r.top<innerHeight+40});
  dirty=true;
 }
 function reset(){yaw=0;pitch=0;zoom.value='1';dirty=true}
 function setPlay(){pp.innerHTML=paused?play:pause;pp.setAttribute('aria-label',paused?'Play motion':'Pause motion');dirty=true}
 function reading(on){
  panel.hidden=!on;modal.classList.toggle('reading',on);more.setAttribute('aria-expanded',String(on));
  more.querySelector('span').textContent=on?'Hide notes':'Learn more';panel.scrollTop=0;dirty=true;
 }
 function open(i){
  if(!engine||document.body.classList.contains('tour-active'))return;
  atlas.cancelGlide();atlas.stopDive();focus=i;reset();setPlay();
  const e=entries[i],[title,look,detail,source,next]=stories[e.id],related=ids.indexOf(next);
  modal.classList.toggle('deep',e.depth>=550);$('#studyTitle').textContent=e.name;
  $('.depthLine').textContent=e.depth.toLocaleString('en-US')+' m  ·  '+e.sub;$('.studyMeta p').textContent=e.fact;
  pp.style.display=e.event?'none':'flex';
  const size=e.sizeLabel||(e.size<1?Math.round(e.size*100)+' cm':e.size+' m');
  $('.specSize').textContent=(e.meta || (e.event?'Vessel size':'Size reference'))+'  ·  '+size;
  $('.noteName').textContent=e.name;$('#noteTitle').textContent=title;$('#inspect').textContent=look;$('#detail').textContent=detail;
  const [heading,body,credit,url]=window.fieldNotes[e.id];
  $('#fieldTitle').textContent=heading;$('#fieldBody').textContent=body;
  const reference=$('#secondSource');
  reference.hidden=!url;reference.textContent=credit||'';
  if(url)reference.href=url;else reference.removeAttribute('href');
  $('#source').textContent=source;$('#source').href=window.oceanSources[e.id];
  $('#related').textContent=entries[related].name;$('#related').onclick=()=>{open(related);panel.focus({preventScroll:true})};panel.scrollTop=0;
  if(!modal.open){origin=document.activeElement;reading(false);document.documentElement.style.overflow='hidden';modal.showModal();view.focus({preventScroll:true})}
  dirty=true;
 }
 more.onclick=()=>{
  reading(panel.hidden);
  if(!panel.hidden)panel.focus({preventScroll:true});
 };
 $('#studyClose').onclick=()=>modal.close();
 modal.addEventListener('close',()=>{document.documentElement.style.overflow='';focus=-1;origin?.focus({preventScroll:true});sync()});
 $('.reset').onclick=reset;zoom.oninput=()=>dirty=true;
 pp.onclick=()=>{paused=!paused;setPlay()};
 view.onpointerdown=e=>{view.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY]};
 view.onpointermove=e=>{if(!drag)return;yaw+=(e.clientX-drag[0])*.009;pitch+=(e.clientY-drag[1])*.009;drag=[e.clientX,e.clientY];dirty=true};
 view.onlostpointercapture=()=>drag=null;
 view.onkeydown=e=>{if(e.key.startsWith('Arrow')){e.preventDefault();yaw+=e.key==='ArrowRight'?.15:e.key==='ArrowLeft'?-.15:0;pitch+=e.key==='ArrowDown'?.15:e.key==='ArrowUp'?-.15:0;dirty=true}};
 view.addEventListener('wheel',e=>{e.preventDefault();zoom.value=+zoom.value-e.deltaY*.001;dirty=true},{passive:false});
 document.querySelectorAll('.studySet [data-style]').forEach(b=>b.onclick=()=>choose(+b.dataset.style));
 window.addEventListener('scroll',sync,{passive:true});window.addEventListener('resize',()=>{all.forEach(c=>c.rendered=0);sync()});
 motion.addEventListener('change',()=>{paused=motion.matches;setPlay()});
 function draw(...args){
  try { engine.render(...args) }
  catch(error){
   if(!engine.element)throw error;
   console.warn('Switching the atlas to software rendering',error);
   engine=makePlateRenderer(true);
   engine.render(...args)
  }
 }
 function tick(ms){
  let delta=ms-last;
  if(!document.hidden&&(focus>=0||visible.length)&&(dirty||(!paused&&delta>(engine.element?31:78)))){
   const redraw=dirty;dirty=false;last=ms;
   if(!paused)clock+=Math.min(86,delta)/1000;
   if(focus>=0){
    if(redraw||(!entries[focus].event&&!paused))draw(ids[focus],view,clock,style===2,yaw,pitch,+zoom.value*.915,true);
   }else{
    // Software rendering costs ~50-100 ms per card, so without WebGL each card is drawn
    // once (no idle motion or scroll parallax) and at most one new card per frame.
    const soft=!engine.element;let budget=soft?1:Infinity;
    for(const c of visible){
    if(c.rendered===style&&(paused||soft&&c!==hero||c.e.event&&!redraw))continue;
    if(c!==hero&&budget--<=0){dirty=true;continue}
    if(c===hero){
      if(!birds.every(v=>v.clientWidth&&v.clientHeight))continue;
      try {
       window.flyAboveSurface(draw,birds,motion.matches?0:clock);
       c.art.classList.add('show3d');c.rendered=style;
      } catch(err){console.warn('Using the still sky',err)}
      continue
    }
    const shift=motion.matches||soft?0:(c.art.getBoundingClientRect().top+c.art.offsetHeight/2)/innerHeight-.48;
    if(!c.canvas.clientWidth||!c.canvas.clientHeight)continue;
    draw(c.id,c.canvas,clock,style===2,shift*.26,-shift*.14,1,false);
    c.rendered=style;c.art.classList.add('show3d')
   }}
  }else if(focus<0&&!visible.length)last=ms;
  requestAnimationFrame(tick)
 }
 const params=new URLSearchParams(location.search);
 engine=makePlateRenderer();
 engine.element?.addEventListener('webglcontextlost',e=>{e.preventDefault();engine=makePlateRenderer(true);dirty=true});
 choose(params.get('style')==='contour'?2:1);
 const entry=ids.indexOf(params.get('study'));
 sync();requestAnimationFrame(tick);
 document.fonts.ready.then(()=>{if(!location.hash&&entry>=0)jumpTo(entry);sync()});
 if('ResizeObserver' in window){const ro=new ResizeObserver(()=>{dirty=true;sync()});ro.observe(view);ro.observe($('.at-track'))}
});
(function fallbackIcons(){
 const dict={auto_stories:'☷',volume_off:'♩',volume_up:'♫',straighten:'⌗',view_in_ar:'◇',south:'↓',north:'↑',pause:'Ⅱ',stop_circle:'◼',play_arrow:'▷',skip_next:'▷|',close:'×',swipe_down:'↕',blur_on:'⁙',layers:'≋','3d_rotation':'⟳',swap_vert:'↕',unfold_more:'↕',unfold_less:'↕',graphic_eq:'≋'};
 const root=document.documentElement;
 function update(){
  let faces=Array.from(document.fonts),ok=faces.some(f=>f.family.includes('Material Symbols')&&f.status==='loaded');
  root.classList.toggle('icon-fallback',!ok);
  if(!ok)document.querySelectorAll('.material-symbols-outlined').forEach(el=>el.dataset.mark=dict[el.textContent.trim()]||'◇')
 }
 update();document.fonts.addEventListener('loadingdone',update);
 new MutationObserver(events=>{if(root.classList.contains('icon-fallback'))for(let ev of events){
 const el=ev.target;if(el.classList?.contains('material-symbols-outlined'))el.dataset.mark=dict[el.textContent.trim()]||'◇'
 }}).observe(document.body,{childList:true,subtree:true});
})();
