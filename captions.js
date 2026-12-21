(() => {
 const SRCLANG='zh-CN',LABEL='中文字幕';
 const MODES=new Set(['showing','hidden','disabled']);
 const states=new WeakMap();
 const validMode=(mode,fallback='showing')=>MODES.has(mode)?mode:fallback;
 function getState(video,fallback='showing'){
  let state=states.get(video);
  if(!state){
   state={mode:validMode(fallback,'showing'),swapping:false,bound:false,onModeChange:null};
   states.set(video,state);
  }
  return state;
 }
 function trackURL(id,duration=15,base='./cinema/'){
  const prefix=base&&!base.endsWith('/')?base+'/':(base||'');
  return prefix+id+'-'+duration+'.vtt';
 }
 function parseSource(src){
  if(!src)return null;
  const m=String(src).match(/^(.*\/)?([a-z]+)-(15|18)\.mp4(?:[?#].*)?$/i);
  return m?{base:m[1]||'',id:m[2].toLowerCase(),duration:Number(m[3])}:null;
 }
 function findCaptionTrack(video){
  const list=video&&video.textTracks;
  if(!list||!list.length)return null;
  for(let i=0;i<list.length;i++)if(list[i].kind==='captions')return list[i];
  return list[0];
 }
 function getMode(video,fallback='showing'){
  const track=findCaptionTrack(video);
  if(track&&MODES.has(track.mode))return track.mode;
  const state=video?states.get(video):null;
  return state?state.mode:validMode(fallback,'showing');
 }
 function applyMode(video,mode){
  if(!video)return;
  const state=getState(video,mode);
  const next=validMode(mode,state.mode);
  state.mode=next;
  const track=findCaptionTrack(video);
  if(!track)return;
  state.swapping=true;
  try{if(track.mode!==next)track.mode=next}
  catch{}
  finally{state.swapping=false}
 }
 function ensureListeners(video,state){
  if(state.bound||!video)return;
  state.bound=true;
  const list=video.textTracks;
  if(list&&typeof list.addEventListener==='function'){
   list.addEventListener('change',()=>{
    if(state.swapping)return;
    const track=findCaptionTrack(video);
    if(!track||!MODES.has(track.mode))return;
    state.mode=track.mode;
    if(typeof state.onModeChange==='function')state.onModeChange(track.mode);
   });
  }
  video.addEventListener('loadedmetadata',()=>applyMode(video,state.mode));
 }
 function guardTrack(track,video,state){
  track.addEventListener('error',e=>{
   if(e&&typeof e.stopPropagation==='function')e.stopPropagation();
   state.swapping=true;
   try{if(track.track)track.track.mode='disabled'}
   catch{}
   finally{state.swapping=false}
  });
  track.addEventListener('load',()=>{
   if(!track.isConnected)return;
   applyMode(video,state.mode);
  });
 }
 function attach(video,options={}){
  if(!video)return null;
  const state=getState(video,options.mode);
  if(typeof options.onModeChange==='function')state.onModeChange=options.onModeChange;
  const mode=MODES.has(options.mode)?options.mode:getMode(video,state.mode);
  state.mode=mode;
  ensureListeners(video,state);
  const src=options.src||trackURL(options.id,options.duration||15,options.base!==undefined?options.base:'./cinema/');
  const track=document.createElement('track');
  track.kind='captions';
  track.srclang=SRCLANG;
  track.label=LABEL;
  track.src=src;
  track.default=mode==='showing';
  guardTrack(track,video,state);
  state.swapping=true;
  try{
   video.querySelectorAll('track[kind="captions"]').forEach(node=>node.remove());
   video.append(track);
   if(track.track)track.track.mode=mode;
  }catch{}
  finally{state.swapping=false}
  return track;
 }
 function bind(video,options={}){
  if(!video)return{sync(){},getMode:()=>'showing',setMode(){}};
  const state=getState(video,options.mode||'showing');
  if(typeof options.onModeChange==='function')state.onModeChange=options.onModeChange;
  ensureListeners(video,state);
  let track=video.querySelector('track[kind="captions"]');
  if(!track){
   const parsed=parseSource(video.getAttribute('src')||video.currentSrc);
   if(parsed)track=attach(video,{...parsed,mode:state.mode,onModeChange:state.onModeChange});
  }else{
   guardTrack(track,video,state);
   applyMode(video,state.mode);
  }
  return{
   sync:()=>applyMode(video,state.mode),
   getMode:()=>getMode(video,state.mode),
   setMode:mode=>applyMode(video,mode)
  };
 }
 function clear(video){
  if(!video)return;
  const state=states.get(video);
  if(state)state.swapping=true;
  try{video.querySelectorAll('track').forEach(node=>node.remove())}
  finally{if(state)state.swapping=false}
 }
 window.HuazizaiCaptions={trackURL,parseSource,getMode,applyMode,attach,bind,clear};
})();
