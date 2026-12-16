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
  const offset=n=>iso(date(today)+n*day)
  // Examples run through the same calculators, but never use the draft as input.
  const examples={
  // @include 7
    7:[
      ['做二休二',{seq:'白 夜 休 休',length:'28'}],
      ['早中晚三班轮转',{seq:'早 早 中 中 夜 夜 休 休',length:'32'}],
      ['周末双休与临时换班',{start:iso(date(today)-((new Date(date(today)).getUTCDay()+6)%7)*day),seq:'白 白 白 白 白 休 休',edits:offset(3)+' 休\n'+offset(5)+' 中',length:'14'}]
    ],
  // @include 8
    8:[
      ['咖啡店早晚班',{data:offset(-2)+' 07:30 12:30 15 24\n'+offset(-1)+' 14:00 21:30 30 26\n'+today+' 08:00 12:00 0 24',paid:'200'}],
      ['展会搭建跨夜结算',{data:offset(-1)+' 18:00 22:00 30 32\n'+offset(-1)+' 22:00 02:30 0 42\n'+today+' 10:00 14:00 0 32',paid:'0'}],
      ['家政上门按次核薪',{data:offset(-7)+' 09:00 12:00 0 55\n'+offset(-3)+' 14:30 17:00 0 55\n'+today+' 08:30 11:30 0 60',paid:'500'}]
    ],
  // @include 9
    9:[
      ['旧房墙面翻新',{area:'126',a:'铲墙 平米 120 10\n底漆 ㎡ 120 9\n面漆 ㎡ 120 26\n成品保护 项 1 300',b:'铲墙 m2 126 8\n底漆 ㎡ 126 12\n面漆 ㎡ 126 23\n清运 车 2 160'}],
      ['厨房橱柜与五金',{area:'6',a:'地柜 米 4.2 980\n吊柜 米 2 610\n拉篮 套 2 280\n台面 米 4.2 520',b:'地柜 米 4 1050\n吊柜 米 2.2 590\n拉篮 个 2 260\n台面 米 4 480'}],
      ['客厅地板铺装',{area:'32',a:'地板 ㎡ 34 169\n地垫 ㎡ 34 8\n踢脚线 米 23 22\n收边条 根 3 35',b:'地板 平方米 33 158\n地垫 ㎡ 33 12\n踢脚线 米 24 25\n安装费 项 1 300'}]
    ],
  // @include 10
    10:[
      ['超市生鲜满百减十五',{goods:'39.9 27.8 23',other:'5',threshold:'100',off:'15',extra:'9.9'}],
      ['文具加购仍差门槛',{goods:'18.5 9.9',other:'0',threshold:'50',off:'8',extra:'12'}],
      ['服饰已达标',{goods:'129 179',other:'12',threshold:'300',off:'40',extra:'29'}]
    ],
  // @include 11
    11:[
      ['手作颜料分装标签',{name:'水粉颜料 · 湖蓝 01',open:offset(-5),days:'30',pack:offset(15)}],
      ['冲印工作室批次贴',{name:'样片盒 · B 批',open:offset(-6),days:'7'}],
      ['手帐胶水期限核对',{name:'拼贴胶 · 透明款',open:offset(-32),days:'30',pack:offset(100)}]
    ],
  // @include 12
    12:[
      ['猫咪上门照看',{pet:'布丁',start:today,end:offset(3),food:'按分装袋早晚各一袋，清洗碗后换水',routine:'晚间陪玩十五分钟，离开前核对门窗',care:'核对备用钥匙\n确认猫咪所在位置\n清理猫砂盆并补砂\n拍照反馈进食和饮水情况\n确认门窗关闭并归还钥匙'}],
      ['小狗周末寄养',{pet:'年糕',start:today,end:offset(2),food:'两天份口粮已按餐编号，零食单独收好',routine:'早晚各散步一次，出门前检查胸背扣',care:'核对牵引绳和胸背\n交接便袋、水壶与睡垫\n确认散步路线和接回时间\n接回时核对剩余用品'}],
      ['半天临时托管',{pet:'栗子',start:today,end:today,food:'携带平时使用的水碗和分装口粮',routine:'下午三点接回，午间安静休息',care:'登记接回人昵称\n核对随身包和玩具数量\n确认可联系的备用联系人\n接回前清点随身物品'}]
    ],
  // @include 13
    13:[
      ['一人早餐剩料',{stock:'鸡蛋 吐司 青菜 米饭 土豆 牛肉 番茄',n:'1'}],
      ['双人素食备餐',{stock:'大米 鸡蛋 青菜 豆腐 面条 米饭',n:'2'}],
      ['四口之家清库存',{stock:'牛奶 燕麦 青椒 猪肉 米饭 番茄 面条 香菇',n:'4'}]
    ],
  // @include 14
    14:[
      ['分数与百分数',{data:'把 3/8 写成小数 | 0.375\n80 的 15% 是多少？ | 12\n一件商品打八折后售 96 元，原价多少？ | 120 元\n2/3 加 1/6 等于多少？ | 5/6',space:'2'}],
      ['英语动词过去式',{data:'She ___ (go) home yesterday. | went\nWe ___ (buy) some bread. | bought\nHe ___ (write) a letter last night. | wrote\nI ___ (take) the bus yesterday. | took',space:'1'}],
      ['几何应用题选练',{data:'长方形长 8 厘米、宽 5 厘米，周长是多少？ | 26 厘米\n三角形底 12 厘米、高 7 厘米，面积是多少？ | 42 平方厘米\n正方形面积为 81 平方厘米，边长是多少？ | 9 厘米',space:'3',pick:'1 3'}]
    ],
  // @include 15
    15:[
      ['产品助理 · 需求复盘',{job:'产品助理（模拟练习）',s:'星河工作室收到多名用户反馈，找不到导出入口。',t:'确认用户在哪一步停下，并提出一项可验证的改动。',a:'我复看操作记录，把入口前移到结果页，邀请原反馈者复测。',r:'复测记录显示，参与者可以在结果页直接找到导出按钮。',hide:'星河工作室'}],
      ['门店运营 · 高峰交接',{job:'门店运营（模拟练习）',s:'周末换班时反复出现订单漏交接。',t:'我负责梳理高峰期的订单流转。',a:'我把待取、已取和异常单分栏，安排交班双方共同核对。',r:'次周交班表保留了每一笔异常单的跟进人和处理时间。'}],
      ['前端开发 · 兼容排查',{job:'前端开发（模拟练习）',s:'窄屏设备上表单提交按钮被遮挡。',t:'复现问题并补齐回归检查。',a:'我对比不同宽度截图，定位固定宽度容器，改用换行布局并增加浏览器测试。',r:'复测截图中按钮完整可见，自动化脚本也能完成提交。'}]
    ],
  // @include 16
    16:[
      ['15 秒开场',{text:'下班回家，冰箱里还剩什么？把手边的食材填进清单，选好人数，就能看到明天三餐的搭配和要补的菜。',sample:'下班回家，冰箱里还剩什么？',time:'3',pause:'1',target:'15'}],
      ['30 秒活动预告',{text:'周六下午，带一张喜欢的照片来旧物小集。我们准备了彩纸、剪刀和印章，陪你把照片做成一张手写明信片。现场还可以交换故事，给明年的自己写封信。两点开始，记得提前十分钟到场。',sample:'周六下午，带一张喜欢的照片来旧物小集。',time:'5',pause:'3',target:'30'}],
      ['10 秒闭幕提醒',{text:'感谢今天的陪伴。离场前，请带好随身物品，别忘了取走刚做好的小卡。',sample:'感谢今天的陪伴。',time:'2',pause:'2',target:'10'}]
    ],
  // @include 17
    17:[
      ['家宴两桌',{groups:'长辈 5\n表亲 5\n堂亲 4\n邻里 4',capacity:'10',limit:'2'}],
      ['草坪婚礼八人桌',{groups:'新郎亲友 6\n新娘亲友 6\n大学同学 4\n同事 4\n摄影团队 2\n伴郎伴娘 2',capacity:'8',limit:'3'}],
      ['临时加宾复排',{groups:'家人 8\n同学 7\n同事 6\n邻居 3\n临时来宾 2',capacity:'8',limit:'3'}]
    ],
  // @include 18
    18:[
      ['两天轻装出差',{n:'1',days:'2',checked:'0',carry:'7',data:'1 随身 背包 0.85 1\n1 随身 笔记本电脑 1.45 1\n1 随身 衬衫 0.25 2\n1 随身 洗漱包 0.35 1\n1 随身 文件夹 0.4 1'}],
      ['双人海边五日',{n:'2',days:'5',checked:'20',carry:'5',data:'1 托运 行李箱 3.9 1\n1 托运 衣物 0.45 6\n1 随身 背包 1.1 1\n2 托运 行李箱 3.5 1\n2 托运 沙滩巾 0.42 2\n2 随身 摄影包 3.2 1'}],
      ['返程伴手礼超重核对',{n:'1',days:'7',checked:'15',carry:'5',data:'1 托运 行李箱 4.2 1\n1 托运 换洗衣物 5.5 1\n1 托运 伴手礼 0.95 6\n1 随身 背包 2.1 1'}]
    ]
  // @include all
  }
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
      root.classList.add('workspace')
      document.getElementById('detail').classList.add('wide-detail')
      const exampleTitle=document.createElement('h2')
      exampleTitle.textContent='填写内容'
      form.prepend(exampleTitle)
      box.className='work-output'
      box.tabIndex=-1
      box.setAttribute('aria-label','生成结果')
      const hint=document.createElement('aside')
      hint.className='work-hint no-print'
      hint.innerHTML='<strong>生成结果</strong><p>核对输入后，点击「'+esc(action)+'」查看结果。</p><small></small>'
      hint.querySelector('small').textContent=opts.private?'本页不自动保存输入。':'生成后默认将输入保存到'+storageLabel(key)+'。'
      box.after(hint)
      const at=k=>form.elements.namedItem(k)
      const values=()=>Object.fromEntries(fields.map(([k])=>[k,at(k).type==='checkbox'?at(k).checked:at(k).value.trim()]))
      const documents=new WeakMap()
      const printResult=printable(root,()=>documents.get(box.querySelector('.result'))?.()||[])
      const invalidate=()=>box.replaceChildren()
      form.oninput=invalidate
      if(opts.setup) opts.setup(form,at,invalidate)
      const demos=examples[id]
      const panel=document.createElement('div')
      panel.className='no-print sample-bar'
      panel.innerHTML='<label>场景模板<select><option value="">选一个场景，先看示例结果</option>'+
        demos.map(([name],i)=>'<option value="'+i+'">'+esc(name)+'</option>').join('')+
        '</select></label><div hidden><p class="muted">示例数据仅供练习。预览不会修改下方内容。</p>'+
        '<div class="result" style="white-space:pre-wrap;overflow-wrap:anywhere;max-height:14rem;overflow:auto" tabindex="0" aria-live="polite"></div>'+
        '<div class="actions"><button type="button" class="secondary">填入这份模板</button></div></div>'+
        '<button type="button" class="secondary" hidden>恢复填入前的内容</button>'
      form.before(panel)
      const picker=panel.querySelector('select'),preview=panel.querySelector('div')
      const [apply,undo]=panel.querySelectorAll('button')
      const shortcuts=document.createElement('div')
      shortcuts.className='sample-picks'
      const close=document.createElement('button')
      close.type='button';close.className='secondary';close.textContent='关闭预览'
      close.onclick=()=>{const target=shortcuts.children[+picker.value];cancelPreview();(picker.offsetWidth?picker:target).focus()}
      apply.after(close)
      demos.forEach(([name],i)=>{
        const b=document.createElement('button')
        b.type='button';b.textContent=name;b.setAttribute('aria-pressed','false')
        b.onclick=()=>{picker.value=picker.value===String(i)?'':String(i);picker.onchange()}
        shortcuts.append(b)
      })
      panel.querySelector('label').after(shortcuts)
      const cancelPreview=()=>{
        picker.value='';preview.hidden=true
        for(const b of shortcuts.children)b.setAttribute('aria-pressed','false')
      }
      const defaults=Object.fromEntries(fields.map(([k,,v])=>[k,v]))
      let draft,example
      picker.onchange=()=>{
        Array.from(shortcuts.children).forEach((b,i)=>b.setAttribute('aria-pressed',String(picker.value===String(i))))
        preview.hidden=picker.value===''
        if(preview.hidden)return
        example={...defaults,...demos[+picker.value][1]}
        const result=calculate(example),lines=Array.isArray(result)?result:result.lines
        const output=preview.querySelector('.result')
        output.textContent=[...lines,...(result.tasks||[]).map(x=>'☐ '+x)].join('\n')
        output.scrollTop=0
      }
      const fill=data=>{
        for(const [key,v] of Object.entries(data)){
          const input=at(key)
          if(input.type==='checkbox')input.checked=v
          else input.value=v
        }
        cancelPreview()
        invalidate()
      }
      // Keep an exact in-memory snapshot, including whitespace and checked tasks.
      const snapshot=()=>Object.fromEntries(fields.map(([k])=>[k,at(k).type==='checkbox'?at(k).checked:at(k).value]))
      const trialActive=()=>form.querySelector('button[type=submit]').disabled
      apply.onclick=()=>{
        if(trialActive())return alert('请先结束当前试读')
        if(!confirm(draft?'替换正在编辑的模板？模板上的修改将丢失，仍可恢复最初输入。':'用示例替换本页表单？可在离开本页前恢复刚才的内容。'))return
        draft??={fields:snapshot(),result:[...box.childNodes]}
        const activeExample=demos[+picker.value][0]
        fill(example)
        exampleTitle.textContent='试用 · '+activeExample
        hint.querySelector('small').textContent='原输入已暂存，离开本页后无法恢复。'
        undo.hidden=false
      }
      undo.onclick=()=>{
        if(trialActive())return alert('请先结束当前试读')
        if(!confirm('恢复填入模板前的内容？模板上的修改将被替换。'))return
        fill(draft.fields)
        box.replaceChildren(...draft.result)
        draft=null
        exampleTitle.textContent='填写内容'
        hint.querySelector('small').textContent=opts.private?'本页不自动保存输入。':'生成后默认将输入保存到'+storageLabel(key)+'。'
        undo.hidden=true
      }
      form.onsubmit=e=>{
        e.preventDefault()
        try {
          const v=values()
          for(const [k,label,,type,optional] of fields){
            if(type!=='checkbox'&&!optional&&!v[k])throw Error('请填写'+label)
          }
          const res=calculate(v), lines=Array.isArray(res)?res:res.lines
          const tasks=res.tasks||[]
          box.innerHTML='<div class="result"><strong>'+esc(title)+'</strong><div style="white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.9">'+esc(lines.join('\n'))+'</div>'+
            tasks.map(t=>'<label><input type="checkbox" style="width:auto"> '+esc(t)+'</label>').join('')+'</div><div class="actions no-print"><button type="button">下载图片</button><button class="secondary" type="button">打印</button></div>'
          const buttons=box.querySelectorAll('button')
          if(res.calendarView)res.calendarView(box.querySelector('.result'),documents)
          if(id===14&&v.answers){
            buttons[0].textContent='下载练习图'
            const answers=document.createElement('button')
            answers.className='secondary';answers.textContent='单独下载答案图'
            answers.onclick=()=>poster('错题答案对照',res.pages.at(-1).blocks,{kind:'study'})
            buttons[0].after(answers)
          }
          buttons[0].onclick=()=>{
            const rows=[...lines,...tasks.map((t,i)=>(box.querySelectorAll('input')[i].checked?'☑ ':'☐ ')+t)]
            if(res.artwork){
              const art=res.artwork([...box.querySelectorAll('input')].map(el=>el.checked))
              return poster(art.title,[],art)
            }
            const exercises=res.pages?.filter(p=>p.title!=='答案对照')
            poster(title,rows,{kind:[14,15,16].includes(id)?'study':'note',sections:exercises?.map(p=>({
              title:p.title===title?'姓名　_______________　　 日期　_______________':p.title,
              rows:p.blocks.map(b=>Array.isArray(b)?b.join('\n').trimEnd():b)
            }))||[{rows}]})
          }
          const print=()=>res.pages||[{title,blocks:[...lines,...tasks.map((t,i)=>(box.querySelectorAll('input')[i].checked?'☑ ':'☐ ')+t)]}]
          documents.set(box.querySelector('.result'),print)
          buttons[1].onclick=printResult
          if(res.download){
            const file=document.createElement('button')
            file.type='button';file.className='secondary';file.textContent=res.download.label
            file.onclick=()=>res.download.run()
            box.querySelector('.actions').append(file)
          }
          if(!opts.private){
            if(!draft)save(key,v)
            else{
              const keep=document.createElement('button')
              keep.type='button';keep.className='secondary'
              keep.textContent='将本次输入保存到'+storageLabel(key)
              keep.onclick=()=>{
                if(confirm('覆盖'+storageLabel(key)+'保存的上一次输入？')&&save(key,v)){
                  keep.disabled=true
                  keep.textContent='已保存到'+storageLabel(key)
                }
              }
              box.querySelector('.actions').append(keep)
            }
          }
          const edit=document.createElement('button')
          edit.type='button';edit.className='secondary no-print back-edit';edit.textContent='↑ 返回修改'
          edit.onclick=()=>{form.scrollIntoView({block:'start'});form.querySelector('input,textarea,select').focus({preventScroll:true})}
          box.querySelector('.actions').append(edit)
        } catch(err) { box.innerHTML='<p class="result" role="alert">'+esc(err.message)+'</p>' }
        cancelPreview()
        if(box.getBoundingClientRect().top>innerHeight*.6||box.getBoundingClientRect().top<0){
          box.focus({preventScroll:true});box.scrollIntoView({block:'start'})
        }
      }
    })
  }
  // @include 7
  tool(7,'轮班休息表','按首班当天起循环，夜班归开始日。临时调班只覆盖当天，不改变循环。',[
    ['length','查看天数（1 至 90）','30'],
    ['start','首班日期',today,'date'],['from','从哪天查看',today,'date'],['seq','循环班次（空格分隔，休息写「休」）','早 早 夜 夜 休 休'],['edits','调班（可选，每行如 2026-12-25 休）','','area',true]
  ],'生成班表',v=>{
    const t=date(v.start),from=date(v.from),seq=list(v.seq),edits=new Map(),length=int(v.length,1,90)
    for(const [d,s] of rows(v.edits,2)){
      if(edits.has(date(d)))throw Error(d+' 有多条调班记录，请保留一条')
      edits.set(date(d),s)
    }
    if(!seq.length) throw Error('请填写循环班次')
    if(iso(from+length*day).length!==10)throw Error('请缩短日期范围，结束日期超出日历支持范围。')
    let rest=0,streak=0,longest=0,first=0
    const days=[],counts=new Map()
    const lines=Array.from({length},(_,i)=>{
      const d=from+i*day, s=edits.get(d)??seq[(((d-t)/day)%seq.length+seq.length)%seq.length]
      days.push([d,s])
      counts.set(s,(counts.get(s)||0)+1)
      if(s.startsWith('休')){
        rest++;streak++
        if(streak>longest){longest=streak;first=d-(streak-1)*day}
      } else streak=0
      return iso(d)+' 周'+'日一二三四五六'[new Date(d).getUTCDay()]+'  '+s+(edits.has(d)?'（调班）':'')
    })
    const outside=[...edits.keys()].filter(d=>d<from||d>=from+length*day).length
    const summary=['休息 '+rest+' 天，出勤 '+(length-rest)+' 天',
      [...counts].map(([s,n])=>s+' '+n+' 天').join(' · '),
      ...(outside?[outside+' 条调班在查看区间外，未计入本次排班。']:[]),
      ...(rest?['区间内最长连休 '+longest+' 天 · '+iso(first)+' 至 '+iso(first+(longest-1)*day)]:[])]
    function artwork(){
      const months=new Map(),legend=new Map()
      for(const [d,s] of days){
        const name=iso(d).slice(0,7)
        if(!months.has(name))months.set(name,{name,days:[],offset:(new Date(d).getUTCDay()+6)%7})
        if(Array.from(s).length>3&&!legend.has(s))legend.set(s,'#'+(legend.size+1))
        months.get(name).days.push({date:iso(d).slice(8),name:legend.get(s)||s,edited:edits.has(d)})
      }
      return {kind:'shifts',title:'我的轮班表',summary:summary[0],calendar:[...months.values()],
        sections:[{title:'班次说明',rows:[...legend].map(([name,key])=>key+'　'+name)},{title:'区间统计',rows:summary.slice(1)}]}
    }
    function calendarView(root,documents){
      const panel=document.createElement('section'),details=root.querySelector('div')
      panel.className='no-print'
      panel.innerHTML=`<style>
      .shift-grid{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px;margin:8px 0 12px}
      .shift-grid>*{text-align:center;font:13px/1.6 system-ui;min-width:0}
      .shift-grid button{background:#f1eee6;color:#4c4136;padding:4px 0;min-height:54px;border-radius:7px;border:1px solid transparent;font-size:13px;width:100%}
      .shift-grid button b{display:block;font-size:15px}
      .shift-grid button i{display:block;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-style:normal}
      .shift-grid .rest{background:#d9efe3;color:#10543f}
      .shift-grid .night{background:#283953;color:#fff}
      .shift-grid button[aria-pressed=true]{border-color:#a44d24;box-shadow:inset 0 0 0 1px #a44d24}
      .shift-grid .edited{border-bottom:3px solid #ce773b}
      .shift-grid .silent{color:#807f7b;background:#faf9f6}
      .shift-view{margin:12px 0}
      .shift-view button{margin:4px 4px 4px 0}
      .shift-view [aria-pressed=true]{background:#185849;color:white}
      .shift-picked{font-size:14px;min-height:24px;overflow-wrap:anywhere}
      </style><div class="shift-view"><button type="button" aria-pressed="true">完整班表</button><button type="button" class="secondary" aria-pressed="false">只看休息日</button></div>
      <div data-calendar></div><p class="shift-picked" role="status"></p>
      <div style="display:flex;flex-wrap:wrap;gap:6px"><button type="button" class="secondary" data-rest-image>保存休息日图</button><button type="button" class="secondary" data-rest-file>休息日历 (.ics)</button></div>
      <small>以上只导出休息日。切回完整班表可下载全部班次。</small>`
      details.before(panel)
      const [full,only]=panel.querySelectorAll('.shift-view button'),calendar=panel.querySelector('[data-calendar]'),picked=panel.querySelector('.shift-picked')
      const off=days.filter(([,s])=>s.startsWith('休'))
      function draw(privateView){
        details.hidden=privateView
        const actions=root.nextElementSibling
        actions.querySelectorAll('button').forEach((b,i)=>{if(i!==1)b.hidden=privateView})
        if(privateView)documents.set(root,()=>[{title:'我的休息日',blocks:off.length?off.map(([d])=>iso(d)+' 休息日'):['区间内没有休息日']}])
        else documents.set(root,()=>[{title:'轮班休息表',blocks:[...summary,...lines]}])
        full.setAttribute('aria-pressed',String(!privateView));only.setAttribute('aria-pressed',String(privateView))
        picked.textContent=privateView?(off.length?'绿色为休息日，其他日期不显示班次。':'这段时间没有休息日。'):'点日期查看完整班次，橙色底线表示调班。'
        calendar.replaceChildren()
        let last='',grid
        for(const [d,s] of days){
          const date=iso(d),name=date.slice(0,7),isRest=s.startsWith('休')
          if(last!==name){
            const heading=document.createElement('h3')
            heading.textContent=name+' · 休 '+off.filter(([v])=>iso(v).startsWith(name)).length+' 天'
            grid=document.createElement('div');grid.className='shift-grid'
            for(const wd of '一二三四五六日'){const h=document.createElement('span');h.textContent=wd;grid.append(h)}
            calendar.append(heading,grid);last=name
          }
          const b=document.createElement('button'),weekday=new Date(d).getUTCDay()
          const label=privateView?(isRest?'休':''):s
          b.type='button';b.className=(isRest?'rest':privateView?'silent':s.includes('夜')?'night':'')+(!privateView&&edits.has(d)?' edited':'')
          b.setAttribute('aria-pressed','false')
          b.setAttribute('aria-label',date+' 周'+'日一二三四五六'[weekday]+' '+label+(!privateView&&edits.has(d)?'（调班）':''))
          b.style.gridColumn=String(weekday||7)
          b.innerHTML='<b>'+Number(date.slice(-2))+'</b><i>'+esc(label)+'</i>'
          b.onclick=()=>{
            calendar.querySelector('[aria-pressed=true]')?.setAttribute('aria-pressed','false')
            b.setAttribute('aria-pressed','true');picked.textContent=b.getAttribute('aria-label')
          }
          grid.append(b)
        }
      }
      full.onclick=()=>draw(false);only.onclick=()=>draw(true);draw(false)
      const image=panel.querySelector('[data-rest-image]'),file=panel.querySelector('[data-rest-file]')
      image.disabled=file.disabled=!off.length
      file.onclick=()=>downloadCalendar(true)
      image.onclick=()=>{
        const months=artwork().calendar
        let i=0
        for(const month of months)for(const cell of month.days){
          cell.name=days[i++][1].startsWith('休')?'休':''
          cell.edited=false
        }
        poster('我的休息日',[],{kind:'shifts',restOnly:true,summary:iso(from)+' 至 '+iso(from+(length-1)*day)+' · 休 '+rest+' 天',calendar:months,sections:[]})
      }
    }
    function downloadCalendar(restOnly){

      const compact=d=>iso(d).replaceAll('-','')
      const stamp=new Date().toISOString().replace(/[-:]/g,'').slice(0,15)+'Z'
      const fold=line=>{
        let result='',used=0
        for(const ch of line){
          const size=new TextEncoder().encode(ch).length
          if(used+size>75){result+='\r\n ';used=1}
          result+=ch;used+=size
        }
        return result
      }
      const events=days.filter(([,s])=>!restOnly||s.startsWith('休')).flatMap(([d,s])=>['BEGIN:VEVENT','UID:'+(restOnly?'rest-':'shift-')+compact(d)+'@local.invalid',
        'DTSTAMP:'+stamp,'DTSTART;VALUE=DATE:'+compact(d),'DTEND;VALUE=DATE:'+compact(d+day),
        'SUMMARY:'+(restOnly?'休息日':s.replace(/[\\;,]/g,'\\$&')+(edits.has(d)?'（调班）':'')),'TRANSP:TRANSPARENT','END:VEVENT'])
      const content=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Offline Tools//Shift Calendar//ZH',...events,'END:VCALENDAR',''].map(fold).join('\r\n')
      HZZ.download(new Blob([content],{type:'text/calendar;charset=utf-8'}),(restOnly?'休息日-':'轮班-')+iso(from)+'.ics')
    }
    return {lines:[...summary,...lines],artwork,calendarView,download:{label:'下载日历文件 (.ics)',run:()=>downloadCalendar(false)}}
  })
  // @include 8
  tool(8,'工时核对单','每行依次填写日期、上班时间、下班时间、休息分钟和时薪。下班早于上班算次日，休息从末段扣除；不同费率请分行。',[
    ['data','班次（空格分隔）',today+' 09:00 18:00 60 25\n'+today+' 22:00 02:00 0 30','area'],['paid','已收金额（元）','200']
  ],'核对工时',v=>{
    const clock=s=>{if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(s))throw Error('时间请按 09:00 格式填写');return +s.slice(0,2)*60+Number(s.slice(3))}
    const hhmm=n=>String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0')
    let sum=0,minutes=0,raw=0
    const lines=[],ranges=[],details=[]
    for(const [d,a,b,rest,price] of rows(v.data,5)){
      const t=date(d),start=clock(a),end=clock(b),rate=cent(price)
      const m=(end-start+1440)%1440-int(rest,0,1439)
      if(m<=0)throw Error('请核对 '+d+' 的起止时间与休息时长')
      const begin=t+start*60000
      ranges.push({begin,finish:begin+m*60000,d,a})
      const first=Math.min(m,1440-start),shiftPay=Math.round(m*rate/60)
      raw+=m*rate
      if(!Number.isSafeInteger(raw))throw Error('累计金额过大，请拆分班次核对。')
      for(const [dt,duration] of [[t,first],[t+day,m-first]])if(duration){
        const pay=dt===t?Math.round(duration*rate/60):shiftPay-Math.round(first*rate/60)
        sum+=pay;minutes+=duration
        const from=dt===t?start:0
        const period='第'+ranges.length+'班 · '+hhmm(from)+'–'+hhmm(from+duration)
        const label=iso(dt)+(dt===t?'':'（跨夜）')
        lines.push(label+' · '+period+' · '+duration+' 分钟 × '+money(rate)+'/时 → '+money(pay))
        details.push({left:label+'\n'+period+'\n'+duration+' 分钟 · 时薪 '+money(rate),right:money(pay)})
      }
    }
    ranges.sort((a,b)=>a.begin-b.begin)
    ranges.forEach(({begin,d,a},i)=>{
      if(i&&begin<ranges[i-1].finish)throw Error(d+' '+a+' 与上一班的计薪时段重叠，请核对班次')
    })
    if(!ranges.length)throw Error('请至少填写一个班次。')
    const paid=cent(v.paid),combined=Math.round(raw/60)
    const notes=['按每班四舍五入到分，跨夜尾差计入次日。',...(combined===sum?[]:['若合并后再取整，应收 '+money(combined)+'，相差 '+money(Math.abs(combined-sum))])]
    const linesOut=[ranges.length+' 班 · '+Math.floor(minutes/60)+' 小时 '+minutes%60+' 分钟','共 '+minutes+' 分钟 · 应收 '+money(sum)+' · 实收 '+money(paid),sum===paid?'已结清':sum>paid?'待收 '+money(sum-paid):'多收 '+money(paid-sum),...notes,...lines]
    return {lines:linesOut,artwork:()=>({kind:'pay',title:'工时核对单',summary:linesOut[2],sections:[
      {title:linesOut[0],rows:[{left:'应收',right:money(sum)},{left:'实收',right:money(paid)}]},
      {title:'分日明细',rows:details},{title:'计算口径',rows:notes}
    ]})}
  })
  // @include 9
  tool(9,'装修报价对照','每行填项目、单位、数量、单价（元）。只比较同名同单位项，面积项统一按目标面积计算，其他项用甲方数量。',[
    ['area','统一面积（㎡）','80'],['a','甲方报价','地板 ㎡ 80 150\n门 扇 3 1000\n灯 盏 5 100','area'],['b','乙方报价','地板 ㎡ 76 160\n门 套 3 900\n窗 扇 4 300','area']
  ],'对齐报价',v=>{
    function parse(s){
      const map=new Map()
      for(const [name,u,n,p] of rows(s,4)){
        if(map.has(name)) throw Error('重复项目请合并或改名：'+name)
        const unit=u.normalize('NFKC').toLowerCase()
        map.set(name,{u:['平米','平方米','m2'].includes(unit)?'㎡':unit==='米'?'m':u,n:num(n,0.001),p:cent(p)})
      }
      return map
    }
    const a=parse(v.a),b=parse(v.b),out=[],comparable=[],excluded=[]
    function subtotal(n,p){
      const units=Math.round(n*1000)
      if(Math.abs(n*1000-units)>1e-6)throw Error('面积和数量最多填写三位小数。')
      const rounded=Number((BigInt(units)*BigInt(p)+500n)/1000n)
      if(!Number.isSafeInteger(rounded))throw Error('明细金额太大，请分批核对。')
      return rounded
    }
    if(!a.size||!b.size)throw Error('请分别填写两份报价。')
    const original=map=>[...map.values()].reduce((n,item)=>n+subtotal(item.n,item.p),0)
    const quoteA=original(a),quoteB=original(b)
    let totalA=0,totalB=0,count=0
    for(const name of new Set([...a.keys(),...b.keys()])){
      const x=a.get(name),y=b.get(name)
      if(!x||!y){excluded.push(name+' · '+(!x?'甲':'乙')+'方缺项');out.push(excluded.at(-1));continue}
      if(x.u!==y.u){excluded.push(name+' · 单位不同（'+x.u+' / '+y.u+'），不比价');out.push(excluded.at(-1));continue}
      const n=x.u==='㎡'?num(v.area,0.001):x.n,pa=subtotal(n,x.p),pb=subtotal(n,y.p)
      totalA+=pa;totalB+=pb;count++
      comparable.push({left:name+' · '+n+x.u+'\n甲 '+money(pa)+' / 乙 '+money(pb),right:pa===pb?'相同':'乙'+(pb>pa?'贵 ':'省 ')+money(Math.abs(pb-pa))})
      out.push(name+' · 按 '+n+x.u+'，甲 '+money(pa)+' / 乙 '+money(pb)+'，差 '+money(pb-pa)+(x.n!==y.n?'（原数量 '+x.n+' / '+y.n+'）':''))
    }
    if(![quoteA,quoteB,totalA,totalB].every(Number.isSafeInteger))throw Error('合计金额太大，请分批核对。')
    const diff=totalB-totalA
    const percent=totalA?(Math.abs(diff)*100/totalA).toFixed(2):''
    const comparison=!diff?'两份报价相同':'乙比甲'+(diff>0?'多 ':'少 ')+money(Math.abs(diff))+
      (totalA?'（'+(percent==='0.00'?'不足 0.01':percent)+'%）':'（甲方为零，不计算比例）')
    const lines=['原始报价合计 · 甲 '+money(quoteA)+' / 乙 '+money(quoteB)+'（按各自数量，含所有已报价项目）',count?'可比 '+count+' 项，'+comparison:'没有同单位可比项目',
      ...(count?['可比项合计 · 甲 '+money(totalA)+' / 乙 '+money(totalB)]:[]),
      '未计入比较 '+(out.length-count)+' 项（缺项或单位不同）',...out]
    return {lines,artwork:()=>({title:'装修报价核对单',kind:'renovation',
      summary:!count?lines[1]:'可比项 · '+(totalA===totalB?'两份报价相同':'乙比甲'+(totalB>totalA?'多 ':'少 ')+money(Math.abs(totalB-totalA))),
      sections:[
        {title:'同口径金额 · '+count+' 项',rows:count?[totalA,totalB].map((n,i)=>({left:['甲方','乙方'][i],right:money(n),bar:n/Math.max(totalA,totalB,1)})):[]},
        ...(count?[{title:'价差 · 以甲方可比金额为基准',rows:[comparison]}]:[]),
        {title:'待核对 · 未计入差额',rows:excluded,checks:true},
        {title:'可比明细 · 面积按填写值，其他按甲方数量',rows:comparable},
        {title:'原始报价 · 各自数量',rows:[lines[0]]}
      ]})}
  })
  // @include 10
  tool(10,'凑单支出比较','按单次满减计算，不参加商品只计入实付。凑单金额留空时自动取刚好达标的金额。',[
    ['goods','参与商品价格（空格分开）','68 19.9'],['other','不参与商品总额','10'],['threshold','满多少元','100'],['off','减多少元','20'],['extra','拟凑单金额（可选）','','text',true],
    ['options','备选商品单价（空格分开，最多 30 件，每件限用一次）','','text',true]
  ],'比较两种支出',v=>{
    const prices=list(v.goods)
    if(!prices.length)throw Error('请填写参与商品价格')
    const goods=prices.reduce((a,b)=>a+cent(b),0),other=cent(v.other),t=cent(v.threshold),off=cent(v.off)
    if(!t||off>t)throw Error('请检查满减门槛和优惠金额')
    const gap=Math.max(0,t-goods),extra=v.extra?cent(v.extra):gap
    const pay=n=>n+other-(n>=t?off:0)
    const a=pay(goods),b=pay(goods+extra)
    const candidates=list(v.options||'')
    if(candidates.length>30)throw Error('备选商品请控制在 30 件以内。')
    const suggestions=[]
    if(candidates.length&&gap){
      const choices=candidates.map(cent)
      const half=Math.floor(choices.length/2)
      function sums(start,end){
        const result=[{sum:0,picks:[]}]
        for(let i=start;i<end;i++){
          const length=result.length
          for(let j=0;j<length;j++){
            const row=result[j]
            if(row.sum<gap)result.push({sum:row.sum+choices[i],picks:[...row.picks,i]})
          }
        }
        return result
      }
      const right=sums(half,choices.length).sort((x,y)=>x.sum-y.sum||x.picks.length-y.picks.length)
      let best
      for(const left of sums(0,half)){
        let lo=0,hi=right.length
        while(lo<hi){
          const mid=(lo+hi)>>1
          if(left.sum+right[mid].sum<gap)lo=mid+1
          else hi=mid
        }
        if(lo===right.length)continue
        const sum=left.sum+right[lo].sum,picks=[...left.picks,...right[lo].picks]
        if(!best||sum<best.sum||sum===best.sum&&picks.length<best.picks.length)best={sum,picks}
      }
      if(best){
        const total=pay(goods+best.sum)
        const compare=base=>total===base?'支出相同':(total<base?'少付 ':'多付 ')+money(Math.abs(base-total))
        suggestions.push('备选中最低达标组合：'+best.picks.map(i=>'第 '+(i+1)+' 件 '+money(choices[i])).join(' + '),
          '加购 '+money(best.sum)+' · 满减 '+money(off)+' · 实付 '+money(total),
          '比直接购买'+compare(a)+' · 比拟凑单方案'+compare(b),
          ...(total>a?['只考虑支出建议不凑单']:[]))
      }else suggestions.push('备选全部加入仍差 '+money(gap-choices.reduce((x,y)=>x+y,0))+' 达标')
    }
    const lines=[gap?'还差 '+money(gap)+' 达标':'已满足门槛','不凑 '+money(a)+' · 加购 '+money(extra)+' 后实付 '+money(b),a===b?'支出相同':a>b?'凑单少付 '+money(a-b):'凑单多花 '+money(b-a),
      ...suggestions,...(extra<gap?['本次加购未达标，还差 '+money(gap-extra)]:[]),
      ...(gap?['刚好达标时实付 '+money(pay(t)),gap<=off?'想不多花，加购金额应在 '+money(gap)+' 至 '+money(off)+' 之间':'达到门槛至少多花 '+money(gap-off)]:[])]
    return {lines,artwork:()=>({title:'满减凑单对比',kind:'basket',summary:lines[2],sections:[
      {title:'本次实付 · 单次满 '+money(t)+' 减 '+money(off),rows:[a,b].map((value,i)=>({
        left:i?'加购 '+money(extra):'直接购买',right:money(value),bar:value/Math.max(a,b,1)}))},
      {title:'商品与门槛',rows:['参与 '+money(goods)+' · 不参与 '+money(other),lines[0],...lines.slice(3+suggestions.length)]},
      {title:'备选组合 · 另一个加购方案',rows:suggestions}
    ]})}
  })
  // @include 11
  tool(11,'开封日期贴','按自然日计，开封当天为第 1 天。仅作日期记录，请以包装说明为准。',[
    ['copies','打印份数（1 至 24）','1'],['name','物品名称','咖啡豆'],['open','开封日',today,'date'],['days','开封后期限（天）','30'],['pack','包装标注截止日（可选）','','date',true]
  ],'生成标签',v=>{
    const d=date(v.open)+(int(v.days)-1)*day
    const end=v.pack?Math.min(date(v.pack),d):d
    if(end<date(v.open))throw Error('包装标注截止日早于开封日，请核对两个日期')
    if(iso(d).length!==10)throw Error('截止日期超出日历范围，请核对期限。')
    const current=new Date(),check=iso(current.getTime()-current.getTimezoneOffset()*60000)
    const left=(end-date(check))/day
    const span=(end-date(v.open))/day+1
    const basis=end<d?'按包装日期截止':v.pack&&date(v.pack)===d?'两项日期一致':'按开封期限截止'
    const lines=[v.name,'开封日 '+v.open,'开封第 '+v.days+' 天（含当天） '+iso(d),'包装标注截止日 '+(v.pack||'未填写'),
      basis+' · '+iso(end)+'（含开封日共 '+span+' 天）',
      '核对日 '+check+' · '+(date(v.open)>date(check)?'计划开封，尚未到开封日':left<0?'已过截止日 '+(-left)+' 天':left===0?'今天是截止日':'距截止日 '+left+' 天'),
      ...(end<d?['按包装日期提前 '+(d-end)/day+' 天截止']:[])]
    const copies=int(v.copies||1,1,24)
    const label=[v.name,'截止 '+iso(end),'开封 '+v.open+' · 共 '+span+' 天',basis]
    return {lines,artwork:()=>({kind:'date',title:v.name,summary:'截止日期　'+iso(end),
      sections:[{title:'日期依据',rows:lines.slice(1,5)},{title:'核对记录',rows:lines.slice(5)}]}),
      pages:[{title:'开封日期贴',labels:true,blocks:Array.from({length:copies},()=>label)}]}
  })
  // @include 12
  tool(12,'寄养交接卡','一行一项交接事项。联系方式默认不展示，本页内容不自动保存。',[
    ['start','送达日（可选）','','date',true],['end','接回日（可选）','','date',true],
    ['daily','每日重复事项（含送达和接回日，最多 31 天，每天 6 项，每行一项）','','area',true],
    ['pet','宠物昵称','小白'],['food','口粮与用量','早晚各一份'],['routine','日常作息','每天早晚出门'],['care','照护及交接事项','带好牵引绳\n交接食盆和玩具','area'],['contact','联系方式（可选）','','text',true],['show','在导出卡片中显示联系方式',false,'checkbox']
  ],'生成交接清单',v=>{
    const period=[]
    if(v.start)period.push('送达 '+v.start)
    if(v.end)period.push('接回 '+v.end)
    if(v.start&&v.end){
      const nights=(date(v.end)-date(v.start))/day
      if(nights<0)throw Error('接回日不能早于送达日')
      period.push(nights?nights+' 晚':'当天接回')
    }
    const tasks=v.care.split(/\n/).map(x=>x.trim()).filter(Boolean)
    const initial=tasks.length
    const dates=[]
    if(v.daily){
      if(!v.start||!v.end)throw Error('生成每日事项需要送达日和接回日')
      const daily=v.daily.split(/\n/).map(s=>s.trim()).filter(Boolean)
      const count=(date(v.end)-date(v.start))/day+1
      if(count>31||daily.length>6)throw Error('请按最多 31 天、每日 6 项分段整理')
      const weekdays='日一二三四五六'
      for(let i=0;i<count;i++){
        const stamp=date(v.start)+i*day
        const phase=count===1?'当天送接':i===0?'送达日':i===count-1?'接回日':'第 '+(i+1)+' 天'
        const heading=iso(stamp)+' 周'+weekdays[new Date(stamp).getUTCDay()]+' · '+phase
        for(const item of daily){
          dates.push({heading,item})
          tasks.push(heading+' · '+item)
        }
      }
      if(dates.length)period.push(count+' 天共 '+dates.length+' 项日常照护')
    }
    const profile=['口粮 · '+v.food,'作息 · '+v.routine,...(v.show&&v.contact?['联系 · '+v.contact]:[])]
    return {lines:[v.pet,...(period.length?[period.join(' · ')]:[]),...profile,'交接事项'],tasks,
      artwork:marks=>{
        const sections=[{title:'日常照护',rows:profile},{title:'交接物品与叮嘱',rows:[]}]
        let current=''
        tasks.forEach((task,i)=>{
          if(i>=initial){
            const {heading,item}=dates[i-initial]
            if(heading!==current){sections.push({title:heading,rows:[]});current=heading}
            task=item
          }
          sections.at(-1).rows.push((marks[i]?'☑  ':'☐  ')+task)
        })
        if(dates.length)sections[0].rows.push(period.at(-1)+' · 已完成 '+marks.slice(initial).filter(Boolean).length+' 项')
        return {title:v.pet,kind:'care',summary:period.slice(0,3).join(' · ')||'照护与交接安排',sections}
      }}
  },{private:true})
  // @include 13
  tool(13,'冰箱三餐计划','按现有食材匹配内置菜式。份量仅供备料参考，基础调料自备，食材状况和库存数量请自行核实。',[
    ['stock','现有食材（用空格或顿号分隔）','鸡蛋 番茄 米饭 面条 青菜','area'],['n','用餐人数','2'],
    ['first','想优先用掉的食材（可选）','','text',true],['avoid','不选的食材（可选）','','text',true],
    ['only','只用现有食材，不安排补购',false,'checkbox']
  ],'搭配三餐',v=>{
    const norm=k=>({'西红柿':'番茄','土豆块':'土豆','马铃薯':'土豆','白饭':'米饭','鸡胸肉':'鸡肉','鲜奶':'牛奶'}[k]||k)
    const stock=new Set(list(v.stock).map(norm)),n=int(v.n,1,100)
    const first=new Set(list(v.first||'').map(norm)),avoid=new Set(list(v.avoid||'').map(norm))
    for(const k of first)if(!stock.has(k)||avoid.has(k))throw Error('优先食材必须在现有食材内，且不能同时排除')
    if(!stock.size)throw Error('请填写食材')
    const meals=[
      [['鸡蛋吐司',{鸡蛋:1,吐司:2}],['牛奶燕麦',{牛奶:200,燕麦:40}],['青菜蛋面',{青菜:80,鸡蛋:1,面条:100}],['白粥配蛋',{大米:50,鸡蛋:1}]],
      [['番茄炒蛋饭',{番茄:1,鸡蛋:2,米饭:150}],['青椒肉丝饭',{青椒:1,猪肉:100,米饭:150}],['青菜豆腐面',{青菜:100,豆腐:100,面条:100}],['土豆鸡肉饭',{土豆:1,鸡肉:100,米饭:150}]],
      [['青菜炒饭',{青菜:100,米饭:150}],['番茄汤面',{番茄:1,面条:100}],['豆腐青菜饭',{豆腐:100,青菜:100,米饭:150}],['土豆炖牛肉',{土豆:1,牛肉:120}],['蛋炒饭',{鸡蛋:1,米饭:150}]]
    ]
    meals[0].push(['玉米牛奶',{玉米:1,牛奶:200}],['香蕉燕麦杯',{香蕉:1,燕麦:40,牛奶:150}],['红薯粥',{红薯:100,大米:50}],['南瓜小米粥',{南瓜:100,小米:40}])
    meals[1].push(['香菇鸡肉饭',{香菇:60,鸡肉:100,米饭:150}],['西兰花牛肉饭',{西兰花:100,牛肉:90,米饭:150}],['豆腐白菜汤面',{豆腐:100,白菜:100,面条:100}],['黄瓜鸡蛋卷饼',{黄瓜:80,鸡蛋:1,薄饼:2}])
    meals[2].push(['南瓜蒸饭',{南瓜:120,大米:80}],['冬瓜虾仁汤',{冬瓜:150,虾仁:80}],['香菇白菜炒面',{香菇:50,白菜:100,面条:100}],['玉米胡萝卜饭',{玉米:1,胡萝卜:60,米饭:150}])
    const unit=k=>({牛奶:'毫升',鸡蛋:'个',番茄:'个',土豆:'个',青椒:'个',吐司:'片',香蕉:'根',玉米:'根',薄饼:'张'}[k]||'克')
    const amount=([k,q])=>k+' '+q+unit(k)
    const missing=new Map(),used=new Map(),empty=[]
    const out=meals.map((choices,i)=>{
      const score=([,items])=>Object.keys(items).reduce((a,k)=>a+(stock.has(k)?1:-3)+(first.has(k)&&!used.has(k)?6:0),0)
      const available=choices.filter(([,items])=>Object.keys(items).every(k=>!avoid.has(k)&&(!v.only||stock.has(k))))
      if(!available.length){
        const meal=['早餐','午餐','晚餐'][i]
        empty.push(meal)
        return meal+' · 暂无匹配菜式\n'+(v.only?'可增加现有食材或允许补购':'当前菜例均含排除食材')
      }
      const [dish,items]=available.sort((a,b)=>score(b)-score(a))[0]
      const needs=Object.entries(items).map(([k,q])=>[k,q*n])
      for(const [k,q] of needs){
        const group=stock.has(k)?used:missing
        group.set(k,(group.get(k)||0)+q)
      }
      return ['早','午','晚'][i]+'餐 · '+dish+'\n'+needs.map(amount).join('、')
    })
    const unused=[...stock].filter(k=>!used.has(k))
    const lines=[n+' 人份',...(first.size?['优先消耗 · '+[...first].join('、')]:[]),...(avoid.size?['已排除 · '+[...avoid].join('、')]:[]),...out,'现有食材总用量 · '+([...used].map(amount).join('、')||'无匹配食材'),
      ...(empty.length?['未安排 · '+empty.join('、')]:[]),
      ...(v.only?['只用现有食材 · 请核实实际余量']:empty.length===3?[]:['缺料清单 · '+([...missing].map(amount).join('、')||'暂无缺项，请核实余量')]),
      ...(unused.length?['本次未用 · '+unused.join('、')]:[])]
    return {lines,artwork:()=>({title:'一日三餐备料单',kind:'meal',summary:n+' 人份 · 已安排 '+(3-empty.length)+'/3 餐 · '+(v.only?'只用现有食材':missing.size?'需补 '+missing.size+' 种食材':empty.length===3?'暂无匹配':'请核实食材余量'),
      sections:[
        ...out.map(row=>{const [title,ingredients]=row.split('\n');return {title,rows:[ingredients||'请另选菜品']}}),
        {title:'采购清单',checks:true,rows:[...missing].map(amount)},
        {title:'从现有食材取用',checks:true,rows:[...used].map(amount)},
        {title:'本次未用',rows:unused.length?[unused.join('、')]:[]}
      ]})}
  })
  // @include 14
  tool(14,'错题重练纸','每行一题，以竖线 | 隔开题目和答案。导出前请删除姓名、学校等私人信息。',[
    ['space','每题作答行数（1 至 8）','1'],['pick','只练指定题号（例如 1 3-6 9）','','text',true],
    ['batch','分组练习（每组题数，可选）','','text',true],
    ['review','每题附自评栏，方便记录下次重练题号',false,'checkbox'],
    ['data','题目 | 答案','16 × 8 = ? | 128\n一千米等于多少米？ | 1000 米','area'],['answers','显示并打印答案对照',false,'checkbox']
  ],'生成重练纸',v=>{
    const entries=v.data.split('\n').filter(x=>x.trim()).map((s,i)=>{
      const p=s.indexOf('|')
      if(p<1||!s.slice(0,p).trim()||!s.slice(p+1).trim())throw Error('第 '+(i+1)+' 题请按「题目 | 答案」填写')
      return [s.slice(0,p).trim(),s.slice(p+1).trim()]
    })
    const selected=new Set()
    for(const token of list(v.pick||'')){
      const match=token.match(/^(\d+)(?:[-~至](\d+))?$/)
      if(!match)throw Error('题号可填写单个数字或范围，例如 2-5')
      const start=int(match[1],1,entries.length),end=int(match[2]||match[1],start,entries.length)
      for(let n=start;n<=end;n++)selected.add(n-1)
    }
    const indices=v.pick?[...selected]:entries.map((_,i)=>i)
    if(!indices.length)throw Error('请选择有效题号')
    const blanks=Array.from({length:int(v.space,1,8)},(_,i)=>(i?'　　':'答：')+'__________________________')
    const blocks=indices.map(i=>[(i+1)+'. '+entries[i][0],...blanks,...(v.review?['□ 独立完成　□ 需要提示　□ 再练第 '+(i+1)+' 题']:[]),''])
    const batch=v.batch?int(v.batch,1,100):blocks.length
    const pages=[]
    const answers=[]
    for(let i=0;i<blocks.length;i+=batch){
      const group='第 '+(pages.length+1)+' 组'
      const ids=indices.slice(i,i+batch)
      pages.push({title:batch>=blocks.length?'错题重练纸':'重练 · '+group,blocks:blocks.slice(i,i+batch)})
      if(v.answers){
        if(batch<blocks.length)answers.push(group+' · 原题号 '+ids.map(j=>j+1).join('、'))
        answers.push(...ids.map(j=>(j+1)+'. '+entries[j][1]))
      }
    }
    return {lines:[...pages.flatMap(p=>[...(pages.length>1?[p.title]:[]),...p.blocks.flat()]),...(v.answers?['答案对照',...answers]:[])],
      pages:[...pages,...(v.answers?[{title:'答案对照',blocks:answers}]:[])]}
  },{private:true})
  // @include 15
  tool(15,'面试事例练习卡','按真实经历填写。结果默认遮盖常见大陆手机号和邮箱。单位名称请手动列出，导出前请核对遗漏。',[
    ['mask','遮盖手机号和邮箱',true,'checkbox'],
    ['job','应聘岗位','产品助理'],['hide','要隐藏的名称（顿号分隔）','','text',true],['s','情境 · 当时遇到什么情况？','','area'],['t','任务 · 你负责什么？','','area'],['a','行动 · 你具体采取了什么措施？','','area'],['r','结果 · 有哪些可验证的变化？','','area']
  ],'整理练习卡',v=>{
    const hide=v.hide.split(/[、,，\n]/).map(x=>x.trim()).filter(Boolean).sort((a,b)=>b.length-a.length)
    const clean=s=>{
      const text=v.mask?s.replace(/[a-z0-9._%+-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+/gi,'[邮箱]')
        .replace(/(^|[^\d])(?:\+?86[ -]?)?1[3-9]\d[ -]?\d{4}[ -]?\d{4}(?!\d)/g,'$1[手机]'):s
      return hide.reduce((a,b)=>a.replaceAll(b,'某单位'),text)
    }
    const parts=[v.s,v.t,v.a,v.r].map(clean)
    const chars=parts.map(count),sum=chars.reduce((a,b)=>a+b,0)
    if(!sum)throw Error('请填写具体事例')
    const focus=[]
    if(chars[0]+chars[1]>chars[2]+chars[3])focus.push('背景和任务占了大半篇幅。能否用一句话介绍背景，把时间留给关键决策？')
    if(!/\d|[一二三四五六七八九十百千万]/.test(parts[3]))focus.push('结果没有数字。可以用验收反馈、前后对比或可复核的记录说明变化，不必编造数据。')
    if(/我们|团队|大家/.test(parts[2]))focus.push('行动中提到团队。你亲自完成了哪一步？同伴负责什么？')
    if(/提升|增长|下降|降低|减少|缩短|提高/.test(parts[3]))focus.push('结果对比的是哪两个时间段？统计范围一致吗？哪些变化能归因于你的行动？')
    const lines=['岗位 · '+clean(v.job),'回答共 '+sum+' 字 · 行动与结果占 '+Math.round((chars[2]+chars[3])*100/sum)+'%',
      ...['情境','任务','行动','结果'].map((t,i)=>t+' · '+parts[i]),
      ...focus,'追问练习 · 当时还考虑过哪个方案？为什么放弃？','复盘 · 如果时间缩短一半，你会保留哪一步？如何验证结果？']
    return {lines,artwork:()=>({kind:'interview',title:lines[0],summary:lines[1],sections:[
      ...['S　情境','T　任务','A　行动','R　结果'].map((title,i)=>({title,rows:[parts[i]]})),
      {title:'回答反馈',rows:focus},{title:'下一轮练习',rows:lines.slice(-2)}
    ]})}
  },{private:true})
  // @include 15,16
  const count=s=>Array.from(s.replace(/[\s\p{P}]/gu,'')).length
  // @include 16
  tool(16,'口播时长校准','先试读全文开头的一段，结束后可手调秒数和实际字数。默认每个数字、字母按一字算，标点和空白不计。',[
    ['target','目标时长（秒，可选，含停顿）','','text',true],
    ['text','完整文案','今天天气很好。我们沿着海岸线出发，经过三座小镇，终于看到了灯塔。','area'],['sample','试读段落','今天天气很好。','area'],['time','试读秒数（可手填）','3'],['pause','全文额外停顿（秒）','0'],['sampleCount','试读字数修正（可选）','','text',true],['total','全文字数修正（可选）','','text',true]
  ],'估算总时长',v=>{
    const sample=int(v.sampleCount||count(v.sample),1,1e6),total=int(v.total||count(v.text),1,1e6),sec=num(v.time,0.01)
    const pause=num(v.pause),estimate=Math.round(total*sec/sample+pause)
    const lines=['试读 '+sample+' 字 · '+(60*sample/sec).toFixed(1)+' 字/分钟','全文 '+total+' 字 · 约 '+Math.floor(estimate/60)+' 分 '+estimate%60+' 秒']
    const speech=total*sec/sample
    lines.push('语速减慢 10% · 约 '+Math.round(speech/.9+pause)+' 秒；加快 10% · 约 '+Math.round(speech/1.1+pause)+' 秒')
    const segments=v.text.split(/\r?\n/).map(count).filter(Boolean)
    if(segments.length>1){
      const raw=segments.reduce((a,b)=>a+b,0)
      lines.push('分段试读（不含额外停顿，按原文字数比例分配）')
      segments.forEach((n,i)=>lines.push('第 '+(i+1)+' 段 · '+n+' 字 · 约 '+(speech*n/raw).toFixed(1)+' 秒'))
    }
    const checkpoints=[]
    if(v.target){
      const target=num(v.target,0.01)
      if(target<=pause)throw Error('目标时长必须大于额外停顿时间')
      const budget=Math.floor((target-pause)*sample/sec+1e-8)
      const delta=Math.round((speech+pause-target)*10)
      lines.push('保留全文需约 '+(60*total/(target-pause)).toFixed(1)+' 字/分钟 · 当前'+(delta===0?'接近目标':(delta>0?'超时 ':'余量 ')+(Math.abs(delta)/10).toFixed(1)+' 秒'))
      lines.push('按当前语速，目标 '+target+' 秒内约可讲 '+budget+' 字',budget<total?'建议精简约 '+(total-budget)+' 字':'预计可再容纳 '+(budget-total)+' 字')
    }
    const baseline=[lines[0],...(v.target?lines.slice(-3):[])]
    const raw=segments.reduce((a,b)=>a+b,0)
    const clock=s=>{
      const ticks=Math.round(s*10)
      return Math.floor(ticks/600)+':'+(ticks%600/10).toFixed(1).padStart(4,'0')
    }
    const heading='排练秒表 · '+(v.target?'按目标时长':'按当前语速')+(pause?'，停顿均分在段间':'')
    if(segments.length>1){
      const duration=v.target?Number(v.target)-pause:speech
      let offset=0
      segments.forEach((n,i)=>{
        const wait=pause*i/(segments.length-1)
        const start=clock(duration*offset/raw+wait)
        offset+=n
        checkpoints.push('第 '+(i+1)+' 段 · '+start+' → '+clock(duration*offset/raw+wait))
      })
      lines.push(heading,...checkpoints)
    }
    const longest=segments.reduce((a,b)=>Math.max(a,b),1)
    return {lines,artwork:()=>({title:'口播时间表',kind:'voice',summary:lines[1],sections:[
      {title:'语速情境 · 含额外停顿 '+pause+' 秒',rows:[.9,1,1.1].map((rate,i)=>({
        left:['放慢 10%','当前语速','加快 10%'][i],
        right:'约 '+Math.round(speech/rate+pause)+' 秒',bar:(speech/rate+pause)/(speech/.9+pause)}))},
      {title:'试读基准',rows:baseline},
      {title:heading,rows:checkpoints},
      {title:'分段 · 按原文字数比例，不含额外停顿',rows:segments.length>1?segments.map((n,i)=>({
        left:'第 '+(i+1)+' 段 · '+n+' 字',right:'约 '+(speech*n/raw).toFixed(1)+' 秒',bar:n/longest})):[]}
    ]})}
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
  // @include 17
  tool(17,'婚宴桌号表','按人数从大到小试排，整组入座，不自动拆组。仅填写昵称；如有未安排项，可调整桌数、容量或手工拆组后重试。',[
    ['groups','每行填小组昵称和人数','同学 5\n同事 4\n亲友 6\n邻居 3','area'],['capacity','每桌座位','10'],['limit','可用桌数','2']
  ],'生成桌号表',v=>{
    const cap=int(v.capacity,1,1000),limit=int(v.limit,1,1000)
    const groups=rows(v.groups,2).map(([name,n])=>({name,n:int(n)})).sort((a,b)=>b.n-a.n)
    if(!groups.length)throw Error('请填写至少一组宾客。')
    if(new Set(groups.map(g=>g.name)).size!==groups.length)throw Error('小组昵称重复，请加编号区分。')
    let tables=[],overflow=[]
    for(const g of groups){
      let table=tables.find(t=>t.n+g.n<=cap)
      if(!table&&g.n<=cap&&tables.length<limit){table={n:0,guests:[]};tables.push(table)}
      if(table){table.n+=g.n;table.guests.push(g.name+' '+g.n+'人')}
      else overflow.push(g)
    }
    const total=groups.reduce((n,g)=>n+g.n,0),shortage=total-limit*cap
    let status=''
    if(overflow.length&&shortage<=0&&groups[0].n<=cap&&groups.length<=60){
      // First-fit may leave groups out even when a complete arrangement exists.
      const trial=Array.from({length:Math.min(groups.length,limit)},()=>({n:0,guests:[]}))
      let budget=30000
      function seat(i){
        if(i===groups.length)return true
        if(--budget<0)return false
        const g=groups[i],seen=new Set()
        for(const table of trial){
          if(table.n+g.n>cap||seen.has(table.n))continue
          seen.add(table.n)
          table.n+=g.n;table.guests.push(g.name+' '+g.n+'人')
          if(seat(i+1))return true
          table.n-=g.n;table.guests.pop()
          if(!table.n||budget<0)break
        }
        return false
      }
      if(seat(0)){tables=trial.filter(t=>t.n);overflow=[];status='已重新组合，全部整组入座。'}
      else status=budget<0?'达到试排次数上限，可手动调整后重试。':'当前桌数与容量无法整组排完。'
    }
    const advice=shortage>0?'总座位缺 '+shortage+' 个，按人数至少加 '+Math.ceil(shortage/cap)+' 桌':overflow.length?'总座位足够，整组未能排入，请尝试调整分组':'尚余 '+(-shortage)+' 个座位'

    const lines=['共 '+total+' 人 · '+advice,...(status?[status]:[]),'使用 '+tables.length+' / '+limit+' 桌 · 入座 '+tables.reduce((n,t)=>n+t.n,0)+' 人',...tables.map((t,i)=>'第 '+(i+1)+' 桌（'+t.n+'/'+cap+'，余 '+(cap-t.n)+' 席）'+t.guests.join('、')),'未安排 '+overflow.reduce((n,g)=>n+g.n,0)+' 人',...overflow.map(g=>g.name+' '+g.n+' 人'+(g.n>cap?'（超过单桌容量）':''))]
    const missing=overflow.reduce((n,g)=>n+g.n,0)
    const spare=limit-tables.length
    const vacancies=tables.map(t=>cap-t.n)
    const notes=['已开桌空位 '+vacancies.reduce((s,n)=>s+n,0)+' 席 · 单桌最多可加 '+Math.max(0,...vacancies)+' 人 · 未开 '+spare+' 桌']
    const extra=[]
    for(const g of overflow){
      if(g.n>cap){
        notes.push(g.name+' 超过单桌容量，至少拆成 '+Math.ceil(g.n/cap)+' 组或换大桌')
        continue
      }
      let table=extra.find(t=>t.n+g.n<=cap)
      if(!table){table={n:0,guests:[]};extra.push(table)}
      table.n+=g.n
      table.guests.push(g.name+' '+g.n+'人')
    }
    if(extra.length){
      notes.push('保留现有排法，可增开 '+extra.length+' 桌安置以下整组（不含超大组）')
      extra.forEach((t,i)=>notes.push('建议第 '+(limit+i+1)+' 桌 · '+t.guests.join('、')+' · 余 '+(cap-t.n)+' 席'))
    }
    lines.splice(1,0,...notes)
    const outcome=missing?'未安排 '+missing+' 人':'已全部入座'
    return {lines,artwork:()=>({
      title:'婚宴桌号表',kind:'seating',summary:'共 '+total+' 人 · '+tables.length+' 桌 · '+outcome,
      sections:[
        {title:'待安排 · 请先核对',rows:overflow.map(g=>g.name+' '+g.n+' 人'+(g.n>cap?'（超过单桌容量）':''))},
        {title:'现场调桌参考',rows:notes},
        ...tables.map((t,i)=>({title:'第 '+(i+1)+' 桌　'+t.n+' 人 · 余 '+(cap-t.n)+' 席',rows:[t.guests.join('　/　')]}))
      ]
    })}
  },{private:true})
  // @include 18
  tool(18,'行李限重清单','限额按每人分别核对，不合并额度。物品每行填写旅客编号、托运或随身、物品、单件公斤数和数量。行李箱自重也要计入。',[
    ['fixed','不转交的物品名称（可选，空格分隔，同名均固定）','','text',true],
    ['n','出行人数','2'],['days','出行天数','4'],['checked','每人托运限额（kg）','20'],['carry','每人随身限额（kg）','7'],['data','旅客编号 类别 物品 公斤 数量','1 托运 行李箱 4 1\n1 托运 衣服 0.5 4\n2 随身 背包 1 1','area']
  ],'检查限重',v=>{
    const n=int(v.n,1,100),days=int(v.days)
    const grams=s=>{
      if(!/^\d+(\.\d{1,3})?$/.test(s))throw Error('重量请以公斤填写，最多保留三位小数（精确到克）')
      return Math.round(num(s,0,10000)*1000)
    }
    const limits=[grams(v.checked),grams(v.carry)]
    const people=Array.from({length:n},()=>[0,0]),items=[],pieces=[]
    for(const [id,type,name,w,q] of rows(v.data,5)){
      const i=int(id,1,n)-1,kind=['托运','随身'].indexOf(type)
      if(kind<0)throw Error('类别请填托运或随身')
      const weight=grams(w),g=weight*int(q)
      pieces.push({i,kind,name,weight,count:int(q)})
      people[i][kind]+=g
      items.push(id+' 号 · '+type+' · '+name+' × '+q+' · '+g/1000+' kg')
    }
    const excess=people.flatMap((p,i)=>p.flatMap((g,k)=>g>limits[k]?[(i+1)+' 号'+['托运','随身'][k]+'需减重 '+(g-limits[k])/1000+' kg']:[]))
    if(!items.length)throw Error('请先填写物品')
    const plan=people.map(p=>p.slice()),moves=[]
    const fixed=new Set(v.fixed.trim().split(/[\s、,，]+/).filter(Boolean))
    const warnings=pieces.filter(x=>x.weight>limits[x.kind]).map(x=>
      (x.i+1)+' 号 · '+x.name+' 单件 '+x.weight/1000+' kg，超过每人'+['托运','随身'][x.kind]+'额度，同类转交无法解决')
    const distance=x=>Math.abs(people[x.i][x.kind]-limits[x.kind]-x.weight)
    for(const {i,kind,name,weight,count} of pieces.filter(x=>!fixed.has(x.name)).sort((a,b)=>distance(a)-distance(b))){
      if(!weight)continue
      let left=count
      for(let j=0;j<n&&left&&plan[i][kind]>limits[kind];j++){
        const num=Math.min(left,Math.floor((limits[kind]-plan[j][kind])/weight),Math.ceil((plan[i][kind]-limits[kind])/weight))
        if(num<=0)continue
        plan[j][kind]+=num*weight;plan[i][kind]-=num*weight;left-=num
        moves.push((i+1)+' 号 → '+(j+1)+' 号 · '+['托运','随身'][kind]+' · '+name+' × '+num+'（'+num*weight/1000+' kg）')
      }
    }
    const remain=plan.flatMap((p,i)=>p.flatMap((g,k)=>g>limits[k]?[(i+1)+' 号'+['托运','随身'][k]+'仍超 '+(g-limits[k])/1000+' kg']:[]))
    const changes=plan.flatMap((p,i)=>p.flatMap((g,k)=>g===people[i][k]?[]:[
      (i+1)+' 号'+['托运','随身'][k]+'调整后 '+g/1000+' kg · '+(g>limits[k]?'仍超 ':'剩余 ')+Math.abs(limits[k]-g)/1000+' kg']))
    if(excess.length)items.unshift('同类行李试分配（仅按重量，请核对物品是否能交由同行人携带）',
      ...(fixed.size?['不转交 · '+[...fixed].join('、')]:[]),...warnings,...moves,...changes,
      ...(remain.length?remain:['按本方案调整后均在限额内']),'原始清单')
    const lines=[n+' 人 · '+days+' 天',...(excess.length?['超重提醒',...excess]:['各人行李均在所填限额内']),...people.flatMap((p,i)=>p.map((g,k)=>{
      const diff=limits[k]-g
      return (i+1)+' 号 '+['托运','随身'][k]+' '+g/1000+' / '+limits[k]/1000+' kg · '+(diff<0?'超重 ':'剩余 ')+Math.abs(diff)/1000+' kg'
    })),...items]
    return {lines,artwork:()=>({kind:'luggage',title:'行李限重清单',summary:lines[0]+' · '+(excess.length?excess.length+' 项超重':'均在限额内'),sections:[
      ...people.map((p,i)=>({title:(i+1)+' 号旅客',rows:p.map((g,k)=>({
        left:['托运','随身'][k]+'　'+g/1000+' / '+limits[k]/1000+' kg',
        right:(g>limits[k]?'超重 ':'剩余 ')+Math.abs(g-limits[k])/1000+' kg',
        warn:g>limits[k],bar:limits[k]?g/limits[k]:g?1:0
      }))})),
      {title:'核对与分配',rows:items}
    ]})}
  })
  // @include all
})()
