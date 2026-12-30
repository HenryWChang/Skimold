'use strict';
// Autosaving never remounts the live editor or changes its undo selection.
// Only explicit transitions (switching packages, closing) wait for a commit.
const Auto=(()=>{
 let enabled=false,writing=null,failure='',idle,deadline,checkpoint;
 let staged=null,lastDraft=0,continuation=null,closing=false,composing=false;
 const active=()=>enabled&&disk&&!demo;
 function cancelTimers(){
   clearTimeout(idle);clearTimeout(deadline);clearTimeout(checkpoint);
   idle=deadline=checkpoint=null;
 }
 function bind(value){
   cancelTimers();enabled=!!value;failure='';lastDraft=0;staged=null;
 }
 function label(){
   if(!active())return dirty?'● 有未保存的修改':disk?'已保存':'';
   return failure?'自动保存失败':writing!==null?'保存中…':dirty?'等待自动保存':'已自动保存';
 }
 function snapshot(){
   const files=Model.forDisk(p);
   Model.unpack(p.name,files);
   return {files,name:p.name,rev}
 }
 function stage(){
   checkpoint=null;
   if(!active()||!dirty||writing!==null||busy||composing)return;
   try{
     native('stageEdit',snapshot());staged=rev;
     lastDraft=Date.now();
   }catch{} // Report invalid markup at commit, after the user has paused.
 }
 function changed(){
   if(!active())return;
   failure='';
   if(writing!==null)return;
   if(!checkpoint)checkpoint=setTimeout(stage,Math.max(250,1500-(Date.now()-lastDraft)));
   clearTimeout(idle);idle=setTimeout(commit,1100);
   if(!deadline)deadline=setTimeout(commit,5000);
 }
 function finish(error=''){
   failure=error;
   const done=continuation;
   continuation=null;
   if(done)busy=false;
   status();
   if($('#unsaved'))$('#unsaved').hidden=!dirty;
   if(error&&!closing)toast('自动保存失败。'+error);
   if(done)done(!error);
 }
 function commit(){
   if(writing!==null)return;
   cancelTimers();
   if(!active()||!dirty){if(continuation)finish();return}
   if(composing){
     if(continuation)finish('请先完成输入法选字。');
     else changed();
     return;
   }
   if(busy&&!continuation){changed();return}
   try{
     const payload=staged===rev?{name:p.name,rev}:snapshot();
     staged=null;
     writing=rev;failure='';status();
     native('autoCommit',payload);
   }catch(e){writing=null;finish(e.message)}
 }
 function flush(done){
   if(!active()||!dirty){done(true);return}
   continuation=done;busy=true;
   commit();
 }
 function before(action){
   flush(ok=>{if(ok)action()});
 }
 function result(data){
   if(data.autoResult!==writing)return;
   writing=null;
   if(data.warning)toast(data.warning);
   if(data.failure){
     cancelTimers();
     if(data.autoResult!==rev){
       if(continuation){commit();return}
       changed();finish();return
     }
     finish(data.failure);return
   }
   dirty=data.autoResult!==rev;
   needsGuide=false;
   if(dirty){
     if(continuation){commit();return}
     changed();
   }
   finish();
 }
 function close(){
   if(busy){setTimeout(close,40);return}
   closing=true;
   const session=Session.capture();
   document.body.inert=true;
   flush(ok=>{
     const field=$('.longtext');
     const pendingExternal=!active()&&field&&field.value!==field.defaultValue;
     const saved=ok&&!dirty&&!composing&&!pendingExternal;
     native('finishClose',{saved,session,reason:failure||(composing?'请先完成输入法选字。':'示例或外部文件仍有修改，请先保存或另存。')});
   });
 }
 function handle(data){
   if(data.autoResult!==undefined)result(data);
   else if(data.draftWarning)toast(data.draftWarning);
   else if(data.flushOnBlur){if(!busy&&!closing&&active()&&dirty&&!failure&&!composing)commit()}
   else if(data.flushOnClose)close();
   else if(data.closeCancelled){closing=false;document.body.inert=false}
   else if(data.recoveryOffer){
     modal('上次编辑意外中断','<p>发现一份未完成保存的草稿。恢复后会在包库中新建独立副本，原包保持不变。</p>','恢复为副本',()=>{
       busy=true;native('restoreDraft');
     });
     const cancel=dialog.querySelector('[data-a="cancel"]');
     cancel.textContent='稍后';
     cancel.insertAdjacentHTML('beforebegin',btn('discardDraft','trash','丢弃草稿','','muted')+grow);
   }else return false;
   return true;
 }
 document.addEventListener('compositionstart',()=>{composing=true},true);
 document.addEventListener('compositionend',()=>{composing=false;if(active()&&dirty)changed()},true);
 return {bind,label,active,handle,before,changed,commit,failed:()=>!!failure};
})();
