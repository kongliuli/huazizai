(() => {
'use strict';
const $=id=>document.getElementById(id);
const paths=window.lifePaths,free=paths.length-1;
const input=$('question-input');
let selected=free,reading=free;
const pane=$('life-intro'),road=$('life-road');
function activate(i){
 const prior=paths[selected];
 if(input.value.trim()===prior.question)input.value='';
 selected=i;
 const p=paths[i];
 [...$('life-paths').children].forEach((btn,j)=>btn.setAttribute('aria-pressed',String(i===j)));
 pane.hidden=i===free;
 $('life-brief').textContent=p.intro;
 road.replaceChildren();
 p.steps.forEach(s=>{const span=document.createElement('span');span.textContent=s[0];road.append(span)});
 if(!input.value.trim()&&i!==free)input.value=p.question;
 if(i===free)input.placeholder='写下心事，或选一个议题';
 else input.placeholder=p.question;
 input.dispatchEvent(new Event('input',{bubbles:true}));
 $('use-question').textContent=input.value.trim()===p.question?'换成自己的问题':'试用这个问题';
}
for(const [i,item] of paths.entries()){
 const b=document.createElement('button');b.type='button';b.className='life-topic';b.dataset.topic=item.name;
 b.textContent=item.name;b.onclick=()=>activate(i);
 $('life-paths').append(b);
}
$('use-question').onclick=()=>{
 const v=paths[selected].question;
 if(input.value.trim()&&input.value.trim()!==v&&!confirm('用示例问题替换现在的内容？'))return;
 input.value=input.value.trim()===v?'':v;
 input.dispatchEvent(new Event('input',{bubbles:true}));
 input.focus();
};
input.addEventListener('input',()=>{
 $('use-question').textContent=input.value.trim()===paths[selected].question?'换成自己的问题':'试用这个问题';
});
function active(){return paths[reading]}
function voice(item){return window.cardVoices[item.card.id][item.isReversed?2:1]}
function goodHook(n,step){
 const base=step[1];
 if(!n)return base;
 return n.card.nameZh+' · '+base;
}
function read(items,base){
 const p=active(),mid=items.length===3?1:0,c=items[mid];
 const hooks=p.steps.map((step,j)=>goodHook(items.length===3?items[j]:c,step));
 const reflection=items.length===3?items.map((item,i)=>p.steps[i][0]+' · '+item.card.nameZh+'，'+voice(item)).join(' '):p.intro;
 const brief=items.map(a=>voice(a)).join(' ');
 return {...base,headline:p.close,card_reading:reflection,action_advice:p.steps[2][5],followup_hooks:hooks,poster_excerpt:brief,poster_quote:voice(c),topic:p.name};
}
function reflect(item,index,j,count){
 const p=active(),step=p.steps[count===3?j:index];
 $('guide-name').textContent=p.name+'   /   '+(count===3?'第 '+(j+1)+' 张':'第 '+(index+1)+' 层');
 $('guide-phase').textContent=step[0]+' · '+step[1];
 $('guide-story').textContent=step[4];
 $('guide-next').textContent=step[5];
 $('star-change').textContent=(count===3?'换个问法':'换一层')+' '+(index+1)+'/3';
 return step[count===3?1+((index+1)%3):item.isReversed?3:2];
}
function answer(items,value){
 const p=active();
 const found=p.steps.findIndex((s,i)=>goodHook(items.length===3?items[i]:items[0],s)===value);
 let k=found;
 if(k<0)k=/以前|以前的|过去|当初|起因|哪里来|原话|上次|为什么/.test(value)?0:/下一步|明天|行动|怎样|怎么|做什么|开始|结束|再试|试试/.test(value)?2:1;
 const step=p.steps[k],card=items.length===3?items[k]:items[0];
 const title=card.card.nameZh+' · '+step[0];
 return {answer:title+'。'+voice(card)+step[4],advice:step[5],poster_whisper:'',source:'local'};
}
window.inquiry={
 track:active,voice,read,answer,reflect,
 begin(t){
  reading=selected;
  if(selected===free){
    const i=paths.findIndex(p=>p.question===t);
    if(i>=0)reading=i;
  }
 },
 recall(record){const i=paths.findIndex(s=>s.close===record.headline);reading=i<0?free:i}
};
activate(free);
})();
