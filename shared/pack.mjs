import {readFileSync, writeFileSync, mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const root=new URL('../',import.meta.url);
const read=url=>/\.(webp|jpg|png)$/.test(url.pathname)?readFileSync(url).toString('base64'):readFileSync(url,'utf8').replaceAll('\r\n','\n');
import {builder} from './builder.mjs';
export const {catalog,selectedTools,bundle,assemble,manifest}=builder(root,read);

if(process.argv[1] && pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
  const [, ,dir,...ids]=process.argv;
  if(!dir||!ids.length)throw Error('用法 node shared/pack.mjs 新目录 tools photocard itabag film year food book pet tongpin pair quiz kline starwhisper stars shijing wardrobe');
  const profiles={tools:{'tools.recent':'memory'},photocard:{'photocard.sets':'memory'},itabag:{},film:{},year:{},food:{},book:{},pet:{},tongpin:{},pair:{},quiz:{},kline:{},starwhisper:{},stars:{},shijing:{},wardrobe:{}};
  const artifacts=ids.map(id=>{
    if(!Object.hasOwn(profiles,id))throw Error('未知产品 '+id);
    const storage=profiles[id],html=bundle(id,storage,undefined,undefined,ids);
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
