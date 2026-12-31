'use strict';
const Model=(()=>{
 const reading=typeof module!=='undefined'?require('./reading.js'):Reading;
 const blocks=typeof module==='undefined'?Blocks:require('./blocks');
 const palette=['blue','mint','gold','violet','rose','gray'];
 const fence='<!-- 墨格目录 ';
 const key=(n,d)=>String(n).padStart(d,'0');
 const card=(tag='',text='',color='blue',pins=[])=>({tag,text,color,pins});
 const pinTypes=blocks.pinTypes;
 const pin=(mark,text='')=>({mark,text});
 function pinLine(item){
   check(pinTypes.includes(item.mark)&&!/[\r\n]/.test(item.text)&&!item.text.includes(marker),'图钉需要一行文字，且不能包含贴纸边界。');
   const editor=typeof module!=='undefined'?require('./writing.js'):Writing;
   return (item.at?'【表位 '+item.at.map(n=>n+1).join('/')+'】':'')+editor.write({h:0,runs:[item]});
 }
 function parsePin(raw){
   const m=raw.match(/^【表位 ([1-9]\d*\/[1-9]\d*\/[1-9]\d*)】(.*)$/);
   return m?{...parseBody(m[2]),at:m[1].split('/').map(n=>Number(n)-1)}:parseBody(raw)
 }
 function parseBody(raw){
   const bold=raw.match(/^\*\*(.+)\*\*$/);
   if(bold)return pin('强调',bold[1]);
   const m=raw.match(/^【(禁止|注意|建议)】(.+)$/);
   check(m,'图钉格式不完整，请核对所在贴纸。');
   return pin(m[1],m[2]);
 }
 const blank=name=>({name,intro:'# '+name+'\n\n## 全包提醒\n\n【必须】按目录顺序通读全部素材，按单元编号区分内容。\n',cats:[],nc:1,nu:1});
 function category(p,name,note=''){const c={id:'C'+key(p.nc++,2),name,note,units:[]};p.cats.push(c);return c}
 function addUnit(p,c,title,content){
   check(p.cats.includes(c),'分文件必须放在类别文件夹内。');
   const u={id:'U'+key(p.nu++,3),title,...content};
   c.units.push(u);return u
 }
 const unit=(p,c,title,cards=[card()])=>addUnit(p,c,title,{kind:'board',cards});
 const manuscript=(p,c,title,intro='')=>addUnit(p,c,title,{kind:'document',intro});
 const isDocument=u=>u?.kind==='document';
 const path=(c,u)=>'素材/'+c.id+'/'+(u?u.id+'.md':'');
 const lookup=(p,id)=>p.cats.map(c=>({c,u:c.units.find(u=>u.id===id)})).find(o=>o.u||o.c.id===id)||{};
 function check(x,msg){if(!x)throw Error(msg)}
 const marker='<!-- 贴纸 ';
 const docMarker='<!-- 文稿 -->\n';
 function checkBody(text,id){
   check(!text.includes(marker)&&!/^【单元(?:开始|结束)[^\n]*】\s*$/m.test(text)&&!text.includes('\r'),id+' 正文含保留的边界标记或回车符，请给示例标记加引用符 >。')
 }
 function file(c,u){
   const k=c.id+'/'+u.id;
   const wrap=body=>'【单元开始 '+k+'】\n# '+u.title+'\n\n'+body+'\n【单元结束 '+k+'】\n';
   if(isDocument(u)){
     check(typeof u.intro==='string'&&!('cards' in u),u.id+' 文稿结构不完整。');
     checkBody(u.intro,u.id);blocks.validate(u.intro);
     return wrap(docMarker+u.intro)
   }
   check(u.kind==='board'&&u.cards?.length&&!('intro' in u),u.id+' 板报需要至少一张贴纸。');
   const body=u.cards.map(a=>{
     checkBody(a.text,u.id);
     check(!a.tag.includes(marker)&&!/[\r\n]/.test(a.tag),'标签不能包含换行或保留标记');
     // Count only saved rows. Never infer pins from Markdown in the original body.
     blocks.validate(a.text,a);
     const pins=a.pins.filter(row=>row.text.trim()).map(pinLine);
     const count=pins.length?' 图钉='+pins.length:'';
     const tail=pins.length?'\n\n'+pins.join('\n'):'';
     return marker+a.color+count+' -->\n'+(a.tag?'## '+a.tag:'')+'\n'+a.text+tail
   }).join('\n\n');
   return wrap(body);
 }
 function toc(p){
   return fence+p.nc+' '+p.nu+' -->\n'+p.cats.map(c=>'## ['+c.id+'] '+c.name+'\n\n目录：`'+path(c)+'`\n\n顺序：'+(c.units.map(u=>'`'+u.id+'.md`').join(' → ')||'（空）')+'\n\n'+c.note).join('\n\n');
 }
 function pack(p){
   const out={};
   blocks.validate(p.intro);
   check(!p.intro.includes(fence),'总览包含保留的目录标记。');
   for(const c of p.cats){
    check(c.name.trim()&&!/[\r\n]/.test(c.name)&&!c.name.includes(fence)&&!/^## \[C\d+\] /m.test(c.note)&&!c.note.includes(fence),c.id+' 名称或说明含保留格式。');
    for(const u of c.units){
     check(u.title.trim()&&!/[\r\n]/.test(u.title)&&!u.title.includes(marker),u.id+' 需要有效的分文件标题。');
     out[path(c,u)]=file(c,u);
    }
   }
   out['00-总览.md']=p.intro+'\n\n'+toc(p)+'\n';return out;
 }
 function forDisk(p){return reading.attach(p,pack(p))}
 function unpack(name,diskFiles){
   const {body:files,hasGuide,upgradedOverview=null}=reading.extract(diskFiles);
   const v1=upgradedOverview!==null;
   const raw=files['00-总览.md'];check(typeof raw==='string','缺少 00-总览.md');
   const p=blank(name),idx=raw.indexOf(fence),legacy=idx<0;
   const meta=legacy?null:raw.slice(idx).match(/^<!-- 墨格目录 (\d+) (\d+) -->\n/);
   check(legacy||meta,'目录版本无法识别。');
   const s=legacy?raw:raw.slice(idx+meta[0].length,-1);
   const blocks=s.split(/^## \[(C\d{2,})\] /m);
   p.intro=legacy?blocks[0].trimEnd()+'\n':raw.slice(0,idx-2);
   let seen=new Set(),used=new Set(['00-总览.md']);
   for(let i=1;i<blocks.length;i+=2){
     const id=blocks[i],b=blocks[i+1],n=b.indexOf('\n'),name=b.slice(0,n);
     check(n>0&&!seen.has(id),'重复或无效的类别 '+id);seen.add(id);
     const c={id,name,note:'',units:[]};p.cats.push(c);
     const fmt='\n\n目录：`'+path(c)+'`\n\n顺序：';
     check(b.slice(n).startsWith(fmt),id+' 的目录路径与类别不符。');
     const rest=b.slice(n+fmt.length),sep=rest.indexOf('\n\n');
     check(sep>=0,id+' 缺少类别说明分隔。');
     const line=rest.slice(0,sep);
     c.note=rest.slice(sep+2);if(i+2<blocks.length)c.note=c.note.slice(0,-2);
     if(legacy)c.note=c.note.trimEnd();
     const names=line==='（空）'?[]:line.split(' → ');
     for(const nm of names){
       const m=nm.match(/^`(U\d{3,})\.md`$/);check(m&&!seen.has(m[1]),id+' 顺序中存在重号或格式错误。');
       const uid=m[1];seen.add(uid);
       const k=id+'/'+uid,f=path(c,{id:uid}),text=files[f];used.add(f);
       const pre='【单元开始 '+k+'】\n# ',post='\n【单元结束 '+k+'】\n';
       check(text&&text.startsWith(pre)&&text.endsWith(post),k+' 文件缺失或边界不匹配。');
       const content=text.slice(pre.length,-post.length),mid=content.indexOf('\n\n');
       check(mid>0,k+' 标题和正文之间需要空一行。');
       const title=content.slice(0,mid),body=content.slice(mid+2);
       if(!legacy&&!v1&&body.startsWith(docMarker)){
         c.units.push({id:uid,title,kind:'document',intro:body.slice(docMarker.length)});
         continue
       }
       const cards=legacy?[card('',body)]:body.split('\n\n'+marker).map((chunk,j)=>{
          const match=(j?marker+chunk:chunk).match(/^<!-- 贴纸 (\w+)(?: 图钉=([1-9]\d*))? -->\n(?:## ([^\n]*))?\n([\s\S]*)$/);
          check(match&&palette.includes(match[1]),k+' 贴纸标记不完整。');
          const count=Number(match[2]||0),pins=[];
          let content=match[4];
          if(count){
            const start=content.lastIndexOf('\n\n');
            check(start>=0,k+' 缺少图钉分隔行。');
            const rows=content.slice(start+2).split('\n');
            check(rows.length===count,k+' 图钉数量和标记不一致。');
            for(const row of rows)pins.push(v1?parseBody(row):parsePin(row));
            content=content.slice(0,start);
          }
          return card(match[3]||'',content,match[1],pins);
       });
       c.units.push({id:uid,title,kind:'board',cards});
     }
   }
   check(Object.keys(files).every(k=>used.has(k)),'包中有未列入总览的文件，请先核对。');
   for(const id of seen){const k=id[0]==='C'?'nc':'nu';p[k]=Math.max(p[k],Number(id.slice(1))+1)}
   if(meta){
    check(+meta[1]>=p.nc&&+meta[2]>=p.nu&&+meta[1]<1e8&&+meta[2]<1e8,'编号计数不匹配。');
    p.nc=+meta[1];p.nu=+meta[2];
   }
   // A literal table example in a v1 manuscript must never become live data.
   if(v1)check(!Object.values(files).some(s=>/^~~~skimold-book-v1$/m.test(s)),
      '旧版原文与新版表格起始标记冲突，无法保证无损转换。原包已保留。');
   const result=pack(p);
   if(!legacy)check(Object.keys(files).every(k=>files[k]===result[k]),'格式已在外部改变，无法无损读取。请先核对原稿。');
   if(hasGuide){
     const expected=reading.attach(p,result);
     const source=v1?{...diskFiles,'00-总览.md':upgradedOverview}:diskFiles;
     check(!legacy&&Object.keys(expected).every(k=>source[k]===expected[k]),'包末核对与实际内容不一致，请检查文件是否缺失或被外部改动。');
   }
   return {p,legacy,hasGuide,upgradedOverview};
 }
 // Keep stable identifiers. Only the directory part of a moved unit changes.
 function reorder(p,source,target,where){
   const a=lookup(p,source),b=lookup(p,target);
   if(!a.c||!b.c||source===target)return null;
   if(where==='inside'){
     if(!a.u||b.u)return null;
   }else if(!['before','after'].includes(where)||!!a.u!==!!b.u)return null;
   const from=a.u?a.c.units:p.cats,to=a.u?b.c.units:p.cats;
   const original=from.indexOf(a.u||a.c);
   let index=where==='inside'?to.length:to.indexOf(b.u||b.c)+(where==='after'?1:0);
   if(from===to&&original<index)index--;
   if(from===to&&original===index)return null;
   const oldPath=a.u&&from!==to?path(a.c,a.u):null;
   const newPath=oldPath?path(b.c,a.u):null;
   const rewrite=s=>!oldPath||!s.includes(oldPath)?s:blocks.plain(s,v=>v.replace(
     /(\[[^\]\n]+\]\()(素材\/C\d+\/U\d+\.md)\)/g,
     (raw,start,dest)=>dest===oldPath?start+newPath+')':raw));
   if(oldPath){
     p.intro=rewrite(p.intro);
     for(const c of p.cats){
       c.note=rewrite(c.note);
       for(const u of c.units)if(isDocument(u))u.intro=rewrite(u.intro)
     }
   }
   to.splice(index,0,...from.splice(original,1));
   return {oldPath,newPath,rewrite,parent:a.u?b.c.id:null};
 }
 // Imported archives must already satisfy the current on-disk protocol.
 function prepareImport(name,files,dirs){
   check(typeof files['00-总览.md']==='string','缺少 00-总览.md。');
   const {p,legacy,hasGuide,upgradedOverview}=unpack(name,files);
   check(hasGuide&&!legacy,'缺少当前版本的内置阅读规则，请用兼容的 Skimold 版本重新导出。');
   const expected=new Set(p.cats.map(c=>c.id));
   check(expected.size===dirs.length&&new Set(dirs).size===dirs.length&&dirs.every(id=>expected.has(id)),'类别目录与总览不符，可能缺少空类别或含有多余目录。');
   return upgradedOverview;
 }
 function validateImport(name,files,dirs){
   prepareImport(name,files,dirs);
   return true;
 }
 function demo(){
  const p=blank('潮汐电台');
  p.intro='# 潮汐电台 · 采集计划\n\n## 本期方向\n从[清晨的码头](素材/C01/U001.md)出发，沿着海岸线记录一座城市醒来的过程。\n这一期，我们想听见**潮水退去后的第一批声音**。\n\n### 现场约定\n录音时，【禁止】**不要打断现场对话**，让声音自然延续。\n【注意】保留环境声的远近变化。\n【建议】每次换机位，多录十秒空白环境声。\n\n### 文件命名\n按时间、地点和声音来源命名。\n【示例】05:40 · 东码头 · 缆绳与木桩\n';
  let c=category(p,'现场采集','按采集顺序记录地点、声音和现场条件。');
  unit(p,c,'清晨的码头',[
   card('环境底声','05:40，潮水刚退。水拍在栈桥的木桩上，每隔几秒就有一声很轻的回响。\n\n留一段没有人声的空镜。','blue'),
   card('近景细节','渔船靠岸时，绳索从金属环里滑过。\n\n试着把这道短促的摩擦声，和远处持续的汽笛声放在一起。','mint'),
   card('时间标记','06:10  第一班渡轮离港\n06:18  岸边的早餐摊开火\n06:35  木推车经过栈桥','gold'),
   card('待补录','防波堤背风的一侧，声音会有什么变化？\n\n下次带上防风罩，再录一组对照。','violet')]);
  const notes=c.units[0].cards;
  notes[0].pins=[pin('强调','保留潮水与木桩的自然回声。')];
  notes[1].pins=[pin('禁止','不要覆盖绳索摩擦的起音。')];
  notes[2].pins=[pin('注意','时间以录音机的时钟为准。')];
  notes[3].pins=[pin('建议','多录一段背风面的环境声。')];
  unit(p,c,'旧街的午后',[card('巷口','遮阳篷被风吹起，车铃从左向右经过。','gold')]);
  unit(p,c,'灯塔入夜',[card('远处','记录风停下来的十秒钟。','violet')]);
  c=category(p,'声音设计','以下均为尝试，尚未确定。');unit(p,c,'片头与过渡',[card('片头','先听见潮水，再让码头的轮廓慢慢显现。','mint')]);
  c=category(p,'制作备忘');unit(p,c,'录音清单',[card('设备','录音机、备用电池、防风罩。','blue')]);return p
 }
 return {prepareImport,validateImport,reorder,pack,forDisk,unpack,toc,file,blank,unit,manuscript,isDocument,category,lookup,path,card,demo,palette,pin,pinTypes};
})();
if(typeof module!=='undefined')module.exports=Model;
