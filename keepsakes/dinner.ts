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
  el('copyMenu').onclick=async()=>{
    const value=mine.value
    try{
      await navigator.clipboard.writeText(value)
      el('copied').textContent=mine.value===value?'已复制':'菜单有变化，请重新复制'
    }catch{
      mine.focus();mine.select();el('copied').textContent='已选中，请手动复制'
    }
  }
  function refresh(){
    const selected=new Set<string>(state.items)
    const current=encode(selected)
    if(current!==mine.value){mine.value=current;el('copied').textContent=''}
    results.replaceChildren()
    if(!peer.value.trim())return
    const other=decode(peer.value)
    if(!other){results.textContent='菜单码不完整或有误，请复制完整的 F1 菜单码。';return}
    const lists:string[][]=[[],[],[],[]]
    for(const dish of all)lists[(selected.has(dish)?0:2)+(other.has(dish)?0:1)].push(dish)
    const heading=document.createElement('h3')
    heading.textContent='都吃过 '+lists[0].length+' 道 · 合计尝过 '+(100-lists[3].length)+' 道'
    results.append(heading)
    if(lists[3].length){
      const suggestion=document.createElement('p')
      let index=0
      const show=()=>{suggestion.textContent='下次一起尝尝　'+lists[3][index]}
      show();results.append(suggestion)
      if(lists[3].length>1)results.append(btn('换一道',()=>{index=(index+1)%lists[3].length;show()}))
    }
    lists.forEach((dishes,i)=>{
      if(!dishes.length)return
      const group=document.createElement('details'),label=document.createElement('summary'),names=document.createElement('p')
      label.textContent=['我们都吃过','只有我吃过','只有朋友吃过','一起去尝鲜'][i]+' · '+dishes.length
      names.textContent=dishes.join('、')
      group.open=i===0;group.append(label,names);results.append(group)
    })
    results.append(btn('清除朋友的菜单',()=>{peer.value='';refresh()}))
  }
  peer.oninput=refresh
  new MutationObserver(refresh).observe(el('profile'),{childList:true})
  refresh()
}
mountDinnerMatch()
