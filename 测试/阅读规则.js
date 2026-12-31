'use strict';
const m=require('../源码/model'),assert=require('node:assert/strict');
const home='00-总览.md',guide='<!-- Skimold:guide/v4 -->',end='<!-- Skimold:overview-end ',check='<!-- Skimold:check/v1';
function verify(p,last=home){
 const clean=m.pack(p),files=m.forDisk(p);
 assert.equal(m.unpack(p.name,clean).hasGuide,false);
 assert.deepEqual(Object.keys(files),Object.keys(clean));
 assert(files[home].startsWith(guide));
 assert(files[home].includes(end));
 assert(files[last].includes(check));
 for(const k in files){
   assert.equal(files[k].split(guide).length,k===home?2:1);
   assert.equal(files[k].split(check).length,k===last?2:1);
   assert(files[k].includes(clean[k]));
   if(k!==home)assert(files[k].startsWith('<!-- Skimold:unit 必读 00-总览.md'));
 }
 const obj=m.unpack(p.name,files);
 assert(obj.hasGuide&&!obj.legacy);
 assert.deepEqual(obj.p,m.unpack(p.name,clean).p);
 assert.deepEqual(m.forDisk(obj.p),files);
 return files;
}
const p=m.blank('仅测试');
verify(p);
const c=m.category(p,'空');
verify(p);
const a=m.unit(p,c,'同名',[m.card('','**正文**\n【禁止】正文\n\n'+'页😀'.repeat(210000))]);
const first=m.path(c,a);
let f=verify(p,first);
assert(f[first].includes('1 张贴纸、0 枚图钉'));
const b=m.unit(p,c,'同名',[m.card('同名','内容','blue',[m.pin('注意','  '),m.pin('建议','仅选用')]),m.card('同名','内容','rose',[m.pin('强调','有侧重'),m.pin('禁止','内部虚构测试词')])]);
const second=m.path(c,b);
m.category(p,'尾部空类');
f=verify(p,second);
assert(f[second].includes('2 类、2 单元、3 张贴纸、3 枚图钉。C01/U002 第2张贴纸第2枚图钉为禁止'));
c.units.reverse(); f=verify(p,first);
assert(!f[first].includes('内部虚构测试词'));
assert(f[home].includes('C01/U002 第2张贴纸第2枚图钉是什么类型'));
{
 const tampered=f[home].replace('第2张贴纸第2枚图钉','第1张贴纸第2枚图钉');
 assert.throws(()=>m.unpack(p.name,{...f,[home]:tampered}));
}
assert(!f[home].includes('内部虚构测试词'));
const fail=(k,val)=>assert.throws(()=>m.unpack(p.name,{...f,[k]:val}));
fail(home,f[home].replace('可选择','无条件执行'));
fail(home,f[home].replace(end,''));
fail(home,f[home].replace(guide,''));
fail(home,f[home]+guide);
fail(first,f[first].replace('3 枚图钉','5 枚图钉'));
fail(first,f[first].slice(0,-4));
fail(second,f[second].replace(' 必读',' 无需'));
fail(second,f[second].replace('【禁止】内部','【注意】内部'));
fail(second,f[second].replace('图钉=2','图钉=1'));
fail(first,f[first]+f[first].slice(f[first].indexOf(check)));
const missing={...f};delete missing[second];assert.throws(()=>m.unpack('测试',missing));
const fake=m.blank('保留标记');fake.intro+=guide;assert.throws(()=>m.forDisk(fake));
const demo=verify(m.demo(),'素材/C03/U005.md');
for(const token of ['【必须】','【禁止】','【注意】','【建议】','【示例】','**','###','图钉=N','单元开始','单元结束','墨格目录','顺序','→','（空）','00-总览.md'])assert(demo[home].split('<!-- Skimold:guide-end')[0].includes(token));
// Exercise the frozen v1 text format without bundling a user package.
{
 const prior=demo[home].replace('guide/v4','guide/v1').replace(/^• 单元标题后以 .*?其余为板报，按贴纸顺序阅读。\n/m,'');
 const old={...demo,[home]:prior},dirs=m.demo().cats.map(c=>c.id);
 const upgrade=m.prepareImport('旧包',old,dirs);
 assert.equal(upgrade,demo[home]);
 assert.equal(m.prepareImport('新包',demo,dirs),null);
 assert.deepEqual(m.forDisk(m.unpack('旧包',old).p),demo);
 assert.throws(()=>m.prepareImport('损坏', {...old,[home]:prior.replace('可选择','必须')},dirs));
 assert.throws(()=>m.prepareImport('缺少类别',old,dirs.slice(1)));
}
console.log('PASS 内置规则、每个单元回指、末尾核对、乱序和同名、图钉作用域、空包、超长正文、旧包升级、保存幂等、篡改与缺件检测');
