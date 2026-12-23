let shelfTab='all',recent=''
try{recent=localStorage.getItem('petLastVisit')||''}catch{}
function rememberVisit(){
 if(!/^#[abcd](\/[\w-]+){0,2}$/.test(location.hash))return
 recent=location.hash
 try{localStorage.setItem('petLastVisit',recent)}catch{}
}
const areas=['成就','来信','世界','故事']
let fallbackCoverObserver=null
function disconnectFallbackObserver(){
 if(fallbackCoverObserver){
  fallbackCoverObserver.disconnect()
  fallbackCoverObserver=null
 }
}
function paintFallbackCover(el,byId){
 if(el.dataset.coverPainted==='theme')return
 const t=byId.get(el.dataset.theme)
 if(!t)return
 const g=el.getContext?.('2d')
 if(!g)return
 const w=el.width,h=el.height
 g.fillStyle=t.bg||'#1f2937'
 g.fillRect(0,0,w,h)
 g.fillStyle=t.fg||'#f8f5ee'
 g.textAlign='center'
 g.font='bold '+Math.round(w*0.13)+'px Georgia,serif'
 g.fillText(t.mark||'',w/2,h*0.14,w*0.85)
 g.font='bold '+Math.round(w*0.1)+'px "Microsoft YaHei",sans-serif'
 g.fillText(el.dataset.title||t.name||'',w/2,h*0.86,w*0.85)
 el.dataset.coverPainted='fallback'
}
function paintFallbackCovers(onVisible){
 disconnectFallbackObserver()
 const themes=window.petHomeCatalog?.themes
 if(!themes)return
 const byId=new Map(themes.map(t=>[t.id,t]))
 const nodes=[...document.querySelectorAll('canvas[data-theme]')]
 if(!nodes.length)return
 if(typeof IntersectionObserver!=='function'){
  nodes.forEach(el=>paintFallbackCover(el,byId))
  if(typeof onVisible==='function')onVisible()
  return
 }
 let notified=false
 const observer=new IntersectionObserver(entries=>{
  let sawVisible=false
  for(const entry of entries){
   if(!entry.isIntersecting)continue
   const el=entry.target
   observer.unobserve(el)
   paintFallbackCover(el,byId)
   sawVisible=true
  }
  if(sawVisible&&!notified){
   notified=true
   if(typeof onVisible==='function')onVisible()
  }
 },{rootMargin:'200px'})
 fallbackCoverObserver=observer
 nodes.forEach(el=>observer.observe(el))
}
function renderLibrary(){
 disconnectFallbackObserver()
 const all=ids.flatMap((k,i)=>(window.petCatalog[k]?.()||window.petHomeCatalog?.[k]?.()||[]).map((v,order)=>({...v,k,i,order,link:'#'+k+'/'+v.id})))
 const resumed=all.find(v=>recent===v.link||recent.startsWith(v.link+'/'))
 const index=ids.indexOf(recent[1])
 const tabs=['all',...ids,'covers']
 const choices=['全部主题',...areas,'审美选款']
 const cards=all.filter(v=>shelfTab==='all'||shelfTab===v.k)
 if(shelfTab==='all')cards.sort((a,b)=>(a.order-b.order)||(a.i-b.i))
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
 if(shelfTab==='all'||shelfTab==='c'){
  if(typeof fillCovers==='function'){
   fillCovers()
  }else{
   let themeArtScheduled=false
   const scheduleThemeArt=()=>{
    if(themeArtScheduled)return
    themeArtScheduled=true
    const load=()=>{
     window.petLoader?.loadBundle('theme-art').then(()=>{
      if(document.body.className==='gallery'&&(shelfTab==='all'||shelfTab==='c')&&typeof fillCovers==='function'){
       disconnectFallbackObserver()
       fillCovers()
      }
     }).catch(()=>{})
    }
    if(typeof requestAnimationFrame==='function'){
     requestAnimationFrame(()=>setTimeout(load,0))
    }else{
     setTimeout(load,0)
    }
   }
   paintFallbackCovers(scheduleThemeArt)
  }
 }
}
