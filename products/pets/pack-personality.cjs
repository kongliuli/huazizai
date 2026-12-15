// node pack-personality.cjs <new-file.html>
const fs=require('node:fs')
const path=require('node:path')
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8')
const target=process.argv[2]
if(!target||path.extname(target)!=='.html')throw Error('Specify a new .html output file')
global.window=global
global.petThemes=[]
global.petCatalog={}
global.petViews={}
for(const f of ['themes-east','themes-life','themes-dream','c'])require('./'+f+'.js')
const names=petThemes.map(({name,id})=>({name,id}))
const js=['album','personality-data','personality-scenes','personality-card','personality']
 .map(f=>read(f+'.js')).join('\n;\n')
if(/<\/script/i.test(js))throw Error('Unexpected closing script tag')
const html=`<!doctype html><html lang="zh-CN"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; connect-src 'none'">
<title>毛孩子平行世界 · 单宠十六型</title>
<style>${read('studio.css')}\n${read('personality.css')}
.persona>a{display:none}body.gallery header{color:#23443a}
</style><main><header><a href="#home">毛孩子平行世界 · 单宠十六型</a><nav><a href="#album">作品夹</a></nav></header>
<section></section><footer>单文件离线版 · 不联网，参考图只在本机处理。<a href="#home">返回测评</a></footer></main>
<dialog id="artwork"><img alt=""><form method="dialog"><button>关闭</button></form></dialog>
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
</script></html>`
fs.writeFileSync(target,html,{flag:'wx'})
