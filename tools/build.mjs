import {readFileSync,writeFileSync} from 'node:fs';
const read=name=>readFileSync(new URL(name,import.meta.url),'utf8');
const html=read('index.html').replace('href="../index.html" aria-label="化自在首页"', 'href="#" aria-label="工具箱首页"').replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+read('style.css')+'</style>').replace(/<script src="([a-z]+\.js)"><\/script>/g,(_,name)=>'<script>'+read(name).replaceAll('</script','<\\/script')+'</script>');
writeFileSync(new URL('化自在工具箱.html',import.meta.url),html.replace(/<aside class="offline">.*?<\/aside>/s,''));
