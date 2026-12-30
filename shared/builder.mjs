// Pure build rules shared by the Node CLI and the standalone configurator.
export function builder(root,read){
const volumes=['year','food','book','pet'];
const extras={
 stars:['./plates.js','./eyes.js','./folio.js','./workbench.js'],
 wardrobe:['./workbench.js','./revisit.js','./collection.js'],
 shijing:['./workbench.js','./revisit.js','./collection.js'],
 tongpin:['chapters.js'],quiz:['./questions.js','./game.js'],pair:['./backup-crypto.js'],
 kline:['../../shared/archive.js','./workbench.js','./revisit.js','./collection.js'],
 starwhisper:['./topics.js','./inquiry.js','./app.js','./letters.js']
};
const filmScripts=['scenes','stories','illustrations','editor','album','negative','books'];
const allowed={
  ...Object.entries(extras).reduce((rows,[id,scripts])=>({...rows,[id]:['../../support.js','../../shared/runtime.js',...scripts]}),{}),
  ...Object.fromEntries(volumes.map(id=>[id,['../../support.js','../../shared/runtime.js']])),
  film:['../../support.js','../../shared/archive.js',...filmScripts.map(name=>name+'.js')],
  tools:['../shared/runtime.js','catalog.js','app.js','a.js','b.js','c.js'],
  photocard:['../../support.js','../../shared/archive.js','../../shared/runtime.js','../../shared/editions.js','./app.js'],
  itabag:['../../support.js','../../shared/runtime.js','../../shared/editions.js','./app.js']
};
const catalog=JSON.parse(read(new URL('tools/catalog.js',root)).trim().slice('const toolCatalog='.length,-1));
function escapeInlineJson(json){
  return json.replaceAll('<','\\u003c');
}
function selectedTools(ids){
  if(ids===undefined)return catalog;
  if(!Array.isArray(ids)||!ids.length||new Set(ids).size!==ids.length)throw Error('工具编号不能为空或重复');
  const selected=catalog.filter(row=>ids.includes(row.id));
  if(selected.length!==ids.length)throw Error('存在未知工具编号');
  return selected;
}
function pickCode(name,source,selected){
  if(name==='catalog.js')return 'const toolCatalog='+JSON.stringify(selected)+';';
  if(!/^[abc]\.js$/.test(name))return source;
  const ids=new Set(selected.map(t=>t.id));
  const blocks=source.split(/^  \/\/ @include (all|\d+(?:,\d+)*)\n/gm);
  let output=blocks[0],used=false;
  for(let i=1;i<blocks.length;i+=2){
    const keep=blocks[i].split(',').some(n=>ids.has(Number(n)));
    if(keep||blocks[i]==='all')output+=blocks[i+1];
    if(keep)used=true;
  }
  return used?output:'';
}
function bundle(id,storage={},namespace,toolIds,companions=[]){
  const base=new URL(id==='tools'?'tools/':'apps/'+id+'/',root);
  const pending=new Set(allowed[id]);
  if(!pending.size)throw Error('未注册的产品');
  let html=read(new URL('index.html',base))
    .replace(/<link rel="icon" href="(?:\.\.\/)+icon\.svg">/,()=>
      '<link rel="icon" href="data:image/svg+xml,'+encodeURIComponent(read(new URL('icon.svg',root)))+'">');
  const selected=id==='tools'?selectedTools(toolIds):null;
  const extra=Object.hasOwn(extras,id);
  if(extra){
    const deferred=[];
    if(id==='shijing'){
      const mirror=read(new URL('mirror.js',base));
      html=html.replace('<script type="module" src="./mirror.js"></script>',()=>'<script type="module">'+mirror+'</script>');
    }
    if(id==='wardrobe'){
      const query=html.indexOf('function Sn({fill:e})');
      const end=html.indexOf('function Cn({inventory:',query);
      if(query<0||end<0)throw Error('天气组件已变化');
      html=html.slice(0,query)+'function Sn(){return null}'+html.slice(end);
      html=html.replace('disabled:!l||!c,className:`at-primary`,onClick:m,children:`确认恢复并刷新`',
        'disabled:deliveryStore.mode==="memory"||!l||!c,className:`at-primary`,onClick:m,children:deliveryStore.mode==="memory"?"临时模式不支持重载恢复":"确认恢复并刷新"');
    }
    html=html.replace(/<link [^>]*href="((?:\.\/)?[a-z0-9-]+\.css|\.\.\/\.\.\/shared\/[a-z0-9-]+\.css)"[^>]*>/g,(_,css)=>'<style>'+read(new URL(css,base))+'</style>')
      .replace(/<script (?:defer )?src="((?:\.\/)?[a-z]+\.js)"(?: defer)?><\/script>/g,(tag,name)=>{
        if(!tag.includes('defer'))return tag;
        deferred.push(name);return '';
      })
      .replace(/<script type="module">([\s\S]*?)<\/script>/,(_,js)=>{
        deferred.unshift(js);return '';
      })
      .replace('</body>',()=>deferred.map(s=>s.endsWith('.js')?'<script src="'+s+'"></script>':'<script type="module">'+s+'</script>').join('')+'</body>')
      .replace(/<script (?:defer )?src="\.\.\/\.\.\/support\.js"(?: defer)?><\/script>(?!<script src="\.\.\/\.\.\/shared\/runtime\.js")/,'<script src="../../support.js"></script><script src="../../shared/runtime.js"></script>');
    if(id==='tongpin'){
      html=html.replace(/<a href="\.\.\/(quiz|pair)\/">.*?<\/a>/g,(a,k)=>companions.includes(k)?a.replace('../'+k+'/',k+'.html'):'');
    }
    if(['pair','kline','shijing','stars'].includes(id)){
      const guard=id==='pair'?'disabled:!g||l,children:`确认恢复`':'disabled:!c,children:`确认恢复`';
      if(!html.includes(guard))throw Error('备份恢复接口已变化');
      html=html.replace(guard,guard.replace('disabled:',"disabled:deliveryStore.mode==='memory'||").replace('children:',"children:deliveryStore.mode==='memory'?'临时模式不支持重载恢复':"));
    }
    if(id==='starwhisper'){
      const cards={};
      for(const suit of ['major','cups','pentacles','swords','wands']){
        for(let i=suit==='major'?0:1;i<=(suit==='major'?21:14);i++){
          const key=suit+'-'+String(i).padStart(2,'0');
          cards[key]='data:image/webp;base64,'+read(new URL('assets/cards/'+key+'.webp',base));
        }
      }
      html=html.replace(/src="\.\/assets\/cards\/([a-z]+-\d+)\.webp"/g,(_,key)=>'src="'+cards[key]+'"')
        .replace('<script src="./topics.js">',()=>'<script>const deliveryCards='+escapeInlineJson(JSON.stringify(cards))+'</script><script src="./topics.js">');
    }
  }
  const config='globalThis.HZZ_PROFILE='+escapeInlineJson(JSON.stringify({storage,namespace}))+';\n';
  if(volumes.includes(id)){
    const marker='const [title,kind,palette,brand,desc,data]=';
    const markerAt=html.indexOf(marker);
    const scriptAt=markerAt<0?-1:html.lastIndexOf('<script>',markerAt);
    const scriptEnd=markerAt<0?-1:html.indexOf('</script>',markerAt);
    if(markerAt<0||scriptAt<0||scriptEnd<0)throw Error('纪念册模板已变化');
    const prefix=html.slice(scriptAt+'<script>'.length,markerAt);
    const body=html.slice(markerAt,scriptEnd);
    if(!body.includes('location.reload()'))throw Error('纪念册模板已变化');
    if(!/\bmountBackup\(\)/.test(body))throw Error('纪念册备份入口缺失');
    const wrappedBody=body.replace(/window\.addEventListener\(\s*(['"])hashchange\1\s*,\s*([^)]+)\)/g,
      "if(onHashChange)window.removeEventListener('hashchange',onHashChange);onHashChange=$2;window.addEventListener('hashchange',onHashChange)");
    const wrapped=`<script>${prefix}(()=>{const localStorage=HZZ.storage('${id}.records');
const initial=Array.from(document.body.children).filter(e=>e.tagName!=='SCRIPT').map(e=>e.cloneNode(true));
let onHashChange=null;
function restart(){
 if(onHashChange){window.removeEventListener('hashchange',onHashChange);onHashChange=null;}
 document.body.replaceChildren(...initial.map(e=>e.cloneNode(true)));
 window.scrollTo(0,0);mount();
}
function mount(){
 if(localStorage.mode==='memory')document.querySelector('.meta-note').textContent='仅本页暂存 · 刷新前请备份';
 ${wrappedBody}
}
mount();})();</script>`;
    html=(html.slice(0,scriptAt)+wrapped+html.slice(scriptEnd+'</script>'.length))
      .replace('<script src="../../support.js" defer></script>','<script src="../../support.js"></script><script src="../../shared/runtime.js"></script>')
      .replace('<script src="../../return.js" defer></script>','')
      .replace('<a class="home-link" href="../../">化自在</a>','<span class="home-link">化自在</span>')
      .replaceAll('保存在本机','保存在当前工作区')
      .replaceAll('已保存到本机','已保存到当前工作区')
      .replace('系统会在本机保留','当前工作区会保留')
      .replace('location.reload()','restart()');
  }
  if(id==='film'){
    const deferred=[];
    html=html.replace(/<link rel="stylesheet" href="(style|negative|books)\.css">/g,(_,name)=>'<style>'+read(new URL(name+'.css',base))+'</style>')
      .replace(/<script src="([a-z]+\.js)" defer><\/script>/g,(_,name)=>{deferred.push(name);return ''})
      .replace('</body>',()=>'<script>'+config+'</script>'+deferred.map(name=>'<script src="'+name+'"></script>').join('')+'</body>');
  }
  if(id==='tools'){
    if(!html.includes('<script>boot()</script>'))throw Error('工具箱启动脚本缺失');
    html=html.replace('<script>boot()</script>','<script src="a.js"></script><script src="b.js"></script><script src="c.js"></script><script>boot()</script>');
    if(toolIds){
      html=html.replace('30 款工具　/　5 个分类',selected.length+' 款工具').replace('搜索工具，例如报价、分账、计时','搜索已选工具');
      if(selected.length===1)html=html.replace('<main id="home">','<main id="home" hidden>').replace('href="#" aria-label="工具箱首页"','href="#title" aria-label="返回工具顶部"');
    }
    html=html.replace('href="../index.html" aria-label="化自在首页"','href="#" aria-label="工具箱首页"')
      .replace(/<aside class="offline">.*?<\/aside>/s,'')
      .replace('<link rel="stylesheet" href="../shared/contrast-tokens.css">',()=>'<style>'+read(new URL('../shared/contrast-tokens.css',base))+'</style>')
      .replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+read(new URL('style.css',base))+'</style>');
  }else{
    // Keep the encoding declaration ahead of the inlined compatibility script.
    html=html.replace(/<meta charset="UTF-8"\s*\/?>/i,'')
      .replace('<head>','<head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; img-src data: blob:; style-src \'unsafe-inline\'; script-src \'unsafe-inline\'; connect-src \'none\'; base-uri \'none\'; form-action \'none\'">')
      .replace(/<script defer src="\.\.\/\.\.\/(return|selection)\.js"><\/script>/g,'');
  }
  html=html.replace(/<script src="([^"]+)"><\/script>/g,(_,name)=>{
    if(!pending.delete(name))throw Error('未登记脚本 '+name);
    const config=name.endsWith('/runtime.js')&&(namespace||Object.keys(storage).length)
      ? 'globalThis.HZZ_PROFILE='+escapeInlineJson(JSON.stringify({storage,namespace}))+';\n':'';
    const source=read(new URL(name,base));
    let body=selected?pickCode(name,source,selected):source;
    if(id==='starwhisper'&&name==='./app.js'){
      body=body.replace('`./assets/cards/${e}.webp`',' deliveryCards[e]')
        .replace(/"\.\/assets\/cards\/"\+([a-z.]+)\+"\.webp"/g,'deliveryCards[$1]')
        .replaceAll('location.protocol==="file:"','false');
      if(body.includes('./assets/cards/'))throw Error('牌面引用未内联');
    }
    if(extra&&name.endsWith('/runtime.js')&&id!=='quiz'){
      body+="\nconst deliveryStore=HZZ.storage('"+id+".records');";
    }
    return body?'<script>'+config+body.replaceAll('</script','<\\/script')+'</script>':'';
  });
  if(id==='photocard'||id==='itabag'){
    const pictures=new Map();
    html=html.replace(/\b(src|data-full-src)=(["'])(\.\.\/\.\.\/images\/scene-[a-z0-9-]+\.webp)\2/g,(_,attr,quote,path)=>{
      if(!pictures.has(path))pictures.set(path,'data:image/webp;base64,'+read(new URL(path,base)));
      return attr+'='+quote+pictures.get(path)+quote;
    });
  }
  if(id==='tongpin'||id==='quiz'){
    const img=id==='quiz'?'./cups.jpg':'./media/4ff41fa4be7e5e09.jpg';
    html=html.replaceAll(img,'data:image/jpeg;base64,'+read(new URL(img,base)));
  }
  if(id==='stars'){
    const pictures=new Map();
    html=html.replace(/\.\/media\/[a-f0-9]+\.(jpg|webp)/g,(path,ext)=>{
      if(!pictures.has(path))pictures.set(path,'data:image/'+(ext==='jpg'?'jpeg':ext)+';base64,'+read(new URL(path,base)));
      return pictures.get(path);
    });
    const credits=escapeInlineJson(read(new URL('credits.json',base)));
    html=html.replace('</body>',()=>'<script type="application/json" id="art-credits">'+credits+'</script></body>');
  }
  if(id==='shijing'){
    html=html.replace(/await fetch\(new URL\((path|p),(script|own)\)\)/g,'await mirrorData($1)')
      .replace(/new URL\((\w+)\.portraitUrl\.replace\([^)]*\),(script|own)\)\.href/g,'window.__MIRROR_PACKAGE__.portraitMap[$1.portraitUrl]');
    const table={},portraitMap={};
    function load(path){return table[path]=JSON.parse(read(new URL(path.slice(1),base)))}
    const index=load('/data/figures/index.json');
    load('/portraits/credits.json');
    for(const {portraitUrl:path,shardId} of index.figures){
      if(!/^\/portraits\/[a-z0-9-]+\.(jpg|png)$/.test(path)||!/^[-a-z0-9]+$/.test(shardId))throw Error('人物路径异常 '+path);
      const key='/data/figures/shards/'+shardId+'.json';
      if(!table[key])load(key);
      portraitMap[path]='data:image/'+(path.endsWith('.png')?'png':'jpeg')+';base64,'+read(new URL(path.slice(1),base));
    }
    const data=escapeInlineJson(JSON.stringify({table,portraitMap}));
    html=html.replace('</head>',()=>`<script>window.__MIRROR_PACKAGE__=${data};
      function mirrorData(path){
        const data=window.__MIRROR_PACKAGE__.table['/'+path.replace(/^\\//,'')];
        if(!data)throw Error('包内资料缺失');
        return {ok:true,json:async()=>data}
      }
      function offlineSources(){
        for(const link of document.querySelectorAll('a[href^="http"]')){
          link.removeAttribute('href');link.removeAttribute('target');
          link.textContent=link.textContent.replace('↗','')+'（离线）';
        }
      }
      new MutationObserver(offlineSources).observe(document.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:['href']});
      </script></head>`);
  }
  if(extra&&id!=='quiz'){
    html=html.replace(/<script([^>]*)>([\s\S]*?)<\/script>/g,(tag,attrs,js)=>{
      if(js.includes('globalThis.HZZ = Object.freeze'))return tag;
      return '<script'+attrs+'>'+js
        .replace(/\bObject\.keys\(\s*(?:window\.)?localStorage\s*\)/g,'deliveryStore.keys()')
        .replace(/\b(?:window\.)?localStorage\b/g,'deliveryStore')+'</script>';
    });
    if(id==='pair')html=html.replace("connect-src 'none'","connect-src data:");
    html=html.replace('</body>',()=>`<script>if(deliveryStore.mode==='memory'){
      const tip=document.createElement('button');tip.type='button';
      tip.textContent='仅本页暂存，刷新后消失　×';
      tip.style.cssText='position:fixed;bottom:8px;left:50%;transform:translateX(-50%);z-index:99999;background:#253e39;color:white;border-radius:18px;border:0;padding:8px 16px;white-space:nowrap;font:13px system-ui';
      tip.onclick=()=>tip.remove();document.body.append(tip)
    }</script></body>`);
  }
  if(id==='shijing'||id==='wardrobe'){
    const legacyLoader=/<script>\s*if\s*\(\s*!\s*\(\s*window\.CSS\s*&&\s*CSS\.supports\s*&&\s*CSS\.supports\(\s*(['"])selector\(:has\(\*\)\)\1\s*\)\s*\)\s*\)\s*\{\s*var\s+(\w+)\s*=\s*document\.createElement\(\s*(['"])link\3\s*\)\s*;\s*\2\.rel\s*=\s*(['"])stylesheet\4\s*;\s*\2\.href\s*=\s*(['"])(\.\/legacy-webview\.css)\5\s*;\s*document\.head\.appendChild\(\s*\2\s*\)\s*;?\s*\}\s*<\/script>/g;
    let inlinedLegacy=false;
    html=html.replace(legacyLoader,(_,q,v,q2,q3,q4,css)=>{
      inlinedLegacy=true;
      const body=escapeInlineJson(JSON.stringify(read(new URL(css,base))));
      return `<script>if(!(window.CSS&&CSS.supports&&CSS.supports('selector(:has(*))'))){var s=document.createElement('style');s.textContent=${body};document.head.appendChild(s)}</script>`;
    });
    if(!inlinedLegacy||html.includes('./legacy-webview.css'))throw Error('旧版样式兼容脚本未内联 '+id);
  }
  const unbundled=html
    .replace(/<script\b([^>]*)>[\s\S]*?<\/script>/gi,'<script$1></script>')
    .match(/<script\b[^>]*\bsrc\s*=|<link[^>]+stylesheet|<img\b[^>]*\ssrc\s*=\s*(?:(["'])(?!data:|blob:)[^"']*\1|(?!["']|data:|blob:)[^\s>]+)|<[^>]*\sdata-full-src\s*=\s*(?:(["'])(?!data:|blob:)[^"']*\2|(?!["']|data:|blob:)[^\s>]+)/i);
  if(pending.size || unbundled)throw Error('单文件资源不完整 '+id+' '+[...pending].join(',')+' '+(unbundled?.[0]||''));
  return html;
}

const products={
  shijing:['史镜','从 120 位人物中阅读历史与性格对照','records'],
  stars:['星星发牌了','看画、记下观察与今日行动','records'],
  wardrobe:['今日穿搭签','手动记录天气，整理衣橱和搭配计划','records'],
  tongpin:['同频','同屏轮流回答三道题','records'],
  quiz:['同频默契','好友出题，轮流猜答案',''],
  pair:['同频一下','面对面游玩或手动交换口令','records'],
  kline:['人生 K 线','绘制时间曲线与年度回顾','records'],
  starwhisper:['星语塔罗','从 78 张牌画中抽取创作灵感','records'],
  film:['胶卷档案袋','裁切照片、编辑底片和制作纪念册','negatives'],
  year:['年度总结','用八个回答留住这一年','records'],
  food:['吃货图鉴','收集百道风味，生成口味海报','records'],
  book:['家庭回忆录','用照片和文字整理家庭故事','records'],
  pet:['毛孩子成就','记录宠物的成长与陪伴','records'],
  tools:['随身工具箱','分账、排班、文件整理等 30 款工具','pins recent 2 4 7 8 9 10 11 13 18 21 22 23 24 25 28 30'],
  photocard:['小卡工作室','为照片选图框，制作四格小卡与打印稿','sets'],
  itabag:['电子痛包','挑选徽章、调整图层，预览搭配和预算','designs plans']
};
function fields(obj,allowed){
  if(!obj||typeof obj!=='object'||Array.isArray(obj))throw Error('需要配置对象');
  for(const k of Object.keys(obj))if(!allowed.includes(k))throw Error('未识别配置 '+k);
}
function validate(c){
  fields(c,['brand','accent','namespace','products']);
  if(typeof c.brand!=='string'||!c.brand.trim()||!/^[\p{L}\p{N} ·-]{1,16}$/u.test(c.brand))throw Error('品牌名称无效');
  if(typeof c.accent!=='string'||!/^#[0-9a-f]{6}$/i.test(c.accent))throw Error('品牌颜色无效');
  if(typeof c.namespace!=='string'||!/^[-a-z0-9]{1,40}$/.test(c.namespace))throw Error('需要独立的存储标识');
  if(!Array.isArray(c.products)||!c.products.length)throw Error('产品清单为空');
  const seen=new Set();
  for(const row of c.products){
    fields(row,['id','storage','toolIds']);
    const {id,storage={}}=row;
    if(typeof id!=='string'||!Object.hasOwn(products,id)||seen.has(id))throw Error('产品未知或重复');
    seen.add(id);
    if(id!=='tools'&&row.toolIds!==undefined)throw Error('非工具产品不接受工具编号');
    const choices=id==='tools'?selectedTools(row.toolIds):null;
    const keys=choices?[...(choices.length===1?[]:['pins','recent']),...choices.filter(t=>t.key).map(t=>t.id)]:products[id][2].split(' ');
    fields(storage,keys.filter(Boolean).map(key=>id+'.'+key));
    for(const mode of Object.values(storage))if(!['auto','memory','local'].includes(mode))throw Error('独立交付不支持此存储方式');
  }
}
function portal({brand,accent,products:rows}){
  return `<!doctype html><html lang="zh-CN"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none';style-src 'unsafe-inline';base-uri 'none';form-action 'none'">
<title>${brand} · 离线应用</title><style>
*{box-sizing:border-box}body{background:#f6f5ef;color:#23362f;font:16px/1.65 system-ui;margin:auto;width:min(92%,760px);padding:9vh 0}
h1{font:600 clamp(32px,6vw,56px)/1.4 serif;margin:.2em 0 1em;overflow-wrap:anywhere}
small{letter-spacing:.15em}a{border-block-start:1px solid #c7cfc6;padding:24px 8px;display:grid;grid-template-columns:3em 1fr 2em;color:inherit;text-decoration:none}
a:hover,a:focus-visible{background:white}b{font-size:21px}span,footer{display:block;color:#57695c;font-size:14px}
i{font:italic 21px Georgia;color:${accent}}footer{margin-top:35px}header{border-left:6px solid ${accent};padding-left:16px}
</style><header><small>离线应用 · ${rows.length} 项</small><h1>${brand}</h1></header><main>
  ${rows.map(({id,toolIds},i)=>{
    const tools=toolIds&&selectedTools(toolIds);
    const title=tools?.length===1?tools[0].title:products[id][0];
    const desc=!tools?products[id][1]:tools.length===1?tools[0].description:tools.map(t=>t.title).join('、');
    return `<a href="./${id}.html"><i>0${i+1}</i><div><b>${title}</b><span>${desc}</span></div><b>↗</b></a>`;
  }).join('\n')}
</main><footer>打开后可断网使用。通过浏览器返回键回到这里。临时记录在刷新或关闭后消失。</footer></html>`;
}
function assemble(config){
  validate(config);
  const {brand,accent,namespace}=config;
  const files=new Map([['index.html',portal(config)]]);
  for(const {id,storage,toolIds} of config.products){
    let html=bundle(id,storage,namespace,toolIds,config.products.map(p=>p.id));
    if(id==='tools'){
      html=html.replaceAll('化自在',brand).replace('</style>',`.top a{border-bottom:3px solid ${accent};overflow-wrap:anywhere}.top span{flex:none}@media(max-width:500px){.top span{display:none}}</style>`);
    }else if(Object.hasOwn(extras,id)){
      html=html.replace('<title>','<title>'+brand+' · ');
    }else if(volumes.includes(id)){
      html=html.replace('<span class="home-link">化自在</span>',`<span class="home-link" style="border-left:3px solid ${accent};padding-left:6px">${brand}</span>`)
        .replace(/<title>[^<]+<\/title>/,`<title>${brand} · ${products[id][0]}</title>`);
    }else if(id==='film'){
      html=html.replace('<title>','<title>'+brand+' · ').replace('<main>',`<main><div style="grid-column:1/-1;border-left:4px solid ${accent};padding-left:8px">${brand}</div>`);
    }else{
      html=html.replace('<title>','<title>'+brand+' · ')
        .replace('<h1 class="cover-title">',`<div style="font:600 14px system-ui;letter-spacing:.08em;overflow-wrap:anywhere;border-inline-start:4px solid ${accent};padding-left:8px">${brand}</div><h1 class="cover-title">`);
    }
    files.set(id+'.html',html);
  }
  return files;
}
function manifest(config,entries){
  return JSON.stringify({schema:1,config,entries},null,2)+'\n';
}
return {catalog,selectedTools,bundle,assemble,manifest,validate,products,portal};
}
