import {readFileSync,writeFileSync,mkdirSync,readdirSync,lstatSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {assemble,manifest} from './pack.mjs';

export function compile(config){
  const files=assemble(config);
  const entries=Array.from(files,([file,html])=>({file,bytes:Buffer.byteLength(html),sha256:createHash('sha256').update(html).digest('hex')}));
  files.set('manifest.json',manifest(config,entries));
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
