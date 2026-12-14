const foodBooks=[
 {name:'童年零食',color:'#674087',paper:'#fff1cd',ranks:['课间尝鲜员','小卖部常客','零食交换家','童年收藏家'],
  dishes:'跳跳糖 酸梅粉 口哨糖 麦芽糖 大白兔奶糖 泡泡糖 西瓜糖 水果硬糖 山楂卷 果丹皮 话梅 雪花山楂 小熊饼干 字母饼干 威化饼 蛋黄派 干脆面 虾条 锅巴 辣条 米花糖 爆米花 糖画 绿豆冰棒'.split(' ')},
 {name:'地方小吃',color:'#176452',paper:'#fbefd9',ranks:['巷口尝鲜员','早市常客','寻味旅行家','街巷百晓生'],
  dishes:'天津耳朵眼炸糕 北京驴打滚 保定牛肉罩饼 太原头脑 西安甑糕 兰州灰豆子 青岛鲅鱼水饺 开封灌汤包 武汉豆皮 长沙糖油粑粑 南京鸭血粉丝汤 扬州三丁包 上海排骨年糕 苏州梅花糕 宁波油赞子 温州灯盏糕 福州肉燕 厦门土笋冻 广州艇仔粥 潮州粿汁 成都蛋烘糕 重庆糍粑块 贵阳丝娃娃 昆明烤饵块'.split(' ')}
]
const shelfState=state as typeof state & {collection?:string[]}
function validCollection(items:any){
 const allowed=new Set(foodBooks.flatMap(book=>book.dishes))
 return Array.isArray(items)&&items.every(x=>allowed.has(x))&&new Set(items).size===items.length
}
function mountFoodBooks(){
 const selected=new Set<string>(shelfState.collection||[])
 const panel=document.createElement('details')
 panel.id='food-books'
 panel.innerHTML=`<summary>主题收藏册 · 童年零食与地方小吃</summary>
 <p>两册各 24 款，单独计数。百道菜单、口味码和双人菜单码保持不变。</p>
 <div class="row" id="book-tabs"></div><h3 id="book-rank" aria-live="polite"></h3>
 <div id="book-grid" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(132px,100%),1fr));gap:7px"></div>
 <div class="row" style="margin-top:12px"><button id="book-all"></button><button id="book-share" class="primary">预览本册海报</button></div>`
 el('feature').append(panel)
 let index=0
 const tabs=foodBooks.map((book,i)=>{
  const button=btn(book.name,()=>{index=i;drawBook()})
  el('book-tabs').append(button)
  return button
 })
 function store(){
  shelfState.collection=[...selected]
  sync();drawBook()
 }
 function drawBook(){
  const book=foodBooks[index]
  tabs.forEach((tab,i)=>{
   tab.classList.toggle('on',index===i)
   tab.setAttribute('aria-pressed',String(index===i))
   tab.textContent=foodBooks[i].name+' '+foodBooks[i].dishes.filter(x=>selected.has(x)).length+'/24'
  })
  const picked=book.dishes.filter(x=>selected.has(x)),n=picked.length
  const rank=book.ranks[n===24?3:n>=16?2:n>=8?1:0]
  el('book-rank').textContent=n?rank+' · '+n+' 款':'挑出你吃过的那几款'
  const grid=el('book-grid')
  const at=Array.from(grid.children).indexOf(document.activeElement)
  grid.replaceChildren()
  for(const dish of book.dishes){
   const on=selected.has(dish)
   const button=btn((on?'✓ ':'')+dish,()=>{
    if(on)selected.delete(dish)
    else selected.add(dish)
    store()
   },on)
   button.setAttribute('aria-pressed',String(on))
   button.style.cssText='white-space:normal;min-height:44px;padding:8px;font-size:14px;'+(on?'color:white;background:'+book.color:'')
   grid.append(button)
  }
  grid.children[at]?.focus({preventScroll:true})
  el('book-all').textContent=n===24?'取消本册全选':'全选本册'
  el('book-all').onclick=()=>{
   for(const dish of book.dishes)n===24?selected.delete(dish):selected.add(dish)
   store()
  }
  el('book-share').disabled=!n
  el('book-share').onclick=()=>{
   const canvas=document.createElement('canvas')
   canvas.width=1080;canvas.height=1440
   const g=canvas.getContext('2d')!
   g.fillStyle=book.paper;g.fillRect(0,0,1080,1440)
   g.fillStyle=book.color;g.fillRect(48,48,984,385)
   g.textAlign='center'
   function line(t:string,x:number,y:number,s:number,w:number,color=book.color){
    g.font='bold '+s+'px "Microsoft Yahei", sans-serif'
    g.fillStyle=color;g.fillText(t,x,y,w)
   }
   line('风味收集社　 /　 收藏册 0'+(index+1),540,136,34,900,book.paper)
   line(book.name,540,277,108,900,book.paper)
   line(rank+'　·　'+n+' / 24',540,376,44,900,book.paper)
   const cols=n<=6?1:n<=14?2:3,rows=Math.ceil(n/cols),width=944/cols,height=Math.min(170,880/rows)
   picked.forEach((dish,i)=>{
    const x=68+(i%cols)*width,y=472+Math.floor(i/cols)*height
    g.strokeStyle=book.color;g.lineWidth=2
    g.beginPath();g.roundRect(x+6,y+5,width-12,height-10,18);g.stroke()
    line(dish,x+width/2,y+height/2+(cols===1?20:13),cols===1?55:36,width-36)
   })
   line('化 自 在　·　我的风味收藏',540,1395,24,900)
   const url=canvas.toDataURL()
   lastTrigger=el('book-share')
   el('story').replaceChildren()
   el('dlg-status').textContent=''
   $('dialog img').src=url
   el('save').onclick=()=>download(url,book.name+'收藏册.png')
   dlg.showModal();dlg.scrollTop=0
  }
 }
 drawBook()
}
mountFoodBooks()
