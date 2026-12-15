import {readFileSync,writeFileSync,mkdirSync,readdirSync,lstatSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {bundle,selectedTools} from './pack.mjs';

const products={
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
export function compile(config){
  validate(config);
  const {brand,accent,namespace}=config;
  const files=new Map([['index.html',portal(config)]]);
  for(const {id,storage,toolIds} of config.products){
    let html=bundle(id,storage,namespace,toolIds);
    if(id==='tools'){
      html=html.replaceAll('化自在',brand).replace('</style>',`.top a{border-bottom:3px solid ${accent};overflow-wrap:anywhere}.top span{flex:none}@media(max-width:500px){.top span{display:none}}</style>`);
    }else{
      html=html.replace('<title>','<title>'+brand+' · ')
        .replace('<h1 class="cover-title">',`<div style="font:600 14px system-ui;letter-spacing:.08em;overflow-wrap:anywhere;border-inline-start:4px solid ${accent};padding-left:8px">${brand}</div><h1 class="cover-title">`);
    }
    files.set(id+'.html',html);
  }
  const entries=Array.from(files,([file,html])=>({file,bytes:Buffer.byteLength(html),sha256:createHash('sha256').update(html).digest('hex')}));
  files.set('manifest.json',JSON.stringify({schema:1,config,entries},null,2)+'\n');
  return files;
}
export function verify(dir,config){
  const expected=compile(config);
  if(readdirSync(dir).length!==expected.size)throw Error('交付文件数量异常');
  for(const [file,text] of expected){
    const path=join(dir,file);
    if(!lstatSync(path).isFile()||!readFileSync(path).equals(Buffer.from(text)))throw Error('校验不通过 '+file);
  }
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
  const [action,path,dir]=process.argv.slice(2);
  if(!['build','verify'].includes(action)||!path||!dir)throw Error('用法 node shared/delivery.mjs build|verify 配置文件 交付目录');
  const config=JSON.parse(readFileSync(path,'utf8').replace(/^\uFEFF/,''));
  if(action==='build'){
    const files=compile(config);
    mkdirSync(dir);
    for(const [file,value] of files)writeFileSync(join(dir,file),value,{flag:'wx'});
  }
  verify(dir,config);
  console.log('已逐字节核对交付目录',dir);
}
