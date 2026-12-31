'use strict';
const $=q=>document.querySelector(q),all=q=>[...document.querySelectorAll(q)];
const paths={
 cut:'M5 5a3 3 0 1 0 0 6 3 3 0 0 0 0-6M5 14a3 3 0 1 0 0 6 3 3 0 0 0 0-6M7.5 9.5 21 20M7.5 15.5 21 4',
 paste:'M8 5H5v16h14V5h-3M8 3h8v5H8zM9 12h6M9 16h4',
 erase:'M3 14 14 3l7 7-10 11H9zM8 9l7 7M10 21h11',
 table:'M3 4h18v16H3zM3 9h18M3 14h18M10 9v11',
 import:'M12 15V3m-5 7 5 5 5-5M4 16v5h16v-5',
 export:'M12 15V3m-5 5 5-5 5 5M4 15v5h16v-5',
 pin:'M15.5 3 21 8.5l-2 1.4-1-1-4.8 6.2.7 3.4-1.6 1.1-7.9-7.9 1.1-1.6 3.4.7L15.1 6l-1-1zM8.3 15.7 3 21',
 palette:'M12 2a10 10 0 0 0 0 20h1a2 2 0 0 0 1.6-3.2l-.6-.8a2 2 0 0 1 1.6-3.2H18c3 0 4-1.8 4-4.3C22 5.9 17.5 2 12 2ZM7 13h.5M8.5 8h.5M13.5 6.5h.5M17.5 10h.5',
 expand:'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5', files:'M8 7h11v14H8z M5 17H3V3h11v2',find:'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0M15 15l6 6',
 book:'M3 4h7l2 2 2-2h7v15h-7l-2 2-2-2H3zM12 6v15',box:'M12 2l9 5v10l-9 5-9-5V7zM3 7l9 5 9-5M12 12v10M7.5 4.5l9 5',
 plus:'M5 12h14M12 5v14',folder:'M2 6h8l2 2h10v12H2zM2 11h20',open:'M3 19L1 5h8l2 3h8v3M3 19l2-8h18l-3 8z',
 newfile:'M12 3H4v18h12v-7M15 7h8M19 3v8',newfolder:'M11 6H2v14h18v-8M15 6h8M19 2v8',
 file:'M5 3h10l4 4v14H5zM14 3v5h5M8 12h8M8 16h5',md:'M2 5h20v14H2zM5 15V9l3 4 3-4v6M17 9v6m-2-2 2 2 2-2',
 down:'M6 9l6 6 6-6',right:'M9 6l6 6-6 6',close:'M6 6l12 12M6 18 18 6',save:'M4 3h13l4 4v14H3V3zM8 3v6h8V3M7 21v-8h10v8',
 dots:'M5 12h.3M12 12h.3M19 12h.3',grip:'M9 5h.1M15 5h.1M9 12h.1M15 12h.1M9 19h.1M15 19h.1',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 5 2l-2 2v1M12 17h.1',
 panel:'M3 4h18v16H3zM10 4v16',check:'M4 12l5 5L20 6',code:'M7 7l-5 5 5 5M17 7l5 5-5 5M14 4l-4 16',
 grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 tag:'M3 3h9l10 10-9 9L3 12zM8 8h.1',link:'M10 14l4-4M8 10l-4 4a4 4 0 0 0 6 6l4-4M16 14l4-4a4 4 0 0 0-6-6l-4 4',
 eye:'M2 12Q12-3 22 12Q12 27 2 12M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
 pen:'M4 16L17 3l4 4L8 20l-5 1zM14 6l4 4',up:'M5 12l7-7 7 7M12 5v15',lower:'M5 12l7 7 7-7M12 19V4',
 trash:'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7',
 lock:'M5 11h14v10H5zM8 10V7a4 4 0 1 1 8 0v3',copy:'M8 8h12v13H8zM4 16V3h12',
 stack:'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5'
};
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const icon=(n,css='')=>n?'<svg class="'+css+'" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="'+(['dots','grip'].includes(n)?3.1:1.75)+'" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[n]+'"/></svg>':'';
const btn=(act,i,t='',tip='',cls='')=>'<button type="button" data-a="'+act+'" title="'+esc(tip||t)+'" class="'+cls+'">'+icon(i)+t+'</button>';
const grow='<span class="grow"></span>',sep='<span class="sep"></span>',pop=$('#pop'),shade=$('#shade'),dialog=$('#dialog');
let needsGuide=false;
let welcome=true,p=Model.blank(''),active='home',tabs=[],dirty=false,disk=false,demo=false,mode='edit',panel='files',folded=new Set(),scroll={},q='',timer,boxOK,drag=-1,busy=false,pending,rev=0,idxSave=0;
const cur=(id=active)=>Model.lookup(p,id);
const unitIcon=u=>Model.isDocument(u)?'file':'grid';
const native=(op,args={})=>window.webkit?.messageHandlers.disk.postMessage({op,...args});
const noteCount=a=>a.text.length+a.pins.reduce((n,row)=>n+row.text.length,0);
const themes={code:'VS Code',gravity:'Antigravity',codex:'Codex'};
let theme=Object.hasOwn(themes,window.skimoldTheme)?window.skimoldTheme:'code';
let zoom=window.skimoldZoom||100;
document.documentElement.dataset.theme=theme;
function changeTheme(id){
 if(!Object.hasOwn(themes,id)||id===theme)return;
 theme=id;
 document.documentElement.dataset.theme=id;
 const title=$('.themeName');
 if(title)title.textContent=themes[id];
 native('theme',{id});
 // Retain the live editor, selection, history and tab scroll positions.
 if($('.note'))fit()
}
function themePicker(){
 const options=Object.keys(themes).map(id=>btn('theme:'+id,'',
    '<span class="themeThumb '+id+'"></span><span class="grow">'+themes[id]+'</span>'+
    (id===theme?icon('check','light'):''),themes[id],'themeOption')).join('');
 return '<div class="pickerTitle row">配色主题'+grow+'<span>⇧⌘T</span></div>'+options
}
function toast(s){clearTimeout(timer);$('#toast').textContent=s;$('#toast').hidden=false;timer=setTimeout(()=>$('#toast').hidden=true,3200)}
function status(){
 if(welcome){native('status',{dirty:false,name:''});return}
 const {u}=cur(),count=active==='home'?p.intro.length:Model.isDocument(u)?u.intro.length:u?.cards.reduce((x,a)=>x+noteCount(a),0)||0;
 $('#status').innerHTML='<span class="brand">'+icon('stack')+' Skimold</span><span class="row">'+icon('lock')+(disk?'本机文件':demo?'示例包':'未存盘')+'</span><span class="'+(dirty?'unsaved':'')+'">'+Auto.label()+'</span>'+grow+
 (count||active==='home'||u?'<span>'+count.toLocaleString()+' 字符</span>':'')+btn('zoomReset','',zoom+'%','还原实际大小 ⌘0','zoomLevel')+'<span class="hideSmall">UTF-8</span><span class="row">'+icon('md')+' Markdown</span>';
 $('.zoomLevel').hidden=zoom===100;
 native('status',{dirty,name:p.name+(demo?' · 示例':'')});
}
function touch(){dirty=true;rev++;Auto.changed();status();const d=$('#unsaved');if(d)d.hidden=false}
function showPop(el,html,xy){
 hideLinkHint();
 pop.className=xy?'float':'';pop.innerHTML=html;pop.hidden=false;
 const r=xy||el.getBoundingClientRect();pop.style.left=Math.max(4,Math.min(r.left,innerWidth-pop.offsetWidth-7))+'px';
 let y=xy?r.top-pop.offsetHeight-12:r.bottom+3;
 if(y+pop.offsetHeight>innerHeight)y=r.top-pop.offsetHeight-3;
 pop.style.top=Math.max(4,y)+'px';
}
function hide(){
 pop.hidden=true;hideLinkHint();
 if(pop.classList.contains('contextEdit'))pop.replaceChildren();
 if(pop.slot){pop.removeAttribute('slot');document.body.insertBefore(pop,shade)}
}
function editMenu(e,options){
 e.preventDefault();
 hide();
 // A modal dialog makes the rest of the page inert. Project the same styled
 // menu into the dialog without moving focus away from its text field.
 const modal=e.composedPath()[0].closest('dialog[open]');
 if(modal){
   if(!modal.querySelector('slot')){
     const slot=document.createElement('slot');slot.name='edit-'+modal.id;modal.append(slot);
     modal.addEventListener('close',()=>{if(pop.slot===slot.name)hide()})
   }
   pop.slot='edit-'+modal.id;modal.getRootNode().host.append(pop)
 }
 const {copy,cut,paste=true,transfer=command=>native('editCommand',{command}),writer,pin,pinned,merge,clear,structure}=options;
 const item=(key,text,symbol='',enabled=true,cls='',tip='')=>
   '<button type="button" data-edit="'+key+'" class="'+cls+'" title="'+esc(tip||text)+'" '+(enabled?'':'disabled')+'>'+icon(symbol)+text+'</button>';
 const group=(content,cols=3)=>'<div class="editGroup cols'+cols+'">'+content+'</div>';
 let html=group(item('cut','剪切','cut',cut,'','剪切　⌘X')+item('copy','拷贝','copy',copy,'','拷贝　⌘C')+item('paste','粘贴','paste',paste,'','粘贴　⌘V'));
 if(writer){
   const selected=writer.inside(),[a,b]=writer.readRange();
   html+='<hr>'+group([1,2,3].map(i=>item('fmt:h'+i,'H'+i,'',true,'headingBtn','标题 '+i)).join(''));
   html+=group(Writing.tones.map((t,i)=>item('fmt:'+t,'<i></i>'+t,'',selected,'tone t'+i,selected?t:'请先选中文字')).join('')+
     item('links','跳转','link',selected&&a[0]===b[0],'jumpAction','选中同一行内的文字后添加跳转'));
   html+='<hr>'+item('insertTable','插入表格','table');
   if(writer.selectedLink())html+=item('unlink','取消跳转','link')
 }
 if(pin||merge||clear)html+='<hr>';
 if(pin)html+=item('pin',pinned?'编辑图钉':'扎图钉','pin',true,'pinAction');
 if(merge&&!merge.disabled)html+=item('merge',merge.textContent,'grid');
 if(clear)html+=item('clear','清空内容','erase');
 if(structure){
   const pair=(axis,first,second)=>group(item(axis+'Before',first,'plus')+item(axis+'After',second,'plus'),2);
   html+='<hr>'+(structure.row?pair('row','上方插行','下方插行'):'')+pair('col','左侧插列','右侧插列')+'<hr>'+
     group((structure.row?item('row-','删除此行','trash',true,'dangerAction'):'')+item('col-','删除此列','trash',true,'dangerAction'),2)
 }
 hideLinkHint();pop.className='contextEdit';pop.innerHTML=html;pop.hidden=false;
 if(writer)writer.indicate();
 const x=e.clientX,y=e.clientY,w=pop.offsetWidth,h=pop.offsetHeight;
 pop.style.left=Math.max(6,x+w+8>innerWidth?x-w-3:x+3)+'px';
 pop.style.top=Math.max(6,Math.min(y+3,innerHeight-h-8))+'px';
 for(const b of pop.querySelectorAll('button'))b.onclick=()=>{
   const op=b.dataset.edit,rect=pop.getBoundingClientRect();hide();
   if(['cut','copy','paste'].includes(op))transfer(op);
   else if(op==='pin')pin(rect);
   else if(op==='merge')merge.click();
   else if(op==='clear')clear();
   else if(structure)structure.run(op);
   else act(op,b)
 }
}
let restoreEditor=null;
function modal(title,body,ok,cb,warn=false){
 restoreEditor=null;
 hide();shade.hidden=false;
 dialog.innerHTML='<h2>'+esc(title)+'</h2>'+body+'<div class="row">'+(cb?btn('cancel','','取消','','outline'):'')+'<button type="submit" class="primary '+(warn?'warn':'')+'">'+esc(ok)+'</button></div>';
 boxOK=cb;const field=dialog.querySelector('input,select,textarea,button[type=submit]');field.focus();if(field.select)field.select();
}
function ask(title,value,cb,desc='',label='确定',before=''){
 modal(title,(desc?'<p>'+esc(desc)+'</p>':'')+before+'<input class="field" autocomplete="off" maxlength="90" name="value" placeholder="输入名称" value="'+esc(value)+'" required>',label,f=>{const v=f.get('value').trim();if(!v){toast('请填写名称');return false}return cb(v,f)})
}
function categoryPicker(preferred){
 const box=dialog.querySelector('.categoryPicker'),trigger=box.querySelector('button'),list=box.querySelector('[role=listbox]');
 const input=document.createElement('input');
 input.type='hidden';input.name='cat';dialog.append(input);
 const items=p.cats,content=c=>icon('folder')+'<span class="ellipsis grow">'+esc(c.name)+'</span><span class="mono">'+c.id+'</span>';
 list.innerHTML=items.map((c,i)=>'<div role="option" id="catOption'+i+'" data-index="'+i+'" title="'+esc(c.name)+'">'+content(c)+icon('check')+'</div>').join('');
 let selected,activeIndex;
 function close(){
   list.hidden=true;trigger.setAttribute('aria-expanded','false');trigger.removeAttribute('aria-activedescendant')
 }
 function choose(i){
   if(selected!==undefined)list.children[selected].setAttribute('aria-selected','false');
   selected=i;input.value=items[i].id;
   trigger.innerHTML=content(items[i])+icon('down');
   list.children[i].setAttribute('aria-selected','true');close()
 }
 function point(i){
   list.children[activeIndex]?.classList.remove('current');
   activeIndex=Math.max(0,Math.min(items.length-1,i));
   const row=list.children[activeIndex];row.classList.add('current');
   trigger.setAttribute('aria-activedescendant',row.id);
   row.scrollIntoView({block:'nearest'})
 }
 function open(){
   trigger.focus({preventScroll:true});
   list.style.maxHeight=Math.min(250,innerHeight-trigger.getBoundingClientRect().bottom-18)+'px';
   list.hidden=false;trigger.setAttribute('aria-expanded','true');point(selected)
 }
 choose(Math.max(0,items.findIndex(c=>c.id===preferred)));
 trigger.onclick=()=>list.hidden?open():close();
 trigger.onblur=close;
 list.onmousedown=e=>e.preventDefault();
 list.onclick=e=>{
   const row=e.target.closest('[data-index]');if(!row)return;
   choose(+row.dataset.index);dialog.elements.value.focus()
 };
 trigger.onkeydown=e=>{
   if(e.isComposing)return;
   if(list.hidden){if(['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();open()}return}
   const to={ArrowDown:activeIndex+1,ArrowUp:activeIndex-1,Home:0,End:items.length-1};
   if(e.key in to)point(to[e.key]);
   else if(e.key==='Escape')close();
   else if(e.key==='Enter'||e.key===' '){choose(activeIndex);dialog.elements.value.focus()}
   else return;
   e.stopPropagation();e.preventDefault()
 }
}
function linkPicker(){
 const editor=sheet;
 if(!editor)return;
 if(!p.cats.length)return toast('请先建立一个类别。');
 const range=editor.readRange(),current=editor.selectedLink();
 modal('插入内部跳转',`
   <div class="linkBrowser">
    <div class="linkTools">
     <div class="linkSearch grow">${icon('find')}<input class="grow" autocomplete="off" aria-label="搜索跳转目标" placeholder="搜索文件夹、分文件或编号">
      <button type="button" aria-label="清空搜索" hidden>${icon('close','sm')}</button>
     </div>
     <button type="button" class="linkToggle"></button>
    </div>
    <div class="tree" id="linkTree" role="tree" aria-label="跳转目标" tabindex="0"></div>
    <input type="hidden" name="path">
   </div>`,'插入',f=>{
    const path=f.get('path');
    if(path&&editor.root.isConnected)editor.format('link',path)
   });
 restoreEditor=()=>{if(editor.root.isConnected)editor.place(...range)};
 const box=$('.linkBrowser'),search=box.querySelector('input'),clear=box.querySelector('.linkSearch button');
 const list=$('#linkTree'),toggle=box.querySelector('.linkToggle'),submit=dialog.querySelector('[type=submit]');
 submit.parentElement.insertAdjacentHTML('afterbegin','<span class="linkTarget grow ellipsis muted"></span>');
 const target=$('.linkTarget'),field=dialog.elements.path;
 const closed=new Set(),filteredClosed=new Set();
 let term='',selected=null;
 function choose(row,reveal=true){
   selected?.classList.remove('active');selected?.setAttribute('aria-selected','false');
   selected=row;
   field.value=row?.dataset.path||'';
   target.textContent=field.value||'选择文件夹或分文件';
   submit.disabled=!row;
   if(!row){list.removeAttribute('aria-activedescendant');return}
   row.classList.add('active');row.setAttribute('aria-selected','true');
   list.setAttribute('aria-activedescendant',row.id);
   if(reveal)row.scrollIntoView({block:'nearest'})
 }
 function render(wanted,auto=false){
   const folds=term?filteredClosed:closed;
   let html='',first='';
   function line(c,u,expandable,match){
     const item=u||c,path=Model.path(c,u),name=u?u.title:c.name,fold=folds.has(c.id);
     if(match&&!first)first=path;
     const state=expandable?' aria-expanded="'+!fold+'"':'';
     const arrow=expandable?'<span data-fold="'+esc(c.id)+'" title="'+(fold?'展开':'折叠')+'">'+icon(fold?'right':'down','sm')+'</span>':'';
     html+='<div class="line'+(u?' sub':'')+'" role="treeitem" aria-selected="false" aria-level="'+(u?2:1)+'"'+state+
       ' id="jump-'+esc(item.id)+'" data-path="'+esc(path)+'" title="'+esc(name)+'">'+
       (u?icon(unitIcon(u),'file'):(arrow||'<span class="noFold"></span>')+icon(fold||!expandable?'folder':'open','dir'))+
       '<span class="grow ellipsis">'+esc(name)+'</span><span class="num">'+esc(item.id)+'</span>'+icon('check','sm linkCheck')+'</div>'
   }
   for(const c of p.cats){
     const hit=!term||(c.name+' '+Model.path(c)).toLowerCase().includes(term);
     const units=hit?c.units:c.units.filter(u=>(u.title+' '+Model.path(c,u)).toLowerCase().includes(term));
     if(!hit&&!units.length)continue;
     line(c,null,units.length>0,hit);
     if(!folds.has(c.id))for(const u of units)line(c,u,false,true)
   }
   list.innerHTML=html||'<div class="linkEmpty muted">没有找到匹配的文件夹或分文件</div>';
   toggle.disabled=!list.querySelector('[data-fold]');
   toggle.textContent=list.querySelector('[aria-expanded=true]')?'全部折叠':'全部展开';
   const path=wanted||(auto?first:'');
   choose(path&&Array.from(list.children).find(row=>row.dataset.path===path)||null,auto||!!current&&path===current)
 }
 function fold(id){
   const folds=term?filteredClosed:closed;
   if(folds.has(id))folds.delete(id);else folds.add(id);
   render(field.value)
 }
 toggle.onclick=()=>{
   const folds=term?filteredClosed:closed;
   if(list.querySelector('[aria-expanded=true]'))list.querySelectorAll('[data-fold]').forEach(el=>folds.add(el.dataset.fold));
   else folds.clear();
   render(field.value)
 };
 search.oninput=()=>{
   term=search.value.trim().toLowerCase();clear.hidden=!search.value;
   filteredClosed.clear();list.scrollTop=0;render(term?'':current,!!term)
 };
 clear.onclick=()=>{search.value='';search.oninput();search.focus()};
 list.onclick=e=>{
   const arrow=e.target.closest('[data-fold]'),row=e.target.closest('[data-path]');
   if(arrow)return fold(arrow.dataset.fold);
   if(row){list.focus({preventScroll:true});choose(row);if(e.detail===2)submit.click()}
 };
 box.onkeydown=e=>{
   if(e.isComposing||![list,search].includes(e.target))return;
   const key=e.key;
   if(key==='Enter'){e.preventDefault();if(selected)submit.click();return}
   if(key==='ArrowDown'||key==='ArrowUp'){
     e.preventDefault();
     const next=key==='ArrowDown'?selected?.nextElementSibling:selected?.previousElementSibling;
     choose(next||selected||list.querySelector('[data-path]'));return
   }
   if(e.target!==list||!selected||!['ArrowLeft','ArrowRight'].includes(key))return;
   e.preventDefault();
   const arrow=selected.querySelector('[data-fold]'),right=key==='ArrowRight';
   if(arrow){
     if(selected.getAttribute('aria-expanded')!==String(right))fold(arrow.dataset.fold);
     else if(right)choose(selected.nextElementSibling)
   }else if(!right&&selected.classList.contains('sub')){
     choose(document.getElementById('jump-'+field.value.split('/')[1]))
   }
 };
 render(current)
}
function confirmBox(title,msg,cb,ok='继续'){modal(title,'<p>'+esc(msg)+'</p>',ok,cb,true)}
function dismiss(){
 const restore=restoreEditor;restoreEditor=null;
 shade.hidden=true;boxOK=null;dialog.innerHTML='';status();restore?.()
}
dialog.onsubmit=e=>{e.preventDefault();const fn=boxOK,fd=new FormData(dialog);dismiss();if(fn)fn(fd)};
function guard(cb){if(dirty)confirmBox('还有未保存的修改','继续将放弃本次修改。需要保留时请取消并先按 ⌘S。',cb,'放弃并继续');else cb()}
function label(id){const {c,u}=cur(id);return id==='home'?'00-总览.md':u?u.id+'.md':c?.name||''}
function tree(){
 $('#rail').innerHTML=[['files','files','资源管理器'],['search','find','搜索 ⌘F'],['go:home','book','总览'],['toggle','panel','切换侧栏 ⌘B']].map(([a,i,t])=>btn(a,i,'',t,panel===a&&!$('#workspace').classList.contains('fold')?'chosen':'')).join('')+grow+btn('help','help','','使用说明');
 $('#sidefoot').innerHTML=btn('new','plus','新建包','新建包 ⇧⌘N')+btn('open','open','打开包','打开包 ⌘O');
 let out='<div class="bar"><span class="grow">'+(panel==='search'?'搜索':'资源管理器')+'</span>'+btn('addUnit','newfile','','新建分文件 ⌘N')+btn('addCat','newfolder','','新建类别')+btn('packmenu','dots','','更多操作')+'</div>';
 if(panel==='search'){
   $('#side').innerHTML=out+'<div style="padding:4px 12px 12px"><input id="query" class="field" placeholder="搜索标题、标签、正文或图钉" value="'+esc(q)+'"></div><div id="results"></div>';searchResults();return;
 }
 out+='<div class="pack row">'+icon('box')+'<span data-a="go:home" class="grow ellipsis">'+esc(p.name)+'</span>'+btn('collapse','down','','折叠 / 展开全部','mini')+'</div><div class="tree">';
 const line=(id,inside,cls='')=>'<div '+(id==='home'?'':'title="拖动调整阅读顺序" ')+'class="line '+cls+(active===id?' active':'')+'" data-a="go:'+id+'" data-id="'+id+'">'+inside+'</div>';
 out+=line('home',icon('md','over')+'<span>00-总览.md</span>','home');
 for(const c of p.cats){
  const closed=folded.has(c.id);
  out+=line(c.id,'<span data-a="fold:'+c.id+'">'+icon(closed?'right':'down','sm')+'</span>'+icon(closed?'folder':'open','dir')+'<span class="grow ellipsis">'+esc(c.name)+'</span><span class="num">'+c.id+'</span><span class="actions">'+btn('addUnit:'+c.id,'plus','','添加分文件')+btn('item:'+c.id,'dots','','类别操作')+'</span>');
  if(!closed)for(const u of c.units)out+=line(u.id,icon(unitIcon(u),'file')+'<span class="grow ellipsis">'+esc(u.title)+'</span><span class="num">'+u.id+'</span><span class="actions">'+btn('item:'+u.id,'dots','','分文件操作')+'</span>','sub');
 }
 if(!p.cats.length)out+='<div style="padding:18px 22px">'+btn('addCat','newfolder','新建类别','','outline')+'</div>';
 $('#side').innerHTML=out+'</div>';
}
function searchResults(){
 const found=[],hit=(id,t,s)=>{const pos=s.toLowerCase().indexOf(q.toLowerCase());if(pos<0)return;
 found.push(btn('go:'+id,'',esc(t)+'<small>'+esc(s.slice(Math.max(0,pos-6),pos+40))+'</small>',t,'hit'))};
 if(q){hit('home','00-总览.md',p.intro);for(const c of p.cats){hit(c.id,c.name,c.id+' '+c.name+' '+c.note);for(const u of c.units)hit(u.id,u.id+' · '+u.title,u.id+' '+u.title+' '+(Model.isDocument(u)?u.intro:u.cards.map(a=>[a.tag,a.text,...a.pins.map(row=>row.mark+' '+row.text)].join(' ')).join(' ')))}}
 $('#results').innerHTML='<div class="muted" style="margin:0 14px 9px">'+(q?found.length+' 项结果':'在当前包内搜索')+'</div>'+found.join('');
}
function topbar(){
 const left=$('.tablist')?.scrollLeft||0;
 const {c,u}=cur();
 $('#tabs').innerHTML='<div class="tablist">'+tabs.map(id=>'<div data-tab="'+id+'" title="'+esc(id==='home'?label(id):cur(id).u?.title||label(id))+'" data-a="go:'+id+'" class="tab '+(id===active?'active':'')+'">'+icon(id==='home'?'md':id[0]==='C'?'folder':unitIcon(cur(id).u),id[0]==='C'?'dir':'file')+'<span class="grow ellipsis">'+esc(label(id))+'</span>'+(id===active?'<span id="unsaved" '+(dirty?'':'hidden')+'>•</span>':'')+btn('closeTab:'+id,'close','','关闭标签')+'</div>').join('')+'</div><div class="tabactions">'+btn('themes','palette','<span class="themeName">'+themes[theme]+'</span>'+icon('down','sm'),'配色主题 ⇧⌘T','themeButton')+btn('save','save','保存','保存 ⌘S')+btn('export','export','','导出为 ZIP ⇧⌘E','zipButton')+btn('packmenu','dots','','更多操作')+'</div>';
 $('.tablist').scrollLeft=left;
 $('.tab.active')?.scrollIntoView({block:'nearest',inline:'nearest'});
 const chevron=icon('right','sm');
 $('#crumb').innerHTML=btn('go:home','',esc(p.name))+chevron+(c?btn('go:'+c.id,'folder',c.id+' · '+esc(c.name)):' 00-总览.md')+(u?chevron+btn('rename:'+u.id,unitIcon(u),u.id+'.md','修改标题'):'')+grow+(demo?'<span class="badge">示例包</span>'+btn('as','','另存为','','light'):'');
}
const modes=(isU)=>'<div class="switch">'+btn('edit',isU?'grid':'pen',isU?'板报':'编辑','',mode==='edit'?'active':'')+btn('preview',isU?'code':'eye',isU?'原文':'预览','',mode!=='edit'?'active':'')+'</div>';
function auto(t){
 const area=t.closest('.scroll'),y=area?.scrollTop||0;
 const inner=t.scrollTop;
 t.style.height='0px';t.style.height=(t.scrollHeight+2)+'px';
 if(area)area.scrollTop=y;
 if(inner)t.scrollTop=inner;
}
// Older WebKit versions lack field-sizing. Measure with the current theme's font.
const sizeTagNatively=CSS.supports('field-sizing','content');
const tagMeasure=sizeTagNatively?null:document.createElement('canvas').getContext('2d');
function tagFit(t){
 if(sizeTagNatively)return;
 const style=getComputedStyle(t);
 tagMeasure.font=style.fontWeight+' '+style.fontSize+' '+style.fontFamily;
 const width=tagMeasure.measureText(t.value||t.placeholder).width;
 t.style.width=Math.ceil(width+parseFloat(style.paddingLeft)+parseFloat(style.paddingRight)+2)+'px'
}
function fit(){ $('.grid')?.fitNotes?.() }
function fitFields(fields){
 const area=$('.scroll');
 if(!fields.length)return;
 const y=area.scrollTop, offsets=fields.map(t=>t.scrollTop);
 fields.forEach(t=>t.style.height='0px');
 const heights=fields.map(t=>t.scrollHeight+2);
 fields.forEach((t,i)=>t.style.height=heights[i]+'px');
 fields.forEach((t,i)=>{if(offsets[i])t.scrollTop=offsets[i]});
 area.scrollTop=y;
}
function pinChoices(i,index){
 const current=cur().u.cards[i].pins[index];
 return '<div class="pickerTitle">'+(current?'更改图钉类型':'扎图钉')+'</div>'+
  Model.pinTypes.map((type,k)=>btn('setPin:'+i+':'+k+':'+(index??'new'),'pin',
    type+grow+(type===current?.mark?icon('check','sm'):''),type,'pinChoice t'+k)).join('')
}
function renderPins(el,a,i,batch=false){
 const holder=el.querySelector('.pinList'),count=holder.childElementCount;
 holder.innerHTML=a.pins.map((row,j)=>{
  const tone='t'+Model.pinTypes.indexOf(row.mark);
  return '<div class="pinRow '+tone+'" data-pin="'+j+'">'+
   (row.at?btn('pinJump:'+i+':'+j,'',Grids.addr(row.at),'定位到表格单元格','anchorTag'):'')+
   btn('pinOptions:'+i+':'+j,'pin',row.mark,'更改图钉类型','pinLabel')+
   '<textarea rows="1" class="pinText" aria-label="'+row.mark+'图钉" spellcheck="false" placeholder="输入'+row.mark+'内容…"></textarea>'+
   btn('unpin:'+i+':'+j,'close','','移除图钉','pinRemove')+'</div>'
 }).join('');
 const fields=Array.from(holder.querySelectorAll('.pinText'));
 fields.forEach((t,j)=>{t.value=a.pins[j].text});
 if(!batch){
   fitFields(fields);
   if(count!==fields.length)el.parentElement.requestFit?.()
 }
 el.querySelector('.pinAdd').classList.toggle('hasPins',!!a.pins.length);
 el.querySelector('.qty').textContent=Grids.table(a)?'表格贴纸':noteCount(a)+' 字符';
}
function updatePins(i,j){
 const el=$('.note[data-idx="'+i+'"]');
 renderPins(el,cur().u.cards[i],i);
 el.querySelector('.tableMount')?.refreshMarks();
 if(j!==undefined){
   const field=el.querySelectorAll('.pinText')[j];
   field.focus({preventScroll:true});field.setSelectionRange(field.value.length,field.value.length);
   field.closest('.pinRow').scrollIntoView({block:'nearest'});
 }
}
function noteMarkup(a,i){
 return '<article class="note '+(Grids.table(a)?'tableNote ':'')+a.color+'" data-idx="'+i+'">'+
  '<div class="notehead"><span draggable="true" class="grip" title="拖动排序">'+icon('grip')+'</span>'+
  '<input class="tag" placeholder="添加标签" maxlength="80" value="'+esc(a.tag)+'">'+grow+
  btn('pinOptions:'+i,'pin','','扎图钉','mini pinAdd')+
  btn('focus:'+i,'expand','','专注编辑','mini')+btn('color:'+i,'','<span class="color"></span>','贴纸颜色','mini')+
  btn('cardmenu:'+i,'dots','','贴纸操作','mini')+'</div>'+
  (Grids.table(a)?'<div class="tableMount"></div>':'<textarea class="noteText" spellcheck="false" placeholder="在这里写下内容…"></textarea>')+
  '<div class="pinList"></div><div class="notefoot"><span class="mono">'+String(i+1).padStart(2,'0')+
  '</span>'+grow+'<span class="qty">'+noteCount(a)+' 字符</span></div></article>'
}
function renderUnit(c,u){
 const head='<div class="row head"><div class="grow"><div class="title editable ellipsis" data-a="rename:'+u.id+'" title="点击修改标题">'+esc(u.title)+'</div><div class="meta"><span class="mono">'+c.id+' / '+u.id+'</span><span class="dot">·</span>板报 · '+u.cards.length+' 张贴纸</div></div>'+modes(true)+btn('addCard','plus','文字贴纸','新建文字贴纸','outline')+btn('addTableCard','table','表格贴纸','新建表格贴纸','primary')+'</div>';
 if(mode==='preview')return head+'<pre class="raw">'+esc(Model.file(c,u))+'</pre>';
 return head+'<div class="grid">'+u.cards.map(noteMarkup).join('')+'<div class="addnote newPair">'+btn('addCard','plus','文字贴纸')+btn('addTableCard','table','表格贴纸')+'</div>'+'</div>';
}
function renderCategory(c){
 return '<div class="row head"><div class="grow"><div class="title editable ellipsis" data-a="rename:'+c.id+'">'+esc(c.name)+'</div><div class="meta">素材/'+c.id+'/　·　'+c.units.length+' 个单元</div></div>'+btn('item:'+c.id,'dots','','类别操作')+btn('addUnit:'+c.id,'plus','新建分文件','','primary')+'</div><label>类别说明 <span class="muted"> · 同步到总览目录</span><textarea class="catnote" placeholder="这个类别的素材应该如何使用？"></textarea></label><div class="muted">阅读顺序</div>'+c.units.map(u=>'<div class="listitem" data-a="go:'+u.id+'">'+icon(unitIcon(u),'file')+'<span class="mono">'+u.id+'</span><span class="ellipsis grow">'+esc(u.title)+'</span><span class="muted">'+(Model.isDocument(u)?'文稿':'板报 · '+u.cards.length+' 张贴纸')+'</span>'+btn('item:'+u.id,'dots','','分文件操作')+'</div>').join('');
}
let sheet=null;
function buttonsForText(short=false){
 const heads=[1,2,3].map(i=>btn('fmt:h'+i,'','H'+i,'标题 '+i+' · 再点一次还原','headingBtn')).join('');
 const tones=Writing.tones.map((t,i)=>btn('fmt:'+t,'','<i></i>'+t,(i===0?'蓝色加粗':'标记为'+t)+' · 再点一次取消','tone t'+i)).join('');
 return heads+sep+tones+sep+btn('links','link','跳转','选择内部跳转目标')+(short?'':btn('extra','dots','','必须、分隔线和清除格式'));
}
function setPressed(h,mark){
 for(const b of all('.tools [data-a^="fmt:"],#pop.float [data-a^="fmt:"],#pop.contextEdit [data-edit^="fmt:"]')){
   const type=(b.dataset.a||b.dataset.edit).slice(4);
   b.setAttribute('aria-pressed',String(type==='h'+h||type===mark));
 }
}
function openDestination(path){
 const [,cat,file]=path.split('/');
 act('jump:'+cat+':'+file.replace('.md',''))
}
// Keep the hint outside the editable region so selection and Markdown stay untouched.
const hideLinkHint=(()=>{
 const view=$('#view'),hint=$('#linkHint');
 let pending,anchor,line;
 function clear(){
   if(!anchor)return;
   clearTimeout(pending);
   anchor.removeAttribute('aria-describedby');
   anchor=null;hint.hidden=true
 }
 function show(){
   if(!anchor?.isConnected||!shade.hidden||!pop.hidden||Grids.focus())return clear();
   const path=anchor.dataset.url,[,cat,file]=path.split('/');
   const c=p.cats.find(item=>item.id===cat);
   const u=file&&c?.units.find(item=>item.id+'.md'===file);
   const name=file?u?.title:c?.name;
   hint.innerHTML=icon(file?(u?unitIcon(u):'file'):'folder')+'<div><strong>'+esc(name||'跳转目标已不存在')+'</strong><div class="mono">'+esc(path)+'</div></div>';
   hint.classList.toggle('missing',!name);
   hint.hidden=false;anchor.setAttribute('aria-describedby',hint.id);
   position()
 }
 function position(){
   const r=line,w=hint.offsetWidth,h=hint.offsetHeight;
   const center=(r.left+r.right)/2;
   const x=Math.max(10,Math.min(center-w/2,innerWidth-w-10));
   const above=r.bottom+10+h>$('#status').getBoundingClientRect().top;
   hint.classList.toggle('above',above);
   hint.style.left=x+'px';
   hint.style.top=Math.max(8,above?r.top-h-10:r.bottom+10)+'px';
   hint.style.setProperty('--tip',Math.max(14,Math.min(w-14,center-x))+'px')
 }
 function lineAt(y){
   return Array.from(anchor.getClientRects()).find(r=>y>=r.top&&y<=r.bottom)||anchor.getBoundingClientRect()
 }
 view.addEventListener('pointerover',e=>{
   const link=e.target.closest('.prose [data-url]');
   if(!link||e.buttons||e.pointerType==='touch'||!pop.hidden)return;
   clear();anchor=link;
   // A wrapped link may occupy several visual lines.
   line=lineAt(e.clientY);
   pending=setTimeout(show,230)
 });
 view.addEventListener('pointermove',e=>{
   if(anchor&&(e.clientY<line.top||e.clientY>line.bottom)){
     line=lineAt(e.clientY);
     if(!hint.hidden)position()
   }
 });
 view.addEventListener('pointerout',e=>{if(e.target===anchor)clear()});
 for(const event of ['pointerdown','keydown','scroll','input'])document.addEventListener(event,clear,true);
 window.addEventListener('blur',clear);
 window.addEventListener('resize',clear);
 return clear
})();
document.addEventListener('selectionchange',()=>{
 if(!sheet||!shade.hidden)return;
 const s=getSelection();
 if(!sheet.root.contains(s.anchorNode)||!sheet.root.contains(s.focusNode))return;
 sheet.readRange();sheet.indicate();
 if(s.isCollapsed&&pop.className==='float')hide()
});
function attachEditor(){
 Grids.attach();
 const preview=$('#readable');if(preview)preview.onclick=e=>{
   const path=e.target.closest('[data-url]')?.dataset.url;if(path)openDestination(path)
 };
}
function orderTree(source,target,where){
 const result=Model.reorder(p,source,target,where);
 if(!result)return;
 if(result.parent)folded.delete(result.parent);
 const previous=$('#side').scrollTop;
 touch();
 if(sheet&&mode==='edit'){
   if(result.oldPath)Grids.reposition(result);
   if(active==='home')$('.toc').outerHTML=tocMarkup();
   tree();topbar();
 }else render(true);
 $('#side').scrollTop=previous;
 $('.line[data-id="'+source+'"]')?.scrollIntoView({block:'nearest'});
 toast('阅读顺序已更新'+(result.oldPath?'，跳转已同步':'')+(Auto.active()?'':'　⌘S 保存'));
}
function tocMarkup(){
 return '<div class="toc"><div class="row"><h3>素材目录</h3><span class="muted">按文件树自动生成</span>'+grow+btn('addCat','newfolder','新建类别')+'</div>'+p.cats.map(c=>'<div class="tocline">'+btn('go:'+c.id,'folder','['+c.id+'] '+esc(c.name),'编辑类别说明','light')+'<span class="mono muted"> 素材/'+c.id+'/</span><div>'+c.units.map(u=>btn('go:'+u.id,unitIcon(u),u.id+' '+esc(u.title),'跳转分文件')).join(' → ')+'</div><div style="white-space:pre-wrap;overflow-wrap:anywhere">'+esc(c.note)+'</div></div>').join('')+'</div>';
}
function renderManuscript(c,u){
 const heading=u?'<div class="manuscriptTitle"'+(mode==='edit'?' data-a="rename:'+u.id+'" title="点击修改标题"':'')+'>'+esc(u.title)+'</div>':'';
 const toc=u?'':tocMarkup();
 const styles='<div class="switch">'+btn('edit','pen','编辑','可视化编辑',mode==='edit'?'active':'')+btn('preview','eye','预览','预览与跳转',mode==='preview'?'active':'')+btn('raw','code','原文','查看保存的 Markdown',mode==='raw'?'active':'')+'</div>';
 const tools=mode==='edit'?buttonsForText()+btn('insertTable','table','表格','在光标处插入表格'):mode==='preview'?'<span class="muted">点击文中的链接即可跳转</span>':'<span class="muted">'+label(active)+' · 只读</span>';
 const doc=mode==='raw'?'<pre class="raw editor">'+esc(u?Model.file(c,u):p.intro+'\n\n'+Model.toc(p)+'\n')+'</pre>':'<div class="editor paper">'+heading+'<div '+(mode==='preview'?'id="readable"':'')+'>'+Grids.split(u||p)+'</div>'+toc+'</div>';
 return '<div class="tools richTools">'+tools+grow+styles+'</div><div class="scroll '+(mode==='raw'?'sourcePage':'paperPage')+'">'+doc+'</div>';
}
// Separate changes to the column plan from local changes to a card's height.
// No nodes are reordered or remounted while typing, scrolling or resizing.
let cardSizes;
function fitBoard(){
 cardSizes?.disconnect();cardSizes=null;
 const board=$('.grid');
 if(!board)return;
 const notes=Array.from(board.children),index=new Map(notes.map((n,i)=>[n,i]));
 let heights,columns,gap,spans,frame;
 const positions=[];
 function arrange(first){
   BoardLayout.place(spans,heights,columns,gap,positions,first);
   for(let i=first;i<notes.length;i++){
     const note=notes[i],{left,top}=positions[i];
     if(note.lane!==left){note.lane=left;note.style.gridColumnStart=left+1}
     if(note.boardTop!==top){note.boardTop=top;note.style.marginTop=top+'px'}
   }
 }
 board.fitNotes=()=>{
   cancelAnimationFrame(frame);
   if(!board.isConnected)return;
   const area=board.closest('.scroll'),scrollTop=area.scrollTop;
   const style=getComputedStyle(board);
   const width=parseFloat(style.width)-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight);
   gap=parseFloat(style.columnGap);
   columns=Math.max(1,Math.floor((width+gap)/(parseFloat(style.getPropertyValue('--track'))+gap)));
   const track=(width+gap)/columns-gap;
   const sizes=notes.map(n=>n.tableSize||{});
   spans=BoardLayout.spans(sizes,columns,track,gap);
   board.style.setProperty('--columns',columns);
   board.classList.add('fitted');
   notes.forEach((note,i)=>{
     if(note.lane==null||note.lane+spans[i]>columns){
       note.style.gridColumnStart=1;note.lane=0
     }
     note.style.gridColumnEnd='span '+spans[i];
     note.classList.remove('spread')
   });
   if(!sizeTagNatively)all('.notehead .tag').forEach(tagFit);
   fitFields(all('.note .noteText,.note .pinText'));
   heights=notes.map(n=>Math.ceil(n.getBoundingClientRect().height));
   if(columns>1&&board.querySelector('.tableNote')){
     const wider=BoardLayout.expand(sizes,spans,heights,columns,gap);
     const changed=[];
     notes.forEach((note,i)=>{
       if(wider[i]===spans[i])return;
       note.style.gridColumnEnd='span '+wider[i];
       if(note.lane+wider[i]>columns){note.style.gridColumnStart=1;note.lane=0}
       note.classList.toggle('spread',!note.tableSize);
       changed.push(i)
     });
     if(changed.length){
       spans=wider;
       fitFields(changed.flatMap(i=>Array.from(notes[i].querySelectorAll('.noteText,.pinText'))));
       for(const i of changed)heights[i]=Math.ceil(notes[i].getBoundingClientRect().height)
     }
   }
   arrange(0);
   if(scrollTop)area.scrollTop=scrollTop
 };
 board.requestFit=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(board.fitNotes)};
 board.fitNotes();
 cardSizes=new ResizeObserver(entries=>{
   let first=notes.length;
   for(const item of entries){
     const i=index.get(item.target),height=Math.ceil(item.borderBoxSize[0].blockSize);
     if(height!==heights[i]){heights[i]=height;first=Math.min(first,i)}
   }
   if(first<notes.length)arrange(first)
 });
 for(const note of notes)cardSizes.observe(note)
}
function render(keep=false){
 const old=keep?$('.scroll')?.scrollTop:scroll[active]||0;
 hide();tree();topbar();status();const {c,u}=cur();
 try{$('#view').innerHTML=active==='home'||Model.isDocument(u)?renderManuscript(c,u):'<div class="scroll"><div class="pad">'+(u?renderUnit(c,u):renderCategory(c))+'</div></div>'}
 catch(e){mode='edit';toast(e.message);return render()}
 attachEditor();
 if($('.catnote'))$('.catnote').value=c.note;
 all('.note').forEach((el,i)=>{if(Grids.table(u.cards[i]))Grids.mount(el.querySelector('.tableMount'),u.cards[i],i);else el.querySelector('.noteText').value=u.cards[i].text;renderPins(el,u.cards[i],i,true)});
 fitBoard();$('.scroll').scrollTop=old||0;$('.scroll').onscroll=hide;
}
function go(id){
 if(id!=='home'&&!cur(id).c)return toast('跳转目标已不存在。');
 Session.remember();
 if(!tabs.includes(id))tabs.push(id);
 active=id;mode='edit';if(cur().c)folded.delete(cur().c.id);
 render();Session.restore();$('.line.active')?.scrollIntoView({block:'nearest'});
}


function mutate(fn){fn();touch();render(true)}
function move(list,i,delta){const j=i+delta;if(j>=0&&j<list.length)mutate(()=>list.splice(j,0,list.splice(i,1)[0]))}
function startPage(names=[]){
 welcome=true;document.body.classList.add('landing');
 Auto.bind(false);Session.clear();sheet=null;p=Model.blank('');active='home';tabs=[];scroll={};demo=disk=dirty=false;
 for(const id of ['rail','side','sidefoot','tabs','crumb','view','status'])$('#'+id).replaceChildren();
 status();hide();
 const recent=names.slice(0,5).map((name,i)=>btn('recent:'+i,'box','<span class="ellipsis grow">'+esc(name)+'</span>',name)).join('');
 $('#start').innerHTML='<div class="startPanel"><h1>'+icon('stack')+'Skimold</h1><div class="startColumns"><div><h2>开始</h2>'+
  btn('new','plus','新建包<span>⇧⌘N</span>','新建包')+btn('open','open','打开包库<span>⌘O</span>','打开包库')+
  btn('importZIP','import','导入 ZIP<span>⇧⌘I</span>','导入 ZIP')+btn('external','folder','打开外部文件夹<span>⇧⌘O</span>','打开外部文件夹')+
  btn('sample','book','查看示例','','sampleLink')+btn('tablesDemo','table','体验表格与图钉','','sampleLink')+'</div><div><h2>最近保存</h2>'+
  (recent||'<p class="muted">新建或导入的工作包会显示在这里。</p>')+'</div></div></div>';
 recentNames=names.slice(0,5);
}
let recentNames=[];
function reset(data,isDisk,edit=false,inLibrary=false,view=null){
 welcome=false;document.body.classList.remove('landing');$('#start').replaceChildren();recentNames=[];
 Auto.bind(inLibrary);
 needsGuide=false;p=data;disk=isDisk;demo=false;dirty=edit;active='home';tabs=['home'];rev++;folded.clear();scroll={};panel='files';mode='edit';q='';$('#workspace').classList.remove('fold');
 Session.prepare(view);render();if(view)Session.restore(view);
}
let libraryNames=[],libraryQuery='',libraryReturn=false;
function requestLibrary(resetQuery=false){
 if(resetQuery)libraryQuery='';
 libraryReturn=false;busy=true;native('library');
}
function closeLibraryAction(){
 native('discardImport');dismiss();requestLibrary();
}
function importZIP(){
 libraryReturn=false;
 modal('导入 ZIP','<p>正在检查工作包格式…</p>','');
 dialog.querySelector('button[type=submit]').hidden=true;
 busy=true;native('importZIP');
}
function proposedName(name,suffix){
 const used=s=>libraryNames.some(n=>n.localeCompare(s,undefined,{sensitivity:'accent'})===0);
 const base=[...name].slice(0,90);
 let count=1;
 for(;;){
   const ending=suffix+(count===1?'':' '+count);
   while(base.length&&([...base,...ending].length>90||new TextEncoder().encode(base.join('')+ending).length>200))base.pop();
   const proposed=base.join('')+ending;
   if(!used(proposed))return proposed;
   count++;
 }
}
function packageAction(op,name,upgraded=false){
 libraryReturn=true;
 if(op==='trashPackage'){
   confirmBox('删除工作包？','将「'+name+'」和其中的全部文件移到 Mac 废纸篓。确认删除吗？',()=>{
     libraryReturn=false;busy=true;native(op,{name,confirmed:true});
   },'移到废纸篓');
   // Keep the initial keyboard focus on Cancel.
   dialog.querySelector('[data-a="cancel"]').focus();
   const confirm=dialog.querySelector('button[type=submit]');
   confirm.setAttribute('aria-label','确认删除并移到废纸篓');
   return
 }
 const rename=op==='renamePackage',importing=op==='commitImport';
 const proposed=rename?name:proposedName(name,importing?'':' 副本');
 const title=rename?'重命名工作包':importing?'导入到本机包库':'复制工作包';
 const hint=rename?'只修改包名，保留正文和所有文件。':importing?
   (upgraded?'旧版格式校验通过。导入时自动升级为新版，原 ZIP 和已有工作包保持不变。':'格式校验通过。确认包名后导入，已有工作包将保留。'):'复制「'+name+'」最近保存的版本，副本独立编辑。';
 ask(title,proposed,value=>{
   libraryReturn=false;busy=true;
   native(op,importing?{name:value}:{name,newName:value});
 },hint,rename?'重命名':importing?'导入':'复制');
 const input=dialog.querySelector('input[name=value]');
 input.oninput=()=>{
   const value=input.value.trim();
   const duplicate=libraryNames.includes(value)&&!(rename&&value===name);
   input.setCustomValidity(duplicate?'已有同名工作包，请换一个名称。':'');
 };
}
function showLibrary(names){
 if(welcome)startPage(names);
 libraryNames=names;libraryReturn=false;
 const rows=names.map((name,i)=>'<div class="libraryRow">'+
   btn('choose:'+i,'box','<span class="grow ellipsis">'+esc(name)+'</span>',name,'libraryItem')+
   btn('renamePackage:'+i,'pen','','重命名','libraryTool')+
   btn('duplicatePackage:'+i,'copy','','复制','libraryTool')+
   btn('trashPackage:'+i,'trash','','删除','libraryTool trashPackage')+'</div>').join('');
 modal('本机包库','<div class="libraryLabel">'+names.length+' 个包'+grow+btn('importZIP','import','导入 ZIP','导入 ZIP ⇧⌘I','importZipIcon')+'</div>'+
   (names.length?'<input type="search" id="filterPackages" class="field" placeholder="搜索包名" autocomplete="off">':'')+
   '<div class="libraryList">'+rows+'</div><p class="libraryEmpty" '+(names.length?'hidden':'')+'>'+(names.length?'没有匹配的工作包。':'这里还没有工作包。可以新建或导入 ZIP。')+'</p>',
   '关闭');
 for(const b of all('.libraryTool'))b.setAttribute('aria-label',b.title+' '+names[Number(b.dataset.a.split(':')[1])]);
 const field=$('#filterPackages');
 if(field){
   field.value=libraryQuery;
   field.oninput=()=>{
     libraryQuery=field.value;
     const query=libraryQuery.trim().toLocaleLowerCase();
     all('.libraryItem').forEach((el,i)=>el.parentElement.hidden=el.hidden=!names[i].toLocaleLowerCase().includes(query));
     $('.libraryEmpty').hidden=!!$('.libraryItem:not([hidden])');
   };
   field.oninput();
   field.onkeydown=e=>{
     if(e.key==='Enter'&&!e.isComposing){e.preventDefault();$('.libraryItem:not([hidden])')?.click()}
   }
 }
 dialog.querySelector('.row').insertAdjacentHTML('afterbegin',btn('external','folder','打开外部文件夹…','','externalBtn')+grow);
}
function persist(isNew,name=p.name,other=null,exporting=false){
 try{
  if(busy)return;
  const target=other||p,files=Model.forDisk(target);Model.unpack(name,files);
  if(!window.webkit?.messageHandlers?.disk)return toast('请在 Skimold Mac 应用中保存。');
  if(exporting){busy=true;native('export',{name,files});return}
  busy=true;pending=other;idxSave=rev;native(isNew?'create':'save',{name,files})
 }catch(e){toast(e.message)}
}
window.nativeEvent=data=>{
 if(data.flushOnBlur||data.flushOnClose||['save','export','as'].includes(data.cmd))Grids.flush();
 if(data.cmd&&Grids.focus()&&shade.hidden){
   if(data.cmd==='undo'||data.cmd==='redo')Grids.activeStudio().undo(data.cmd==='redo');
   else if(['save','export','as'].includes(data.cmd))act(data.cmd);
   return
 }
 if(data.startPackages){busy=false;startPage(data.startPackages);if(data.unavailable)toast('上次的工作包不可用，请重新选择。');return}
 if(data.recoveryOffer){busy=false;startPage()}
 if(Auto.handle(data))return;
 if(data.zoom){
  zoom=data.zoom;const b=$('.zoomLevel');
  if(b){b.hidden=zoom===100;b.textContent=zoom+'%'}
  return
 }
 if(data.cmd){
  if(data.cmd==='importZIP'&&!busy&&$('.libraryList')){importZIP();return}
  if(data.cmd==='undo'||data.cmd==='redo'){if(document.activeElement?.closest('.tableMount')?.undoTable(data.cmd==='redo'))return;if(sheet&&document.activeElement===sheet.root)sheet.undo(data.cmd==='redo');else document.execCommand(data.cmd);return}
  if(['save','export'].includes(data.cmd)&&!shade.hidden&&$('.longtext'))dialog.querySelector('button[type=submit]').click();
  if(shade.hidden&&!busy)act(data.cmd);return
 }
 busy=false;
 if(data.importName){libraryNames=data.names;packageAction('commitImport',data.importName,data.upgraded);return}
 if(data.importCancel){dismiss();requestLibrary();return}
 if(data.libraryError){
   libraryReturn=false;
   native('discardImport');
   modal(data.rejected?'无法导入这个 ZIP':'操作未完成','<p>'+esc(data.libraryError)+'</p>','返回包库',()=>requestLibrary());
   dialog.querySelector('[data-a="cancel"]').remove();
   dialog.querySelector('button[type=submit]').focus();
   return
 }
 if(data.managed){
   if(data.closedCurrent)startPage();
   if(data.renamedCurrent){p.name=data.name;status();tree();topbar()}
   toast(data.managed);requestLibrary(true);return
 }
 if(data.cancel){pending=null;return}
 if(data.error){pending=null;modal('操作未完成','<p>'+esc(data.error)+'</p>','知道了');return}
 if(data.packages){showLibrary(data.packages);return}
 if(data.exported){toast('已导出 '+data.exported+(dirty&&!Auto.active()?'　当前编辑仍需 ⌘S 保存':''));return}
 if(data.opened){
  try{let {p:dataP,legacy,hasGuide,upgradedOverview}=Model.unpack(data.name,data.opened);
   if(legacy&&data.session)throw Error('上次的包格式已变化，请手动打开。');
   reset(dataP,!legacy,legacy,data.inLibrary&&!legacy,data.session);native(legacy?'reset':'accept');
   needsGuide=!hasGuide||!!upgradedOverview;
   if(data.upgraded)toast('旧版工作包已升级，原版已备份。');
   else if(upgradedOverview)toast('已按新版格式打开。⌘S 保存升级，⇧⌘S 另存副本。');
   else if(!data.session)toast(legacy?'旧格式已作为副本打开，请另存为新包。':'已打开 '+p.name)
  }catch(e){if(data.session){native('reset');startPage();requestLibrary(true);toast('无法恢复上次的工作包，请重新选择。');return}modal('无法打开这个包','<p>'+esc(e.message)+'</p>','知道了')}
 }
 if(data.saved){
  needsGuide=false;
  if(pending){reset(pending,true,false,data.inLibrary);pending=null}
  else{disk=true;demo=false;p.name=data.name;dirty=idxSave!==rev;Auto.bind(data.inLibrary);if(dirty)Auto.changed();status();tree();topbar()}
  toast('已保存到 '+p.name)
 }
};
function applyFormat(type,url){if(sheet)sheet.format(type,url)}
function act(a,el,flushed=false){
 if(document.activeElement?.closest('.tableMount'))Grids.flush();
 const [op,id,z]=a.split(':'),{c,u}=cur(),o=cur(id),i=Number(id);
 const rect=el?.closest('#pop')?pop.getBoundingClientRect():el?.getBoundingClientRect();
 const menu=html=>showPop({getBoundingClientRect:()=>rect},html);
 hide();
 if(welcome&&['save','as','export','closeTab','addCat','addUnit','search','toggle','preview','reveal'].includes(op))return;
 if(!flushed&&Auto.active()&&dirty&&['open','new','external','choose','export','importZIP','save','as'].includes(op)&&!(op==='as'&&Auto.failed())){
   Auto.before(()=>{if(op!=='save')act(a,el,true)});
   return
 }
 switch(op){
 case 'discardDraft':confirmBox('丢弃恢复草稿？','这份未保存的草稿将无法恢复。原工作包不受影响。',()=>{busy=true;native('discardDraft')},'确认丢弃');break;
 case 'zoomReset':native('zoomReset');break;
 case 'themes':menu(themePicker());break;
 case 'theme':changeTheme(id);break;
 case 'toggleTheme':changeTheme(Object.keys(themes)[(Object.keys(themes).indexOf(theme)+1)%Object.keys(themes).length]);break;
 case 'cancel':if(libraryReturn){closeLibraryAction();break}if($('.longtext')&&$('.longtext').value!==$('.longtext').defaultValue){if(el.dataset.armed!=='1'){el.dataset.armed='1';el.textContent='确认放弃';return}}dismiss();break;
 case 'new':guard(()=>ask('新建包','',n=>persist(true,n,Model.blank(n)),'创建后自动放入本机包库。','创建'));break;
 case 'open':requestLibrary(true);break;
 case 'recent':if(welcome&&recentNames[i]){busy=true;native('open',{name:recentNames[i]})}break;
 case 'tablesDemo':if(welcome)Grids.sample();break;
 case 'sample':if(welcome){reset(Model.demo(),false);demo=true;tabs.push('U001');folded=new Set(['C02','C03']);render()}break;
 case 'importZIP':importZIP();break;
 case 'choose':{
   const name=libraryNames[i];dismiss();guard(()=>{busy=true;native('open',{name})});break
 }
 case 'renamePackage':case 'duplicatePackage':case 'trashPackage':packageAction(op,libraryNames[i]);break;
 case 'external':{
   const browse=()=>{busy=true;native('external')};
   if(!shade.hidden)dismiss();guard(browse);
   break
 }
 case 'export':persist(false,p.name,null,true);break;
 case 'as':ask('另存为新包',p.name+(disk?' 副本':''),n=>persist(true,n),'副本将放入本机包库，原包会保留。','另存');break;
 case 'save':if(!disk)act('as');else if(!dirty&&!needsGuide)toast('未做修改，当前已保存。');else persist(false);break;
 case 'reveal':native('reveal');break;
 case 'packmenu':menu(btn('new','plus','新建包…')+btn('open','open','打开包…')+btn('save','save','保存　⌘S')+btn('as','copy','另存为新包…')+btn('export','export','导出为 ZIP…　⇧⌘E')+(disk?btn('reveal','folder','在访达中显示'):'')+'<hr>'+btn('help','help','使用说明'));break;
 case 'files':case 'search':panel=op;$('#workspace').classList.remove('fold');tree();fit();if(op==='search')$('#query').focus();break;
 case 'toggle':$('#workspace').classList.toggle('fold');tree();fit();break;
 case 'fold':if(folded.has(id))folded.delete(id);else folded.add(id);tree();break;
 case 'collapse':folded=folded.size?new Set():new Set(p.cats.map(x=>x.id));tree();break;
 case 'go':go(id);break;
 case 'jump':if(z&&cur(z).c?.id!==id)return toast('目标已失效，请重新指定。');go(z||id);break;
 case 'closeTab':{
  const target=id||active,at=tabs.indexOf(target);
  if(tabs.length===1){if(active!=='home')tabs=['home'];go('home');break}
  tabs.splice(at,1);if(active===target)go(tabs[Math.min(at,tabs.length-1)]);else topbar();break
 }
 case 'addCat':ask('新建类别','',v=>{const cat=Model.category(p,v);touch();panel='files';go(cat.id);$('.catnote').focus()},'自动分配类别编号，并在总览中添加对应目录。','创建');break;
 case 'addUnit':{
   const opts='<div class="categoryPicker"><span id="categoryTitle">所属类别</span>'+
     '<button type="button" role="combobox" aria-labelledby="categoryTitle" aria-haspopup="listbox" aria-controls="categoryOptions" aria-expanded="false" class="field"></button>'+
     '<div id="categoryOptions" role="listbox" aria-labelledby="categoryTitle" hidden></div></div>';
   const choice=(kind,image,title,detail)=>'<label><input type="radio" name="kind" value="'+kind+'" '+(kind==='board'?'checked':'')+'>'+
     '<span><strong>'+icon(image)+title+grow+icon('check','sm')+'</strong><small>'+detail+'</small></span></label>';
   const kinds='<fieldset class="unitKinds"><legend>文件类型</legend>'+
     choice('board','grid','板报','排列文字和表格贴纸')+choice('document','file','文稿','连续写作，穿插表格')+'</fieldset>';
   const folder=p.cats.length?opts:'<label>第一个类别<input class="field" name="catName" value="基础素材" required></label>';
   modal('新建分文件','<input class="field unitName" name="value" aria-label="分文件标题" placeholder="分文件标题" maxlength="90" autocomplete="off" required>'+folder+kinds,'创建',f=>{
     const title=f.get('value').trim();
     if(!title)return toast('请填写分文件标题。');
     const target=p.cats.length?cur(f.get('cat')).c:Model.category(p,f.get('catName').trim()||'基础素材');
     const x=f.get('kind')==='document'?Model.manuscript(p,target,title):Model.unit(p,target,title);
     touch();panel='files';go(x.id);
     if(Model.isDocument(x))sheet.place([0,0]);else $('.tag').focus()
   });
   if(p.cats.length)categoryPicker(id||c?.id);
   break;
 }
 case 'rename':ask(o.u?'修改分文件标题':'修改类别名称',o.u?o.u.title:o.c.name,v=>mutate(()=>o.u?o.u.title=v:o.c.name=v),'编号与文件路径保持不变。');break;
 case 'item':menu(btn('rename:'+id,'pen','重命名')+btn('order:'+id+':-1','up','上移')+btn('order:'+id+':1','lower','下移')+'<hr>'+btn('remove:'+id,'trash','移除…'));break;
 case 'order':{const list=o.u?o.c.units:p.cats;const next=list[list.indexOf(o.u||o.c)+Number(z)];if(next)orderTree(id,next.id,+z<0?"before":"after");break}
 case 'remove':{
  if(!o.u&&o.c.units.length)return toast('请先移除该类别里的分文件。');
  confirmBox('移除 '+id+'？',(Auto.active()?'移除会自动保存，':'保存后此项将从包中删除，')+'正文中的旧跳转也会失效。',()=>{
   const list=o.u?o.c.units:p.cats;list.splice(list.indexOf(o.u||o.c),1);tabs=tabs.filter(t=>t!==id);touch();go(active===id?(o.u?o.c.id:'home'):active)
  },'移除');break
 }
 case 'insertTable':Grids.insert(false);break;
 case 'customTable':Grids.insert(u?.kind==='board',true);break;
 case 'addTableCard':Grids.insert(true);break;
 case 'pinJump':$('.note[data-idx="'+i+'"] .tableMount').anchor(u.cards[i].pins[+z].at);break;
 case 'addCard':mode='edit';mutate(()=>u.cards.push(Model.card('','',Model.palette[u.cards.length%6])));all('.tag').at(-1).focus();all('.note').at(-1).scrollIntoView({block:'nearest'});break;
 case 'pinOptions':if(z===undefined&&Grids.table(u.cards[i]))$('.note[data-idx="'+i+'"] .tableMount').pinSelected();else menu(pinChoices(i,z));break;
 case 'setPin':{
   const pins=u.cards[i].pins,kind=Model.pinTypes[+z],target=a.split(':')[3];
   let j=target==='new'?pins.findIndex(r=>!r.text.trim()):Number(target);
   if(j<0){j=pins.length;pins.push(Model.pin(kind))}
   else if(pins[j].mark!==kind){
      pins[j].mark=kind;
      if(pins[j].text.trim())touch();
   }
   updatePins(i,j);break
 }
 case 'unpin':{
   const row=u.cards[i].pins[+z];
   const remove=()=>{u.cards[i].pins.splice(+z,1);if(row.text.trim())touch();updatePins(i)};
   if(row.text.trim())confirmBox('移除这条'+row.mark+'图钉？','仅移除这条图钉，贴纸正文和其他图钉都会保留。',remove,'移除');
   else remove();
   break
 }
 case 'focus':{
   const note=u.cards[i];
   if(Grids.table(note)){$('.note[data-idx="'+i+'"] .tableMount').openTable();break}
   modal(note.tag||'编辑贴纸','<div class="muted">'+c.id+' / '+u.id+'　·　第 '+(i+1)+' 张贴纸</div><textarea class="longtext" name="draft" spellcheck="false"></textarea>','完成',f=>mutate(()=>note.text=f.get('draft')));
   const field=$('.longtext');field.dataset.card=i;field.defaultValue=note.text;
   if(Auto.active()){
     dialog.querySelector('[data-a="cancel"]').remove();
     field.oninput=()=>{if(note.text!==field.value){note.text=field.value;touch()}};
     boxOK=f=>{
       if(note.text!==f.get('draft')){note.text=f.get('draft');touch()}
       render(true)
     };
   }
   field.focus();break
 }
 case 'color':menu(Model.palette.map((color,j)=>btn('tint:'+i+':'+color,'','',['蓝色','薄荷','琥珀','藤紫','玫红','灰色'][j],'swatch '+color)).join(''));break;
 case 'tint':mutate(()=>u.cards[i].color=z);break;
 case 'cardmenu':menu(btn('customTable','table','新建自定义表格…')+btn('copyCard:'+i,'copy','复制贴纸')+btn('move:'+i+':-1','up','向前移动')+btn('move:'+i+':1','lower','向后移动')+'<hr>'+btn('delete:'+i,'trash','删除贴纸…'));break;
 case 'move':move(u.cards,i,+z);break;
 case 'copyCard':mutate(()=>u.cards.splice(i+1,0,{...u.cards[i],pins:u.cards[i].pins.map(row=>row.at?{...row,at:row.at.slice()}:{...row})}));break;
 case 'delete':confirmBox('删除贴纸？','这张贴纸的标签、正文和图钉都将移除。',()=>mutate(()=>{u.cards.splice(i,1);if(!u.cards.length)u.cards.push(Model.card())}),'删除');break;
 case 'edit':if(mode!=='edit'){mode='edit';render()}break;
 case 'raw':mode='raw';render();break;
 case 'preview':if(!u&&active!=='home')return;mode=mode==='preview'?'edit':'preview';render();break;
 case 'fmt':applyFormat(id);break;
 case 'extra':menu(btn('customTable','table','自定义表格…')+btn('fmt:必须','','标记为必须')+btn('fmt:rule','','插入分隔线')+btn('fmt:','','清除文字标记')+btn('unlink','','取消跳转'));break;
 case 'unlink':if(sheet?.inside())applyFormat('link','');else toast('请选中要取消跳转的文字。');break;
 case 'links':linkPicker();break;
 case 'help':modal('Skimold · 文稿与板报','<p>00-总览固定为文稿，只有总览会自动生成全包目录。类别内新建分文件时可选文稿或板报。文稿可直接排版、添加跳转，在光标处插入表格。板报可新建文字或表格贴纸。选择单元格后点「钉在格上」，点击图钉前的坐标可返回原格。选中格子后用表格上方的 ＋／− 增删行列，右键可向上或向左插入。拖动列名右边缘调宽，双击自动适应。从格内空白处拖选多个格子，⌘C 拷贝、⌘X 剪切，点目标区域的左上格后按 ⌘V 粘贴。Delete 清空内容，⌘Z 撤销。右键单元格可以扎图钉。</p><p>⇧⌘N　新建包　　⌘O　打开包<br>⇧⌘E　导出为 ZIP　⇧⌘I　导入 ZIP<br>⇧⌘O　打开外部文件夹<br>⌘N　新建分文件　⌘S　保存<br>⌘F　包内搜索　　⌘B　切换侧栏<br>⇧⌘T　切换配色主题<br>⌘+ / ⌘−　缩放界面　⌘0　还原</p><p>拖动侧栏右边界调整宽度，双击还原。顶部标签只改变显示顺序。拖动左侧类别或分文件会更新阅读顺序。拖到类别名上可移入该类别。</p><p>光标放入一行，点 H1、H2、H3 切换标题。选中文字点颜色标记，再点一次取消。原文可核对 Markdown。点击类别编辑说明，点分文件标题改名。拖动贴纸左上角手柄可排序。点右上角图钉，在正文下方补充强调、禁止、注意或建议。点图钉名称可换类型。</p><p>新建和另存的包保存在本机包库，按 ⌘O 查找。包库工作包会自动保存，正常退出后可从上次的标签和编辑位置继续。外部文件仍需 ⌘S 保存。仅异常中断后可恢复未保存草稿。请妥善保管未加密的 ZIP。</p>','知道了');break;
 }
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-a]');if(!b||busy)return;
 if(!shade.hidden&&!dialog.contains(b))return;act(b.dataset.a,b)
});
document.addEventListener('mousedown',e=>{
 if(e.target.closest('#pop.contextEdit')){e.preventDefault();return}
 if(!pop.hidden&&pop.classList.contains('contextEdit'))hide();
 if(e.target.closest('.tools button,#pop button,.themeButton')){e.preventDefault();return}
 if(!pop.contains(e.target))hide();
});
// WebKit can select a word between secondary press and contextmenu. Only
// expose mark and link actions for a selection the author made beforehand.
let contextRange=null;
document.addEventListener('pointerdown',e=>{
 // Cell drag selection cancels pointerdown, so WebKit may skip mousedown.
 if(e.button===0&&!pop.hidden&&!e.composedPath().includes(pop))hideEditMenu();
 contextRange=null;
 if(e.button!==2&&!e.ctrlKey)return;
 const root=e.target.closest('.segment[contenteditable]');
 if(!root)return;
 const s=getSelection(),r=s.rangeCount&&s.getRangeAt(0);
 contextRange={root,range:r&&root.contains(r.commonAncestorContainer)?r.cloneRange():null}
},true);
document.addEventListener('contextmenu',e=>{
 if(e.defaultPrevented)return;
 const t=e.composedPath()[0],root=t.closest('.segment[contenteditable]');
 if(root){
   const writer=Grids.writer(+root.dataset.part),sel=getSelection();
   const range=contextRange?.root===root?contextRange.range:sel.rangeCount&&sel.getRangeAt(0);
   contextRange=null;
   const keep=range&&root.contains(range.commonAncestorContainer)&&!range.collapsed&&
     Array.from(range.getClientRects()).some(b=>e.clientX>=b.left&&e.clientX<=b.right&&e.clientY>=b.top&&e.clientY<=b.bottom);
   const caret=keep?range:document.caretRangeFromPoint(e.clientX,e.clientY);
   if(caret&&root.contains(caret.startContainer)){
     root.focus({preventScroll:true});sel.removeAllRanges();sel.addRange(caret)
   }else writer.place([0,0]);
   sheet=writer;writer.readRange();
   editMenu(e,{writer,copy:writer.inside(),cut:writer.inside()});return
 }
 if(t.matches('input:not([type]),input[type=text],input[type=search],textarea')){
   t.focus({preventScroll:true});
   const selected=t.selectionEnd>t.selectionStart;
   const card=t.matches('.noteText')?t.closest('.note').dataset.idx:t.dataset.card;
   const pin=card===undefined?null:rect=>{
     if(t.matches('.longtext'))dialog.requestSubmit();
     showPop({getBoundingClientRect:()=>({top:rect.top,left:rect.left,bottom:rect.top})},pinChoices(+card))
   };
   editMenu(e,{copy:selected,cut:selected&&!t.readOnly,paste:!t.readOnly,pin});return
 }
 const line=e.target.closest('.line[data-id]');if(!line||line.dataset.id==='home')return;e.preventDefault();act('item:'+line.dataset.id,line)
});
function hideEditMenu(){if(!pop.hidden&&pop.classList.contains('contextEdit'))hide()}
window.addEventListener('blur',hideEditMenu);
window.addEventListener('resize',hideEditMenu);
document.addEventListener('scroll',e=>{if(!pop.contains(e.target))hideEditMenu()},true);
document.addEventListener('keydown',e=>{
 if(pop.hidden||!pop.classList.contains('contextEdit'))return;
 hide();
 if(e.key==='Escape'){e.preventDefault();e.stopPropagation()}
},true);
document.addEventListener('input',e=>{
 const t=e.target;if(t.closest(".tableMount"))return;if(dialog.contains(t)){if(t.matches('.longtext')&&!Auto.active())native('status',{dirty:true,name:p.name});return}
 if(t.id==='query'){q=t.value;searchResults();return}
 if(t.classList.contains('catnote'))cur().c.note=t.value;
 else if(t.closest('.note')){
  const n=t.closest('.note'),a=cur().u.cards[+n.dataset.idx];
  if(t.matches('.tag')){a.tag=t.value;tagFit(t)}
  else{
    if(t.matches('.pinText')){
      const val=t.value.replace(/[\r\n\u2028\u2029]+/g,' ');
      if(t.value!==val){const caret=t.selectionStart;t.value=val;t.setSelectionRange(caret,caret)}
      a.pins[+t.closest('.pinRow').dataset.pin].text=val;n.querySelector('.tableMount')?.clearTableHistory();
    }else a.text=t.value;
    auto(t);n.querySelector('.qty').textContent=Grids.table(a)?'表格贴纸':noteCount(a)+' 字符';
  }
 }else return;
 touch()
});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'){if(busy)return;if(Grids.focus()&&shade.hidden)return;if(libraryReturn){closeLibraryAction();return}if(!shade.hidden){if($('.longtext'))dialog.querySelector('button[type=submit]').click();else dismiss()}else hide();return}
 if(!shade.hidden)return;
 if(e.key==='Enter'&&!e.isComposing&&e.target.matches('.pinText')){
   e.preventDefault();e.target.blur();return
 }
 if(e.key==='Enter'&&!e.isComposing&&e.target.matches('.tag')){e.preventDefault();e.target.closest('.note').querySelector('.noteText,.gridCell')?.focus()}
});
document.addEventListener('mouseup',e=>{
 if(e.button!==0||e.ctrlKey||!sheet||!sheet.root.contains(e.target))return;
 const r=sheet.readRange();
 if(sheet.inside()){
   const rect=getSelection().getRangeAt(0).getBoundingClientRect();
   if(rect.bottom-rect.top>125)return;
   const y=rect.top<$('.richTools').getBoundingClientRect().bottom+60?rect.bottom+60:rect.top;
   showPop(sheet.root,buttonsForText(true),{left:rect.left+rect.width/2-225,top:y,bottom:y});
   sheet.indicate();
 }
});
document.addEventListener('dragstart',e=>{
 if(!e.target.matches('.grip')){e.preventDefault();return}
 const n=e.target.closest('.note');drag=+n.dataset.idx;e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',String(drag));n.classList.add('dragging')
});
document.addEventListener('dragover',e=>{
 e.preventDefault();const n=e.target.closest('.note');
 all('.overdrop').forEach(x=>x.classList.remove('overdrop'));
 if(n&&drag>=0){e.dataTransfer.dropEffect='move';n.classList.add('overdrop')}
});
document.addEventListener('drop',e=>{
 e.preventDefault();const n=e.target.closest('.note');if(n&&drag>=0)move(cur().u.cards,drag,+n.dataset.idx-drag);drag=-1;
});
document.addEventListener('dragend',()=>{drag=-1;all('.note').forEach(n=>n.classList.remove('dragging','overdrop'))});

busy=true;
native('editorReady');
