const {line,write,text}=require('../源码/writing.js'),assert=require('assert/strict'),m=require('../源码/model.js');
for(const raw of [...m.demo().intro.split('\n'),'### ','【必须】按原样保留两个空格  ','【禁止】保留前缀','<p style="color:red">原文</p>','[**标题**](素材/C01/U006.md)']){
 assert.equal(write(line(raw)), raw);
}
let n=0;
const marks=['','禁止','注意','建议','示例','必须','强调'];
for(const a of marks)for(const b of marks)for(const c of marks)for(const url of ['','素材/C01/U003.md']){
 const expected=[a,b,c],t=['甲','乙','丙'];
 const raw=write({h:2,runs:t.map((s,j)=>({text:s,mark:expected[j],url:j===1?url:''}))});
 const current=line(raw);
 assert.equal(current.h,2);
 assert.equal(text(current),t.join(''));
 assert.deepEqual(current.runs.flatMap(r=>[...r.text].map(()=>r.mark)),expected,raw);
 assert.deepEqual(current.runs.flatMap(r=>[...r.text].map(()=>r.url)),['',url,''],raw);n++
}
console.log('PASS',n,'formatted ranges and link variants')
