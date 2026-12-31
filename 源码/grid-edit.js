'use strict';
// All indexes below are logical positions, independent of paging and presentation.
const GridEdit=(()=>{
 const B=typeof module==='undefined'?Book:require('./book');
 const check=(v,reason)=>{if(!v)throw Error(reason)};
 function tsv(s){
   const rows=[];let row=[],v='',quote=false,end=false;
   const finish=()=>{check(!rows.length||row.length===rows[0].length,'粘贴区域各行列数不一致。');rows.push(row);row=[];check(rows.length<=50000&&rows.length*rows[0].length<=500000,'粘贴区域超出容量。')};
   for(let i=0;i<s.length;i++){
     const x=s[i];
     if(quote){
       if(x!=='"')v+=x;
       else if(s[i+1]==='"'){v+='"';i++}else{quote=false;end=true}
     }else if(x==='\t'||x==='\n'||x==='\r'){
       row.push(v);v='';end=false;check(row.length<=128,'最多支持 128 列。');
       if(x!=='\t'){if(x==='\r'&&s[i+1]==='\n')i++;finish()}
     }else if(end)throw Error('引号结束后应换列或换行。');
     else if(!v&&x==='"')quote=true;
     else v+=x;
   }
   check(!quote,'引号未闭合。');
   if(row.length||v||end){row.push(v);check(row.length<=128,'最多支持 128 列。');finish()}
   return rows.length?rows:[['']];
 }
 function clipboard(rows){
   return rows.map(r=>r.map(v=>/[\t\r\n"]/.test(v)?'"'+v.replaceAll('"','""')+'"':v).join('\t')).join('\r\n')+'\r\n'
 }
 // Use logical coordinates, including the two editable field bands. Never
 // derive clipboard contents from the text selection of the drag origin.
 function blockValues(s,[a,b,z,k],visible){
   if(a<0)return [s.cols.slice(b,k+1).map(f=>a===-2?f.group:f.name)];
   const rows=visible?visible.filter(r=>r>=a&&r<=z).map(r=>s.values[r]):s.values.slice(a,z+1);
   return rows.map(row=>row.slice(b,k+1))
 }
 function bindSelection(root,{area,sheet,discontinuous,erase,menu,preserve}){
   const multi=box=>box&&(box[0]!==box[2]||box[1]!==box[3]);
   function transfer(box,command,event){
     const [a,b,z,k]=box,s=sheet();
     const rows=a>=0&&discontinuous(a,z)?Array.from(root.querySelectorAll('[data-row]'),tr=>+tr.dataset.row):null;
     if(command!=='copy'){
       if(a>=0&&k>=s.width)return toast('选区包含只读计算列。');
       if(a>=0&&rows&&rows.filter(r=>r>=a&&r<=z).length!==z-a+1)return toast('选区包含隐藏行，请先清空搜索或分段选择。');
       try{checkPaste(s,a,b,z-a+1,k-b+1)}catch(error){return toast(error.message)}
     }
     if(command!=='clear'){
       const values=blockValues(s,box,rows);
       const text=multi(box)?clipboard(values):values[0][0];
       if(event)event.clipboardData.setData('text/plain',text);
       else native('editCommand',{command:'copy',text})
     }
     if(command!=='copy')erase(a,b,Array.from({length:z-a+1},()=>Array(k-b+1).fill('')))
   }
   for(const type of ['copy','cut'])root.addEventListener(type,e=>{
     const box=area();
     if(!box||!e.target.closest('[data-point]'))return;
     if(!multi(box)&&(type==='cut'||e.target.selectionEnd>e.target.selectionStart))return;
     e.preventDefault();transfer(box,type,e)
   });
   root.addEventListener('keydown',e=>{
     const box=area();
     if(!multi(box)||e.isComposing||!e.target.closest('[data-point]'))return;
     const command=e.metaKey||e.ctrlKey?({c:'copy',x:'cut'})[e.key.toLowerCase()]:
       ['Backspace','Delete'].includes(e.key)?'clear':null;
     if(command){e.preventDefault();transfer(box,command)}
   });
   // WebKit normally focuses the cell under a secondary click before contextmenu.
   let pending;
   root.addEventListener('pointerdown',e=>{
     const td=e.target.closest('[data-point]'),box=area();
     pending=null;
     if(!td||!(e.button===2||e.ctrlKey))return;
     const field=root.getRootNode().activeElement;
     if(multi(box)&&inside(box,rect(td.dataset.point.split(',').map(Number)))){
       pending={td,restore:preserve(),field};e.preventDefault()
     }else pending={td,text:td.contains(field)&&field.selectionEnd>field.selectionStart?
       [field.selectionStart,field.selectionEnd]:null}
   });
   root.addEventListener('contextmenu',e=>{
     const td=e.target.closest('[data-point]');if(!td)return;
     e.preventDefault();
     const before=pending?.td===td?pending:null;
     pending=null;
     if(before?.restore){
       before.field?.focus({preventScroll:true});
       before.restore()
     }
     const [r,c]=td.dataset.point.split(',').map(Number),point=rect([r,c]);
     const field=td.querySelector('input,textarea,.gridStatic');
     const box=area(),many=multi(box)&&inside(box,point);
     if(!many){
       if(root.getRootNode().activeElement!==field||multi(box)){
         field.blur();field.focus({preventScroll:true});field.select?.()
       }
       if(before?.text)field.setSelectionRange(...before.text);
       else if(before)field.select?.()
     }
     const target=many?box:point,readOnly=r>=0&&target[3]>=sheet().width;
     const partial=!many&&field.selectionEnd>field.selectionStart&&field.selectionEnd-field.selectionStart<field.value.length;
     editMenu(e,{
       copy:true,cut:!readOnly,paste:!readOnly,
       transfer:command=>{
         if(command==='paste'||partial)native('editCommand',{command});
         else{
           if(!many){field.blur();field.focus({preventScroll:true});field.select?.()}
           transfer(target,command)
         }
       },
       clear:!readOnly?()=>{if(!many)field.blur();transfer(target,'clear')}:null,
       ...menu(r,c,many)
     })
   })
 }
 // Display labels may be empty or repeated. Give only ambiguous fields a
 // unique lookup key, leaving the text the user typed visible in the grid.
 function identify(cols){
   const used=new Set(),missing=[];
   cols.forEach((f,i)=>{
     delete f.key;
     const name=B.label(f);
     if(!f.name||used.has(name))missing.push(i);
     else used.add(name)
   });
   for(const i of missing){
     let key='列 '+(i+1);
     while(used.has(key))key+='_';
     cols[i].key=key;used.add(key)
   }
   return cols
 }
 function pastedFields(head){
   return identify(head.map(h=>{
     const parts=h.split(' / '),name=parts.pop().trim();
     return B.input(parts.join(' / ').trim(),name)
   }))
 }
 function setCount(s,count){
   const h=B.headers(s);
   check(Number.isInteger(count)&&count>=0&&count<=h.total,'请选择 0 至 '+h.total+' 行作为表头。');
   if(count===h.base&&!s.grouped)delete s.headerRows;
   else s.headerRows=count
 }
 function setFields(s,c,values,group=false,span=1){
   if(group&&span>1&&values.length===1)values=Array(span).fill(values[0]);
   check(c>=0&&c+values.length<=s.cols.length,'超出表格列数。');
   values.forEach((v,j)=>s.cols[c+j][group?'group':'name']=v.trim());
   if(group){
     if(!s.cols.some(f=>f.group)){s.grouped=true;s.headerRows??=2}
     else if(s.grouped){delete s.grouped;setCount(s,s.headerRows)}
   }
   identify(s.cols)
 }
 function countTools(s){
   const {count,total}=B.headers(s);
   return '<div class="headCount" title="将最上方的几行设为表头">'+
     '<button type="button" data-step="-1" aria-label="减少表头行数" '+(!count?'disabled':'')+'>−</button>'+
     '<label>表头 <input aria-label="表头行数" inputmode="numeric" value="'+count+'" size="'+Math.max(1,String(count).length)+'"> 行</label>'+
     '<button type="button" data-step="1" aria-label="增加表头行数" '+(count>=total?'disabled':'')+'>＋</button></div>'
 }
 function bindCount(root,s,change){
   const box=root.querySelector('.headCount'),input=box.querySelector('input');
   const {count}=B.headers(s);
   box.querySelectorAll('button').forEach(b=>{
     b.onmousedown=e=>{if(input.matches(':focus'))e.preventDefault()};
     b.onclick=()=>{
       const field=root.getRootNode().activeElement;
       if(field&&field!==input&&field.matches('input,textarea'))field.blur();
       const current=input.matches(':focus')&&/^\d+$/.test(input.value)?Number(input.value):count;
       input.value=String(count);change(current+Number(b.dataset.step))
     }
   });
   input.onfocus=()=>input.select();
   input.onchange=()=>{
     const value=/^\d+$/.test(input.value.trim())?Number(input.value):NaN;
     input.value=String(count);if(value!==count)change(value)
   };
   input.onkeydown=e=>{
     if(e.isComposing)return;
     if(e.key==='Enter'||e.key==='Escape'){
       e.preventDefault();e.stopPropagation();
       if(e.key==='Escape')input.value=String(count);
       input.blur()
     }
   }
 }
 // Render both the embedded and expanded editor from the same field rows.
 function drawFields(table,s,edit,first=true,resize=false){
   const {grouped,count,base}=B.headers(s);
   for(let i=base-1;i>=0;i--){
     const group=grouped&&i===0,header=i<count;
     if(!header&&!first)continue;
     const row=(header?table.tHead:table.tBodies[0]).insertRow(0);
     row.className='fieldRow';
     for(let c=0;c<s.cols.length;){
       const f=s.cols[c],value=group?f.group:f.name;
       let end=c+1;
       if(group&&value)while(s.cols[end]?.group===value&&!s.merges?.some(m=>m[0]===-2&&(m[1]===end||m[3]+1===end)))end++;
       const td=document.createElement(header?'th':'td');
       td.colSpan=end-c;td.dataset.field=c;td.title=value;
       if(group)td.dataset.group=String(end-c);
       else if(!B.stored(f)){
         const fn=document.createElement('span');fn.className='fnLabel';fn.textContent='ƒ';td.append(fn)
       }
       if(edit){
         const input=document.createElement('input');input.className='gridHead';
         input.maxLength=120;input.defaultValue=input.value=value;input.spellcheck=false;
         input.setAttribute('aria-label',(group?'分组 ':'列名 ')+(c+1));
         td.append(input);
         if(resize&&!group){
           const grip=document.createElement('span');grip.className='resizer';grip.setAttribute('role','separator');
           grip.setAttribute('aria-orientation','vertical');grip.title='拖动调整列宽，双击适应内容';td.append(grip)
         }
       }else td.append(document.createTextNode(value));
       row.append(td);c=end
     }
   }
 }
 function fieldOp(input){
   const td=input.parentElement;
   return {kind:'rename',c:+td.dataset.field,group:td.hasAttribute('data-group'),span:Number(td.dataset.group)||td.colSpan,value:input.value}
 }
 const rect=([r,c],[y,x]=[r,c])=>[Math.min(r,y),Math.min(c,x),Math.max(r,y),Math.max(c,x)];
 const overlaps=([a,b,z,k],[r,c,y,x])=>r<=z&&c<=k&&y>=a&&x>=b;
 const inside=([a,b,z,k],[r,c,y,x])=>a<=r&&b<=c&&z>=y&&k>=x;
 function mergeAt(s,r,c){return s.merges?.find(area=>inside(area,[r,c,r,c]))}
 function checkPaste(s,r,c,n,m){
   if(n*m>1&&s.merges?.some(area=>overlaps(area,[r,c,r+n-1,c+m-1])))
     throw Error('粘贴范围内有合并格，请先拆分，以免覆盖隐藏的原值。')
 }
 function setMerges(s,list){
   if(list.length)s.merges=list;else delete s.merges
 }
 function mergeMode(s,area){
   if(!area)return '';
   const [a,b,z,k]=area;
   if(a===z&&b===k)return mergeAt(s,a,b)?'split':'';
   return 'merge'
 }
 function merge(s,area){
   const mode=mergeMode(s,area),[a,b,z]=area;
   check(mode,'请先拖选要合并的区域。');
   const list=s.merges||[];
   if(mode==='split'){setMerges(s,list.filter(m=>!overlaps(m,area)));return}
   const extra=B.headers(s).extra;
   check((a<0)===(z<0)&&(a<extra)===(z<extra),'请分别合并列名、表头或正文内的单元格。');
   check(list.every(m=>!overlaps(m,area)||inside(area,m)),'选区只覆盖了部分合并格，请先拆分。');
   setMerges(s,[...list.filter(m=>!overlaps(m,area)),area.slice()])
 }
 function moveMerges(s,axis,pos,delta){
   if(!s.merges)return;
   const list=[];
   for(const area of s.merges){
     const box=area.slice(),end=axis+2;
     if(pos<=box[end]){
       if(delta<0&&box[axis]===pos&&box[end]===pos)continue;
       if(pos<box[axis]||delta>0&&pos===box[axis])box[axis]+=delta;
       box[end]+=delta
     }
     if(box[0]!==box[2]||box[1]!==box[3])list.push(box)
   }
   setMerges(s,list)
 }
 function newSheet(book){
   check(book.length<16,'每个工作簿最多 16 张表。');
   let n=book.length+1;while(book.some(s=>s.name==='子表 '+n))n++;
   return {name:'子表 '+n,cols:[1,2,3].map(i=>B.input('','列 '+i)),rows:Array.from({length:4},()=>['','',''])}
 }
 // Merge the display only. Hidden inputs retain their original addresses.
 function layoutMerges(table,s){
   const rows=new Map();
   for(const tr of table.rows){
     const r=tr.classList.contains('fieldRow')?(tr.cells[0].hasAttribute('data-group')?-2:-1):+tr.dataset.row;
     rows.set(r,tr);
     for(const td of tr.cells)td.dataset.point=r+','+(td.dataset.field??td.cellIndex)
   }
   for(const [a,b,z,k] of s.merges||[]){
     if(a===-2){
       const group=rows.get(a);if(!group)continue;
       const fields=Array.from(group.cells).filter(td=>+td.dataset.field>=b&&+td.dataset.field<=k);
       if(!fields.length)continue;
       fields[0].colSpan=k-b+1;fields[0].classList.add('merged');
       for(const td of fields.slice(1)){td.hidden=true;td.mergeAnchor=fields[0]}
       continue
     }
     // Row spans cannot cross a page or an HTML table section. Render each
     // visible contiguous portion without moving or copying the source rows.
     let anchor,last;
     for(let r=a;r<=z;r++){
       const row=rows.get(r);
       if(!row){anchor=null;continue}
       if(!anchor||last!==row.parentElement){
         anchor=row.cells[b];last=row.parentElement;
         anchor.colSpan=k-b+1;anchor.classList.add('merged');
         anchor.title=(anchor.title?anchor.title+' · ':'')+'合并 '+(z-a+1)+' 行 × '+(k-b+1)+' 列，拆分可查看各格内容';
         if(r!==a)anchor.title='跨页合并 · '+anchor.title
       }else anchor.rowSpan++;
       for(let c=b;c<=k;c++){
         const td=row.cells[c];if(td===anchor)continue;
         td.hidden=true;td.mergeAnchor=anchor;
         if(td.matches('.marked,.dotpin')){
           anchor.classList.add('containsPin');anchor.title+=' · '+td.title
         }
       }
     }
   }
 }
 function rangeStyle(root,area,button,s){
   const action=mergeMode(s,area);
   button.disabled=!action;
   button.textContent=action==='split'?'拆分':'合并';
   button.title=action==='split'?'拆分并显示原有单元格':'从格内空白处拖选，合并后显示左上格，拆分可还原';
   for(const td of root.querySelectorAll('.dragRange'))td.classList.remove('dragRange');
   if(action!=='merge')return;
   for(const td of root.querySelectorAll('[data-point]:not([hidden])')){
     const [r,c]=td.dataset.point.split(',').map(Number);
     if(overlaps(area,[r,c,r+td.rowSpan-1,c+td.colSpan-1]))td.classList.add('dragRange')
   }
 }
 function change(book,tab,original,op){
   const next=book.map(t=>({...t,cols:t.cols.map(c=>c.args?{...c,args:c.args.slice()}:{...c})}));
   const s=next[tab];s.rows=s.rows.slice();
   let pins=original.map(p=>p.at?{...p,at:p.at.slice()}:{...p});
   let width=s.cols.filter(B.stored).length;
   function capacity(rows,cols){
     check(rows<=50000&&cols<=128&&rows*cols+next.reduce((sum,t)=>sum+(s===t?0:t.rows.length*t.cols.length),0)<=500000,'单表上限 5 万行、128 列，整个工作簿最多 50 万格。')
   }
   function shift(axis,pos,delta){
     moveMerges(s,axis-1,pos,delta);
     pins=pins.filter(pin=>{
       if(pin.at?.[0]!==tab)return true;
       const v=pin.at[axis];
       if(delta<0&&v===pos)return false;
       if(v>=pos)pin.at[axis]+=delta;
       return true
     })
   }
   function columns(pos,delta){
     check(pos>=0&&pos<=(delta>0?width:s.cols.length-1),'请选择有效列。');
     capacity(s.rows.length,s.cols.length+delta);
     const stored=pos<width||delta>0;
     if(delta<0&&stored)check(width>1,'至少保留一列输入数据。');
     function adjust(c,j){
       check(delta>0||c.args[j]!==pos,'「'+B.label(c)+'」正在引用这列，已保留原列。');
       if(c.args[j]>=pos)c.args[j]+=delta;
     }
     for(const t of next)for(const c of t.cols){
       if(c.kind==='差额'&&t===s){adjust(c,0);adjust(c,1)}
       if(c.kind==='关联'){
         if(t===s)adjust(c,0);
         if(c.args[1]===s.name){adjust(c,2);adjust(c,3)}
       }
     }
     if(delta>0){
       const used=new Set(s.cols.map(B.label));let n=1;
       const fields=Array.from({length:delta},()=>{while(used.has('列 '+n))n++;return B.input('','列 '+n++)});
       s.cols.splice(pos,0,...fields)
     }else s.cols.splice(pos,1);
     if(stored){
       const blanks=Array(Math.max(delta,0)).fill('');
       s.rows=s.rows.map(row=>{const copy=row.slice();copy.splice(pos,delta<0?1:0,...blanks);return copy});
       width+=delta
     }
     shift(2,pos,delta)
   }
   function insertRow(pos){
     capacity(s.rows.length+1,s.cols.length);
     const record=Array(width).fill('');
     // A lookup key must be unique even during entry of a new record.
     for(const t of next)for(const f of t.cols)if(f.kind==='关联'&&f.args[1]===s.name){
       const k=f.args[2],used=new Set(s.rows.map(r=>r[k]));
       let n=s.rows.length+1;const value=()=>B.numeric(s.cols[k])?String(n):'新记录'+n;
       while(used.has(value()))n++;record[k]=value()
     }
     s.rows.splice(pos,0,record);shift(1,pos,1)
   }
   const {r,c,kind}=op;
   switch(kind){
     case 'merge':merge(s,op.area);break;
     case 'sheet+':next.push(newSheet(next));break;
     case 'row+':check(r>=0&&r<=s.rows.length,'请选择有效行。');insertRow(r);break;
     case 'row-':check(r>=0&&r<s.rows.length,'请选择要删除的行。');s.rows.splice(r,1);shift(1,r,-1);break;
     case 'col+':columns(Math.min(c,width),1);break;
     case 'col-':columns(c,-1);break;
     case 'resize':op.sizes.forEach((v,j)=>{if(v==null)delete s.cols[j].px;else s.cols[j].px=v});break;
     case 'rename':setFields(s,c,[op.value],op.group,op.span);break;
     case 'headers':setCount(s,op.count);break;
     case 'title':{
       const name=op.value.trim();
       for(const t of next)for(const f of t.cols)if(f.kind==='关联'&&f.args[1]===s.name)f.args[1]=name;
       s.name=name;break
     }
     case 'paste':{
       const skip=op.headers?(op.group?2:1):0;
       const a=op.data.slice(skip),n=a.length,m=op.data[0].length;
       checkPaste(s,skip?-skip:r,c,op.data.length,m);
       check(m&&op.data.every(row=>row.length===m),'请选择矩形区域。');
       check(c>=0&&c<(n?width:s.cols.length)&&r>=0&&r<=s.rows.length,'计算列只读，请从输入列开始粘贴。');
       const extra=Math.max(0,c+m-(n?width:s.cols.length));
       capacity(Math.max(s.rows.length,r+n),s.cols.length+extra);
       if(extra)columns(width,extra);
       if(op.group)setFields(s,c,op.data[0],true,op.span);
       if(skip&&op.data[skip-1])setFields(s,c,op.data[skip-1]);
       for(let j=0;j<n;j++){
         const row=s.rows[r+j]?.slice()||Array(width).fill('');
         row.splice(c,m,...a[j]);s.rows[r+j]=row
       }
       break
     }
     default:throw Error('未知表格操作。')
   }
   if(kind==='row-'||kind==='col-'){
     if(kind==='col-'&&B.headers(book[tab]).grouped&&!B.headers(s).grouped)s.grouped=true;
     const h=B.headers(s);setCount(s,Math.min(h.count,h.total))
   }
   const compiled=B.compile(next);
   const raw=B.pack(next,compiled).trimEnd();
   return {book:next,compiled,raw,pins}
 }
 // Hover and pointer-down share the same hit map. Cache text measurements
 // while moving within a cell, including wrapped lines in the expanded editor.
 let measure;
 const maps=new WeakMap();
 function hitsText(x,hit){
     if(x.matches('.gridStatic')){
       const range=document.createRange();range.selectNodeContents(x);
       return Array.from(range.getClientRects()).some(b=>hit.x>=b.left&&hit.x<=b.right&&hit.y>=b.top&&hit.y<=b.bottom)
     }
     if(!x.value||!x.value.trim())return false;
     const rect=x.getBoundingClientRect(),css=getComputedStyle(x);
     const left=parseFloat(css.paddingLeft),right=parseFloat(css.paddingRight);
     const width=x.clientWidth-left-right,px=hit.x-rect.left-left,py=hit.y-rect.top;
     if(px<0||px>width)return false;
     const font=css.fontWeight+' '+css.fontSize+' '+css.fontFamily;
     const key=[width,font,css.lineHeight,css.letterSpacing,css.whiteSpace,css.tabSize].join('|');
     let map=maps.get(x);
     if(!map||map.key!==key||map.value!==x.value){
       map={key,value:x.value};maps.set(x,map)
     }
     if(x.tagName==='INPUT'){
       if(map.width===undefined){
         measure??=document.createElement('canvas').getContext('2d');
         measure.font=font;map.width=measure.measureText(x.value).width
       }
       return Math.abs(px-width/2)<=map.width/2+1&&Math.abs(py-rect.height/2)<=parseFloat(css.fontSize)*.64
     }
     if(!map.lines){
       const box=document.createElement('div');
       box.style.cssText='position:fixed;left:0;top:0;visibility:hidden;white-space:pre-wrap;overflow-wrap:break-word;text-align:center';
       for(const prop of ['fontFamily','fontSize','lineHeight','letterSpacing','fontWeight','tabSize','whiteSpace'])box.style[prop]=css[prop];
       box.style.width=width+'px';box.textContent=x.value;document.body.append(box);
       const range=document.createRange();range.selectNodeContents(box);
       map.lines=Array.from(range.getClientRects()).filter(r=>r.width>0);
       box.remove()
     }
     const y=py-parseFloat(css.paddingTop)+x.scrollTop;
     return map.lines.some(r=>px>=r.left-1&&px<=r.right+1&&y>=r.top&&y<=r.bottom)
 }
 function bindClicks(root,onRange){
   let drag=null,blockClick=false,frame=0;
   const fields='.gridCell,.gridHead,.gridStatic,[data-col]';
   root.classList.add('rangeGrid');
   function cursor(e){
     const field=e.target;
     if(!field.matches(fields))return false;
     const text=hitsText(field,{x:e.clientX,y:e.clientY});
     field.classList.toggle('overGlyph',text);
     return text
   }
   root.addEventListener('pointerover',e=>{
     if(!drag&&!e.buttons&&e.pointerType!=='touch')cursor(e)
   });
   root.addEventListener('pointerout',e=>{
     if(e.target.classList.contains('overGlyph'))e.target.classList.remove('overGlyph')
   });
   const point=td=>td.dataset.point.split(',').map(Number);
   function track(){
     if(!drag)return;
     const {x,y,viewport,origin}=drag,box=viewport.getBoundingClientRect();
     const dx=x<box.left+10?-13:x>box.right-10?13:0,dy=viewport===root?(y<box.top+10?-10:y>box.bottom-10?10:0):0;
     const left=viewport.scrollLeft,top=viewport.scrollTop;
     if(dx)viewport.scrollLeft+=dx;
     if(dy)viewport.scrollTop+=dy;
     const px=Math.max(box.left+3,Math.min(box.right-4,x)),py=Math.max(box.top+3,Math.min(box.bottom-4,y));
     const td=root.getRootNode().elementFromPoint(px,py)?.closest('[data-point]');
     if(td&&root.contains(td)&&td!==drag.last){
       const end=point(td);
       if(origin[0]===end[0]||origin[0]>=0&&end[0]>=0){
         drag.last=td;
         if(td!==drag.first||drag.moved){
           drag.moved=true;drag.field.setSelectionRange?.(0,0);
           if(td!==drag.first&&origin[0]===-2){
             if(end[1]>origin[1])onRange(origin,[-2,end[1]+td.colSpan-1]);
             else onRange([-2,origin[1]+drag.first.colSpan-1],end)
           }else onRange(origin,end)
         }
       }
     }
     if(left!==viewport.scrollLeft||top!==viewport.scrollTop)frame=requestAnimationFrame(track)
   }
   root.addEventListener('pointerdown',e=>{
     blockClick=false;
     if(drag||e.button||e.shiftKey||e.metaKey||e.ctrlKey||e.altKey)return;
     const t=e.target,td=t.closest('td,th');
     if(!td||t.closest('button,.resizer'))return;
     const field=t===td?td.querySelector('input,textarea,.gridStatic'):t;
     if(!field?.matches(fields))return;
     if(field===t&&hitsText(field,{x:e.clientX,y:e.clientY})){
       if(td.classList.contains('dragRange')){const p=point(td);onRange(p,p)}
       return
     }
     field.classList.remove('overGlyph');
     if(root.getRootNode().activeElement===field)field.blur();
     e.preventDefault();field.focus({preventScroll:true});field.select?.();
     if(!td.dataset.point||!onRange||e.pointerType==='touch')return;
     const origin=point(td);
     onRange(origin,origin);
     drag={id:e.pointerId,field,origin,first:td,last:td,viewport:td.closest('.tableFrame')||root};
     if(e.isTrusted)field.setPointerCapture(e.pointerId)
   });
   root.addEventListener('pointermove',e=>{
     if(!drag){if(!e.buttons&&e.pointerType!=='touch')cursor(e);return}
     if(e.pointerId!==drag.id)return;
     drag.x=e.clientX;drag.y=e.clientY;cancelAnimationFrame(frame);track()
   });
   function end(e){
     if(!drag||e.pointerId!==drag.id)return;
     if(e.type==='pointerup'&&drag.moved){drag.x=e.clientX;drag.y=e.clientY;track()}
     cancelAnimationFrame(frame);
     blockClick=drag.moved;
     if(e.type==='pointercancel')onRange(drag.origin,drag.origin);
     drag=null
   }
   for(const type of ['pointerup','pointercancel','lostpointercapture'])root.addEventListener(type,end);
   root.addEventListener('click',e=>{
     if(blockClick&&e.target.closest('[data-point]')){e.stopImmediatePropagation();e.preventDefault()}
     blockClick=false
   },true)
 }
 return {rect,mergeAt,merge,mergeMode,checkPaste,setMerges,moveMerges,newSheet,layoutMerges,rangeStyle,tsv,clipboard,change,bindClicks,bindSelection,drawFields,fieldOp,countTools,bindCount,setCount,setFields,identify,pastedFields}
})();
if(typeof module!=='undefined')module.exports=GridEdit;
