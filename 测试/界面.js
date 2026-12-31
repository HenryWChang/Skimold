(()=>{
 const ok=(v,t)=>{if(!v)throw Error(t)};
 const click=a=>{const el=$('[data-a="'+a+'"]');ok(el,'missing '+a);el.click()};
 const type=(el,v)=>{el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}))};
 click('go:U001');
 // Hit-test visible rows, including collapsed categories and both halves of a file row.
 const treeDrag=(source,target,fraction=.5)=>{
   const a=$('.line[data-id="'+source+'"]'),b=$('.line[data-id="'+target+'"]');
   const point=(el,phase,ratio)=>{
     const r=el.getBoundingClientRect();
     const x=r.left+60,y=r.top+r.height*ratio;
     el.dispatchEvent(new PointerEvent('pointer'+phase,{pointerId:9,clientX:x,clientY:y,button:0,bubbles:true,cancelable:true}));
   };
   point(a,'down',.5);point(b,'move',fraction);point(b,'up',fraction);
 };
 reset(Model.demo(),false);
 sheet.place([0,0]);act('fmt:h1');
 treeDrag('U001','C02');
 ok(active==='home'&&dirty&&cur('U001').c.id==='C02','跨类别拖动');
 ok($('#intro [data-url]').dataset.url==='素材/C02/U001.md','总览跳转未刷新');
 sheet.undo();
 ok(p.intro.startsWith('# ')&&p.intro.includes('](素材/C02/U001.md)'),'撤销后跳转失效');
 treeDrag('U001','U004',.2);
 ok(cur('U001').c.units[0].id==='U001','类内向前');
 treeDrag('C02','C01',.25);
 ok(p.cats[0].id==='C02'&&$('.tocline').innerText.includes('C02'),'类别移动');
 treeDrag('C02','C03',.75);
 ok(p.cats[2].id==='C02','类别向下');
 act('preview');$('#readable [data-url]').click();
 ok(active==='U001'&&$('#crumb').innerText.includes('C02'),'跳转目标错误');
 act('fold:C01');treeDrag('U001','C01');
 ok(cur().c.id==='C01'&&!folded.has('C01')&&$('#crumb').innerText.includes('C01'),'移入折叠类别');
 reset(Model.demo(),false);go('U001');go('home');
 go('U001');
 const source=cur().u.cards[0].text;
 click('pinOptions:0');
 ok(all('#pop .pinChoice').length===4,'four kinds');
 click('setPin:0:1:new');
 const field=$('.note[data-idx="0"] .pinRow[data-pin="1"] .pinText');
 ok(document.activeElement===field,'focus new row');
 type(field,'不可覆盖\n底声');
 ok(cur().u.cards[0].text===source&&cur().u.cards[0].pins[1].text==='不可覆盖 底声','pin saves body');
 click('pinOptions:0:1');click('setPin:0:3:1');
 ok(cur().u.cards[0].pins[1].mark==='建议','change mark');
 act('copyCard:0');type($('.note[data-idx="1"] .pinText'),'只改副本');
 ok(cur().u.cards[0].pins[0].text!=='只改副本','independent copy');
 act('move:1:1');ok(cur().u.cards[2].pins[0].text==='只改副本','copy and reorder');
 click('unpin:2:0');dialog.querySelector('button[type=submit]').click();
 ok(cur().u.cards[2].pins.length===1&&cur().u.cards[0].pins.length===2,'unpin one');
 act('search');type($('#query'),'不可覆盖 底声');ok(all('.hit').length===1,'pin search');
 reset(Model.demo(),false);go('U001');
 ok(all('.note').length===4,'init');click('addCard');type(all('.tag').at(-1),'补录');type(all('.note textarea').at(-1),'测试正文');
 act('move:4:-1');ok(cur().u.cards[3].tag==='补录','order');click('preview');ok($('.raw').textContent.includes('测试正文'),'raw');
 click('go:home');
 const init=p.intro;
 ok(!$('#intro').innerText.includes('**')&&!$('#intro').innerText.includes('【禁止】'),'format hidden');
 const luminance=css=>{
   const [r,g,b]=css.match(/\d+/g).map(v=>v/255).map(a=>a<=.04045?a/12.92:((a+.055)/1.055)**2.4);
   return .2126*r+.7152*g+.0722*b;
 };
 const scores=[];
 const previousState=[dirty,rev,Model.pack(p)['00-总览.md']];
 sheet.place([0,0],[0,4]);const selected=getSelection().toString();
 for(const id of ['gravity','codex','code']){
   click('themes');click('theme:'+id);
   ok(theme===id&&document.documentElement.dataset.theme===id,'theme switch');
   ok(getSelection().toString()===selected&&selected==='潮汐电台','selection lost');
   ok(dirty===previousState[0]&&rev===previousState[1]&&p.intro===init&&Model.pack(p)['00-总览.md']===previousState[2],'theme changed content');
   const style=getComputedStyle($('#intro')),base=luminance(style.backgroundColor);
   const values=Writing.tones.map((mark,i)=>{
     const ink=getComputedStyle($('#intro [data-mark="'+mark+'"]')).color;
     ok(ink===getComputedStyle($('.richTools .t'+i+' i')).backgroundColor,mark+' swatch');
     const ratio=(luminance(ink)+.05)/(base+.05);
     ok(ratio>=5,mark+' contrast '+ratio);return ratio.toFixed(2)
   });
   scores.push(id+' '+values.join('/'));
   ok(new Set(values).size===5,'no duplicate colors');
 }
 click('themes');click('theme:gravity');ok(theme==='gravity','choose gravity');
 sheet.place([0,4]);click('fmt:h1');const edited=p.intro;
 act('toggleTheme');ok(theme==='codex','cycle Codex');act('toggleTheme');ok(theme==='code'&&dirty&&p.intro===edited,'unsaved');
 sheet.undo();ok(p.intro===init,'undo after switch');
 sheet.place([0,3]);click('fmt:h1');ok(!p.intro.startsWith('#'),'remove h1');
 for(let i of [2,3,1]){
   click('fmt:h'+i);ok(p.intro.startsWith('#'.repeat(i)+' '),'apply '+i);
   click('fmt:h'+i);ok(!p.intro.startsWith('#'),'toggle '+i);
 }
 click('fmt:h1');ok(init===p.intro,'markdown preserved');
 sheet.place([0,0],[0,4]);click('fmt:强调');ok(p.intro.includes('**潮汐电台**'),'bold');
 click('fmt:强调');ok(init===p.intro,'undo emphasis');
 for(const tone of Writing.tones){
    sheet.place([0,1],[0,3]);click('fmt:'+tone);
    ok($('#intro .para span').textContent==='汐电','range '+tone);
    ok(Writing.line(p.intro.split('\n')[0]).runs[1].mark===tone,'stored tone '+tone);
    click('fmt:'+tone);ok(init===p.intro,'toggle '+tone);
 }
 sheet.place([0,0],[0,4]);click('links');dialog.querySelector('[data-path="素材/C01/U002.md"]').click();dialog.querySelector('button[type=submit]').click();
 click('raw');ok($('.raw').textContent===Model.pack(p)['00-总览.md'],'exact original');
 click('preview');$('#readable [data-url]').click();ok(active==='U002','link');
 act('addCat');dialog.querySelector('input').value='第四类';dialog.querySelector('button[type=submit]').click();ok(active==='C04','category');
 act('addUnit');dialog.querySelector('input').value='短文';dialog.querySelector('button[type=submit]').click();ok(active==='U006','unit');
 act('search');type($('#query'),'测试正文');ok(all('.hit').length===1,'search');
 const output=Model.pack(p);ok(Model.unpack(p.name,output).p.cats.length===4,'reopen');
 reset({...Model.demo(),intro:'第一段正文\n第二段正文\n第三段正文\n'},false);
 sheet.place([0,1],[1,3]);click('fmt:禁止');
 ok($('#intro').querySelectorAll('[data-mark="禁止"]').length===2,'two lines');
 sheet.undo();ok(p.intro.startsWith('第一段正文\n第二段正文'),'undo');
 sheet.undo(true);ok(p.intro.includes('禁止'),'redo');
 sheet.place([2,1]);document.execCommand('insertText',false,'输入');ok(p.intro.includes('第输入三段正文'),'native text input '+p.intro);
 sheet.place([2,3]);$('#intro').dispatchEvent(new InputEvent('beforeinput',{inputType:'insertParagraph',cancelable:true}));
 ok(p.intro.includes('第输入\n三段正文'),'enter '+p.intro);
 sheet.place([3,0]);$('#intro').dispatchEvent(new InputEvent('beforeinput',{inputType:'deleteContentBackward',cancelable:true}));
 ok(p.intro.includes('第输入三段正文'),'backspace');
 reset(Model.demo(),false);go('U001');return scores.join(' | ')+' PASS 主题、选区、未保存状态、标题切换、五种选区、原文、链接、换行、合并、撤销重做、贴纸';
})()
