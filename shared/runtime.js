// Browser and embedded builds use the same synchronous, string-based storage contract.
(() => {
  'use strict';
  const policy = globalThis.HZZ_PROFILE?.storage ?? {};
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
  globalThis.HZZ = Object.freeze({storage,download,registry});
})();
