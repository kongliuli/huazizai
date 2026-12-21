import {MiniAvgEngine} from './avg-engine.js';
import {XhsBridge} from './shared/xhs-bridge.js';
import {AudioSynth} from './shared/audio-synth.js';
import {PosterExporter} from './shared/poster-exporter.js';
const $=id=>document.getElementById(id), bridge=new XhsBridge(),audio=new AudioSynth();audio.muted=true;
let engine, busy=false,poster='',playback=0,fastForward=false,following=true;
const say=text=>{$('status').textContent=text;};
function stats(){ $('stats').replaceChildren();for(const d of engine.story.meta.stats){const box=document.createElement('div');box.className='stat-item';const label=document.createElement('p');label.textContent=d.name+' '+engine.stats[d.id]+(d.unit||'');const bar=document.createElement('progress');bar.max=d.max;bar.value=engine.stats[d.id];bar.setAttribute('aria-label',d.name);box.append(label,bar);$('stats').append(box);} }
function message(speaker,text,mine=false){const row=document.createElement('div');row.className='message'+(mine?' mine':'');const avatar=document.createElement('span');avatar.className='avatar';avatar.textContent=mine?'我':speaker.slice(-2);const content=document.createElement('div');const name=document.createElement('p');name.className='sender';name.textContent=speaker;const bubble=document.createElement('p');bubble.className='bubble';bubble.textContent=text;content.append(name,bubble);row.append(avatar,content);$('dialogue').append(row);scrollChat();return row;}
function scrollChat(){if(following)$('dialogue').scrollTop=$('dialogue').scrollHeight;else $('new-message').hidden=false;}
$('dialogue').addEventListener('scroll',()=>{const log=$('dialogue');following=log.scrollHeight-log.clientHeight-log.scrollTop<35;if(following)$('new-message').hidden=true;});
$('new-message').addEventListener('click',()=>{following=true;$('new-message').hidden=true;scrollChat();});
$('skip').addEventListener('click',()=>{fastForward=true;});
$('replay-log').addEventListener('click',()=>{$('play').hidden=false;$('choices').replaceChildren();document.querySelector('.reply-label').hidden=true;$('skip').hidden=true;scrollChat();});
async function node(n){
 const run=++playback;busy=true;fastForward=false;$('skip').hidden=false;$('choices').replaceChildren();document.querySelector('.reply-label').hidden=true;
 $('play').hidden=false;$('ending').hidden=true;const chat=n.chat;$('speaker').textContent=chat?.room||n.speaker;
 const time=document.createElement('p');time.className='chat-time';time.textContent=chat?.time||'新的会话';$('dialogue').append(time);stats();scrollChat();
 for(const m of chat?.messages||[{speaker:n.speaker,text:n.text}]){
  const typing=message(m.speaker,'正在输入…');typing.classList.add('typing');
  if(!fastForward)await new Promise(resolve=>setTimeout(resolve,Math.min(1500,500+m.text.length*22)));
  typing.remove();if(run!==playback)return;
  message(m.speaker,m.text);audio.playClick();
  if(!fastForward)await new Promise(resolve=>setTimeout(resolve,320));if(run!==playback)return;
 }
 n.choices.forEach((c,i)=>{const button=document.createElement('button');button.className='choice-btn';button.textContent=c.label;button.addEventListener('click',()=>choose(i,button));$('choices').append(button);});
 $('skip').hidden=true;document.querySelector('.reply-label').hidden=false;busy=false;scrollChat();
}

async function choose(index,button){if(busy||!button.isConnected)return;busy=true;const run=playback;try{audio.playClick();const reply=engine.getCurrentNode().choices[index].label;const result=engine.choose(index);if(!result)return;message('我',reply,true);$('barrage').textContent=result.barrage;if(result.type==='node'){await node(result.node);return;}const e=result.ending;$('play').hidden=true;$('ending').hidden=false;$('ending-title').textContent=e.rank+' · '+e.title;$('comment').textContent=e.comment;stats();poster=PosterExporter.renderCard({badge:e.rank.split(' · ')[0],color:e.shareColor,summary:e.shareSummary,route:engine.history.slice(-2).map(h=>engine.story.nodes[h.nodeId].choices.find(c=>c.label===h.choiceLabel)?.shareLabel||h.choiceLabel),title:e.shareTitle,subtitle:'虚构职场故事 · 本局结果',stats:engine.story.meta.stats.map(d=>({label:d.name,value:engine.stats[d.id]+(d.unit||'')})),bodyLines:[e.comment,e.tag],footerTag:'游戏剧情与数字仅供娱乐，不构成法律建议'});$('poster').src=poster;$('copy-text').value=`${e.shareTitle}。\n${e.shareSummary}\n这局选过：${engine.history.slice(-2).map(h=>engine.story.nodes[h.nodeId].choices.find(c=>c.label===h.choiceLabel)?.shareLabel||h.choiceLabel).join("；")}。\n#职场互动剧\n虚构故事，仅供娱乐。`;await engine.unlockEnding(e);if(engine.persisted===false)say('收藏未能持久保存，本次会话仍可查看。');}catch(e){say(e.message);}finally{if(run===playback)busy=false;}}
$('reset').addEventListener('click',()=>{if(engine){following=true;$('new-message').hidden=true;$('dialogue').replaceChildren();node(engine.reset());$('barrage').textContent='新的一局，从周五晚上开始。';say('');}});
$('sound').addEventListener('click',()=>{audio.muted=!audio.muted;$('sound').textContent='音效：'+(audio.muted?'关':'开');$('sound').setAttribute('aria-pressed',String(!audio.muted));});
$('save').addEventListener('click',async()=>{if(!poster)return;$('save').disabled=true;try{say(await bridge.saveDataUrlToAlbum(poster,'office-result.png'));}catch{say('保存未完成，请重试，预览仍保留。');}finally{$('save').disabled=false;}});
$('copy').addEventListener('click',async()=>{try{say(await bridge.shareToNote({text:$('copy-text').value}));}catch{say('复制未完成，可手动选择上方文案。');}});
$('gallery').addEventListener('click',async()=>{if(!engine)return;const raw=await bridge.getStorage('unlocked_endings',[]),ids=Array.isArray(raw)?raw:[];$('list').replaceChildren();for(const e of engine.story.endings){const row=document.createElement('p');row.className='gallery-item';row.textContent=ids.includes(e.id)?e.rank+' · '+e.title:'??? · 未解锁';$('list').append(row);}$('collection').showModal();});$('close').addEventListener('click',()=>$('collection').close());
try{const response=await fetch('./stories/office-rectify.json');if(!response.ok)throw Error('剧本加载失败，请刷新重试。');engine=new MiniAvgEngine(await response.json(),bridge);following=true;$('new-message').hidden=true;$('dialogue').replaceChildren();node(engine.reset());$('barrage').textContent='这一次，试试不同的选择。';}catch(e){$('dialogue').textContent='无法启动：'+e.message;say('请通过本地 HTTP 服务打开页面并刷新。');}
