const pause=()=>new Promise(resolve=>setTimeout(resolve,80));
Grids.sample();changeTheme(skin);
if(testNo===5||testNo===7){
 const cards=cur('U001').u.cards;
 cards[0].tag='WIDE WAV 现场安排 · 设备验收与紧急事项';
 cards[1].tag='WWW⚡️中文图钉 · 录音与采样'.repeat(3);
 cards[2].tag='';cards[3].tag='iiiiiiii';cards[4].tag='WWWWWWWW';
 cards[0].pins[0].text='在时间安排上请与船长联系确认，天气有变化时要调整行程。'.repeat(3)
}
if(testNo>=11){
 const cards=cur('U001').u.cards;
 const normal=cards[0],wide=cur('U005').u.cards.at(-1);
 const short=Model.card('进度',Blocks.encode([{name:'进度',cols:['编号','状态'].map(n=>Book.input('',n)),rows:[['1','未开始'],['2','校对中']]}]),'gold');
 const make=(n,count=0)=>Model.card('记录 '+(n+1),'现场录音与采样。'.repeat(1+n%12),Model.palette[n%6],
   Array.from({length:count},(_,i)=>Model.pin(Model.pinTypes[i%4],'现场记录 '+i+'，保留分轨。'.repeat(1+i%7))));
 const batch=[normal,make(0),make(1),wide,make(2),normal,normal,short,make(3,7),make(4),wide];
 if(testNo!==11)for(let i=0;i<117;i++)batch.push(i%7===0?normal:i%6===0?short:make(i,i%19===0?35:i%4));
 cur('U001').u.cards=JSON.parse(JSON.stringify(batch))
}
go(target);await pause();
const errors=[],check=(ok,why)=>{if(!ok)errors.push(why)};
const box=t=>t.getBoundingClientRect(),mid=t=>box(t).top+box(t).height/2;
const near=(a,b,tol=1)=>Math.abs(a-b)<=tol;
const tags=all('.notehead .tag');
if(testNo===5||testNo===7){
 check(tags[4].clientWidth>tags[3].clientWidth+10,'font metrics');
 const long=tags[1],width=long.clientWidth;
 long.focus({preventScroll:true});await pause();
 if(!document.hasFocus())return 'FAIL inactive layout window';
 check(['start','left'].includes(getComputedStyle(long).textAlign)&&near(width,long.clientWidth),'edit without moving '+[width,long.clientWidth,getComputedStyle(long).textAlign,document.activeElement.className,document.hasFocus(),long.matches(':focus')]);
 long.blur();
 check(getComputedStyle(long).textOverflow==='ellipsis'&&long.value===cur().u.cards[1].tag,'long label');
 $('.scroll').scrollTop=0;
}
const info=[innerWidth,$('main').clientWidth];
check($('.bar>.grow').clientHeight<23,'wrapped sidebar title');
for(const t of all('.bar,#tabs,.head,.scroll,.grid,.note,.notehead,.gridCaption,.pinRow,.gridOps,.notefoot,.richTools,.gridPages,.overviewPins')){
 check(t.scrollWidth<=t.clientWidth+2,'overflow '+t.className+' '+t.clientWidth+'/'+t.scrollWidth)
}
for(const note of all('.note')){
 const head=note.querySelector('.notehead'),tag=head.querySelector('.tag'),dot=head.querySelector('.color'),foot=note.querySelector('.notefoot');
 const y=mid(tag)-box(note).top;
 if(testNo<11)info.push([note.clientWidth,+y.toFixed(1),tag.clientWidth]);
 check(getComputedStyle(tag).textAlign==='center','tag alignment');
 check(near(y,26,1.5),'tag y '+y);
 for(const item of [dot,head.querySelector('.grip svg'),...head.querySelectorAll('.mini svg')]){
  if(item.clientWidth)check(near(mid(item),mid(tag),1.1),'tag vs icon '+(mid(item)-mid(tag)))
 }
 check(near(box(foot).left-box(note).left,box(note).right-box(foot).right),'uneven inset');
 for(const t of note.querySelectorAll('.tableFrame,.pinList,.noteText,.notehead')){
  if(t.clientWidth)check(near(box(t).left,box(foot).left)&&near(box(t).right,box(foot).right),'side '+t.className)
 }
 const caption=note.querySelector('.gridCaption');
 if(caption){
   const ops=caption.querySelector('.gridOps');
   check(ops.clientWidth<222||ops.clientHeight<35,'split toolbar '+ops.clientWidth);
   check(near(box(caption).left,box(foot).left)&&near(box(caption).right,box(foot).right),'caption edges');
   const cmds=[...caption.querySelectorAll('button,.headCount,.muted')].filter(b=>b.clientWidth);
   for(const c of cmds){
     if(Math.abs(mid(c)-mid(tag))<22)check(box(c).left>=box(tag).right-1&&box(c).right<=box(dot.parentElement).left+1,'collision '+c.className);
   }
 }
}
for(const cap of all('.paper .gridCaption:has(.gridOps)')){
 if(cap.clientWidth<365)check(near(mid(cap.querySelector('.headCount')),mid(cap.querySelector('.anchorBtn'))),'orphaned header control')
}
const board=$('.grid.fitted');
if(board){
 function verify(){
   const gap=parseFloat(getComputedStyle(board).columnGap);
   const bounds=box(board),open=[];
   let prev;
   for(const [i,n] of Array.from(board.children).entries()){
     const r=box(n);
     check(!n.matches('.note')||+n.dataset.idx===i,'DOM order '+i);
     check(!prev||r.top>prev.top||near(r.top,prev.top,.1)&&r.left>prev.left,'reading order '+i);
     check(r.left>=bounds.left-1&&r.right<=bounds.right+1&&r.bottom<=bounds.bottom+1,'board bounds '+i);
     for(let k=open.length-1;k>=0;k--){
       const old=open[k];
       if(old.bottom+gap<=r.top+1)open.splice(k,1);
       else check(old.right+gap<=r.left+1||r.right+gap<=old.left+1,'overlap '+i)
     }
     open.push(r);prev=r
   }
 }
 verify();
 if(testNo===4)check(near(box(board.children[0]).top,box(board.children[1]).top),'wide table left a gap');
 if(testNo===9)check(near(box(board.children[0]).width,box(board.children[1]).width),'orphan before full table');
 if(testNo===11)check(box(board.children[2]).top<box(board.children[0]).bottom,'unused space next to tall table');
 if(testNo>=11){
   const saved=JSON.stringify(cur().u.cards),field=board.querySelector('.noteText');
   if(testNo===12)check(box(board.children[2]).top>box(board.children[1]).top&&box(board.children[2]).top<box(board.children[0]).bottom,'unfilled space beside a tall table');
   info.push([tags.length,all('.tableNote').length,all('.pinRow').length,board.clientHeight]);
   const height=field.style.height;
   field.style.height='420px';await pause();verify();
   field.style.height=height;await pause();verify();
   const side=$('aside'),previous=side.style.width;
   side.style.width='380px';await pause();verify();
   side.style.width=previous;await pause();verify();
   check(saved===JSON.stringify(cur().u.cards),'mutated cards');
   check(field===board.querySelector('.noteText'),'remounted editor')
 }
}
for(const p of all('.pinRow')){
 const label=p.querySelector('.pinLabel'),field=p.querySelector('.pinText'),remove=p.querySelector('.pinRemove');
 check(field.clientWidth>72,'pin width '+field.clientWidth);
 check(near(mid(label),mid(remove),1),'pin actions');
 if(getComputedStyle(p).display==='grid')check(box(field).top>=box(label).bottom&&field.clientWidth>=p.clientWidth-16,'stacked pin')
 else if(field.clientHeight<29)check(near(mid(label),mid(field),1),'short pin center '+(mid(label)-mid(field)))
}
return JSON.stringify(info)+' '+(errors.length?'FAIL '+[...new Set(errors)].join('; '):'PASS')
