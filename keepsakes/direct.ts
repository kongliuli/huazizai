
function openRequestedFeature(){
 const target=location.hash.slice(4)
 if(!location.hash.startsWith('#go-')||document.querySelector('dialog[open]'))return
 if(F){
  if(target==='month')el('quick-month').click()
  if(target==='again')el('quick-again').click()
  if(target==='journal')el('quick-meal').click()
  if(/^books(-[0-3])?$/.test(target)){
   el('quick-book').click()
   if(target!=='books')el('book-tabs').children[Number(target.slice(-1))].click()
  }
 }
 if(Y){
  if(target==='letter')el('future-letter').click()
  if(target==='annual'){
   if(state.answers.some(x=>x.trim()))el('annual').click()
   else{
    el('editor').scrollIntoView({block:'center'})
    notify('先写下一段回答，再点「编排电子年刊」。')
   }
  }
 }
 if(B){
  if(target==='interview')el('interview').click()
  if(!['bio','timeline','gallery'].includes(target))return
  if(!state.notes.length){
   const hint=document.createElement('p')
   hint.id='start-guide';hint.setAttribute('role','status')
   const mode=target==='bio'?'人物小传':target==='timeline'?'家庭年表':'家庭影集'
   hint.textContent='制作'+mode+'，先写下第一段故事。'+(target==='bio'?'记得填写讲述人。':target==='timeline'?'可以只选大致年代。':'写进家书后即可为故事配图。')
   el('start-guide')?.remove()
   el('more').prepend(hint)
   hint.scrollIntoView({block:'center'})
   function afterSave(){
    if(!hint.isConnected||location.hash!=='#go-'+target){el('put').removeEventListener('click',afterSave);hint.remove();return}
    if(!state.notes.length)return
    el('put').removeEventListener('click',afterSave)
    hint.replaceChildren(btn('继续制作'+mode,()=>{hint.remove();openRequestedFeature()},true))
    hint.scrollIntoView({block:'center'})
   }
   el('put').addEventListener('click',afterSave)
   return
  }
  el('edition').click()
  el('edition-order').value=target==='bio'?'bio':target==='timeline'?'time':'original'
  el('edition-order').dispatchEvent(new Event('change'))
  if(target==='gallery')el('family-wall').open=true
 }
}
window.addEventListener('load',openRequestedFeature,{once:true})
window.addEventListener('hashchange',openRequestedFeature)
