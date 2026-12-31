'use strict';
// Keep only coordinates and stable package IDs. Never persist DOM text or search queries.
const Session=(()=>{
 const list=value=>Array.isArray(value)?value:[];
 const index=n=>Number.isSafeInteger(n)&&n>=0;
 const offset=n=>Number.isFinite(n)&&n>=0?n:0;
 let positions=new Map(),lastField;
 function clear(){positions.clear();lastField=null}
 function track(e){
   if(e.target.matches('#intro,.catnote,.noteText,.pinText,.tag,.longtext'))lastField=e.target;
 }
 document.addEventListener('focusin',track);
 function selection(){
   if(mode!=='edit')return;
   if(sheet)return {kind:'intro',part:sheet.part,range:sheet.readRange()};
   const f=lastField;
   if(!f?.isConnected)return;
   const kind=['catnote','tag','noteText','pinText','longtext'].find(k=>f.classList.contains(k));
   const pos={kind,start:f.selectionStart,end:f.selectionEnd,top:f.scrollTop,left:f.scrollLeft};
   if(kind==='catnote')return pos;
   pos.card=Number(f.closest('.note')?.dataset.idx??f.dataset.card);
   if(kind==='pinText'){
     // Empty pin rows are not serialized to Markdown.
     const pins=cur().u?.cards?.[pos.card]?.pins||[],j=Number(f.closest('.pinRow').dataset.pin);
     if(!pins[j]?.text.trim())return;
     pos.pin=pins.slice(0,j).filter(x=>x.text.trim()).length;
   }
   return pos
 }
 function remember(){
   const area=$('.scroll');
   if(!area)return;
   scroll[active]=area.scrollTop;
   const mark=selection();
   if(mark)positions.set(active,mark);
   else positions.delete(active);
 }
 function capture(){
   if(!Auto.active())return {};
   remember();
   const pages=tabs.map(id=>{
     const page={id,top:scroll[id]||0};
     if(positions.has(id))page.mark=positions.get(id);
     return page
   });
   return {pages,active,mode,folded:[...folded],hidden:$('#workspace').classList.contains('fold'),
     side:panel==='files'?$('#side').scrollTop:0,left:$('.tablist').scrollLeft}
 }
 function prepare(view){
   clear();
   if(!view)return;
   const valid=new Set(['home']),categories=new Set();
   for(const c of p.cats){
     valid.add(c.id);categories.add(c.id);
     for(const u of c.units)valid.add(u.id)
   }
   tabs=[];
   for(const item of list(view.pages)){
     if(!valid.delete(item?.id))continue;
     tabs.push(item.id);scroll[item.id]=offset(item.top);
     if(item.mark)positions.set(item.id,item.mark)
   }
   if(!tabs.length)tabs.push('home');
   active=tabs.includes(view.active)?view.active:tabs[0];
   if(view.mode==='preview'&&(active==='home'||cur().u))mode='preview';
   if(view.mode==='raw'&&(active==='home'||Model.isDocument(cur().u)))mode='raw';
   folded=new Set(list(view.folded).filter(id=>categories.has(id)));
   $('#workspace').classList.toggle('fold',view.hidden===true);
 }
 function restore(view){
   const area=$('.scroll'),mark=positions.get(active);
   if(view){
     $('#side').scrollTop=offset(view.side);
     $('.tablist').scrollLeft=offset(view.left);
     $('.tab.active')?.scrollIntoView({block:'nearest',inline:'nearest'});
   }
   if(mode==='edit'&&mark){
     if(sheet&&mark.kind==='intro'){
       sheet=Grids.writer(mark.part)||sheet;
       const points=list(mark.range);
       if(points.length===2&&points.every(pt=>Array.isArray(pt)&&pt.length===2&&pt.every(index))){
         const clamp=([row,col])=>{
           const i=Math.min(row,sheet.root.children.length-1);
           return [i,Math.min(col,sheet.root.children[i].textContent.length)]
         };
         sheet.place(...points.map(clamp))
       }
     }else if(index(mark.start)&&index(mark.end)){
       let f;
       if(mark.kind==='catnote')f=$('.catnote');
       else if(index(mark.card)&&cur().u?.cards?.[mark.card]){
         const card=$('.note[data-idx="'+mark.card+'"]');
         if(mark.kind==='longtext'&&view){act('focus:'+mark.card);f=$('.longtext')}
         if(mark.kind==='tag'||mark.kind==='noteText')f=card?.querySelector('.'+mark.kind);
         if(mark.kind==='pinText'&&index(mark.pin))f=card?.querySelectorAll('.pinText')[mark.pin];
       }
       if(f){
         f.focus({preventScroll:true});f.setSelectionRange(mark.start,mark.end);
         f.scrollTop=offset(mark.top);f.scrollLeft=offset(mark.left)
       }
     }
   }
   area.scrollTop=scroll[active]||0;
 }
 return {clear,remember,capture,prepare,restore}
})();
