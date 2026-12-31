'use strict';
const Grids=(()=>{
 let parts=[],writers=[],studio=null,manuscript=null;
 const B=Book;
 const table=a=>Blocks.isTable(a.text);
 const focus=()=>!!studio;
 // Keep the selection while using its toolbar, pin dialog or expanded editor.
 document.addEventListener('pointerdown',e=>{
   if((e.button!==0&&e.button!==2)||studio||e.target.closest('#pop,#shade'))return;
   const keep=e.target.closest('.tableMount')||
     e.target.closest('.notehead [data-a^="focus:"],.notehead .pinAdd')?.closest('.tableNote')?.querySelector('.tableMount');
   for(const el of document.querySelectorAll('.tableMount'))if(el!==keep)el.clearSelection?.()
 },true);
 const addr=at=>'表'+(at[0]+1)+' · '+letters(at[2])+(at[1]+1);
 function letters(c){let out='';do{out=String.fromCharCode(65+c%26)+out;c=Math.floor(c/26)-1}while(c>=0);return out}
 function describe(s){return s.rows.length.toLocaleString()+' 行 × '+s.cols.length+' 列'}
 function split(source){
   manuscript=source;
   parts=Blocks.pieces(source.intro);
   return parts.map((v,i)=>i%2?'<div class="tableMount" data-part="'+i+'"></div>':
     '<div '+(i===0?'id="intro" ':'')+'class="prose segment" data-part="'+i+'" '+(mode==='edit'?'contenteditable="true" role="textbox" aria-label="编辑'+(source===p?'总览':'文稿')+'" spellcheck="false"':'')+'></div>').join('')
 }
 function saveParts(){
   const text=parts.join('');
   if(text!==manuscript.intro){manuscript.intro=text;touch()}
 }
 function attach(){
   writers=[];sheet=null;
   if(!$('.segment')){manuscript=null;parts=[];return}
   for(const el of all('.segment')){
     const i=+el.dataset.part;
     const value=parts[i].slice(i&&parts[i].startsWith('\n')?1:0,i<parts.length-1&&parts[i].endsWith('\n')?-1:undefined);
     if(mode==='preview'){el.innerHTML=Writing.render(value);continue}
     el.addEventListener('paste',e=>{
       const raw=e.clipboardData.getData('text/plain');
       if(!raw.includes('\t'))return;
       try{
         const data=GridEdit.tsv(raw);
         if(data.length<2||data[0].length<2)return;
         e.preventDefault();e.stopImmediatePropagation();
         insert(false,false,data)
       }catch(error){toast(error.message)}
     });
     const w=Writing.mount(el,value,v=>{if(!el.isConnected)return;parts[i]=(i?'\n':'')+v+(i<parts.length-1?'\n':'');saveParts();hide()},toast,setPressed,openDestination);
     w.part=i;writers.push(w);el.addEventListener('focus',()=>sheet=w);if(!sheet)sheet=w;
   }
   for(const el of all('.tableMount[data-part]'))mount(el,null,+el.dataset.part);
 }
 function reposition(result){
   if(!writers.length)return;
   parts=Blocks.pieces(manuscript.intro);
   for(const w of writers)w.remapLinks(result)
 }
 function flush(){
   if(studio)studio.flush();
   else if(document.activeElement?.matches('.gridCell,.gridHead,.gridName,.headCount input'))document.activeElement.blur()
 }
 function insert(card,custom=false,pasted=null){
   const w=sheet,where=w?.part||0,split=w&&(document.activeElement===w.root||w.inside()||w.root.contains(getSelection().anchorNode))?w.splitHere():null;
   if(pasted){
     const [head,...rows]=pasted;
     const named=head.every(h=>h.length<=120&&h===h.trim()&&!/[\r\n]/.test(h));
     const cols=GridEdit.identify(head.map((h,j)=>B.input('',named?h:'列 '+(j+1))));
     try{place([{name:'新表格',cols,rows:named?rows:pasted}])}catch(error){toast(error.message)}
     return
   }
   if(!custom){
     const cols=Array.from({length:3},(_,j)=>B.input('','列 '+(j+1)));
     const book=[{name:'新表格',cols,rows:Array.from({length:4},()=>['','',''])}];
     place(book);
     return
   }
   modal(card?'新建表格贴纸':'插入表格',
    '<label>表名<input class="field" name="title" required maxlength="80" value="新表格"></label>'+
    '<div class="row sizes"><label>行数<input class="field" type="number" name="rows" min="1" max="50000" required value="4"></label><label>列数<input class="field" type="number" name="cols" min="1" max="128" required value="3"></label></div>'+
    '<label>或从电子表格粘贴<textarea class="field gridPaste" name="data" placeholder="复制含列名的区域，首行作为表头。也可粘贴工作台导出的 Markdown 表格块。"></textarea></label>'+
    '<p class="muted">点击表头可改名，拖动边缘可调宽。展开后可设置计算列。</p>','插入',f=>{
     try{
       const title=f.get('title').trim(),raw=f.get('data'),rows=+f.get('rows'),cols=+f.get('cols');
       if(!title||!raw&&cols*rows>500000)throw Error('请填写表名，表格上限为 50 万格。');
       let book,pins=[];
       if(/^~~~skimold-(book-v1|table-v0)\n/.test(raw))({book,pins}=B.read(raw));
       else{
         const [head,...data]=raw?TableStudio.tsv(raw):[Array.from({length:cols},(_,j)=>'列 '+(j+1)),...Array.from({length:rows},()=>Array(cols).fill(''))];
         book=[{name:title,cols:GridEdit.pastedFields(head),rows:data.length?data:[Array(head.length).fill('')]}]
       }
       place(book,pins)
     }catch(e){toast(e.message)}
    })
   function place(book,pins=[]){
       let el;const text=Blocks.encode(book);B.unpack(text);mode='edit';
       if(card){
         const items=cur().u.cards;
         mutate(()=>items.push(Model.card(book[0].name,text,Model.palette[items.length%6],pins)));
         el=all('.note').at(-1).querySelector('.tableMount');
       }else{
         const [left,right]=split||[w.source(),''];
         parts.splice(where,1,(where?'\n':'')+left+'\n',B.withPins(text,pins),'\n'+right+(where<parts.length-1?'\n':''));
         saveParts();render(true);
         el=$('[data-part="'+(where+1)+'"]')
       }
     el.scrollIntoView({block:'nearest'});
     el.querySelector('.gridCell')?.focus({preventScroll:true})
   }
 }
 function pinDialog(pins,at,commit){
   const index=pins.findIndex(pin=>pin.at?.join()===at.join()),target=pins[index];
   const choices=Model.pinTypes.map((v,k)=>'<label class="t'+k+'"><input type="radio" name="mark" value="'+v+'" '+((target?.mark||'注意')===v?'checked':'')+'><span>'+icon('pin')+v+'</span></label>').join('');
   modal((target?'编辑':'添加')+'图钉 · '+addr(at),
     '<fieldset class="pinKinds"><legend>图钉类型</legend>'+choices+'</fieldset>'+
     '<label>图钉内容<input class="field" name="message" required placeholder="仅作用于这个单元格" value="'+esc(target?.text||'')+'"></label>','完成',f=>{
       const text=f.get('message').trim();
       if(!text||text.includes('<!--')||/[\r\n]/.test(text))return toast('图钉需要一行非空文字。');
       const next=pins.slice();
       next[target?index:pins.length]={at:at.slice(),mark:f.get('mark'),text};commit(next)
     });
   if(target){
     const remove=document.createElement('button');
     remove.className='removeGridPin';remove.type='button';remove.innerHTML=icon('trash')+'移除图钉';
     remove.onclick=()=>confirmBox('移除这枚图钉？','保留单元格中的内容。',()=>commit(pins.filter(pin=>pin!==target)),'移除');
     dialog.querySelector('button[type=submit]').parentElement.prepend(remove)
   }
   const input=dialog.elements.message;input.focus();input.select()
 }
 function mount(el,card,i){
   const initial=B.read(card?card.text:parts[i]);
   const owner=card||{text:initial.raw,pins:initial.pins};
   const source=()=>owner.text;
   let book=initial.book,compiled=B.compile(book),tab=0,start=0,selected=null,edge=null,heading=null;
   const page=card?5:9,edit=mode==='edit';
   const model=()=>book[tab],data=()=>compiled.get(model().name);
   // Repeat short header bands while keeping very large selections paged.
   const frozen=()=>{const n=B.headers(data()).extra;return n<=page?n:0};
   const pageFor=r=>Math.floor(Math.max(0,r-frozen())/page)*page;
   const pins=()=>owner.pins;
   const at=(r,c)=>pins().find(x=>x.at?.join()=== [tab,r,c].join());
   function setText(raw,nextPins=pins()){
     const block=card?raw:B.withPins(raw,nextPins);
     owner.text=raw;owner.pins=nextPins;
     if(card)touch();
     else if(el.isConnected){parts[i]=block;saveParts()}
   }
   function editPin(coord,redraw){
     pinDialog(pins(),coord,next=>{
       const before=snapshot();
       try{setText(source(),next)}catch(error){toast(error.message);return}
       measured=null;
       if(!studio)remember(before);
       redraw()
     })
   }
   const find=q=>el.querySelector(q),cell=(r,c)=>find('[data-coord="'+r+','+c+'"]');
   const undo=[],redo=[];
   let fieldRange=null;
   const area=()=>selected?bounds():heading!==null?fieldRange:null;
   const snapshot=()=>({raw:source(),tab,start,selected,heading,fieldRange,pins:pins().slice(),edge});
   function controls(){
     if(!edit)return;
     find('[data-op="row-"]').disabled=!selected||!data().rows.length;
     find('[data-op="col-"]').disabled=!selected&&heading===null;
     find('.anchorBtn').disabled=!selected;
     find('[data-op="undo"]').disabled=!undo.length;
     find('[data-op="redo"]').disabled=!redo.length;
     find('[data-op="sheet+"]').disabled=book.length>=16;
     GridEdit.rangeStyle(el,area(),find('[data-op="merge"]'),data())
   }
   function focusCell(select=true){
     if(!selected){
       if(heading!==null)find('[data-field="'+heading+'"]'+(fieldRange?.[0]===-2?'[data-group]':':not([data-group])')+' .gridHead')?.focus({preventScroll:true});
       return
     }
     const original=cell(...selected),box=original?.mergeAnchor||original,target=box?.querySelector('.gridCell,.gridStatic');if(!target)return;
     target.focus({preventScroll:true});if(select)target.select?.();
     box.scrollIntoView({block:'nearest',inline:'nearest'})
   }
   function update(reveal=false){
     draw();
     if(card)renderPins(el.closest('.note'),card,i);
     if(reveal)focusCell()
   }
   function clearHistory(){undo.length=redo.length=0;controls()}
   function remember(state){
     undo.push(state);redo.length=0;
     let size=0;
     for(let j=undo.length-1;j>=0;j--){
       size+=undo[j].raw.length;
       if(j<undo.length-1&&(size>12000000||undo.length-j>40)){undo.splice(0,j+1);break}
     }
   }
   function travel(forward){
     const from=forward?redo:undo,to=forward?undo:redo;
     if(!from.length)return;
     const state=from.pop();to.push(snapshot());
     book=B.unpack(state.raw);compiled=B.compile(book);tab=state.tab;start=state.start;
     selected=state.selected;edge=state.edge;heading=state.heading;fieldRange=state.fieldRange;
     setText(state.raw,state.pins);update(true)
   }
   el.undoTable=forward=>{
     const active=document.activeElement;
     if(active?.matches('.gridCell,.gridHead,.gridName,.headCount input')&&active.value!==active.defaultValue)return false;
     if(!(forward?redo:undo).length)return false;
     travel(forward);return true
   };
   function apply(op,dest=selected,refresh=true){
     const before=snapshot();
     try{
       const next=GridEdit.change(book,tab,pins(),op);
       if(next.raw===before.raw&&JSON.stringify(next.pins)===JSON.stringify(before.pins))return true;
       setText(next.raw,next.pins);
       remember(before);book=next.book;compiled=next.compiled;
       if(op.kind==='sheet+'){tab=book.length-1;start=0;heading=fieldRange=null}
       if(op.kind==='merge'&&op.area[0]<0){
         heading=op.area[1];fieldRange=GridEdit.rect([op.area[0],heading])
       }
       const s=data();
       selected=dest&&s.rows.length?[Math.min(dest[0],s.rows.length-1),Math.min(dest[1],s.cols.length-1)]:null;
       edge=null;
       if(selected){heading=null;start=pageFor(selected[0])}
       else if(heading!==null)heading=Math.min(heading,s.cols.length-1);
       if(refresh)update(true);else controls();
       return true
     }catch(err){toast(err.message);return false}
   }
   function open(){
     if(studio)return;
     clearHistory();
     studio=TableStudio.open(book,{tab,selected,pins,
       changed:(next,current)=>{const raw=B.pack(next,current).trimEnd();setText(raw);book=next;compiled=current},
       pin:editPin,
       done:(t,coord)=>{studio=null;measured=null;tab=t;selected=coord;edge=null;heading=null;start=coord?pageFor(coord[0]):0;update()}
     })
   }
   el.openTable=open;el.refreshMarks=()=>{measured=null;clearHistory();draw()};el.clearTableHistory=clearHistory;
   el.anchor=(coord)=>{tab=coord[0];selected=coord.slice(1);edge=null;heading=null;start=pageFor(selected[0]);draw();focusCell(false);
     if(cell(...coord.slice(1))?.mergeAnchor)toast('该图钉在合并区域内，拆分后可查看原格。')
   };
   function pin(){
     if(!selected||!data().rows.length){toast('请先点选要扎图钉的单元格。');return}
     editPin([tab,...selected],()=>update(true))
   }
   el.pinSelected=pin;
   function operation(op){
     const s=data(),[r,c]=selected||[s.rows.length-1,heading??(s.width-1)];
     if(op==='undo'||op==='redo')return travel(op==='redo');
     if(op==='sheet+'){
       if(apply({kind:op},[0,0]))find('.bookTabs .selected')?.scrollIntoView({block:'nearest',inline:'nearest'});
       return
     }
     if(op==='merge'){
       const box=area();if(!box)return;
       apply({kind:'merge',area:box},box[0]<0?null:box.slice(0,2));return
     }
     if(op==='row-'||op==='col-'){
       if(!selected&&(op==='row-'||heading===null))return;
       const n=pins().length;
       if(apply({kind:op,r,c})&&n>pins().length)toast('已一并移除 '+(n-pins().length)+' 枚图钉，可按 ⌘Z 撤销。')
     }else if(op.startsWith('row')){
       const pos=heading!==null?0:op==='rowBefore'?Math.max(0,r):Math.min(s.rows.length,r+1);
       apply({kind:'row+',r:pos},[pos,Math.min(c,s.width-1)])
     }else if(op.startsWith('col')){
       const pos=Math.min(s.width,c+(op==='colBefore'?0:1));
       apply({kind:'col+',c:pos},[Math.max(0,r),pos])
     }
   }
   function tools(){
     const op=(name,tip,html)=>'<button type="button" data-op="'+name+'" title="'+tip+'" aria-label="'+tip+'" tabindex="-1">'+html+'</button>';
     return '<div class="gridOps">'+op('undo','撤销表格操作 ⌘Z','↶')+op('redo','重做表格操作 ⇧⌘Z','↷')+
       '<div>'+op('rowAfter','在下方插入一行','＋ 行')+op('row-','删除当前行','−')+'</div>'+
       '<div>'+op('colAfter','在右侧插入一列','＋ 列')+op('col-','删除当前列','−')+'</div>'+
       op('merge','合并选区','合并')+op('sheet+','新增子表','＋ 子表')+'</div>'
   }
   function draw(){
     const s=data(),repeat=frozen(),extra=B.headers(s).extra;
     start=Math.min(start,pageFor(s.values.length-1));
     const first=start+repeat,end=Math.min(first+page,s.values.length);
     if(card)el.closest('.tableNote').classList.toggle('wideGrid',s.cols.length>=8);
     let html='<div class="gridCaption row">'+icon('table')+(edit&&!card?'<input class="gridName" maxlength="120" aria-label="表名" value="'+esc(s.name)+'">':'<strong class="ellipsis" title="'+esc(s.name)+'">'+esc(s.name)+'</strong>')+'<span class="muted">'+describe(s)+'</span>'+grow;
     if(edit)html+=GridEdit.countTools(s)+tools()+'<button class="anchorBtn" title="给选中的单元格扎图钉">'+icon('pin')+'<span>钉在格上</span></button><button class="studioBtn" title="展开编辑">'+icon('expand')+'展开</button>'+(card?'':'<button class="dropGrid" title="移除表格">'+icon('trash')+'</button>');
     html+='</div>';
     if(book.length>1)html+='<div class="bookTabs row">'+book.map((b,j)=>edit&&card&&tab===j?
       '<input class="selected gridName" aria-label="子表名称" title="修改子表名称" maxlength="120" value="'+esc(b.name)+'">':
       '<button data-sheet="'+j+'" class="'+(tab===j?'selected':'')+'">'+esc(b.name)+'</button>').join('')+'</div>';
     html+='<div class="tableFrame"><table><colgroup>'+s.cols.map(()=>'<col>').join('')+'</colgroup><thead>';
     let body=false;
     const visible=Array.from({length:repeat},(_,r)=>r).concat(Array.from({length:end-first},(_,r)=>first+r));
     for(const r of visible){
       if(r>=extra&&!body){html+='</thead><tbody>';body=true}
       html+='<tr data-row="'+r+'">';
       s.values[r].forEach((v,c)=>{
         const a=at(r,c),editable=edit&&c<s.width;
         const attr=' class="gridCell" spellcheck="false" aria-label="'+esc(B.label(s.cols[c]))+' '+(r+1)+'"';
         html+='<td data-coord="'+r+','+c+'" class="'+(a?'marked t'+Model.pinTypes.indexOf(a.mark):'')+'" title="'+esc(a?a.mark+' · '+a.text:v.slice(0,260))+'">'+
           (editable?(/[\r\n]/.test(v)?'<textarea rows="2"'+attr+'>'+esc(v)+'</textarea>':'<input'+attr+' value="'+esc(v)+'">'):'<span class="gridStatic" tabindex="0">'+esc(v)+'</span>')+
           (a?'<button class="onCell" tabindex="-1" title="'+esc(a.mark+' · '+a.text)+'">'+icon('pin')+'</button>':'')+'</td>'
       });html+='</tr>'
     }
     if(!body)html+='</thead><tbody>';
     html+='</tbody></table></div>';
     if(s.rows.length-repeat>page)html+='<div class="gridPages row"><button class="prevGrid" '+(!start?'disabled':'')+'>‹</button>'+(first+1)+'–'+end+' / '+s.rows.length+'<button class="nextGrid" '+(end===s.rows.length?'disabled':'')+'>›</button></div>';
     if(!card&&pins().length){
       html+='<div class="overviewPins">'+pins().map((pin,j)=>{
         const tone='t'+Model.pinTypes.indexOf(pin.mark);
         const body='<b>'+icon('pin')+pin.mark+'</b><span>'+esc(pin.text)+'</span>';
         return '<div class="'+tone+'"><button class="anchorTag" data-locate="'+j+'" title="定位到单元格">'+addr(pin.at)+'</button>'+
           (edit?'<button class="pinBody" data-edit-pin="'+j+'" title="编辑图钉">'+body+'</button>':'<div class="pinBody">'+body+'</div>')+'</div>'
       }).join('')+'</div>'
     }
     const scrollX=find('.tableFrame')?.scrollLeft||0;el.innerHTML=html;
     GridEdit.drawFields(find('table'),s,edit,!start,true);
     GridEdit.layoutMerges(find('table'),s);
     if(edit)GridEdit.bindCount(el,s,count=>apply({kind:'headers',count}));
     // HTML parsing strips an initial newline inside textarea elements.
     for(const field of el.querySelectorAll('textarea.gridCell')){
       const [r,c]=field.parentElement.dataset.coord.split(',').map(Number);
       field.defaultValue=field.value=s.values[r][c]
     }
     layout();find('.tableFrame').scrollLeft=scrollX;highlight();controls()
   }
   // Sample a bounded number of rows once per rendering. Automatic sizes never
   // become fields in the workbook, and stay stable when paging through it.
   let measured=null,natural=[];
   function widths(){
     const s=data(),cols=s.cols;
     if(measured!==s){
       measured=s;
       const ctx=document.createElement('canvas').getContext('2d');
       ctx.font=(card?'13':'14')+'px -apple-system, "PingFang SC", sans-serif';
       const pinned=new Set(pins().filter(p=>p.at?.[0]===tab).map(p=>p.at[2]));
       natural=cols.map((f,c)=>{
         if(f.px)return f.px;
         const padding=pinned.has(c)?46:card?24:32;
         let width=Math.max(64,ctx.measureText(f.name).width+32);
         for(let i=0;i<Math.min(s.values.length,48);i++){
           for(const line of s.values[i][c].slice(0,80).split(/[\r\n]/))
             width=Math.max(width,ctx.measureText(line).width+padding);
         }
         return Math.min(card?210:260,Math.ceil(width))
       })
       if(card){
         const note=el.closest('.tableNote'),width=natural.reduce((sum,value)=>sum+value,0);
         const previous=note.tableSize;
         if(previous?.width!==width||previous.columns!==cols.length){
           note.tableSize={width,columns:cols.length};
           // A paste can change the span. Resolve it before sizing the new
           // columns and revealing the selection in the resized frame.
           if(previous&&previous.columns!==cols.length)note.parentElement.fitNotes?.();
           else note.parentElement.requestFit?.()
         }
       }
     }
     const sizes=natural.slice();
     let spare=find('.tableFrame').clientWidth-sizes.reduce((n,v)=>n+v,0);
     let free=cols.filter(c=>!c.px).length;
     for(let i=0;i<sizes.length&&spare>0;i++){
       if(cols[i].px)continue;
       const extra=Math.min(900-sizes[i],Math.floor(spare/free--));
       sizes[i]+=extra;spare-=extra
     }
     return sizes
   }
   function layout(sizes=widths()){
     find('table').style.width=sizes.reduce((n,x)=>n+x,0)+'px';
     find('colgroup').querySelectorAll('col').forEach((col,c)=>col.style.width=sizes[c]+'px')
   }
   let resizing=null;
   const observer=new ResizeObserver(()=>{if(!el.isConnected)observer.disconnect();else if(!resizing)layout()});
   observer.observe(el);
   function resizeStart(e,grip){
     e.preventDefault();e.stopPropagation();
     const c=+grip.parentElement.dataset.field,sizes=Array.from(find('colgroup').children,x=>parseInt(x.style.width)),base=sizes[c];
     resizing={grip,id:e.pointerId,c,sizes,base,x:e.clientX};
     if(e.isTrusted)grip.setPointerCapture(e.pointerId);
     grip.classList.add('dragging')
   }
   function finishResize(cancel){
     if(!resizing)return;
     const {grip,c,sizes,base}=resizing;resizing=null;
     grip.classList.remove('dragging');
     if(!cancel&&sizes[c]!==base)apply({kind:'resize',sizes},selected,false);
     layout()
   }
   function bounds(){
     const [r,c]=selected||[0,0],[x,y]=edge||[r,c];
     return [Math.min(r,x),Math.min(c,y),Math.max(r,x),Math.max(c,y)]
   }
   function highlight(){
     const [a,b,z,k]=bounds();
     for(const td of el.querySelectorAll('[data-coord]')){
       const [r,c]=td.dataset.coord.split(',').map(Number);
       td.classList.toggle('picked',!!selected&&r===selected[0]&&c===selected[1]);
       td.classList.toggle('isRange',!!edge&&r>=a&&r<=z&&c>=b&&c<=k)
     }
     controls()
   }
   el.clearSelection=()=>{
     if(!selected&&heading===null&&!edge)return;
     // Commit edits first: the change handler can set selected again.
     find('.gridCell:focus,.gridHead:focus,.gridStatic:focus')?.blur();
     selected=edge=heading=fieldRange=null;
     highlight()
   };
   function choose(t,extend=false){
     if(t.matches('.gridHead')){
       heading=+t.parentElement.dataset.field;selected=edge=null;
       fieldRange=GridEdit.rect([t.parentElement.hasAttribute('data-group')?-2:-1,heading]);highlight();return
     }
     const td=t.closest('[data-coord]');if(!td)return;
     heading=null;const coord=td.dataset.coord.split(',').map(Number);
     if(extend&&selected)edge=coord;
     else{selected=coord;edge=null}
     highlight()
   }
   function jump(r,c,extend=false){
     if(r<0||c<0||r>=data().rows.length||c>=data().cols.length)return;
     if(extend){edge=[r,c];highlight();cell(r,c)?.scrollIntoView({block:'nearest',inline:'nearest'});return}
     const dest=cell(r,c);
     if(dest?.mergeAnchor)[r,c]=dest.mergeAnchor.dataset.point.split(',').map(Number);
     el.querySelector(':focus')?.blur();
     selected=[r,c];edge=heading=null;
     if(!cell(r,c)){start=pageFor(r);draw()}
     else highlight();
     focusCell()
   }
   el.onfocusin=e=>{if(!edge||!e.target.closest('.picked'))choose(e.target)};
   if(edit)GridEdit.bindClicks(el,(from,to)=>{
     if(from[0]<0){heading=from[1];selected=edge=null;fieldRange=GridEdit.rect(from,to)}
     else{
       heading=fieldRange=null;selected=from;edge=from===to?null:to
     }
     highlight()
   });
   el.onpointerdown=e=>{
     if(!edit||e.button!==0)return;
     const grip=e.target.closest('.resizer');
     if(grip){resizeStart(e,grip);return}
     if(e.shiftKey&&selected&&e.target.closest('[data-coord]')){e.preventDefault();choose(e.target,true)}
   };
   el.onpointermove=e=>{
     if(!resizing||resizing.id!==e.pointerId)return;
     const {c,sizes,base,x}=resizing;
     sizes[c]=Math.min(900,Math.max(64,Math.round(base+e.clientX-x)));layout(sizes)
   };
   el.onpointerup=()=>finishResize(false);
   el.onpointercancel=el.onlostpointercapture=()=>finishResize(true);
   el.onclick=e=>{
     const b=e.target.closest('button');
     if(!e.shiftKey)choose(e.target);
     if(!b)return;
     if(edit)flush();
     if(b.dataset.locate!==undefined){el.anchor(pins()[+b.dataset.locate].at);return}
     if(edit&&b.dataset.editPin!==undefined){editPin(pins()[+b.dataset.editPin].at,()=>update());return}
     if(b.dataset.op){operation(b.dataset.op);return}
     if(b.dataset.sheet!==undefined){tab=+b.dataset.sheet;selected=edge=heading=null;start=0;draw()}
     else if(b.matches('.studioBtn'))open();
     else if(edit&&b.matches('.anchorBtn,.onCell'))pin();
     else if(b.matches('.prevGrid,.nextGrid')){start+=b.matches('.prevGrid')?-page:page;selected=edge=heading=null;draw()}
     else if(b.matches('.dropGrid'))confirmBox('移除表格？','保留表格前后的正文。',()=>{
       parts.splice(i-1,3,parts[i-1].slice(0,-1)+parts[i+1]);saveParts();render(true)
     },'移除')
   };
   if(edit)GridEdit.bindSelection(el,{
     area,sheet:data,
     discontinuous:(a,z)=>start&&a<frozen()&&z>=start+frozen(),
     preserve:()=>{
       const saved=[selected,edge,heading,fieldRange];
       return ()=>{[selected,edge,heading,fieldRange]=saved;highlight()}
     },
     erase:(r,c,block)=>{
       apply({kind:'paste',headers:r<0,group:r===-2,r:Math.max(0,r),c,data:block},r<0?null:[r,c])
     },
     menu:(r,c,many)=>({
       pin:r<0?null:()=>{flush();selected=[r,c];edge=heading=null;highlight();pin()},
       pinned:!!at(r,c),
       merge:find('[data-op="merge"]'),
       structure:many?null:{row:r>=0,run:op=>{flush();operation(op)}}
     })
   });
   el.ondblclick=e=>{
     if(!edit)return;
     if(e.target.matches('.resizer')){
       const c=+e.target.parentElement.dataset.field,sizes=widths();
       const ctx=document.createElement('canvas').getContext('2d');ctx.font='14px -apple-system, sans-serif';
       let px=ctx.measureText(model().cols[c].name).width;
       for(const row of data().values)px=Math.max(px,ctx.measureText(row[c].slice(0,100)).width);
       sizes[c]=Math.min(600,Math.max(72,Math.ceil(px+37)));
       if(apply({kind:'resize',sizes},selected,false))layout()
     }else if(e.target.matches('.gridStatic'))open()
   };
   el.oninput=e=>{if((edge||fieldRange)&&e.target.closest('[data-point]'))choose(e.target)};
   el.onchange=e=>{
     const field=e.target;
     if(field.matches('.gridName')){
       apply({kind:'title',value:field.value},selected,false);
       field.defaultValue=field.value=model().name;
       const t=find('.bookTabs .selected');if(t)t.textContent=model().name;return
     }
     if(field.matches('.gridHead')){
       const op=GridEdit.fieldOp(field);
       apply(op,null,false);
       field.defaultValue=field.value=model().cols[op.c][op.group?'group':'name'];
       field.parentElement.title=field.value;return
     }
     if(!field.matches('.gridCell'))return;
     const [r,c]=field.parentElement.dataset.coord.split(',').map(Number);
     if(model().rows[r][c]===field.value)return;
     apply({kind:'paste',r,c,data:[[field.value]]},[r,c],false);
     field.defaultValue=field.value=model().rows[r][c];
     const s=data();
     for(let j=s.width;j<s.cols.length;j++)cell(r,j).querySelector('span').textContent=s.values[r][j];
     if(!at(r,c))field.parentElement.title=field.value.slice(0,260)
   };
   el.onkeydown=e=>{
     if(e.isComposing||!edit)return;
     const target=e.target;
     if(e.key==='Escape'&&resizing){finishResize(true);return}
     if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='z'&&el.undoTable(e.shiftKey)){e.preventDefault();return}
     if(e.key==='Escape'&&target.matches('input,textarea')){e.preventDefault();target.value=target.defaultValue;edge=null;highlight();target.blur();return}
     if(target.matches('.gridName')&&e.key==='Enter'){e.preventDefault();target.blur();return}
     if(target.matches('.gridHead')&&['Enter','Tab','ArrowDown','ArrowUp'].includes(e.key)){
       e.preventDefault();
       const td=target.parentElement,c=+td.dataset.field;
       const fields=Array.from(el.querySelectorAll('.gridHead')).filter(x=>!x.parentElement.hidden),d=e.shiftKey||e.key==='ArrowUp'?-1:1;
       let next;
       if(e.key==='Tab')next=fields[fields.indexOf(target)+d];
       else if(td.hasAttribute('data-group')&&d>0)next=find('[data-field="'+c+'"]:not([data-group]) .gridHead');
       else if(!td.hasAttribute('data-group')&&d<0)next=fields.find(x=>x.parentElement.hasAttribute('data-group')&&+x.parentElement.dataset.field<=c&&+x.parentElement.dataset.field+x.parentElement.colSpan>c);
       target.blur();
       if(next){next.focus();next.select()}
       else if(d>0)jump(frozen()?0:start,e.key==='Tab'?0:c);
       return
     }
     if(!target.matches('.gridCell,.gridStatic')||!selected)return;
     const [r,c]=edge||selected,s=data();
     if(e.key==='Tab'||e.key==='Enter'){
       if(e.key==='Enter'&&target.matches('textarea')&&e.altKey)return;
       e.preventDefault();const d=e.shiftKey?-1:1;
       let nr=r,nc=c;
       do{
         if(e.key==='Enter')nr+=d;
         else{
           nc+=d;
           if(nc<0||nc>=s.width){nr+=d;nc=d>0?0:s.width-1}
         }
       }while(cell(nr,nc)?.hidden);
       if(nr>=s.rows.length){target.blur();apply({kind:'row+',r:nr},[nr,nc]);return}
       if(nr<0){target.blur();return}
       jump(nr,nc);return
     }
     if(e.altKey||e.ctrlKey||e.metaKey||target.matches('textarea'))return;
     const delta={ArrowUp:[-1,0],ArrowDown:[1,0],ArrowLeft:[0,-1],ArrowRight:[0,1]}[e.key];
     if(delta){
       if(!e.shiftKey&&delta[1]&&target.matches('input')&&target.selectionStart===target.selectionEnd&&
         (delta[1]<0?target.selectionStart:target.selectionEnd<target.value.length))return;
       const td=cell(r,c);
       e.preventDefault();jump(r+(delta[0]>0&&!e.shiftKey?td?.rowSpan||1:delta[0]),c+(delta[1]>0&&!e.shiftKey?td?.colSpan||1:delta[1]),e.shiftKey)
     }
   };
   el.onpaste=e=>{
     const headers=e.target.matches('.gridHead');
     if(!edit||(!headers&&!e.target.closest('[data-coord]')))return;
     const raw=e.clipboardData.getData('text/plain');if(!/[\n\r\t]/.test(raw))return;
     e.preventDefault();
     const [r,c]=headers?[0,+e.target.parentElement.dataset.field]:e.target.parentElement.dataset.coord.split(',').map(Number);
     try{
       const patch=GridEdit.tsv(raw);
       const group=headers&&e.target.parentElement.hasAttribute('data-group');
       const count=Math.max(0,patch.length-(headers?(group?2:1):0));
       if(apply({kind:'paste',r,c,data:patch,headers,group,span:e.target.parentElement.colSpan},count?[r,c]:null)){
         if(count){selected=[r,c];edge=count*patch[0].length>1?[r+count-1,c+patch[0].length-1]:null;highlight()}
       }
     }catch(err){toast(err.message)}
   };
   draw()
 }
 function sample(){
   const data=Model.demo();
   const rows=[['05:40','东码头','潮声与木桩','林舟','已采集'],['06:10','渡口','第一班渡轮','陆遥','待确认'],['06:35','栈桥','手推车与脚步','林舟','待补录'],['07:20','旧街','早餐铺开门','陈墨','已采集'],['08:00','灯塔','海风与远笛','苏雨','待确认']];
   const table=Blocks.encode([{name:'清晨录音日程',cols:['时间','地点','声音素材','采集人','进度'].map(n=>B.input('',n)),rows}]);
   const overview=B.withPins(table,[{at:[0,1,0],mark:'注意',text:'出发前和船长确认首班渡轮的时间。'}]);
   data.intro='# 潮汐电台 · 采集计划\n\n从[清晨的码头](素材/C01/U001.md)出发，记录沿海小城醒来的第一批声音。\n\n'+overview+'\n\n### 现场约定\n【注意】每次换机位，留十秒空白环境声。\n录音时，【禁止】**打断现场对话**，让声音自然延续。\n';
   const card=Model.card('现场排期',table,'mint',[{mark:'注意',text:'和船长确认发船时间。',at:[0,1,0]},{mark:'强调',text:'补录木轮经过接缝的声音。',at:[0,2,2]}]);
   data.cats[0].units[0].cards.unshift(card);
   data.cats[2].units[0].cards.push(Model.card('拍摄明细',Blocks.encode(B.sample()),'blue'));
   Model.manuscript(data,data.cats[2],'现场手记','天还没亮，[清晨的码头](素材/C01/U001.md)上已经有人在解缆绳。\n\n## 第一班渡轮\n先响起的是一串铁链碰撞的声音。几秒后，船身离开岸边，码头上只剩下浪声。\n\n【注意】**保留开船前的安静**，给下一段旁白留出空间。\n\n'+table+'\n');
   reset(data,false);demo=true;tabs.push('U001');render()
 }
 return {split,attach,mount,insert,reposition,addr,table,flush,focus,sample,activeStudio:()=>studio,writer:i=>writers.find(w=>w.part===i)}
})();
