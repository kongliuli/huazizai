// node pack-personality.cjs [--hosted] <new-file.html>
const fs=require('node:fs')
const path=require('node:path')
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8')
let hosted=false
let target=''
for(const arg of process.argv.slice(2)){
 if(arg==='--hosted'){hosted=true;continue}
 if(arg.startsWith('-'))throw Error(`Unknown flag: ${arg}. Usage: node pack-personality.cjs [--hosted] <new-file.html>`)
 if(target)throw Error(`Unexpected argument: ${arg}. Usage: node pack-personality.cjs [--hosted] <new-file.html>`)
 target=arg
}
if(!target||path.extname(target)!=='.html')throw Error('Specify a new .html output file. Usage: node pack-personality.cjs [--hosted] <new-file.html>')
global.window=global
global.petThemes=[]
global.petCatalog={}
global.petViews={}
for(const f of ['themes-east','themes-life','themes-dream','c'])require('./'+f+'.js')
const names=petThemes.map(({name,id})=>({name,id}))
const js=['album','personality-data','personality-scenes','personality-card','personality']
 .map(f=>read(f+'.js')).join('\n;\n')
if(/<\/script/i.test(js))throw Error('Unexpected closing script tag')
const returnScript=hosted?'<script src="../../../return.js" defer></script>':''
const html=`<!doctype html><html lang="zh-CN"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; connect-src 'none'">
<link rel="icon" href="data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2048%2048%22%20fill%3D%22none%22%3E%3Cg%20stroke%3D%22%23b5462a%22%20stroke-width%3D%223.2%22%20stroke-linejoin%3D%22round%22%3E%3Cpath%20d%3D%22M23%2043C12%2028%208%2021%203%2020%208%2010%2017%206%2024%206s16%204%2021%2014C36%2024%2030%2034%2023%2043Z%22%2F%3E%3Cpath%20d%3D%22M24%2040%2011%2012m13%2028V7m0%2033%2013-28M13%2032q11-11%2022%200%22%2F%3E%3C%2Fg%3E%3Ccircle%20cx%3D%2224%22%20cy%3D%2241%22%20r%3D%224%22%20fill%3D%22%23b5462a%22%2F%3E%3C%2Fsvg%3E">
<title>毛孩子平行世界 · 单宠十六型</title>
<style>${read('../../shared/contrast-tokens.css')}\n${read('studio.css')}\n${read('personality.css')}
.persona>a{display:none}body.gallery header{color:#23443a}
header{flex-wrap:nowrap;padding:10px 0}
header>a,footer>a,header nav a{display:inline-flex;align-items:center;min-height:44px}
header>a{min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
header nav{width:auto;flex-shrink:0}
main>section{margin-top:18px}
footer{flex-wrap:wrap;gap:6px 12px}
footer>a{flex-shrink:0}
.skip-nav{position:fixed;top:0;left:0;z-index:9999;margin:0;padding:0;border:0;width:0;height:0;overflow:visible}
.skip-link{position:absolute;left:-9999px;top:auto;width:1px;height:1px;overflow:hidden}
.skip-link:focus,.skip-link:focus-visible{position:fixed;left:12px;top:12px;width:auto;height:auto;min-height:44px;display:inline-flex;align-items:center;overflow:visible;padding:10px 16px;background:#131e40;color:#fff;border-radius:8px;z-index:9999;font-size:14px;font-weight:600;text-decoration:none;white-space:nowrap;outline:3px solid #ffce9e;outline-offset:2px}
</style><nav class="skip-nav" aria-label="快捷跳转"><a class="skip-link" href="#main-content">跳到主内容</a></nav><main id="main-content" tabindex="-1"><header><a href="#home">毛孩子平行世界 · 单宠十六型</a><nav><a href="#album">作品夹</a></nav></header>
<section></section><footer>单文件离线版 · 不联网，参考图只在本机处理。<a href="#home">返回测评</a></footer></main>
<dialog id="artwork" aria-label="放大查看作品图"><img alt=""><form method="dialog"><button>关闭</button></form></dialog>
<script>
window.petStandalone=true
const petThemes=${JSON.stringify(names)},$=s=>document.querySelector(s)
${js}
function render(){
 exitAlbum()
 const album=location.hash==='#album'
 document.body.className=album?'gallery':'c'
 if(album)return renderAlbum(true)
 $('section').innerHTML=personalityView()
 mountPersonality()
}
window.onhashchange=()=>{render();scrollTo(0,0)}
render()
</script>${returnScript}</html>`
fs.writeFileSync(target,html,{flag:'wx'})
