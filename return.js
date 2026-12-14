(function(){
  const holder=document.createElement('div');
  const root=holder.attachShadow({mode:'open'});
  root.innerHTML='<style>:host{all:initial;position:fixed;z-index:9999;right:0;top:max(80px,22vh);display:block}a{display:flex;align-items:center;justify-content:center;background:#fffdf5eb;color:#334741;border:1px solid #585b502d;border-right:0;border-radius:18px 0 0 18px;box-shadow:0 2px 9px #0001;font:14px/1.3 system-ui,sans-serif;min-height:32px;text-decoration:none;padding:0 5px;white-space:nowrap;cursor:pointer}span{display:none}a:hover span,a:focus-visible span{display:inline-block;margin-left:4px}svg{display:block}a:focus-visible{outline:2px solid #bb602e}@media print{a{display:none}}</style><a href="../../#works" aria-label="回到化自在作品集" title="回到化自在作品集"><svg width="16" height="16" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M2 3h5v5H2zM11 3h5v5h-5zM2 12h5v4H2zM11 12h5v4h-5z"/></svg><span>全部作品</span></a>';
  document.body.appendChild(holder);
  const a=root.querySelector('a');
  let startY=null,offset=0,moved=false;
  a.style.touchAction='none';
  a.onpointerdown=e=>{if(e.button!==0)return;startY=e.clientY;offset=holder.getBoundingClientRect().top;moved=false;a.setPointerCapture(e.pointerId)};
  a.onpointermove=e=>{if(startY===null)return;const delta=e.clientY-startY;if(Math.abs(delta)>6)moved=true;if(moved)holder.style.top=Math.max(10,Math.min(innerHeight-48,offset+delta))+'px'};
  a.onlostpointercapture=()=>{startY=null};
  a.onclick=e=>{if(moved&&e.detail)e.preventDefault();moved=false};
})();
