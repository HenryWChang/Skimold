'use strict';
const Book=(()=>{
 const codec=typeof module==='undefined'?Table:require('./table');
 const ok=(v,msg='表结构错误')=>{if(!v)throw Error(msg)};
 const label=c=>c.key||[c.group,c.name].filter(Boolean).join(' / ');
 // Count visible rows without moving stored records, formulas or pin coordinates.
 function headers(s){
   const grouped=s.grouped||s.cols.some(c=>c.group),base=grouped?2:1;
   const count=s.headerRows??base,total=s.rows.length+base;
   return {grouped,base,count,total,extra:Math.max(0,count-base)}
 }
 const numeric=c=>['金额','差额'].includes(c.kind);
 const isstr=x=>typeof x==='string';
 const stored=c=>['文本','金额'].includes(c.kind);
 const pinTypes=['强调','禁止','注意','建议'];
 function decimal(v){
   ok(isstr(v)&&/^-?\d{1,24}(?:\.\d{1,2})?$/.test(v),'金额须为数字，最多 24 位整数和两位小数');
   const [x,y='']=v.replace(/^-/,'').split('.');
   return (v.startsWith('-')?-1n:1n)*BigInt(x+y.padEnd(2,'0'));
 }
 function money(n){const a=n<0n?-n:n;return (n<0n?'-':'')+String(a/100n)+'.'+String(a%100n).padStart(2,'0')}
 function input(group,name,kind='文本'){return {group,name,kind}}
 function checkName(s){return isstr(s)&&s.trim()===s&&s.length<=120&&!/[\r\n]/.test(s)}
 function compile(book){
   ok(Array.isArray(book)&&book.length>0&&book.length<=16,'需要 1–16 张表');
   const sheets=new Map();let total=0,chars=0;
   for(const s of book){
     ok(checkName(s.name)&&s.name&&!sheets.has(s.name),'表名须唯一且非空');
     const {cols,rows}=s;
     ok(Array.isArray(cols)&&Array.isArray(rows)&&cols.length>=1&&cols.length<=128&&rows.length<=50000,'单表上限 50,000 行和 128 列');
     total+=cols.length*rows.length;ok(total<=500000,'工作簿总格数上限 500,000');
     const names=new Map();let width=0;
     const {count,total:visible,grouped}=headers(s);
     ok(Number.isSafeInteger(count)&&count>=0&&count<=visible,'表头行数超出范围。');
     if(s.merges!==undefined){
       ok(Array.isArray(s.merges)&&s.merges.length>0,'合并区域无效。');
       const taken=new Uint8Array((rows.length+2)*cols.length);
       for(const area of s.merges){
         ok(Array.isArray(area)&&area.length===4&&area.every(Number.isSafeInteger),'合并区域格式错误。');
         const [a,b,z,k]=area;
         ok(a>=(grouped?-2:-1)&&a<=z&&z<rows.length&&b>=0&&b<=k&&k<cols.length&&(a!==z||b!==k)&&
           (a>=0||z===a),'合并区域超出范围。');
         for(let r=a;r<=z;r++)for(let c=b;c<=k;c++){
           const at=(r+2)*cols.length+c;
           ok(!taken[at],'合并区域不能重叠。');taken[at]=1
         }
       }
     }
     cols.forEach((c,i)=>{
       ok(checkName(c.name)&&(c.name||c.key)&&checkName(c.group)&&!names.has(label(c))&&
         (c.key===undefined||checkName(c.key)&&c.key),'完整列名必须唯一，分组或列名有误');
       ok(c.px===undefined||(Number.isInteger(c.px)&&c.px>=64&&c.px<=900),'列宽不在有效范围。');
       names.set(label(c),i);
       if(stored(c)){ok(i===width,'输入列需排在计算列之前');width++}
       else ok(['差额','关联'].includes(c.kind)&&Array.isArray(c.args),'仅支持差额与关联，不能执行其他公式');
     });
     ok(width>0,'至少需要一列原始数据');
     for(let j=0;j<rows.length;j++){
       const r=rows[j];ok(Array.isArray(r)&&r.length===width,'行宽不一致');
       for(let i=0;i<width;i++){
         const v=r[i];ok(isstr(v));chars+=v.length;
         if(cols[i].kind==='金额'&&v!=='')try{decimal(v)}catch(e){throw Error(s.name+' 第 '+(j+1)+' 行 '+label(cols[i])+'。'+e.message)}
       }
     }
     ok(chars<=10000000,'展开的原始数据超过 1000 万个字符');
     sheets.set(s.name,{...s,width,names,values:rows.map(r=>r.slice())});
   }
   for(const s of sheets.values()){
     s.cols.slice(s.width).forEach((c)=>{
       const [a,b,k,v]=c.args;
       const valid=(i,sh=s)=>Number.isInteger(i)&&i>=0&&i<sh.width;
       ok(valid(a),'引用了不存在的输入列');
       if(c.kind==='差额'){
         ok(c.args.length===2&&valid(b)&&numeric(s.cols[a])&&numeric(s.cols[b]),'差额只能引用两个金额输入列');
         for(const r of s.values)r.push(r[a]===''||r[b]===''?'':money(decimal(r[a])-decimal(r[b])));
       }else{
         const ref=sheets.get(b);
         ok(c.args.length===4&&ref&&valid(k,ref)&&valid(v,ref),'关联表或列不存在');
         const index=new Map();
         for(const r of ref.rows){
           ok(r[k]&&!index.has(r[k]),'关联表 '+b+' 的键为空或重复，无法准确取值');
           index.set(r[k],r[v]);
         }
         for(const r of s.values){
           ok(!r[a]||index.has(r[a]),'找不到 '+b+' 中的关联键 '+r[a]);
           r.push(!r[a]?'':index.get(r[a]));
         }
       }
     });
   }
   return sheets;
 }
 function pack(book,tables=compile(book)){
   const lines=['~~~skimold-book-v1'];
   for(const s of tables.values()){
     const meta=[s.name,s.rows.length,s.cols];
     if(s.headerRows!==undefined||s.grouped||s.merges)meta.push({
       ...(s.headerRows!==undefined||s.grouped?{表头行数:headers(s).count}:{}),
       ...(s.grouped?{保留分组行:true}:{}),...(s.merges?{合并:s.merges}:{})
     });
     lines.push(JSON.stringify(meta).replaceAll('<','\\u003c'));
     const text=codec.pack({name:s.name,head:s.cols.slice(0,s.width).map(label),rows:s.rows});
     lines.push(...text.trim().split('\n').slice(2,-1));
   }
   lines.push('~~~','');const raw=lines.join('\n');
   ok(raw.length<=12000000,'存档超过 1200 万字符，请拆分后导出');return raw;
 }
 // Overview pins belong to this block, even when two blocks have identical names.
 // The optional final record uses one-based coordinates for Markdown readers.
 function withPins(raw,pins){
   if(!pins.length)return raw;
   const rows=pins.map(({at,mark,text})=>[...at.map(i=>i+1),mark,text]);
   const line=JSON.stringify({图钉:rows}).replaceAll('<','\\u003c');
   const out=raw.trimEnd().slice(0,-3)+line+'\n~~~';
   ok(out.length<=12000000,'表格与图钉内容过长，请拆分表格。');
   return out
 }
 function annotations(text){
   const end=text.trimEnd().lastIndexOf('\n~~~'),start=text.lastIndexOf('\n',end-1)+1;
   if(end<0||text[start]!=='{')return {raw:text,pins:[]};
   const data=JSON.parse(text.slice(start,end));
   ok(Object.keys(data).length===1&&Array.isArray(data.图钉)&&data.图钉.length,'总览表格图钉格式错误。');
   const used=new Set();
   const pins=data.图钉.map(row=>{
     ok(Array.isArray(row)&&row.length===5,'总览表格图钉格式错误。');
     const [t,r,c,mark,message]=row;
     ok([t,r,c].every(v=>Number.isSafeInteger(v)&&v>0)&&pinTypes.includes(mark)&&isstr(message)&&message.trim()&&!/[\r\n]/.test(message),'总览图钉的表位、类型或文字无效。');
     const at=[t-1,r-1,c-1];
     ok(!used.has(at.join()),'同一单元格有重复图钉。');used.add(at.join());
     return {at,mark,text:message}
   });
   return {raw:text.slice(0,start)+'~~~',pins}
 }
 function read(text){
   ok(isstr(text)&&text.length<=12000000,'存档过大');
   const {raw,pins}=annotations(text);
   const lines=raw.trim().split(/\r?\n/);
   if(lines[0]==='~~~skimold-table-v0'){
     ok(!pins.length);
     const t=codec.unpack(raw),book=[{name:t.name,cols:t.head.map(h=>input('',h)),rows:t.rows}];compile(book);return {book,raw,pins};
   }
   ok(lines.shift()==='~~~skimold-book-v1'&&lines.pop()==='~~~','请使用本原型导出的单个 Markdown 文件');
   const book=[];let cells=0,chars=0;
   for(let p=0;p<lines.length;){
     const meta=JSON.parse(lines[p++]);ok(Array.isArray(meta)&&[3,4].includes(meta.length));
     const [name,n,cols,options]=meta;
     ok(book.length<16&&Array.isArray(cols)&&cols.length<=128&&Number.isSafeInteger(n)&&n>=0&&n<=50000);
     cells+=n*cols.length;ok(cells<=500000);
     const w=cols.filter(stored).length;ok(w&&p+w<=lines.length,'数据列不完整');
     const t=codec.unpack(['~~~skimold-table-v0',JSON.stringify([name,n]),...lines.slice(p,p+w),'~~~'].join('\n'));
     ok(t.head.every((h,i)=>h===label(cols[i])),'字段路径与数据列不一致');
     p+=w;for(const r of t.rows)for(const v of r)chars+=v.length;ok(chars<=10000000);
     const sheet={name,cols,rows:t.rows};
     if(meta.length===4){
       ok(options&&Object.keys(options).length&&Object.keys(options).every(k=>k==='表头行数'&&Number.isSafeInteger(options[k])||k==='保留分组行'&&options[k]===true||k==='合并'&&Array.isArray(options[k])),'表格设置无效。');
       if(options.表头行数!==undefined)sheet.headerRows=options.表头行数;
       if(options.合并)sheet.merges=options.合并;
       if(options.保留分组行)sheet.grouped=true
     }
     book.push(sheet);
   }
   compile(book);
   for(const {at:[t,r,c]} of pins)ok(book[t]?.rows[r]&&book[t].cols[c],'总览表格图钉超出范围。');
   return {book,raw,pins};
 }
 const unpack=text=>read(text).book;
 function schema(s){
   return {表:s.name,行数:s.rows.length,字段:s.cols.map(c=>[label(c),c.kind]),...(s.headerRows!==undefined?{表头行数:s.headerRows}:{}),空值:'空字符串，金额缺失不计为零'};
 }
 function query(s,q={}){
   ok(q&&typeof q==='object'&&!Array.isArray(q)&&Object.keys(q).every(k=>['where','select','limit','offset','sum','count','group'].includes(k)),'查询字段无效');
   function index(name){ok(s.names.has(name),'请指定完整字段路径 '+name);return s.names.get(name)}
   const {where={},limit=10,offset=0}=q;
   ok(where&&typeof where==='object'&&!Array.isArray(where)&&Object.values(where).every(isstr),'条件需为字段到文本的映射');
   const tests=Object.entries(where).map(([k,v])=>[index(k),v]);
   const ids=[],first=headers(s).extra;s.values.forEach((r,j)=>{if(j>=first&&tests.every(([i,v])=>r[i]===v))ids.push(j)});
   const out={表:s.name,筛选:where,匹配:ids.length};
   ok(['count','sum','group','select'].filter(k=>Object.hasOwn(q,k)).length<=1,'一次仅执行一种操作');
   if(Object.hasOwn(q,'count')){ok(q.count===true);return out}
   if(Object.hasOwn(q,'sum')){
     const k=index(q.sum);ok(numeric(s.cols[k]),'仅金额、差额可求和');
     let n=0n,blank=0;
     for(const j of ids){const v=s.values[j][k];if(v==='')blank++;else n+=decimal(v)}
     return {...out,求和:q.sum,缺失:blank,合计:ids.length===blank?null:money(n)};
   }
   ok(Number.isInteger(limit)&&limit>0&&limit<=100&&Number.isInteger(offset)&&offset>=0,'页长为 1–100，偏移量不能为负');
   if(Object.hasOwn(q,'group')){
     const k=index(q.group),map=new Map();
     for(const j of ids){const v=s.values[j][k];map.set(v,(map.get(v)||0)+1)}
     return {...out,分组:q.group,组数:map.size,起点:offset,计数:[...map].slice(offset,offset+limit)};
   }
   const fields=q.select===undefined?s.cols.map(label):q.select;
   ok(Array.isArray(fields)&&fields.length>0&&new Set(fields).size===fields.length,'需指定不重复的字段');
   const cols=fields.map(index);
   return {...out,起点:offset,记录:ids.slice(offset,offset+limit).map(j=>[j+1,Object.fromEntries(cols.map(i=>[label(s.cols[i]),s.values[j][i]]))])};
 }
 function sample(n=1000){
   const base=codec.sample(n);
   const cols=[input('场次','编号'),input('场次','人物'),input('场次','地点'),input('场次','状态'),input('预算','金额','金额'),input('实际','金额','金额'),input('现场','备注'),{group:'核对',name:'结余',kind:'差额',args:[4,5]},{group:'核对',name:'负责人',kind:'关联',args:[2,'场地名录',0,1]}];
   const rows=base.rows.map(([id,who,place,time,act,status],i)=>[id,who,place,status,String(600+i%12*50)+'.00',i%19===18?'':String(510+i%17*35)+'.50',time+' · '+act]);
   return [{name:'拍摄计划',cols,rows},{name:'场地名录',cols:[input('场地','地点'),input('场地','负责人')],rows:['灯塔','电台','码头','旧街','车站','花园'].map((x,i)=>[x,['夏岚','陈言','路明','许冬','方琳','顾南'][i]])}];
 }
 return {compile,label,headers,pack,unpack,read,annotations,withPins,pinTypes,query,schema,sample,input,stored,numeric};
})();
if(typeof module!=='undefined')module.exports=Book;
