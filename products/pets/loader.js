;(()=>{
const C=new Map(),J=new Map(),M=new Map(),L=new Set()
const B={
'theme-art':{styles:[],scripts:['theme-art.js']},
a:{styles:['a.css'],scripts:['a.js']},
b:{styles:['b.css'],scripts:['b.js']},
c:{styles:['c.css'],scripts:['theme-art.js','themes-east.js','themes-life.js','themes-dream.js','c.js'],beforeScript(s){if(s==='themes-east.js'&&window.petThemes&&window.petThemes._isHomeStub)window.petThemes=[]}},
personality:{deps:['c'],styles:['personality.css'],scripts:['personality-data.js','personality-card.js','personality-scenes.js','personality.js']},
d:{styles:['d.css'],scripts:['scenery.js','books.js','d.js']},
print:{styles:[],scripts:['print.js','crop.js']},
sample:{styles:['samples.css','sample-a.css','sample-b.css','sample-c.css'],scripts:['samples.js','sample-a.js','sample-b.js','sample-c.js']},
trial:{deps:['print'],styles:[],scripts:['bonus.js','bonus-a.js','bonus-b.js','bonus-c.js']}
}
const has=(q,a,v)=>{
for(const e of(document.querySelectorAll?document.querySelectorAll(q):[]))if(e.getAttribute&&e.getAttribute(a)===v)return true
return false
}
const load=(m,q,a,t,k,u)=>{
if(m.has(u))return m.get(u)
if(has(q,a,u)){const p=Promise.resolve();m.set(u,p);return p}
const p=new Promise((r,j)=>{
const e=document.createElement(t)
if(t==='link'){e.rel='stylesheet';e.href=u}else{e.src=u;e.async=false}
e.setAttribute('data-pet-asset',u)
e.onload=()=>r()
e.onerror=()=>{m.delete(u);if(e.remove)e.remove();j(new Error('Failed to load '+k+': '+u))}
document.head.appendChild(e)
})
m.set(u,p)
return p
}
const loadStyle=h=>load(C,'link[rel="stylesheet"]','href','link','stylesheet',h)
const loadScript=s=>load(J,'script[src]','src','script','script',s)
const loadBundle=n=>{
if(L.has(n))return Promise.resolve()
if(M.has(n))return M.get(n)
const s=B[n]
if(!s)return Promise.reject(new Error('Unknown pet bundle: '+n))
const p=(async()=>{
if(s.deps)for(const d of s.deps)await loadBundle(d)
const a=Promise.all((s.styles||[]).map(loadStyle))
const b=(async()=>{for(const x of s.scripts||[]){if(s.beforeScript)s.beforeScript(x);await loadScript(x)}})()
await Promise.all([a,b])
L.add(n)
})().catch(e=>{M.delete(n);throw e})
M.set(n,p)
return p
}
window.petLoader={bundles:B,loadStyle,loadScript,loadBundle,isLoaded:n=>L.has(n)}
})()
