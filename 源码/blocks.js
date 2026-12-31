'use strict';
const Blocks=(()=>{
 const B=typeof module==='undefined'?Book:require('./book');
 const rx=/^~~~skimold-book-v1\n[\s\S]*?^~~~$/gm;
 const isTable=s=>s.startsWith('~~~skimold-book-v1\n')&&s.endsWith('\n~~~');
 const pieces=s=>s.split(new RegExp('('+rx.source+')','gm'));
 const encode=b=>B.pack(b).trimEnd();
 function validate(s,card){
   if(!s.includes('~~~skimold-book-v1')&&!card?.pins.some(x=>x.at))return;
   if(card&&!isTable(s)){
     if(card.pins.some(x=>x.at))throw Error('图钉缺少表格。');
     return;
   }
   const parts=pieces(s);
   if(card&&parts.length!==3)throw Error('表格贴纸需要一份完整的表格。');
   for(let i=0;i<parts.length;i++){
     if(!(i%2)){
       if(!card&&/^~~~skimold-book-v1$/m.test(parts[i]))throw Error('文稿表格不完整。');
       continue
     }
     const {book,pins}=B.read(parts[i]);
     if(card&&pins.length)throw Error('贴纸图钉需要保存在贴纸末尾。');
     for(const pin of card?.pins||[]){
       if(!pin.at)continue;
       const [tab,r,c]=pin.at;
       if(pin.at.length!==3||!pin.at.every(v=>Number.isSafeInteger(v)&&v>=0)||!book[tab]?.rows[r]||!book[tab].cols[c])throw Error('表格图钉超出范围。')
     }
   }
 }
 function plain(s,fn){return !s.includes('~~~skimold-book-v1')?fn(s):pieces(s).map((part,i)=>i%2?part:fn(part)).join('')}
 function overviewPins(intro){
   if(!intro.includes('图钉'))return [];
   return pieces(intro).flatMap((part,i)=>i%2?B.annotations(part).pins.map(pin=>({...pin,block:(i+1)/2})):[])
 }
 return {pieces,isTable,encode,validate,plain,overviewPins,pinTypes:B.pinTypes}
})();
if(typeof module!=='undefined')module.exports=Blocks;
