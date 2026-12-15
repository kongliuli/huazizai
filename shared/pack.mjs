import {readFileSync, writeFileSync, mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const root=new URL('../',import.meta.url);
const read=url=>readFileSync(url,'utf8').replaceAll('\r\n','\n');
const allowed={
  tools:['../shared/runtime.js','catalog.js','app.js','a.js','b.js','c.js'],
  photocard:['../../support.js','../../shared/runtime.js','../../shared/editions.js','./app.js'],
  itabag:['../../support.js','../../shared/runtime.js','../../shared/editions.js','./app.js']
};
export function bundle(id,storage={},namespace){
  const base=new URL(id==='tools'?'tools/':'apps/'+id+'/',root);
  const pending=new Set(allowed[id]);
  if(!pending.size)throw Error('未注册的产品');
  let html=read(new URL('index.html',base));
  if(id==='tools'){
    html=html.replace('href="../index.html" aria-label="化自在首页"','href="#" aria-label="工具箱首页"')
      .replace(/<aside class="offline">.*?<\/aside>/s,'')
      .replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+read(new URL('style.css',base))+'</style>');
  }else{
    // Keep the encoding declaration ahead of the inlined compatibility script.
    html=html.replace(/<meta charset="UTF-8" \/>/i,'')
      .replace('<head>','<head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; img-src data: blob:; style-src \'unsafe-inline\'; script-src \'unsafe-inline\'; connect-src \'none\'; base-uri \'none\'; form-action \'none\'">')
      .replace(/<script defer src="\.\.\/\.\.\/(return|selection)\.js"><\/script>/g,'');
  }
  html=html.replace(/<script src="([^"]+)"><\/script>/g,(_,name)=>{
    if(!pending.delete(name))throw Error('未登记脚本 '+name);
    const config=name.endsWith('/runtime.js')&&(namespace||Object.keys(storage).length)
      ? 'globalThis.HZZ_PROFILE='+JSON.stringify({storage,namespace}).replaceAll('<','\\u003c')+';\n':'';
    return '<script>'+config+read(new URL(name,base)).replaceAll('</script','<\\/script')+'</script>';
  });
  if(pending.size || /<script[^>]+src=|<link[^>]+stylesheet/i.test(html))throw Error('单文件资源不完整');
  return html;
}

if(process.argv[1] && pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
  const [, ,dir,...ids]=process.argv;
  if(!dir||!ids.length)throw Error('用法 node shared/pack.mjs 新目录 tools photocard itabag');
  const profiles={tools:{'tools.recent':'memory'},photocard:{'photocard.sets':'memory'},itabag:{}};
  const artifacts=ids.map(id=>{
    if(!Object.hasOwn(profiles,id))throw Error('未知产品 '+id);
    const storage=profiles[id],html=bundle(id,storage);
    return {id,html,storage};
  });
  mkdirSync(dir);
  const manifest=artifacts.map(({id,html,storage})=>{
    const file=id+'.html';
    writeFileSync(join(dir,file),html,{flag:'wx'});
    return {file,storage,bytes:Buffer.byteLength(html),sha256:createHash('sha256').update(html).digest('hex')};
  });
  writeFileSync(join(dir,'manifest.json'),JSON.stringify(manifest,null,2)+'\n',{flag:'wx'});
}
