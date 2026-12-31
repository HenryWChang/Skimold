'use strict';
const assert=require('node:assert/strict'),Board=require('../源码/board');
const text={},small={columns:2,width:200},table={columns:5,width:450},wide={columns:9,width:830};
const gap=16;
function check(items,heights,n){
 const spans=Board.spans(items,n,310,gap);
 const final=Board.expand(items,spans,heights,n,gap);
 const pos=Board.place(final,heights,n,gap);
 const bottom=Array(n).fill(0);
 for(let i=0;i<pos.length;i++){
   const {left,top}=pos[i],prev=pos[i-1];
   assert(final[i]>=spans[i]&&left>=0&&left+final[i]<=n);
   assert(!prev||prev.top<top||prev.top===top&&prev.left<left,'reading order');
   for(let c=left;c<left+final[i];c++){
     assert(top>=bottom[c],'overlap');
     bottom[c]=top+heights[i]+gap
   }
 }
 // Growing and shrinking a card has the same result as a fresh layout.
 if(items.length){
   const start=Math.floor(items.length/3),changed=heights.slice();
   changed[start]+=471;
   const updated=Board.place(final,changed,n,gap,pos.slice(),start);
   assert.deepEqual(updated,Board.place(final,changed,n,gap));
   assert.deepEqual(Board.place(final,heights,n,gap,updated,start),pos)
 }
 return {final,pos}
}
let run=check([table,text,text,wide,text],[670,210,240,360,160],3);
assert.deepEqual(run.final,[2,1,1,3,1]);
assert.equal(run.pos[2].left,2);assert.equal(run.pos[3].top,686);
assert.deepEqual(check([text,wide,text],[222,410,160],3).final,[3,3,1]);
assert.deepEqual(check([table,table,text],[450,410,160],3).final,[3,2,1]);
assert.deepEqual(check([text,wide,text],[215,410,160],4).final,[1,3,1]);
assert.deepEqual(check([small,text,wide,text],[250,220,420,160],2).final,[1,1,2,1]);
assert.deepEqual(check([table,text,text,wide,text],[480,210,210,410,160],4).final,[3,1,1,3,1]);
assert.deepEqual(check([table,text,text,wide,text],[380,210,210,410,160],4).final,[2,1,1,3,1]);
let seed=235;
function random(n){seed=(1664525*seed+1013904223)>>>0;return Math.floor(seed*n/4294967296)}
for(let s=0;s<300;s++){
 const items=Array.from({length:random(100)},()=>[text,text,table,small,wide,{columns:random(70)+1,width:random(4400)}][random(6)]);
 check(items,items.map(()=>random(12)?120+random(700):random(16000)+500),1+random(5))
}
const many=Array.from({length:10000},(_,i)=>[text,table,text,wide,small][i%5]);
check(many,many.map(()=>random(1000)+112),5);
console.log('PASS 300 组混排、单栏至五栏、极高贴纸、增量重排、万张贴纸坐标与顺序')
