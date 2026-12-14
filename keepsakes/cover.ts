function mountCoverStudio(){
 const panel=document.createElement('dialog')
 panel.id='cover-studio'
 panel.setAttribute('aria-label','年刊封面设计')
 panel.style.cssText='width:min(94vw,620px);padding:16px;overflow:auto'
 panel.innerHTML=`<div class="row"><strong>年刊封面</strong><button id="cover-close">返回编辑</button></div>
 <canvas width="1080" height="1440" id="cover-art" style="display:block;width:100%;max-width:38vh;height:auto;margin:12px auto"></canvas>
 <div class="row"><select id="cover-mode" aria-label="封面版式"><option value="paper">暖白手记</option><option value="night">午夜画报</option></select>
 <select id="cover-photo" aria-label="封面照片"></select></div>
 <label style="display:block;margin-top:12px">照片位置 <input type="range" id="cover-focus" min="0" max="100" style="width:100%"></label>
 <input id="cover-title" aria-label="封面标题" maxlength="16" placeholder="自拟标题，最多 16 字" style="width:100%">
 <p style="font-size:13px">只导出当前画面，不附带问答正文或其他照片。</p>
 <button id="cover-export" class="primary">保存封面 PNG</button>`
 document.body.append(panel)
 const canvas=el('cover-art'),g=canvas.getContext('2d')
 const source=el('cover-photo'),focus=el('cover-focus'),headline=el('cover-title')
 const launch=btn('设计年刊封面',()=>{
  source.replaceChildren(new Option('默认封面','-1'))
  photos.forEach((_,i)=>source.add(new Option('照片 '+(i+1),String(i))))
  headline.value='';focus.value='50'
  panel.showModal();panel.scrollTop=0
  paint()
 })
 launch.id='cover-launch'
 launch.style.margin='8px 0 0 6px'
 el('feature').append(launch)
 function paint(){
  const night=el('cover-mode').value==='night'
  const image=photos[Number(source.value)]||coverImg
  el('cover-export').disabled=!image
  if(!image)return
  const pos=Number(focus.value)/100
  const paper='#fff7e6',ink='#16253d',rust='#a13d27'
  const x=night?0:64,y=night?0:310,w=night?1080:952,h=night?1440:805
  const scale=Math.max(w/image.naturalWidth,h/image.naturalHeight)
  const sw=w/scale,sh=h/scale
  g.fillStyle=paper;g.fillRect(0,0,1080,1440)
  g.drawImage(image,(image.naturalWidth-sw)*pos,(image.naturalHeight-sh)*pos,sw,sh,x,y,w,h)
  function text(value:string,x:number,y:number,size:number,color:string,width:number,font='Microsoft YaHei'){
   g.font='bold '+size+'px '+font+',serif'
   g.fillStyle=color;g.fillText(value,x,y,width)
  }
  const title=headline.value.trim()||'这一年，慢慢走'
  if(night){
   const shade=g.createLinearGradient(0,0,0,1440)
   shade.addColorStop(0,'#071427de');shade.addColorStop(.45,'#07142725');shade.addColorStop(1,'#071427fa')
   g.fillStyle=shade;g.fillRect(0,0,1080,1440)
   text('午 夜 画 报',68,145,82,paper,625,'SimSun')
   text('NO. '+state.year,786,135,42,'#ffcc81',226,'Georgia')
   text(String(state.year),52,1080,304,paper,970,'Georgia')
   text(title,70,1242,80,paper,940,'SimSun')
   text('岁 末 特 刊    /    THE YEAR IN REVIEW',74,1360,31,'#ffcc81',930)
  }else{
   text('岁末手记',55,192,136,ink,705,'SimSun')
   text(String(state.year),751,185,100,rust,267,'Georgia')
   g.fillStyle=ink;g.fillRect(65,229,950,4)
   text('P E R S O N A L    J O U R N A L',65,277,25,ink,700)
   text('年 度 特 刊',859,278,28,rust,155)
   text(title,63,1265,84,ink,950,'SimSun')
   g.fillStyle=rust;g.fillRect(65,1326,72,7)
   text('一 年 一 册     /     化 自 在',165,1341,28,rust,800)
  }
 }
 panel.oninput=paint
 preCover.addEventListener('load',()=>{if(panel.open)paint()})
 el('cover-close').onclick=()=>panel.close()
 el('cover-export').onclick=()=>download(canvas.toDataURL(),state.year+'-年刊封面.png')
 panel.onclose=()=>{g.clearRect(0,0,1080,1440);headline.value='';source.replaceChildren()}
}
mountCoverStudio()
