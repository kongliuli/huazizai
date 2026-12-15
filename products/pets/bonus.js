window.bonuses={}
bonuses.d=(g,book)=>{
 const [bg,ink,light]=[['#fbf1d9','#194937','#bc643b'],['#e5f1ee','#143852','#c35a25'],['#fff1da','#5e2845','#a64135']][volume]
 function label(text,y,size,fill=ink,font='KaiTi'){
  g.fillStyle=fill;g.textAlign='center';g.font='bold '+size+'px '+font;g.fillText(text,540,y,895)
 }
 g.fillStyle=bg;g.fillRect(0,0,1080,1440)
 g.lineWidth=6;g.strokeStyle=ink;g.strokeRect(44,44,992,1352)
 g.strokeStyle=light;g.lineWidth=2;g.strokeRect(63,63,954,1314)
 label('毛 孩 子 故 事 馆     /     私 藏 书 票',149,38)
 label(personalize(book.title),289,84)
 g.fillStyle=ink;g.beginPath();g.arc(540,644,282,0,Math.PI*2);g.fill()
 g.save();g.translate(540,644)
 for(let i=0;i<36;i++){
  g.fillStyle=bg;g.rotate(Math.PI/18);g.fillRect(-3,236,6,i%3===0?26:13)
 }
 g.fillStyle=bg
 g.beginPath();g.moveTo(-171,-95);g.quadraticCurveTo(-72,-132,0,-72);g.quadraticCurveTo(72,-132,171,-95);g.lineTo(171,118);g.quadraticCurveTo(66,78,0,148);g.quadraticCurveTo(-66,78,-171,118);g.fill()
 g.fillStyle=light
 for(const [x,y,r] of [[-91,-36,16],[-44,-42,15],[-126,-12,13],[-15,-7,12],[-72,16,37]]){
  g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fill()
 }
 g.fillRect(55,-124,43,176)
 g.restore()
 label('第 '+chapterNums[page]+' 章　 ·　 '+bookPage().title,1030,54)
 label(['从这一天起，有了我们。','把每一程，都读成回家的路。','愿今晚的梦里有甜甜的月光。'][volume],1150,49,light)
 label('EX LIBRIS     /     '+bookPet(),1300,44,ink,'Georgia')
}
;(()=>{
 const dialog=document.querySelector('#trial')
 const find=s=>dialog.querySelector(s)
 const names=['冠军门票','时光明信片','探索护照','私人书票']
 const access=new Map()
 let key,index,theme
 const action=(label,command,primary=false)=>`<button type="button" data-command="${command}" class="${primary?'primary':''}">${label}</button>`
 function show(step){
  const reward=names[index],price=samplePart('h2').textContent.split(' · ')[0]
  const owned=access.get(key)
  let heading,copy,actions
  const display=find('canvas')
  display.hidden=true
  if(step==='start'&&!owned){
   heading='想怎样领取'+reward+'？'
   copy='免费制作和套装试印始终开放。下列选项仅演示领取流程。'
   actions=action('模拟看广告 · 领一张','ad')+action('模拟套装 · '+price,'order',true)
  }else if(step==='ad'){
   heading='激励广告演示'
   copy='此处不会播放广告。选择模拟完成即可领取一张'+reward+'，中途退出不领取。'
   actions=action('模拟播放失败','fail')+action('模拟播放完成','claim',true)
  }else if(step==='fail'){
   heading='模拟播放失败'
   copy='尚未领取奖励，原有作品和进度不变。'
   actions=action('重新选择','start')+action('重试演示','ad',true)
  }else if(step==='order'){
   heading='模拟确认 · '+price
   copy=samplePart('.plus').textContent+'，另含一张'+reward+'。确认仅在本次页面内标记领取，不创建订单、不扣款。'
   actions=action('取消','start')+action('确认模拟领取','bundle',true)
  }else{
   heading=owned==='bundle'?'模拟套装已领取':reward+'已领取'
   copy='可重复下载，刷新页面后演示领取记录清除。'
   display.hidden=false
   display.width=1080
   bonuses[ids[index]](display.getContext('2d'),theme)
   actions='<a class="primary" download="'+reward+'.png">下载'+reward+'</a>'
    +(owned==='bundle'?action('试印整套','print'):action('体验套装 · '+price,'order'))+action('重置本主题演示','reset')
  }
  find('h2').textContent=heading
  find('p').textContent=copy
  find('.options').innerHTML=actions
  if(!display.hidden)find('a').href=display.toDataURL('image/png')
  find('h2').focus({preventScroll:true})
  dialog.scrollTop=0
 }
 window.openTrial=()=>{
  index=ids.indexOf(viewer.dataset.area)
  theme=index===3?reading():index===2?currentTheme():petCatalog[ids[index]]()[printVariant()]
  key=index+'/'+(index===3?volume:theme.id)
  find('small').textContent='本地演示　/　'+(theme.name||theme.title)
  dialog.showModal()
  show('start')
 }
 dialog.onclick=e=>{
  const cmd=e.target.dataset.command
  if(!cmd)return
  if(cmd==='close'){dialog.close();return}
  if(cmd==='print'){dialog.close();printSelection();return}
  if(cmd==='reset'){access.delete(key);show('start');return}
  if(cmd==='bundle'||cmd==='claim'){
   access.set(key,cmd);show('result');return
  }
  show(cmd)
 }
 dialog.onclose=()=>{find('.options').replaceChildren();find('canvas').width=1080}
 window.addEventListener('hashchange',()=>{if(dialog.open)dialog.close()})
})()
