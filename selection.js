/* Optional deep links to a read-only starter. No forced data entry, saves or exports. */
(() => {
 if(location.hash!=='#selection')return;
 const slug=location.pathname.match(/\/apps\/([^/]+)\//)?.[1];
 const paths={
  fan:['#stage-0','#open-folio','[data-folio="3"]'],
  film:['#pick-story','[data-volume="2"]'],
  itabag:['#stage-0','#open-club','[data-club="4"]'],
  photocard:['#stage-0','#print-library','[data-print="0"]'],
  tongpin:['[data-do="mode"][data-value="2"]','[data-do="topic"][data-value="4"]','[data-do="after"]'],
  stars:['.cab-toggle','.cab-tab','.cab-item'],
  starwhisper:['.life-topic[data-topic="创作卡点"]'],
  shijing:['.edition-salon [data-open-collection]','[data-issue]'],
  kline:[':history','[data-review-start]','.memory-tabs [data-group="1"]','.memory-rail [data-topic="4"]'],
  wardrobe:['[data-fit-enter]','[data-season="3"]','.look-scenes [data-scene="0"]']
 };
 const steps=paths[slug];if(!steps)return;
 let stop=false;
 const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
 const cancel=e=>{if(e.isTrusted)stop=true};
 async function open(){
  document.addEventListener('pointerdown',cancel,true);document.addEventListener('keydown',cancel,true);
  try{
   for(const sel of steps){
    let el;
    for(let attempt=0;attempt<65&&!stop;attempt++){
     const list=sel===':history'?[...document.querySelectorAll('button')].filter(b=>b.textContent.trim()==='只看经历'):[...document.querySelectorAll(sel)];
     el=list.find(n=>!n.disabled&&n.getClientRects().length&&getComputedStyle(n).visibility!=='hidden');
     if(el)break;await wait(100);
    }
    if(stop||!el)return;
    if(el.matches('[data-issue]')){
     el.value='4';el.dispatchEvent(new Event('change',{bubbles:true}))
    }else if(el.getAttribute('aria-pressed')!=='true')el.click();
    await wait(slug==='fan'&&sel==='#stage-0'?1350:120)
   }
   if(stop)return;
   if(slug==='starwhisper')document.querySelector('.life-topic[aria-pressed="true"]')?.scrollIntoView({block:'center'});
   else if(slug==='tongpin')document.querySelector('.chapter-leaf')?.scrollIntoView({block:'center'});
   else if(slug==='stars')document.querySelector('picture-study[data-place=glossary]')?.scrollIntoView({block:'center'});
   else if(document.querySelector('dialog[open]'))document.querySelectorAll('dialog[open]').forEach(d=>d.scrollTop=0);
   document.documentElement.dataset.selection='open';
  }finally{
   document.removeEventListener('pointerdown',cancel,true);document.removeEventListener('keydown',cancel,true)
  }
 }
 if(document.readyState==='complete')open();else document.addEventListener('DOMContentLoaded',open,{once:true});
})();
