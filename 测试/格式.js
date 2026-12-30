const m=require('../源码/model.js'),assert=require('assert'),fs=require('fs'),path=require('path')
const check=p=>{const files=m.pack(p);assert.deepStrictEqual(m.unpack(p.name,files).p,p)};
const p=m.blank('测试');check(p)
let c=m.category(p,'现场');check(p)
const u=m.unit(p,c,'文件');check(p);m.category(p,'空白');check(p);
u.cards.push(m.card('小标签','\n\n## 自己的标题\n\n'+'正文😀'.repeat(160000)+'\n\n','gray'))
check(p)
for(let i=0;i<18;i++){
  c=m.category(p,'同名','\n# 类别说明\n\n\n')
  for(let j=0;j<i%5;j++)m.unit(p,c,'同名',[m.card('标签','\n\n\n'),m.card('','\n文本\n## 标题\n')])
  check(p)
}
let files=m.pack(m.demo());files['素材/C01/U001.md']=files['素材/C01/U001.md'].replace('C01/U001','C01/U002');assert.throws(()=>m.unpack('坏包',files))
if(process.argv[2]){
 let root=process.argv[2];let raw={}
 for(let f of ['00-总览.md','素材/C01/U001.md','素材/C01/U002.md','素材/C02/U003.md'])raw[f]=fs.readFileSync(path.join(root,f),'utf8')
 let imported=m.unpack('旧包',raw);assert(imported.legacy);check(imported.p)
}
console.log('PASS model, 2 empty scenarios, long text, multi-unit, malformed & import')
