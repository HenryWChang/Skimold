'use strict';
// All sizes are view state. The table reports its unexpanded column widths,
// so enlarging a card can never feed back into its space requirement.
const BoardLayout=(()=>{
 function spans(items,columns,track,gap){
   return items.map(({columns:count,width})=>{
     if(!count)return 1;
     const min=count>=8?3:count>3?2:1;
     return Math.min(columns,Math.max(min,Math.ceil((width+36+gap)/(track+gap))))
   })
 }

 // The skyline stores the next free y in each column. Reading order is
 // lexicographic (top, left). Never put a later card into an earlier hole.
 function place(widths,heights,columns,gap,positions=[],first=0){
   const before=positions[first-1];
   const bottom=before?before.bottom.slice():Array(columns).fill(0);
   for(let i=first;i<widths.length;i++){
     const span=widths[i],prev=positions[i-1];
     let top=Infinity,left=0;
     for(let x=0;x<=columns-span;x++){
       let y=prev?prev.top+(x<=prev.left?gap:0):0;
       for(let j=x;j<x+span;j++)y=Math.max(y,bottom[j]);
       // Prefer the leftmost of two near-level columns, except on a shared line.
       if(y<top-gap||(y===prev?.top&&y<top)){top=y;left=x}
     }
     bottom.fill(top+heights[i]+gap,left,left+span);
     positions[i]={left,top,bottom:bottom.slice()}
   }
   return positions
 }

 // Inspect consecutive cards sharing a top edge. Expand into a blank strip
 // only when nothing above or below needs it, including stacked short notes.
 function expand(items,widths,heights,columns,gap){
   const positions=place(widths,heights,columns,gap);
   const next=Array(columns).fill(Infinity),result=widths.slice();
   for(let end=widths.length;end>0;){
     let start=end-1;
     const {top,left}=positions[start];
     let right=left+widths[start];
     while(start>0&&positions[start-1].top===top&&
       positions[start-1].left+widths[start-1]===positions[start].left)start--;
     const from=positions[start].left;
     if(end<widths.length){
       const tables=[];
       let limit=0;
       for(let i=start;i<end;i++){
         if(items[i].columns)tables.push(i);
         limit=Math.max(limit,top+heights[i]+gap)
       }
       // Moving a neighbour sideways must also leave room for the cards under it.
       const before=positions[start-1]?.bottom;
       let free=right;
       while(free<columns&&(!before||before[free]<=top)&&next[free]>=limit)free++;
       if(next.slice(from,free).every(y=>y>=limit)){
         for(let k=0;k<free-right;k++){
           const index=tables.length?tables[k%tables.length]:start+k%(end-start);
           result[index]++
         }
         right=free;
         // A tall table can share its side with a stack of shorter notes.
         // Allow at most half a gutter of extra height for a near fit.
         if(from===0&&right===columns&&end-start>=3){
           const tall=tables.find(i=>top+heights[i]+gap===limit);
           if(tall!==undefined){
             const group=result.slice(start,end),sizes=heights.slice(start,end);
             while(++group[tall-start]<columns){
               const trial=place(group,sizes,columns,gap);
               if(Math.max(...trial.at(-1).bottom)>limit-top+gap/2)break;
               result[tall]++
             }
           }
         }
       }
     }
     next.fill(top,from,right);
     end=start
   }
   return result
 }
 return {spans,place,expand}
})();
if(typeof module!=='undefined')module.exports=BoardLayout;
