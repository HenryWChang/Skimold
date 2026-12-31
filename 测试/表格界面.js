const ok=(v,m)=>{if(!v)throw Error(m)},submit=()=>dialog.querySelector('button[type=submit]').click();
const write=(x,v)=>{x.value=v;x.dispatchEvent(new Event('change',{bubbles:true}))};
const wait=async()=>{for(let i=0;i<80&&busy;i++)await new Promise(r=>setTimeout(r,40));ok(!busy&&shade.hidden,'native '+dialog.innerText)};
await wait();
{
 const pkg=Model.demo();pkg.intro='请选择这一段';reset(pkg,false);
 const openTree=()=>{sheet.place([0,0],[0,3]);act('links')};
 openTree();
 const search=$('.linkSearch input'),filter=value=>{
   search.value=value;search.dispatchEvent(new Event('input',{bubbles:true}))
 };
 const path='素材/C01/U002.md',folder='素材/C01/';
 const key=(el,key)=>el.dispatchEvent(new KeyboardEvent('keydown',{key,bubbles:true,cancelable:true}));
 ok(search&&!dialog.querySelector('select')&&dialog.querySelector('[type=submit]').disabled,'custom link tree');
 $('#linkTree [data-fold="C01"]').click();
 ok(!$('#jump-U002')&&!$('#linkTree .active')&&!folded.has('C01'),'independent disclosure');
 filter('u002');
 ok($('#jump-C01')&&all('#linkTree .sub').length===1&&dialog.elements.path.value===path,'filtered parent');
 filter('zzzzzz');
 ok(!$('#linkTree .line')&&dialog.querySelector('[type=submit]').disabled,'empty result');
 $('.linkSearch button').click();
 ok(!$('#jump-U002'),'restore collapsed folder');
 filter('U002');key(search,'Enter');
 ok(p.intro.includes('[请选择]('+path+')这一段'),'insert on original range '+p.intro);
 openTree();ok($('#linkTree .active').dataset.path===path,'preselect original file');
 key($('#linkTree'),'ArrowLeft');
 ok(dialog.elements.path.value===folder,'keyboard parent');
 key($('#linkTree'),'ArrowRight');
 ok(dialog.elements.path.value==='素材/C01/U001.md','keyboard child');
 $('#jump-C01').click();submit();
 ok(p.intro.includes('[请选择]('+folder+')这一段'),'change to folder');
 openTree();filter('U002');key($('.linkSearch input'),'Escape');
 ok(shade.hidden&&getSelection().toString()==='请选择'&&p.intro.includes(folder+')'),'cancel and restore selection')
}
const links=Model.demo();
links.intro='[**码头**](素材/C01/U001.md) [查看目录](素材/C01/) [旧文件](素材/C99/U001.md)';
reset(links,false);
const hoverLink=async(index,name,path)=>{
 const link=all('.prose [data-url]')[index],hint=$('#linkHint'),raw=p.intro;
 const rect=link.getBoundingClientRect();
 // A real pointer-out, view scroll or window blur cancels a pending tooltip.
 // Repeat the gesture if it was interrupted, keeping all assertions below.
 for(let attempt=0;attempt<3;attempt++){
   link.dispatchEvent(new PointerEvent('pointerover',{bubbles:true,clientY:rect.top+3}));
   await new Promise(resolve=>setTimeout(resolve,350));
   if(!hint.hidden)break
 }
 ok(!hint.hidden&&hint.textContent.includes(name)&&hint.textContent.includes(path),'link target '+hint.textContent);
 const bubble=hint.getBoundingClientRect();
 ok((bubble.top>=rect.bottom||bubble.bottom<=rect.top)&&bubble.right<=innerWidth&&bubble.left>=0,'hint overlaps target');
 link.dispatchEvent(new PointerEvent('pointerout',{bubbles:true}));
 ok(hint.hidden&&p.intro===raw&&!link.title,'transient hint')
};
await hoverLink(0,'清晨的码头','素材/C01/U001.md');
orderTree('U001','C02','inside');
await hoverLink(0,'清晨的码头','素材/C02/U001.md');
act('preview');
await hoverLink(1,'现场采集','素材/C01/');
await hoverLink(2,'跳转目标已不存在','素材/C99/U001.md');
all('#readable [data-url]')[1].click();ok(active==='C01','folder jump');
act('addUnit:C02');
const picker=dialog.querySelector('.categoryPicker button');
ok(picker&&!dialog.querySelector('select')&&dialog.elements.cat.value==='C02','custom category');
picker.click();
const key=key=>picker.dispatchEvent(new KeyboardEvent('keydown',{key,bubbles:true,cancelable:true}));
key('Escape');ok(!shade.hidden&&$('#categoryOptions').hidden,'close only dropdown');
picker.click();key('ArrowDown');key('Enter');
ok(dialog.elements.cat.value==='C03','category keyboard');
picker.click();$('#catOption0').click();
dialog.elements.value.value='试听';submit();
ok(cur().c.id==='C01'&&cur().u.title==='试听','chosen category');
{
 reset(Model.blank('文稿测试'),false);
 const overview=p.intro;
 act('addUnit');ok(dialog.elements.kind.value==='board','default board');
 $('.unitKinds input[value="document"]').click();
 dialog.elements.value.value='第一篇文稿';dialog.elements.catName.value='手记';submit();
 const doc=cur().u;
 ok(Model.isDocument(doc)&&sheet&&document.activeElement===sheet.root&&cur().c.name==='手记'&&!$('.toc,.note'),'first manuscript');
 document.execCommand('insertText',false,'初稿片段');
 sheet.place([0,0],[0,2]);act('fmt:强调');
 ok(doc.intro==='**初稿**片段'&&p.intro===overview,'independent formatting '+doc.intro);
 sheet.place([0,2],[0,4]);act('links');$('#jump-C01').click();submit();
 act('customTable');submit();
 ok($('.tableMount[data-part]')&&!$('.note')&&p.intro===overview,'manuscript table');
 $('.gridCell').focus();$('.anchorBtn').click();
 dialog.elements.message.value='手记专用图钉';submit();
 ok(Blocks.overviewPins(doc.intro)[0].text==='手记专用图钉','manuscript pin');
 act('raw');ok($('.raw').textContent===Model.file(cur().c,doc)&&!$('.raw').textContent.includes('墨格目录'),'manuscript raw');
 act('preview');ok($('#readable .tableMount')&&$('#readable [data-url]'),'manuscript preview');
 $('#readable [data-url]').click();ok(active==='C01'&&$('.listitem').innerText.includes('文稿'),'jump from manuscript');
 act('addUnit:C01');dialog.elements.value.value='板报测试';submit();
 ok(cur().u.kind==='board'&&$('.note')&&!sheet,'board alongside manuscript');
 go(doc.id);sheet.place([0,0],[0,2]);go('home');
 ok($('.toc')&&p.intro===overview&&!$('.tableMount'),'overview unchanged');
 go(doc.id);ok(getSelection().toString()==='初稿','restore manuscript selection');
 act('search');$('#query').value='手记专用图钉';$('#query').dispatchEvent(new Event('input',{bubbles:true}));
 ok($('#results .hit')?.dataset.a==='go:'+doc.id,'search manuscript');
 act('raw');
 const restored=Model.unpack(p.name,Model.forDisk(p)).p;
 reset(restored,false,false,false,{pages:[{id:doc.id}],active:doc.id,mode:'raw'});
 ok(mode==='raw'&&$('.raw').textContent.includes('手记专用图钉'),'resume manuscript raw')
}
Grids.sample();
ok($('.gridCell')&&$('.segment'),'table not present');
const op=(m,x)=>m.querySelector('[data-op="'+x+'"]').click();
const field=(m,r,c)=>m.querySelector('[data-coord="'+r+','+c+'"] .gridCell');
const press=target=>target.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,composed:true,pointerType:'mouse',button:0}));
const paste=(target,raw)=>{
 target.focus();
 const e=new Event('paste',{bubbles:true,cancelable:true});
 Object.defineProperty(e,'clipboardData',{value:{getData:()=>raw}});
 target.dispatchEvent(e);ok(e.defaultPrevented,'paste not handled')
};
function cursorTest(el,empty=false,lineY=null){
 const box=el.getBoundingClientRect(),y=box.top+(lineY??box.height/2);
 const move=x=>{
   el.dispatchEvent(new PointerEvent('pointermove',{bubbles:true,pointerType:'mouse',clientX:box.left+x,clientY:y}));
   return getComputedStyle(el).cursor
 };
 ok(move(3)==='crosshair','cell margin '+el.className);
 ok(move(box.width/2)===(empty?'crosshair':'text'),'cell center '+el.className+' '+el.value);
 ok(move(box.width-3)==='crosshair','leave text '+el.className)
}
const resize=m=>{
 const grip=m.querySelector('.resizer'),th=grip.parentElement,old=th.offsetWidth;
 for(const [type,x] of [['pointerdown',100],['pointermove',156],['pointerup',156]])
   grip.dispatchEvent(new PointerEvent(type,{bubbles:true,pointerId:25,clientX:x,button:0}));
 ok(th.offsetWidth===old+56,'drag '+old+' to '+th.offsetWidth);return th.offsetWidth
};
{
 go('U005');
 const grid=$('.tableMount'),book=()=>Book.unpack(cur().u.cards.at(-1).text);
 const original=book()[0].rows[0],rowCount=root=>root.querySelectorAll('thead tr').length;
 const group=root=>root.querySelector('[data-group] .gridHead'),column=root=>root.querySelector('[data-field="0"]:not([data-group]) input');
 ok(rowCount(grid)===2&&group(grid).parentElement.colSpan===4,'group field');
 for(const el of [group(grid),column(grid),field(grid,0,0),grid.querySelector('.gridStatic')])cursorTest(el);
 ok(getComputedStyle(grid.querySelector('.resizer')).cursor==='col-resize','column resize cursor');
 group(grid).focus();write(group(grid),'早晨');
 ok(book()[0].cols.slice(0,4).every(c=>c.group==='早晨')&&!grid.querySelector('.picked'),'edit merged group');
 column(grid).focus();write(column(grid),'镜头号');
 ok(book()[0].cols[0].name==='镜头号','rename second header');
 grid.querySelector('[data-step="1"]').click();
 ok(rowCount(grid)===3&&field(grid,0,0).closest('thead'),'extra heading');
 grid.querySelector('.nextGrid').click();
 ok(field(grid,0,0)&&field(grid,6,0)&&!grid.querySelector('[data-coord="1,0"]'),'repeat on second page');
 write(grid.querySelector('.headCount input'),'0');
 ok(!rowCount(grid)&&book()[0].headerRows===0,'zero headers');
 op(grid,'undo');ok(rowCount(grid)===3,'undo header count');op(grid,'redo');
 grid.querySelector('.prevGrid')?.click();
 ok(group(grid)&&column(grid)&&field(grid,0,0),'no lost rows');
 write(grid.querySelector('.headCount input'),'2');
 grid.querySelector('.studioBtn').click();
 const studio=$('#tableStudio').shadowRoot;
 studio.querySelector('tbody textarea').focus();
 press(studio.querySelector('#pinHere'));
 ok(studio.querySelector('[aria-current]')&&!studio.querySelector('#pinHere').disabled,'keep expanded selection on pin');
 press(studio.querySelector('#grid'));
 ok(!studio.querySelector('[aria-current]')&&studio.querySelector('#pinHere').disabled,'clear on expanded background');
 for(const el of [group(studio),column(studio),studio.querySelector('tbody textarea'),studio.querySelector('td.read input')])cursorTest(el);
 group(studio).focus();write(group(studio),'下午');
 column(studio).focus();write(column(studio),'分镜号');
 ok(!studio.querySelector('[aria-current]')&&studio.querySelector('#pinHere').disabled,'no linked selection');
 ok(book()[0].cols[3].group==='下午'&&book()[0].cols[0].name==='分镜号','expanded headers');
 studio.querySelector('[data-step="1"]').click();
 ok(rowCount(studio)===3&&studio.querySelector('thead [data-row="0"]'),'expanded count');
 studio.querySelector('#undo').click();ok(rowCount(studio)===2,'expanded undo');
 studio.querySelector('#redo').click();studio.querySelector('#done').click();
 ok(rowCount(grid)===3&&JSON.stringify(original)===JSON.stringify(book()[0].rows[0]),'return to card');
 reset(Model.blank('粘贴两层表头'),false);sheet.place([0,0]);
 paste(sheet.root,'甲\t甲\t\r\n东\t西\t南\r\n1\t2\t3');
 $('.headCount [data-step="1"]').click();
 const pasted=Book.unpack(Blocks.pieces(p.intro)[1])[0];
 ok(pasted.cols.map(c=>c.name).join()==='甲,甲,'&&pasted.rows[0].join()==='东,西,南'&&pasted.headerRows===2,'duplicate and empty header paste');
 act('preview');ok(rowCount(document)===2&&!$('.gridHead,.headCount'),'preview headers');
 Grids.sample()
}
const dragCells=(m,a,b)=>{
 const at=p=>m.querySelector('[data-point="'+p+'"] :is(input,textarea,.gridStatic)'),source=at(a),dest=at(b);
 source.scrollIntoView({block:'nearest'});
 const move=(type,t)=>{
   const box=t.getBoundingClientRect();
   t.dispatchEvent(new PointerEvent(type,{bubbles:true,cancelable:true,button:0,pointerId:81,clientX:box.left+4,clientY:box.top+box.height/2}))
 };
 move('pointerdown',source);move('pointermove',dest);move('pointerup',dest);
 ok(!m.querySelector('[data-op="merge"],#merge').disabled,'drag selection '+a+' - '+b)
};
{
 const right=(t,rect=t.getBoundingClientRect())=>{
   const e=new MouseEvent('contextmenu',{bubbles:true,cancelable:true,composed:true,button:2,clientX:rect.left+3,clientY:rect.top+3});
   t.dispatchEvent(e);
   ok(e.defaultPrevented&&!pop.hidden&&pop.matches('.contextEdit'),'custom context menu');
   const box=pop.getBoundingClientRect();
   ok(box.left>=0&&box.right<=innerWidth&&box.top>=0&&box.bottom<=innerHeight,'menu bounds')
 };
 const item=k=>pop.querySelector('[data-edit="'+k+'"]');
 const sendKey=(field,key)=>field.dispatchEvent(new KeyboardEvent('keydown',{key,bubbles:true,cancelable:true,composed:true}));
 const copy=(field,type='copy')=>{
   let value;
   const e=new Event(type,{bubbles:true,cancelable:true,composed:true});
   Object.defineProperty(e,'clipboardData',{value:{setData:(format,v)=>{if(format==='text/plain')value=v}}});
   field.dispatchEvent(e);ok(e.defaultPrevented&&value!==undefined,'block '+type);return value
 };
 sheet.place([0,0],[0,2]);
 const para=sheet.root.querySelector('.para');
 para.dispatchEvent(new MouseEvent('mouseup',{bubbles:true}));
 ok(pop.matches('.float')&&!pop.hidden,'automatic prose palette');
 right(para,getSelection().getRangeAt(0).getBoundingClientRect());
 para.dispatchEvent(new MouseEvent('mouseup',{bubbles:true,button:2}));
 ok(item('fmt:h3')&&!item('links').disabled&&item('insertTable')&&pop.querySelectorAll('.tone').length===5,'prose actions');
 item('fmt:强调').click();ok(p.intro.includes('**潮汐**'),'format original selection');
 sheet.place([0,0]);right(sheet.root.querySelector('.para'));
 ok(item('cut').disabled&&item('copy').disabled&&item('fmt:禁止').disabled&&item('links').disabled&&!item('fmt:h2').disabled,'prose caret');
 item('fmt:h2').click();ok(p.intro.startsWith('## '),'set heading');
 right(sheet.root.querySelector('.para'));item('insertTable').click();ok(all('.tableMount').length===2,'context insert');
 Grids.sample();
 for(const expanded of [false,true]){
   const host=$('.tableMount');
   if(expanded)host.querySelector('.studioBtn').click();
   const scope=expanded?$('#tableStudio').shadowRoot:host;
   const at=(r,c)=>scope.querySelector('[data-point="'+r+','+c+'"] :is(input,textarea)');
   const undo=()=>scope.querySelector('#undo,[data-op="undo"]').click();
   right(at(0,0));
   press(item('pin').querySelector('svg'));ok(!pop.hidden,'menu press keeps command available');
   const other=at(1,0);
   press(other);
   ok(pop.hidden&&other.matches(':focus'),'dismiss on cell padding and focus the new cell');
   other.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,composed:true}));
   right(other);press(expanded?scope.querySelector('footer'):$('.segment'));
   ok(pop.hidden,'dismiss outside table');
   const values=[['001','甲\n乙'],['"引号"\t末','']];
   paste(at(0,0),GridEdit.clipboard(values));
   dragCells(scope,[1,1],[0,0]);
   ok(pop.hidden,'no automatic cell menu');
   right(at(0,1));
   ok(item('pin')&&item('clear')&&item('merge')&&!item('links')&&scope.querySelectorAll('.dragRange').length===4,'range context');
   const block=copy(at(1,1));ok(JSON.stringify(GridEdit.tsv(block))===JSON.stringify(values),'block content');
   hide();paste(at(4,4),block);
   ok(at(4,4).value==='001'&&at(4,5).value==='甲\n乙'&&at(5,4).value===values[1][0]&&at(5,5).value==='','grow on paste');
   undo();ok(!at(5,5)&&at(4,4).value==='待确认','undo block paste');
   dragCells(scope,[0,0],[1,1]);sendKey(at(0,0),expanded?'Delete':'Backspace');
   ok(!at(0,0).value&&!at(1,0).value&&!at(0,1).value&&at(0,2).value==='潮声与木桩','erase only block');
   undo();dragCells(scope,[0,0],[1,1]);ok(copy(at(0,0),'cut')===block&&!at(1,0).value,'block cut');
   undo();right(at(1,0));ok(item('pin').textContent==='编辑图钉','pin action');
   press(item('pin'));item('pin').click();ok(!shade.hidden&&dialog.elements.message.value.includes('船长'),'pin target');dismiss();
   dragCells(scope,[-1,0],[-1,2]);ok(GridEdit.tsv(copy(at(-1,0)))[0].join()==='时间,地点,声音素材','column copy');
   sendKey(at(-1,0),'Backspace');ok(!at(-1,0).value&&!at(-1,2).value,'column clear');undo();
   if(expanded){
     scope.querySelector('#paste').click();
     const raw=scope.querySelector('#raw');
     raw.value='新表';raw.focus();raw.select();right(raw);
     const b=item('copy').getBoundingClientRect();
     ok(document.elementFromPoint(b.left+b.width/2,b.top+b.height/2)?.closest('#pop')===pop,'modal clipboard menu');
     sendKey(raw,'Escape');ok(pop.hidden&&scope.querySelector('#dialog').open,'escape context only');
     scope.querySelector('#cancel').click();
     scope.querySelector('#done').click()
   }
   Grids.sample()
 }
 go('U001');
 for(const tag of [$('.tableNote .tag'),$('.note:not(.tableNote) .tag')]){
   tag.focus();
   ok(['start','left'].includes(getComputedStyle(tag).textAlign),'tag editing alignment');
   tag.blur();
   ok(getComputedStyle(tag).textAlign==='center','center tag after editing')
 }
 const note=$('.noteText');note.focus();note.select();right(note);
 ok(item('pin')&&item('cut')&&!item('fmt:h1')&&!item('links')&&!item('insertTable'),'compact sticky');
 item('pin').click();ok(!pop.hidden&&pop.querySelector('.pinChoice'),'sticky pin chooser');
 pop.querySelector('.pinChoice').click();ok(document.activeElement.matches('.pinText'),'sticky pin');
 const grid=$('.tableMount');grid.scrollIntoView({block:'nearest'});
 right(field(grid,0,0));press(grid.querySelector('.gridCaption'));ok(pop.hidden,'dismiss in card');
 dragCells(grid,[1,1],[0,0]);right(field(grid,0,1));item('clear').click();
 ok(!field(grid,1,1).value&&!field(grid,0,0).value,'board range clear');
 op(grid,'undo');right(field(grid,2,0));item('rowBefore').click();ok(!field(grid,2,0).value,'context row insert');
 Grids.sample()
}
{
 go('U005');
 const grid=$('.tableMount');
 dragCells(grid,[-2,0],[-2,4]);op(grid,'merge');
 ok(grid.querySelector('[data-group].merged')?.colSpan===5,'merged groups');
 op(grid,'merge');ok(grid.querySelector('[data-group]').colSpan===4&&!grid.querySelector('.merged'),'restore groups');
 const caption=grid.querySelector('.gridCaption');
 for(const width of [300,390,520,590,660,685,710,780,840]){
   grid.style.width=width+'px';
   ok(caption.scrollWidth<=caption.clientWidth+1,'toolbar overflow at '+width+' '+caption.scrollWidth+' / '+caption.clientWidth)
 }
 grid.style.width='';
 go('home')
}
const first=$('.tableMount'),home=()=>Book.unpack(Blocks.pieces(p.intro)[1])[0];
{
 const initial=p.intro;
 field(first,0,0).focus();
 first.dispatchEvent(new PointerEvent('pointerleave'));
 ok(first.querySelector('.picked'),'keep on pointer leave');
 press(first.querySelector('.anchorBtn'));
 ok(first.querySelector('.picked'),'keep on toolbar');
 press($('.segment'));
 ok(!first.querySelector('.picked,:focus')&&first.querySelector('.anchorBtn').disabled,'clear on prose');
 first.querySelector('.gridHead').focus();press($('.segment'));
 ok(!first.querySelector(':focus')&&first.querySelector('[data-op="col-"]').disabled,'clear header');
 dragCells(first,[1,1],[0,0]);press($('.segment'));
 ok(!first.querySelector('.picked,.isRange,.dragRange')&&first.querySelector('[data-op="merge"]').disabled&&p.intro===initial,'clear range');
 dragCells(first,[1,1],[0,0]);op(first,'merge');
 ok(first.querySelector('.merged.containsPin')&&field(first,1,0).parentElement.hidden,'pin in merge');
 cursorTest(field(first,0,0));
 op(first,'undo');ok(!first.querySelector('.merged')&&p.intro===initial,'undo merge');
 op(first,'redo');op(first,'merge');
 ok(!first.querySelector('.merged')&&p.intro===initial,'unmerge');
 dragCells(first,[-1,0],[-1,2]);op(first,'merge');
 ok(first.querySelector('th.merged')?.colSpan===3,'column names merged');op(first,'merge');
 op(first,'sheet+');ok(first.querySelectorAll('.bookTabs button').length===2&&field(first,0,0).value==='','overview sheet');
 cursorTest(field(first,0,0),true);
 write(first.querySelector('.gridName'),'新日程');
 write(field(first,0,0),'另一张表');
 first.querySelector('[data-sheet="0"]').click();
 ok(field(first,0,0).value==='05:40'&&first.querySelector('[data-sheet="1"]').textContent==='新日程','inline sheet name and isolation');
 for(let n=0;n<3;n++)op(first,'undo');
 ok(!first.querySelector('.bookTabs')&&p.intro===initial,'remove new sheet via undo')
}
const homePins=()=>Book.read(Blocks.pieces(p.intro)[1]).pins;
const choosePin=(type,text)=>{
 ok(!dialog.querySelector('select')&&dialog.querySelectorAll('.pinKinds input').length===4,'custom pin choices');
 dialog.querySelector('.pinKinds input[value="'+type+'"]').click();
 dialog.elements.message.value=text;submit()
};
first.querySelector('[data-step="1"]').click();
ok(home().headerRows===2&&first.querySelectorAll('thead tr').length===2&&homePins()[0].at.join()==='0,1,0','overview header count');
op(first,'undo');
field(first,2,2).focus();first.querySelector('.anchorBtn').click();choosePin('禁止','只管这个格子');
ok(homePins()[1].mark==='禁止'&&first.querySelectorAll('.marked').length===2,'overview pin');
first.querySelector('[data-edit-pin="1"]').click();$('.removeGridPin').click();submit();
ok(homePins().length===1,'remove overview pin');op(first,'undo');
first.querySelector('[data-locate="1"]').click();
ok(document.activeElement===field(first,2,2),'locate overview pin');
first.querySelector('.studioBtn').click();
const studio=$('#tableStudio').shadowRoot;
studio.querySelector('#pinHere').click();choosePin('建议','改过的内容');
studio.querySelector('#done').click();
ok(homePins()[1].text==='改过的内容'&&homePins()[1].mark==='建议','edit in studio');
ok(first.querySelector('tbody tr').cells.length===5,'no ordinal');
field(first,0,0).focus();op(first,'rowAfter');op(first,'colAfter');
ok(home().rows[2][2]==='渡口'&&shade.hidden,'insert inline');
ok(homePins()[1].at.join()==='0,3,3','overview pin follows inserts');
op(first,'row-');op(first,'col-');ok(home().rows[1][1]==='渡口','delete inline');
op(first,'undo');ok(home().cols.length===6,'undo');op(first,'redo');
const px=resize(first);ok(home().cols[0].px===px,'width');
paste(field(first,4,4),'A\tB\r\n001\t"上下\n两行"\r\n');
ok(home().rows[5][5]==='上下\n两行'&&field(first,5,4).value==='001','paste home');
 cursorTest(field(first,5,5),false,19);
op(first,'undo');ok(home().cols.length===5&&home().rows.length===5,'undo paste');
const head=first.querySelectorAll('.gridHead')[1];head.focus();
ok(!first.querySelector('.picked,.isRange')&&first.querySelector('[data-op="row-"]').disabled,'header only');
ok([head,field(first,0,0)].every(x=>getComputedStyle(x).textAlign==='center'),'center');
op(first,'col-');
ok(home().cols[1].name==='声音素材','delete via heading');
op(first,'undo');
paste(first.querySelector('.gridHead'),'编号\t地点\r\n0001\t上海');
ok(home().cols[0].name==='编号'&&home().rows[0][0]==='0001','paste from header');
window.nativeEvent({cmd:'undo'});ok(home().cols[0].name==='时间','native undo');
write($('.gridCell'),'05:45');
ok(p.intro.includes('05:45'),'inline edit');
const last=all('.segment').at(-1);last.focus();sheet.place([0,0]);document.execCommand('insertText',false,'后续');
ok(p.intro.includes('后续')&&p.intro.includes('05:45'),'trailing text');
sheet.place([0,1]);act('customTable');dialog.elements.data.value='甲\t乙\n001\t测试';submit();
ok(all('.tableMount').length===2&&p.intro.includes('001'),'insert in text');
ok(!all('.tableMount')[1].querySelector('.marked')&&homePins()[1].at.join()==='0,2,2','block isolation');
act('preview');ok(all('.tableMount').length===2,'preview');
ok($('.overviewPins').textContent.includes('改过的内容')&&!$('.overviewPins [data-edit-pin]'),'read-only preview');
act('edit');go('U001');
const table=$('.tableNote');ok(table&&table.querySelectorAll('.marked').length===2,'demo cell pins');
op(table,'sheet+');
write(table.querySelector('.gridName'),'补录安排');write(field(table,0,0),'周三');
table.querySelector('[data-sheet="0"]').click();
ok(field(table,0,0).value==='05:40'&&table.querySelector('[data-sheet="1"]').textContent==='补录安排','card sheet');
for(let n=0;n<3;n++)op(table,'undo');
ok(!table.querySelector('.bookTabs')&&table.querySelectorAll('.marked').length===2,'card undo sheet');
field(table,0,0).focus();op(table,'rowAfter');op(table,'colAfter');
ok(cur().u.cards[0].pins[1].at.join()==='0,3,3','pin moved');
op(table,'row-');op(table,'col-');
ok(cur().u.cards[0].pins[1].at.join()==='0,2,2','pin restored');
resize(table);
table.querySelector('.gridCell').focus();table.querySelector('.anchorBtn').click();
choosePin('强调','位置专用');
ok(table.querySelectorAll('.marked').length===3,'add anchored pin');
table.querySelector('.studioBtn').click();
const root=$('#tableStudio').shadowRoot;
ok(root.querySelector('tbody textarea'),'studio mount');
ok(!root.querySelector('#editor,#detail,#answer')&&root.querySelector('#grid').offsetHeight>innerHeight*.5,'expanded layout');
ok(root.querySelector('tbody tr').cells.length===5,'studio no ordinal');
const multi=root.querySelector('[data-row="1"] [data-col="2"]');
write(multi,'第一班\n渡轮');
write(root.querySelector('tbody textarea'),'05:48');root.querySelector('#done').click();
ok(table.querySelector('.gridCell').value==='05:48'&&field(table,1,2).value==='第一班\n渡轮','studio sync');
act('addTableCard');ok(shade.hidden,'no creation modal');
ok(all('.tableNote').length===2,'add card');
const added=all('.tableNote').at(-1);
field(added,0,0).focus();
field(added,0,0).select();document.execCommand('insertText',false,'刚刚编辑');
press($('.tableNote .gridCaption'));
ok(!added.querySelector('.picked')&&added.querySelector('.anchorBtn').disabled,'clear on other card');
ok(Book.unpack(cur().u.cards.at(-1).text)[0].rows[0][0]==='刚刚编辑','commit before clearing');
paste(field(added,3,2),'甲\t乙\r\n001\t\r\n末\t完');
ok(field(added,4,3).value===''&&field(added,4,2).value==='001','card paste');
added.querySelector('.nextGrid').click();ok(field(added,5,3).value==='完','next page');
added.querySelector('.prevGrid').click();
const dates=[['编号','日期','录音点','数量','单价','小计','完成率','备注','复核'],['0001','2026-12-01','北码头','1','12.5','12.50','8%','清晨\n潮声','已核']];
paste(added.querySelector('.gridHead'),GridEdit.clipboard(dates));
ok(added.classList.contains('wideGrid')&&field(added,0,1).offsetWidth>=100,'date fits');
ok(!Book.unpack(cur().u.cards.at(-1).text)[0].cols.some(c=>c.px),'view sizing does not modify source');
const large=Array.from({length:5000},(_,r)=>Array.from({length:10},(_,c)=>String(r).padStart(5,'0')+'-'+c));
paste(field(added,0,0),GridEdit.clipboard(large));
ok(added.querySelectorAll('tbody tr').length===5,'bounded rendering');
const data=Model.forDisk(p);
ok(data['00-总览.md'].includes('guide/v4-table')&&data['素材/C01/U001.md'].includes('【表位 1/1/1】'),'metadata');
ok(Blocks.overviewPins(Model.unpack(p.name,data).p.intro)[1].text==='改过的内容','home pin roundtrip');
ok(Model.unpack(p.name,data).p.cats[0].units[0].cards[0].pins[2].text==='位置专用','unpack');
ok(Book.unpack(Blocks.pieces(Model.unpack(p.name,data).p.intro)[1])[0].cols[0].px===px,'width roundtrip');
const restored=Model.unpack(p.name,data).p.cats[0].units[0].cards.at(-1);
ok(JSON.stringify(Book.unpack(restored.text)[0].rows)===JSON.stringify(large),'50k cell roundtrip');
go('U006');write($('.headCount input'),'3');
dragCells($('.tableMount'),[2,0],[3,1]);op($('.tableMount'),'merge');op($('.tableMount'),'sheet+');
write($('.gridName'),'子表测试');write($('.gridCell'),'已保存');
act('as');dialog.elements.value.value='测试工作包';submit();await wait();
act('export');await wait();
act('open');for(let i=0;i<100&&busy;i++)await new Promise(r=>setTimeout(r,40));
$('.libraryItem').click();await wait();go('U006');
ok(sheet&&cur().u.intro.includes('解缆绳')&&$('.gridCell')&&!$('.toc')&&cur('U001').u.kind==='board','mixed package disk reopen');
ok($('.headCount input').value==='3'&&all('thead tr').length===3,'header count persisted');
ok($('.merged')?.rowSpan===2&&$('.merged')?.colSpan===2,'persisted merge');
$('.bookTabs [data-sheet="1"]').click();
ok($('.gridCell').value==='已保存'&&$('.gridName').value==='子表测试','persisted worksheet');
return 'PASS 文稿浮栏与右键、贴纸图钉、内嵌及展开的矩形拷贝、剪切、清空、粘贴、扩容、撤销\nPASS 表外点击取消高亮、移出和工具栏保留选区\nPASS 文字与空白处指针、空格、分组、列名、计算列、合并格、多行及列宽手柄\nPASS 行列、列宽、表头、分页、图钉、撤销、预览、展开、保存、导出及 5000×10 粘贴逐格回读';
