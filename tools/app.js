'use strict';
const tools=HZZ.registry(), $id=id=>document.getElementById(id);
function register(id,render){tools.register(id,render)}
function esc(v){return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
// Feature identifiers stay independent from the existing on-disk keys.
const recordKeys=Object.fromEntries(toolCatalog.filter(t=>t.key).map(t=>[t.id,t.key]));
const titles=[],descriptions=[],aliases=[],paths=[];
for(const t of toolCatalog){
 titles[t.id-1]=t.title;descriptions[t.id-1]=t.description;aliases[t.id-1]=t.aliases;paths[t.id-1]=t.path;
}
const features=new Map([...(toolCatalog.length===1?[]:[['pins','tools.pins'],['recent','tools.recent']]),
 ...Object.entries(recordKeys).map(([i,key])=>[key,'tools.'+i])]);
const keyTitles=new Map([['pins','置顶'],['recent','最近使用'],...toolCatalog.filter(t=>t.key).map(t=>[t.key,t.title])]);
const blocked=new Map();
const armedResets=new Set();
const sessionStore=new Map();
function keyTitle(key){
 return keyTitles.get(key)||('hzz:'+key);
}
function isPermissionError(err){
 return Boolean(err&&(err.name==='SecurityError'||err.code===18));
}
function isQuotaError(err){
 return Boolean(err&&(err.name==='QuotaExceededError'||err.name==='NS_ERROR_DOM_QUOTA_REACHED'||err.code===22||err.code===1014));
}
function classifyStorageError(err){
 if(isPermissionError(err))return 'permission';
 if(isQuotaError(err))return 'quota';
 if(err&&(err instanceof SyntaxError||err.name==='SyntaxError'||err.code==='HZZ_TYPE_MISMATCH'))return 'corrupt';
 return 'unknown';
}
function expectedShape(fallback){
 if(fallback===null)return 'any';
 return Array.isArray(fallback)?'array':'object';
}
function matchesExpected(value,expected){
 if(expected==='any')return true;
 if(!value||typeof value!=='object')return false;
 return expected==='array'?Array.isArray(value):!Array.isArray(value);
}
function validateRawJson(raw,expected){
 const value=JSON.parse(raw);
 if(!matchesExpected(value,expected)){
  const err=new Error('记录数据结构不匹配');
  err.code='HZZ_TYPE_MISMATCH';
  throw err;
 }
 return value;
}
function corruptionReason(err){
 return err&&err.code==='HZZ_TYPE_MISMATCH'?'数据结构类型不匹配':'JSON 格式损坏';
}
function backend(key){
 if(!features.has(key))throw Error('记录未注册');
 return HZZ.storage(features.get(key));
}
function storageLabel(key){
 try{return backend(key).label}catch{return '指定存储（当前不可用）'}
}
function notifyStorage(message){
 const el=$id('storageStatus');
 if(!el)return;
 el.textContent=message;el.hidden=false;
}
function renderRecovery(){
 const panel=$id('storageRecovery');
 if(!panel)return;
 if(!blocked.size){
  panel.hidden=true;
  if(typeof panel.replaceChildren==='function')panel.replaceChildren();
  else panel.innerHTML='';
  return;
 }
 panel.hidden=false;
 const head=document.createElement('div');
 head.className='recovery-head';
 const title=document.createElement('strong');
 title.textContent='以下记录读取异常，已暂停写入以保护原始数据';
 const desc=document.createElement('span');
 desc.textContent='其他正常工具不受影响。可先导出原始文本备份，再单独重置异常项。';
 head.append(title,desc);
 const list=document.createElement('div');
 list.className='recovery-list';
 for(const [key,entry] of blocked.entries()){
  const row=document.createElement('div');
  row.className='recovery-row';
  row.dataset.key=key;
  const info=document.createElement('div');
  info.className='recovery-info';
  const name=document.createElement('strong');
  name.textContent=keyTitle(key);
  const code=document.createElement('code');
  code.textContent='hzz:'+key;
  const reason=document.createElement('span');
  reason.className='recovery-reason';
  reason.textContent=entry.reason||'记录损坏';
  info.append(name,code,reason);
  const actions=document.createElement('div');
  actions.className='recovery-actions';
  const exportBtn=document.createElement('button');
  exportBtn.type='button';
  exportBtn.className='secondary';
  exportBtn.dataset.action='export';
  exportBtn.dataset.key=key;
  exportBtn.textContent='导出原始文本';
  exportBtn.onclick=()=>exportLockedKey(key);
  actions.append(exportBtn);
  if(armedResets.has(key)){
   const confirmBtn=document.createElement('button');
   confirmBtn.type='button';
   confirmBtn.className='recovery-reset armed';
   confirmBtn.dataset.action='confirm-reset';
   confirmBtn.dataset.key=key;
   confirmBtn.textContent='确认清除此项';
   confirmBtn.onclick=()=>resetLockedKey(key);
   const cancelBtn=document.createElement('button');
   cancelBtn.type='button';
   cancelBtn.className='secondary';
   cancelBtn.dataset.action='cancel-reset';
   cancelBtn.dataset.key=key;
   cancelBtn.textContent='取消';
   cancelBtn.onclick=()=>{armedResets.delete(key);renderRecovery()};
   actions.append(confirmBtn,cancelBtn);
  }else{
   const resetBtn=document.createElement('button');
   resetBtn.type='button';
   resetBtn.className='recovery-reset';
   resetBtn.dataset.action='reset';
   resetBtn.dataset.key=key;
   resetBtn.textContent='重置此项';
   resetBtn.onclick=()=>{armedResets.add(key);renderRecovery()};
   actions.append(resetBtn);
  }
  row.append(info,actions);
  list.append(row);
 }
 if(typeof panel.replaceChildren==='function')panel.replaceChildren(head,list);
 else{panel.innerHTML='';panel.append(head,list)}
}
function exportLockedKey(key){
 const entry=blocked.get(key);
 if(!entry)return false;
 let raw=entry.raw;
 try{
  const live=backend(key).getItem('hzz:'+key);
  if(live!==null)raw=live;
 }catch(err){
  if(isPermissionError(err)){
   notifyStorage('当前浏览器存储权限受限，无法导出“'+keyTitle(key)+'”的原始文本。');
   return false;
  }
 }
 try{
  const blob=new Blob([raw],{type:'text/plain;charset=utf-8'});
  HZZ.download(blob,'hzz-'+key+'-backup.txt');
  notifyStorage('已导出“'+keyTitle(key)+'”（hzz:'+key+'）的原始文本，本地记录未修改。');
  return true;
 }catch{
  notifyStorage('导出“'+keyTitle(key)+'”原始文本失败，请检查设备是否允许下载。');
  return false;
 }
}
function resetLockedKey(key){
 const entry=blocked.get(key);
 if(!entry)return false;
 if(!armedResets.has(key)){
  armedResets.add(key);
  renderRecovery();
  return false;
 }
 let currentRaw;
 try{
  currentRaw=backend(key).getItem('hzz:'+key);
 }catch(err){
  armedResets.delete(key);
  renderRecovery();
  if(isPermissionError(err)){
   notifyStorage('当前浏览器存储权限受限，无法校验或重置“'+keyTitle(key)+'”。');
  }else{
   notifyStorage('无法读取“'+keyTitle(key)+'”当前状态，已取消重置以保护数据。');
  }
  return false;
 }
 if(currentRaw!==entry.raw){
  armedResets.delete(key);
  if(currentRaw===null){
   blocked.delete(key);
   renderRecovery();
   notifyStorage('检测到“'+keyTitle(key)+'”（hzz:'+key+'）已在其他页面清除，已取消重置并解除写入锁定。');
   return false;
  }
  try{
   validateRawJson(currentRaw,entry.expected);
   blocked.delete(key);
   renderRecovery();
   notifyStorage('检测到“'+keyTitle(key)+'”（hzz:'+key+'）已在其他页面恢复正常，已取消重置并解除写入锁定。');
  }catch(err){
   blocked.set(key,{raw:currentRaw,reason:corruptionReason(err),expected:entry.expected});
   renderRecovery();
   notifyStorage('检测到“'+keyTitle(key)+'”（hzz:'+key+'）内容已变化，已中止重置并更新快照，请重新确认。');
  }
  return false;
 }
 try{
  backend(key).removeItem('hzz:'+key);
 }catch(err){
  armedResets.delete(key);
  renderRecovery();
  if(isPermissionError(err)){
   notifyStorage('当前浏览器存储权限受限，未能重置“'+keyTitle(key)+'”。');
  }else{
   notifyStorage('未能重置“'+keyTitle(key)+'”，请检查存储状态后重试。');
  }
  return false;
 }
 blocked.delete(key);
 armedResets.delete(key);
 sessionStore.delete(key);
 renderRecovery();
 notifyStorage('已重置“'+keyTitle(key)+'”（hzz:'+key+'），其他记录未受影响，现可继续保存。');
 return true;
}
function resolveStorageEventKey(eventKey){
 if(eventKey===null)return null;
 if(typeof eventKey!=='string')return undefined;
 const space=globalThis.HZZ_PROFILE?.namespace;
 const prefix=space?'hzz-delivery:'+space+':hzz:':'hzz:';
 if(!eventKey.startsWith(prefix))return undefined;
 const key=eventKey.slice(prefix.length);
 return features.has(key)?key:undefined;
}
function handleStorageEvent(e){
 if(!blocked.size)return;
 if(e&&e.key===null){
  const unlocked=[];
  for(const [key,entry] of [...blocked.entries()]){
   let currentRaw=null;
   try{currentRaw=backend(key).getItem('hzz:'+key)}catch{continue}
   if(currentRaw===null){
    blocked.delete(key);armedResets.delete(key);unlocked.push(keyTitle(key));
   }else{
    try{
     validateRawJson(currentRaw,entry.expected);
     blocked.delete(key);armedResets.delete(key);unlocked.push(keyTitle(key));
    }catch{}
   }
  }
  if(unlocked.length){
   renderRecovery();
   notifyStorage('“'+unlocked.join('、')+'”已在其他页面清除或恢复，已自动解除写入锁定。');
  }
  return;
 }
 const key=resolveStorageEventKey(e?.key);
 if(!key||!blocked.has(key))return;
 const entry=blocked.get(key);
 let nextRaw=e.newValue;
 if(nextRaw===undefined){
  try{nextRaw=backend(key).getItem('hzz:'+key)}catch{return}
 }
 if(nextRaw===null){
  blocked.delete(key);armedResets.delete(key);renderRecovery();
  notifyStorage('“'+keyTitle(key)+'”（hzz:'+key+'）已在其他页面清除，已自动解除写入锁定。');
  return;
 }
 try{
  validateRawJson(nextRaw,entry.expected);
  blocked.delete(key);armedResets.delete(key);renderRecovery();
  notifyStorage('“'+keyTitle(key)+'”（hzz:'+key+'）已在其他页面恢复，已自动解除写入锁定。');
 }catch(err){
  if(nextRaw!==entry.raw){
   blocked.set(key,{raw:nextRaw,reason:corruptionReason(err),expected:entry.expected});
   armedResets.delete(key);
   renderRecovery();
  }
 }
}
function readSessionFallback(key,fallback){
 if(!sessionStore.has(key))return fallback;
 try{return JSON.parse(sessionStore.get(key))??fallback}catch{return fallback}
}
function read(key,fallback){
 const expected=expectedShape(fallback);
 let raw;
 try{
  raw=backend(key).getItem('hzz:'+key);
 }catch(err){
  if(isPermissionError(err)){
   notifyStorage('“'+keyTitle(key)+'”因浏览器存储权限受限，已切换为本页临时内存模式，刷新或关闭页面后记录不会保留。');
   return readSessionFallback(key,fallback);
  }
  notifyStorage('“'+keyTitle(key)+'”当前无法读取存储，原记录未覆盖。');
  return fallback;
 }
 if(raw===null)return readSessionFallback(key,fallback);
 try{
  const value=validateRawJson(raw,expected);
  if(blocked.has(key)){
   blocked.delete(key);
   armedResets.delete(key);
   renderRecovery();
  }
  return value??fallback;
 }catch(err){
  const prev=blocked.get(key);
  const reason=corruptionReason(err);
  if(!prev||prev.raw!==raw||prev.reason!==reason||prev.expected!==expected){
   blocked.set(key,{raw,reason,expected});
   if(prev&&prev.raw!==raw)armedResets.delete(key);
   renderRecovery();
  }
  notifyStorage('“'+keyTitle(key)+'”（hzz:'+key+'）无法读取（'+reason+'），已暂停写入该项，原记录未覆盖。');
  return fallback;
 }
}
function save(key,data){
 if(blocked.has(key)){
  notifyStorage('“'+keyTitle(key)+'”（hzz:'+key+'）存在读取异常，未覆盖原内容，请先导出或重置该项。');
  return false;
 }
 const serialized=JSON.stringify(data);
 try{
  backend(key).setItem('hzz:'+key,serialized);
  sessionStore.delete(key);
  return true;
 }catch(err){
  const kind=classifyStorageError(err);
  if(kind==='permission'){
   sessionStore.set(key,serialized);
   notifyStorage('“'+keyTitle(key)+'”因浏览器存储权限受限，已改用本页临时内存保存，刷新或关闭页面后不会保留。');
   return true;
  }
  if(kind==='quota'){
   notifyStorage('“'+keyTitle(key)+'”记录未保存：浏览器存储空间已满，原有数据未受影响。请先导出备份或清理旧记录后重试。');
   return false;
  }
  notifyStorage(key==='recent'?'未能更新最近使用，仍可继续使用工具。':'“'+keyTitle(key)+'”记录未保存，请保留当前页面并另存结果。');
  return false;
 }
}
function showScope(active){
 const keys=toolCatalog.length===1?[recordKeys[active]].filter(Boolean):['pins','recent',recordKeys[active]].filter(Boolean);
 const names=toolCatalog.length===1?['当前工具记录']:['收藏','最近使用','当前工具记录'];
 const temporary=[],unavailable=[];
 keys.forEach((key,i)=>{
  try{if(backend(key).mode==='memory')temporary.push(names[i])}
  catch{unavailable.push(names[i])}
 });
 const el=$id('storageScope');
 el.hidden=!temporary.length&&!unavailable.length;
 el.textContent=(temporary.length?temporary.join('、')+'仅在本页保留，刷新或关闭后消失。':'')+
   (unavailable.length?unavailable.join('、')+'的指定存储不可用，未切换到其他存储。':'');
 return unavailable.includes('当前工具记录')
}
function poster(title,lines,options={}){
 const {kind='note',summary='',sections=[{rows:lines}]}=options
 const themes={
  quote:['#183651','#c98c46','#eef3f8','服务报价','ESTIMATE'],
  split:['#174c42','#be633e','#eaf3ed','费用结算','SETTLEMENT'],
  study:['#3d3d69','#996a42','#f1eff8','学习手帖','STUDY'],
  bakery:['#673b2a','#945326','#fbefdd','烘焙工坊','BAKE LIST'],
  box:['#284d44','#8c501e','#e8f1df','搬家箱贴','PACKING'],
  sport:['#153757','#17634f','#dcf4de','球场手册','MATCH DAY'],
  care:['#563847','#90465e','#f6e9e7','寄养交接','PET CARE'],
  seating:['#782934','#9a5027','#fcf0dc','婚宴席位','BANQUET'],
  work:['#243446','#2f6476','#e4f0f1','行动清单','FOLLOW UP'],
  date:['#314d3e','#8c4626','#f7ebce','开封日期贴','DATE LABEL'],
  score:['#112d44','#136857','#dcf2e7','球局记录','SCOREBOARD'],
  pantry:['#334630','#765022','#f3efdb','家庭补货','SHOPPING LIST'],
  stall:['#512b23','#984629','#fbe7d3','经营测算','MARKET DAY'],
  interview:['#383452','#6c4d80','#eeeaf5','面试练习','STAR'],
  shifts:['#173953','#216045','#def2e7','轮班日历','SHIFTS'],
  pay:['#21394b','#2d635e','#e1f1ef','工时核对','TIMESHEET'],
  luggage:['#19384c','#146859','#e7f1ef','行李限重','PACKING'],
  water:['#164756','#126d86','#e1f4fa','饮水记录','WEEKLY'],
  renovation:['#243e50','#875822','#e9eff1','装修核对','QUOTES'],
  basket:['#763e27','#994726','#f9ebd5','购物比较','BASKET'],
  meal:['#334931','#886121','#eef1db','清菜计划','MENU'],
  campaign:['#58352e','#964d34','#faede2','促销测算','CAMPAIGN'],
  freight:['#173f4b','#29666b','#dff2ef','运费估算','SHIPPING'],
  loan:['#1d334b','#315c85','#e3edf5','情境比较','REPAYMENT'],
  voice:['#352b52','#625392','#eeeafa','口播校准','TIMING'],
  note:['#154a43','#a66834','#edf4ef','随身记录','NOTES']
 }
 const [ink,accent,tint,label,en]=themes[kind]
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
 const font=(size,bold=false)=>(bold?'bold ':'')+size+'px "Microsoft YaHei",sans-serif'
 const segmenter=typeof Intl.Segmenter==='function'?new Intl.Segmenter('zh',{granularity:'grapheme'}):null
 function wrap(text,width,size,bold=false){
  ctx.font=font(size,bold)
  const output=[]
  for(const para of String(text).split(/\r?\n/)){
   let line=''
   for(const part of segmenter?segmenter.segment(para):para){
    const ch=part.segment??part
    if(line&&ctx.measureText(line+ch).width>width){
     output.push(line);line=''
     if(output.length>240)throw Error('内容过长，请分段导出。')
    }
    line+=ch
   }
   output.push(line)
  }
  return output
 }
 let draw=[]
 const pages=[]
 function finish(){
   pages.push({height:y+84,draw})
   draw=[]
   if(pages.length>80)throw Error('超过 80 张，请分批导出。')
 }
 let y=0
 function rect(x,top,w,h,color){
  draw.push(()=>{ctx.fillStyle=color;ctx.fillRect(x,top,w,h)})
 }
 function text(value,x,top,size,color=ink,bold=false,align='left'){
  draw.push(()=>{
   ctx.textAlign=align;ctx.fillStyle=color;ctx.font=font(size,bold)
   ctx.fillText(value,x,top)
  })
 }
 try{
  const headings=wrap(title,920,56,true)
  function header(){
  y=154+headings.length*78
  rect(0,0,1080,y,ink)
  rect(72,57,10,32,'#f5bf74')
  text(label,100,55,28,'#ffffff',true)
  text(en,1008,57,26,'#ffffff',false,'right')
  headings.forEach((line,i)=>text(line,72,124+78*i,56,'#ffffff',true))
  }
  header()
  if(options.score){
   const {teams,totals}=options.score
   const labels=teams.map(name=>wrap(name,370,36,true))
   const h=204+Math.max(...labels.map(lines=>lines.length))*50
   rect(0,y,1080,h,tint)
   labels.forEach((lines,i)=>{
    const x=i?780:300
    text(String(totals[i]),x,y+24,124,ink,true,'center')
    lines.forEach((s,j)=>text(s,x,y+165+j*50,36,ink,true,'center'))
   })
   text(':',540,y+38,84,accent,true,'center')
   y+=h
  }
  if(summary){
   const values=wrap(summary,880,45,true)
   rect(0,y,1080,76+values.length*62,tint)
   rect(72,y+38,6,values.length*62-8,accent)
   values.forEach((line,i)=>text(line,102,y+38+i*62,45,ink,true))
   y+=76+values.length*62
  }
  if(options.calendar){
   for(const month of options.calendar){
    const height=180+Math.ceil((month.offset+month.days.length)/7)*135
    if(y+height>2520){finish();header()}
    y+=42
    text(month.name,72,y,40,ink,true)
    text(options.restOnly?'绿色 · 休息日':'绿色 · 休息　金边 · 调班',1008,y+6,28,accent,false,'right')
    y+=76
    for(let i=0;i<7;i++)text('一二三四五六日'[i],138+i*134,y,29,ink,true,'center')
    y+=52
    month.days.forEach(({date,name,edited},i)=>{
     const pos=month.offset+i,x=72+pos%7*134,top=y+Math.floor(pos/7)*135
     const rest=name.startsWith('休')
     rect(x,top,127,127,rest?tint:'#eef1f4')
     if(edited)rect(x,top,127,7,'#c27a22')
     text(date,x+63,top+17,34,rest?accent:ink,true,'center')
     text(name,x+63,top+71,28,rest?accent:ink,false,'center')
    })
    y+=height-170
   }
  }
  for(const section of sections){
   if(!section.rows.length)continue
   let fresh=true
   function sectionHeader(){
     y+=40
     if(section.title){
       for(const s of wrap(section.title,920,31,true)){text(s,72,y,31,accent,true);y+=46}
       y+=14
     }
   }
   for(const [i,entry] of section.rows.entries()){
    const pair=typeof entry==='object'
    const right=pair?entry.right:''
    const body=pair?entry.left:entry
    ctx.font=font(34,true)
    const wide=right&&ctx.measureText(right).width>450
    const reserved=right&&!wide?Math.ceil(ctx.measureText(right).width)+40:0
    const left=section.numbered||section.checks?154:72
    const rows=wrap(wide?body+'\n'+right:body,1000-left-reserved,34)
    for(let offset=0;offset<rows.length;offset+=28){
     const group=rows.slice(offset,offset+28)
     if(y+group.length*52+36+(fresh?100:0)>2520){
       finish();header();fresh=true
     }
     if(fresh){sectionHeader();fresh=false}
     if(!offset&&section.checks){
       rect(76,y+22,29,29,accent);rect(79,y+25,23,23,'#fffefa')
     }
     if(!offset&&section.numbered)text(String(i+1).padStart(2,'0'),72,y+17,28,accent,true)
     group.forEach((line,j)=>text(line,left,y+14+j*52,34,'#243b3b'))
     if(!offset&&right&&!wide)text(right,1008,y+14,34,entry.warn?'#a73a23':ink,true,'right')
     y+=group.length*52+32
     if(pair&&entry.bar!==undefined&&offset===0){
       rect(72,y,936,10,tint)
       rect(72,y,936*Math.max(0,Math.min(1,entry.bar)),10,entry.warn?'#a73a23':accent)
       y+=24
     }
     rect(72,y,936,2,'#dbe3df')
     y+=4
    }
   }
  }
  finish()
  function render(index){
  const page=pages[index]
  canvas.width=1080;canvas.height=page.height
  ctx.textBaseline='top';ctx.fillStyle='#fffefa';ctx.fillRect(0,0,1080,canvas.height)
  page.draw.forEach(fn=>fn())
  if(pages.length>1){
    ctx.fillStyle=ink;ctx.font=font(26);ctx.textAlign='right'
    ctx.fillText((index+1)+' / '+pages.length,1008,page.height-57)
  }
  }
  const download=index=>canvas.toBlob(blob=>{
    const suffix=pages.length===1?'':'-'+String(index+1).padStart(2,'0')
    try{if(!blob)throw Error();HZZ.download(blob,Array.from(title).slice(0,55).join('')+suffix+'.png')}
    catch{alert('图片导出失败，请检查设备是否允许下载。')}
  })
  if(pages.length===1){render(0);return download(0)}
  let index=0
  const dialog=document.createElement('dialog')
  dialog.className='poster-pages'
  dialog.innerHTML='<div class="actions"><button class="secondary">上一张</button><span role="status"></span><button class="secondary">下一张</button><button>保存这张</button><button class="secondary">关闭</button></div>'
  const [prev,next,save,close]=dialog.querySelectorAll('button')
  function show(i){
    index=i;render(i)
    prev.disabled=!i;next.disabled=i===pages.length-1
    dialog.querySelector('span').textContent=(i+1)+' / '+pages.length
    dialog.scrollTop=0
  }
  prev.onclick=()=>show(index-1);next.onclick=()=>show(index+1)
  save.onclick=()=>download(index);close.onclick=()=>dialog.close()
  dialog.onclose=()=>{canvas.width=0;dialog.remove()}
  dialog.append(canvas);document.body.append(dialog);show(0);dialog.showModal()
 }catch(e){alert(e.message)}
}
const groups=[
 ['生意与账目',[1,2,3,4,8,9,10,19,29],'#dcf3d9','#23654c'],
 ['生活与家庭',[7,11,12,13,17,21,23,24,30],'#ffebcf','#995521'],
 ['学习与办公',[5,14,15,16,25,28],'#e7e6ff','#6252a0'],
 ['运动与出行',[6,18,20,22],'#d6eff9','#216182'],
 ['图片与文件',[26,27],'#ffe2df','#94443e']
].map(([label,ids,...colors])=>[label,ids.filter(i=>titles[i-1]),...colors]).filter(g=>g[1].length);
function icon(i){
 const [,,bg,fg]=groups.find(g=>g[1].includes(i));
 return `<svg class="icon" aria-hidden="true" style="background:${bg};color:${fg}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" stroke-linecap="round"><path d="${paths[i-1]}"/></svg>`;
}
// Print only the document built from public result fields, including browser Ctrl+P.
function printable(root,readPages){
 const paper=document.createElement('article');
 paper.className='paper-only';root.append(paper);
 root.classList.add('has-paper');
 function prepare(){
  paper.replaceChildren();
  const pages=readPages();
  if(!pages.length){
   paper.textContent='还没有可打印的结果，请先生成并核对内容。';return false;
  }
  for(const {title,blocks,labels} of pages){
   const section=document.createElement('section'),heading=document.createElement('h1');
   if(labels)section.className='label-sheet';
   heading.textContent=title;section.append(heading);
   for(const lines of blocks){
    const block=document.createElement('div');
    block.textContent=Array.isArray(lines)?lines.join('\n'):lines;
    section.append(block);
   }
   paper.append(section);
  }
  return true;
 }
 root.preparePaper=prepare;
 return ()=>{if(prepare())window.print()};
}
function setupCalculator(root){
 const form=root.querySelector('form'),result=root.querySelector(':scope > .result')
 const error=root.querySelector(':scope > [role=alert]')
 const edit=document.createElement('button')
 edit.type='button';edit.className='edit-inputs no-print';edit.textContent='↑ 返回调整输入'
 edit.onclick=()=>{
  form.scrollIntoView({block:'start'})
  form.querySelector('input:not([disabled]),textarea,select')?.focus({preventScroll:true})
 }
 result.after(edit)
 result.tabIndex=-1
 result.setAttribute('role','region')
 result.setAttribute('aria-label','计算结果')
 root.classList.add('calculator')
 const groups=form.elements.namedItem('coupon')?
  [['cost','单件成本'],['fee','抽佣与补贴'],['price','促销方案'],['orders','整场预算']]:
  form.elements.namedItem('divisor')?
  [['x','包裹尺寸与重量'],['divisor','计费规则'],['firstKg','首重与续重']]:
  form.elements.namedItem('charge')?
  [['p','当前贷款'],['extra','提前还款方案']]:null
 if(groups){
  form.classList.add('estimate-fields')
  groups.forEach(([name,title],i)=>{
   const heading=document.createElement('h3')
   heading.dataset.step=String(i+1).padStart(2,'0')
   heading.textContent=title
   form.elements.namedItem(name).closest('label').before(heading)
  })
 }
 function mark(){
  root.classList.toggle('pending',!result.firstChild&&!error?.textContent)
 }
 function follow(){
  mark()
  const target=error?.textContent?error:result
  if(!target.textContent)return
  if(target===error)target.tabIndex=-1
  if(target.getBoundingClientRect().top<0||target.getBoundingClientRect().top>innerHeight*.62){
   target.focus({preventScroll:true})
   target.scrollIntoView({block:'start'})
  }
 }
 root.addEventListener('input',mark)
 form.addEventListener('submit',follow)
 root.addEventListener('click',e=>{
  if(e.target.closest('button')&&result.firstChild)mark()
 })
 mark()
}
function boot(){
 addEventListener('beforeprint',()=>$id('tool')?.preparePaper?.());
 addEventListener('afterprint',()=>$id('tool')?.querySelector('.paper-only')?.replaceChildren());
 const single=toolCatalog.length===1;
 $id('clearData').hidden=!features.size;
 if(single){
  $id('back').hidden=true;
  $id('pin').hidden=true;
 }
 document.querySelector('.eyebrow').textContent=toolCatalog.length+' 款工具　/　'+groups.length+' 个分类';
 const validIds=new Set(toolCatalog.map(t=>t.id));
 const chunkLoads=new Map();
 function chunkFor(id){
  if(id>=1&&id<=6)return 'a.js';
  if(id>=7&&id<=18)return 'b.js';
  if(id>=19&&id<=30)return 'c.js';
  return '';
 }
 function loadChunk(id){
  if(tools.has(id))return Promise.resolve();
  const src=chunkFor(id);
  if(!src)return Promise.reject(Error('未知工具模块'));
  if(!chunkLoads.has(src)){
   chunkLoads.set(src,new Promise((resolve,reject)=>{
    const script=document.createElement('script');
    script.src=src;
    script.onload=()=>{
     if(tools.has(id))resolve();
     else{chunkLoads.delete(src);script.remove();reject(Error('工具模块未注册'))}
    };
    script.onerror=()=>{chunkLoads.delete(src);script.remove();reject(Error('无法加载工具模块'))};
    (document.head||document.documentElement).append(script);
   }));
  }
  return chunkLoads.get(src);
 }
 const idsFor=key=>{
  if(single)return [];
  const ids=read(key,[]);
  return Array.isArray(ids)?[...new Set(ids.filter(i=>validIds.has(i)))]:[];
 };
 let selection='全部',pins=idsFor('pins'),active=0,origin=0;
 const q=$id('query'),nav=$id('filters'),catalog=$id('catalog'),pin=$id('pin');
 function toggle(i){
  const next=pins.includes(i)?pins.filter(n=>n!==i):[i,...pins];
  if(save('pins',next)){pins=next;draw()}
 }
 function item(i){
  const star=pins.includes(i);
  const [,,bg,fg]=groups.find(g=>g[1].includes(i))||[,,'#e2f1e8','#245746'];
  return `<div class="item" style="--tone:${fg};--tint:${bg}"><a href="#${i}">${icon(i)}<div><b>${titles[i-1]}</b><span>${descriptions[i-1]}</span></div></a><button aria-label="收藏${titles[i-1]}" aria-pressed="${star}" class="star ${star?'on':''}" data-id="${i}">${star?'★':'☆'}</button></div>`;
 }
 const personal=document.createElement('div')
 personal.className='personal'
 nav.after(personal)
 for(const name of ['全部',...groups.map(g=>g[0]),'收藏','最近']){
  const button=document.createElement('button');
  button.dataset.label=name;
  button.textContent=name;
  const grp=groups.find(g=>g[0]===name);
  if(grp){
   button.dataset.cat='1';
   button.style.setProperty('--tint',grp[2]);
   button.style.setProperty('--tone',grp[3]);
  }
  button.onclick=()=>{selection=name;draw()};
  if(name==='收藏'||name==='最近')personal.append(button);
  else nav.append(button);
 }
 function draw(){
  pin.textContent=pins.includes(active)?'★ 已收藏':'☆ 收藏';
  pin.setAttribute('aria-pressed',String(pins.includes(active)));
  const recent=idsFor('recent')
  for(const b of [...nav.children,...personal.children]){
    const label=b.dataset.label
    b.setAttribute('aria-pressed',String(selection===label))
    if(label==='收藏'||label==='最近'){
      const count=label==='收藏'?pins.length:recent.length
      b.removeAttribute('aria-label')
      b.innerHTML='<span aria-hidden="true">'+(label==='收藏'?'☆':'◷')+'</span> '+label+' <small>'+count+'</small>'
    }
  }
  personal.querySelector('a')?.remove()
  if(recent.length&&selection==='全部'&&!q.value.trim()){
    const resume=document.createElement('a')
    resume.href='#'+recent[0]
    resume.textContent='上次使用 · '+titles[recent[0]-1]+' ↗'
    personal.append(resume)
  }
  const words=q.value.trim().normalize('NFKC').toLowerCase().split(/\s+/);
  const found=new Set(toolCatalog.filter(t=>{
    const info=[t.title,t.description,t.aliases,groups.find(g=>g[1].includes(t.id))?.[0]].join(' ').normalize('NFKC').toLowerCase()
    return words.every(word=>info.includes(word))
  }).map(t=>t.id))
  let html='',total=0;
  for(const [name,ids,bg,fg] of [...groups,['收藏',pins],['最近',recent]]){
   if(selection==='全部'?['收藏','最近'].includes(name):name!==selection)continue;
   const matches=ids.filter(i=>found.has(i));
   total+=matches.length;
   if(matches.length){
    const vars='--tone:'+(fg||'#245746')+';--tint:'+(bg||'#e2f1e8');
    html+='<h2 style="'+vars+'">'+name+'<small>'+matches.length+'</small></h2><div class="shelf" style="'+vars+'">'+matches.map(item).join('')+'</div>';
   }
  }
  $id('summary').hidden=!words[0] && selection==='全部';
  $id('count').textContent=selection+' · '+total+' 款工具';
  const hint=words[0]?'没有匹配的工具，试试更短的关键词。':selection==='收藏'?'点工具旁的星标，就能在这里找到它。':'打开过的工具会显示在这里，最多保留 10 款。';
  catalog.innerHTML=html||'<p class="empty">'+hint+'</p>';
  if(words[0]&&selection!=='全部'&&found.size>total){
   const panel=document.createElement('div')
   panel.className='search-scope'
   const label=document.createElement('span')
   label.textContent=total?'还有 '+(found.size-total)+' 款在当前范围外':'「'+selection+'」中没有匹配项'
   const expand=document.createElement('button')
   expand.type='button'
   expand.textContent='查看全部匹配（'+found.size+'）'
   expand.onclick=()=>{
    selection='全部';draw()
    catalog.querySelector('.item a')?.focus({preventScroll:true})
    $id('summary').scrollIntoView({block:'nearest'})
   }
   panel.append(label,expand)
   if(!total)catalog.replaceChildren(panel)
   else catalog.prepend(panel)
  }
 }
 $id('resetFilter').onclick=()=>{selection='全部';q.value='';draw();q.focus()};
 q.oninput=draw;
 q.onkeydown=e=>{
  if(e.key==='Enter'&&!e.isComposing&&catalog.querySelectorAll('.item').length===1)catalog.querySelector('.item a').click()
 };
 catalog.onclick=e=>{
  const i=e.target.dataset.id;
  if(!i)return;
  toggle(+i);
  (catalog.querySelector('[data-id="'+i+'"]')||$id('home').querySelector('button[aria-pressed=true]')).focus({preventScroll:true});
 };
 pin.onclick=()=>toggle(active);
 let lastY=0,fromRecent=false;
 $id('home').addEventListener('click',e=>{
  const link=e.target.closest('a[href^="#"]')
  if(link){origin=Number(link.hash.slice(1));lastY=scrollY;fromRecent=personal.contains(link)}
 });
 let routeSeq=0;
 function route(){
 const seq=++routeSeq;
 tools.leave();
 if(!active&&!origin)lastY=scrollY;
 active=single?toolCatalog[0].id:Number(location.hash.slice(1));if(!validIds.has(active))active=0;
 const root=document.createElement('section');root.id='tool';$id('tool').replaceWith(root);
 $id('detail').classList.remove('wide-detail')
 $id('home').hidden=!!active;$id('detail').hidden=!active;
 document.title=active?titles[active-1]+' · 化自在':'化自在 · 随身工具箱';
 if(active){
  $id('title').textContent=titles[active-1];
  $id('badge').innerHTML=icon(active);
  $id('intro').textContent=descriptions[active-1];
  const ids=groups.find(g=>g[1].includes(active))[1],index=ids.indexOf(active);
  const next=[...ids.slice(index+1),...ids.slice(0,index)].slice(0,3);
  $id('related').hidden=!next.length;
  $id('related').innerHTML='<h2>相关工具</h2>'+next.map(i=>'<a href="#'+i+'">'+icon(i)+titles[i-1]+'</a>').join('');
  if(!single)save('recent',[active,...idsFor('recent').filter(i=>i!==active)].slice(0,10));
  if([4,5,6,26,27,28,30].includes(active)){
   root.classList.add('special-tool','view-'+active)
   $id('detail').classList.add('wide-detail')
  }
  const isCalc=[1,2,3,19,20,29].includes(active);
  if(isCalc)$id('detail').classList.add('wide-detail');
  const mount=()=>{
   if(seq!==routeSeq)return;
   tools.open(active,root);
   if(isCalc)setupCalculator(root);
  };
  if(showScope(active)&&[21,22,23,24,25,30].includes(active)){
   root.innerHTML='<div class="result" role="status"><h3>暂时无法打开记录</h3><p>请检查浏览器存储权限或宿主连接，恢复后重新加载。原有记录未修改。</p><button type="button">重新加载</button></div>'
   root.querySelector('button').onclick=()=>location.reload()
  }else if(tools.has(active)){
   mount();
  }else{
   loadChunk(active).then(()=>{
    if(seq!==routeSeq)return;
    if(!tools.has(active))throw Error('工具模块未注册');
    mount();
   }).catch(()=>{
    if(seq!==routeSeq)return;
    root.innerHTML='<div class="result" role="alert"><h3>暂时无法加载工具</h3><p>当前网络可能已断开或模块加载失败，请检查网络后重试。</p><button type="button">重试加载</button></div>';
    root.querySelector('button').onclick=()=>{if(seq===routeSeq)route()};
   });
  }
  $id('title').focus({preventScroll:true});
 }
 if(!active)showScope(active)
 draw();scrollTo(0,active?0:lastY)
 if(!active&&origin){
  const anchor=fromRecent?personal.querySelector('a'):catalog.querySelector('a[href="#'+origin+'"]')
  const target=anchor||$id('home').querySelector('button[aria-pressed=true]')
  target?.focus({preventScroll:true})
  if(target){
   const rect=target.getBoundingClientRect()
   if(rect.top<0||rect.bottom>innerHeight)target.scrollIntoView({block:'nearest'})
  }
  origin=0;fromRecent=false
 }
 }
 if(!single)addEventListener('hashchange',route);
 window.addEventListener('storage',handleStorageEvent);
 route();
}
$id('clearData').onclick=()=>{
 if(!confirm('清除当前配置下的工具箱记录、收藏和历史？此操作不可恢复。'))return;
 let failures=0;
 for(const key of features.keys()){
  try{backend(key).removeItem('hzz:'+key)}catch{failures++}
 }
 if(failures){notifyStorage('部分记录未能清除，请检查存储权限后重试。');return}
 location.reload();
};
