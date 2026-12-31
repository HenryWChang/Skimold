'use strict';
const fs=require('node:fs'),vm=require('node:vm'),Model=require('../源码/model'),Book=require('../源码/book'),Blocks=require('../源码/blocks');
let p;const ctx={Model,Book,Blocks,document:{addEventListener(){}},reset:x=>p=x,tabs:[],demo:false,render(){}};
vm.runInNewContext(fs.readFileSync('源码/tables-ui.js','utf8')+'\nGrids.sample()',ctx);


fs.mkdirSync('.build/delivery',{recursive:true});
function save(name,data){fs.writeFileSync('.build/delivery/'+name+'.json',JSON.stringify(Model.forDisk(data)))}
save('潮汐电台',p);
save('空包',Model.blank('空包'));
const pkg=Model.blank('表格 🦄');
pkg.intro='【必须】甲\n【示例】**乙**后续\n';
const c=Model.category(pkg,'采集 📌','只在此类生效。');
const book=Book.sample(130);
book[0].headerRows=3;
book[0].merges=[[1,2,1,3]];
book[0].cols[0].px=234;
book[0].rows[11][4]='123456789012345678901234.55';
book[0].rows[11][5]='5.66';
const raw=Book.withPins(Blocks.encode(book),[{at:[0,11,7],mark:'注意',text:'大金额'},{at:[1,0,1],mark:'建议',text:'子表'}]);
Model.manuscript(pkg,c,'文件 A','前文\n'+raw+'\n## 第二节\n【禁止】**覆盖**测试\n'+raw+'\n尾声');
Model.unit(pkg,c,'一组贴纸',[Model.card('','','blue'),Model.card('标签','重复\n'+'很长的示例📌'.repeat(2500),'mint',[Model.pin('禁止','不准改写')])]);
Model.category(pkg,'空类别');
save('多页',pkg)
