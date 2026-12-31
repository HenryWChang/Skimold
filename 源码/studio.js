'use strict';
const TableStudio=(()=>{
const tsv=GridEdit.tsv;
function open(book,bridge){
 const host=document.createElement('div'),root=host.attachShadow({mode:'open'});
 host.id='tableStudio';root.innerHTML=`<style>
*{box-sizing:border-box}
:host{display:block;position:fixed;inset:0;z-index:4;overflow:auto;background:var(--base);color:var(--txt);font:14px/1.5 -apple-system,BlinkMacSystemFont,system-ui,sans-serif;--line:color-mix(in srgb,var(--txt) 13%,var(--base));--raised:color-mix(in srgb,var(--txt) 6%,var(--base));--selected:color-mix(in srgb,var(--accent) 12%,var(--base))}
main{height:100%;max-width:1850px;margin:auto;display:flex;flex-direction:column;padding:18px 2%}
button,select,input,textarea{font:inherit;color:inherit}
button,select,.field,textarea{max-width:100%;padding:6px 11px;border:1px solid var(--line);border-radius:7px;background:var(--bg-note);min-height:33px}
button,select{cursor:pointer}button:disabled{opacity:.42;cursor:default}
button.main,button.active{background:var(--accent);color:var(--panel);border-color:transparent}
button:hover{background:var(--raised);color:var(--txt)}
h1,h2,p{margin:0}h1{font-size:21px}h2{font-size:16px}
footer,.row,nav{display:flex;align-items:center;gap:9px;flex-wrap:wrap}.push{margin-left:auto}
.muted,small{color:var(--muted);font-size:13px}
nav{margin:16px 0 0;gap:5px}nav button{border-radius:8px 8px 0 0;padding-inline:19px}
section{display:flex;flex-direction:column;flex:1;min-height:260px;border:1px solid var(--line);border-radius:0 12px 12px 12px;background:var(--bg-note);overflow:hidden}
#bar,footer{padding:10px 14px}#find{width:230px}#bar button{min-width:42px}
#grid{flex:1;overflow:auto;overscroll-behavior:contain;border-block:1px solid var(--line);scroll-padding:74px 8px 8px}
table{border-collapse:separate;border-spacing:0;min-width:100%;font-size:14px;font-variant-numeric:tabular-nums}
th,td{padding:0;white-space:nowrap;border-right:1px solid var(--line);border-bottom:1px solid var(--line);background:var(--bg-note);text-align:center;vertical-align:middle}
thead{position:sticky;top:0;z-index:3}
th{position:relative;height:38px;background:var(--raised);padding:0 12px;font-weight:600;color:color-mix(in srgb,var(--accent) 42%,var(--txt))}
thead tr:not(:last-child) th{height:31px;color:var(--muted);font-size:12px}
thead tr:last-child th{border-bottom-color:color-mix(in srgb,var(--accent) 34%,var(--base))}
td:first-child,thead tr:not(:has([data-group])) th:first-child{position:sticky;left:0;z-index:2;box-shadow:2px 0 3px #0002}
thead tr:last-child th:first-child{z-index:4}
th input,td input,td textarea{display:block;border:0;border-radius:0;padding:9px 12px;background:transparent;width:100%;min-width:110px;text-align:center;resize:none}
td textarea{max-height:160px;white-space:pre-wrap;overflow-wrap:anywhere;margin:0}
td textarea[rows="1"]{white-space:pre;overflow:hidden}
td.read{color:var(--muted)}
.rangeGrid [data-point],.rangeGrid [data-point] :is(input,textarea){cursor:crosshair}
.rangeGrid [data-point] .overGlyph{cursor:text}
td[aria-current=true]{box-shadow:inset 0 0 0 1.5px var(--accent);background:var(--selected)}
th[data-field]{padding:0}
th .gridHead,td .gridHead{font:inherit;min-width:115px;padding:8px 12px}
[data-field]{position:relative}
[data-field] .fnLabel{position:absolute;left:5px;top:50%;transform:translateY(-50%);font-size:11px;pointer-events:none}
thead td{background:var(--raised);font-weight:600;color:color-mix(in srgb,var(--accent) 42%,var(--txt))}
thead tr:last-child td{border-bottom-color:color-mix(in srgb,var(--accent) 34%,var(--base))}
#bar .headCount{display:flex;align-items:center;border:1px solid var(--line);border-radius:7px;font-size:13px;white-space:nowrap}
#bar .headCount button{min-width:24px;min-height:31px;padding:3px 6px;background:none;border:0}
#bar .headCount button:hover{background:var(--raised)}
.headCount input{width:1.6em;text-align:center;font-variant-numeric:tabular-nums;background:transparent;padding:0;border:0}
.headCount input:not([size="1"]){width:3.8em}
th:hover,td:hover{--hover:color-mix(in srgb,var(--accent) 9%,transparent);background-image:linear-gradient(var(--hover),var(--hover))}
input,textarea{user-select:text;-webkit-user-select:text}
input:focus,textarea:focus,select:focus{outline:2px solid var(--accent);outline-offset:-2px}td :focus,th :focus{outline:none}
[data-field]:focus-within{box-shadow:inset 0 0 0 1.5px var(--accent);background:var(--selected)}
[hidden]{display:none!important}
#grid .merged{background:color-mix(in srgb,var(--accent) 6%,var(--bg-note))}
#grid .dragRange{background:var(--selected);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--accent) 55%,transparent)}
#grid .containsPin{box-shadow:inset 3px 0 var(--attention)}
#merge:enabled{color:var(--accent);background:var(--selected)}
td.dotpin:not(:first-child){position:relative}td.dotpin:after{position:absolute;content:'◆';color:var(--attention);top:0;right:3px;font-size:10px;pointer-events:none}
#feedback{min-height:20px;color:var(--idea);font-size:13px}#feedback.bad,.bad{color:var(--danger)}
#pinHere{color:var(--attention)}#title{white-space:nowrap;max-width:26vw;text-overflow:ellipsis;overflow:hidden}
dialog{width:min(620px,95vw);border:1px solid var(--line);border-radius:16px;padding:24px;color:inherit;background:var(--bg-note)}
dialog::backdrop{background:#0007}#raw{width:100%;height:210px;margin:12px 0}.gap{margin-top:12px}
@media(max-width:850px){.push{margin-left:0}#find{width:100%}}
</style><main><div class="row"><h1 id="title"></h1><button id="rename">改名</button><span id="shape" class="muted"></span><span class="push" role="status" id="feedback"></span><button id="pinHere">扎图钉</button><button id="paste">粘贴新表</button><button id="done" class="main">完成</button></div>
<nav id="tabs"></nav><section><div class="row" id="bar"><input type="search" aria-label="搜索当前表" id="find" placeholder="搜索编号、文本或计算结果" class="field"><span id="matches" class="muted"></span><div id="headerTools"></div><button id="undo" class="push">撤销</button><button id="redo">重做</button><button id="merge">合并</button><button id="addSheet">＋ 子表</button><button id="add">＋ 新行</button><button id="append">＋ 新列</button><button id="fieldType">字段设置</button></div>
<div id="grid"></div>
<footer><small>点文字定位光标，点空白全选　·　Tab 换列　·　Enter 下一行　·　⌥Enter 格内换行</small><button id="prev" class="push">上一页</button><small id="range"></small><button id="next">下一页</button></footer></section>
<dialog id="dialog"><h2>新建表格</h2><p class="muted gap">从电子表格复制含列名的区域。用「分组 / 列名」表示两层表头。支持带引号的多行字段。首行也可以只填列名。</p>
<input id="newname" class="field gap" placeholder="新表名"><textarea id="raw" placeholder="编号&#9;预算 / 金额&#9;实际 / 金额"></textarea><p class="bad" id="error"></p><div class="row"><button id="cancel">取消</button><button class="main push" id="apply">新增工作表</button></div></dialog>
<dialog id="config"><h2>字段设置</h2><p class="muted gap">更改当前输入列的类型，或在当前表末尾追加计算列。差额与关联均引用原始输入列。</p>
<div class="row gap"><select id="kind"><option>文本</option><option>金额</option><option>差额</option><option>关联</option></select><b id="which"></b></div>
<div id="params"></div><p class="bad gap" id="configError"></p><div class="row gap"><button id="closeConfig">取消</button><button class="main push" id="commit">应用设置</button></div></dialog></main>`;
 document.body.append(host);document.querySelector('#workspace').inert=true;
 const anchors=new Map();
 function capture(){
   anchors.clear();
   for(const pin of bridge.pins())if(pin.at&&!anchors.has(pin)){
     const [t,r,c]=pin.at;anchors.set(pin,[book[t],book[t].rows[r],book[t].cols[c]])
   }
 }
 capture();
 function publish(){
   const next=Book.compile(book);
   const targets=[];
   for(const [pin,[s,row,field]] of anchors){
     const point=[book.indexOf(s),s.rows.indexOf(row),s.cols.indexOf(field)];
     if(point.includes(-1))throw Error('请先移除该位置的图钉。');
     targets.push([pin,point,pin.at])
   }
   for(const [pin,coord] of targets)pin.at=coord;
   try{bridge.changed(book,next)}
   catch(error){for(const [pin,,old] of targets)pin.at=old;throw error}
   compiled=next
 }

const el=id=>root.getElementById(id), make=(tag,text)=>{const x=document.createElement(tag);if(text!==undefined)x.textContent=text;return x};
const B=Book,$=el,label=B.label;
let compiled=B.compile(book),tab=bridge.tab,start=Math.floor((bridge.selected?.[0]||0)/60)*60,idx=bridge.selected?.[0]||0,col=bridge.selected?.[1]||0,ids=[],stack=[],future=[],dirty=false;
const batch=60, model=()=>book[tab],sheet=()=>compiled.get(model().name);
const frozen=()=>{const n=B.headers(sheet()).extra;return n<=batch?n:0};
const pageFor=r=>Math.floor(Math.max(0,r-frozen())/batch)*batch;
start=pageFor(idx);
const msg=(s,bad=false)=>{$('feedback').textContent=s;$('feedback').className=bad?'bad':''};
function transact(action,reverse,refresh=true){
 try{action();publish()}
 catch(e){reverse();msg(e.message,true);return false}
 stack.push({action,reverse,tab,idx,col});if(stack.length>40)stack.shift();future=[];dirty=true;msg('已更新到文稿');if(refresh)draw();return true
}
function history(back){
 const from=back?stack:future,to=back?future:stack,h=from.pop();if(!h)return;
 (back?h.reverse:h.action)();to.push(h);publish();
 tab=Math.min(h.tab,book.length-1);idx=h.idx;col=h.col;start=pageFor(idx);$('find').value='';dirty=true;draw();msg(back?'已撤销':'已重做')
}
function recount(){
 const find=$('find').value.trim().toLowerCase();
 const prefix=frozen();
 ids=[];sheet().values.forEach((r,i)=>{if(i>=prefix&&(!find||r.some(v=>v.toLowerCase().includes(find))))ids.push(i)});
 start=Math.min(start,Math.max(0,Math.floor((ids.length-1)/batch)*batch));
 if((idx<0||idx>=prefix)&&!ids.slice(start,start+batch).includes(idx))idx=ids[start]??-1;
 col=Math.min(sheet().cols.length-1,col);$('matches').textContent=find?'符合 '+ids.length+' 行':'';
}
function controls(){
 $('addSheet').disabled=book.length>=16;
 $('undo').disabled=!stack.length;$('redo').disabled=!future.length;
 $('prev').disabled=!start;$('next').disabled=start+batch>=ids.length;
 $('range').textContent=(ids.length?start+1:0)+' – '+Math.min(start+batch,ids.length)+' / '+ids.length;
}
let selection=null;
function range(area){
 selection=area;
 GridEdit.rangeStyle($('grid'),area,$('merge'),model());
 if($('find').value.trim()&&GridEdit.mergeMode(model(),area)==='merge'){
   $('merge').disabled=true;$('merge').title='清空搜索后再合并连续行'
 }
}
function select(r,c){
 idx=r;col=c;range(r<0?null:GridEdit.rect([r,c]));
 $('grid').querySelector('[aria-current]')?.removeAttribute('aria-current');
 cell(r,c)?.parentElement.setAttribute('aria-current','true');
 $('pinHere').disabled=r<0;
 $('pinHere').textContent=bridge.pins().some(pin=>pin.at?.join()===[tab,r,c].join())?'编辑图钉':'扎图钉'
 }
function cell(r,c){return $('grid').querySelector('[data-row="'+r+'"] [data-col="'+c+'"]')}
function patch(r,c,block,refresh=true){
 const s=model(),width=sheet().width;
 try{GridEdit.checkPaste(s,r,c,block.length,block[0].length)}catch(e){msg(e.message,true);return false}
 if(r<0||c+block[0].length>width&&s.cols.length>width){msg('请避开只读计算列。',true);return false}
 const height=s.rows.length,extra=c+block[0].length>width||r+block.length>height;
 let fields=[],rows=[];
 if(extra){
   // Validate growth with the embedded editor, keeping existing pin references intact.
   const next=GridEdit.change(book,tab,[],{kind:'paste',r,c,data:block}).book[tab];
   fields=next.cols.slice(s.cols.length);rows=next.rows.slice(height)
 }
 const before=block.slice(0,height-r).map((line,i)=>s.rows[r+i].slice(c,c+line.length));
 if(JSON.stringify(before)===JSON.stringify(block))return true;
 const put=data=>data.forEach((line,i)=>line.forEach((v,j)=>s.rows[r+i][c+j]=v));
 return transact(()=>{
   if(fields.length){
     s.cols.push(...fields);
     for(const row of s.rows)row.push(...fields.map(()=>''))
   }
   for(const row of rows)s.rows.push(row);
   put(block)
 },()=>{
   if(rows.length)s.rows.length=height;
   if(fields.length){s.cols.length=width;for(const row of s.rows)row.length=width}
   put(before)
 },refresh)
}

// Keep field and row objects stable for pin anchors and undo.
function writeFields(input,block,refresh=true){
 const {group,c,span}=GridEdit.fieldOp(input),s=model();
 const skip=group?2:1,rows=block.slice(skip),end=c+block[0].length;
 GridEdit.checkPaste(s,-skip,c,block.length,block[0].length);
 if(end>s.cols.length||rows.length&&(end>sheet().width||rows.length>s.rows.length||$('find').value.trim())){
   msg('请清空搜索，检查粘贴范围并避开计算列。',true);return
 }
 const fields=s.cols.map(f=>({...f})),old=rows.map((v,r)=>s.rows[r].slice(c,end));
 const grouped=s.grouped,count=s.headerRows;
 const put=values=>values.forEach((row,r)=>row.forEach((v,j)=>s.rows[r][c+j]=v));
 return transact(()=>{
   if(group)GridEdit.setFields(s,c,block[0],true,span);
   if(block[skip-1])GridEdit.setFields(s,c,block[skip-1]);
   put(rows)
 },()=>{
   fields.forEach((f,i)=>{delete s.cols[i].key;Object.assign(s.cols[i],f)});
   if(grouped===undefined)delete s.grouped;else s.grouped=grouped;
   if(count===undefined)delete s.headerRows;else s.headerRows=count;
   put(old)
 },refresh)
}
function draw(){
 const s=sheet();recount();controls();
 $('title').textContent=s.name;$('shape').textContent=s.rows.length.toLocaleString()+' 行 × '+s.cols.length+' 列';
 $('tabs').replaceChildren(...book.map((t,i)=>{const x=make('button',t.name);x.className=i===tab?'active':'';
 x.onclick=()=>{tab=i;idx=col=start=0;$('find').value='';draw()};return x}));
 const table=make('table'),head=table.createTHead(),body=table.createTBody();
 const repeat=frozen(),extra=B.headers(s).extra;
 $('headerTools').innerHTML=GridEdit.countTools(s);
 GridEdit.bindCount($('headerTools'),s,count=>{
   const t=model(),old=B.headers(t).count;
   transact(()=>GridEdit.setCount(t,count),()=>GridEdit.setCount(t,old))
 });
 const visible=Array.from({length:repeat},(_,r)=>r).concat(ids.slice(start,start+batch));
 visible.forEach((r,pos)=>{
   const tr=(r<extra?head:body).insertRow();tr.dataset.row=r;
   s.cols.forEach((f,c)=>{
     const initial=sheet().values[r][c],lines=initial.split(/\r\n?|\n/).length;
     const td=tr.insertCell(),x=make(f.kind==='文本'||lines>1?'textarea':'input');
     if(x.tagName==='TEXTAREA'){
       x.rows=Math.min(6,lines);x.spellcheck=false;
       x.oninput=()=>{x.rows=Math.min(6,x.value.split('\n').length)}
     }
     const hit=bridge.pins().find(pin=>pin.at?.join()===[tab,r,c].join());
     if(hit){td.classList.add('dotpin');td.title=hit.mark+' · '+hit.text}x.dataset.col=c;td.append(x);
     x.value=initial;
     x.setAttribute('aria-label',(r+1)+' '+label(f));x.readOnly=!B.stored(f);
     if(x.readOnly)td.classList.add('read');if(B.numeric(f))x.className='num';
     x.style.minWidth=(f.px||(f.name==='备注'?210:115))+'px';
     x.onfocus=()=>select(r,c);
     x.onchange=()=>{
       if(x.readOnly||!patch(r,c,[[x.value]],false)){x.value=sheet().values[r][c];return}
       for(let i=s.width;i<s.cols.length;i++)cell(r,i).value=sheet().values[r][i];
       controls();select(r,c);
     };
     x.onkeydown=e=>{
       if(e.isComposing||e.key!=='Enter')return;e.preventDefault();
       if(e.altKey&&x.tagName==='TEXTAREA'&&!x.readOnly){document.execCommand('insertText',false,'\n');return}
       const dir=e.shiftKey?-1:1;
       let next=pos+dir;
       while(visible[next]!==undefined&&cell(visible[next],c)?.parentElement.hidden)next+=dir;
       x.blur();
       if(visible[next]!==undefined){cell(visible[next],c)?.focus();return}
       const offset=start+next-repeat;
       if(offset<0||offset>=ids.length)return;
       start=Math.floor(offset/batch)*batch;draw();cell(ids[offset],c)?.focus()
     };
     x.onpaste=e=>{
       const text=e.clipboardData.getData('text/plain');if(!/[\t\r\n]/.test(text))return;
       e.preventDefault();try{
         const block=tsv(text);
         if(block.length>1&&$('find').value.trim())throw Error('请先清空搜索再粘贴多行');
         if(patch(r,c,block)){
           cell(r,c)?.focus({preventScroll:true});
           range([r,c,r+block.length-1,c+block[0].length-1])
         }
       }catch(e){msg(e.message,true)}
     };
   });
 });
 GridEdit.drawFields(table,s,true,!start);
 const fields=Array.from(table.querySelectorAll('.gridHead'));
 fields.forEach(x=>{
   const {group,c}=GridEdit.fieldOp(x);
   x.onfocus=()=>{select(-1,c);range(GridEdit.rect([group?-2:-1,c]))};
   x.onchange=()=>{
     if(x.value!==x.defaultValue)writeFields(x,[[x.value]],false);
     x.parentElement.title=x.defaultValue=x.value=model().cols[c][group?'group':'name'];
     controls()
   };
   x.onkeydown=e=>{
     if(e.isComposing)return;
     if(e.key==='Escape'){e.stopPropagation();e.preventDefault();x.value=x.defaultValue;x.blur();return}
     if(!['Enter','ArrowDown','ArrowUp'].includes(e.key))return;
     e.preventDefault();const up=e.shiftKey||e.key==='ArrowUp';
     x.blur();
     if(up&&!group)fields.find(y=>{const f=GridEdit.fieldOp(y);return f.group&&f.c<=c&&c<f.c+f.span})?.focus();
     else if(!up&&group)table.querySelector('[data-field="'+c+'"]:not([data-group]) input')?.focus();
     else if(!up&&visible.length)cell(visible[0],c)?.focus()
   };
   x.onpaste=e=>{
     const text=e.clipboardData.getData('text/plain');if(!/[\t\r\n]/.test(text))return;
     e.preventDefault();try{writeFields(x,tsv(text))}catch(error){msg(error.message,true)}
   }
 });
 GridEdit.layoutMerges(table,s);
 $('grid').replaceChildren(table);
 const fixed=head.offsetHeight<Math.min(360,$('grid').clientHeight*.55);
 head.style.position=fixed?'sticky':'static';
 $('grid').style.scrollPaddingTop=(fixed?head.offsetHeight+6:6)+'px';
 select(idx,col)
}
function reset(){idx=col=start=0;$('find').value='';draw()}
$('find').oninput=()=>{start=0;idx=-1;draw();$('grid').scrollTop=0};
$('prev').onclick=()=>{start-=batch;draw();$('grid').scrollTop=0};
$('next').onclick=()=>{start+=batch;draw();$('grid').scrollTop=0};
$('undo').onclick=()=>history(true);$('redo').onclick=()=>history(false);
$('add').onclick=()=>{
 const s=model(),row=Array(sheet().width).fill('');row[0]='新记录'+(s.rows.length+1);
 if(transact(()=>s.rows.push(row),()=>s.rows.pop(),false)){
   idx=s.rows.length-1;col=0;start=pageFor(idx);$('find').value='';draw();cell(idx,0).focus();cell(idx,0).select()
 }
};
$('append').onclick=()=>{
 const s=model(),w=sheet().width,old=s.merges||[];ask('新列 · 可填写分组 / 列名','',newcol=>{
 const parts=newcol.split(' / '),name=parts.pop().trim(),c=B.input(parts.join(' / ').trim(),name);
 transact(()=>{GridEdit.moveMerges(s,1,w,1);s.cols.splice(w,0,c);s.rows.forEach(r=>r.push(''))},()=>{GridEdit.setMerges(s,old);s.cols.splice(w,1);s.rows.forEach(r=>r.pop())})})
};
$('paste').onclick=()=>{$('error').textContent='';$('newname').value='表格'+(book.length+1);$('dialog').showModal()};
$('cancel').onclick=()=>$('dialog').close();
$('apply').onclick=()=>{try{
 const [head,...rows]=tsv($('raw').value);const cols=GridEdit.pastedFields(head);
 const s={name:$('newname').value.trim(),cols,rows};if(!transact(()=>book.push(s),()=>book.pop(),false))throw Error($('feedback').textContent);
 tab=book.length-1;reset();$('dialog').close();$('raw').value=''
 }catch(e){$('error').textContent=e.message}};
$('merge').onclick=()=>{
 if(!selection)return;
 const s=model(),old=s.merges||[],area=selection.slice();
 if(transact(()=>GridEdit.merge(s,area),()=>GridEdit.setMerges(s,old),false)){
   idx=area[0];col=area[1];draw();
   if(area[0]<0){select(-1,col);range(GridEdit.rect([area[0],col]))}
 }
};
$('addSheet').onclick=()=>{
 try{
   const added=GridEdit.newSheet(book);
   if(transact(()=>book.push(added),()=>book.pop(),false)){
     tab=book.length-1;reset();cell(0,0).focus()
   }
 }catch(e){msg(e.message,true)}
};
GridEdit.bindClicks($('grid'),(a,b)=>range(GridEdit.rect(a,b)));
GridEdit.bindSelection($('grid'),{
 area:()=>selection,sheet,
 preserve:()=>{
   const saved=selection,r=idx,c=col;
   return ()=>{select(r,c);range(saved)}
 },
 discontinuous:(a,z)=>$('find').value.trim()||start&&a<frozen()&&z>=start+frozen(),
 erase:(r,c,block)=>{
   if(r<0){
     const field=$('grid').querySelector('[data-point="'+r+','+c+'"] input');
     if(writeFields(field,block))$('grid').querySelector('[data-point="'+r+','+c+'"] input')?.focus()
   }else if(patch(r,c,block))cell(r,c)?.focus({preventScroll:true})
 },
 menu:(r,c)=>({
   pin:r<0?null:()=>{flush();select(r,c);$('pinHere').click()},
   pinned:bridge.pins().some(pin=>pin.at?.join()===[tab,r,c].join()),
   merge:$('merge')
 })
});
$('grid').addEventListener('input',e=>{
 const td=e.target.closest('[data-point]');
 if(td&&td.classList.contains('dragRange'))range(GridEdit.rect(td.dataset.point.split(',').map(Number)))
});
root.addEventListener('pointerdown',e=>{
  if(e.button!==0||e.target.closest('table,button,dialog,.headCount'))return;
  if(root.activeElement?.closest('#grid'))root.activeElement.blur();
  select(-1,col)
},true);
draw()
function params(){
 const box=$('params'),s=sheet(),kind=$('kind').value;
 box.replaceChildren();$('configError').textContent='';
 const calc=['差额','关联'].includes(kind);
 $('which').textContent=calc?'新增计算列':'修改 '+label(s.cols[col]);
 if(!calc){
   box.append(make('p',kind==='金额'?'金额最多保留两位小数，原始字符串保持不变。':'文本按原值保存，包括前导零和换行。'));
   return
 }
 function line(title,id,opts){
   const row=make('div');row.className='row gap';row.append(make('span',title));
   const x=make(opts?'select':'input');x.id=id;if(opts)opts.forEach(([name,v])=>x.add(new Option(name,v)));
   else{x.className='field';x.value='核对 / '+kind}
   row.append(x);box.append(row);return x
 }
 line('新列名','computedName');
 const list=(t,money=false)=>t.cols.slice(0,t.width).flatMap((f,i)=>!money||B.numeric(f)?[[label(f),String(i)]]:[]);
 if(kind==='差额'){
   const opts=list(s,true);
   line('被减数','lhs',opts);const right=line('减数','rhs',opts);if(opts.length>1)right.selectedIndex=1;
   if(opts.length<2)$('configError').textContent='请先把两列输入数据设置为金额类型。';
 }else{
   line('本表字段','lhs',list(s));
   const ref=line('查询表','ref',book.map(t=>[t.name,t.name]));ref.selectedIndex=book.length===1?0:(tab+1)%book.length;
   const key=line('匹配唯一键','refkey',[]),val=line('取值列','refval',[]);
   ref.onchange=()=>{const entries=list(compiled.get(ref.value));for(const x of [key,val])x.replaceChildren(...entries.map(([n,i])=>new Option(n,i)));if(entries.length>1)val.selectedIndex=1};ref.onchange()
 }
}
$('fieldType').onclick=()=>{$('kind').value=sheet().cols[col].kind;params();$('config').showModal()};
$('kind').onchange=params;$('closeConfig').onclick=()=>$('config').close();
$('commit').onclick=()=>{
 const s=model(),kind=$('kind').value,field=s.cols[col],old=field.kind;let success;
 if(['金额','文本'].includes(kind)){
   if(!B.stored(field)){$('configError').textContent='请选择普通输入列，再更改类型。';return}
   success=transact(()=>field.kind=kind,()=>field.kind=old);
 }else{
   if(kind==='差额'&&(!$('rhs').value||$('lhs').value===$('rhs').value)){$('configError').textContent='请选择两个不同的金额字段。';return}
   const parts=$('computedName').value.split(' / '),name=parts.pop().trim(),group=parts.join(' / ').trim();
   const args=kind==='差额'?[+$('lhs').value,+$('rhs').value]:[+$('lhs').value,$('ref').value,+$('refkey').value,+$('refval').value];
   success=transact(()=>s.cols.push({group,name,kind,args}),()=>s.cols.pop());
 }
 if(success)$('config').close();else $('configError').textContent=$('feedback').textContent
};

 $('rename').onclick=()=>{
   const obj=model(),old=obj.name;
   ask('工作表名称',old,name=>{
     const links=book.flatMap(t=>t.cols.filter(c=>c.kind==='关联'&&c.args[1]===old));
     function put(value){obj.name=value;for(const c of links)c.args[1]=value}
     transact(()=>put(name),()=>put(old))
   })
 };
 $('pinHere').onclick=()=>{if(idx>=0)bridge.pin([tab,idx,col],()=>{capture();stack=[];future=[];draw()})};
 const flush=()=>{if(root.activeElement?.closest('#grid,.headCount'))root.activeElement.blur()};
 function close(){
   flush();host.remove();document.querySelector('#workspace').inert=false;
   bridge.done(tab,idx<0?null:[idx,col])
 }
 $('done').onclick=close;
 root.addEventListener('keydown',e=>{
   if(e.key==='Escape'&&!e.isComposing&&!root.querySelector('dialog[open]')){e.stopPropagation();e.preventDefault();close()}
 });
 if(bridge.selected)cell(idx,col)?.scrollIntoView({block:'nearest',inline:'center'});
 $('done').focus({preventScroll:true});
 return {flush,undo:redo=>history(!redo)}
}
return {open,tsv}
})();
