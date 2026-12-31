'use strict';
// Built only for the export snapshot. Positions are UTF-8 byte ranges, so
// Node and Python can address the same Markdown, including non-BMP text.
function buildDelivery(name,files,prefix,hashes){
 const home='00-总览.md',{p,hasGuide,legacy}=Model.unpack(name,files);
 if(!hasGuide||legacy)throw Error('请先将工作包保存为当前格式。');
 const entries=[],tables=[],pins=[],marks=[],links=[],counts={categories:p.cats.length,units:0,cards:0,tables:0,pins:0};
 function size(s){
   let n=0;
   for(let i=0;i<s.length;i++){
     const c=s.codePointAt(i);
     n+=c<128?1:c<2048?2:c<65536?3:4;
     if(c>65535)i++
   }
   return n
 }
 function add(id,parent,kind,title,file,body,offset,cardPins=[]){
   const entry={id,parent,kind,title,file,parts:[],headings:[]};
   entries.push(entry);
   let line=1;
   const pos=()=>[id,line];
   const tabs=[];
   function pin(item,group){
     const {at,mark,text}=item;
     if(!at){pins.push([id,mark,text]);return}
     const [t,r,c]=at,{tid,s}=group[t];
     pins.push([id,mark,text,tid,r+1,c+1,Book.label(s.cols[c]),s.values[r][c],s.values[r][0]])
   }
   const parts=body.includes('~~~skimold-book-v1')&&
     (kind!=='贴纸'||Blocks.isTable(body))&&kind!=='类别'?Blocks.pieces(body):[body];
   parts.forEach((part,i)=>{
     const length=size(part);
     if(i%2){
       const block=Book.read(part),sheets=Book.compile(block.book),group=[];
       for(const s of sheets.values()){
         const tid='T'+(tables.length+1),skip=Book.headers(s).extra;
         const fields=s.cols.map(f=>[Book.label(f),f.kind,...(f.args||[]),
           ...(f.key?[{原列名:[f.group,f.name].filter(Boolean).join(' / ')}]:[])]);
         tables.push({id:tid,owner:id,name:s.name,rows:s.rows.length,skip,fields,file,range:[offset,length],sheet:group.length});
         group.push({tid,s});entry.parts.push(tid)
       }
       for(const item of block.pins)pin(item,group);
       if(kind==='贴纸')tabs.push(...group);
       for(let j=0;j<part.length;j++)if(part.charCodeAt(j)===10)line++
     }else if(length){
       entry.parts.push([offset,length]);
       for(const raw of part.split('\n')){
         const l=Writing.line(raw);
         if(l.h)entry.headings.push([line,l.h,Writing.text(l)]);
         for(const run of l.runs){
           if(run.mark)marks.push([...pos(),run.mark,run.text]);
           if(run.url)links.push([...pos(),run.text,run.url])
         }
         line++
       }
       line--
     }
     offset+=length
   });
   for(const item of cardPins)if(item.text.trim())pin(item,tabs)
 }
 const raw=files[home],intro=raw.indexOf('<!-- Skimold:guide-end -->\n\n')+'<!-- Skimold:guide-end -->\n\n'.length;
 if(!raw.startsWith(p.intro,intro))throw Error('总览位置校验失败');
 let cursor=intro,bytes=size(prefix)+size(raw.slice(0,intro));
 add('00',null,'总览',name,home,p.intro,bytes);
 function locate(file,value,at){
   if(at<cursor||!files[file].startsWith(value,at))throw Error('索引位置校验失败 '+file);
   bytes+=size(files[file].slice(cursor,at));cursor=at;return bytes
 }
 let homePos=intro+p.intro.length;
 for(const c of p.cats){
   const label='\n## ['+c.id+'] '+c.name+'\n\n目录：`'+Model.path(c)+'`\n\n顺序：';
   const header=raw.indexOf(label,homePos);
   if(header<0)throw Error('类别定位失败 '+c.id);
   const at=raw.indexOf('\n\n',header+label.length)+2;
   add(c.id,'00','类别',c.name,home,c.note,locate(home,c.note,at));
   homePos=at+c.note.length;
   const save=[cursor,bytes];
   for(const u of c.units){
     counts.units++;
     const file=Model.path(c,u),source=files[file];
     cursor=0;bytes=0;
     const begin=source.indexOf('\n\n')+2;
     if(Model.isDocument(u)){
       add(u.id,c.id,'文稿',u.title,file,u.intro,locate(file,u.intro,begin+'<!-- 文稿 -->\n'.length));
     }else{
       add(u.id,c.id,'板报',u.title,file,'',0);
       let start=begin;
       u.cards.forEach((card,i)=>{
         counts.cards++;
         const marker=source.indexOf('<!-- 贴纸 ',start);
         if(marker<0)throw Error('贴纸定位失败 '+u.id);
         const at=source.indexOf('\n',source.indexOf('\n',marker)+1)+1;
         add(u.id+'.'+(i+1),u.id,'贴纸',card.tag,file,card.text,locate(file,card.text,at),card.pins);
         start=at+card.text.length
       })
     }
   }
   [cursor,bytes]=save
 }
 counts.tables=tables.length;counts.pins=pins.length;
 return JSON.stringify({version:1,name,files:hashes,counts,entries,tables,marks,pins,links})
}
