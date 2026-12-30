'use strict';
// Window preferences only. No workspace gestures write to the package.
(()=>{
 const splitter=$('#splitter'),side=$('aside'),bar=$('#tabs');
 const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
 let width=window.skimoldSide||0,gesture=null;
 function bounds(){
   const min=innerWidth<700?160:178;
   return [min,Math.max(min,Math.min(560,Math.floor((innerWidth-78)*.56),innerWidth-420))];
 }
 function layout(value=width){
   const [min,max]=bounds();
   const w=clamp(value||(innerWidth>1060?246:213),min,max);
   side.style.width=w+'px';
   for(const [name,x] of Object.entries({min,max,now:w}))splitter.setAttribute('aria-value'+name,x);
   return w;
 }
 function commit(value){
   width=value?layout(value):0;
   if(!value)layout();
   native('sidebar',{width});
 }
 function reveal(){ $('.tab.active')?.scrollIntoView({block:'nearest',inline:'nearest'}) }
 function finish(cancel=false){
   const g=gesture;
   if(!g)return;
   gesture=null;
   if(g.el.hasPointerCapture(g.id))g.el.releasePointerCapture(g.id);
   g.end(cancel);
   document.body.removeAttribute('data-drag');
 }
 function start(e,el,move,end){
   const id=e.pointerId;
   gesture={id,el,move,end};
   if(el.isConnected&&e.isTrusted)el.setPointerCapture(id);
   hide();
 }
 document.addEventListener('pointermove',e=>{
   if(gesture?.id===e.pointerId)gesture.move(e.clientX,e.clientY);
 });
 document.addEventListener('pointerup',e=>{
   if(gesture?.id!==e.pointerId)return;
   gesture.move(e.clientX,e.clientY);finish();
 });
 for(const name of ['pointercancel','lostpointercapture'])document.addEventListener(name,e=>{
   if(gesture?.id===e.pointerId)finish(true);
 });
 window.addEventListener('blur',()=>finish(true));
 window.addEventListener('keydown',e=>{
   if(gesture&&e.key==='Escape'){e.preventDefault();e.stopPropagation();finish(true)}
 },true);
 splitter.onpointerdown=e=>{
   if(e.button!==0||gesture)return;
   e.preventDefault();
   const original=side.offsetWidth;
   let value=original;
   document.body.dataset.drag='side';
   start(e,splitter,x=>{value=layout(Math.round(original+x-e.clientX))},cancel=>{
     if(cancel||original===value)layout();else commit(value);
     reveal();
   })
 };
 splitter.ondblclick=()=>{commit(0);reveal()};
 splitter.onkeydown=e=>{
   if(!['ArrowRight','ArrowLeft','Enter','Home','End'].includes(e.key))return;
   e.preventDefault();const [min,max]=bounds();
   const step=(e.shiftKey?40:10)*(e.key==='ArrowRight'?1:-1);
   commit(({Enter:0,Home:min,End:max})[e.key]??side.offsetWidth+step);reveal();
 };
 // The main pane can resize even when the window does not (e.g. sidebar folding).
 let frame;
 new ResizeObserver(()=>{
   cancelAnimationFrame(frame);
   frame=requestAnimationFrame(()=>{fit();if(!gesture)reveal()});
 }).observe($('main'));
 window.addEventListener('resize',()=>{finish(true);hide();layout();fit();reveal()});
 layout();

 // Directory order is saved. It must never share the tab-strip reorder action.
 const treePane=$('#side');
 let blockTreeClick=false;
 treePane.addEventListener('click',e=>{
   if(blockTreeClick){e.stopPropagation();e.preventDefault();blockTreeClick=false}
 },true);
 treePane.addEventListener('pointerdown',e=>{
   const line=e.target.closest('.tree .line[data-id]');
   if(!line||line.dataset.id==='home'||gesture||busy||e.button!==0||e.target.closest('button,[data-a^="fold:"]'))return;
   const source=line.dataset.id,isCat=source[0]==='C';
   let started=false,drop=null,frame=0,x=e.clientX,y=e.clientY;
   function clear(){
     if(drop)drop.el.removeAttribute('data-drop');
     drop=null;
   }
   function locate(){
     clear();
     let el=document.elementFromPoint(x,y)?.closest('.tree .line[data-id]');
     if(!el||el.dataset.id==='home')return;
     let target=el.dataset.id;
     if(isCat&&target[0]==='U'){
       target=cur(target).c.id;
       el=el.parentElement.querySelector('[data-id="'+target+'"]');
     }
     if(target===source)return;
     const box=el.getBoundingClientRect();
     const where=!isCat&&target[0]==='C'?'inside':y<box.top+box.height/2?'before':'after';
     if(isCat&&where==='after'){
       while(el.nextElementSibling?.classList.contains('sub'))el=el.nextElementSibling;
     }
     el.dataset.drop=where;drop={el,target,where};
   }
   function slide(){
     const box=treePane.getBoundingClientRect();
     if(x<box.left||x>box.right||y<box.top||y>box.bottom)return;
     const speed=clamp(y-box.bottom+34,0,16)-clamp(box.top+34-y,0,16);
     if(!speed)return;
     const prev=treePane.scrollTop;
     treePane.scrollTop+=speed;
     if(treePane.scrollTop!==prev){locate();frame=requestAnimationFrame(slide)}
   }
   start(e,line,(cx,cy)=>{
     x=cx;y=cy;
     if(!started){
       if(Math.hypot(x-e.clientX,y-e.clientY)<5)return;
       started=true;line.classList.add('treeMoving');document.body.dataset.drag='tree';
     }
     cancelAnimationFrame(frame);locate();frame=requestAnimationFrame(slide);
   },cancel=>{
     if(!started)return;
     blockTreeClick=true;setTimeout(()=>blockTreeClick=false,0);
     cancelAnimationFrame(frame);line.classList.remove('treeMoving');
     const dest=drop;clear();
     if(!cancel&&dest&&line.isConnected)orderTree(source,dest.target,dest.where);
   });
 });

 // Move siblings visually while dragging. Commit only on release so Escape
 // restores both the order and the original horizontal scroll offset.
 let skipClick=false;
 bar.addEventListener('click',e=>{
   if(skipClick){e.stopPropagation();e.preventDefault();skipClick=false}
 },true);
 bar.addEventListener('pointerdown',e=>{
   const tab=e.target.closest('.tab');
   if(!tab||gesture||e.button!==0||busy||e.target.closest('button'))return;
   skipClick=false;
   if(tabs.length<2)return;
   e.preventDefault();
   const list=tab.parentElement,els=[...list.children],from=els.indexOf(tab);
   const rects=els.map(el=>el.getBoundingClientRect()),box=list.getBoundingClientRect();
   const gap=parseFloat(getComputedStyle(list).columnGap)||0;
   const step=rects[from].width+gap,origin=list.scrollLeft;
   let x=e.clientX,to=from,dragging=false,raf;
   function paint(){
     if(!tab.isConnected)return;
     const dx=x-e.clientX+list.scrollLeft-origin;
     const center=rects[from].left+rects[from].width/2+dx;
     to=els.reduce((n,el,i)=>n+Number(i!==from&&center>rects[i].left+rects[i].width/2),0);
     els.forEach((el,i)=>{
       const d=i===from?dx:i>from&&i<=to?-step:i>=to&&i<from?step:0;
       el.style.transform=d?'translateX('+d+'px)':'';
     });
   }
   function slide(){
     const speed=clamp(x-box.right+26,0,18)-clamp(box.left+26-x,0,18);
     if(speed){
       const prev=list.scrollLeft;
       list.scrollLeft=clamp(prev+speed,0,Math.max(0,rects.at(-1).right+origin-box.right));
       if(prev!==list.scrollLeft){paint();raf=requestAnimationFrame(slide)}
     }
   }
   start(e,tab,pos=>{
     x=pos;
     if(!dragging){
       if(Math.abs(x-e.clientX)<5)return;
       dragging=true;
       document.body.dataset.drag='tabs';
       tab.classList.add('moving');list.classList.add('sorting');
     }
     cancelAnimationFrame(raf);paint();raf=requestAnimationFrame(slide);
   },cancel=>{
     if(!dragging)return;
     cancelAnimationFrame(raf);
     skipClick=true;setTimeout(()=>{skipClick=false},0);
     list.classList.remove('sorting');tab.classList.remove('moving');
     els.forEach(el=>el.style.removeProperty('transform'));
     if(!tab.isConnected)return;
     if(cancel){list.scrollLeft=origin;return}
     if(from!==to){
       tabs.splice(to,0,...tabs.splice(from,1));
       list.insertBefore(tab,els[to+(from<to?1:0)]||null);
     }
     tab.scrollIntoView({block:'nearest',inline:'nearest'});
   });
 });
 bar.addEventListener('wheel',e=>{
   const list=e.target.closest('.tablist');
   if(!list||!e.deltaY||e.deltaX||list.scrollWidth<=list.clientWidth)return;
   e.preventDefault();list.scrollLeft+=e.deltaY;
 },{passive:false});
})();
