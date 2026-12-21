// 首批六款。金额以分记录，单项食材分摊保留精度至整炉汇总。
(() => {
  const cash = n => '¥' + (n / 100).toFixed(2)
  const field = (name, title, value, type = 'money', attrs = '') =>
    `<label>${title}<input name="${name}" value="${esc(String(value))}" ${type === 'text' ? 'maxlength="80"' : 'type="number" min="0" max="10000000" step="' + (type === 'int' ? '1' : type === 'money' ? '.01' : 'any') + '"'} required ${attrs}></label>`
  const lines = str => str.split(/[,，、\n]+/).map(s => s.trim()).filter(Boolean)
  const requireOk = (condition, message) => { if (!condition) throw new Error(message) }
  function mount(root, html, action, initial = true) {
    root.innerHTML = `<form class="no-print">${html}</form><p role="alert" style="color:#b43d29"></p><div class="result" aria-live="polite"></div>`
    const form = root.querySelector('form'), out = root.querySelector('.result'), err = root.querySelector('[role=alert]')
    const val = k => form.elements.namedItem(k).value.trim()
    const run = () => {
      try {
        err.textContent = ''
        action(val, out, form, run)
      } catch (e) { out.replaceChildren(); err.textContent = e.message }
    }
    form.onsubmit = e => { e.preventDefault(); run() }
    form.oninput = () => { err.textContent = ''; out.replaceChildren() }
    if (initial) run()
    return {form, out, run, val, err}
  }
  const cents = v => Math.round(Number(v) * 100)
  function amount(v) {
    requireOk(/^\d+(?:\.\d{1,2})?$/.test(v) && Number(v) <= 10000000, '金额请输入 0 至 1000 万之间的数字，最多两位小数。')
    return cents(v)
  }
  function records(text, n) {
    return text.split('\n').filter(x => x.trim()).map((x, i) => {
      const cols = x.split(/[,，]/).map(v => v.trim())
      requireOk(cols.length === n && cols.every(Boolean), '请检查第 ' + (i+1) + ' 行的格式。')
      return cols
    })
  }
  // @include 1
  register(1, root => {
    const ui=mount(root, `<div class="grid">${field('fixed','固定费用（元）',180)}${field('price','每份售价（元）',12)}${field('cost','每份变动成本（元）',5)}${field('qty','预计销量或需求（份）',80,'int')}${field('profit','目标净利润（元）',0)}${field('hours','出摊时长（小时）',4,'decimal')}</div>
    <label>成本计算方式<select name="basis"><option value="sold">按售出份数计成本</option><option value="batch">整批备货 · 剩余不回收</option></select></label>
    <section data-batch hidden style="padding:12px 14px;border-left:4px solid #ad6028;background:#fbf0df;border-radius:10px">
    ${field('stock','实际备货（份）',100,'int','disabled')}
    <p>按整批计入成本，最多卖到备货量。适合当日做完、收摊后无法转卖的食品。</p></section>
    <button>计算回本量</button>`, (v, out) => {
      const f = cents(v('fixed')), p = cents(v('price')), m = p - cents(v('cost')), q = +v('qty')
      requireOk(Number.isSafeInteger(q*p+f) && Number.isSafeInteger(m*q-f), '总金额过大，请缩小输入范围。')
      const hours = +v('hours')
      requireOk(hours>=0.25 && hours<=24,'出摊时长请填写 0.25 至 24 小时。')
      if(v('basis')==='batch'){
        const stock=+v('stock'),cost=p-m,batch=stock*cost,total=f+batch,goal=total+cents(v('profit'))
        requireOk(Number.isInteger(stock)&&stock>0,'请填写至少 1 份备货量。')
        requireOk([batch,total,goal,p*stock].every(Number.isSafeInteger),'整批金额过大，请缩小输入范围。')
        const units=Math.min(stock,q),left=stock-units,net=p*units-total
        const need=x=>x===0?0:p>0?Math.ceil(x/p):null
        const target=x=>{
          const n=need(x)
          if(n===null)return '售价为零，无法达到'
          return n+' 份'+(n>stock?' · 售罄仍差 '+cash(x-p*stock):n>units?' · 还需卖 '+(n-units)+' 份':' · 预计可达')
        }
        const result=x=>(x<0?'亏损 ':'结余 ')+cash(Math.abs(x))
        const scenarios=[70,100,130].map(percent=>{
          const demand=Math.round(q*percent/100),sold=Math.min(demand,stock)
          return {left:percent+'% 需求 '+demand+' · 售 '+sold+' 份',right:result(p*sold-total),bar:sold/stock}
        })
        const sale=units?'目标最低售价 '+cash(Math.ceil(goal/units)):'预计售出 0 份，无法反推售价'
        const detail=[
          {title:'整批备货 · 剩余不回收',rows:[
           {left:'备货 '+stock+' 份 × '+cash(cost),right:'整批 '+cash(batch)},
           {left:'固定费用 '+cash(f),right:'总投入 '+cash(total)},
           {left:'售价 '+cash(p)+' · 实售预估 '+units+' 份',right:'营业额 '+cash(p*units)},
           {left:'剩余 '+left+' 份',right:'已含剩余成本 '+cash(left*cost)},
           {left:'超过备货的需求 '+(q-units)+' 份',right:'售罄后'+result(stock*p-total)}]},
          {title:'盈亏与目标',rows:['保本量 '+target(total),'利润目标 '+cash(goal-total)+' · '+target(goal),sale,'出摊 '+hours+' 小时 · 平均每小时净收益 '+cash(net/hours)]},
          {title:'需求变化 · 条长为售出占比',rows:scenarios}
        ]
        out.innerHTML=`<section style="padding:18px;background:#17493e;color:#fff8de;border-radius:14px"><strong>预计${result(net)}</strong>
         <p><span style="display:inline-block">售出 ${units} / ${stock} 份</span> <span style="display:inline-block">售出率 ${(100*units/stock).toFixed(1)}%</span></p>
         <div style="background:#527769;height:10px;border-radius:8px;overflow:hidden"><div style="height:100%;background:#ffd080;width:${100*units/stock}%"></div></div></section>`+
         detail.map(group=>'<h3>'+group.title+'</h3>'+group.rows.map(row=>'<p>'+(typeof row==='string'?row:'<span style="display:inline-block">'+row.left+'</span> <b style="display:inline-block">'+row.right+'</b>')+'</p>').join('')).join('')+
         '<button class="secondary no-print">保存出摊计划图</button>'
        out.querySelector('button').onclick=()=>poster('出摊计划',[],{kind:'stall',summary:'预计'+result(net),sections:detail})
        return
      }
      const goal = f + cents(v('profit'))
      const needed = m > 0 ? Math.ceil(goal/m) : null
      const minPrice = q ? p - m + Math.ceil(goal/q) : null
      const target = goal===0&&m===0?'收支持平，已达到零利润目标。':needed === null ? '每份贡献须大于零才能靠增量获利。'
        : '目标销量 ' + needed + ' 份 · ' + (needed > q ? '还差 ' + (needed-q) + ' 份' : '预计可达标')
      const balance = n => `${n} 份 · ${m*n-f < 0 ? '亏损' : '结余'} ${cash(Math.abs(m*n-f))}`
      const n = m > 0 ? Math.ceil(f/m) : m===0&&f===0?0:null
      out.innerHTML = `<h3>${n===null ? '无法靠增加销量回本' : '保本量 ' + n + ' 份'}</h3><p>预计营业额 ${cash(p*q)}　${balance(q)}</p><p class="muted">每份贡献 ${cash(m)}${n ? '<br>' + balance(n-1) + '　' + balance(n) : ''}</p><h3>目标净利润 ${cash(goal-f)}</h3><p>${target}</p><p>${q ? '按预计销量，每份至少定价 '+cash(minPrice) : '填写预计销量后可反推最低售价。'}</p>`
      const scenarios = [70,100,130].map(percent=>{
        const units=Math.round(q*percent/100)
        requireOk(Number.isSafeInteger(m*units-f),'情境总金额过大，请缩小销量。')
        return '预计销量的 '+percent+'% · '+balance(units)
      })
      const pace = needed === null ? '' : ' · 达标平均每小时需售 '+(Math.ceil(needed*10/hours)/10)+' 份'
      const shift = '出摊 '+hours+' 小时 · 平均每小时净收益 '+cash((m*q-f)/hours)+pace
      out.insertAdjacentHTML('beforeend',`<h3>出摊计划</h3><p>${shift}</p>${scenarios.map(s=>'<p>'+s+'</p>').join('')}<button class="secondary no-print">保存出摊计划图</button>`)
      out.querySelector('button').onclick=()=>poster('出摊计划',[],{kind:'stall',
        summary:'预计 '+balance(q),sections:[
          {title:'成本与定价',rows:[
            {left:'固定费用',right:cash(f)},
            {left:'单价 '+cash(p)+' · 单份成本 '+cash(p-m),right:'每份贡献 '+cash(m)},
            {left:'预计营业额',right:cash(p*q)}]},
          {title:'销量情境 · 条长表示份数',rows:[70,100,130].map(percent=>{
            const units=Math.round(q*percent/100),net=m*units-f
            return {left:percent+'%　'+units+' 份',right:(net<0?'亏损 ':'结余 ')+cash(Math.abs(net)),bar:units/Math.max(1,Math.round(q*1.3))}
          })},
          {title:'回本与目标',rows:[n===null?'增加销量无法回本':'保本量 '+n+' 份','利润目标 '+cash(goal-f)+' · '+target,shift]}
        ]})
    })
    const mode=ui.form.elements.namedItem('basis'),stock=ui.form.elements.namedItem('stock')
    mode.onchange=()=>{
      stock.disabled=mode.value!=='batch'
      ui.form.querySelector('[data-batch]').hidden=stock.disabled
      if(ui.form.checkValidity())ui.run()
    }
  })

  // @include 2
  register(2, root => {
    const history = read('quotes-v1', [])
    const ui = mount(root, `${field('title','客户报价抬头','设计服务报价单','text')}
      <label>交付项目 · 每行填写名称，数量，单价（元）<textarea required name="items" rows="4">设计，2，300</textarea></label>
      <div class="grid">${field('rev','包含修改次数',2,'int')}${field('rush','加急费（元）',100)}${field('discount','优惠（元）',50)}${field('base','内部底价（不导出）',0)}</div>
      <div class="grid">${field('advance','预付款比例（%）',0,'int')}${field('mid','中期款比例（%，选填 0 可跳过）',0,'int')}<label>交付日期（选填）<input type="date" name="due"></label></div>
      <p class="muted">两项均为 0 时不分期。按累计比例四舍五入到分，尾款补齐差额。</p>
      <label>对客说明（选填，随报价导出）<textarea name="terms" rows="2" maxlength="300" placeholder="例如交付文件格式、验收安排"></textarea></label>
      <label>私人备注（不导出）<textarea name="notes"></textarea></label><button>预览客户报价</button>`, (v,out,form) => {
      const items = records(v('items'), 3)
      requireOk(items.length && v('title'), '请填写报价抬头和交付项目。')
      let total = cents(v('rush')) - cents(v('discount'))
      const list = items.map(([name,q,price]) => {
        requireOk(/^\d+$/.test(q) && +q>0 && +q<=100000, '数量须为 1 至 100000 的整数。')
        const p = amount(price)
        total += p*q
        return `${name}　${q} × ${cash(p)} = ${cash(q*p)}`
      })
      requireOk(total >= 0 && Number.isSafeInteger(total), '请检查优惠及总额。')
      list.push('包含修改 ' + v('rev') + ' 次', '加急费 ' + cash(cents(v('rush'))) + '　优惠 ' + cash(cents(v('discount'))), '合计 ' + cash(total))
      const percent=+v('advance')
      requireOk(Number.isInteger(percent) && percent>=0 && percent<=100,'预付款比例须为 0 到 100 的整数。')
      const mid=Number(v('mid'))
      requireOk(Number.isInteger(mid)&&mid>=0&&mid+percent<=100,'中期款比例须为非负整数，与预付款合计不能超过 100%。')
      const payments=[]
      if(percent||mid){
        const portion=rate=>Number((BigInt(total)*BigInt(rate)+50n)/100n)
        const first=portion(percent),paid=portion(percent+mid)
        if(percent)payments.push(['预付款',percent,first])
        if(mid)payments.push(['中期款',mid,paid-first])
        payments.push(['尾款',100-percent-mid,total-paid])
        for(const [name,rate,value] of payments)list.push(name+(name==='尾款'?'':' '+rate+'% ·')+' '+cash(value))
      }
      if(v('due')) list.push('交付日期 '+v('due'))
      if(v('terms')) list.push('说明 '+v('terms'))
      out.innerHTML = `<h3>${esc(v('title'))}</h3>${list.map(l=>'<p>'+esc(l)+'</p>').join('')}<div class="actions no-print"><button>导出客户图</button><button class="secondary">保存为新版本</button></div>`
      out.querySelectorAll('p')[items.length+2].classList.add('quote-total')
      const floor = cents(v('base'))
      if (floor) {
        const check = document.createElement('p')
        check.className = 'no-print'
        check.textContent = '内部核对（不打印、不导出） · ' + (total < floor ? '低于底价 ' : '高于底价 ') + cash(Math.abs(total-floor))
        if (total === floor) check.textContent = '内部核对（不打印、不导出） · 报价与底价一致'
        out.append(check)
      }
      const [download, keep] = out.querySelectorAll('button')
      const print=document.createElement('button')
      print.type='button';print.textContent='打印客户报价 / PDF';print.onclick=printQuote
      const plain=document.createElement('button')
      plain.type='button';plain.textContent='下载客户文字版'
      const content=[v('title'),'','交付明细',...list.slice(0,items.length),'','费用与交付约定',...list.slice(items.length)].join('\r\n')
      plain.onclick=()=>HZZ.download(new Blob(['\ufeff',content],{type:'text/plain;charset=utf-8'}),'客户报价单.txt')
      download.after(plain,print)
      if(payments.length){
        const bar=document.createElement('div')
        bar.className='no-print'
        bar.setAttribute('aria-label','分期比例')
        bar.style.cssText='display:flex;border-radius:10px;overflow:hidden;height:12px;margin:12px 0'
        payments.forEach(([name,rate,value])=>{
          const block=document.createElement('span')
          block.style.width=rate+'%'
          block.style.background=({'预付款':'#175648','中期款':'#bd652c','尾款':'#5987a0'})[name]
          block.title=name+' '+rate+'% · '+cash(value)
          bar.append(block)
          const row=out.querySelectorAll('p')[items.length+3+bar.children.length-1]
          row.style.cssText='border-left:4px solid '+block.style.background+';padding-left:10px'
        })
        out.querySelector('.quote-total').after(bar)
      }
      quote={title:v('title'),blocks:[...list.slice(0,items.length),list.slice(items.length)]}
      download.onclick = () => poster(v('title'),list,{kind:'quote',summary:'报价合计　'+cash(total),sections:[
        {title:'交付明细',numbered:true,rows:list.slice(0,items.length).map(line=>{
          const split=line.lastIndexOf(' = ')
          return {left:line.slice(0,split),right:line.slice(split+3)}
        })},
        {title:'费用与交付约定',rows:list.slice(items.length).filter((_,i)=>i!==2)}
      ]})
      keep.onclick = () => {
        if(JSON.stringify(read('quotes-v1',[]))!==JSON.stringify(history)){
          ui.err.textContent='报价版本已在另一页面更新。请先保留当前输入，再重新打开。';return
        }
        const next = [...history,{data:Object.fromEntries(new FormData(form)),total}]
        if (!save('quotes-v1',next)) return
        history.push(next.at(-1))
        renderHistory()
      }
    },false)
    let quote
    const printQuote=printable(root,()=>ui.out.querySelector('button')&&quote?[quote]:[])
    const versions = document.createElement('div')
    versions.className = 'no-print'
    root.append(versions)
    function renderHistory(){
      versions.innerHTML = history.length ? '<h3>'+esc(typeof storageLabel==='function'?storageLabel('quotes-v1'):'本机')+'版本 · 复制后修改，原版保留</h3>' : ''
      history.forEach(({data,total},i) => {
        const b = document.createElement('button')
        b.className = 'secondary'
        b.textContent = `复制 V${i+1} · ${data.title} · ${cash(total)}`
        b.onclick = () => {
          ui.form.reset()
          for (const [k,v] of Object.entries(data)) ui.form.elements.namedItem(k).value = v
          ui.run()
        }
        versions.append(b)
      })
    }
    renderHistory()
    ui.run()
  })

  // @include 3
  register(3, root => {
    mount(root, `<label>每行填写食材，采购量，采购价（元），本炉用量<textarea name="items" required rows="4">面粉，1kg，12，250g</textarea></label>
      <p class="muted">支持 g、kg、克、千克、ml、L、毫升、升、个。可在每行末尾加一列现有库存，例如「面粉，1kg，12，250g，300g」。库存仅抵扣下次采购量。</p>
      <div class="grid">${field('other','其他原料（元）',10)}${field('pack','每炉包装（元）',3)}${field('labor','每炉人工（元）',8)}${field('produced','出炉件数',8,'int')}${field('sold','实际售出件数',8,'int')}${field('margin','目标毛利率（%）',40)}${field('actual','实际单价（元）',6)}${field('order','下一单需求（件）',24,'int')}${field('loss','下一单每炉损耗（件）',0,'int')}</div><p class="muted">损耗只用于下一单。每炉原料、包装与人工按整炉计入，多做的成品不计收入。</p><button>核算成本与售价</button>`,(v,out)=>{
      function unit(s) {
        const m = s.match(/^(\d+(?:\.\d+)?)\s*(kg|g|千克|克|ml|l|毫升|升|个)$/i)
        requireOk(m && +m[1]>0 && +m[1]<=1e8 && (m[1].split('.')[1]||'').length<=6, '原料数量须大于零，最多六位小数，请核对单位。')
        const u = m[2].toLowerCase()
        return [u==='个'?'件':/^(g|kg|千克|克)$/.test(u)?'质量':'体积', BigInt(Math.round(Number(m[1])*1e6)) * (/^(kg|千克|l|升)$/.test(u)?1000n:1n)]
      }
      const n = +v('produced'), q = +v('sold'), rate = cents(v('margin'))
      requireOk(n>0 && q<=n && rate<10000, '出炉件数须大于零，售出件数不能超过出炉件数，毛利率须低于 100%。')
      let sum = ['other','pack','labor'].reduce((a,k)=>a+cents(v(k)),0)
      const rows = v('items').split('\n').filter(s=>s.trim()).map((row,i)=>{
        const values=row.split(/[,，]/).map(t=>t.trim())
        requireOk([4,5].includes(values.length)&&values.slice(0,4).every(Boolean),'第 '+(i+1)+' 行请填写四列，库存可选。')
        return values
      })
      requireOk(rows.length,'请填写食材。')
      const order=+v('order'),loss=+v('loss'),usable=n-loss
      requireOk(!order||usable>0,'每炉损耗应少于出炉件数，请核对可交付数量。')
      const batches=order?Math.ceil(order/usable):0, purchases=[],shopping=[],stocked=[]
      let budget=0
      const quantity=n=>(String(n/1000000n)+'.'+String(n%1000000n).padStart(6,'0')).replace(/\.?0+$/,'')
      const parts = rows.map(([name,buy,price,use,stock])=>{
        const [kind,b] = unit(buy), [type,u] = unit(use)
        const [stockKind,left]=stock&&stock!=='0'?unit(stock):[kind,0n]
        requireOk(kind===stockKind,name+' 的库存单位与采购单位不符。')
        requireOk(kind===type, name+' 的单位类型不同，请先换算。')
        const cost = amount(price)*Number(u)/Number(b)
        if (batches) {
          const demand=u*BigInt(batches)
          const packs=left>=demand?0:Number((demand-left+b-1n)/b)
          budget+=packs*amount(price)
          requireOk(Number.isSafeInteger(packs) && Number.isSafeInteger(budget),'采购数量或金额过大，请检查采购规格。')
          const measure=kind==='质量'?'g':kind==='体积'?'ml':'个'
          const remaining=left+BigInt(packs)*b-demand
          const stockLine=name+' · 需 '+quantity(demand)+measure+' · 余 '+quantity(remaining)+measure
          if(packs)shopping.push({left:name+'　'+packs+' 份 × '+buy+'\n用量 '+quantity(demand)+measure+' · 备料后余 '+quantity(remaining)+measure,right:cash(packs*amount(price))})
          else stocked.push(stockLine)
          purchases.push(name+' · 需 '+quantity(demand)+measure+' · 库存 '+quantity(left)+measure+' · '+packs+' 份 × '+buy+' · '+cash(packs*amount(price))+' · 预计剩余 '+quantity(remaining)+measure)
        }
        sum += cost
        return esc(name)+' '+cash(cost)
      })
      const fullCost=Math.round(sum*batches)
      sum = Math.round(sum)
      requireOk(Number.isSafeInteger(sum*10000),'金额过大，请检查原料用量。')
      const revenue = q*cents(v('actual'))
      requireOk(Number.isSafeInteger(revenue),'销售额过大，请检查单价与件数。')
      const result = revenue - sum
      out.innerHTML = `<h3>整炉成本 ${cash(sum)}</h3><p>${parts.join(' · ')}</p><p>出炉每件 ${cash(sum/n)}　按目标毛利定价 ${cash(Math.ceil(sum*10000/(n*(10000-rate))))}</p><p>${q?'按实售分摊每件 '+cash(sum/q)+'　目标售价 '+cash(Math.ceil(sum*10000/(q*(10000-rate)))):'尚未售出，无法分摊。'}</p><h3>实售收入 ${cash(revenue)}</h3><p>未售 ${n-q} 件 · 扣除整炉成本${result<0?'尚差':'结余'} ${cash(Math.abs(result))}</p><p>${revenue ? '按整炉成本计算毛利率 '+(100*result/revenue).toFixed(2)+'%' : '暂无收入，无法计算毛利率。'}</p>`
      if(batches){
        const turnover=order*cents(v('actual')),profit=turnover-fullCost
        requireOk(Number.isSafeInteger(fullCost)&&Number.isSafeInteger(turnover),'下一单金额过大，请缩小订单或单价。')
        const up=(num,den)=>Number((num+den-1n)/den)
        const price=up(BigInt(fullCost)*10000n,BigInt(order)*BigInt(10000-rate))
        requireOk(Number.isSafeInteger(price),'目标售价过高，请核对目标毛利率。')
        const plan=order+' 件需做 '+batches+' 炉 · 预计多出 '+(batches*usable-order)+' 件'
        const yieldLine='每炉可交付 '+usable+' 件 · 整单损耗 '+loss*batches+' 件'
        const revenueLine='订单收入 '+cash(turnover)+' · '+(profit<0?'预计亏损 ':'预计结余 ')+cash(Math.abs(profit))
        const targetLine='每件保本 '+cash(up(BigInt(fullCost),BigInt(order)))+' · 目标售价 '+cash(price)
        const metrics=line=>line.split(' · ').map(part=>'<span style="display:inline-block;margin-right:10px">'+part+'</span>').join(' ')
        const share=order/(batches*n)*100,lossShare=loss/n*100
        out.insertAdjacentHTML('beforeend',`<section style="background:#fff2e1;color:#5d311c;border:1px solid #d8b794;border-radius:14px;padding:15px;margin:16px 0">
          <strong>下一单 · ${order} 件 × ${cash(cents(v('actual')))}</strong><h3>整单成本 ${cash(fullCost)}</h3>
          <p>${metrics(revenueLine)}</p><p>${metrics(targetLine)}</p>
          <div style="height:12px;background:#dcb170;display:flex;overflow:hidden;border-radius:8px" aria-hidden="true"><span style="width:${share}%;background:#236651"></span><span style="width:${lossShare}%;background:#ab472b"></span></div>
          <p style="font-size:14px"><b style="color:#236651">交付 ${order}</b>　<b style="color:#96391f">损耗 ${loss*batches}</b>　余量 ${batches*usable-order} 件</p>
          <p>${metrics(yieldLine)}</p></section>`)
        const subtotal='列明食材采购预算 '+cash(budget)+'（抵扣库存后整包购买，不含其他费用）'
        out.insertAdjacentHTML('beforeend',`<h3>下一单备料清单</h3><p>${plan}</p>${purchases.map(x=>'<p>'+metrics(esc(x))+'</p>').join('')}<p>${subtotal}</p><button class="secondary no-print">保存备料图</button>`)
        out.querySelector('button').onclick=()=>poster('烘焙备料清单',[],{kind:'bakery',summary:'采购预算　'+cash(budget),sections:[
          {rows:[plan,yieldLine]},{title:'按整包采购',checks:true,rows:shopping},{title:'库存足够，无需购买',rows:stocked},
          {rows:['仅含列明食材，已抵扣库存，不含包装和人工。']}
        ]})
      }
    })
  })

  // @include 4
  register(4, root => {
    const example = {names:['甲','乙','丙'],bills:[
      {who:0,participants:[0,1,2],value:12000},
      {who:1,participants:[1,2],value:6000}
    ]}
    const key='group-v1'
    let previous=read(key,null)
    function valid({names,bills}){
      const member=i=>Number.isInteger(i)&&i>=0&&i<names.length
      return Array.isArray(names)&&names.length>=2&&names.length<=100&&names.every(n=>typeof n==='string'&&n.trim())&&
        new Set(names).size===names.length&&Array.isArray(bills)&&bills.every(b=>b&&member(b.who)&&
        Number.isSafeInteger(b.value)&&Math.abs(b.value)<=1e9&&b.value!==0&&(!b.memo||typeof b.memo==='string')&&
        Array.isArray(b.participants)&&b.participants.length&&b.participants.every(member)&&
        new Set(b.participants).size===b.participants.length&&
        (b.shares===undefined||Array.isArray(b.shares)&&b.shares.length===b.participants.length&&
        b.shares.every(v=>Number.isSafeInteger(v)&&v>=0)&&b.shares.reduce((a,b)=>a+b,0)===Math.abs(b.value)))
    }
    if(blocked.has(key)||previous!==null&&!valid(previous)){
      root.textContent='原账本无法读取，已保留原记录。请先核对本机数据。';return
    }
    let {names,bills}=previous||example,removed=null
    function commit(next,nextNames=names){
      const data={names:nextNames,bills:next}
      if(!valid(data)){err.textContent='请检查账单金额和成员。';return false}
      const current=read(key,null)
      if(blocked.has(key)||JSON.stringify(current)!==JSON.stringify(previous)){
        err.textContent='账本已变化或无法读取。请保留输入，重新打开账本核对。';return false
      }
      if(!save(key,data)){err.textContent='未写入，账本和输入均已保留。';return false}
      previous=data;names=nextNames;bills=next;return true
    }
    root.innerHTML = `<section class="no-print"><label>成员（逗号分隔）<input name="names" value="${esc(names.join('，'))}"></label><button class="secondary" id="restart">用此名单新建空账本</button>
      <p id="ledger-mode" role="status"></p>
      <form><div class="grid"><label>付款人 / 退款接收人<select name="who"></select></label>${field('value','金额（元）',100)}</div>
      <label>用途（选填）<input name="memo" maxlength="50" placeholder="例如车费、晚餐"></label><p>分摊人 · 尾分按名单顺序分配</p><div class="actions"></div>
      <label><input type="checkbox" name="custom" style="width:auto"> 按实际金额分摊</label>
      <div id="portions" hidden><div class="grid"></div><p role="status"></p></div>
      <label><input type="checkbox" name="refund" style="width:auto"> 这笔是退款</label>
      <button>记一笔</button></form></section><p role="alert"></p><div class="ledger"></div><div class="result"></div>`
    const form=root.querySelector('form'), err=root.querySelector('[role=alert]'), ledger=root.querySelector('.ledger'), out=root.querySelector('.result')
    const portions=root.querySelector('#portions')
    function split(){
      portions.hidden=!form.elements.custom.checked
      let sum=0
      form.querySelectorAll('[name=people]').forEach((box,i)=>{
        const field=form.elements['part'+i]
        field.disabled=portions.hidden||!box.checked
        field.parentElement.hidden=field.disabled
        if(!field.disabled)sum+=cents(field.value)
      })
      const diff=cents(form.elements.value.value)-sum
      portions.querySelector('p').textContent='已分 '+cash(sum)+' · '+(diff===0?'金额一致':diff>0?'还差 '+cash(diff):'超出 '+cash(-diff))
    }
    form.oninput=split
    function setup(){
      form.elements.who.innerHTML=names.map((n,i)=>`<option value="${i}">${esc(n)}</option>`).join('')
      form.querySelector('.actions').innerHTML=names.map((n,i)=>`<label><input style="width:auto" type="checkbox" name="people" checked value="${i}"> ${esc(n)}</label>`).join('')
      portions.querySelector('.grid').innerHTML=names.map((n,i)=>field('part'+i,esc(n)+'（元）',0)).join('')
      split();render()
    }
    function render(){
      err.textContent=''
      root.querySelector('#ledger-mode').textContent=previous?'当前账本 · '+storageLabel(key)+' · '+bills.length+' 笔':'示例账本 · 记第一笔时自动排除下方两笔示例。'
      const net=names.map(()=>0), advances=names.map(()=>0), statements=names.map(()=>[])
      let paid=0, refunds=0
      ledger.innerHTML=bills.map(({who,value,participants,memo,shares},i)=>{
        if(value<0) refunds-=value
        else paid+=value
        net[who]+=value
        advances[who]+=value
        const count=participants.length, a=Math.abs(value)
        const label='第 '+(i+1)+' 笔'
        statements[who].push({label,memo,amount:(value<0?'收退款 ':'垫付 ')+cash(a)})
        participants.forEach((id,k)=>{
          const share=Math.sign(value)*(shares?shares[k]:Math.floor(a/count)+(k<a%count?1:0))
          net[id]-=share
          statements[id].push({label,memo,amount:(value<0?'退回分摊 ':'承担 ')+cash(Math.abs(share))})
        })
        return `<p>${memo?esc(memo)+' · ':''}${esc(names[who])}${value<0?'收退款':'付'} ${cash(a)} · ${esc(participants.map((j,k)=>names[j]+(shares?' '+cash(shares[k]):'')).join('、'))} 分摊 <button class="secondary no-print" data-copy="${i}">再记同类</button> ${previous?'<button class="secondary no-print" data-row="'+i+'">移除</button>':''}</p>`
      }).join('')
      const balances=net.map((v,i)=>names[i]+' '+(v===0?'已结清':(v>0?'应收':'应付')+cash(Math.abs(v))))
      const details=net.map((v,i)=>names[i]+' · 净垫付 '+cash(advances[i])+' · 分摊 '+cash(advances[i]-v))
      const transfers=[],personal=names.map(()=>[])
      let pos=0
      net.forEach((v,i)=>{
        while(net[i]<0){
          while(net[pos]<=0) pos++
          const n=Math.min(net[pos],-net[i])
          transfers.push(names[i]+' 给 '+names[pos]+' '+cash(n))
          personal[i].push('转给 '+names[pos]+' '+cash(n))
          personal[pos].push('向 '+names[i]+' 收取 '+cash(n))
          net[i]+=n; net[pos]-=n
        }
      })
      if(!transfers.length) transfers.push('已结清')
      const summary='支出 '+cash(paid)+' · 退款 '+cash(refunds)+' · 净支出 '+cash(paid-refunds)
      out.innerHTML='<p class="bill-total">'+summary+'</p><h3>建议转账</h3>'+transfers.map(x=>'<p class="transfer">'+esc(x)+'</p>').join('')+'<p class="muted">'+esc(balances.join(' · '))+'</p><button class="no-print">保存结算图</button>'
      out.querySelector('button').onclick=()=>poster('旅行分账',[summary,...transfers,...balances],{kind:'split',summary:'净支出　'+cash(paid-refunds),sections:[
        {rows:['共 '+names.length+' 人 · 支出 '+cash(paid)+' · 退款 '+cash(refunds)]},
        {title:'建议转账',numbered:true,rows:transfers},
        {title:'成员收支',rows:balances}
      ]})
      const entries=(i,show)=>statements[i].map(({label,memo,amount})=>[label,show&&memo,amount].filter(Boolean).join(' · '))
      out.insertAdjacentHTML('beforeend','<h3>逐人核对</h3><p class="muted">展开姓名查看本人收付。下面是建议转账，未登记实际付款。</p>'+details.map((d,i)=>{
        if(!personal[i].length)personal[i].push('已结清，无需转账')
        return `<details style="margin-bottom:10px;padding:12px;border:1px solid #ccc5b6;border-radius:12px;overflow-wrap:anywhere">
         <summary style="cursor:pointer;font-weight:600">${esc(balances[i])}</summary>
         <p>${esc(d)}</p>
         <div style="background:#e8f2ed;color:#194837;padding:12px;border-radius:8px"><strong>建议收付</strong>${personal[i].map(x=>'<p>'+esc(x)+'</p>').join('')}</div>
         ${entries(i,true).map(row=>'<p>'+esc(row)+'</p>').join('')}
         <label class="no-print"><input type="checkbox" style="width:auto" data-reveal> 导出时附上本人相关的用途备注</label>
         <button class="secondary no-print" data-member="${i}">保存个人对账图</button>
         <button class="secondary no-print" data-statement="${i}">下载个人对账文字</button></details>`
      }).join(''))
      out.querySelectorAll('[data-member]').forEach(btn=>{
        const i=+btn.dataset.member,box=btn.closest('details')
        const rows=()=>entries(i,box.querySelector('[data-reveal]').checked)
        btn.onclick=()=>poster('旅行个人对账',[],{kind:'split',summary:balances[i],sections:[
          {title:'建议收付 · 未登记实际转账',rows:personal[i]},
          {title:'本人收支',rows:[details[i]]},
          {title:'逐笔明细',rows:rows().length?rows():['暂无相关账目']}
        ]})
        box.querySelector('[data-statement]').onclick=()=>{
          const text=[balances[i],details[i],'','建议收付 · 未登记实际转账',...personal[i],'','逐笔明细',...rows()].join('\r\n')
          HZZ.download(new Blob(['\ufeff',text],{type:'text/plain;charset=utf-8'}),'旅行个人对账-'+(i+1)+'.txt')
        }
      })
      if(removed){
        const undo=document.createElement('button')
        undo.className='secondary no-print'
        undo.textContent='撤销上次移除'
        undo.onclick=()=>{const next=bills.slice();next.splice(removed.index,0,removed.bill);if(commit(next)){removed=null;render()}}
        ledger.append(undo)
      }
    }
    root.querySelector('#restart').onclick=()=>{
      const next=lines(root.querySelector('[name=names]').value)
      if(next.length<2 || next.length>100 || new Set(next).size!==next.length){err.textContent='请填写 2 至 100 个不重复姓名。';return}
      if(previous&&bills.length&&!confirm('新账本将替换当前记录，请先保存结算图。继续吗？'))return
      if(commit([],next)){removed=null;form.reset();root.querySelector('[name=names]').value=next.join('，');setup()}
    }
    ledger.onclick=e=>{
      if(e.target.hasAttribute('data-row')){
        const index=+e.target.dataset.row
        const bill=bills[index]
        if(!previous||!commit(bills.filter((_,i)=>i!==index)))return
        removed={index,bill}
        render()
      }
      if(e.target.hasAttribute('data-copy')){
        const bill=bills[+e.target.dataset.copy]
        form.elements.who.value=bill.who
        form.elements.value.value=(Math.abs(bill.value)/100).toFixed(2)
        form.elements.memo.value=bill.memo||''
        form.elements.refund.checked=bill.value<0
        form.elements.custom.checked=!!bill.shares
        form.querySelectorAll('[name=people]').forEach(el=>{
          const pos=bill.participants.indexOf(+el.value)
          el.checked=pos>=0
          form.elements['part'+el.value].value=pos>=0&&bill.shares?(bill.shares[pos]/100).toFixed(2):0
        })
        split()
        form.elements.value.focus()
        form.elements.value.select()
      }
    }
    form.onsubmit=e=>{
      e.preventDefault()
      const participants=new FormData(form).getAll('people').map(Number), value=cents(form.elements.value.value)
      if(!participants.length||!value){err.textContent='请选择分摊人并填写正数金额。';return}
      if(lines(root.querySelector('[name=names]').value).join('，')!==names.join('，')){
        err.textContent='名单已改动，请先新建账本，或恢复当前成员名单。';return
      }
      const bill={who:+form.elements.who.value,participants,memo:form.elements.memo.value.trim(),value:form.elements.refund.checked?-value:value}
      if(form.elements.custom.checked){
        bill.shares=participants.map(i=>cents(form.elements['part'+i].value))
        if(bill.shares.reduce((a,b)=>a+b,0)!==value){err.textContent='分摊金额合计必须等于本笔金额。';return}
      }
      if(!previous&&!confirm('将用当前名单开始正式记账，只保存这一笔，不带入示例。继续吗？'))return
      if(!commit([...(previous?bills:[]),bill]))return
      form.elements.memo.value=''
      form.elements.refund.checked=false
      render()
    }
    setup()
  })

  // @include 5
  register(5,root=>{
    root.innerHTML=`<div class="no-print"><label>粘贴自己的文字<textarea rows="4" maxlength="4000">春风又绿江南岸，明月何时照我还</textarea></label>
      <p class="muted">逐字点选要遮盖的部分，连续选中可组成词组。再次点选可取消。</p>
      <div class="actions"><label>自动挖空间隔<select name="interval"><option value="2">每 2 字</option><option selected value="3">每 3 字</option><option value="5">每 5 字</option></select></label>
      <button class="secondary" id="auto-blank">按间隔重选</button><span role="status"></span></div>
      <label>重点词（多个词用逗号隔开）<input name="words" maxlength="300" placeholder="春风，明月"></label>
      <button class="secondary" id="word-blank">追加遮盖所有匹配词</button><p role="alert"></p>
      <div class="tokens" style="white-space:pre-wrap;line-height:2.8"></div>
      <div class="actions"><button>显示答案</button><button class="secondary">清空选区</button><button class="secondary">打印练习与答案</button></div></div>
      <div class="result" style="white-space:pre-wrap;overflow-wrap:anywhere"></div>
      <button type="button" class="secondary no-print" id="recite">进入自测</button>
      <div class="solution" style="break-before:page;white-space:pre-wrap;overflow-wrap:anywhere"></div>
      <style>@media screen {.solution[data-hidden]{display:none}}</style>`
    const text=root.querySelector('textarea'), tokens=root.querySelector('.tokens'),out=root.querySelector('.result'), answer=root.querySelector('.solution')
    const recite=root.querySelector('#recite'),editor=tokens.parentElement
    recite.onclick=()=>{
      if(!editor.hidden&&!selected.size){root.querySelector('[role=alert]').textContent='先选择要背的字词。';return}
      editor.hidden=!editor.hidden
      root.classList.toggle('testing',editor.hidden)
      recite.textContent=editor.hidden?'返回编辑':'进入自测'
      answer.setAttribute('data-hidden','')
      show.textContent='显示答案'
      if(editor.hidden){recite.after(show);show.classList.add('no-print')}
      else clear.before(show)
      if(editor.hidden)startPractice()
      else update()
      out.scrollIntoView({block:'nearest'})
    }
    const [show,clear,printBtn]=root.querySelectorAll('.actions button:not(#auto-blank)')
    let chars=[], selected=new Set()
    function startPractice(){
      const blanks=[]
      for(let i=0;i<chars.length;i++){
        if(!selected.has(i))continue
        const start=i
        while(selected.has(i+1))i++
        blanks.push({start,end:i,expected:chars.slice(start,i+1).join('')})
      }
      let targets=new Set(blanks)
      function round(){
        answer.setAttribute('data-hidden','');show.textContent='显示答案'
        out.innerHTML='<style>.gap-paper{white-space:pre-wrap;overflow-wrap:anywhere;font:19px/2.7 serif;padding:12px;background:#fffbef;border-radius:12px}.gap-paper input{display:inline-block;min-width:0;max-width:100%;box-sizing:border-box;text-align:center;padding:7px 3px;font:17px system-ui;border:1px solid #b79d6c;border-bottom:2px solid #836535;background:#fff;color:#273e33;border-radius:6px}.gap-paper input[aria-invalid=true]{border-color:#a7371e;background:#ffece6}.gap-paper input[aria-invalid=false]{border-color:#12624e;background:#e1f3eb}.gap-paper sup{font:13px system-ui;color:#805228}.gap-paper mark{font-size:15px;display:inline-block;max-width:100%;line-height:1.5;padding:2px 5px;border-radius:5px}.gap-paper mark:empty{display:none}.gap-paper input{flex-shrink:1}.gap-paper~[role=status]{font-size:15px;line-height:1.7}.gap-paper~[role=status] span{display:inline-block;margin:3px 3px 3px 0;padding:4px 6px;border-radius:6px;background:#f0e8d8}.gap-paper~[role=status] span:first-child{background:#d7ede3;color:#154f3e}.gap-paper~.actions button{padding:9px 6px;font-size:14px}</style><h3>默写练习</h3><p class="muted">连续空格算一题，逐题核对。返回编辑会清空作答。</p><div class="gap-paper"></div><p role="status"></p><div class="actions"><button id="grade">核对作答</button><button id="retry" hidden>重练错漏</button><button id="again" class="secondary">全部重练</button></div>'
        const sheet=out.querySelector('.gap-paper'),status=out.querySelector('[role=status]'),retry=out.querySelector('#retry')
        const controls=[]
        let pos=0
        for(const [index,blank] of blanks.entries()){
          sheet.append(chars.slice(pos,blank.start).join(''));pos=blank.end+1
          if(!targets.has(blank)){sheet.append(blank.expected);continue}
          const label=document.createElement('sup'),input=document.createElement('input'),feedback=document.createElement('mark')
          label.textContent=String(index+1)
          input.setAttribute('aria-label','第 '+(index+1)+' 空')
          input.autocomplete='off';input.spellcheck=false
          input.style.width=Math.min(22,Math.max(3,blank.end-blank.start+2))+'em'
          controls.push({blank,input,feedback})
          const unit=document.createElement('span')
          unit.style.cssText='display:inline-flex;align-items:center;vertical-align:middle;max-width:100%;gap:3px'
          unit.append(label,input);sheet.append(unit,feedback)
        }
        sheet.append(chars.slice(pos).join(''))
        function progress(){
          status.textContent='已填 '+controls.filter(row=>row.input.value.trim()).length+' / '+controls.length+' 题'
        }
        sheet.oninput=()=>{
          if(out.dataset.graded==='yes'){
            for(const {input,feedback} of controls){input.removeAttribute('aria-invalid');feedback.textContent=''}
            out.dataset.graded='';retry.hidden=true
          }
          progress()
        }
        out.querySelector('#grade').onclick=()=>{
          const missed=new Set()
          let empty=0
          for(const {blank,input,feedback} of controls){
            const value=input.value.trim(),correct=value===blank.expected
            if(!value)empty++
            if(!correct)missed.add(blank)
            input.setAttribute('aria-invalid',String(!correct))
            feedback.textContent=correct?'✓':(value?'错':'未答')+' · '+blank.expected
          }
          status.innerHTML=`<span>答对 ${controls.length-missed.size} / ${controls.length} 题</span> <span>答错 ${missed.size-empty}</span> <span>未答 ${empty}</span>`
          out.dataset.graded='yes';retry.hidden=!missed.size
          retry.onclick=()=>{targets=missed;round();out.scrollIntoView({block:'start'})}
        }
        out.querySelector('#again').onclick=()=>{targets=new Set(blanks);round()}
        out.dataset.graded='';progress()
      }
      round()
    }
    function update(){
      root.querySelector('[role=alert]').textContent=''
      root.querySelector('[role=status]').textContent='已挖空 '+selected.size+' 字'
      answer.setAttribute('data-hidden','');show.textContent='显示答案'
      out.innerHTML='<h3>练习</h3>'+chars.map((c,i)=>selected.has(i)?'＿':esc(c)).join('')
      answer.innerHTML='<h3>答案</h3>'+chars.map((c,i)=>selected.has(i)?'<mark>'+esc(c)+'</mark>':esc(c)).join('')
      tokens.querySelectorAll('button').forEach(b=>{
        const yes=selected.has(+b.dataset.idx)
        b.setAttribute('aria-pressed',String(yes));b.className=yes?'':'secondary'
        b.style.background=yes?'#176253':'#f1f4f1';b.style.color=yes?'#fff':'#23342e'
      })
    }
    function build(){
      chars=Array.from(text.value);selected.clear()
      tokens.innerHTML=chars.map((c,i)=>/[\p{L}\p{N}]/u.test(c)?`<button style="display:inline-block;width:auto;min-height:0;padding:5px;margin:1px" data-idx="${i}">${esc(c)}</button>`:esc(c)).join('')
      update()
    }
    root.querySelector('#auto-blank').onclick=()=>{
      const step=+root.querySelector('[name=interval]').value
      selected.clear()
      tokens.querySelectorAll('button').forEach((b,i)=>{if((i+1)%step===0) selected.add(+b.dataset.idx)})
      update()
    }
    root.querySelector('#word-blank').onclick=()=>{
      const words=[...new Set(lines(root.querySelector('[name=words]').value))]
      if(!words.length){root.querySelector('[role=alert]').textContent='请先输入需要遮盖的词。';return}
      const missing=[]
      for(const word of words){
        const letters=Array.from(word)
        let found=false
        for(let i=0;i<=chars.length-letters.length;i++){
          if(letters.every((ch,k)=>ch===chars[i+k])){
            letters.forEach((ch,k)=>{if(/[\p{L}\p{N}]/u.test(ch)){selected.add(i+k);found=true}})
          }
        }
        if(!found) missing.push(word)
      }
      update()
      if(missing.length) root.querySelector('[role=alert]').textContent='未找到可遮盖的文字：'+missing.join('、')
    }
    text.oninput=build
    tokens.onclick=e=>{
      if(e.target.dataset.idx==null)return
      const i=+e.target.dataset.idx
      if(selected.has(i))selected.delete(i);else selected.add(i)
      update()
    }
    show.onclick=()=>{show.textContent=answer.toggleAttribute('data-hidden')?'显示答案':'隐藏答案'}
    const includeAnswer=document.createElement('input')
    includeAnswer.type='checkbox';includeAnswer.style.width='auto'
    const choice=document.createElement('label')
    choice.append(includeAnswer,' 附上单独答案页')
    const printExercise=printable(root,()=>[
      {title:'背书练习',blocks:[chars.map((c,i)=>selected.has(i)?'＿':c).join('')]},
      ...(includeAnswer.checked?[{title:'答案',blocks:[chars.join('')]}]:[])
    ])
    clear.onclick=build;printBtn.onclick=printExercise
    printBtn.textContent='打印练习 / PDF'
    printBtn.before(choice)
    build()
  })

  // @include 6
  register(6,root=>{
    let schedule=[], totals=[], size=0, courts=0, rounds=0, departures=new Map()
    let roster=[],startTime=null,duration=0,gap=0
    const player=i=>roster.length?i+'号'+roster[i-1]:String(i)
    function timeLabel(minutes){
      const clock=[Math.floor(minutes/60)%24,minutes%60].map(n=>String(n).padStart(2,'0')).join(':')
      return (minutes>=1440?'第'+(1+Math.floor(minutes/1440))+'天 ':'')+clock
    }
    function generate(start,excluded){
      const ids=Array.from({length:size},(_,i)=>i+1)
      const active=ids.filter(i=>!excluded.has(i))
      requireOk(active.length>=4,'剩余人数不足 4 人，无法双打。')
      const prior=new Map(departures)
      departures=new Map([...excluded].map(i=>[i,Math.min(prior.get(i)??start,start)]))
      const count=Array(size+1).fill(0), pairs=new Map(), last=Array(size+1).fill(0)
      function pair(a,b){return Math.min(a,b)+':'+Math.max(a,b)}
      function record(matches,r){
        for(const m of matches){
          m.forEach(i=>{count[i]++;last[i]=r+1})
          for(const k of [0,2]){
            const key=pair(m[k],m[k+1]);pairs.set(key,(pairs.get(key)||0)+1)
          }
        }
      }
      schedule=schedule.slice(0,start)
      schedule.forEach(record)
      for(let r=start;r<rounds;r++){
        const pool=active.slice().sort((a,b)=>count[a]-count[b]||last[a]-last[b]||((a+r)%size)-((b+r)%size)).slice(0,4*Math.min(courts,Math.floor(active.length/4)))
        const teams=[]
        while(pool.length){
          const a=pool.shift()
          let pick=0
          for(let i=1;i<pool.length;i++)if((pairs.get(pair(a,pool[i]))||0)<(pairs.get(pair(a,pool[pick]))||0))pick=i
          teams.push([a,pool.splice(pick,1)[0]])
        }
        const matches=[]
        for(let i=0;i<teams.length;i+=2)matches.push([...teams[i],...teams[i+1]])
        schedule.push(matches);record(matches,r)
      }
      const appearances=active.map(i=>count[i])
      const repeats=[...pairs.values()].reduce((sum,n)=>sum+n-1,0)
      totals=ids.map(i=>(roster.length?player(i):i+' 号')+' · 上场 '+count[i]+' 次，轮空 '+((departures.get(i)??rounds)-count[i])+' 次'+(excluded.has(i)?'（已退赛）':''))
      const minGames=Math.min(...appearances),maxGames=Math.max(...appearances)
      totals.unshift('在赛球员'+(minGames===maxGames?'均出场 '+minGames:'出场 '+minGames+'–'+maxGames)+' 次 · 重复搭档 '+repeats+' 次（含已赛轮次）')
    }
    function display(out,locked=0,except=''){
      const roundsForImage=[]
      const rows=schedule.map((matches,r)=>{
        const playing=new Set(matches.flat()), rests=[]
        for(let i=1;i<=size;i++) if(!playing.has(i) && r<(departures.get(i)??rounds)) rests.push(i)
        const start=startTime+r*(duration+gap)
        const slot=startTime===null?'':timeLabel(start)+'–'+timeLabel(start+duration)+'　'
        const games=matches.map(([a,b,c,d],k)=>'场 '+(k+1)+'　'+player(a)+'、'+player(b)+'  vs  '+player(c)+'、'+player(d))
        if(rests.length)games.push('轮空　'+rests.map(player).join('、'))
        roundsForImage.push({title:'第 '+(r+1)+' 轮　'+slot,rows:[games.join('\n')]})
        return '第 '+(r+1)+' 轮　'+slot+matches.map(([a,b,c,d],k)=>'场 '+(k+1)+'：'+player(a)+'、'+player(b)+' vs '+player(c)+'、'+player(d)).join('　')+(rests.length?'　轮空：'+rests.map(player).join('、'):'')
      })
      const previous=Number(out.querySelector('[data-player]')?.value)||1
      out.innerHTML=`<section class="no-print" style="background:#edf4ed;border:1px solid #b0c9bc;padding:14px;border-radius:14px;margin-bottom:18px">
        <label>我的赛程<select data-player>${Array.from({length:size},(_,k)=>'<option value="'+(k+1)+'">'+esc(player(k+1))+'</option>').join('')}</select></label>
        <div data-personal aria-live="polite"></div><button class="secondary" data-personal-save>保存个人赛程图</button>
        <p class="muted">图片包含自己的场次、搭档与对手称呼。</p></section><h3>对阵表</h3>${rows.map((t,i)=>'<p class="court-row"><b>'+esc(roundsForImage[i].title)+'</b><span>'+esc(t.slice(roundsForImage[i].title.length).trim())+'</span></p>').join('')}<h3>出场统计</h3><div class="grid">${totals.map(t=>'<span>'+esc(t)+'</span>').join('')}</div>
        <div class="no-print"><h3>退赛后重排</h3>${field('locked','锁定已赛轮数',locked,'int')}<label>全部退赛号码（逗号分隔，保留此前退赛者）<input name="excluded" value="${esc(except)}"></label>
        <div class="actions"><button>重排未来轮次</button><button class="secondary">保存排场图</button></div></div>`
      const [change,download]=out.querySelectorAll('.actions button')
      const person=out.querySelector('[data-player]'),own=out.querySelector('[data-personal]')
      person.value=String(Math.min(previous,size))
      function showPlayer(){
        const id=Number(person.value),partners=new Set(),sections=[]
        let played=0,rest=0
        schedule.forEach((matches,r)=>{
          if(r>=(departures.get(id)??rounds))return
          const court=matches.findIndex(m=>m.includes(id))
          const title=roundsForImage[r].title.trim().replace(/第(\d+)天 (\d+:\d+)–第\1天 /,'第$1天 $2–')
          if(court<0){
            rest++
            sections.push({title,rows:['轮空 · 本轮休息']})
            return
          }
          const match=matches[court],pos=match.indexOf(id),partner=match[pos^1]
          const opponents=pos<2?match.slice(2):match.slice(0,2)
          played++;partners.add(partner)
          sections.push({title,rows:['场 '+(court+1)+' · 搭档 '+player(partner),'对手 '+opponents.map(player).join('、')]})
        })
        if(departures.has(id))sections.push({title:'退赛',rows:['从第 '+(departures.get(id)+1)+' 轮起不再参赛']})
        const summary='上场 '+played+' 次 · 轮空 '+rest+' 次 · '+partners.size+' 位搭档'
        own.innerHTML='<p><strong>'+summary+'</strong></p><div role="region" style="max-height:310px;overflow:auto;margin:10px 0" tabindex="0" aria-label="逐轮赛程">'+sections.map(({title,rows})=>
          '<div style="padding:9px 12px;margin:6px 0;background:white;border-left:4px solid '+(rows.length===2?'#166052':'#c48c50')+';overflow-wrap:anywhere"><b>'+esc(title).split('　').map(part=>'<span style="display:inline-block">'+part+'</span>').join(' ')+'</b><br>'+rows.map(esc).join('<br>')+'</div>').join('')+'</div>'
        out.querySelector('[data-personal-save]').onclick=()=>poster('双打赛程 · '+player(id),[],{kind:'sport',summary,sections})
      }
      person.onchange=showPlayer;showPlayer()
      change.onclick=()=>{
        const n=out.querySelector('[name=locked]').value, raw=out.querySelector('[name=excluded]').value, ids=lines(raw).map(Number)
        if(!/^\d+$/.test(n)||+n>=rounds||ids.some(i=>!Number.isInteger(i)||i<1||i>size)){ui.err.textContent='请检查已赛轮数和退赛号码。';return}
        if(+n<locked){ui.err.textContent='已锁定前 '+locked+' 轮，不能回退。重新生成可从头开始。';return}
        if(new Set(ids).size!==ids.length||[...departures.keys()].some(i=>!ids.includes(i))){ui.err.textContent='请保留之前退赛的号码，每人只填一次。';return}
        try{generate(+n,new Set(ids));display(out,+n,raw);ui.err.textContent=''}catch(e){ui.err.textContent=e.message}
      }
      download.onclick=()=>poster('羽毛球双打轮转',[],{kind:'sport',summary:size+' 人报名 · '+rounds+' 轮 · 每轮 '+duration+' 分钟',sections:[
        ...roundsForImage,{title:'出场统计',rows:totals}
      ]})
    }
    const ui=mount(root,`<div class="grid">${field('size','人数（4–100）',8,'int')}${field('courts','场地数',1,'int')}${field('rounds','轮次（1–60）',4,'int')}</div>
      <label>球员名单（选填，按号码顺序，用逗号或换行分隔）<textarea name="roster" rows="2" placeholder="小林，小乔，小宋，小陈"></textarea></label>
      <div class="grid"><label>开场时间（选填）<input type="time" name="begin"></label>${field('duration','每轮时长（分钟）',15,'int')}${field('gap','换场休息（分钟）',3,'int')}</div><p class="muted">优先均衡出场，尽量减少重复搭档。人数不足时自动减少启用场地。</p><button>生成排场</button>`,(v,out)=>{
      size=+v('size');courts=+v('courts');rounds=+v('rounds')
      requireOk(size>=4&&size<=100&&courts>0&&rounds>=1&&rounds<=60,'请检查人数、场地数与轮次。')
      roster=lines(v('roster'))
      requireOk(!roster.length || roster.length===size,'名单人数与参赛人数不同，请核对。')
      requireOk(roster.every(x=>x.length<=20),'球员称呼请控制在 20 字以内。')
      duration=+v('duration');gap=+v('gap')
      requireOk(duration>=1 && duration<=180 && gap<=60,'每轮请填 1–180 分钟，换场休息不超过 60 分钟。')
      const [hour,minute]=v('begin').split(':').map(Number)
      startTime=v('begin')?60*hour+minute:null
      generate(0,new Set());display(out)
    },false)
    ui.run()
  })
  // @include all
})()
