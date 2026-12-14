const [title,kind,palette,brand,desc,data]=CONFIG
const $=(s:string):any=>document.querySelector(s), el=(s:string)=>$('#'+s)
const [bg,paper,ink,a]=palette.split(' '), Y=kind==='year',F=kind==='food',P=kind==='pet',B=kind==='book'
document.body.className=kind
Object.entries({bg,paper,ink,a}).forEach(([k,v])=>document.body.style.setProperty('--'+k,v))
el('brand').textContent=brand
el('intro').textContent=desc
const c=$('canvas').getContext('2d')
function oval(x:number,y:number,w:number,h:number,color:string,r=0){c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,r,0,Math.PI*2);c.fill()}
function shape(path:string,color:string,line=0){const p=new Path2D(path);c.fillStyle=c.strokeStyle=color;c.lineWidth=line;c.lineCap='round';line?c.stroke(p):c.fill(p)}
const white='#fff9e9',gold='#ffb638'
if(F){
oval(452,440,260,26,'#eaa743')
shape('M180 235 Q220 470 450 452 Q680 470 720 235Z','#d64420')
shape('M216 320 Q460 440 684 320',white,15)
oval(450,230,276,99,white);oval(450,235,253,80,'#8c3217')
for(let i=0;i<8;i++)shape('M'+(350+i*17)+' 254 q-45 -40 10 -90 t5 -70',gold,15)
for(let i=0;i<2;i++)shape('M320 '+(95+i*28)+' L790 '+(20+i*16),ink,13)
oval(554,232,102,65,white,-.32);oval(559,228,49,42,'#ff8d16')
for(let i=0;i<6;i++)oval(253+i*22,202+i*8,22,48,i%2?'#2b7948':'#71a943',-.7)
for(let i=0;i<2;i++)oval(410+i*85,371,10,16,ink)
shape('M436 386 q16 25 32 0',ink,7)
}else if(Y){
oval(460,240,187,187,'#ffae72')
for(let i=0;i<22;i++)oval(60+i*37,30+(i*113)%345,3,3,white)
shape('M0 420 L290 187 470 357 635 164 900 390V500H0Z','#778be6')
shape('M0 485 Q260 273 450 410 Q650 260 900 375V500H0Z','#465cb8')
shape('M310 500 Q580 425 430 393 Q370 380 485 361 Q420 383 491 392 Q670 430 518 500Z',white)
}else if(P){
oval(460,427,270,36,'#b49be4')
shape('M215 260 L239 46 403 154 560 151 710 45 715 290Z','#f09837')
oval(465,279,253,163,'#ffad4f')
oval(465,355,140,80,white)
for(const x of [360,570]){oval(x,264,18,26,ink);oval(x-5,255,6,7,white);oval(x,320,36,16,'#ff8274')}
oval(465,320,22,14,ink);shape('M410 351 Q440 375 465 330 Q490 375 520 351',ink,9)
for(let i=-1;i<=1;i++)oval(465+45*i,162,12,42,'#cd6729',i*.2)
}else{
c.translate(450,244);c.rotate(-.12);c.fillStyle=white;c.fillRect(-277,-144,554,329);c.fillStyle='#325950';c.fillRect(-255,-121,510,253)
oval(-117,4,100,100,'#192d29');oval(-117,4,80,80,'#94ad96');oval(-117,4,36,36,'#28483d');oval(83,-20,117,60,'#1a312d')
c.fillStyle='#f1ca83';c.fillRect(-19,-65,231,88)
for(let i=0;i<19;i++)c.fillRect(i*12-10,55,5,48)
for(let i=0;i<16;i++){c.fillStyle=ink;c.fillRect(i*13-5,-58,3,12+i%3*6)}
shape('M-210 -123 L124 -206',ink,8);oval(124,-206,12,12,ink)
}
let state={date:'',years:{} as Record<string,string[]>,name:'',items:[] as string[],answers:Array(8).fill(''),notes:[] as string[],year:2026}
try{Object.assign(state,JSON.parse(localStorage.getItem(kind+'-v1')||'{}'))}catch{}
if(Y&&state.years[state.year])state.answers=state.years[state.year]
let tab=0,query='',photos:HTMLImageElement[]=[],step=0,toastTimer:any=0,lastFocus:HTMLElement|null=null
const groups=data.split('\n').map((s:string)=>s.split(' ')),qs=data.split('|'),all=groups.flatMap((g:string[])=>g.slice(1))
const btn=(label:string,fn:()=>void,active=false)=>{let b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=fn;b.className=active?'on':'';return b}
const add=(id:string,html:string)=>el(id).insertAdjacentHTML('beforeend',html)

function clearNotice(){
  clearTimeout(toastTimer)
  const box=el('toast')
  box.hidden=true
  box.replaceChildren()
}
function notice(msg:string,actions:Array<{label:string,primary?:boolean,fn:()=>void}>=[],autoHideMs=5000){
  clearTimeout(toastTimer)
  const box=el('toast')
  box.replaceChildren()
  const span=document.createElement('span')
  span.textContent=msg
  box.append(span)
  if(actions.length){
    const row=document.createElement('div')
    row.className='row'
    actions.forEach(act=>row.append(btn(act.label,()=>{clearNotice();act.fn()},!!act.primary)))
    box.append(row)
  }
  box.hidden=false
  if(!actions.length&&autoHideMs>0)toastTimer=setTimeout(clearNotice,autoHideMs)
}

async function loadPhoto(file:File):Promise<HTMLImageElement>{
  const url=URL.createObjectURL(file)
  const im=new Image()
  im.src=url
  try{
    await im.decode()
    const maxSide=1600
    const w=im.naturalWidth||im.width
    const h=im.naturalHeight||im.height
    const scale=Math.min(1,maxSide/Math.max(w,h))
    const cv=document.createElement('canvas')
    cv.width=Math.max(1,Math.round(w*scale))
    cv.height=Math.max(1,Math.round(h*scale))
    cv.getContext('2d')!.drawImage(im,0,0,cv.width,cv.height)
    const out=new Image()
    out.src=cv.toDataURL('image/jpeg',0.88)
    await out.decode()
    return out
  }finally{
    URL.revokeObjectURL(url)
  }
}

if(Y){
  add('extra','<select id="yr" aria-label="选择年份">'+[2026,2025,2024,2023].map(y=>'<option>'+y+'</option>').join('')+'</select>')
  el('yr').value=state.year
  el('yr').onchange=(e:any)=>{
    const hadPhotos=photos.length>0
    state.years[state.year]=state.answers
    state.year=+e.target.value
    state.answers=state.years[state.year]||Array(8).fill('')
    step=Math.max(0,state.answers.findIndex((x:string)=>!x.trim()))
    photos=[]
    showPics()
    draw()
    if(hadPhotos)notice('已切换至 '+state.year+' 年，临时照片已清空。')
  }
  el('make').textContent='生成年度报告'
}else if(!F){
  add('extra','<input id="nick" maxlength="12" placeholder="'+(P?'毛孩子的名字':'家庭名，如「外婆家」')+'">')
  el('nick').value=state.name
  el('nick').oninput=(e:any)=>{state.name=e.target.value;sync()}
}else{
  add('extra','<input type="search" id="find" placeholder="搜索 100 道美食">')
  el('find').oninput=(e:any)=>{query=e.target.value.trim();draw()}
}

if(Y||P){
  add('extra','<label class="upload">＋ 添加照片（最多 '+(P?1:3)+' 张）<input hidden type=file accept="image/*" id="photo" '+(P?'':'multiple')+'></label><small>照片仅本次使用</small>')
  el('photo').onchange=async (e:any)=>{
    const files=Array.from(e.target.files||[]) as File[]
    e.target.value=''
    if(!files.length)return
    for(const f of files.slice(0,P?1:3-photos.length)){
      try{
        const im=await loadPhoto(f)
        if(P)photos=[]
        photos.push(im)
      }catch{
        notice('无法读取照片，请使用 JPG 或 PNG 格式图片。')
      }
    }
    showPics()
  }
}

function showPics(){
  el('pics').replaceChildren()
  photos.forEach((im,i)=>{
    im.alt='已添加的照片 '+(i+1)
    let b=btn('×',()=>{photos.splice(i,1);showPics()})
    b.setAttribute('aria-label','移除这张照片')
    b.title='移除这张照片'
    b.prepend(im)
    el('pics').append(b)
  })
}

function rank(){
  if(Y)return state.year+' 年 · '+state.answers.filter((x:string)=>x.trim()).length+' / 8'
  if(!F)return (state.name.trim()||(P?'我家毛孩子':'我们家'))+' · '+state.items.length+(P?' 个快乐瞬间':' 段年代记忆')
  if(!state.items.length)return '今天，从哪一道开始？'
  let nums=groups.map((g:string[])=>g.slice(1).filter((x:string)=>state.items.includes(x)).length)
  return state.items.length===100?'百味大满贯':Math.min(...nums)>=5?'五味全能王':['街头寻味家','嗦粉面霸','家乡菜行家','饭局召集人','甜品鉴赏家'][nums.indexOf(Math.max(...nums))]
}

const hints=['如果今年是一部电影，你会给它取什么名字？','想想那天的天气、地点，或一个声音。','可以是一位朋友，也可以是过去的自己。','第一次独自去的地方，或第一次学会的菜。','可以只写一件小插曲，或写「留给自己」。','哪件事让你在回家的路上笑了？','哪怕只是学会按时吃饭，也值得写下来。','给明年的自己留一个能在周末实现的小约定。']
const prompts=['那时家里谁最常用它？你还记得什么声音？','放学后通常和谁一起玩？在哪条街？','第一次把新物件带回家，是谁挑的？','有没有一次等电话或等信的经历？','当时最想拍给谁看的画面是什么？']
const feature=el('feature')

if(F){
  feature.innerHTML='<div id="profile"></div><details><summary>和朋友比口味</summary><p>把五组数量发给朋友，按相同顺序输入朋友的数字。只比较数量，不代表吃过相同的菜。</p><div class="row mine-bar"><p id="mine"></p><button type="button" id="copy-code">复制口味码</button></div><input id="peer" placeholder="例如 12-8-3-9-6" maxlength="20"><p id="match" aria-live="polite"></p></details>'
  el('peer').oninput=compare
  el('copy-code').onclick=async ()=>{
    const scores=groups.map((g:string[])=>g.slice(1).filter((x:string)=>state.items.includes(x)).length)
    const code=scores.join('-')
    let ok=false
    try{
      if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(code);ok=true}
    }catch{}
    if(!ok){
      const ta=document.createElement('textarea')
      ta.value=code;ta.style.position='fixed';ta.style.opacity='0'
      document.body.appendChild(ta);ta.select()
      try{ok=document.execCommand('copy')}catch{}
      ta.remove()
    }
    const cb=el('copy-code')
    cb.textContent=ok?'已复制 ✓':'请手动复制'
    notice(ok?'已复制口味码：'+code:'当前环境不支持自动复制，请手动复制口味码：'+code)
    setTimeout(()=>{cb.textContent='复制口味码'},2000)
  }
}

function compare(){
  const scores=groups.map((g:string[])=>g.slice(1).filter((x:string)=>state.items.includes(x)).length)
  el('profile').replaceChildren()
  scores.forEach((n:number,i:number)=>{
    let bar=document.createElement('span')
    bar.textContent=groups[i][0]+' '+n
    let line=document.createElement('i')
    line.style.setProperty('--score',n*5+'%')
    bar.append(line)
    el('profile').append(bar)
  })
  el('mine').textContent='我的口味码　'+scores.join('-')
  const v=el('peer').value.trim(),other=v.split('-').map(Number)
  el('match').textContent=!v?'':!/^([0-9]{1,2}-){4}[0-9]{1,2}$/.test(v)||other.some((n:number)=>n>20)?'请输入五个 0 到 20 的整数，用短横线分隔。':scores.map((n:number,i:number)=>groups[i][0]+' '+(n===other[i]?'一样多':(n>other[i]?'多':'少')+Math.abs(n-other[i])+' 道')).join(' · ')
}

if(P){
  feature.innerHTML='<label>相遇纪念日（选填） <input type="date" id="date"></label><p id="days" aria-live="polite"></p>'
  const today=new Date(),end=Date.UTC(today.getFullYear(),today.getMonth(),today.getDate())
  el('date').max=new Date(end).toISOString().slice(0,10)
  el('date').value=state.date
  el('date').oninput=()=>{state.date=el('date').validity.valid?el('date').value:'';sync()}
}

let stepBtns:HTMLButtonElement[]=[]
if(Y){
  feature.innerHTML='<div id="steps"></div><small>各年份单独保存，切换年份会移除临时照片。</small>'
  const stepsEl=el('steps')
  qs.forEach((q:string,i:number)=>{
    const b=btn(String(i+1),()=>{step=i;draw()},false)
    b.title=q
    stepsEl.append(b)
    stepBtns.push(b)
  })
}

if(B)feature.innerHTML='<p id="cue"></p>'

function sync(){
  if(F)compare()
  if(P){
    const daysEl=el('days')
    if(state.date){
      const diff=(Date.parse(el('date').max)-Date.parse(state.date))/86400000
      const days=Number.isFinite(diff)?Math.max(1,Math.round(1+diff)):1
      daysEl.textContent='相伴第 '+days+' 天'
    }else{
      daysEl.textContent=''
    }
  }
  if(B)el('cue').textContent=groups[tab][0]+' · '+prompts[tab]
  if(Y){
    state.years[state.year]=state.answers
    stepBtns.forEach((b,i)=>{
      b.classList.toggle('on',!!state.answers[i].trim())
      b.setAttribute('aria-current',String(i===step))
    })
  }
  try{localStorage.setItem(kind+'-v1',JSON.stringify(state))}catch{$('header small').textContent='当前无法保存进度'}
  el('tag').textContent=rank()
  let n=state.items.length,j=state.answers.filter((x:string)=>x.trim()).length
  el('count').textContent=F?'已吃过 '+n+' / 100 道':Y?'已回答 '+j+' / 8 题':rank()
  el('make').disabled=Y?j<8:!n
}

function draw(){
  const box=el('editor')
  box.replaceChildren()
  if(Y){
    box.innerHTML='<h2>第 '+(step+1)+' 题　'+qs[step]+'</h2><p>'+hints[step]+'</p><textarea rows="3" maxlength="60" placeholder="写几个字也可以，最多 60 字"></textarea><div class="meta-row"><span>字数</span><span id="char-count" aria-live="polite">0 / 60</span></div><nav></nav><progress max="8"></progress>'
    let t=$('textarea')
    t.value=state.answers[step]
    const updateMeter=()=>{
      $('progress').value=state.answers.filter((x:string)=>x.trim()).length
      el('char-count').textContent=t.value.length+' / 60'
    }
    t.oninput=()=>{state.answers[step]=t.value;sync();updateMeter()}
    updateMeter()
    let prev=btn('上一题',()=>{step--;draw()})
    prev.disabled=!step
    $('nav').append(prev,btn(step===7?'检查回答':'下一题',()=>{
      if(step<7)step++
      else{
        let idx=state.answers.findIndex((x:string)=>!x.trim())
        if(idx<0)return report()
        step=idx
      }
      draw()
      $('textarea').focus()
    },true))
  }else{
    box.innerHTML='<nav></nav><div class="row" id="tools"></div><section style="margin-top:14px"></section>'
    const items:string[]=query?all.filter((x:string)=>x.includes(query)):groups[tab].slice(1)
    groups.forEach((g:string[],i:number)=>$('nav').append(btn(g[0],()=>{tab=i;query='';if(F)el('find').value='';draw()},!query&&i===tab)))
    const itemBtns:Array<{x:string,b:HTMLButtonElement}>=[]
    let toggleBtn:HTMLButtonElement|null=null
    const refreshGroupToggle=()=>{
      if(!toggleBtn)return
      const full=items.every(x=>state.items.includes(x))
      toggleBtn.textContent=full?'取消本组选择':'全选这'+items.length+'项'
    }
    if(!items.length){
      el('tools').textContent='没找到这道菜，换个关键词试试。'
    }else{
      toggleBtn=btn('',()=>{
        const full=items.every(x=>state.items.includes(x))
        state.items=full?state.items.filter(x=>!items.includes(x)):[...new Set([...state.items,...items])]
        itemBtns.forEach(({x,b})=>{
          const on=state.items.includes(x)
          b.classList.toggle('on',on)
          b.setAttribute('aria-pressed',String(on))
        })
        refreshGroupToggle()
        sync()
      })
      refreshGroupToggle()
      el('tools').append(toggleBtn)
    }
    for(let x of items){
      let on=state.items.includes(x)
      let b=btn(x,()=>{
        const nextOn=!state.items.includes(x)
        state.items=nextOn?[...state.items,x]:state.items.filter(v=>v!==x)
        b.classList.toggle('on',nextOn)
        b.setAttribute('aria-pressed',String(nextOn))
        refreshGroupToggle()
        sync()
      },on)
      b.setAttribute('aria-pressed',String(on))
      itemBtns.push({x,b})
      $('section').append(b)
    }
  }
  sync()
}

function download(url:string,name:string){
  let link=document.createElement('a')
  link.download=name
  link.href=url
  document.body.appendChild(link)
  link.click()
  link.remove()
}
function file(name:string,text:string){download('data:text/plain;charset=utf-8,'+encodeURIComponent(text),name)}

if(B){
  add('more','<details open><summary>一家人接着写</summary><p>选好年代记忆，写下故事并添加。把接力文件发给家人，家人用同一页面导入、补写，再发回合并。文件包含家庭名、选择和故事，请私下传递。</p><input id="author" maxlength="12" placeholder="讲述人"><textarea id="note" rows="3" maxlength="500" placeholder="那时候，家里第一台电视……"></textarea><div class="row"><button type="button" id="put">添加故事</button><button type="button" id="send">导出接力文件</button><label class="upload">合并文件<input hidden type=file id="read" accept=".json"></label></div><div id="notes"></div></details>')
  function applyMerge(obj:{name:string,items:string[],notes:string[]}){
    state.name ||= obj.name.slice(0,12)
    el('nick').value=state.name
    state.items=[...new Set([...state.items,...obj.items])]
    state.notes=[...new Set([...state.notes,...obj.notes])]
    notes()
    draw()
    notice('合并完成，重复内容已去除。')
  }
  function notes(){
    el('notes').replaceChildren()
    state.notes.forEach((x:string,i:number)=>{
      let row=document.createElement('div')
      row.className='note-item'
      let span=document.createElement('span')
      span.className='note-text'
      span.textContent=x
      let rm=btn('移除',()=>{
        const removed=state.notes.splice(i,1)[0]
        notes()
        notice('已移除这段故事。',[{
          label:'撤销',
          primary:true,
          fn:()=>{state.notes.splice(Math.min(i,state.notes.length),0,removed);notes()}
        }],8000)
      })
      row.append(span,rm)
      el('notes').append(row)
    })
    sync()
  }
  el('put').onclick=()=>{
    if(!el('note').value.trim()){
      notice('请先写一段故事再添加。')
      el('note').focus()
      return
    }
    state.notes=[...new Set([...state.notes,(el('author').value.trim()||'家人')+'说：'+el('note').value.trim()])]
    el('note').value=''
    notes()
    notice('已添加到家庭故事。')
  }
  el('send').onclick=()=>{
    file('家庭接力.json',JSON.stringify({format:'family1',name:state.name,items:state.items,notes:state.notes}))
    notice('已导出「家庭接力.json」，可私下发给家人继续接力。')
  }
  el('read').onchange=async (e:any)=>{
    const f=e.target.files?.[0]
    if(!f)return
    try{
      let obj=JSON.parse(await f.text())
      if(obj.format!=='family1'||typeof obj.name!=='string'||!Array.isArray(obj.items)||!Array.isArray(obj.notes)||!obj.items.every((x:any)=>all.includes(x))||!obj.notes.every((x:any)=>typeof x==='string'&&x.length<=520))throw Error()
      if(state.name&&obj.name&&state.name!==obj.name){
        notice('导入文件的家庭名是「'+obj.name+'」，与当前「'+state.name+'」不同，是否仍要合并？',[
          {label:'确认合并',primary:true,fn:()=>applyMerge(obj)},
          {label:'取消',fn:()=>notice('已取消合并。')}
        ],0)
        return
      }
      applyMerge(obj)
    }catch{
      notice('无法识别接力文件，请确认选择的是本页导出的 JSON 文件。')
    }finally{
      e.target.value=''
    }
  }
  notes()
}

draw()

const dlg:HTMLDialogElement=$('dialog')
dlg.addEventListener('click',(e:MouseEvent)=>{if(e.target===dlg)dlg.close()})
dlg.addEventListener('close',()=>{lastFocus?.focus?.();lastFocus=null})

function report(){
  lastFocus=document.activeElement as HTMLElement|null
  let out=document.createElement('canvas');out.width=1080;out.height=1440
  let g=out.getContext('2d')!,story=el('story')
  story.replaceChildren()
  el('dlg-status').textContent=''
  g.fillStyle=bg;g.fillRect(0,0,1080,1440)
  g.fillStyle=paper;g.fillRect(34,34,1012,520)
  function write(t:string,x:number,y:number,size:number,color=ink,w=940){
    g.fillStyle=color
    g.font='bold '+size+'px "PingFang SC","Microsoft YaHei",sans-serif'
    g.fillText(t,x,y,w)
  }
  function wrapLines(text:string,size:number,maxWidth:number,maxLines=2){
    g.font='bold '+size+'px "PingFang SC","Microsoft YaHei",sans-serif'
    const chars=[...text.replace(/\s+/g,' ').trim()]
    if(!chars.length)return ['']
    const lines:string[]=[]
    let idx=0
    for(let lineNo=0;lineNo<maxLines&&idx<chars.length;lineNo++){
      let line=''
      const isLast=lineNo===maxLines-1
      while(idx<chars.length){
        const next=line+chars[idx]
        if(g.measureText(next).width<=maxWidth){line=next;idx++}
        else{if(!line){line=chars[idx];idx++}break}
      }
      if(isLast&&idx<chars.length){
        while(line.length>1&&g.measureText(line+'…').width>maxWidth)line=line.slice(0,-1)
        line+='…'
      }
      lines.push(line)
    }
    return lines
  }
  write(Y?state.year+' · '+title:title,85,145,70,Y?'white':ink)
  write(rank(),85,245,48,Y?'white':ink,890)
  g.drawImage($('canvas'),490,251,520,290)
  write(F?state.items.length+' / 100':brand,85,430,F?80:44,Y?'white':ink,409)
  if(P&&state.date)write(el('days').textContent,85,500,34,a,400)
  if(F)write(el('mine').textContent,85,502,29,a,405)
  let pos=630
  if(photos.length){
    let w=940/photos.length
    photos.forEach((im,i)=>{
      let ratio=Math.max((w-10)/im.width,300/im.height),sw=(w-10)/ratio,sh=300/ratio
      g.drawImage(im,(im.width-sw)/2,(im.height-sh)/2,sw,sh,70+w*i,pos-35,w-10,300)
    })
    pos+=330
  }
  const showSaveHint=()=>{el('dlg-status').textContent='已请求保存；若未自动下载请长按上方预览图保存'}
  if(Y){
    let r=state.answers.map((x:string)=>x.trim())
    let body=state.year+'，我用「'+r[0]+'」记住这一年。\n\n最想重温的瞬间，是「'+r[1]+'」。说到这一年给我力量的人，我写下了「'+r[2]+'」。\n\n我的第一次尝试是「'+r[3]+'」。回望最难熬的那一关，我记得「'+r[4]+'」。那些小小的快乐也值得留下，比如「'+r[5]+'」。\n\n我想谢谢自己，'+r[6]+'。\n\n留给明年的话\n'+r[7]
    story.textContent=body+'\n'
    story.append(btn('保存文字报告',()=>{file(state.year+'年度总结.txt',body);showSaveHint()}))
    const hasPhoto=photos.length>0
    const labelSize=hasPhoto?24:30
    const bodySize=hasPhoto?30:38
    const lineH=hasPhoto?36:48
    const blockGap=hasPhoto?110:176
    const labels=['年度关键词','最想重温','小小的快乐','留给明年']
    ;[0,1,5,7].forEach((idx,k)=>{
      write(labels[k],75,pos,labelSize,a)
      const lines=wrapLines(r[idx],bodySize,930,2)
      lines.forEach((ln,li)=>write(ln,75,pos+(hasPhoto?36:48)+li*lineH,bodySize,ink,930))
      pos+=blockGap
    })
  }else{
    if(B&&state.notes.length){
      story.textContent=state.notes.join('\n\n')+'\n'
      story.append(btn('保存家庭故事',()=>{file('家庭故事.txt',rank()+'\n'+state.items.join('、')+'\n\n'+state.notes.join('\n\n'));showSaveHint()}))
    }
    let cols=F?5:3,rows=Math.ceil(state.items.length/cols),gap=Math.min(105,(1350-pos)/Math.max(1,rows-1))
    all.filter((x:string)=>state.items.includes(x)).forEach((x:string,i:number)=>write('• '+x,70+i%cols*950/cols,pos+Math.floor(i/cols)*gap,F?26:34,i%cols===0?a:ink,950/cols-12))
  }
  $('dialog img').src=out.toDataURL()
  el('save').onclick=()=>{download($('dialog img').src,title+'.png');showSaveHint()}
  dlg.showModal()
  dlg.scrollTop=0
}

el('make').onclick=report
el('back').onclick=()=>dlg.close()
