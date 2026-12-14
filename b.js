// Independent offline forms. Dates use UTC calendar arithmetic, never elapsed local hours.
(() => {
  const day = 86400000, now = new Date()
  const today = new Date(now - now.getTimezoneOffset()*60000).toISOString().slice(0,10)
  const date = s => {
    const t = Date.parse(s+'T00:00:00Z')
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s) || !Number.isFinite(t) || iso(t)!==s) throw Error('请检查日期 '+s)
    return t
  }
  function iso(t) { return new Date(t).toISOString().split('T')[0] }
  const num = (v, min=0,max=1e6) => {
    const n = Number(v)
    if (String(v).trim()==='' || !Number.isFinite(n) || n<min || n>max) throw Error('请填写 '+min+' 至 '+max+' 之间的数值')
    return n
  }
  const int = (v,min=1,max=9999) => {
    const n=num(v,min,max)
    if (!Number.isInteger(n)) throw Error('数量和天数请填整数')
    return n
  }
  const money = n => '¥'+(n/100).toFixed(2)
  const cent = v => {
    if (!/^\d+(\.\d{1,2})?$/.test(v)) throw Error('金额请填非负数，最多两位小数')
    return Math.round(num(v)*100)
  }
  const rows = (s,n) => s.split(/\r?\n/).filter(x=>x.trim()).map((x,i)=>{
    const a=x.trim().split(/[，,\s]+/)
    if(a.length!==n||a.includes('')) throw Error('第 '+(i+1)+' 行请填 '+n+' 项，用空格分隔')
    return a
  })
  const list = s => s.split(/[、,，\s]+/).filter(Boolean)
  function tool(id,title,tip,fields,action,calculate,opts={}) {
    register(id,root=>{
      const key='form-'+id, prev=opts.private?{}:read(key,{})
      root.innerHTML='<form class="no-print"><p class="muted">'+esc(tip)+'</p><div class="grid">'+fields.map(([k,label,value,type='text',optional=false])=>{
        const v=prev[k]??value
        const attr='name="'+k+'" '+(optional||type==='checkbox'?'':'required')
        if (type==='checkbox') return '<label><input type="checkbox" style="width:auto" '+attr+(v?' checked':'')+'> '+esc(label)+'</label>'
        return '<label '+(type==='area'?'style="grid-column:1/-1"':'')+'>'+esc(label)+
          (type==='area'?'<textarea rows="4" '+attr+'>'+esc(v)+'</textarea>':'<input type="'+type+'" '+attr+' value="'+esc(v)+'">')+'</label>'
      }).join('')+'</div><div class="actions"><button type="submit">'+esc(action)+'</button></div></form><section aria-live="polite"></section>'
      const form=root.querySelector('form'), box=root.querySelector('section')
      const at=k=>form.elements.namedItem(k)
      const values=()=>Object.fromEntries(fields.map(([k])=>[k,at(k).type==='checkbox'?at(k).checked:at(k).value.trim()]))
      const invalidate=()=>box.replaceChildren()
      form.oninput=invalidate
      if(opts.setup) opts.setup(form,at,invalidate)
      form.onsubmit=e=>{
        e.preventDefault()
        try {
          const v=values(), res=calculate(v), lines=Array.isArray(res)?res:res.lines
          const tasks=res.tasks||[]
          box.innerHTML='<div class="result"><strong>'+esc(title)+'</strong><div style="white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.9">'+esc(lines.join('\n'))+'</div>'+
            tasks.map(t=>'<label><input type="checkbox" style="width:auto"> '+esc(t)+'</label>').join('')+'</div><div class="actions no-print"><button type="button">下载图片</button><button class="secondary" type="button">打印</button></div>'
          const buttons=box.querySelectorAll('button')
          buttons[0].onclick=()=>poster(title,[...lines,...tasks.map((t,i)=>(box.querySelectorAll('input')[i].checked?'☑ ':'☐ ')+t)])
          buttons[1].onclick=()=>window.print()
          if(!opts.private)save(key,v)
        } catch(err) { box.innerHTML='<p class="result" role="alert">'+esc(err.message)+'</p>' }
      }
    })
  }
  tool(7,'30 天轮班表','按首班当天起循环，夜班归开始日。临时调班只覆盖当天，不改变循环。',[
    ['start','首班日期',today,'date'],['from','从哪天查看',today,'date'],['seq','循环班次（空格分隔，休息写「休」）','早 早 夜 夜 休 休'],['edits','调班（可选，每行如 2026-12-25 休）','','area',true]
  ],'生成班表',v=>{
    const t=date(v.start),from=date(v.from),seq=list(v.seq),edits=new Map(rows(v.edits,2).map(([d,s])=>[date(d),s]))
    if(!seq.length) throw Error('请填写循环班次')
    let rest=0
    const lines=Array.from({length:30},(_,i)=>{
      const d=from+i*day, s=edits.get(d)??seq[(((d-t)/day)%seq.length+seq.length)%seq.length]
      if(s.startsWith('休')) rest++
      return iso(d)+' 周'+'日一二三四五六'[new Date(d).getUTCDay()]+'  '+s+(edits.has(d)?'（调班）':'')
    })
    return ['休息 '+rest+' 天，出勤 '+(30-rest)+' 天',...lines]
  })
  tool(8,'工时核对单','每行依次填写日期、上班时间、下班时间、休息分钟和时薪。下班早于上班算次日，休息从末段扣除；不同费率请分行。',[
    ['data','班次（空格分隔）',today+' 09:00 18:00 60 25\n'+today+' 22:00 02:00 0 30','area'],['paid','已收金额（元）','200']
  ],'核对工时',v=>{
    const clock=s=>{if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(s))throw Error('时间请按 09:00 格式填写');return +s.slice(0,2)*60+Number(s.slice(3))}
    let sum=0,minutes=0
    const lines=[]
    for(const [d,a,b,rest,price] of rows(v.data,5)){
      const t=date(d),start=clock(a),end=clock(b),rate=cent(price)
      const m=(end-start+1440)%1440-int(rest,0,1439)
      if(m<=0)throw Error('请核对 '+d+' 的起止时间与休息时长')
      const first=Math.min(m,1440-start)
      for(const [dt,duration] of [[t,first],[t+day,m-first]])if(duration){
        const pay=Math.round(duration*rate/60)
        sum+=pay;minutes+=duration
        lines.push(iso(dt)+' · '+duration+' 分钟 × '+money(rate)+'/时 → '+money(pay))
      }
    }
    const paid=cent(v.paid)
    return [minutes+' 分钟 · 应收 '+money(sum)+' · 实收 '+money(paid),sum>=paid?'待收 '+money(sum-paid):'多收 '+money(paid-sum),...lines]
  })
  tool(9,'装修报价对照','每行填项目、单位、数量、单价（元）。只比较同名同单位项，面积项统一按目标面积计算，其他项用甲方数量。',[
    ['area','统一面积（㎡）','80'],['a','甲方报价','地板 ㎡ 80 150\n门 扇 3 1000\n灯 盏 5 100','area'],['b','乙方报价','地板 ㎡ 76 160\n门 套 3 900\n窗 扇 4 300','area']
  ],'对齐报价',v=>{
    function parse(s){
      const map=new Map()
      for(const [name,u,n,p] of rows(s,4)){
        if(map.has(name)) throw Error('重复项目请合并或改名：'+name)
        map.set(name,{u:['㎡','平米','平方米','m2','m²'].includes(u)?'㎡':u,n:num(n,0.001),p:cent(p)})
      }
      return map
    }
    const a=parse(v.a),b=parse(v.b),out=[]
    let diff=0,count=0
    for(const name of new Set([...a.keys(),...b.keys()])){
      const x=a.get(name),y=b.get(name)
      if(!x||!y){out.push(name+' · '+(!x?'甲':'乙')+'方缺项');continue}
      if(x.u!==y.u){out.push(name+' · 单位不同（'+x.u+' / '+y.u+'），不比价');continue}
      const n=x.u==='㎡'?num(v.area,0.001):x.n,pa=Math.round(n*x.p),pb=Math.round(n*y.p)
      diff+=pb-pa;count++
      out.push(name+' · 按 '+n+x.u+'，甲 '+money(pa)+' / 乙 '+money(pb)+'，差 '+money(pb-pa)+(x.n!==y.n?'（原数量 '+x.n+' / '+y.n+'）':''))
    }
    return [count?'可比 '+count+' 项，乙减甲 '+money(diff):'没有同单位可比项目',...out]
  })
  tool(10,'凑单支出比较','按单次满减计算，不参加商品只计入实付。凑单金额留空时自动取刚好达标的金额。',[
    ['goods','参与商品价格（空格分开）','68 19.9'],['other','不参与商品总额','10'],['threshold','满多少元','100'],['off','减多少元','20'],['extra','拟凑单金额（可选）','','text',true]
  ],'比较两种支出',v=>{
    const prices=list(v.goods)
    if(!prices.length)throw Error('请填写参与商品价格')
    const goods=prices.reduce((a,b)=>a+cent(b),0),other=cent(v.other),t=cent(v.threshold),off=cent(v.off)
    if(!t||off>t)throw Error('请检查满减门槛和优惠金额')
    const gap=Math.max(0,t-goods),extra=v.extra?cent(v.extra):gap
    const pay=n=>n+other-(n>=t?off:0)
    const a=pay(goods),b=pay(goods+extra)
    return [gap?'还差 '+money(gap)+' 达标':'已满足门槛','不凑 '+money(a)+' · 加购 '+money(extra)+' 后实付 '+money(b),a===b?'支出相同':a>b?'凑单少付 '+money(a-b):'凑单多花 '+money(b-a)]
  })
  tool(11,'开封日期贴','按自然日计，开封当天为第 1 天。仅作日期记录，请以包装说明为准。',[
    ['name','物品名称','咖啡豆'],['open','开封日',today,'date'],['days','开封后期限（天）','30'],['pack','包装标注截止日（可选）','','date',true]
  ],'生成标签',v=>{
    const d=date(v.open)+(int(v.days)-1)*day
    return [v.name,'开封日 '+v.open,'开封第 '+v.days+' 天（含当天） '+iso(d),'包装标注截止日 '+(v.pack||'未填写'),...(v.pack?['较早日期 '+iso(Math.min(date(v.pack),d))]:[])]
  })
  tool(12,'寄养交接卡','一行一项交接事项。联系方式默认不展示，本页内容不自动保存。',[
    ['pet','宠物昵称','小白'],['food','口粮与用量','早晚各一份'],['routine','日常作息','每天早晚出门'],['care','照护及交接事项','带好牵引绳\n交接食盆和玩具','area'],['contact','联系方式（可选）','','text',true],['show','在导出卡片中显示联系方式',false,'checkbox']
  ],'生成交接清单',v=>({lines:[v.pet,'口粮 · '+v.food,'作息 · '+v.routine,...(v.show&&v.contact?['联系 · '+v.contact]:[]),'交接事项'],tasks:v.care.split(/\n/).map(x=>x.trim()).filter(Boolean)}),{private:true})
  tool(13,'冰箱三餐计划','按现有食材匹配内置菜式。份量仅供备料参考，基础调料自备，食材状况和库存数量请自行核实。',[
    ['stock','现有食材（用空格或顿号分隔）','鸡蛋 番茄 米饭 面条 青菜','area'],['n','用餐人数','2']
  ],'搭配三餐',v=>{
    const stock=new Set(list(v.stock)),n=int(v.n,1,100)
    if(!stock.size)throw Error('请填写食材')
    const meals=[
      [['鸡蛋吐司',{鸡蛋:1,吐司:2}],['牛奶燕麦',{牛奶:200,燕麦:40}],['青菜蛋面',{青菜:80,鸡蛋:1,面条:100}],['白粥配蛋',{大米:50,鸡蛋:1}]],
      [['番茄炒蛋饭',{番茄:1,鸡蛋:2,米饭:150}],['青椒肉丝饭',{青椒:1,猪肉:100,米饭:150}],['青菜豆腐面',{青菜:100,豆腐:100,面条:100}],['土豆鸡肉饭',{土豆:1,鸡肉:100,米饭:150}]],
      [['青菜炒饭',{青菜:100,米饭:150}],['番茄汤面',{番茄:1,面条:100}],['豆腐青菜饭',{豆腐:100,青菜:100,米饭:150}],['土豆炖牛肉',{土豆:1,牛肉:120}],['蛋炒饭',{鸡蛋:1,米饭:150}]]
    ]
    const unit=k=>({牛奶:'毫升',鸡蛋:'个',番茄:'个',土豆:'个',青椒:'个',吐司:'片'}[k]||'克')
    const amount=([k,q])=>k+' '+q+unit(k)
    const missing=new Map()
    const out=meals.map((choices,i)=>{
      const score=([,items])=>Object.keys(items).reduce((a,k)=>a+(stock.has(k)?1:-3),0)
      const [dish,items]=choices.sort((a,b)=>score(b)-score(a))[0]
      const needs=Object.entries(items).map(([k,q])=>[k,q*n])
      for(const [k,q] of needs)if(!stock.has(k))missing.set(k,(missing.get(k)||0)+q)
      return ['早','午','晚'][i]+'餐 · '+dish+'\n'+needs.map(amount).join('、')
    })
    return [n+' 人份',...out,'缺料清单 · '+([...missing].map(amount).join('、')||'暂无缺项，请核实余量')]
  })
  tool(14,'错题重练纸','每行一题，以竖线 | 隔开题目和答案。导出前请删除姓名、学校等私人信息。',[
    ['data','题目 | 答案','16 × 8 = ? | 128\n一千米等于多少米？ | 1000 米','area'],['answers','显示并打印答案对照',false,'checkbox']
  ],'生成重练纸',v=>{
    const entries=v.data.split('\n').filter(x=>x.trim()).map((s,i)=>{
      const p=s.indexOf('|')
      if(p<1||!s.slice(0,p).trim()||!s.slice(p+1).trim())throw Error('第 '+(i+1)+' 题请按「题目 | 答案」填写')
      return [s.slice(0,p).trim(),s.slice(p+1).trim()]
    })
    return [...entries.flatMap(([q],i)=>[(i+1)+'. '+q,'答：__________________________','']),...(v.answers?['答案对照',...entries.map(([,a],i)=>(i+1)+'. '+a)]:[])]
  },{private:true})
  tool(15,'面试事例练习卡','按真实经历填写。可列出需要遮盖的单位名称；导出前请核对脱敏结果。',[
    ['job','应聘岗位','产品助理'],['hide','要隐藏的名称（顿号分隔）','','text',true],['s','情境 · 当时遇到什么情况？','','area'],['t','任务 · 你负责什么？','','area'],['a','行动 · 你具体采取了什么措施？','','area'],['r','结果 · 有哪些可验证的变化？','','area']
  ],'整理练习卡',v=>{
    const hide=v.hide.split(/[、,，\n]/).map(x=>x.trim()).filter(Boolean).sort((a,b)=>b.length-a.length)
    const clean=s=>hide.reduce((a,b)=>a.replaceAll(b,'某单位'),s)
    return [['岗位',v.job],['情境',v.s],['任务',v.t],['行动',v.a],['结果',v.r]].map(([t,s])=>t+' · '+clean(s))
  },{private:true})
  const count=s=>Array.from(s.replace(/[\s\p{P}]/gu,'')).length
  tool(16,'口播时长校准','先试读全文开头的一段，结束后可手调秒数和实际字数。默认每个数字、字母按一字算，标点和空白不计。',[
    ['text','完整文案','今天天气很好。我们沿着海岸线出发，经过三座小镇，终于看到了灯塔。','area'],['sample','试读段落','今天天气很好。','area'],['time','试读秒数（可手填）','3'],['pause','全文额外停顿（秒）','0'],['sampleCount','试读字数修正（可选）','','text',true],['total','全文字数修正（可选）','','text',true]
  ],'估算总时长',v=>{
    const sample=int(v.sampleCount||count(v.sample),1,1e6),total=int(v.total||count(v.text),1,1e6),sec=num(v.time,0.01)
    const estimate=Math.round(total*sec/sample+num(v.pause))
    return ['试读 '+sample+' 字 · '+(60*sample/sec).toFixed(1)+' 字/分钟','全文 '+total+' 字 · 约 '+Math.floor(estimate/60)+' 分 '+estimate%60+' 秒']
  },{private:true,setup(form,at,invalidate){
    const button=document.createElement('button')
    button.className='secondary';button.type='button';button.textContent='开始试读'
    const submit=form.querySelector('button')
    submit.before(button)
    let start
    button.onclick=()=>{
      invalidate()
      if(start===undefined){
        start=performance.now()
        button.textContent='结束试读并填入秒数'
        submit.disabled=true
      }else{
        at('time').value=((performance.now()-start)/1000).toFixed(2)
        start=undefined
        submit.disabled=false
        button.textContent='重新试读'
      }
    }
  }})
  tool(17,'婚宴桌号表','按人数从大到小试排，整组入座，不自动拆组。仅填写昵称；如有未安排项，可调整桌数、容量或手工拆组后重试。',[
    ['groups','每行填小组昵称和人数','同学 5\n同事 4\n亲友 6\n邻居 3','area'],['capacity','每桌座位','10'],['limit','可用桌数','2']
  ],'生成桌号表',v=>{
    const cap=int(v.capacity,1,1000),limit=int(v.limit,1,1000)
    const groups=rows(v.groups,2).map(([name,n])=>({name,n:int(n)})).sort((a,b)=>b.n-a.n)
    const tables=[],overflow=[]
    for(const g of groups){
      let table=tables.find(t=>t.n+g.n<=cap)
      if(!table&&g.n<=cap&&tables.length<limit){table={n:0,guests:[]};tables.push(table)}
      if(table){table.n+=g.n;table.guests.push(g.name+' '+g.n+'人')}
      else overflow.push(g)
    }
    return ['使用 '+tables.length+' / '+limit+' 桌 · 入座 '+tables.reduce((n,t)=>n+t.n,0)+' 人',...tables.map((t,i)=>'第 '+(i+1)+' 桌（'+t.n+'/'+cap+'）'+t.guests.join('、')),'未安排 '+overflow.reduce((n,g)=>n+g.n,0)+' 人',...overflow.map(g=>g.name+' '+g.n+' 人'+(g.n>cap?'（超过单桌容量）':''))]
  },{private:true})
  tool(18,'行李限重清单','限额按每人分别核对，不合并额度。物品每行填写旅客编号、托运或随身、物品、单件公斤数和数量。行李箱自重也要计入。',[
    ['n','出行人数','2'],['days','出行天数','4'],['checked','每人托运限额（kg）','20'],['carry','每人随身限额（kg）','7'],['data','旅客编号 类别 物品 公斤 数量','1 托运 行李箱 4 1\n1 托运 衣服 0.5 4\n2 随身 背包 1 1','area']
  ],'检查限重',v=>{
    const n=int(v.n,1,100),days=int(v.days)
    const grams=s=>Math.round(num(s,0,10000)*1000)
    const limits=[grams(v.checked),grams(v.carry)]
    const people=Array.from({length:n},()=>[0,0]),items=[]
    for(const [id,type,name,w,q] of rows(v.data,5)){
      const i=int(id,1,n)-1,kind=['托运','随身'].indexOf(type)
      if(kind<0)throw Error('类别请填托运或随身')
      const g=grams(w)*int(q)
      people[i][kind]+=g
      items.push(id+' 号 · '+type+' · '+name+' × '+q+' · '+g/1000+' kg')
    }
    return [n+' 人 · '+days+' 天',...people.flatMap((p,i)=>p.map((g,k)=>{
      const diff=limits[k]-g
      return (i+1)+' 号 '+['托运','随身'][k]+' '+g/1000+' / '+limits[k]/1000+' kg · '+(diff<0?'超重 ':'剩余 ')+Math.abs(diff)/1000+' kg'
    })),...items]
  })
})()
