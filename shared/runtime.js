// Browser and embedded builds use the same synchronous, string-based storage contract.
(() => {
  'use strict';
  const policy = globalThis.HZZ_PROFILE?.storage ?? {};
  const space=globalThis.HZZ_PROFILE?.namespace;
  const labels = {local:'本机', memory:'本页临时空间', host:'宿主'};
  const instances = new Map();
  function storage(feature) {
    if (instances.has(feature)) return instances.get(feature);
    const requested = Object.hasOwn(policy,feature) ? policy[feature] : 'auto';
    let mode = requested, driver;
    if (mode === 'auto' || mode === 'local') {
      try {
        driver = globalThis.localStorage;
        void driver.length;
        mode = 'local';
      } catch (err) {
        if (requested !== 'auto') throw err;
        mode = 'memory';
      }
    }
    if (mode === 'memory') {
      const entries = new Map();
      driver = {
        getItem:key=>entries.get(key) ?? null,
        setItem:(key,value)=>entries.set(key,value),
        removeItem:key=>entries.delete(key)
      };
    }
    if (mode === 'host') driver = globalThis.HZZ_HOST?.storage?.(feature);
    if (!Object.hasOwn(labels,mode) || !['getItem','setItem','removeItem'].every(m=>typeof driver?.[m]==='function'))
      throw Error(feature+' 存储配置不可用');
    function call(method,...args) {
      if(space)args[0]='hzz-delivery:'+space+':'+args[0];
      const result = driver[method](...args);
      if (result === false || typeof result?.then === 'function') throw Error('存储未确认完成');
      return result;
    }
    const api = Object.freeze({
      mode, label:labels[mode],
      getItem(key) {
        const value = call('getItem',key);
        if (value !== null && typeof value !== 'string') throw Error('存储返回格式不正确');
        return value;
      },
      setItem(key,value) {call('setItem',key,String(value))},
      removeItem(key) {call('removeItem',key)}
    });
    instances.set(feature,api);
    return api;
  }
  function download(source,name) {
    const file = name.replace(/[\\/:*?"<>|\n\r]/g,'-');
    if (globalThis.HZZ_PROFILE?.download === 'host') {
      if (globalThis.HZZ_HOST?.download?.(source,file)!==true) throw Error('宿主未接受文件');
      return;
    }
    const blob = source instanceof Blob;
    if (!blob && !/^data:image\/(png|jpeg|webp);base64,/.test(source)) throw Error('无效的图片');
    const link = document.createElement('a');
    link.download=file;
    link.href=blob?URL.createObjectURL(source):source;
    document.body.appendChild(link);
    try { link.click() }
    finally {
      link.remove();
      if (blob) setTimeout(()=>URL.revokeObjectURL(link.href),30000);
    }
  }
  function registry() {
    const handlers=new Map();
    let dispose;
    return Object.freeze({
      register(id,render) {
        if(handlers.has(id)||typeof render!=='function') throw Error('无效或重复的入口 '+id);
        handlers.set(id,render);
      },
      has:id=>handlers.has(id),
      leave(){const old=dispose;dispose=null;if(typeof old==='function')old()},
      open(id,root){this.leave();dispose=handlers.get(id)(root)}
    });
  }
  // Position is the focal point within the available overflow, from -100 to 100.
  function drawImageFrame(ctx,pic,left,top,width,height,options={}){
    const {rotation=0,zoom=100,x=0,y=0,mirror=false,fit='crop'}=options;
    if(![0,90,180,270].includes(rotation))throw Error('旋转角度无效');
    const sw=pic.naturalWidth||pic.width,sh=pic.naturalHeight||pic.height;
    if(![sw,sh,width,height,zoom].every(v=>Number.isFinite(v)&&v>0))throw Error('图片尺寸无效');
    const horizontal=rotation%180===0;
    const iw=horizontal?sw:sh,ih=horizontal?sh:sw;
    const scale=fit==='pad'?Math.min(width/iw,height/ih):Math.max(width/iw,height/ih)*zoom/100;
    const offset=(space,value)=>fit==='pad'?0:space*Math.max(-100,Math.min(100,value))/200;
    ctx.save();
    try{
      ctx.beginPath();ctx.rect(left,top,width,height);ctx.clip();
      ctx.translate(left+width/2,top+height/2);
      if(mirror)ctx.scale(-1,1);
      ctx.translate(offset(width-iw*scale,x),offset(height-ih*scale,y));
      ctx.rotate(rotation*Math.PI/180);
      ctx.drawImage(pic,-sw*scale/2,-sh*scale/2,sw*scale,sh*scale);
    }finally{ctx.restore()}
  }
  function projectFile(product,version,validate,maxBytes){
    async function checksum(body){
      if(!globalThis.crypto?.subtle)throw Error('当前环境不能校验工程，请用本地文件或 HTTPS 打开。');
      const bytes=new TextEncoder().encode(JSON.stringify(body));
      const digest=await crypto.subtle.digest('SHA-256',bytes);
      return Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,'0')).join('');
    }
    return Object.freeze({
      async encode(payload){
        if(!validate(payload))throw Error('工程内容不完整。');
        const body={format:1,product,version,payload};
        const blob=new Blob([JSON.stringify({...body,sha256:await checksum(body)})],{type:'application/json'});
        if(blob.size>maxBytes)throw Error('工程文件过大，请缩小图片后重试。');
        return blob;
      },
      async decode(file){
        if(!file.size||file.size>maxBytes)throw Error('文件为空或超过工程大小限制。');
        let data;
        try{data=JSON.parse(await file.text())}catch{throw Error('无法读取工程文件。')}
        if(data?.product!==product)throw Error('此文件不属于当前产品。');
        if(data.format!==1||data.version!==version)throw Error('当前版本不支持此工程。');
        const {format,payload}=data;
        if(!validate(payload)||data.sha256!==await checksum({format,product,version,payload}))
          throw Error('工程内容损坏或已被修改。');
        return payload;
      }
    });
  }
  function history(limit=30){
    if(!Number.isSafeInteger(limit)||limit<1)throw RangeError('无效的历史容量');
    const past=[],future=[];
    function move(from,to,current){
      if(!from.length)return;
      to.push(current);
      return from.pop();
    }
    return Object.freeze({
      get canUndo(){return past.length>0},
      get canRedo(){return future.length>0},
      record(before){past.push(before);if(past.length>limit)past.shift();future.length=0},
      undo:current=>move(past,future,current),
      redo:current=>move(future,past,current),
      clear(){past.length=future.length=0}
    });
  }
  function reorder(items,from,to){
    if(![from,to].every(i=>Number.isInteger(i)&&i>=0&&i<items.length))throw RangeError('位置超出范围');
    const next=items.slice();
    next.splice(to,0,next.splice(from,1)[0]);
    return next;
  }
  function recordStore(driver,key,capacity,valid){
   function read(){
    const raw=driver.getItem(key),list=raw===null?[]:JSON.parse(raw);
    if(!Array.isArray(list)||list.length>capacity||list.some(x=>!x||typeof x.id!=='string'||!Number.isFinite(x.time)||!valid(x))||new Set(list.map(v=>v.id)).size!==list.length)throw Error('收藏记录异常，未覆盖已有内容。');
    return list
   }
   function save(data,old){
    const prior=read();
    if(old&&JSON.stringify(prior.find(x=>x.id===old.id))!==JSON.stringify(old))throw Error('另一页面已更新本条，请重新打开核对。');
    if(!old&&prior.length>=capacity)throw Error('已存满 '+capacity+' 份，先删除不需要的记录，再保存。');
    const now=Date.now(),v=Object.assign({},data,{id:old?old.id:now+'-'+Math.random().toString(36).slice(2),time:now});
    if(!valid(v))throw Error('当前内容无效，没有保存。');
    driver.setItem(key,JSON.stringify([v,...prior.filter(x=>x.id!==v.id)]));return v;
   }
   function remove(old){
    const rows=read();
    if(JSON.stringify(rows.find(x=>x.id===old.id))!==JSON.stringify(old))throw Error('收藏内容已更新，请重开后再试。');
    driver.setItem(key,JSON.stringify(rows.filter(x=>x.id!==old.id)));
   }
   function append(rows,expected){
    const current=read();
    if(JSON.stringify(current)!==expected)throw Error('收藏已变化，请重新选择备份核对。');
    const merged=[...rows,...current];
    if(merged.length>capacity||rows.some(v=>!v||typeof v.id!=='string'||!Number.isFinite(v.time)||!valid(v))||new Set(merged.map(v=>v.id)).size!==merged.length)
     throw Error('不能合并，请检查剩余容量和记录。');
    driver.setItem(key,JSON.stringify(merged));
   }
   return {read,save,remove,append};
  }
  const palettes=Object.freeze({original:'原色',warm:'暖阳',cool:'青蓝',soft:'柔雾',ink:'黑白'});
  const validTone=t=>t===undefined||!!t&&typeof t.preset==='string'&&Object.hasOwn(palettes,t.preset)&&
    Number.isInteger(t.amount)&&t.amount>=0&&t.amount<=100;
  function tonePixels(bytes,t){
    if(!validTone(t))throw Error('调色参数无效');
    if(!t?.amount||t.preset==='original')return;
    const strength=t.amount/100;
    for(let i=0;i<bytes.length;i+=4){
      const r=bytes[i],g=bytes[i+1],b=bytes[i+2];
      let R,G,B;
      switch(t.preset){
        case 'ink': R=G=B=.2126*r+.7152*g+.0722*b;break;
        case 'warm': R=r*1.06+10;G=g*.99+4;B=b*.84;break;
        case 'cool': R=r*.85;G=g*1.02+4;B=b*1.08+7;break;
        case 'soft': R=r*.78+48;G=g*.78+44;B=b*.78+46;break;
      }
      bytes[i]+=strength*(R-r);bytes[i+1]+=strength*(G-g);bytes[i+2]+=strength*(B-b);
    }
  }
  // Keep a bounded cache for immutable input images, never write into the source.
  const previews=[];
  function toned(pic,t){
    if(!t?.amount||t.preset==='original')return pic;
    const hit=previews.find(v=>v.pic===pic&&v.key===t.preset+t.amount);
    if(hit)return hit.canvas;
    const canvas=document.createElement('canvas');
    const w=pic.naturalWidth||pic.width,h=pic.naturalHeight||pic.height;
    const scale=Math.min(1,2200/Math.max(w,h));
    canvas.width=Math.max(1,Math.round(w*scale));canvas.height=Math.max(1,Math.round(h*scale));
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    ctx.drawImage(pic,0,0,canvas.width,canvas.height);
    const pixels=ctx.getImageData(0,0,canvas.width,canvas.height);
    tonePixels(pixels.data,t);ctx.putImageData(pixels,0,0);
    previews.push({pic,canvas,key:t.preset+t.amount});
    while(previews.length>8||previews.reduce((n,v)=>n+v.canvas.width*v.canvas.height,0)>10000000)previews.shift();
    return canvas;
  }
  function toneControl(host,apply){
    const select=host.querySelector('select'),amount=host.querySelector('input'),label=host.querySelector('output');
    for(const [key,name] of Object.entries(palettes))select.add(new Option(name,key));
    function sync(t){
      select.value=t?.preset??'original';amount.value=t?.amount??100;
      amount.disabled=select.value==='original';
      label.value=amount.disabled?'未调色':amount.value+'%';
    }
    function commit(){
      const next={preset:select.value,amount:Number(amount.value)};
      sync(next);apply(next);
    }
    select.onchange=amount.onchange=commit;
    amount.oninput=()=>{label.value=amount.value+'%'};
    sync();
    return sync;
  }
  globalThis.HZZ = Object.freeze({storage,download,registry,drawImageFrame,projectFile,history,reorder,recordStore,validTone,tonePixels,toned,toneControl});
})();
