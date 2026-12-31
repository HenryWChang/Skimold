const delay=()=>new Promise(r=>setTimeout(r,60));
const wait=async()=>{for(let i=0;i<50&&busy;i++)await delay();if(busy||!shade.hidden)throw Error('operation failed '+dialog.innerText)};
const submit=()=>dialog.querySelector('button[type=submit]').click();
const fill=v=>{dialog.querySelector('input[name=value]').value=v;submit()};
const openTest=async()=>{
 act('open');for(let i=0;i<50&&busy;i++)await delay();
 if(!$('.libraryItem')||$('.libraryItem').innerText.trim()!=='测试工作包')throw Error('library '+dialog.innerText);
 const field=$('#filterPackages');
 field.value='无结果';field.dispatchEvent(new Event('input',{bubbles:true}));
 if(!$('.libraryItem').hidden)throw Error('filter');
 field.value='工作';field.dispatchEvent(new Event('input',{bubbles:true}));
 $('.libraryItem').click();await wait();
};
act('new');fill('测试工作包');await wait();
if(!disk||!Auto.active()||p.name!=='测试工作包')throw Error('new');
const settled=async()=>{
 for(let k=0;k<90&&dirty;k++)await delay();
 if(dirty||!$('#status').textContent.includes('已自动保存'))throw Error('autosave '+$('#toast').innerText)
};
act('addUnit');fill('本地草稿');
act('focus:0');const focusField=$('.longtext');
focusField.value='测试专注编辑\n内容';
focusField.dispatchEvent(new Event('input',{bubbles:true}));
await settled();
if($('.longtext')!==focusField||cur().u.cards[0].text!==focusField.value)throw Error('focus live');
submit();
const remarks=['优先保留尾音','不得覆盖原稿','核对边界','开头留白'];
for(let k=0;k<4;k++){
 $('.pinAdd').click();document.querySelectorAll('.pinChoice')[k].click();
 const field=document.activeElement;
 if(!field.matches('.pinText'))throw Error('focus pin '+k);
 document.execCommand('insertText',false,remarks[k]);
 field.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true}))
}
if(!Model.pack(p)['素材/C01/U001.md'].includes('**优先保留尾音**\n【禁止】不得覆盖原稿\n【注意】核对边界\n【建议】开头留白'))throw Error('invalid saved syntax');
go('home');
const old=p.intro;
sheet.place([0,0]);act('fmt:h1');const editor=sheet.root;
await settled();
if(sheet.root!==editor)throw Error('autosave reset editor');
sheet.undo();
if(old!==p.intro)throw Error('undo after autosave');
await openTest();go('U001');
if($('.noteText').value!=='测试专注编辑\n内容'||all('.pinText').length!==4)throw Error('auto switch');
go('home');
const check=(a,msg)=>{if(!a)throw Error(msg)};
const click=a=>$('.richTools [data-a="'+a+'"]').click();
const input=(s)=>document.execCommand('insertText',false,s);
sheet.place([5,0]);input('从清晨起，先记录声音，再确认来源。');
check(p.intro.endsWith('从清晨起，先记录声音，再确认来源。'),'type '+p.intro);
sheet.place([5,6]);click('fmt:h3');
for(const [i,[start,end]] of [[1,3],[6,8],[8,10],[12,14],[14,16]].entries()){
   sheet.place([5,start],[5,end]);click('fmt:'+Writing.tones[i])
}
const before=p.intro;
check(before.startsWith(old),'preserved original '+before);
check(before.includes('### 从**清晨**起，先【禁止】记录【注意】**声音**，再【建议】确认【示例】**来源**。'),'raw ranges '+before);
check(!before.includes('<span'),'no html');
act('theme:gravity');await settled();
await openTest();
check(before===p.intro,'source reopened with changes');
const last=$('#intro').lastElementChild;
check(last.dataset.h==='3','heading lost');
check(last.textContent==='从清晨起，先记录声音，再确认来源。','plain + body');
check([...last.children].map(n=>n.textContent).join(',')==='清晨,记录,声音,确认,来源','correct scope');
for(const [i,n] of [...last.children].entries()){
 check(n.dataset.mark===Writing.tones[i],'color restored');
 check(parseInt(getComputedStyle(n).fontWeight)>=700,'bold');
}
sheet.place([5,4]);click('fmt:h3');
sheet.place([5,6],[5,8]);click('fmt:禁止');
act('save');await wait();await openTest();
check(!p.intro.includes('【禁止】')&&!p.intro.includes('### ')&&p.intro.includes('【注意】'),'toggle save');
go('U001');check($('.note textarea').value==='测试专注编辑\n内容','unit text');
check(all('.pinText').length===4,'pin count after reopen');
all('.pinText').forEach((el,i)=>check(el.value===remarks[i]&&el.closest('.pinRow').querySelector('.pinLabel').textContent===Model.pinTypes[i],'restored pin '+i));
go('home');
for(const mode of ['raw','preview','edit']){
 act(mode);check(!document.body.innerText.includes('Skimold:')&&!document.body.innerText.includes('动笔前静默核对'),'guide visible '+mode);
}
go('U001');act('preview');check(!$('.raw').textContent.includes('Skimold:'),'unit leaked metadata');
const clean=Model.pack(p);
nativeEvent({opened:clean,name:p.name});
check(needsGuide&&!dirty,'1.3 upgrade flag');
act('save');await wait();
check(!needsGuide&&!dirty,'upgrade save');
await openTest();check(!needsGuide&&JSON.stringify(Model.pack(p))===JSON.stringify(clean),'upgrade text');
act('external');await wait();check(disk&&p.name==='测试工作包','open external');
go('home');
act('addCat');fill('空类');
go('home');sheet.place([0,0],[0,2]);act('links');
dialog.querySelector('[data-path="素材/C01/U001.md"]').click();submit();
orderTree('U001','C02','inside');orderTree('C02','C01','before');
act('save');await wait();await openTest();
check(p.cats[0].id==='C02'&&cur('U001').c.id==='C02'&&p.intro.includes('](素材/C02/U001.md)'),'disk reorder');
orderTree('U001','C01','inside');check(dirty,'export draft');
act('export');await wait();check(!dirty&&$('#toast').innerText.includes('导出.zip'),'zip status '+$('#toast').innerText);
const untilIdle=async()=>{
 for(let i=0;i<150&&busy;i++)await delay();
 check(!busy,'timeout');
};
const libraryRow=name=>all('.libraryRow').find(r=>r.querySelector('.libraryItem').textContent===name);
const clickTool=(name,op)=>libraryRow(name).querySelector('[data-a^="'+op+':"]').click();
const cancel=()=>dialog.querySelector('[data-a="cancel"]').click();
act('open');await untilIdle();check(!dirty&&libraryRow('测试工作包'),'manage after autosave');
clickTool('测试工作包','renamePackage');fill('新名称');await untilIdle();
check(libraryRow('新名称')&&!dirty&&p.name==='新名称','rename active');
clickTool('新名称','duplicatePackage');fill('独立副本');await untilIdle();
check(libraryRow('独立副本')&&p.name==='新名称','duplicate');

clickTool('独立副本','trashPackage');
check(dialog.innerText.includes('废纸篓')&&document.activeElement.dataset.a==='cancel','secondary confirm');
cancel();await untilIdle();check(libraryRow('独立副本'),'cancel deletion');
clickTool('独立副本','trashPackage');submit();await untilIdle();check(!libraryRow('独立副本'),'confirmed deletion');
clickTool('新名称','renamePackage');fill('测试工作包');await untilIdle();
$('.importZipIcon').click();await untilIdle();
check(dialog.innerText.includes('无法导入')&&dialog.innerText.includes('阅读规则'),'rejection feedback '+dialog.innerText);
submit();await untilIdle();
check(all('.libraryRow').length===1&&!dirty,'rejected without residue');
$('.importZipIcon').click();await untilIdle();
check(dialog.querySelector('input[name=value]')?.value!=='测试工作包'&&dialog.innerText.includes('格式校验通过'),'valid import '+dialog.innerText);
cancel();await untilIdle();check(all('.libraryRow').length===1,'cancel import');
$('.importZipIcon').click();await untilIdle();
fill('导入的包');await untilIdle();
check(all('.libraryRow').length===2&&libraryRow('导入的包')&&!dirty&&p.name==='测试工作包','import added');
submit();
act('open');await untilIdle();libraryRow('导入的包').querySelector('button').click();await wait();
check(p.name==='导入的包'&&cur('U001').c.id==='C01'&&!dirty,'open imported');
act('open');await untilIdle();clickTool('导入的包','renamePackage');fill('继续编辑');await untilIdle();submit();
go('home');sheet.place([0,0]);act('fmt:h1');act('save');await wait();check(!dirty&&p.name==='继续编辑','save to renamed folder');
act('open');await untilIdle();clickTool('继续编辑','trashPackage');submit();await untilIdle();
check(welcome&&!demo&&!disk&&libraryRow('测试工作包')&&!libraryRow('继续编辑'),'trash active');
submit();
await openTest();
check(cur('U001').c.id==='C01','pre-export disk save');
go('home');sheet.place([0,0]);act('fmt:h1');
Auto.commit();sheet.place([0,0]);act('fmt:h2');const after=p.intro;
await settled();await openTest();check(p.intro===after,'lost later edits');
sheet.place([0,0]);act('fmt:h2');
nativeEvent({flushOnBlur:true});await settled();
go('U001');const txt=$('.noteText'),original=txt.value;
txt.value+='\n<!-- Skimold:保留 -->';txt.dispatchEvent(new Event('input',{bubbles:true}));
Auto.commit();check(dirty&&Auto.failed(),'false saved invalid input');
txt.value=original;txt.dispatchEvent(new Event('input',{bubbles:true}));await settled();
const activeField=$('.noteText');
let continuous=false;
for(let k=0;k<15;k++){
 activeField.value=original+' '+k;activeField.dispatchEvent(new Event('input',{bubbles:true}));
 await new Promise(r=>setTimeout(r,480));
 if(!dirty)continuous=true;
}
check(continuous,'continuous input not flushed');
activeField.value=original;activeField.dispatchEvent(new Event('input',{bubbles:true}));await settled();
act('theme:code');return 'PASS 新建、同一行五色、普通正文、标题、原文、旧段落保留、撤销标记、两次磁盘重开、贴纸和四种图钉、包库搜索、目录持久化、跨类跳转、草稿导出、ZIP 导入、复制、重命名后保存、取消与确认删除、专注编辑自动保存、撤销、写入时继续编辑、离开窗口刷新、校验失败保护、持续输入定期写入'
