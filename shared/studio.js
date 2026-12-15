'use strict';
const $=id=>document.getElementById(id);
const api=builder(new URL('https://local.invalid/'),url=>assets[url.pathname.slice(1)]);
const encoder=new TextEncoder();
const buttons=[$('export-kit'),$('config'),$('download'),$('receipt'),$('verify')];
const statusText=message=>{$('status').textContent=message};
let current,policy={},order=[],revision=0;
const controls=api.catalog.map(t=>{
  const label=document.createElement('label'),input=document.createElement('input');
  input.type='checkbox';input.value=t.id;
  label.append(input,String(t.id).padStart(2,'0')+'　'+t.title);
  $('choices').append(label);
  return {input,label,t};
});
const productIds=Object.keys(api.products).filter(id=>id!=='tools');
for(const id of productIds){
  const label=document.createElement('label'),box=document.createElement('input');
  box.type='checkbox';box.id=id;
  label.append(box,api.products[id][0]);$('products').append(label);
}
const names={'film.negatives':'胶卷底片',...Object.fromEntries(productIds.map(id=>[id+'.records',api.products[id][0]+'记录'])),'tools.pins':'工具收藏','tools.recent':'最近使用','photocard.sets':'小卡收藏','itabag.designs':'痛包设计','itabag.plans':'采购清单'};
function draw(){
  revision++;current=null;statusText('');
  const tools=controls.filter(c=>c.input.checked).map(c=>c.t);
  const rows=[];
  $('total').textContent='随身工具箱　已选 '+tools.length+' / '+controls.length;
  $('policies').replaceChildren();
  function add(id,keys){
    const row={id},storage={};
    if(id==='tools'&&tools.length!==controls.length)row.toolIds=tools.map(t=>t.id);
    for(const key of keys){
      const name=id+'.'+key;
      const label=document.createElement('label'),select=document.createElement('select');
      label.className='row';
      for(const [k,v] of Object.entries({auto:'自动',memory:'仅本页',local:'仅本机'}))select.add(new Option(v,k));
      select.value=policy[name]||'auto';
      if(policy[name])storage[name]=policy[name];
      select.onchange=()=>{policy[name]=select.value;draw();$(name)?.focus({preventScroll:true})};
      select.id=name;label.append(names[name]||api.catalog.find(t=>t.id===key).title,select);
      $('policies').append(label);
    }
    if(Object.keys(storage).length)row.storage=storage;
    rows.push(row);
  }
  for(const id of new Set([...order,...productIds,'tools'])){
    if(id==='tools'){
      if(tools.length)add(id,[...(tools.length>1?['pins','recent']:[]),...tools.filter(t=>t.key).map(t=>t.id)]);
    }else if($(id).checked)add(id,api.products[id][2].split(' ').filter(Boolean));
  }
  if(!$('policies').children.length)$('policies').textContent='当前选择没有需要配置的记录。';
  const config={brand:$('brand').value,accent:$('accent').value,namespace:$('namespace').value,products:rows};
  try{api.validate(config);current=config}catch(e){statusText(e.message)}
  buttons.forEach(el=>el.disabled=!current);
  document.querySelector('iframe').srcdoc=current?api.portal(config).replaceAll('<a href=', '<a data-path='):'';
  $('summary').textContent=current?rows.length+' 个产品入口 · '+(rows.length+2)+' 个交付文件':'请检查左侧设置';
}
function apply(config){
  api.validate(config);
  policy={};order=config.products.map(p=>p.id);
  for(const row of config.products)Object.assign(policy,row.storage);
  for(const id of ['brand','accent','namespace'])$(id).value=config[id];
  for(const id of productIds)$(id).checked=order.includes(id);
  const tools=config.products.find(p=>p.id==='tools');
  for(const {input,label,t} of controls){
    input.checked=!!tools&&(!tools.toolIds||tools.toolIds.includes(t.id));
    label.hidden=false;
  }
  $('query').value='';draw();
  // Preserve property order and explicit defaults when verifying existing manifests.
  current=config;
}
for(const id of [...productIds,'choices','brand','accent','namespace'])$(id).oninput=draw;
$('query').oninput=()=>{
  const query=$('query').value.trim().toLowerCase();
  for(const {label,t} of controls)label.hidden=!([t.id,t.title,t.aliases].join(' ').toLowerCase().includes(query));
};
$('all').onclick=()=>{for(const c of controls)if(!c.label.hidden)c.input.checked=true;draw()};
$('none').onclick=()=>{for(const c of controls)c.input.checked=false;draw()};
$('examples').add(new Option('载入示例…',''));
examples.forEach((row,i)=>$('examples').add(new Option(row.brand,i)));
$('examples').onchange=e=>{if(e.target.value!=='')apply(examples[e.target.value]);e.target.value=''};
$('import').onclick=()=>$('file').click();
$('file').onchange=async e=>{
  const file=e.target.files[0];e.target.value='';
  if(!file)return;
  try{
    if(file.size>65536)throw Error('配置文件超过 64 KB');
    const parsed=JSON.parse(await file.text());
    apply(parsed.schema===1?parsed.config:parsed);
    statusText('已载入 '+file.name);
  }catch(err){statusText('读取失败，'+err.message)}
};
function save(blob,name){
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
$('config').onclick=()=>save(new Blob([JSON.stringify(current,null,2)+'\n'],{type:'application/json'}),current.namespace+'.json');
async function digest(data){
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),x=>x.toString(16).padStart(2,'0')).join('');
}
async function build(config){
  const map=new Map(),entries=[];
  for(const [file,html] of api.assemble(config)){
    const data=encoder.encode(html);
    map.set(file,data);
    entries.push({file,bytes:data.length,sha256:await digest(data)});
  }
  map.set('manifest.json',encoder.encode(api.manifest(config,entries)));
  return map;
}
async function run(check){
  const config=current,token=++revision;
  statusText('正在生成并核对…');
  try{
    const files=await build(config);
    if(token!==revision)return;
    if(check){
      if(check.length!==files.size||new Set(check.map(f=>f.name)).size!==files.size)throw Error('文件数量不符或名称重复');
      for(const f of check){
        const data=files.get(f.name);
        if(!data||data.length!==f.size||await digest(data)!==await digest(await f.arrayBuffer()))throw Error('文件不一致：'+f.name);
      }
      if(token===revision)statusText('校验通过，'+files.size+' 个文件与当前配置一致。');
    }else{
      const archive=window.HZZArchive.zip(files);
      save(archive,config.namespace+'.zip');
      statusText('已请求下载 '+config.namespace+'.zip · '+Math.ceil(archive.size/1024)+' KB');
    }
  }catch(err){if(token===revision)statusText(err.message)}
}
async function exportReceipt(pair){
  const token=++revision,config=current;
  statusText(pair?'正在生成配套文件…':'正在生成离线核验页…');
  try{
    const files=await build(config),entries=[];
    for(const [file,data] of files)entries.push([file,data.length,await digest(data)]);
    if(token!==revision)return;
    const payload=JSON.stringify({name:config.namespace,entries}).replaceAll('<','\\u003c');
    const page=receiptTemplate.replace('/*inventory*/null',()=>payload);
    if(pair){
      const zip=window.HZZArchive.zip;
      const bytes=new Uint8Array(await zip(files).arrayBuffer());
      if(token!==revision)return;
      const id=config.namespace+'-'+entries.at(-1)[2].slice(0,12);
      const parts=new Map([[id+'.zip',bytes],[id+'-check.html',encoder.encode(page)]]);
      save(zip(parts),id+'-kit.zip');
      statusText('已请求下载 · '+id+'。先解压外包，再分别交付 ZIP 和核验页。');
      return;
    }
    save(new Blob([page],{type:'text/html;charset=utf-8'}),config.namespace+'-核验.html');
    statusText('已请求下载核验页，包含 '+entries.length+' 项文件摘要。');
  }catch(err){if(token===revision)statusText(err.message)}
}
$('export-kit').onclick=()=>exportReceipt(true);
$('receipt').onclick=()=>exportReceipt(false);
$('download').onclick=()=>run();
$('verify').onchange=e=>{const files=[...e.target.files];e.target.value='';if(files.length)run(files)};
apply(examples[0]);
