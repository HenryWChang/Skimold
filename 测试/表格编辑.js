const assert=require('node:assert/strict'),G=require('../源码/grid-edit'),B=require('../源码/book');
const a=B.sample(),pin=[{mark:'注意',text:'钉',at:[0,0,8]}];
let t=G.change(a,0,pin,{kind:'col+',c:3});
assert.deepEqual(t.pins[0].at,[0,0,9]);assert.deepEqual(pin[0].at,[0,0,8]);
const v=x=>B.compile(x).get('拍摄计划').values[0].slice(-2);
assert.deepEqual(v(t.book),v(a));
t=G.change(t.book,1,t.pins,{kind:'col+',c:0});
assert.deepEqual(v(t.book),v(a));
t=G.change(t.book,1,t.pins,{kind:'col-',c:0});
t=G.change(t.book,0,t.pins,{kind:'col-',c:3});
assert.deepEqual(t.book,a);assert.deepEqual(t.pins,pin);
assert.throws(()=>G.change(a,1,pin,{kind:'col-',c:0}),/引用/);
assert.throws(()=>G.change(a,0,pin,{kind:'col-',c:4}),/引用/);
assert.throws(()=>G.change(a,1,pin,{kind:'row-',r:0}),/关联键/);
t=G.change(a,0,pin,{kind:'row+',r:0});assert.deepEqual(t.pins[0].at,[0,1,8]);
t=G.change(t.book,0,t.pins,{kind:'row-',r:0});assert.deepEqual(t.book,a);
const area=[['多行\r\n文字','含\t制表','引号"',''],['001','2','3','']];
assert.deepEqual(G.tsv(G.clipboard(area)),area);
t=G.change(a,0,pin,{kind:'paste',r:999,c:6,data:area});
assert.deepEqual(t.book[0].rows.slice(999).map(row=>row.slice(6)),area);
assert.equal(t.book[0].cols.length,12);assert.equal(t.pins[0].at[2],11);
assert.deepEqual(B.unpack(t.raw),t.book);
assert.throws(()=>G.change(a,0,pin,{kind:'paste',r:0,c:4,data:[['abc']]}),/金额/);
assert.deepEqual(a,B.sample());
console.log('PASS 行列插删、关联和差额重定位、图钉定位、TSV、多行、前导零、空值、自动扩容和原子拒绝');

const M=require('../源码/model'),K=require('../源码/blocks');
const project=M.blank('总览图钉'),path='00-总览.md',raw=K.encode(a);
project.intro=raw;
const legacy=M.forDisk(project);
assert(legacy[path].startsWith('<!-- Skimold:guide/v2 -->'));
assert.deepEqual(M.forDisk(M.unpack(project.name,legacy).p),legacy);
const inside=[{at:[1,2,1],mark:'禁止',text:'仅本格 <示例> "A" | B'}];
const marked=B.withPins(raw,inside);
project.intro=['# 计划',raw,'说明',marked,'正文'].join('\n');
const disk=M.forDisk(project);
assert(disk[path].startsWith('<!-- Skimold:guide/v3 -->'));
assert(disk[path].includes('1 枚图钉。总览第2个表格块表位 2/3/2'));
assert.deepEqual(B.read(marked).pins,inside);
assert.deepEqual(B.unpack(marked),a);
assert.equal(B.read(marked).raw,raw);
assert.deepEqual(M.forDisk(M.unpack(project.name,disk).p),disk);
assert.throws(()=>B.read(B.withPins(raw,[...inside,...inside])),/重复/);
assert.throws(()=>B.read(B.withPins(raw,[{...inside[0],at:[2,2,1]}])),/超出范围/);
assert.throws(()=>B.read(B.withPins(raw,[{...inside[0],mark:'其他'}])),/无效/);
assert.throws(()=>M.unpack(project.name,{[path]:disk[path].replace('1 枚图钉。','2 枚图钉。')}));
console.log('PASS 旧版表格、同名表格隔离、跨工作表图钉、包末核对和无效表位检测');

{
 const headers=(state,count)=>G.change(state.book,0,state.pins,{kind:'headers',count});
 const start={book:B.sample(15),pins:pin};
 const group=G.change(start.book,0,pin,{kind:'rename',group:true,c:0,span:4,value:'现场'});
 assert(group.book[0].cols.slice(0,4).every(f=>f.group==='现场'));
 assert.equal(start.book[0].cols[0].group,'场次');
 const zero=headers(group,0),three=headers(zero,3);
 for(const state of [group,zero,three]){
   assert.deepEqual(B.unpack(state.raw),state.book);
   assert.deepEqual(state.pins,pin);
   assert.deepEqual(state.book[0].rows,start.book[0].rows);
   assert.deepEqual(state.compiled.get('拍摄计划').values,B.compile(start.book).get('拍摄计划').values)
 }
 assert.equal(B.query(three.compiled.get('拍摄计划'),{count:true}).匹配,14);
 assert.equal(headers(three,2).raw,group.raw);
 assert.throws(()=>headers(three,-1),/表头/);
 assert.throws(()=>headers(three,18),/表头/);
 const same=G.change(group.book,0,pin,{kind:'paste',r:0,c:0,headers:true,group:true,data:[['清晨','清晨'],['地点','地点'],['001','001']]});
 assert.equal(same.book[0].cols[1].name,'地点');assert(same.book[0].cols[1].key);
 assert.deepEqual(B.unpack(same.raw),same.book);
 const empty=G.change(same.book,0,pin,{kind:'rename',c:0,value:''});
 assert.equal(empty.book[0].cols[0].name,'');
 assert.deepEqual(B.unpack(empty.raw),empty.book);
 const pack=M.blank('多层表头');
 pack.intro=B.withPins(three.raw,pin);
 const disk=M.forDisk(pack);assert(disk[path].includes('guide/v5'));
 assert.deepEqual(M.forDisk(M.unpack(pack.name,disk).p),disk);
 console.log('PASS 表头行数、分组、空名与同名、表头粘贴、跨表计算、图钉坐标和存盘回读')
}
{
 const before={book:B.sample(15),pins:pin},run=(v,op)=>G.change(v.book,0,v.pins,op);
 const area=[0,1,2,3],merged=run(before,{kind:'merge',area});
 assert.deepEqual(merged.book[0].merges,[area]);assert.deepEqual(merged.pins,pin);
 assert.deepEqual(merged.book[0].rows,before.book[0].rows);
 assert.deepEqual(B.unpack(merged.raw),merged.book);
 assert.deepEqual(v(merged.book),v(before.book));
 assert.throws(()=>run(merged,{kind:'merge',area:[1,0,3,1]}),/覆盖/);
 assert.deepEqual(run(merged,{kind:'merge',area:[1,2,1,2]}).book,before.book);
 const shift=run(run(merged,{kind:'row+',r:1}),{kind:'col+',c:1});
 assert.deepEqual(shift.book[0].merges,[[0,2,3,4]]);
 assert.deepEqual(run(run(shift,{kind:'col-',c:1}),{kind:'row-',r:1}).book,merged.book);
 const two=run(merged,{kind:'merge',area:[-1,0,-1,2]});
 const three=run(two,{kind:'sheet+'});
 assert.equal(three.book.length,3);
 assert.deepEqual(three.book.slice(0,2),two.book);assert.deepEqual(B.unpack(three.raw),three.book);
 const project=M.blank('合并'),card=M.card('合并',three.raw,'gold',three.pins);
 M.unit(project,M.category(project,'表'),'合并',[card]);project.intro=B.withPins(three.raw,pin);
 const disk=M.forDisk(project);
 assert(disk['00-总览.md'].includes('guide/v6'));
 assert.deepEqual(M.unpack(project.name,disk).p,project);
 assert.throws(()=>B.compile([{...merged.book[0],merges:[[0,0,3,3],[2,2,4,4]]}]),/重叠/);
 assert.throws(()=>B.compile([{...merged.book[0],merges:[[0,0,0,1000]]}]),/范围/);
 console.log('PASS 合并与拆分、图钉、公式、插删行列、独立子表、重叠和越界拒绝、文稿和贴纸保存重开');
}
