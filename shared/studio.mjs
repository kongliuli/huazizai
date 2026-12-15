import {readFileSync,writeFileSync} from 'node:fs';
import {builder} from './builder.mjs';
const root=new URL('../',import.meta.url),sources={};
const read=url=>/\.(webp|jpg|png)$/.test(url.pathname)?readFileSync(url).toString('base64'):readFileSync(url,'utf8').replaceAll('\r\n','\n');
const api=builder(root,url=>{
  const name=url.href.slice(root.href.length);
  return sources[name]??=read(url);
});
for(const id of Object.keys(api.products))api.bundle(id);
const examples=['study','photo','studio','tools','albums','interactive','explore','costs','shift','practice','home','events'].map(key=>JSON.parse(read(new URL('example-'+key+'.json',import.meta.url))));
const script=[builder.toString(),'const receiptTemplate='+JSON.stringify(read(new URL('receipt.html',import.meta.url)))+';','const assets='+JSON.stringify(sources)+',examples='+JSON.stringify(examples)+';',read(new URL('archive.js',import.meta.url)),read(new URL('studio.js',import.meta.url))].join('\n');
const page=read(new URL('studio.html',import.meta.url)).replace('<!--build-->',()=>'<script>'+script.replaceAll('</script','<\\/script')+'</script>');
writeFileSync(process.argv[2]||'交付配置中心.html',page,{flag:'wx'});
