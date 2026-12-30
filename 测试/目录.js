'use strict';
const assert=require('node:assert/strict'),m=require('../源码/model.js');
const p=m.demo(),a=p.cats[0],b=p.cats[1],c=p.cats[2],empty=m.category(p,'空类');
const u=a.units[0],old=m.path(a,u);
p.intro+='[**再次跳转**]('+old+') [目录](素材/C01/) 原文 '+old+' [无关](素材/C01/U001.md.bak)\n';
a.note='[参考]('+old+')';
const move=(source,target,where)=>{
 const r=m.reorder(p,source,target,where);assert(r);
 const disk=m.forDisk(p);
 assert.deepEqual(m.unpack(p.name,disk).p,p);
 return disk;
};
let disk=move('C03','C01','before');
assert.deepEqual(p.cats.map(c=>c.id),['C03','C01','C02','C04']);
assert(disk['素材/C02/U004.md'].includes('Skimold:check/v1'));
disk=move('U003','U001','before');
assert.deepEqual(a.units.map(u=>u.id),['U003','U001','U002']);
disk=move('U001','U004','after');
assert.equal(u.id,'U001');assert.equal(b.units[1],u);
assert(!disk[old]);assert(disk[m.path(b,u)].includes('【单元结束 C02/U001】'));
assert(disk[m.path(b,u)].includes('Skimold:check/v1'));
assert.equal(p.intro.split('](素材/C02/U001.md)').length,3);
assert(p.intro.includes('[目录](素材/C01/) 原文 '+old+' [无关](素材/C01/U001.md.bak)'));
assert.equal(a.note,'[参考](素材/C02/U001.md)');
disk=move('U001',empty.id,'inside');
assert(empty.units[0]===u);assert(!disk[m.path(b,u)]);
assert(disk[m.path(empty,u)].includes('C04/U001 第2张贴纸第1枚图钉为禁止'));
move('U001','C01','inside');
assert.equal(a.units.at(-1),u);
assert.equal(a.note,'[参考]('+old+')');
const snapshot=m.forDisk(p);
for(const args of [['U001','U001','before'],['home','C02','after'],['C01','U001','after'],['C01','C04','inside'],['U001','C01','inside'],['U005','U006','before']]){
 assert.equal(m.reorder(p,...args),null);
}
assert.deepEqual(m.forDisk(p),snapshot);
console.log('PASS 类别与分文件排序、跨类、空类、跳转范围、稳定编号、回移、包末核对、拒绝无效移动');
