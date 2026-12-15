'use strict';
const $=id=>document.getElementById(id);
const api=builder(new URL('https://local.invalid/'),url=>assets[url.pathname.slice(1)]);
const encoder=new TextEncoder();
const buttons=[$('config'),$('download'),$('verify')];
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
// ZIP method 0, bounded to the small fixed set of ASCII filenames from assemble().
const table=Uint32Array.from({length:256},(_,n)=>{
  for(let i=0;i<8;i++)n=n&1?(n>>>1)^0xedb88320:n>>>1;
  return n;
});
function zip(files){
  const body=[],directory=[];
  let offset=0;
  const u16=n=>[n&255,(n>>>8)&255],u32=n=>[...u16(n),...u16(n>>>16)];
  for(const [name,data] of files){
    let crc=-1;
    for(const b of data)crc=(crc>>>8)^table[(crc^b)&255];
    const info=[...u16(20),0,0,0,0,0,0,33,0,...u32(~crc),...u32(data.length),...u32(data.length),...u16(name.length),0,0];
    const header=new Uint8Array([...u32(0x04034b50),...info,...encoder.encode(name)]);
    body.push(header,data);
    directory.push(new Uint8Array([...u32(0x02014b50),20,0,...info,...Array(10).fill(0),...u32(offset),...encoder.encode(name)]));
    offset+=header.length+data.length;
  }
  const end=new Uint8Array([...u32(0x06054b50),0,0,0,0,...u16(files.size),...u16(files.size),...u32(directory.reduce((s,d)=>s+d.length,0)),...u32(offset),0,0]);
  return new Blob([...body,...directory,end],{type:'application/zip'});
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
      const archive=zip(files);
      save(archive,config.namespace+'.zip');
      statusText('已请求下载 '+config.namespace+'.zip · '+Math.ceil(archive.size/1024)+' KB');
    }
  }catch(err){if(token===revision)statusText(err.message)}
}
$('download').onclick=()=>run();
$('verify').onchange=e=>{const files=[...e.target.files];e.target.value='';if(files.length)run(files)};
apply(examples[0]);
