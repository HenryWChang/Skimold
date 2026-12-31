'use strict';
// The visual editor stores only plain text, heading levels and inline runs.
// Each untouched line retains its original spelling, including legacy prefixes.
const Writing=(()=>{
 const tones=['强调','禁止','注意','建议','示例'];
 const prefix=/【(必须|禁止|注意|建议|示例)】/g;
 const heading=/^(#{1,3}) /;
 const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
 function merge(runs){
   const out=[];
   for(const run of runs){
     if(!run.text)continue;
     const last=out.at(-1);
     if(last&&last.mark===run.mark&&last.url===run.url)last.text+=run.text;
     else out.push({...run});
   }
   return out;
 }
 function readInline(s){
   const out=[];
   function scan(text,inherited='',url=''){
     const rx=/【(必须|禁止|注意|建议|示例)】|\*\*(.+?)\*\*|\[([^\]]+)\]\((素材\/C\d+\/(?:U\d+\.md)?)\)/g;
     let start=0,mark=inherited,m;
     while((m=rx.exec(text))){
       if(m.index>start)out.push({text:text.slice(start,m.index),mark,url});
       if(m[1]){
         const bounded=/^\*\*(.+?)\*\*/.exec(text.slice(rx.lastIndex));
         if(bounded){scan(bounded[1],m[1],url);rx.lastIndex+=bounded[0].length;mark=inherited}
         else mark=m[1];
       }else if(m[2])scan(m[2],mark||'强调',url);
       else scan(m[3],mark,m[4]);
       start=rx.lastIndex;
     }
     if(start<text.length)out.push({text:text.slice(start),mark,url});
   }
   scan(s);return merge(out)
 }
 function line(raw){
   const h=raw.match(heading)?.[1].length||0;
   const body=h?raw.slice(h+1):raw;
   return {h,raw:body,runs:readInline(body)}
 }
 function text(l){return l.runs.map(r=>r.text).join('')}
 function slice(runs,s,e=Infinity){
   let pos=0;const result=[];
   for(const r of runs){
     const end=pos+r.text.length;
     if(end>s&&pos<e)result.push({...r,text:r.text.slice(Math.max(0,s-pos),e-pos)});
     pos=end;
   }
   return result;
 }
 function encode(runs){
   let md='';
   for(let i=0;i<runs.length;i++){
     const r=runs[i];
     // Keep an internal jump intact even if only some of its characters are styled.
     if(r.url){
       const a=i;while(runs[i+1]?.url===r.url)i++;
       md+='['+encode(runs.slice(a,i+1).map(v=>({...v,url:''})))+']('+r.url+')';
     }else if(!r.mark)md+=r.text;
     else if(r.mark==='强调')md+='**'+r.text+'**';
     else{
       const next=runs[i+1];
       // A bare 1.0 marker runs to end of line. Existing Markdown bold
       // delimiters supply an explicit end when unmarked text follows.
       const bound=next&&(!next.mark||next.mark==='强调'||next.url);
       md+='【'+r.mark+'】'+(bound?'**'+r.text+'**':r.text);
     }
   }
   return md;
 }
 function write(l){return (l.h?'#'.repeat(l.h)+' ':'')+(l.raw??encode(l.runs))}
 function body(l){
   return l.runs.map(r=>{
     let attrs=r.mark?' data-mark="'+r.mark+'"':'';
     if(r.url)attrs+=' data-url="'+esc(r.url)+'"';
     else if(r.mark)attrs+=' title="'+r.mark+'"';
     return attrs?'<span'+attrs+'>'+esc(r.text)+'</span>':esc(r.text)
   }).join('')||'<br>';
 }
 function markup(l){
   const rule=l.raw==='---'&&!l.h;
   return '<div class="para'+(rule?' divider':'')+'" data-h="'+l.h+'">'+body(l)+'</div>';
 }
 function render(md){return md.split('\n').map(s=>markup(line(s))).join('')}
 function mount(root,md,save,notify,selectState,jump){
   const doc=root.ownerDocument;
   let lines=md.split('\n').map(line),range=[[0,0],[0,0]],composing=false;
   let history=[],future=[],lastTime=0,lastLine=-1;
   const source=()=>lines.map(write).join('\n');
   const copyRange=r=>r.map(x=>x.slice());
   const snapshot=()=>({lines,range:copyRange(range)});
   function remember(typing=false){
     const now=performance.now();
     if(!typing||now-lastTime>800||lastLine!==range[0][0]){
       history.push(snapshot());if(history.length>100)history.shift()
     }
     future=[];lastTime=typing?now:-1000;lastLine=range[0][0];
   }
   function point(node,off){
     if(node===root){
       return off>=lines.length?[lines.length-1,text(lines.at(-1)).length]:[off,0]
     }
     let block=node;
     while(block&&block.parentNode!==root)block=block.parentNode;
     if(!block)return [0,0];
     const i=Array.prototype.indexOf.call(root.childNodes,block);
     const r=doc.createRange();r.setStart(block,0);r.setEnd(node,off);
     return [i,r.toString().length];
   }
   function readRange(){
     const s=doc.getSelection();if(!s.rangeCount)return range;
     const r=s.getRangeAt(0);
     if(!root.contains(r.startContainer)||!root.contains(r.endContainer))return range;
     range=[point(r.startContainer,r.startOffset),point(r.endContainer,r.endOffset)];return range;
   }
   function locate([i,off]){
     const el=root.children[i];if(!el)return [root,0];
     const walk=doc.createTreeWalker(el,NodeFilter.SHOW_TEXT);
     let n,last;
     while((n=walk.nextNode())){
       if(off<=n.length)return [n,off];
       off-=n.length;last=n;
     }
     return last?[last,last.length]:[el,0]
   }
   function place(a,b=a){
     root.focus({preventScroll:true});
     const s=doc.getSelection(),r=doc.createRange();
     r.setStart(...locate(a));r.setEnd(...locate(b));s.removeAllRanges();s.addRange(r);
     range=[a,b];indicate()
   }
   function inside(){
     const [a,b]=range;return a[0]!==b[0]||a[1]!==b[1]
   }
   function selected(){
     const [[i,s],[j,e]]=range;
     return lines.slice(i,j+1).flatMap((l,k)=>slice(l.runs,k===0?s:0,k+i===j?e:Infinity)).filter(r=>r.text)
   }
   function selectedLink(){
     const runs=selected(),url=runs[0]?.url;
     return url&&runs.every(r=>r.url===url)?url:''
   }
   function indicate(){
     const [i,n]=range[0];if(!lines[i])return;
     const runs=inside()?selected():slice(lines[i].runs,Math.max(0,n-1),n||1);
     const first=runs[0],mark=first&&runs.every(r=>r.mark===first.mark)?first.mark:'';
     selectState(lines[i].h,mark);
   }
   function paint(follow=false){
     const box=root.closest('.scroll'),y=box?.scrollTop;
     root.innerHTML=lines.map(markup).join('');
     place(...range);if(box)box.scrollTop=y;
     if(follow&&box){
       const r=doc.getSelection().getRangeAt(0).getBoundingClientRect(),v=box.getBoundingClientRect();
       if(r.height&&r.bottom>v.bottom-20)box.scrollTop+=r.bottom-v.bottom+36;
       else if(r.height&&r.top<v.top+5)box.scrollTop-=v.top-r.top+20;
     }
   }
   function commit(follow=false){paint(follow);save(source())}
   function undo(redo=false){
     const from=redo?future:history;
     if(!from.length)return;
     (redo?history:future).push(snapshot());const next=from.pop();
     lines=next.lines;range=next.range;lastLine=-1;commit(true)
   }
   function format(type,url){
     if(composing)return;
     readRange();
     const [[i,s],[j,e]]=range;
     if(type==='rule'){insert('\n---\n');return}
     if(/^h[123]$/.test(type)){
       const last=j>i&&!e?j-1:j,level=Number(type[1]);
       const h=lines.slice(i,last+1).every(l=>l.h===level)?0:level;
       remember();lines=lines.map((l,k)=>k>=i&&k<=last?{...l,h}:l);
     }else{
       const runs=selected();
       if(!runs.length){
         if(type==='link'&&url){insert(url,{mark:'',url});return}
         notify('请先选中需要标记的文字。');return
       }
       if(type==='link'&&(i!==j||runs.some(r=>/[\[\]]/.test(r.text)))){notify('跳转文字需要在同一行，且不能包含方括号。');return}
       const off=runs.every(r=>r.mark===type);
       remember();
       lines=lines.map((l,k)=>{
         if(k<i||k>j)return l;
         const start=k===i?s:0,end=k===j?e:text(l).length;
         if(start===end)return l;
         const mid=slice(l.runs,start,end).map(r=>type==='link'?{...r,url}:({...r,mark:off?'':type}));
         return {h:l.h,runs:merge([...slice(l.runs,0,start),...mid,...slice(l.runs,end)])}
       });
     }
     commit()
   }
   function insert(str,style=null,typing=false){
     const [[i,s],[j,e]]=range,first=lines[i],last=lines[j];
     const left=slice(first.runs,0,s),right=slice(last.runs,e);
     const pieces=str.replace(/\r\n?/g,'\n').split('\n');
     const basis=style||((s>0&&s<text(first).length)?left.at(-1):null);
     const added=pieces.map((piece,k)=>({
       h:k===0?first.h:0,runs:merge([...(k===0?left:[]),{text:piece,mark:basis?.mark||'',url:basis?.url||''},...(k===pieces.length-1?right:[])])
     }));
     remember(typing);lines=[...lines.slice(0,i),...added,...lines.slice(j+1)];
     const to=[i+added.length-1,(pieces.length===1?s:0)+pieces.at(-1).length];
     range=[to,to];commit(true);
   }
   // Native input and IME composition stay in WebKit. Only commit completed
   // edits, keeping unaffected lines and their original Markdown untouched.
   function sync(){
     if(composing)return;
     const nextRange=copyRange(readRange());
     const updated=Array.from(root.childNodes,(el,i)=>{
       const l=lines[i],newText=el.textContent.replaceAll('\u00a0',' ');
       if(l&&text(l)===newText)return l;
       const runs=[];
       function collect(n,mark='',url=''){
         if(n.nodeType===3){runs.push({text:n.nodeValue.replaceAll('\u00a0',' '),mark,url});return}
         n.childNodes.forEach(sub=>collect(sub,n.dataset?.mark||mark,n.dataset?.url||url))
       }
       collect(el);return {h:Number(el.dataset?.h)||0,runs:merge(runs)}
     });
     if(!updated.length)updated.push(line(''));
     if(updated.length===lines.length&&updated.every((l,i)=>l===lines[i]))return;
     if(nextRange.some(x=>x[0]>=updated.length))nextRange.splice(0,2,[0,0],[0,0]);
     const saved=range;range=before||saved;remember(true);before=null;
     lines=updated;range=nextRange;
     if(root.children.length!==lines.length||!root.firstElementChild?.matches('.para'))paint();
     save(source());indicate()
   }
   let before=null;
   root.innerHTML=lines.map(markup).join('');
   root.addEventListener('compositionstart',()=>{before=copyRange(readRange());composing=true});
   root.addEventListener('compositionend',()=>{composing=false;sync()});
   root.addEventListener('input',sync);
   root.addEventListener('paste',e=>{
     e.preventDefault();readRange();insert(e.clipboardData.getData('text/plain'))
   });
   root.addEventListener('beforeinput',e=>{
     if(composing||e.isComposing||!e.cancelable)return;
     const kind=e.inputType;
     const [[i,s],[j,t]]=readRange();before=copyRange(range);
     if(kind==='historyUndo'||kind==='historyRedo'){e.preventDefault();undo(kind==='historyRedo');return}
     if(kind.startsWith('format')){e.preventDefault();if(kind==='formatBold')format('强调');return}
     if(kind==='insertParagraph'||kind==='insertLineBreak'){e.preventDefault();insert('\n');return}
     if(kind.startsWith('delete')){
       if(i!==j){e.preventDefault();insert('');return}
       if(inside())return;
       if(kind.endsWith('Backward')&&!s){
         e.preventDefault();
         if(lines[i].h){format('h'+lines[i].h);return}
         if(i){range=[[i-1,text(lines[i-1]).length],[i,0]];insert('')}
       }else if(kind.endsWith('Forward')&&s===text(lines[i]).length){
         e.preventDefault();if(i<lines.length-1){range=[[i,s],[i+1,0]];insert('')}
       }
     }else if(kind==='insertText'&&e.data!=null&&i!==j){
       e.preventDefault();insert(e.data,null,true)
     }
   });
   root.addEventListener('click',e=>{
     const path=e.target.closest('[data-url]')?.dataset.url;
     if(path&&(e.metaKey||!root.isContentEditable))jump(path);
   });
   root.onkeydown=e=>{
     if((e.metaKey||e.ctrlKey)&&!e.isComposing){
       if(e.key.toLowerCase()==='z'){e.preventDefault();undo(e.shiftKey)}
       if(e.key.toLowerCase()==='b'&&!e.shiftKey){e.preventDefault();format('强调')}
     }
   };
   function remapLinks({rewrite,oldPath,newPath}){
     // Undoing a text edit after moving a unit must not resurrect its old path.
     const map=new Map();
     function remap(old){
       if(!map.has(old)){
         const src=write(old),next=rewrite(src);
         map.set(old,next===src?old:line(next));
       }
       return map.get(old);
     }
     lines=lines.map(remap);
     for(const item of [...history,...future])item.lines=item.lines.map(remap);
     for(const el of root.querySelectorAll('[data-url]')){
       if(el.dataset.url===oldPath)el.dataset.url=newPath;
     }
   }
   function splitHere(){
     const [[i,off]]=readRange(),l=lines[i];
     if(!l)return [source(),''];
     if(off>=text(l).length)return [lines.slice(0,i+1).map(write).join('\n'),lines.slice(i+1).map(write).join('\n')];
     if(!off)return [lines.slice(0,i).map(write).join('\n'),lines.slice(i).map(write).join('\n')];
     return [[...lines.slice(0,i),{h:l.h,runs:slice(l.runs,0,off)}].map(write).join('\n'),
       [{h:0,runs:slice(l.runs,off)},...lines.slice(i+1)].map(write).join('\n')];
   }
   return {splitHere,remapLinks,format,place,readRange,indicate,undo,inside,selectedLink,source,root};
 }
 return {line,write,render,tones,mount,text};
})();
if(typeof module!=='undefined')module.exports=Writing;
