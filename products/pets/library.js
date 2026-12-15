let shelfTab='all',recent=''
try{recent=localStorage.getItem('petLastVisit')||''}catch{}
function rememberVisit(){
 if(!/^#[abcd](\/[\w-]+){0,2}$/.test(location.hash))return
 recent=location.hash
 try{localStorage.setItem('petLastVisit',recent)}catch{}
}
const areas=['成就','来信','世界','故事']
function renderLibrary(){
 const all=ids.flatMap((k,i)=>(window.petCatalog[k]?.()||[]).map(v=>({...v,k,i,link:'#'+k+'/'+v.id})))
 const resumed=all.find(v=>recent===v.link||recent.startsWith(v.link+'/'))
 const index=ids.indexOf(recent[1])
 const tabs=['all',...ids,'covers']
 const choices=['全部主题',...areas,'审美选款']
 const cards=all.filter(v=>shelfTab==='all'||shelfTab===v.k)
 if(shelfTab==='all')cards.sort((a,b)=>all.filter(v=>v.i===a.i).indexOf(a)-all.filter(v=>v.i===b.i).indexOf(b))
 const filters=tabs.map((t,i)=>btn(choices[i],"shelfTab='"+t+"';renderLibrary()",t===shelfTab)).join('')
 const posters=ids.map((k,j)=>`<article><a href="#${k}">${poster(j,true)}<b>${names[j]}</b><small>${styles[j]}</small></a>${btn(pick===j?'♥ 我的首选':'♡ 选这款','choose('+j+')',pick===j)}</article>`).join('')
 const library=cards.map(({i,k,link,title,note,art,progress,id})=>{
  const cover=k==='c'?`<canvas width="405" height="540" data-theme="${id}" data-scene="0" data-title="${title}" data-sub="平行世界"></canvas>`:`<div class="jacket ${k} color${id}"><strong>${['★','Dear you,','','卷 '+(Number(id)+1)][i]}</strong><img src="media/${art}.png" alt="" onerror="this.hidden=true;this.nextElementSibling.hidden=false"><span hidden>${portrait(i)}</span></div>`
  return `<a class="volume" href="${link}">${cover}<small>${areas[i]} <span>${progress||''}</span></small><b>${title}</b><p>${note}</p></a>`
 }).join('')
 $('section').innerHTML=`<div class="opening"><div><h1>毛孩子的主题馆</h1><p>从 ${all.length} 个主题里，挑一件今天想和它做的事。</p></div>${index>=0?`<a href="${recent}">继续 · ${resumed?.title||names[index]}　→</a>`:''}</div>
 <div class="switcher">${filters}</div>
 ${['all','c'].includes(shelfTab)?'<a class="personaLink" href="#c/personality"><b>平行世界 · 它的异时空身份</b><span>猫咪 / 狗狗　单宠十六型 →</span></a>':''}
 ${shelfTab==='covers'?'<div class="grid">'+posters+'</div>':'<div class="library">'+library+'</div>'}`
 if(shelfTab==='all'||shelfTab==='c')fillCovers()
}
