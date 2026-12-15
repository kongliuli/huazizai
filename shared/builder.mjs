// Pure build rules shared by the Node CLI and the standalone configurator.
export function builder(root,read){
const volumes=['year','food','book','pet'];
const filmScripts=['scenes','stories','illustrations','editor','album','negative','books'];
const allowed={
  ...Object.fromEntries(volumes.map(id=>[id,['../../support.js','../../shared/runtime.js']])),
  film:['../../support.js',...filmScripts.map(name=>name+'.js')],
  tools:['../shared/runtime.js','catalog.js','app.js','a.js','b.js','c.js'],
  photocard:['../../support.js','../../shared/runtime.js','../../shared/editions.js','./app.js'],
  itabag:['../../support.js','../../shared/runtime.js','../../shared/editions.js','./app.js']
};
const catalog=JSON.parse(read(new URL('tools/catalog.js',root)).trim().slice('const toolCatalog='.length,-1));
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
function bundle(id,storage={},namespace,toolIds){
  const base=new URL(id==='tools'?'tools/':'apps/'+id+'/',root);
  const pending=new Set(allowed[id]);
  if(!pending.size)throw Error('未注册的产品');
  let html=read(new URL('index.html',base));
  const selected=id==='tools'?selectedTools(toolIds):null;
  const config='globalThis.HZZ_PROFILE='+JSON.stringify({storage,namespace}).replaceAll('<','\u003c')+';\n';
  if(volumes.includes(id)){
    const start='<script>const [title,kind,palette,brand,desc,data]=';
    if(!html.includes(start)||!html.includes('location.reload()'))throw Error('纪念册模板已变化');
    html=html.replace('<link rel="icon" href="../../icon.svg">','')
      .replace('<script src="../../support.js" defer></script>','<script src="../../support.js"></script><script src="../../shared/runtime.js"></script>')
      .replace('<script src="../../return.js" defer></script>','')
      .replace('<a class="home-link" href="../../">化自在</a>','<span class="home-link">化自在</span>')
      .replace(start,()=>`<script>(()=>{const localStorage=HZZ.storage('${id}.records');
const initial=Array.from(document.body.children).filter(e=>e.tagName!=='SCRIPT').map(e=>e.cloneNode(true));
function restart(){
 document.body.replaceChildren(...initial.map(e=>e.cloneNode(true)));
 window.scrollTo(0,0);mount();
}
function mount(){
 if(localStorage.mode==='memory')document.querySelector('.meta-note').textContent='仅本页暂存 · 刷新前请备份';
 const [title,kind,palette,brand,desc,data]=`)
      .replaceAll('保存在本机','保存在当前工作区')
      .replaceAll('已保存到本机','已保存到当前工作区')
      .replace('系统会在本机保留','当前工作区会保留')
      .replace('location.reload()','restart()')
      .replace(/mountBackup\(\)\s*<\/script>/,'mountBackup()\n}\nmount();})();</script>');
    if(!html.includes('mount();})();'))throw Error('纪念册备份入口缺失');
  }
  if(id==='film'){
    const deferred=[];
    html=html.replace(/<link rel="stylesheet" href="(style|negative|books)\.css">/g,(_,name)=>'<style>'+read(new URL(name+'.css',base))+'</style>')
      .replace(/<script src="([a-z]+\.js)" defer><\/script>/g,(_,name)=>{deferred.push(name);return ''})
      .replace('</body>',()=>'<script>'+config+'</script>'+deferred.map(name=>'<script src="'+name+'"></script>').join('')+'</body>');
  }
  if(id==='tools'){
    if(toolIds){
      html=html.replace('30 款工具　/　5 个分类',selected.length+' 款工具').replace('搜索工具，例如报价、分账、计时','搜索已选工具');
      if(selected.length===1)html=html.replace('<main id="home">','<main id="home" hidden>').replace('href="#" aria-label="工具箱首页"','href="#title" aria-label="返回工具顶部"');
    }
    html=html.replace('href="../index.html" aria-label="化自在首页"','href="#" aria-label="工具箱首页"')
      .replace(/<aside class="offline">.*?<\/aside>/s,'')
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
      ? 'globalThis.HZZ_PROFILE='+JSON.stringify({storage,namespace}).replaceAll('<','\\u003c')+';\n':'';
    const source=read(new URL(name,base));
    const body=selected?pickCode(name,source,selected):source;
    return body?'<script>'+config+body.replaceAll('</script','<\\/script')+'</script>':'';
  });
  if(pending.size || /<script[^>]+src=|<link[^>]+stylesheet/i.test(html))throw Error('单文件资源不完整');
  return html;
}

const products={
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
    fields(storage,keys.map(key=>id+'.'+key));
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
    let html=bundle(id,storage,namespace,toolIds);
    if(id==='tools'){
      html=html.replaceAll('化自在',brand).replace('</style>',`.top a{border-bottom:3px solid ${accent};overflow-wrap:anywhere}.top span{flex:none}@media(max-width:500px){.top span{display:none}}</style>`);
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
