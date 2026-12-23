(() => {
 const lib=$('story-library'),list=$('story-list'),themes=window.filmStories;
 const fields=['from','to','tag0','tag1','tag2','closing','story-heading'];
 let chosen=0,pick=0,back=null,loaded=false;
 function snapshot(){
  return {count,layout,tone,inDemo,storyCode,storyLine,photos:photos.map(p=>p?{...p}:p),text:fields.map(id=>$(id).value)}
 }
 function drawMiniView(){
  $('mini-view').getContext('2d').drawImage(printScene(Math.max(0,storyCode),0,144),0,0,94,94);
 }
 function showStatus(deferCanvas=false){
  const f=themes[storyCode];
  $('story-use').hidden=!f;$('undo-story').hidden=!back;
  $('theme-title').textContent=f?'换一卷主题':'从一卷故事开始';
  if(!deferCanvas)drawMiniView();
  if(!f)return;
  $('selected-story').textContent=f.name;
  $('shotlist').replaceChildren();
  f.frames.forEach(t=>{let el=document.createElement('li');el.textContent=t;$('shotlist').append(el)})
 }
 function choose(k,j=0){
  chosen=k;pick=j;const entry=themes[k];
  for(let i=0;i<list.children.length;i++)list.children[i].setAttribute('aria-pressed',String(i===k));
  $('selected-title').textContent=entry.name;
  $('theme-meta').textContent=presets[entry.layout].name+' · '+tones[entry.filter][0];
  $('intent').textContent=entry.note;
  $('trail').replaceChildren();
  entry.frames.forEach((t,i)=>{
   const li=document.createElement('li'),label=document.createElement('span'),canvas=printScene(k,i,230);
   li.dataset.frame=String(i+1).padStart(2,'0');
   canvas.setAttribute('aria-hidden','true');label.textContent=t;li.append(canvas,label);$('trail').append(li)
  });
  $('end-opts').replaceChildren();
  entry.ends.forEach((t,i)=>{
   const b=document.createElement('button');b.textContent=t;b.setAttribute('aria-pressed',String(i===j));
   b.onclick=()=>{pick=i;for(const [ix,item] of Array.from($('end-opts').children).entries())item.setAttribute('aria-pressed',String(ix===i))};
   $('end-opts').append(b)
  });
 }
 $('pick-story').onclick=()=>{
  if(busy)return;
  if(!loaded){
   for(const [i,t] of themes.entries()){
    const el=document.createElement('button');
    el.textContent=t.name;el.dataset.volume=String(i);el.dataset.volNo='VOL.'+String(i+1).padStart(2,'0');el.style.setProperty('--spot',t.ink);el.onclick=()=>choose(i);list.append(el)
   }
   loaded=true;
  }
  choose(storyCode<0?0:storyCode,storyLine);
  lib.showModal();lib.scrollTop=0
 };
 $('story-close').onclick=()=>lib.close();
 lib.onclick=e=>{if(e.target===lib)lib.close()};
 function apply(sample){
  if(busy)return;
  const t=themes[chosen];
  const commit=()=>{
   ensureFilmReady();
   const images=sample?Array.from({length:4},(_,i)=>item(printScene(chosen,i))):null;
   back=snapshot();
   window.dispatchEvent(new Event('film:new'));
   if(sample){photos.splice(0,photos.length,...images);inDemo=true;count=4}
   storyCode=chosen;storyLine=pick;
   fields.forEach((id,i)=>$(id).value=[...t.points,...t.words,t.ends[pick],t.style][i]);
   layout=t.layout;tone=t.filter;
   refresh();showStatus();lib.close();window.scrollTo(0,0)
  };
  if(sample&&(!inDemo||storyCode>=0||$('closing').value!=='那些在路上的日子，后来都成了光。'||$('tag0').value!=='远方'||$('tag1').value!=='晴天'||$('tag2').value!=='慢慢走'||$('from').value!=='海边'||$('to').value!=='山间')){
   window.filmConfirm('套用这卷样片？','替换当前编辑页的照片和文字？可以在本页还原上一次内容。如果还有未保存的作品，建议先保存草稿。','替换当前页',commit);return;
  }
  if(!sample){
   window.filmConfirm('换用这卷装帧？','保留照片、顺序和裁切，换用这卷的标题、结语、色调与装帧？','确认换用',commit);return;
  }
  commit();
 }
 $('use-samples').onclick=()=>apply(true);
 $('use-design').onclick=()=>apply(false);
 $('switch-end').onclick=()=>{
  const story=themes[storyCode];
  if(!story)return;
  const step=()=>{storyLine=(storyLine+1)%story.ends.length;$('closing').value=story.ends[storyLine];draw()};
  if(!story.ends.includes($('closing').value)){
   window.filmConfirm('替换当前结语？','把当前结语换成主题示例？','换一句',step);return;
  }
  step();
 };
 $('story-heading').oninput=()=>{cancelAnimationFrame(redrawId);redrawId=requestAnimationFrame(draw)};
 $('undo-story').onclick=()=>{
  if(!back||busy)return;
  window.filmConfirm('还原上一页？','恢复到上次切换前的画面？切换后未保存的修改将不再保留。','确认还原',()=>{
   if(!back||busy)return;
   const s=back;back=null;
   fields.forEach((id,i)=>$(id).value=s.text[i]);
   count=s.count;layout=s.layout;tone=s.tone;inDemo=s.inDemo;storyCode=s.storyCode;storyLine=s.storyLine;
   photos.splice(0,photos.length,...s.photos);
   window.dispatchEvent(new Event('film:new'));showStatus();refresh();window.scrollTo(0,0)
  });
 };
 addEventListener('story:restored',()=>{back=null;showStatus()});
 showStatus(true);
 const scheduleMini=()=>requestAnimationFrame(drawMiniView);
 if(document.readyState==='complete')scheduleMini();
 else document.addEventListener('DOMContentLoaded',scheduleMini,{once:true});
 const requested=new URLSearchParams(location.search).get('story');
 if(requested&&/^[1-9]\d*$/.test(requested)&&Number(requested)<=themes.length&&!location.hash){
  $('pick-story').click();choose(Number(requested)-1,0);
  lib.scrollTop=0;
 }
})();
