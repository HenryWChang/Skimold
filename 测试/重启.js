const wait=()=>new Promise(done=>setTimeout(done,40));
const check=(x,msg)=>{if(!x)throw Error(msg)};
while(busy)await wait();
await wait();await wait();
if(phase==='--resume-missing'){
 check(welcome&&!demo&&!disk&&tabs.length===0&&$('#start [data-a="open"]'),'missing package fallback');
 return '包被移走后回到启动页'
}
if(phase==='--resume-write'){
 check(welcome&&!demo&&!disk&&tabs.length===0&&$('#start [data-a="sample"]'),'initial screen');
 act('sample');act('as');dialog.querySelector('input').value='会话测试';
 dialog.querySelector('button[type=submit]').click();
 while(busy)await wait();
 check(Auto.active(),'create');
 go('C02');
 const c=$('.catnote');c.focus();c.setSelectionRange(2,4);
 go('U001');
 for(let i=0;i<5;i++)act('addCard');
 const note=all('.noteText')[2];note.focus();note.value='行文片段\n'.repeat(120);
 note.dispatchEvent(new Event('input',{bubbles:true}));
 note.setSelectionRange(18,26);
 $('.scroll').scrollTop=180;go('home');
 sheet.place([3,2],[3,7]);$('.scroll').scrollTop=110;
 go('U002');tabs=['U001','C02','U002','home'];topbar();
 if(!folded.has('C03'))act('fold:C03');
 const f=$('.noteText');f.focus();f.value='中文🌏最后输入\n'.repeat(120);
 f.dispatchEvent(new Event('input',{bubbles:true}));
 f.setSelectionRange(86,94);f.scrollTop=155;
 check(f.scrollTop===155,'inner scroll');check(dirty&&document.activeElement===f,'edit and close');
 return '首启、手动示例、保存并关闭'
}
check(!welcome&&!demo&&Auto.active()&&p.name==='会话测试'&&!dirty,'package '+$('#toast').textContent);
check(tabs.join('|')==='U001|C02|U002|home'&&all('.tab').map(x=>x.dataset.tab).join('|')===tabs.join('|'),'order '+tabs);
check(folded.has('C03'),'folded');
function marked(field,a,b){
 check(field&&field===document.activeElement&&field.selectionStart===a&&field.selectionEnd===b,
 'selection '+document.activeElement.className+' '+field?.selectionStart+' '+field?.selectionEnd)
}
function top(y){check(Math.abs($('.scroll').scrollTop-y)<2,'top '+$('.scroll').scrollTop+' expected '+y+' saved '+scroll[active]+' h '+$('.scroll').scrollHeight+' viewport '+$('.scroll').clientHeight)}
if(phase==='--resume-overview'){
 check(active==='home'&&sheet&&document.activeElement===sheet.root,'overview active');
 check(JSON.stringify(sheet.readRange())==='[[3,4],[4,9]]','multiline selection '+JSON.stringify(sheet.readRange()));
 top(95);
 check($('#workspace').classList.contains('fold'),'sidebar');
 return '总览跨行选区和侧栏折叠'
}
if(phase==='--resume-read'){
 check(active==='U002'&&$('.noteText').value.includes('最后输入'),'active');
 marked($('.noteText'),86,94);check($('.noteText').scrollTop===155,'inner scroll after startup '+$('.noteText').scrollTop);
 go('home');top(110);
 check(JSON.stringify(sheet.readRange())==='[[3,2],[3,7]]','intro '+JSON.stringify(sheet.readRange()));
 go('C02');marked($('.catnote'),2,4);
 go('U001');marked(all('.noteText')[2],18,26);top(180);
 const pin=all('.pinText')[1];pin.focus();pin.setSelectionRange(1,5);
 go('U002');act('focus:0');
 const f=$('.longtext');f.setSelectionRange(110,116);f.scrollTop=220;
 check(!JSON.stringify(Session.capture()).includes('最后输入'),'text in session');
 return '重启恢复标签顺序、活动文件、总览、类别说明、贴纸、滚动位置'
}
check(active==='U002','focus active');marked($('.longtext'),110,116);
check(Math.abs($('.longtext').scrollTop-220)<2,'longtext scroll '+$('.longtext').scrollTop);
dialog.querySelector('button[type=submit]').click();go('U001');marked(all('.pinText')[1],1,5);
go('home');act('raw');$('.scroll').scrollTop=75;
const view=Session.capture(),original=Session.capture();view.pages.splice(1,0,{id:'U999'},null,{id:'U001'});
reset(p,true,false,true,view);
check(mode==='raw'&&active==='home'&&tabs.join('|')==='U001|C02|U002|home','filter tabs');top(75);
reset(p,true,false,true,{active:'U999',pages:[{id:'U999'}]});
check(active==='home'&&tabs.length===1,'fallback home');
reset(p,true,false,true,original);act('edit');act('toggle');
sheet.place([3,4],[4,9]);$('.scroll').scrollTop=95;
return '专注编辑、图钉、原文模式、无效标签'
