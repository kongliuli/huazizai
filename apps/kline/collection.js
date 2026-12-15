(() => {
'use strict';
const script=document.currentScript.src,root=document.getElementById('root'),$=(s,c=document)=>c.querySelector(s),all=(s,c=document)=>[...c.querySelectorAll(s)];
const esc=s=>String(s).replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[k]);
function watch(update){
 let raf=false;
 const again=()=>{if(!raf){raf=true;requestAnimationFrame(()=>{raf=false;update()})}};
 new MutationObserver(again).observe(root,{childList:true,subtree:true,attributes:true,attributeFilter:['aria-pressed','data-profile-scope']});
 again()
}
function row(container,id,html,before){
 if(!container||$('.edition-'+id,container))return;
 const el=document.createElement('div');el.className='edition edition-'+id;el.innerHTML=html;
 if(before&&before.parentNode===container)container.insertBefore(el,before);else container.appendChild(el);
 return el;
}
const font='Georgia,"Songti SC","SimSun",serif',body='"PingFang SC","Microsoft YaHei",sans-serif';
function art(){
 const c=document.createElement('canvas');c.width=1080;c.height=1440;
 const g=c.getContext('2d');
 const box=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(x,y,w,h)};
 const line=(x,y,X,Y,col,n=2)=>{g.beginPath();g.strokeStyle=col;g.lineWidth=n;g.moveTo(x,y);g.lineTo(X,Y);g.stroke()};
 const circle=(x,y,r,col)=>{g.fillStyle=col;g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fill()};
 const text=(str,x,y,size,col,face=body,weight=400,align='left',max=932)=>{
   g.font=weight+' '+size+'px '+face;g.textAlign=align;g.textBaseline='middle';g.fillStyle=col;g.fillText(str,x,y,max)
 };
 const wrap=(str,x,y,w,size,line,col,limit=5,face=body)=>{
   g.font='400 '+size+'px '+face;
   const arr=[];let v='';
   for(const ch of str){if(v&&g.measureText(v+ch).width>w){arr.push(v);v=ch}else v+=ch}
   if(v)arr.push(v);
   if(arr.length>limit)arr[limit-1]=arr[limit-1].slice(0,-1)+'…';
   arr.slice(0,limit).forEach((s,i)=>text(s,x,y+i*line,size,col,face,400,'left',w));
   return y+Math.min(limit,arr.length)*line;
 };
 return {c,g,box,line,text,circle,wrap}
}
function image(url){return new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=reject;img.src=url})}
function preview(c,title,privacy){
 const opener=document.activeElement;
 const el=document.createElement('dialog');el.className='edition edition-preview';el.setAttribute('aria-label','专题卡预览');
 const url=c.toDataURL('image/png');
 el.innerHTML=`<header><h2>核对专题卡</h2><button type="button" aria-label="关闭专题卡预览">关闭</button></header><img src="${url}" alt="${esc(title)}"><p>${esc(privacy)} 手机可长按图像保存。</p><a href="${url}" download="${esc(title)}.png">下载专题卡 PNG</a>`;
 document.body.append(el);
 $('button',el).onclick=()=>el.close();
 el.addEventListener('click',e=>{
  if(e.target!==el)return;
  const r=el.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)el.close();
 });
 el.onclose=()=>{el.remove();(opener?.isConnected?opener:anchor)?.focus({preventScroll:true})};
 el.showModal()
}
const prompts=[
 ['家与日常','最后一次走旧路','有条路走了几百遍，直到最后一天才注意到墙上的字。','那一年，哪条路你后来很少再走？','离开前，路旁有什么反复出现的声音或气味？','现在把那一段路重走一遍，你会在哪儿停一下？','巷口的修鞋摊撤掉那天，我把剩下半程走得很慢。','离开时没想过，这是最后一次经过'],
 ['家与日常','抽屉里留下的东西','一次收拾桌面，有人扔掉一摞笔记，却留下一张旧车票。','给抽屉里一件旧东西写个名字。','它上一次被用到，是和谁、为了哪件小事？','还要再留一年吗？想把它放在哪个位置？','褪色的存车牌。以前接我放学的人，总把它夹在手表带里。','清抽屉的时候，我留下了一件东西'],
 ['家与日常','一顿饭的分工','从列菜单到关厨房的灯，一顿饭里有很多没写在食谱里的事。','选一顿饭，先写谁最早动手。','哪一道小工序以前总被你忽略？','下一次再坐上同一张桌子，你愿意接手什么？','外婆不再掌勺以后，我才知道她买菜前会挨个问谁回来吃。','那一桌菜端上来以前'],
 ['学习与工作','第一稿以前','打开空白文档的前一小时，也许比最后的一行落款更难记。','那一年，你第一次交出了什么？','说一个当时不敢交出去的原因。','哪条反馈让你真的动了手？改了哪一处？','交上第一篇社刊稿前，我删掉了三段开头。编辑说，先把人写出来。','交出第一稿那天'],
 ['学习与工作','换过一次办法','做了很多遍仍然不顺手的事，有时只换了一个次序。','把原来的做法写成两个动作。','在哪一步你决定停下或换方向？','新办法节省了什么，又增加了什么麻烦？','我把晚上的背词挪到早班车上。少刷了几站手机，也得多带一张纸卡。','有件事，我后来换了个顺序'],
 ['学习与工作','有人把位置让出来','一次会议、一轮排班，或有人把你叫到前面。','那一次，谁让你自己来试？','你接过来后第一句问的是什么？','如今把同一件事交给新人，最想多说哪句话？','师傅让我自己接第一通客诉电话。我先问他，听不清名字可以再问一次吗？','第一次有人把这件事交给我'],
 ['关系与对话','没有说完的半句','挂电话以后，脑子里还有一句话。可以只记自己的那一半。','你记得自己当时具体说了什么吗？','哪半句话最后没说出口？','现在给它另写一个结尾，先不必发给任何人。','我说“那就下次吧”，其实还想补一句，我已经走到车站了。','那次对话结束得有点早'],
 ['关系与对话','被记住的小习惯','有些照顾小到要等第二次出现，才发现有人一直在记。','谁替你留意过一件小事？可以只写称呼。','你是怎样发现对方一直记得的？','同样不起眼的事里，你有哪些也想替人记住？','咖啡店老板连续两次把冰块单放，第二次我才反应过来。','原来有人一直记得'],
 ['关系与对话','一段合得来的沉默','可以不说话的十分钟，有时能把一段关系写得更清楚。','那一回你们并排坐在哪里？','没人讲话的时候，各自在做什么？','如果以后再见，你想保留哪一种相处方式？','我们坐在阳台上，一个人翻书，一个人剥橘子。两个人都没问时间。','我记得一段不必找话说的时间'],
 ['转折与取舍','先停下的一件事','日程表里突然空出一个晚上。把它腾出来的是哪个决定？','当时停下了哪一件固定安排？','最先感受到的变化是什么？','空出来的位置后来被什么填上了？','停上周三晚课后，才发现楼下的花店每周三进新花。','有一个晚上突然空了出来'],
 ['转折与取舍','计划外的一天','赶不上车，错过预约，临时改道。意外后的下一步值得一记。','原本那一天应该怎么过？','哪一刻你意识到行程要变了？','后来发生的哪件事，原计划里装不下？','错过渡轮后，我在岸边等了四十分钟，看见码头第一次亮灯。','本来那天我打算'],
 ['转折与取舍','把选择留在当时','回看一次选择，先遮住后来才知道的答案。','当时摆在面前的两条路是什么？','只写那一天能确定的一件事实。','哪条消息是后来才知道的？分开写，会怎样看当时的自己？','我选了离家近的实习。那时只知道父亲每周要去复诊，后来才知道病情稳定了。','把后来才知道的事先放到一边']
];
const d=document.createElement('dialog');d.className='edition memory-guide';d.setAttribute('aria-label','一年一页 · 复盘题');document.body.append(d);
const groups=Array.from(new Set(prompts.map(t=>t[0])));
let idx=0,year=0,anchor=null,editing=null,drafts={};
const draftDriver=HZZ.storage('kline.records');
let draftKey='',baseline=null;
function draftPayload(){
 return JSON.stringify({answers:Object.fromEntries(Object.entries(drafts).filter(([,row])=>row.some(x=>x.trim()))),order:draftOrder.map(({key,checked})=>({key,checked}))})
}
function hasWords(){return Object.values(drafts).some(row=>row.some(x=>x.trim()))}
function dirtyDraft(){return hasWords()&&draftPayload()!==baseline}
function draftStatus(message){
 const status=$('[data-draft-state]',d);
 if(!status)return;
 $('[data-draft-save]',d).disabled=!hasWords()||!draftKey;
 for(const selector of ['[data-draft-read]','[data-draft-delete]'])$(selector,d).disabled=!baseline;
 status.textContent=(draftDriver.mode==='memory'?'仅本页暂存，刷新后清空。':'明文存于本机，不含在年表备份中。')+(message||(!draftKey?'当前年表不可保存，请下载文字。':dirtyDraft()?'当前试写有未保存的更改。':baseline?'此年已有一份试写。':'尚未保存试写。'))
}
function draftAction(action){
 try{
  if(!draftKey||currentYear()!==year||!anchor.isConnected||draftKey!=='hzz:review:v1:'+anchor.closest('.life-notes')?.dataset.draftScope+':'+year)throw Error('年表已变化，请重新打开。');
  const old=draftDriver.getItem(draftKey);
  if(old!==baseline)throw Error('其他页面已更改草稿，请先下载文字再重新打开。');
  if(action==='read'){
   if(dirtyDraft()&&!confirm('恢复会替换本次面板中的文字，继续吗？'))return;
   const {answers,order}=JSON.parse(old);
   if(!answers||!Array.isArray(order)||Object.entries(answers).some(([id,row])=>!/^([0-9]|1[01])$/.test(id)||!Array.isArray(row)||row.length!==3||row.some(v=>typeof v!=='string'||v.length>220))||order.some(v=>!v||typeof v.key!=='string'||typeof v.checked!=='boolean'))throw Error('无法读取试写。');
   drafts=answers;draftOrder=order;page(Number(Object.keys(answers)[0]||0));draftStatus('已恢复文字及整理顺序。');return
  }
  if(action==='delete'){
   if(!confirm('删除本年保存的复盘试写？当前面板里的文字仍保留。'))return;
   draftDriver.removeItem(draftKey);baseline=null;draftStatus('已删除保存的试写。');return
  }
  if(old&&!confirm('用本次所有主题的文字覆盖保存的试写？'))return;
  const raw=draftPayload();draftDriver.setItem(draftKey,raw);baseline=raw;draftStatus('已保存本年全部试写。')
 }catch(err){draftStatus(err.message)}
}
function currentYear(){return Number($('.life-notes > header h3')?.textContent.match(/\d{4}/)?.[0])}
function savedDraft(){return drafts[idx]||(drafts[idx]=['','',''])}
function summary(){return savedDraft().map(s=>s.trim()).filter(Boolean).join('\n')}
function describe(){
 const s=summary();
 const n=Object.values(drafts).flat().filter(t=>t.trim()).length;
 draftStatus();
 const gather=$('[data-gather]',d);
 gather.disabled=!n;gather.textContent='整理本次试写 · '+n+' 段';
 $('[data-guidance-count]',d).textContent=s?('已写 '+s.length+' / 220 字 · '+(s.length>220?'请缩短后再带入':'可以带入自记')):'不必写满，写好一段就能带入自记。';
 $('[data-guide-use]',d).disabled=!s||s.length>220;
 $('[data-guide-share]',d).disabled=!s||s.length>220
}
function page(i){
 idx=i;const topic=prompts[i],input=savedDraft();
 d.innerHTML=`<header><button data-guide-back>关闭</button><h2>${year} 年 · 一年一页</h2><button data-next-topic>换一题</button></header>
 <div class="memory-body">
  <div class="memory-tabs">${groups.map((group,n)=>`<button data-group="${n}" aria-pressed="${topic[0]===group}">${group}</button>`).join('')}</div>
  <div class="memory-rail">${prompts.map((p,n)=>p[0]===topic[0]?`<button data-topic="${n}" aria-pressed="${n===i}">${p[1]}${drafts[n]?.some(t=>t.trim())?' ·':''}</button>`:'').join('')}</div>
  <section class="memory-invite"><small>回忆练习　/　${String(i+1).padStart(2,'0')}</small><h2>${topic[1]}</h2><p>${topic[2]}</p></section>
  <details><summary>读一段虚构示例</summary><p>${topic[6]}</p></details>
  <p class="memory-tips">只回想当时的经历。问题可以跳过。输入内容不参与模拟计算，可主动保存全部主题，未保存的试写仅留在本次面板。</p>
  ${[0,1,2].map(n=>`<label for="step-${n}"><span>${['取一帧','找细节','回头看'][n]}</span>${topic[n+3]}</label><textarea id="step-${n}" rows="2" maxlength="220" data-write="${n}" placeholder="${n===0?topic[7]+'……':'可留空'}">${esc(input[n])}</textarea>`).join('')}
  <p class="memory-feedback" role="status" data-guidance-count></p>
  <div class="draft-controls"><button data-draft-save>保存试写</button><button data-draft-read>恢复试写</button><button data-draft-delete>删除存稿</button></div>
  <small role="status" data-draft-state></small>
  <button data-gather disabled>整理本次试写</button>
  <div class="memory-commands"><button type="button" data-guide-use>带入自记草稿</button><button type="button" data-card-blank>导出空白练习卡</button></div>
  <p class="memory-tips">默认只导出三道问题。选择文字版需单独确认，不含其他自记、评分和个人资料。</p>
  <button data-guide-share>核对并制作文字卡</button>
  <p role="alert" class="memory-error"></p>
 </div>`;
 describe();if(!d.open)d.showModal();d.scrollTop=0;
}
function showCard(include){
 const [tag,title,lead,...rest]=prompts[idx];
 const {c,g,text,wrap,box,line,circle}=art(),paper='#f8f0df',ink='#293c30',gold='#e0c18d',accent='#984530',muted='#615d4b';
 box(0,0,1080,1440,paper);box(0,0,1080,380,ink);
 for(let i=0;i<21;i++)line(670+i*19,380,883+i*13,0,'#425545',1.8);
 text('人生 K 线    /    一年一页',70,81,36,gold,font,600);
 text(tag,1004,81,27,gold,body,500,'right');
 text(title,69,200,69,paper,font,600);
 text(include?year+' 年 · 我的回看':'回忆练习   /   选一个有画面的年份',74,310,33,paper);
 if(include){
   text('留给自己的一页',73,466,33,accent,body,600);
   const paras=summary().split('\n');
   const layout=size=>{
     g.font='500 '+size+'px '+font;
     const rows=[];
     paras.forEach((para,pi)=>{
       if(pi>0)rows.push({text:'',gap:true});
       let cur='';
       for(const ch of para){
         if(cur&&g.measureText(cur+ch).width>910){rows.push({text:cur});cur=ch}
         else cur+=ch;
       }
       if(cur)rows.push({text:cur});
     });
     const lh=Math.round(size*1.65),gapH=Math.round(size*0.65);
     const total=rows.reduce((sum,r)=>sum+(r.gap?gapH:lh),0);
     return {rows,lh,gapH,total};
   };
   let size=36,plan=layout(size);
   while(plan.total>748&&size>20){size-=2;plan=layout(size)}
   const scale=plan.total>748?748/plan.total:1;
   let y=559;
   plan.rows.forEach(r=>{
     if(r.gap){y+=plan.gapH*scale;return}
     text(r.text,74,y,size,ink,font,500,'left',910);
     y+=plan.lh*scale;
   });
 }else{
   wrap(lead,72,458,915,33,46,muted,2,font);
   for(let i=0;i<3;i++){
     const y=610+229*i;
     text('0'+(i+1),73,y,38,accent,'Georgia',600);
     text(rest[i],155,y,35,ink,font,600,'left',855);
     line(74,y+89,1006,y+89,'#c8baa0');line(74,y+165,1006,y+165,'#c8baa0')
   }
 }
 line(73,1316,1008,1316,'#ad875d');
 text('岁 序',73,1370,33,ink,font,600);
 text(include?'所选文字 · 私人留存':'只留问题，答案由你写',1009,1367,25,muted,body,400,'right');
 preview(c,'一年一页-'+title,include?'这张图含当前主题的手写内容和年份，请核对后再决定是否下载。':'只有本题的提示文字，未附上任何作答。')
}
function hide(ask=true,restoreFocus=true){
 if(ask&&dirtyDraft()&&!confirm('关闭将放弃未保存的试写修改。要关闭吗？'))return;
 d.close();drafts={};draftOrder=[];d.replaceChildren();
 if(restoreFocus&&anchor?.isConnected)anchor.focus({preventScroll:true});
}
let draftOrder=[];
function gatherDrafts(){
 const items=[];
 for(const [topic,answers] of Object.entries(drafts)){
  answers.forEach((text,i)=>{
   if(text.trim()){
    const key=topic+'-'+i,previous=draftOrder.find(row=>row.key===key);
    items.push({key,text:text.trim(),title:prompts[topic][1],step:['取一帧','找细节','回头看'][i],checked:previous?.checked??true})
   }
  });
 }
 if(!items.length)return;
 const order=new Map(draftOrder.map((item,i)=>[item.key,i]));
 items.sort((a,b)=>(order.get(a.key)??Infinity)-(order.get(b.key)??Infinity));
 draftOrder=items;
 const modal=document.createElement('dialog');
 modal.className='edition memory-gather';
 modal.setAttribute('aria-label','整理本次试写');
 modal.innerHTML=`<header><h2>${year} 年 · 整理试写</h2><button data-dismiss>返回写作</button></header>
 <div class="gather-content"><p>勾选希望留下的段落，按下方顺序合并。带入后仍需保存自记。未选段落不会写入。</p>
 <ol></ol><div class="gather-foot"><div class="gather-total" role="status"></div>
 <button data-transfer>带入自记草稿</button><button data-text>下载所选文字</button>
 <small>文本文件包含年份、主题与勾选的原文，请妥善保管。</small></div></div>`;
 document.body.append(modal);
 const list=$('ol',modal),total=$('.gather-total',modal),use=$('[data-transfer]',modal),download=$('[data-text]',modal);
 const chosen=()=>items.filter(item=>item.checked);
 const joined=()=>chosen().map(item=>item.text).join('\n');
 function sync(){
  const n=chosen().length,len=joined().length;
  total.textContent='已选 '+n+' / '+items.length+' 段 · '+len+' / 220 字'+(len>220?'，请减少段落或下载全文。':'');
  use.disabled=!len||len>220;download.disabled=!len
 }
 function draw(){
  list.replaceChildren();
  items.forEach((item,i)=>{
   const li=document.createElement('li'),label=document.createElement('label'),input=document.createElement('input'),body=document.createElement('p');
   input.type='checkbox';input.checked=item.checked;body.hidden=!item.checked;input.onchange=()=>{item.checked=input.checked;body.hidden=!item.checked;sync()};
   label.append(input,item.title+' · '+item.step);body.textContent=item.text;
   li.append(label,body);
   for(const delta of [-1,1]){
    const b=document.createElement('button'),j=i+delta;
    b.textContent=delta<0?'上移':'下移';b.disabled=j<0||j>=items.length;
    b.onclick=()=>{
     [items[i],items[j]]=[items[j],items[i]];draw();
     list.children[j].querySelector('input').focus();
    };
    li.append(b)
   }
   list.append(li)
  });sync()
 }
 download.onclick=()=>{
  const content=year+' 年 · 一年一页\n\n'+chosen().map(item=>item.title+' · '+item.step+'\n'+item.text).join('\n\n');
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff',content],{type:'text/plain;charset=utf-8'}));
  a.download=year+'-我的回忆.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
 };
 use.onclick=()=>{
  if(chosen().length!==items.length&&!confirm('带入后未选试写将清空。请先下载需要留存的文字。确认继续？'))return;
  modal.close();transfer(joined())
 };
 $('[data-dismiss]',modal).onclick=()=>modal.close();
 modal.onclose=()=>modal.remove();draw();modal.showModal()
}
function transfer(combinedDraft){
 const s=combinedDraft||summary();if(!s||s.length>220)return;
 const error=$('.memory-error',d);
 if(!anchor?.isConnected||currentYear()!==year){error.textContent='年表已切换，未写入。请先复制本页内容。';return}
 if(!combinedDraft&&Object.entries(drafts).some(([id,items])=>Number(id)!==idx&&items.some(t=>t.trim()))&&!confirm('只带入当前主题，其他试写将放弃。确认只带入这一篇吗？'))return;
 if(!editing?.isConnected){
   const edit=$('.life-notes .life-actions button:first-child');
   if(!edit||edit.disabled){error.textContent='当前年份暂时不能编辑。';return}
   edit.click();
 }
 const start=performance.now();
 let tries=0;
 const poll=()=>{
   const area=$('.life-modal[open] textarea[aria-label=我的经历]');
   if(area&&area.closest('dialog')?.querySelector('h3')?.textContent.includes(String(year))){
     if(area.value.trim()&&area.value.trim()!==s){
       const combined=area.value.trim()+'\n'+s;
       if(combined.length>220){area.closest('dialog').querySelector('[aria-label="关闭年度面板"]')?.click();error.textContent='原自记与新文字合计超过 220 字。请先复制或调整内容，原记录未改动。';return}
       if(!confirm('已有自记。将本题文字追加到原文后，仍需点「保存自记」才生效。继续吗？')){area.closest('dialog').querySelector('[aria-label="关闭年度面板"]')?.click();return}
       fill(area,combined);
     }else fill(area,s);
     hide(false,false);area.focus();
     return;
   }
   if(++tries<10&&performance.now()-start<300)requestAnimationFrame(poll);
   else error.textContent='未能打开对应年份，文字仍在本页。';
 };
 requestAnimationFrame(poll);
}
function fill(area,v){
 Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(area,v);
 area.dispatchEvent(new Event('input',{bubbles:true}))
}
watch(()=>{
 const host=$('.life-notes');
 if(host){
   const y=currentYear();
   const r=row(host,'memory',`<button type="button" data-review-start><span>一年一页　/　12 个复盘主题</span><b>说不清这一年？从一件小事写起。</b><em>家与日常　·　工作　·　对话　·　取舍　↗</em></button>`,$('.life-actions',host));
   const btn=$('.edition-memory button',host);
   if(btn&&btn.parentElement.hidden!==(y>new Date().getFullYear()))btn.parentElement.hidden=y>new Date().getFullYear();
 }
});
d.oncancel=e=>{e.preventDefault();hide()};
d.addEventListener('click',e=>{
 if(e.target!==d)return;
 const r=d.getBoundingClientRect();
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)hide();
});
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.hasAttribute('data-review-start')){
   anchor=b;editing=null;year=currentYear();drafts={};draftOrder=[];
  const scope=b.closest('.life-notes')?.dataset.draftScope;
  draftKey=scope&&year?'hzz:review:v1:'+scope+':'+year:'';
  try{baseline=draftKey?draftDriver.getItem(draftKey):null}catch{baseline=null;draftKey=''}
  page(0);return
 }
 if(!d.contains(b))return;
 for(const action of ['save','read','delete'])if(b.hasAttribute('data-draft-'+action)){draftAction(action);return}
 if(b.hasAttribute('data-guide-back'))hide();
 else if(b.hasAttribute('data-next-topic'))page((idx+1)%prompts.length);
 else if(b.dataset.group!=null)page(Number(b.dataset.group)*3);
 else if(b.dataset.topic!=null)page(Number(b.dataset.topic));
 else if(b.hasAttribute('data-gather'))gatherDrafts();
 else if(b.hasAttribute('data-guide-use'))transfer();
 else if(b.hasAttribute('data-card-blank'))showCard(false);
 else if(b.hasAttribute('data-guide-share')&&confirm('专题卡会包含这一个主题的作答和所选年份，是否继续预览？'))showCard(true);
});
d.addEventListener('input',e=>{if(e.target.dataset.write!=null){savedDraft()[Number(e.target.dataset.write)]=e.target.value;describe()}})

function openLifeBook(pages){
 const d=document.createElement('dialog');
 d.className='life-volume edition';d.setAttribute('aria-label','人生回顾册');
 d.innerHTML=`<header><h2>人生回顾册</h2><button data-exit>返回</button></header>
 <p>只收录已加入的 ${pages.length} 张节点卡。封面和正文会随文件分享，请先核对。</p>
 <div class="volume-fields"><label>书名<input maxlength="26" placeholder="走过的这些年"></label>
 <label>阶段寄语<input maxlength="70" placeholder="留一句话给自己（可选）"></label></div>
 <iframe title="回顾册预览"></iframe>
 <div class="node-buttons"><button class="node-launch" data-book-save>保存离线书</button><button class="node-launch" data-book-print>打印 / PDF</button></div>`;
 document.body.append(d);
 const [title,message]=all('input',d),frame=$('iframe',d),print=$('[data-book-print]',d);
 const period=pages.length===1?String(pages[0].year):pages[0].year+' — '+pages[pages.length-1].year;
 let html='',rev=0;
 function update(){
  const name=esc(title.value.trim()||'走过的这些年'),version=++rev;
  const toc=pages.map(({year,words,score},i)=>`<a href="#year-${year}"><span>${String(i+1).padStart(2,'0')}</span><b>${year}</b><small>${[words?'经历':'',score!==null?'自评':''].filter(Boolean).join(' · ')}　↗</small></a>`).join('');
  const chapters=pages.map(({year,words,score,image})=>`<article id="year-${year}"><img alt="${year} 年 · ${esc(words)}${score===null?'':' 自评 '+score+' / 100'}" src="${image}"><a href="#contents">↑ 返回年表</a></article>`).join('');
  html=`<!doctype html><html lang="zh-CN" data-rev="${version}"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${name}</title>
  <style>
  *{box-sizing:border-box}body{margin:0;background:#dcd8ca;color:#193f38;font-family:Georgia,STSong,SimSun,serif}main{max-width:700px;margin:auto}
  article,section{background:#fff4d9;margin:12px 0;overflow-wrap:anywhere}section{padding:8%}
  .cover{background:#183f39;color:#fff3d6;padding:12% 8% 0;overflow:hidden}
  .cover b{color:#f5c77d;letter-spacing:.04em;font-size:clamp(12px,3vw,18px)}.cover b span{white-space:nowrap}.cover p{line-height:1.8;font-size:clamp(16px,3vw,22px)}
  h1{font-size:clamp(32px,7vw,64px);line-height:1.32;margin:1em 0;text-wrap:balance}
  svg{display:block;width:120%;margin:8% -10% 0}
  a{color:inherit;text-decoration:none}section a{display:flex;align-items:center;gap:16px;border-top:1px solid #ba9875;padding:18px 0;break-inside:avoid}
  section a:hover{color:#af4623}section a b{font-size:26px}#contents span,#contents small{color:#8d4029}small{margin-left:auto}
  article img{display:block;width:100%}article a{display:block;padding:14px;text-align:center}
  @page{size:A4;margin:16mm 16mm 20mm;@bottom-center{content:counter(page)}}
  @media print{body{background:white}section,article{margin:0;break-after:page}article:last-child{break-after:auto}article a{display:none}
  main{max-width:none}article img{height:251mm;object-fit:contain}.cover{print-color-adjust:exact;-webkit-print-color-adjust:exact;height:253mm;display:flex;flex-direction:column;padding-top:20mm}.cover svg{margin-top:auto;flex-shrink:0}.cover p{margin:0 0 4mm}.cover h1{margin:12mm 0}#contents{min-height:253mm}h1{font-size:30pt}.cover p{font-size:14pt}section a{padding:3mm 0}}
  </style><main><section class="cover"><b>人生手记　/　<span>${period}</span></b>
  <h1>${name}</h1><p>${esc(message.value.trim())}</p>
  <svg viewBox="0 0 720 370" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><circle cx="521" cy="96" r="73" fill="#f4bc6b"/>
  <path fill="#babb8c" d="M0 200Q176 -20 389 191T720 162V370H0Z"/><path fill="#739785" d="M0 235Q160 340 379 168T720 191V370H0Z"/>
  <path fill="#3c6c5d" d="M0 192Q256 93 462 233T720 200V370H0Z"/><path fill="#102f30" d="M0 315Q206 379 479 253T720 262V370H0Z"/>
  <path fill="#fff4d9" d="M290 370C623 263 187 273 440 166C241 268 720 267 446 370Z"/></svg></section>
  <section id="contents"><h2>我的年表</h2><p>${period}　·　共 ${pages.length} 个节点</p>${toc}</section>${chapters}</main></html>`;
  print.disabled=true;
  frame.onload=async()=>{
   const doc=frame.contentDocument;
   if(doc?.documentElement.dataset.rev!==String(version))return;
   await Promise.all([...doc.images].map(img=>img.decode().catch(()=>{})));
   if(rev===version&&[...doc.images].every(im=>im.naturalWidth))print.disabled=false
  };
  frame.srcdoc=html;
 }
 title.oninput=message.oninput=update;
 $('[data-exit]',d).onclick=()=>d.close();
 d.onclose=()=>d.remove();
 $('[data-book-save]',d).onclick=()=>{
  const url=URL.createObjectURL(new Blob([html],{type:'text/html;charset=utf-8'}));
  const a=document.createElement('a');a.href=url;a.download='人生回顾册-'+period+'.html';a.click();setTimeout(()=>URL.revokeObjectURL(url),60000)
 };
 print.onclick=()=>frame.contentWindow.print();
 d.showModal();update()
}
window.addEventListener('life:timeline',event=>{
 const rows=event.detail.slice().reverse();
 const panel=document.createElement('dialog');
 panel.className='edition life-path';panel.setAttribute('aria-label','经历时间轴');
 panel.innerHTML=`<header><h2>我的经历时间轴</h2><button>返回</button></header>
 <main><p>只看有记录的年份。文字与自评分默认隐藏，按需选择一条经历制作卡片。</p>
 <div class="node-list"></div>
 <div class="node-page">
 <div class="node-privacy"><label><input type="checkbox" data-words>展示经历</label><label><input type="checkbox" data-score>显示自评</label></div>
 <select aria-label="选择经历"></select><p class="node-copy"></p>
 <canvas width="1080" height="1440" aria-label="节点卡预览"></canvas>
 <div class="node-buttons"><button class="node-launch" data-node-save>保存本张</button><button class="node-launch" data-node-add>加入套卡</button></div>
 <div class="node-batch" hidden><strong>已选年份 · 每年一张</strong><ol></ol>
 <button class="node-launch" data-node-pack>下载套卡 ZIP</button>
 <button class="node-launch" data-volume>编排人生回顾册</button></div>
 <small role="status"></small></div></main>`;
 document.body.append(panel);
 const select=$('select',panel),words=$('[data-words]',panel),score=$('[data-score]',panel);
 const canvas=$('canvas',panel),g=canvas.getContext('2d',{willReadFrequently:true});
 const list=$('.node-list',panel),save=$('[data-node-save]',panel),status=$('small',panel);
 let active=rows.length-1;
 const cards=new Map(),addCard=$('[data-node-add]',panel),batch=$('.node-batch',panel),pack=$('[data-node-pack]',panel);
 function refreshBatch(){
  const ol=$('ol',batch);
  ol.replaceChildren();
  batch.hidden=!cards.size;
  addCard.textContent=cards.has(active)?'更新本张':'加入套卡';
  pack.textContent='打包 '+cards.size+' 张 · ZIP';
  for(const [index,card] of [...cards].sort(([a],[b])=>a-b)){
   const li=document.createElement('li'),view=document.createElement('button'),remove=document.createElement('button');
   view.textContent=rows[index].year+' · '+[card.words?'经历 '+(card.choice+1):'',card.score?'自评':''].filter(Boolean).join(' + ');
   view.onclick=()=>{
    if(changed()&&!confirm('放弃当前预览修改，查看已加入的卡片？'))return;
    choose(index);words.checked=card.words;score.checked=card.score;select.selectedIndex=card.choice;paint();
    canvas.scrollIntoView({block:'center'})
   };
   remove.textContent='移出';remove.onclick=()=>{cards.delete(index);refreshBatch();paint()};
   li.append(view,remove);ol.append(li)
  }
 }
 function changed(){
  const card=cards.get(active);
  return card&&(card.words!==words.checked||card.score!==score.checked||(card.words&&card.choice!==select.selectedIndex))
 }
 addCard.onclick=()=>{
  cards.set(active,{words:words.checked,score:score.checked,choice:select.selectedIndex,url:canvas.toDataURL()});
  refreshBatch();status.textContent='已收录当前画面，点击年份可复查。';
  pack.scrollIntoView({block:'nearest'})
 };
 $('[data-volume]',panel).onclick=()=>{
  if(changed()){status.textContent='请先更新或移出与预览不同的卡片。';return}
  const selected=[...cards].sort(([a],[b])=>a-b).map(([i,card])=>({
   year:rows[i].year,words:card.words?rows[i].notes[card.choice]:'',score:card.score?rows[i].score:null,image:card.url
  }));
  openLifeBook(selected)
 };
 pack.onclick=()=>{
  if(changed()){status.textContent='当前预览与套卡不同，请更新本张或移出旧卡。';return}
  try{
   const files=new Map();
   for(const [index,card] of [...cards].sort(([a],[b])=>a-b)){
    const data=atob(card.url.split(',')[1]);
    files.set('year-'+rows[index].year+'.png',Uint8Array.from(data,c=>c.charCodeAt(0)));
   }
   const url=URL.createObjectURL(window.HZZArchive.zip(files));
   setTimeout(()=>URL.revokeObjectURL(url),60000);
   const a=document.createElement('a');a.href=url;a.download='人生节点-'+files.size+'张.zip';a.click();
   status.textContent='已请求下载，解压后按年份查看。'
  }catch{status.textContent='未能打包，可减少张数或单独保存。'}
 };
 const tabs=rows.map((row,i)=>{
  const button=document.createElement('button');
  button.textContent=row.year+' 年 · '+(row.notes.length?row.notes.length+' 条':'仅自评');
  button.onclick=()=>{
   if(changed()&&!confirm('当前年份的预览已改变。放弃这次修改并保留已加入的卡片？'))return;
   choose(i)
  };list.append(button);return button
 });
 function choose(i){
  active=i;
  tabs.forEach((el,j)=>el.setAttribute('aria-pressed',String(i===j)));
  tabs[i].scrollIntoView({block:'nearest',inline:'nearest'});
  const row=rows[i];words.checked=score.checked=false;
  words.disabled=!row.notes.length;score.disabled=row.score==null;
  select.replaceChildren();row.notes.forEach((_,j)=>select.add(new Option('经历 '+(j+1),String(j))));
  paint()
 }
 function paint(){
  const row=rows[active],value=words.checked?row.notes[select.selectedIndex]:'';
  select.hidden=!words.checked||row.notes.length<2;
  $('.node-copy',panel).textContent=value;
  const ink='#183f39',paper='#fff4d9',gold='#f2bb6b',rust='#9a4326';
  function rect(x,y,w,h,color){g.fillStyle=color;g.fillRect(x,y,w,h)}
  function dot(x,y,r,color){g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()}
  function write(str,x,y,size,color,align='left'){
   g.fillStyle=color;g.textAlign=align;g.font='bold '+size+'px '+font;g.fillText(str,x,y,894)
  }
  rect(0,0,1080,1440,paper);rect(0,0,1080,722,ink);
  write('人 生 手 记   /   一 年 一 页',80,110,33,paper);
  write(String(row.year),74,326,210,gold);
  dot(822,238,95,gold);
  for(let j=0;j<4;j++){
   g.beginPath();g.moveTo(0,722);
   for(let x=0;x<=1080;x+=6)g.lineTo(x,432+j*73+57*Math.sin(x/165+j+row.year*.2)+24*Math.sin(x/52+j));
   g.lineTo(1080,722);g.fillStyle=['#b9b98a','#71957e','#416e60','#102f30'][j];g.fill()
  }
  g.fillStyle=paper;g.beginPath();g.moveTo(382,722);g.bezierCurveTo(860,570,425,544,615,469);g.bezierCurveTo(490,542,960,594,618,722);g.fill();
  write('那一年',85,842,58,rust);
  if(score.checked)write('我的自评  '+row.score+' / 100',990,836,34,ink,'right');
  rect(86,878,908,2,'#cda77b');
  const chars=Array.from(value.trim().replace(/\s+/g,' ')||'这一页，留给当时的自己。');
  const size=chars.length>154?33:chars.length>80?39:46;
  const cols=Math.floor(886/size),lines=Math.ceil(chars.length/cols);
  const extra=Math.max(0,lines-9)*44;
  if(extra&&canvas.height!==1440+extra){canvas.height=1440+extra;paint();return}
  if(!extra&&canvas.height!==1440){canvas.height=1440;paint();return}
  rect(0,1440,1080,extra,paper);
  for(let i=0;i<lines;i++){
   let n=Math.ceil(chars.length/(lines-i));
   while(n<chars.length&&/[，。！？、；：”）]/.test(chars[n]))n++;
   const gap=lines>7?44:60;
   write(chars.splice(0,n).join(''),90,1110+extra/2+(i-(lines-1)/2)*gap,size,ink)
  }
  rect(86,1324+extra,908,2,'#cda77b');
  write('化 自 在    ·    经 历 时 间 轴',90,1383+extra,26,rust);
  save.disabled=addCard.disabled=!value&&!score.checked;
  addCard.textContent=cards.has(active)?'更新本张':'加入套卡';
  status.textContent=changed()?'已选套卡保留上次画面，请更新或移出。':save.disabled?'请先选择要放进卡片的内容。':'仅导出当前预览，保存前请核对隐私。'
 }
 score.onchange=words.onchange=select.onchange=paint;
 save.onclick=()=>{
  const a=document.createElement('a');a.download=rows[active].year+'-经历节点.png';a.href=canvas.toDataURL();a.click()
 };
 const leave=()=>!cards.size||confirm('返回将清空临时套卡，原始经历不受影响。');
 $('header button',panel).onclick=()=>{if(leave())panel.close()};
 panel.oncancel=e=>{if(!leave())e.preventDefault()};
 panel.onclose=()=>panel.remove();
 panel.showModal();choose(active);panel.scrollTop=0
});
})();
