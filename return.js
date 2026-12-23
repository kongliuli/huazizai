(function(){
  const safeUrl=(input,base)=>{
    try{return base===undefined?new URL(input):new URL(input,base)}catch{return null}
  };
  const findScript=()=>{
    if(document.currentScript)return document.currentScript;
    try{return document.querySelector('script[src*="return.js"]')}catch{return null}
  };
  const resolveBase=()=>{
    const scriptEl=findScript();
    const pageHref=typeof location==='object'&&location&&typeof location.href==='string'?location.href:'';
    const rawRoot=scriptEl&&scriptEl.dataset&&typeof scriptEl.dataset.root==='string'?scriptEl.dataset.root.trim():'';
    if(rawRoot){
      const explicit=safeUrl(rawRoot,pageHref||undefined);
      if(explicit){
        if(!explicit.pathname.endsWith('/'))explicit.pathname+='/';
        explicit.search='';
        explicit.hash='';
        return explicit.href;
      }
    }
    const scriptSrc=scriptEl&&typeof scriptEl.src==='string'?scriptEl.src.trim():'';
    if(scriptSrc){
      const resolvedSrc=safeUrl(scriptSrc,pageHref||undefined);
      const fromSrc=resolvedSrc?safeUrl('./',resolvedSrc.href):null;
      if(fromSrc)return fromSrc.href;
    }
    const fallback=safeUrl('../../',pageHref||undefined);
    return fallback?fallback.href:null;
  };
  const resolveTarget=(rel,base,fallback)=>{
    if(base){
      const target=safeUrl(rel,base);
      if(target)return target.href;
    }
    return fallback;
  };
  const escapeAttr=s=>String(s).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  const base=resolveBase();
  const onlineHref=resolveTarget('#works',base,'../../#works');
  const offlineHref=resolveTarget('pocket/',base,'../../pocket/');
  const holder=document.createElement('div');
  const root=holder.attachShadow({mode:'open'});
  root.innerHTML='<style>:host{all:initial;position:fixed;z-index:9999;right:0;top:max(96px,27vh);display:block}nav{display:block}a{display:flex;align-items:center;justify-content:center;background:#fffdf5eb;color:#253631;border:1px solid #585b502d;border-right:0;border-radius:18px 0 0 18px;box-shadow:0 2px 9px #0001;font:14px/1.3 system-ui,sans-serif;min-width:32px;min-height:36px;text-decoration:none;padding:0 7px;white-space:nowrap;cursor:pointer}span{display:none}a:hover span,a:focus-visible span{display:inline-block;margin-left:4px}svg{display:block;flex:none}a:focus-visible{outline:2px solid #9e4b1f;outline-offset:2px}@media(max-width:700px){:host{top:auto;bottom:calc(92px + env(safe-area-inset-bottom,0px))}a{min-width:30px;width:30px;box-sizing:border-box;height:44px;padding:0 4px 0 6px;background:#fffcf5e6}svg{width:15px;height:15px}a:not(.open):hover span{display:none}a:focus-visible,a.open{width:auto;min-width:46px;height:44px;padding-inline:12px;background:#fffdf5f2}a.open svg{width:16px;height:16px}a.open span{display:inline-block;margin-left:6px}}@media print{a{display:none}}</style><nav aria-label="返回化自在作品集"><a href="'+escapeAttr(onlineHref)+'" aria-label="全部作品 · 回到化自在作品集" title="回到化自在作品集"><svg aria-hidden="true" focusable="false" width="16" height="16" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M2 3h5v5H2zM11 3h5v5h-5zM2 12h5v4H2zM11 12h5v4h-5z"/></svg><span>全部作品</span></a></nav>';
  document.body.appendChild(holder);
  const a=root.querySelector('a');
  let startY=null,offset=0,moved=false;
  a.style.touchAction='none';
  a.onpointerdown=e=>{if(e.button!==0)return;startY=e.clientY;offset=holder.getBoundingClientRect().top;moved=false;a.setPointerCapture(e.pointerId)};
  a.onpointermove=e=>{if(startY===null)return;const delta=e.clientY-startY;if(Math.abs(delta)>6)moved=true;if(moved){holder.style.bottom='auto';holder.style.top=Math.max(10,Math.min(innerHeight-48,offset+delta))+'px'}};
  a.onlostpointercapture=()=>{startY=null};
  let timeout;
  const fold=()=>a.classList.remove('open');
  const setPath=()=>{const online=navigator.onLine;a.href=online?onlineHref:offlineHref;const label=online?'全部作品':'离线作品夹';a.querySelector('span').textContent=label;if(a.setAttribute)a.setAttribute('aria-label',label+' · 回到化自在作品集')};
  setPath();addEventListener('online',setPath);addEventListener('offline',setPath);
  a.onclick=e=>{
   if(moved&&e.detail){e.preventDefault();moved=false;return}
   if(e.detail&&matchMedia('(max-width:700px)').matches&&!a.classList.contains('open')){
    e.preventDefault();a.classList.add('open');clearTimeout(timeout);timeout=setTimeout(fold,4600);
   }
  };
  document.addEventListener('pointerdown',e=>{if(e.target!==holder)fold()},{passive:true});
  addEventListener('resize',()=>{const t=parseFloat(holder.style.top);if(Number.isFinite(t))holder.style.top=Math.max(8,Math.min(innerHeight-50,t))+'px'});
})();
