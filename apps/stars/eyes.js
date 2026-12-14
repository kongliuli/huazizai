(() => {
'use strict';
function node(t,cls,text=''){
 const el=document.createElement(t);el.className=cls;el.textContent=text;return el;
}
function photo(card,cls,w,h){
 const img=node('img',cls);img.src=card.image;img.alt=card.name;img.loading='lazy';img.decoding='async';
 if(w)img.width=w;if(h)img.height=h;
 return img;
}
function elementButton(cls,text,fn){
 const b=node('button',cls,text);b.type='button';b.onclick=fn;return b;
}
function number(n){return String(n+1).padStart(2,'0')}
class Study extends HTMLElement{
 static get observedAttributes(){return ['data-card','data-place']}
 connectedCallback(){this.paint()}
 attributeChangedCallback(){if(this.isConnected)this.paint()}
 paint(){
  const info=window.illustrated?.find(c=>c.id===this.dataset.card);
  if(!info)return;
  const note=window.pictureNotes?.[info.index];
  if(!note)return;
  const [title,x,y,study,q,act]=note;
  this.replaceChildren();
  const intro=node('p','eye-kicker','原画细读  /  '+number(info.index)+' · 78');
  const head=node('h3','eye-title',title);
  const figure=node('figure','eye-scene');
  const glass=node('div','eye-glass');
  const image=photo(info,'eye-print');
  image.alt=title+'，牌面局部';
  image.style.left=Math.min(0,Math.max(-100,50-2*x))+'%';image.style.top=Math.min(0,Math.max(-245,50-3.45*y))+'%';
  glass.append(image);
  const copy=node('figcaption','eye-text',study);
  figure.append(glass,copy);
  const ask=node('div','eye-ask');
  const question=node('p','eye-question',q);
  const action=node('p','eye-step',act);
  const choose=elementButton('eye-swap','试一个小行动',()=>{
    show(!action.hidden);
  });
  function show(ask){
   action.hidden=ask;question.hidden=!ask;choose.textContent=ask?'试一个小行动':'再看问题';
   choose.setAttribute('aria-pressed',String(!ask));
  }
  show(true);
  const clarify=node('div','eye-extra');
  clarify.append(question,action,choose);
  ask.append(clarify);
  this.append(intro,head,figure,ask);
 }
}
class Cabinet extends HTMLElement{
 connectedCallback(){
  if(this.firstChild)return;
  const cards=window.illustrated||[];
  const categories=[['大牌',0,22],['圣杯',22,36],['星币',36,50],['宝剑',50,64],['权杖',64,78]];
  const t=node('details','cabinet');
  const summary=node('summary','cab-toggle');
  const label=node('div','cab-label');label.append(node('strong','cab-title','从画里找一张牌'),node('span','cab-sub','78 幅原画  ·  细节图鉴'));
  const strip=node('div','cab-spines');
  for(const i of [17,24,76])if(cards[i])strip.append(photo(cards[i],'cab-spine',30,52));
  summary.append(strip,label,node('span','cab-plus','＋'));
  t.append(summary);
  const inner=node('div','cab-inside');
  const tabs=node('nav','cab-tabs');tabs.setAttribute('aria-label','按牌组浏览原画');
  const list=node('div','cab-list');
  function render(p){
   const [,from,end]=categories[p];
   Array.from(tabs.children).forEach((el,i)=>el.setAttribute('aria-pressed',String(i===p)));
   list.replaceChildren();
   for(const card of cards.slice(from,end)){
    if(!card)continue;
    const note=window.pictureNotes?.[card.index];
    if(!note)continue;
    const [title]=note,b=elementButton('cab-item','');
    b.dataset.studyId=card.id;
    const info=node('div','cab-names');info.append(node('small','cab-no',number(card.index)+'  /  '+card.name),node('span','cab-text',title));
    b.append(photo(card,'cab-art',45,78),info);
    list.append(b);
   }
  }
  for(const [i,cat]of categories.entries())tabs.append(elementButton('cab-tab',cat[0],()=>render(i)));
  inner.append(tabs,list,node('small','cab-credit','1909 年版 · Pamela Colman Smith 绘 · Saskia Jansen 扫描。观察、提问和行动均为本站原创。'));
  t.append(inner);
  t.addEventListener('toggle',()=>{if(t.open&&!list.firstChild)render(0);summary.querySelector('.cab-plus').textContent=t.open?'−':'＋'});
  this.append(t);
 }
}
customElements.define('picture-study',Study);
customElements.define('picture-cabinet',Cabinet);
})();
