/** F1 encodes 100 menu choices, five bits per character, plus a checksum. */
function mountDinnerMatch(){
  const alphabet='0123456789ABCDEFGHJKMNPQRSTVWXYZ'
  const checksum=(s:string)=>Array.from(s).reduce((n,x)=>(n*33+alphabet.indexOf(x))%1021,7).toString(36).toUpperCase().padStart(2,'0')
  function encode(selected:Set<string>){
    let body=''
    for(let i=0;i<100;i+=5){
      const n=all.slice(i,i+5).reduce((acc:number,dish:string)=>2*acc+Number(selected.has(dish)),0)
      body+=alphabet[n]
    }
    return 'F1-'+body.match(/.{5}/g)!.join('-')+'-'+checksum(body)
  }
  function decode(raw:string){
    const code=raw.toUpperCase().replace(/[\s-]/g,'')
    const body=code.slice(2,22)
    if(code.length!==24||!code.startsWith('F1')||Array.from(body).some(x=>!alphabet.includes(x))||code.slice(22)!==checksum(body))return null
    return new Set<string>(all.filter((_:string,i:number)=>alphabet.indexOf(body[Math.floor(i/5)])&(16>>(i%5))))
  }
  const panel=document.createElement('details')
  panel.id='dinner'
  panel.innerHTML=`<summary>找出我们都吃过的菜</summary>
  <p>菜单码可以还原你勾选的每一道菜。只想分享数量时，请用上面的口味码。</p>
  <label>我的菜单码<input readonly id="myMenu" style="width:100%;font-family:monospace;font-size:15px"></label>
  <div class="row" style="margin:10px 0"><button id="copyMenu">复制菜单码</button><small id="copied" role="status"></small></div>
  <label>朋友的菜单码<input id="theirMenu" style="width:100%" autocomplete="off" placeholder="粘贴 F1 开头的菜单码" maxlength="80"></label>
  <small>朋友的菜单只在本页比较，刷新后清除。</small>
  <div id="results" aria-live="polite"></div>`
  el('feature').append(panel)
  const mine=el('myMenu'),peer=el('theirMenu'),results=el('results')
  mine.onclick=()=>mine.select()
  let dirty=true
  function syncMenuCode(){
    const selected=new Set<string>(state.items)
    const current=encode(selected)
    if(current!==mine.value){mine.value=current;el('copied').textContent=''}
    return selected
  }
  el('copyMenu').onclick=async()=>{
    syncMenuCode()
    const value=mine.value
    try{
      await navigator.clipboard.writeText(value)
      el('copied').textContent=mine.value===value?'已复制':'菜单有变化，请重新复制'
    }catch{
      mine.focus();mine.select();el('copied').textContent='已选中，请手动复制'
    }
  }
  function refresh(){
    dirty=false
    const selected=syncMenuCode()
    results.replaceChildren()
    if(!peer.value.trim())return
    const other=decode(peer.value)
    if(!other){results.textContent='菜单码不完整或有误，请复制完整的 F1 菜单码。';return}
    const lists:string[][]=[[],[],[],[]]
    for(const dish of all)lists[(selected.has(dish)?0:2)+(other.has(dish)?0:1)].push(dish)
    const heading=document.createElement('h3')
    heading.textContent='都吃过 '+lists[0].length+' 道 · 合计尝过 '+(100-lists[3].length)+' 道'
    results.append(heading)
    let index=0
    if(lists[3].length){
      const suggestion=document.createElement('p')
      const show=()=>{suggestion.textContent='下次一起尝尝　'+lists[3][index]}
      show();results.append(suggestion)
      if(lists[3].length>1)results.append(btn('换一道',()=>{index=(index+1)%lists[3].length;show()}))
    }
    const poster=btn('预览双人海报',()=>pairPoster(poster,lists[0],lists[3][index]),true)
    poster.id='pair-poster'
    const tip=document.createElement('p')
    tip.textContent='海报只展示共同菜名和当前推荐，不显示菜单码或各自独有的菜。'
    results.append(poster,tip)
    lists.forEach((dishes,i)=>{
      if(!dishes.length)return
      const group=document.createElement('details'),label=document.createElement('summary'),names=document.createElement('p')
      label.textContent=['我们都吃过','只有我吃过','只有朋友吃过','一起去尝鲜'][i]+' · '+dishes.length
      names.textContent=dishes.join('、')
      group.open=i===0;group.append(label,names);results.append(group)
    })
    results.append(btn('清除朋友的菜单',()=>{peer.value='';refresh()}))
  }
  function markDirty(){
    dirty=true
    if(panel.open)refresh()
    else syncMenuCode()
  }
  panel.addEventListener('toggle',()=>{if(panel.open&&dirty)refresh()})
  peer.oninput=()=>{if(panel.open)refresh();else dirty=true}
  onSync(markDirty)
  markDirty()
}
mountDinnerMatch()

function pairPoster(trigger:HTMLElement,shared:string[],next?:string){
  const canvas=document.createElement('canvas')
  canvas.width=1080
  canvas.height=1440
  const ctx=canvas.getContext('2d') as CanvasRenderingContext2D
  const red='#a33520',cream='#fff5de',dark='#37231c'
  function label(text:string,x:number,y:number,size:number,color=dark,width=880){
    ctx.fillStyle=color
    ctx.font='bold '+size+'px "Microsoft Yahei", sans-serif'
    ctx.fillText(text,x,y,width)
  }
  ctx.fillStyle=red
  ctx.fillRect(0,0,1080,1440)
  ctx.fillStyle=cream
  ctx.fillRect(46,46,988,1348)
  for(let i=0;i<27;i++){
    ctx.fillStyle=red
    for(const y of [46,1394]){
      ctx.beginPath()
      ctx.arc(72+36*i,y,10,0,2*Math.PI)
      ctx.fill()
    }
  }
  label('风味收集社    /    双人菜单',98,134,31,red)
  label('我们都吃过',96,252,75)
  label(shared.length+' 道',96,390,108,red,516)
  if(coverImg){
    ctx.save()
    ctx.beginPath()
    ctx.arc(808,263,151,0,2*Math.PI)
    ctx.clip()
    drawCoverSlice(ctx,coverImg,657,112,302,302)
    ctx.restore()
  }
  ctx.strokeStyle=red
  ctx.lineWidth=3
  ctx.setLineDash([10,9])
  for(const y of [455,1165]){
    ctx.beginPath()
    ctx.moveTo(95,y)
    ctx.lineTo(985,y)
    ctx.stroke()
  }
  if(!shared.length){
    label('第一道共同的味道，',105,755,56)
    label('等我们一起去发现。',105,840,56)
  }else{
    const cols=shared.length<=8?1:shared.length<=24?2:shared.length<=48?3:5
    const rows=Math.ceil(shared.length/cols)
    const gap=Math.min(80,640/rows)
    const size=[0,48,38,31,0,24][cols]
    shared.forEach((dish,i)=>label(dish,100+i%cols*(888/cols),
      810+(Math.floor(i/cols)-(rows-1)/2)*gap+size*.35,size,i%2?dark:red,888/cols-14))
  }
  label(next?'下次一起尝尝':'百味收集纪念',100,1240,30,red)
  label(next||(shared.length===100?'我们都尝过了这 100 道！':'我们合起来尝遍了 100 道！'),98,1340,61)
  const url=canvas.toDataURL('image/png')
  lastTrigger=trigger
  el('story').replaceChildren()
  el('dlg-status').textContent=''
  $('dialog img').src=url
  el('save').onclick=()=>{
    download(url,'双人菜单海报.png')
    el('dlg-status').textContent='已请求保存双人海报。'
  }
  dlg.showModal()
  dlg.scrollTop=0
}
