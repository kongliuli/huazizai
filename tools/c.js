/* 化自在 19–30 · 本机离线工具 */
(() => {
  const field=(key,label,value='',type='text',attrs='')=>`<label>${label}<input name="${key}" type="${type}" value="${esc(String(value))}" ${type==='number'?((attrs.includes('min=')?'':'min="0" ')+(attrs.includes('step=')?'':'step="any"')):''} ${attrs} required></label>`;
  const num=(k,l,v,a='')=>field(k,l,v,'number',a);
  const pick=(key,label,values)=>`<label>${label}<select name="${key}">${values.map(([v,t])=>`<option value="${v}">${t}</option>`).join('')}</select></label>`;
  const btn=(id,text)=>`<button type="button" class="secondary" data-op="${id}">${text}</button>`;
  const day=(n=0)=>{const d=new Date();d.setDate(d.getDate()+n);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')};
  const fmt=v=>v.toFixed(2);
  const locationLabel=key=>typeof storageLabel==='function'?storageLabel(key):'本机';
  const hook=(host,fn)=>host.querySelectorAll('[data-op]').forEach(b=>b.onclick=()=>fn(...b.dataset.op.split(':')));
  function form(root,fields,title,action,note=''){
    root.innerHTML=`<form class="no-print"><div class="grid">${fields}</div><p class="muted">${note}</p><div class="actions"><button>${title}</button></div></form><div class="result" aria-live="polite"></div>`;
    const f=root.querySelector('form'), out=root.querySelector('.result');
    f.onsubmit=e=>{e.preventDefault();const d=Object.fromEntries(new FormData(f)); for(const el of f.elements){if(el.type==='number')d[el.name]=el.valueAsNumber; if(el.type==='text'){d[el.name]=el.value.trim();if(el.required&&!d[el.name]){el.focus();return}}}action(d,out,f)};
    return [f,out];
  }
  // @include 19,20,29
  function exportEstimate(out,title,kind,summary,sections){
    const button=document.createElement('button')
    button.className='secondary no-print';button.type='button';button.textContent='下载比较图'
    button.onclick=()=>poster(title,[],{kind,summary,sections})
    out.append(button)
  }
  // @include 19,20
  const ceilDiv=(a,b)=>a<=0n?0n:(a+b-1n)/b
  function money(value,den=1n){
    const v=BigInt(value),abs=v<0n?-v:v
    const cents=(abs*2n+den)/(2n*den)
    if(!cents&&abs)return v<0n?'-不足 ¥0.01':'不足 ¥0.01'
    return (v<0n?'-':'')+'¥'+(cents/100n)+'.'+String(cents%100n).padStart(2,'0')
  }
  function prepareEstimate(form){
    for(const input of form.querySelectorAll('input[type=number]')){
      if(!input.max)input.max='10000000'
      if(input.step==='any')input.step=['x','y','z','kg','divisor','firstKg','nextKg'].includes(input.name)?'0.000001':'0.01'
    }
    form.oninput=()=>form.nextElementSibling.replaceChildren()
    form.requestSubmit()
  }
  // @include 19
  register(19,root=>{
    const [f]=form(root,num('cost','进货成本（元）',35)+num('pack','包装（元）',2)+num('ship','运费（元）',6)+num('fee','抽佣比例（%）',8,'max="99.99"')+pick('base','抽佣基数',[['sale','实际售价'],['fixed','指定金额']])+num('amount','指定抽佣基数（元）',50)+num('refund','退款净损失摊销（元/单）',0)+num('subsidy','额外到手补贴（元/单）',0)+num('price','计划促销价（元）',49)+num('coupon','试算商家券（元/单，默认不发券）',0)+num('target','每单目标利润（元）',5)+num('orders','预计订单数',100,'min="1" max="10000000" step="1"')+num('budget','整场推广费（元）',0),'重算底价',(d,out)=>{
      const [cost,pack,ship,refund,subsidy,price,target,budget,amount,fee]=
        ['cost','pack','ship','refund','subsidy','price','target','budget','amount','fee'].map(k=>Math.round((d[k]||0)*100))
      const n=BigInt(d.orders),rate=BigInt(fee),fixed=d.base==='fixed'
      const expense=BigInt(cost+pack+ship+refund-subsidy)
      const factor=fixed?10000n:10000n-rate
      const per=expense*10000n+(fixed?BigInt(amount)*rate:0n)
      const minimum=(goal,ad)=>ceilDiv((per+BigInt(goal)*10000n)*n+ad*10000n,factor*n)
      const floor=minimum(0,0n),targetPrice=minimum(target,0n)
      const campaignFloor=minimum(0,BigInt(budget)),campaignTarget=minimum(target,BigInt(budget))
      const commission=BigInt(fixed?amount:price)*rate
      const margin=BigInt(price)*factor-per,profit=margin*n-BigInt(budget)*10000n
      const coupon=BigInt(Math.round((d.coupon||0)*100)),sale=BigInt(price)-coupon
      if(sale<0n){out.textContent='商家券金额不能超过计划促销价';return}
      const after=profit-coupon*factor*n
      const comparison=[
        BigInt(price)<campaignFloor?'计划价未保本，无让利空间':'保本最多可发券 '+money(BigInt(price)-campaignFloor),
        '券后售价 '+money(sale)+' · '+(sale<campaignFloor?'低于保本价':sale<campaignTarget?'已保本，未达目标':'达到目标利润'),
        '券后整场'+(after<0n?'亏损 ':'结余 ')+money(after<0n?-after:after,10000n)+' · 比不发券少 '+money(profit-after,10000n),
        '按每单用券、订单量不变估算，'+(fixed?'指定抽佣基数不变':'按券后售价计佣')
      ]
      const gap=goal=>goal<=price?'计划价已达目标':'还需提价 '+money(goal-BigInt(price))
      const promo=margin>0n?ceilDiv(BigInt(budget)*10000n,margin):null
      const pace=!budget?'未设置推广费':promo===null?'当前单笔无正结余，增加订单不能收回推广费。':'至少 '+promo+' 单收回推广费，'+(promo>n?'还差 '+(promo-n)+' 单':'预计订单数已足够')
      out.innerHTML=`<h3>保本售价 ${money(floor)}</h3>
        <p>达到目标利润 ${money(target)} 的最低售价 ${money(targetPrice)} · ${gap(targetPrice)}</p>
        <p>计划价每单${margin>=0n?'结余':'亏损'} ${money(margin<0n?-margin:margin,10000n)} · 佣金 ${money(commission,10000n)}</p>
        <p>退款损失 ${money(refund)} · 补贴 ${money(subsidy)}</p>
        <section><h3>整场预估 · ${n} 单</h3>
        <p>销售额 ${money(BigInt(price)*n)} · 推广费 ${money(budget)}</p>
        <p>扣除推广费后${profit>=0n?'结余':'亏损'} ${money(profit<0n?-profit:profit,10000n)} · 每单 ${money(profit,n*10000n)}</p>
        <p>计入推广费的保本售价 ${money(campaignFloor)}</p>
        <p>计入推广费后，每单仍赚 ${money(target)} 的最低售价 ${money(campaignTarget)} · ${gap(campaignTarget)}</p>
        <p>${pace}</p></section>
        <section><h3>商家券试算 · 含推广费</h3>${comparison.map(s=>'<p>'+s+'</p>').join('')}</section>`
      exportEstimate(out,'电商促销底价','campaign','整场预计'+(profit<0n?'亏损 ':'结余 ')+money(profit<0n?-profit:profit,10000n),[
        {title:'每单定价 · 含推广费',rows:[
          {left:'计划促销价',right:money(price)},
          {left:'保本售价',right:money(campaignFloor)},
          {left:'每单目标利润 '+money(target),right:'最低 '+money(campaignTarget)},
          gap(campaignTarget)]},
        {title:'整场 · '+n+' 单',rows:[{left:'销售额',right:money(BigInt(price)*n)},{left:'推广费',right:money(budget)},pace]},
        {title:'商家券试算 · 含推广费',rows:comparison},
        {title:'单笔成本 · 未计推广费',rows:[
          '进货 '+money(cost)+' · 包装 '+money(pack)+' · 运费 '+money(ship),
          '退款损失 '+money(refund)+' · 补贴 '+money(subsidy),
          '按'+(fixed?'固定基数 '+money(amount):'实际售价')+' × '+d.fee+'% 计佣，计划价佣金 '+money(commission,10000n),
          '不含其他税费和平台特殊规则。']}
      ])
    },'单笔目标不含推广费。佣金按比例保留精度，汇总后显示至分，最低售价向上取到分。未计其他税费或平台特殊规则。');
    const change=()=>{f.elements.amount.disabled=f.elements.base.value!=='fixed';f.elements.amount.parentElement.hidden=f.elements.amount.disabled};
    f.elements.base.onchange=change;change();prepareEstimate(f);
  });
  // @include 20
  register(20,root=>{
    const [f]=form(root,num('x','长（厘米）',40,'min="0.01"')+num('y','宽（厘米）',30,'min="0.01"')+num('z','高（厘米）',20,'min="0.01"')+num('kg','实际重量（千克）',2)+num('divisor','承运商系数（立方厘米/千克）',6000,'min="0.01"')+pick('step','计费重进位',[['1','向上取整千克'],['0.5','向上取半千克'],['0.1','向上取百克'],['0','不进位']])+num('count','相同包裹数量',1,'min="1" max="100000" step="1"')+num('firstKg','每件首重（千克）',1,'min="0.01"')+num('firstFee','首重费（元）',10)+num('nextKg','续重单位（千克）',1,'min="0.01"')+num('nextFee','每单位续重费（元）',3),'估算计费重',(d,out)=>{
      // Mass in millionths of a kg. Keep the exact volumetric fraction until billing.
      const unit=v=>BigInt(Math.round(v*1e6))
      const div=unit(d.divisor)*1000000n
      const volume=unit(d.x)*unit(d.y)*unit(d.z)
      const actual=unit(d.kg)*div
      const step=unit(+d.step)
      const weight=actual>volume?actual:volume
      const roundWeight=w=>step?ceilDiv(w,div*step)*div*step:w
      const increments=w=>ceilDiv(w-unit(d.firstKg)*div,unit(d.nextKg)*div)
      const billed=roundWeight(weight)
      const extra=increments(billed)
      const first=BigInt(Math.round(d.firstFee*100)),next=BigInt(Math.round(d.nextFee*100))
      const freight=first+extra*next,count=BigInt(d.count)
      const kg=v=>v>0n&&v<div?'不足 0.000001':(String(v/div/1000000n)+'.'+String(v/div%1000000n).padStart(6,'0')).replace(/\.?0+$/,'')
      const ceiling=unit(d.firstKg)+extra*unit(d.nextKg)
      const allowed=step?ceiling/step*step:ceiling
      const spare=allowed*div-weight
      const room='外箱尺寸不变，单件实重还可增加 '+kg(allowed*div-actual)+' kg 才到本档上限'
      const comparison=[]
      if(count>1n){
        const combined=roundWeight(weight*count)
        const fee=first+increments(combined)*next
        const saving=freight*count-fee
        comparison.push('分寄首重合计 '+money(first*count)+' · 续重合计 '+money(extra*next*count),
          '合寄计费重 '+kg(combined)+' kg · 费用 '+money(fee),
          saving===0n?'两种方式同价':'合寄比逐件寄'+(saving>0n?'省 ':'多付 ')+money(saving>0n?saving:-saving),
          '假设合箱后总实重和总体积不变、只收一次首重，未计附加费。请按实际外箱复算。')
      }
      out.innerHTML=`<h3>单件计费重 ${kg(billed)} 千克</h3><p>${count} 件合计 ${kg(billed*count)} 千克 · 单件计费重相加</p>
        <section><h3>运费合计 ${money(freight*count)}</h3>
        <p>每件 ${money(freight)} = 首重 ${money(first)} + ${extra} 个续重单位 × ${money(next)}</p></section>
        <p>体积重 ${kg(volume)} 千克 · 实重 ${d.kg} 千克 · ${volume>actual?'按体积重':actual>volume?'按实重':'两者相同'}</p>
        <p>${step?'向上进位至 '+d.step+' 千克':'不进位'}。按本档费用，单件重量上限 ${kg(allowed*div)} 千克，距上限 ${kg(spare)} 千克。</p>
        <p>${room}</p>${comparison.length?'<section><h3>合寄试算</h3>'+comparison.map(s=>'<p>'+s+'</p>').join('')+'</section>':''}`;
      exportEstimate(out,'寄件运费估算','freight',count+' 件合计 '+money(freight*count),[
        {title:'单件计费重 '+kg(billed)+' kg',rows:[
          d.x+' × '+d.y+' × '+d.z+' 厘米 · 系数 '+d.divisor,
          {left:'实际重量',right:d.kg+' kg',bar:Number(actual)/Number(weight||1n)},
          {left:'体积重量',right:kg(volume)+' kg',bar:Number(volume)/Number(weight||1n)},
          step?'取较大值，向上取至 '+d.step+' kg':'取较大值，不进位']},
        {title:'单件费用 '+money(freight),rows:[
          {left:'首重 '+d.firstKg+' kg',right:money(first)},
          {left:'续重 '+extra+' × '+money(next)+' / '+d.nextKg+' kg',right:money(extra*next)},
          '本档重量上限 '+kg(allowed*div)+' kg · 余量 '+kg(spare)+' kg',
          room,'逐件计费，续重不足一单位按一个计，未含附加费。']},
        ...(comparison.length?[{title:'合寄试算',rows:comparison}]:[])
      ])
    },'每件单独计费，续重不足一单位按一个计。不含附加费。尺寸、重量和系数支持六位小数，显示截到六位，费用按原始精度计算。');
    prepareEstimate(f);
  });
  // @include 21,23,24
  const listPolicies={};
  // @include 21
  const stages=['待搬运','已送达','已拆箱'];
  listPolicies[21]={
    placeholder:'搜索箱号、房间、物品',
    searchText:d=>[d.name,d.room,d.list].join(' '),
    exportLabel:n=>'导出公开交接单（'+n+' 箱）',
    exportRows(rows,category){
      const rooms=new Map()
      for(const {d} of rows){
        const room=d.room.trim()
        if(!rooms.has(room))rooms.set(room,[])
        rooms.get(room).push(d)
      }
      const sections=Array.from(rooms,([room,boxes])=>({
        title:room+' · '+boxes.length+' 箱 · 待搬运 '+boxes.filter(d=>!d.stage).length+' 箱',
        checks:true,rows:boxes.map(d=>d.name+' · '+category(d)+(d.list?'\n'+d.list:''))
      }))
      poster('搬家公开交接单',[],{kind:'box',summary:'当前清单 · '+rooms.size+' 个房间 · '+rows.length+' 箱',sections})
    },
    options:()=>stages,category:d=>stages[d.stage||0],
    before(d,editing){if(editing)d.stage=editing.stage||0},
    header:(items,rows,category)=>stages.map(s=>s+' '+items.filter(d=>category(d)===s).length+' 箱').join(' · '),
    detail:(d,category)=>'<p>'+category(d)+'</p>',
    tag:i=>btn('tag:'+i,'下载公开标签'),
    action:(d,i)=>btn('stage:'+i,'改为'+stages[((d.stage||0)+1)%3]),
    handle(op,d,replace){
      if(op==='stage'){replace({...d,stage:((d.stage||0)+1)%3});return true}
      if(op==='tag'){
        const items=d.list.split(/[、,，\n]/).map(s=>s.trim()).filter(Boolean)
        poster(d.name,[],{kind:'box',summary:'送至　'+d.room,sections:[
          {title:'箱内物品 · '+items.length+' 项',checks:true,rows:items}
        ]});return true
      }
    }
  };
  // @include 23
  function pantryEstimate(d){
    const elapsed=d.asOf?Math.max(0,(Date.parse(day())-Date.parse(d.asOf))/86400000):0
    const balance=Math.max(0,d.stock-elapsed*d.weekly/7)
    return {balance:+balance.toFixed(3),need:+Math.max(0,2*d.weekly-balance).toFixed(3)}
  }
  listPolicies[23]={
    placeholder:'搜索物品、单位、补货日期',
    options:()=>['已经到期','未来 7 天内','暂无近期需求'],
    category:(d,options)=>options[!d.due||d.due>day(7)?2:d.due<=day()?0:1],
    before(d,editing){
      const unchanged=editing&&editing.stock===d.stock&&editing.weekly===d.weekly&&editing.unit===d.unit
      d.asOf=unchanged?editing.asOf:day()
      if(d.weekly>0&&d.stock/d.weekly<=10000){
        const days=Math.floor(7*d.stock/d.weekly)
        d.empty=unchanged&&editing.due?editing.empty||editing.due:day(days)
        d.due=new Date(Date.parse(d.empty)-(d.advance||0)*86400000).toISOString().slice(0,10)
      }
    },
    sort:(a,b)=>(a.d.due||'9999-12-31').localeCompare(b.d.due||'9999-12-31')||a.d.unit.localeCompare(b.d.unit,'zh'),
    header:items=>'7 天内需补货（含到期） '+items.filter(d=>d.due&&d.due<=day(7)).length+' 项',
    exportRows(rows,category){
      const groups=new Map()
      for(const {d} of rows){
        const label=category(d)
        if(!groups.has(label))groups.set(label,[])
        const {balance,need}=pantryEstimate(d)
        groups.get(label).push({left:d.name+(d.asOf?' · 预计剩余 ':' · 录入库存 ')+balance+' '+d.unit+'\n'+(d.due?'建议下单 '+d.due:'未推算日期'),
          right:!d.weekly?'未设用量':need?'补 '+need+' '+d.unit:'库存足够'})
      }
      poster('家庭补货单',[],{kind:'pantry',summary:day()+' · 已选 '+rows.length+' 项',
        sections:[...[...groups].map(([title,rows])=>({title,rows,checks:true})),
          {rows:['按今日估算余量补足两周。无盘点日期的旧记录沿用录入库存，请核实。']}]})
    },
    detail(d,category){
      const {balance,need}=pantryEstimate(d)
      return '<p>'+category(d)+(d.empty?' · 预计用尽 '+esc(d.empty):'')+'</p><p>'+
        (d.asOf?esc(d.asOf)+' 盘点 · 今日预计剩余 '+balance:'旧记录无盘点日，沿用录入库存 '+d.stock)+' '+esc(d.unit)+
        (d.weekly?' · 备足两周还需 '+need+' '+esc(d.unit):'')+'</p>'
    },
    action:(d,i)=>btn('adjust:'+i,'补货或领用'),
    handle(op,d,replace){
      if(op!=='adjust')return false;
      const raw=prompt('账面库存 '+d.stock+' '+d.unit+'。请填写相对账面库存的净变化（含此前消耗），增加填正数，减少填负数，例：-0.5。确认后按今天重新盘点。');
      if(raw===null)return true;
      if(!/^[+-]?\d{1,7}(?:\.\d{1,3})?$/.test(raw.trim())||!Number(raw)){
        alert('请输入非零数量，最多三位小数。');return true
      }
      const stock=Number((d.stock+Number(raw)).toFixed(6));
      if(stock<0){alert('领用量超过库存，未更改。');return true}
      const next={...d,stock};delete next.due;
      listPolicies[23].before(next,null);replace(next);return true
    }
  };
  // @include 24
  listPolicies[24]={
    placeholder:'搜索食材、日期、做法',all:'全部食材',
    searchText:d=>[d.name,d.date,d.method].join(' '),
    exportLabel:n=>'导出公开记录（'+n+' 次）',
    exportRows(rows){
      const groups=new Map()
      for(const {d} of rows){
        if(!groups.has(d.name))groups.set(d.name,[])
        groups.get(d.name).push(d)
      }
      const sections=Array.from(groups,([name,entries])=>({
        title:name+' · '+entries.length+' 次',
        rows:entries.reverse().map(d=>d.date+' · '+(d.method||'未记录做法'))
      }))
      poster('食材尝试记录',[],{kind:'pantry',summary:groups.size+' 种食材 · '+rows.length+' 次记录 · 按日期回顾',sections})
    },
    options:items=>[...new Set(items.map(d=>d.name))],category:d=>d.name,
    sort:(a,b)=>b.d.date.localeCompare(a.d.date),
    header:(items,rows)=>rows.length?'共 '+new Set(rows.map(({d})=>d.name)).size+' 种食材 · '+rows.length+' 次记录 · 最早 '+esc(rows.at(-1).d.date)+' · 最近 '+esc(rows[0].d.date):''
  };
  // @include 21,23,24
  function records(id,fields,render,note){
    const policy=listPolicies[id];
    register(id,root=>{
      document.getElementById('detail').classList.add('wide-detail')
      const key='hz'+id;
      let items=read(key,[]),editing=null,removed=null;
      function commit(next){
        if(JSON.stringify(read(key,[]))!==JSON.stringify(items)){
          notifyStorage('其他页面已更新记录，未覆盖。请保留输入后刷新。');return false
        }
        if(!save(key,next))return false
        items=next;return true
      }
      const [f,out]=form(root,fields,'添加记录',d=>{
        const creating=!editing
        policy.before?.(d,editing);
        const next=editing?items.map(row=>row===editing?d:row):[d,...items];
        if(!commit(next))return;
        if(!editing&&removed)removed.index++;
        if(!editing){find.value='';filter.value=''}
        finish();
        const updated=out.querySelector('[data-entry="'+items.indexOf(d)+'"]')
        feedback.textContent=updated?'已保存 · '+d.name:'修改已保存，当前筛选条件下不显示这条记录。'
        if(updated){
          updated.classList.add('just-saved')
          if(creating){
            const add=document.createElement('button')
            add.type='button';add.textContent='＋ 继续添加'
            add.onclick=focusEntry
            feedback.append(add)
          }
          if(!matchMedia('(min-width:960px)').matches)(creating?feedback:updated).scrollIntoView({block:'nearest'})
        }
      },note+' 数据保存在'+locationLabel(key)+'。');
      root.classList.add('record-desk')
      function focusEntry(){
        f.scrollIntoView({block:'start'})
        f.elements.namedItem('name').focus({preventScroll:true})
      }
      const heading=document.createElement('h2'),feedback=document.createElement('p')
      heading.textContent='新增记录';f.prepend(heading)
      feedback.setAttribute('role','status');feedback.className='record-feedback no-print'
      const records=document.createElement('div'),search=document.createElement('div')
      records.className='record-browser';search.className='record-search no-print'
      root.append(records);records.append(search,feedback,out)
      const submit=f.querySelector('button'),cancel=document.createElement('button');
      cancel.type='button';cancel.className='secondary';cancel.textContent='取消编辑';cancel.hidden=true;
      cancel.onclick=finish;submit.after(cancel);
      const find=document.createElement('input');
      find.type='search';find.className='no-print';
      find.placeholder=policy.placeholder;
      find.setAttribute('aria-label',find.placeholder);
      search.append(find);find.oninput=draw;

      const filter=document.createElement('select');
      filter.className='no-print';
      filter.setAttribute('aria-label','筛选记录');
      filter.onchange=draw;
      find.after(filter);
      const reset=document.createElement('button')
      reset.type='button';reset.className='secondary';reset.textContent='清除筛选'
      reset.onclick=()=>{find.value='';filter.value='';draw();find.focus()}
      search.append(reset)
      const counter=document.createElement('strong')
      counter.setAttribute('role','status');search.prepend(counter)
      const undo=document.createElement('button');
      undo.type='button';undo.className='secondary no-print';undo.hidden=true;
      undo.onclick=()=>{
        if(!removed||editing)return;
        const next=items.slice();next.splice(removed.index,0,removed.record);
        if(!commit(next))return;
        removed=null;find.value='';filter.value='';draw()
      };
      feedback.before(undo);
      let draft=null;
      function finish(){
        editing=null;f.reset();heading.textContent='新增记录'
        if(draft){for(const [k,v] of draft)f.elements.namedItem(k).value=v;draft=null}
        cancel.hidden=true;submit.textContent='添加记录';draw();
      }
      function draw(){
        feedback.textContent=''
        undo.hidden=!removed||!!editing;
        undo.textContent=removed?'撤销删除 · '+removed.record.name:'';
        const query=find.value.trim().toLowerCase();
        const options=policy.options(items);
        const prev=filter.value;
        filter.replaceChildren(new Option(policy.all||'全部状态',''),...options.map(o=>new Option(o,o)));
        if(options.includes(prev))filter.value=prev;
        const category=d=>policy.category(d,options);
        const rows=items.map((d,i)=>({d,i})).filter(({d})=>(!filter.value||category(d)===filter.value)&&(policy.searchText?.(d)??Object.values(d).join(' ')).toLowerCase().includes(query));
        if(policy.sort)rows.sort(policy.sort);
        const header=policy.header(items,rows,category);
        counter.textContent='记录　'+rows.length+' / '+items.length
        reset.hidden=!query&&!filter.value
        search.hidden=!items.length
        if(!rows.length){
          const empty=items.length?['没有匹配项','换个关键词，或清除筛选查看全部 '+items.length+' 条记录。']:{
            21:['从第一个箱子开始','填好箱号和房间，就能生成搬运标签。贵重物品请写在私密栏。'],
            23:['先盘点一件常用品','填入现有库存和每周用量，查看建议下单日和两周补货量。'],
            24:['记录第一次尝试','填入食材和日期，之后可以按食材回顾每次做法。家长备注不会出现在分享图里。']
          }[id]
          out.innerHTML='<div class="record-empty no-print"><h3>'+empty[0]+'</h3><p>'+empty[1]+'</p></div>'
          if(!items.length){
            const start=document.createElement('button')
            start.type='button';start.textContent='填写第一条';start.onclick=focusEntry
            out.firstChild.append(start)
          }
          return
        }
        out.innerHTML='<p>'+header+'</p>'+(rows.map(({d,i})=>`<section data-entry="${i}" style="overflow-wrap:anywhere"><h3>${esc(d.name)}</h3>${render(d)}
          ${policy.detail?.(d,category)||''}<div class="actions no-print">${policy.tag?.(i)||''}${editing?(editing===d?'正在编辑':''):(policy.action?.(d,i)||'')+btn('edit:'+i,'编辑')+btn('del:'+i,'删除')}</div></section>`).join(''));
        if(policy.exportRows&&rows.length){
          const download=document.createElement('button')
          download.type='button';download.className='secondary no-print'
          download.textContent=policy.exportLabel?.(rows.length)||'导出当前清单（'+rows.length+' 项）'
          download.onclick=()=>policy.exportRows(rows,category)
          out.querySelector('p').after(download)
        }
        hook(out,(op,i)=>{
          const d=items[i];
          if(policy.handle?.(op,d,value=>{
            const next=items.map(row=>row===d?value:row);
            if(commit(next))draw()
          }))return;
          if(op==='edit'){
            draft=new FormData(f);editing=d;
            heading.textContent='编辑 · '+d.name
            for(const el of f.elements)if(el.name)el.value=d[el.name]??el.defaultValue??'';
            submit.textContent='保存修改';cancel.hidden=false;draw();f.scrollIntoView({block:'start'});f.elements.namedItem('name').focus({preventScroll:true});return;
          }
          if(op==='del'&&confirm('删除这条记录？')){
            const next=items.filter(row=>row!==d);
            if(commit(next)){removed={index:Number(i),record:d};draw()}
          }
        });
      }draw();
    });
  }
  // @include 21
  records(21,field('name','箱号','')+field('room','房间','')+'<label>公开物品<textarea name="list" placeholder="用顿号或换行分隔"></textarea></label><label>贵重物品（不导出）<textarea name="private"></textarea></label>',d=>`<p>${esc(d.room)} · ${esc(d.list)}</p>${d.private?'<details class="no-print muted"><summary>查看私密记录</summary>'+esc(d.private)+'</details>':''}`,'同名箱号保留独立记录，贵重物品请只填私密栏。');
  // @include 22
  register(22,root=>{
    let game=read('hz22',null);
    if(game&&(!Array.isArray(game.moves)||!Array.isArray(game.redo??[])||
      ![...game.moves,...(game.redo||[])].every(x=>x===0||x===1)||![1,3,5,7].includes(+game.n)||
      ![1,2].includes(+(game.lead??1))||!Number.isInteger(game.goal)||game.goal<1||game.goal>999)){
      root.textContent='比赛记录异常，原记录未修改。';return;
    }
    function commit(next){
      if(JSON.stringify(read('hz22',null))!==JSON.stringify(game)){
        notifyStorage('比赛已在其他页面更新，未覆盖。请刷新后核对比分。');return
      }
      if(save('hz22',next)){game=next;draw()}
    }
    const [f,out]=form(root,field('a','甲方昵称','青队')+field('b','乙方昵称','橙队')+pick('n','赛制',[[3,'三局两胜'],[5,'五局三胜'],[1,'一局定胜负'],[7,'七局四胜']])+num('goal','每局目标分',11,'min="1" step="1" max="999"')+pick('lead','获胜条件',[[1,'达到目标分'],[2,'达到目标分且领先两分']]),'开始新比赛',d=>{
      if(!Number.isInteger(d.goal)){alert('请输入整数目标分');return}
      if(game&&(game.moves.length||game.redo?.length)&&!confirm('替换现有比赛进度？'))return;
      const next={...d,moves:[],redo:[]}
      commit(next)
      if(game===next){setup.open=false;out.scrollIntoView({block:'nearest'})}
    },'领先两分模式不设封顶分。撤销可跨局恢复。');
    root.classList.add('live-tool','match-tool')
    out.removeAttribute('aria-live')
    const setup=document.createElement('details')
    setup.className='play-setup no-print'
    setup.innerHTML='<summary>比赛设置 · 开始新比赛</summary>'
    setup.open=!game
    root.append(setup);setup.append(f)
    function draw(){
      if(!game){out.hidden=true;return}
      out.hidden=false
      const redo=game.redo??[];
      const {a,b,goal,n,moves}=game, wins=[0,0],history=[];let score=[0,0];
      const winsGame=(points,other)=>points>=goal&&points-other>=(game.lead||1)
      for(const side of moves){if(winsGame(++score[side],score[1-side])){wins[side]++;history.push(score.join(' : '));score=[0,0]}}
      const winner=wins.findIndex(x=>x>n/2);
      const focus=out.contains(document.activeElement)?document.activeElement.dataset.op:null
      const scores=winner<0?score:history.at(-1).split(' : ')
      const teams=[a,b].map((name,i)=>{
        const tag=winner<0?'button':'div'
        const action=winner<0?`type="button" data-op="${i}" aria-label="${esc(name)} +1"`:''
        return `<${tag} class="side" ${action}><span>${esc(name)}</span><b>${scores[i]}</b><span>${winner<0?'＋ 1':'末局得分'}</span></${tag}>`
      })
      out.innerHTML=`<div class="score-status" role="status">局数　${wins.join(' : ')}　·　${n} 局制</div>
       <h2>${winner<0?'第 '+(history.length+1)+' 局':esc([a,b][winner])+' 获胜'}</h2>
       <div class="score-pair">${teams.join('')}</div>
       <p>每局 ${goal} 分${+game.lead===2?' · 需领先两分':''}</p>
       <div class="actions">${moves.length?btn('undo','撤销上一分'):''}${redo.length?btn('redo','恢复上一分'):''}</div>
       <div class="game-log">${history.map((s,i)=>'<span>第 '+(i+1)+' 局　'+s+'</span>').join('')}</div>`;
      if(focus)out.querySelector('[data-op="'+focus+'"]')?.focus({preventScroll:true})
      const extended=+game.lead===2&&Math.min(...score)>=goal-1
      const chances=[a,b].flatMap((name,i)=>winsGame(score[i]+1,score[1-i])
        ?[name+(extended?' 占先':'')+(wins[i]+1>n/2?' · 赛点':' · 局点')]:[])
      const hint=winner>=0?'':extended&&score[0]===score[1]?'平分 · 需连得两分胜局':chances.join(' ／ ')
      const saveResult=document.createElement('button')
      saveResult.className='secondary no-print'
      saveResult.textContent=winner<0?'保存实时比分图':'保存赛果图'
      saveResult.onclick=()=>poster(winner<0?'比赛进行中':'比赛成绩单',[],{kind:'score',
        score:{teams:[a,b],totals:wins},
        summary:winner<0?'第 '+(history.length+1)+' 局　'+score.join(' : '):[a,b][winner]+' 获胜',
        sections:[
          ...(hint?[{title:'下一分',rows:[hint]}]:[]),
          {title:'逐局比分 · '+a+' / '+b,rows:history.map((s,i)=>({left:'第 '+(i+1)+' 局',right:s}))},
          {title:'赛制',rows:[n+' 局制 · 每局 '+goal+' 分'+(+game.lead===2?' · 需领先两分':'')]}
        ]})
      out.append(saveResult)
      if(hint){
        const note=document.createElement('p')
        note.setAttribute('role','status')
        note.style.cssText='font-weight:700;overflow-wrap:anywhere;text-align:center'
        note.textContent=hint
        out.querySelector('.score-pair').after(note)
      }
      hook(out,op=>{
        const next={...game,moves:[...moves],redo:[...redo]}
        if(op==='undo')next.redo.push(next.moves.pop())
        else if(op==='redo')next.moves.push(next.redo.pop())
        else{next.moves.push(+op);next.redo=[]}
        commit(next)
      });
    }
    if(game)for(const k of ['a','b','n','goal','lead'])f.elements[k].value=game[k]??1
    draw();
  });
  // @include 23
  records(23,field('name','物品')+field('unit','单位','包')+num('stock','现有库存',3)+num('weekly','每周用量',1)+num('advance','提前下单天数',0,'step="1" max="365"'),d=>`<p>${esc(d.unit)}类 · 库存 ${d.stock} · 每周 ${d.weekly}</p>${d.weekly===0?'用量为零，暂不推算':d.stock/d.weekly>10000?'预计可用超过一万周':'建议下单日 '+esc(d.due??'请重录库存')}`,'按建议下单日排列。余量按日均用量估算，不自动扣库存。修改库存、单位或用量会从当天重新推算。');
  // @include 24
  records(24,field('name','尝试的食材')+field('date','尝试日期',day(),'date','max="'+day()+'"')+'<label>做法或搭配<input name="method" placeholder="如蒸熟、和米饭一起"></label><label>家长备注（不打印、不导出）<textarea name="notes"></textarea></label>',d=>`<p>${esc(d.date)} · ${esc(d.method||'未记录做法')}</p>${d.notes?'<details class="no-print muted"><summary>查看家长备注</summary>'+esc(d.notes)+'</details>':''}`,'分享图按食材分组，仅包含当前筛选的食材、日期和做法。仅用于记录，不作过敏判断或喂养建议。');
  // @include 25
  register(25,root=>{
    let state=read('hz25',null);
    if(state&&(!Array.isArray(state.times)||state.times.length!==3||!state.times.every(n=>Number.isInteger(n)&&n>0&&n<=86400000)||
       !Number.isFinite(state.end)||state.remaining!=null&&(!Number.isFinite(state.remaining)||state.remaining<0))){
      root.textContent='计时记录格式异常，原记录未修改。';return;
    }
    const [f,out]=form(root,['阅读','作答','检查'].map((s,i)=>num('m'+i,s+'（分钟）',[5,45,10][i],'min="0.01" max="1440"')).join(''),'开始计时',d=>{
      if(state&&(state.remaining??state.end-Date.now())>0&&!confirm('重新开始将替换当前计时，确定继续？'))return;
      const times=[d.m0,d.m1,d.m2].map(v=>Math.round(v*60000));
      sync({times,end:Date.now()+times.reduce((x,y)=>x+y)});
    },'开始会覆盖原计时。使用本机时间恢复，调整系统时钟会影响计时。');
    root.classList.add('live-tool','exam-tool')
    out.setAttribute('aria-live','off')
    const phaseStatus=document.createElement('p')
    phaseStatus.setAttribute('role','status')
    phaseStatus.className='phase-note'
    root.prepend(phaseStatus,out)
    const presets=[[3,22,5],[5,45,10],[10,70,10],[10,95,15]];
    const quick=document.createElement('div');quick.className='actions';
    quick.innerHTML=presets.map((a,i)=>btn('preset:'+i,a.reduce((x,y)=>x+y)+' 分钟')).join('');
    f.querySelector('.grid').after(quick);
    hook(quick,(_,i)=>{
      const fields=presets[i].map((_,j)=>f.elements.namedItem('m'+j));
      if(fields.some(el=>el.value!==el.defaultValue)&&!confirm('用预设替换已填的三个时长？当前计时将保持不变。'))return;
      fields.forEach((el,j)=>el.value=presets[i][j]);
    });
    if(state)state.times.forEach((ms,i)=>f.elements.namedItem('m'+i).value=ms/60000);
    function sync(next){
      if(JSON.stringify(state)!==JSON.stringify(read('hz25',null))){
        alert('其他页面已调整计时，请刷新后再操作。');return
      }
      if(save('hz25',next)){state=next;draw()}
    }
    function fmtTime(ms){let s=Math.ceil(ms/1000);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')}
    function draw(){
      if(!state){out.hidden=true;phaseStatus.textContent='';return}
      out.hidden=false
      const now=Date.now()
      let left=state.remaining??(state.end-now),phase=2;
      if(left<=0){if(!out.querySelector('h3')){out.innerHTML='<h3>计时结束</h3>';phaseStatus.textContent='三个阶段已完成'}return}
      const totalLeft=left;
      while(phase>0&&left>state.times[phase]){left-=state.times[phase];phase--}
      const text= ['阅读','作答','检查'][phase]+' · '+fmtTime(left);
      if(!out.querySelector('h2')||out.dataset.pause!==String(!!state.remaining)){
        out.dataset.pause=String(!!state.remaining);
        out.innerHTML='<h2></h2><div class="time-track"></div><p class="remaining"></p><div class="actions">'+btn('toggle',state.remaining?'继续':'暂停')+btn('reset','重置')+'</div>';
        hook(out,op=>{
          if(op==='reset'){if(confirm('确定清除当前计时？'))sync(null)}
          else if(state.remaining)sync({times:state.times,end:Date.now()+state.remaining})
          else sync({...state,remaining:Math.max(0,state.end-Date.now())})
        });
      }
      const track=out.querySelector('.time-track')
      const label=['阅读','作答','检查'][phase]+(state.remaining?'已暂停':'进行中')
      if(label!==phaseStatus.textContent||!track.firstChild){
        phaseStatus.textContent=label
        track.replaceChildren(...state.times.map((ms,i)=>{
          const node=document.createElement('div')
          node.append(['阅读','作答','检查'][i]+' '+Number((ms/60000).toFixed(2))+' 分',document.createElement('small'))
          node.className=i===phase?'current':i<phase?'done':''
          return node
        }))
      }
      track.children[phase].style.setProperty('--progress',Math.max(0,100-100*left/state.times[phase])+'%')
      const today=new Date(now)
      let until=state.end
      for(let i=2;i>=0;i--){
        const cell=track.children[i].querySelector('small')
        const end=new Date(until)
        const time=end.toTimeString().slice(0,8)
        const date=end.toDateString()===today.toDateString()?'':(end.getMonth()+1)+'月'+end.getDate()+'日 '
        const value=i<phase?'已完成':state.remaining?'恢复后 '+fmtTime(until-state.end+totalLeft):date+time+' 结束'
        if(cell.textContent!==value)cell.textContent=value
        until-=state.times[i]
      }
      const heading=out.querySelector('h2');
      if(heading.textContent!==text){
        const time=document.createElement('b')
        time.textContent=fmtTime(left)
        heading.replaceChildren(['阅读','作答','检查'][phase]+' · ',time)
      }
      const total=out.querySelector('.remaining'),summary=(state.remaining?'已暂停 · ':'')+'全程剩余 '+fmtTime(totalLeft);
      if(total.textContent!==summary)total.textContent=summary;
    }draw();const timer=setInterval(draw,300);
    document.addEventListener('visibilitychange',draw);
    return ()=>{clearInterval(timer);document.removeEventListener('visibilitychange',draw)};
  });
  // @include 26,27
  const inputPhoto='<label>本机图片<input type="file" name="photo" accept="image/jpeg,image/png,image/webp" required></label>';
  const decode=async file=>{
    if(file.size>20*1024*1024||!/^image\/(?:jpeg|png|webp)$/.test(file.type))throw Error('请选择不超过 20 MB 的 JPEG、PNG 或 WebP。');
    const img=new Image(),url=URL.createObjectURL(file);img.src=url;
    try{await img.decode();if(img.naturalWidth*img.naturalHeight>40000000)throw Error('尺寸超限');return img}
    catch{throw Error('无法解码或图片超过 4000 万像素。请缩小尺寸后重试。')}
    finally{URL.revokeObjectURL(url)}
  };
  // @include 26
  const jpg=(canvas,q)=>new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?.type==='image/jpeg'?resolve(blob):reject(Error('当前浏览器无法编码 JPEG。')),'image/jpeg',q));
  const kb=n=>Math.ceil(n/1024*100)/100;
  // @include 26
  register(26,root=>{
    let revision=0;
    const [f,out]=form(root,inputPhoto+num('w','目标宽度（像素）',295,'min="1" step="1" max="4000"')+num('h','目标高度（像素）',413,'min="1" step="1" max="4000"')+num('size','上限（KB，1 KB = 1024 字节）',50,'min="0.01"')+pick('fit','构图方式',[['crop','调整裁剪'],['pad','等比留白']])+pick('bg','留白与透明区域底色',[['white','白色'],['#438edb','蓝色'],['#c8272b','红色']]),'生成预览',async(d,res)=>{
      const rev=++revision;
      if(!Number.isInteger(d.w)||!Number.isInteger(d.h)){res.textContent='像素须为正整数';return}
      res.textContent='正在本机处理…';
      try{
        const img=source, c=document.createElement('canvas');
        if(!img){res.textContent='请等待图片读取完成，若读取失败请重新选择。';return}
        c.width=d.w;c.height=d.h;
        paint(c,img);
        const limit=Math.floor(d.size*1024);
        let quality=100,best=await jpg(c,1);
        if(best.size>limit&&rev===revision){
          let lo=1,hi=100;
          quality=1;best=await jpg(c,.01);
          while(hi-lo>1&&best.size<=limit){
            if(rev!==revision)return;
            const mid=Math.floor((lo+hi)/2),test=await jpg(c,mid/100);
            if(test.size<=limit){best=test;lo=quality=mid}else hi=mid;
          }
        }
        if(rev!==revision)return;
        const ok=best.size<=limit;
        res.innerHTML=`<h3>${ok?'已达标':'未达标，请调大上限或减少像素'}</h3><p>原图 ${img.naturalWidth} × ${img.naturalHeight} 像素 · ${kb(d.photo.size)} KB</p><p>JPEG · ${d.w} × ${d.h} 像素 · ${best.size} 字节（${kb(best.size)} KB）</p><img alt="处理结果" style="display:block;max-width:100%;max-height:360px;margin:1em auto">${ok?btn('download','下载 JPEG'):''}`;
        const info=document.createElement('p');
        info.textContent='JPEG 编码质量 '+quality+' / 100'+(ok?' · 距上限还剩 '+(limit-best.size)+' 字节':' · 最低质量仍超出 '+(best.size-limit)+' 字节')+
          (quality<40?'。压缩较强，请放大检查细节。':'');
        const preview=res.querySelector('img'),url=URL.createObjectURL(best);
        preview.before(info);
        preview.onload=preview.onerror=()=>URL.revokeObjectURL(url);preview.src=url;
        const frame=document.createElement('div')
        frame.style.cssText='max-width:100%;overflow:auto;max-height:55vh'
        preview.before(frame);frame.append(preview)
        const inspect=document.createElement('button')
        inspect.type='button';inspect.className='secondary';inspect.textContent='按原像素检查'
        inspect.setAttribute('aria-pressed','false')
        inspect.onclick=()=>{
          const full=inspect.getAttribute('aria-pressed')!=='true'
          inspect.setAttribute('aria-pressed',String(full))
          inspect.textContent=full?'适应窗口':'按原像素检查'
          preview.style.maxWidth=full?'none':'100%'
          preview.style.maxHeight=full?'none':'360px'
          preview.style.width=full?d.w+'px':'auto'
          frame.scrollLeft=(frame.scrollWidth-frame.clientWidth)/2
          frame.scrollTop=(frame.scrollHeight-frame.clientHeight)/2
        }
        frame.after(inspect)
        hook(res,()=>{try{HZZ.download(best,'报名照-'+d.w+'x'+d.h+'.jpg')}catch(e){res.querySelector('h3').textContent=e.message}});
      }catch(e){if(rev===revision)res.textContent=e.message}
    },'保留原图，另存为 JPEG。底色只作用于留白和透明区域，不替换已有背景。仅验证文件上限与像素，请自行核对背景及构图。');
    const editor=document.createElement('fieldset');
    editor.className='photo-frame';
    editor.hidden=true;
    editor.innerHTML=`<legend>调整取景</legend><canvas aria-label="取景预览"></canvas><div>
      <div class="actions">${btn('turn','右转 90°')}${btn('reset','重置取景')}</div>
      <p data-angle></p>
      <div data-crop>${[['zoom','放大',100,250,100],['x','左右',-100,100,0],['y','上下',-100,100,0]].map(([key,label,min,max,value])=>
        `<label>${label} <output></output><input type="range" name="${key}" min="${min}" max="${max}" value="${value}"></label>`).join('')}</div>
      <small>这是构图预览。点击「生成预览」后核对实际文件大小。</small></div>`;
    f.querySelector('.grid').after(editor);
    let source,rotation=0,loading=0;
    const fields=f.elements,preview=editor.querySelector('canvas');
    function paint(canvas,img){
      const ctx=canvas.getContext('2d');
      ctx.fillStyle=fields.bg.value;ctx.fillRect(0,0,canvas.width,canvas.height);
      HZZ.drawImageFrame(ctx,img,0,0,canvas.width,canvas.height,{
        fit:fields.fit.value,rotation,zoom:+fields.zoom.value,x:+fields.x.value,y:+fields.y.value
      });
    }
    function reset(){
      rotation=0;
      for(const input of editor.querySelectorAll('input'))input.value=input.defaultValue;
    }
    f.oninput=()=>{
      revision++;out.replaceChildren();
      if(!source)return;
      const w=fields.w.valueAsNumber,h=fields.h.valueAsNumber;
      if(!fields.w.validity.valid||!fields.h.validity.valid){editor.hidden=true;return}
      editor.hidden=false;
      const factor=480/Math.max(w,h);
      preview.width=Math.max(1,Math.round(w*factor));preview.height=Math.max(1,Math.round(h*factor));
      editor.querySelector('[data-angle]').textContent=rotation+'° · '+w+' × '+h+' 像素';
      editor.querySelector('[data-crop]').hidden=fields.fit.value==='pad';
      for(const input of editor.querySelectorAll('input'))input.previousElementSibling.value=input.value+(input.name==='zoom'?'%':'');
      paint(preview,source);
    };
    fields.photo.onchange=async()=>{
      const request=++loading;
      source=null;editor.hidden=true;reset();f.oninput();
      if(!fields.photo.files.length)return;
      try{
        out.textContent='正在读取图片…';
        const img=await decode(fields.photo.files[0]);
        if(request===loading){source=img;f.oninput()}
      }catch(e){if(request===loading)out.textContent=e.message}
    };
    hook(editor,op=>{if(op==='turn')rotation=(rotation+90)%360;else reset();f.oninput()});
    const quick=document.createElement('div');quick.className='actions';
    quick.innerHTML=[[295,413],[413,579],[480,640],[600,600]].map(([w,h])=>btn('size:'+w+':'+h,w+' × '+h)).join('');
    hook(quick,(_,w,h)=>{
      const {w:width,h:height}=f.elements;
      if((width.value!==width.defaultValue||height.value!==height.defaultValue)&&!confirm('仅替换目标宽高，保留图片和其他设置？'))return;
      width.value=w;height.value=h;f.oninput();
    });
    f.querySelector('.grid').after(quick);
    return ()=>{loading++;revision++;source=null};
  });
  // @include 27
  register(27,root=>{
    let pages=[],removed=null;
    root.innerHTML='<div class="no-print"><label>追加图片（最多 24 页）<input type="file" accept="image/jpeg,image/png,image/webp" multiple></label><p class="muted">可撤销最近一次移除或清空，追加成功后失效。按选择顺序加入，可点按按钮调整前后次序。按最长边 1800 像素生成打印预览，打印时可选择另存为 PDF。请关闭浏览器页眉页脚。</p><div class="actions">'+btn('print','打印 / 存为 PDF')+btn('sort','按文件名排序')+btn('reverse','反转页序')+btn('turnAll','全部右转')+btn('clear','清空')+'<button type="button" class="secondary" id="recoverPages" hidden>撤销移除</button><span id="pageCount"></span>'+'</div><p role="status"></p></div><div data-pages></div>';
    const files=root.querySelector('input'),list=root.querySelector('[data-pages]'),status=root.querySelector('[role=status]');
    const recover=root.querySelector('#recoverPages');
    const mode=document.createElement('label')
    mode.innerHTML='<input type="checkbox" style="width:auto"> 仅打印图片，隐藏页码和方向'
    files.parentElement.after(mode)
    mode.firstChild.onchange=()=>list.classList.toggle('images-only',mode.firstChild.checked)
    function rotate(c){
      const rotated=document.createElement('canvas');rotated.width=c.height;rotated.height=c.width;
      const ctx=rotated.getContext('2d');ctx.translate(c.height,0);ctx.rotate(Math.PI/2);ctx.drawImage(c,0,0);
      c.width=c.height=0
      return rotated
    }
    recover.onclick=()=>{if(removed&&!files.disabled){pages.splice(removed.index,0,...removed.items);removed=null;draw()}};
    hook(root,op=>{if(files.disabled)return;
      if(op==='turnAll'){for(const page of pages)page.c=rotate(page.c);draw();return}
      if(op==='sort'||op==='reverse'){
        if(op==='sort')pages.sort((a,b)=>a.name.localeCompare(b.name,'zh',{numeric:true}));
        else pages.reverse();
        draw();return;
      }
      if(op==='print'){if(pages.length)window.print();else status.textContent='请先选择图片。'}else if(pages.length){removed={index:0,items:pages};pages=[];status.textContent='';draw()}});
    function draw(){
      recover.hidden=!removed;
      root.querySelector('#pageCount').textContent=pages.length+' / 24 页';
      list.innerHTML='<style>@media print{[data-pages].images-only h3{display:none!important}[data-pages] section{break-inside:avoid;break-after:page}[data-pages] section:last-child{break-after:auto}[data-pages] canvas{max-height:82vh!important;width:auto!important}}</style>';
      pages.forEach(({c,name},i)=>{
        const section=document.createElement('section');
        section.innerHTML=`<h3>第 ${i+1} 页 · ${c.width>c.height?'横向':c.width<c.height?'纵向':'方形'}</h3><p class="no-print" style="overflow-wrap:anywhere">${esc(name)}</p><div class="actions no-print">${i>1?btn('first','移到首页'):''}${i?btn('up','前移'):''}${i+1<pages.length?btn('down','后移'):''}${i+2<pages.length?btn('last','移到末页'):''}${btn('rotate','顺时针旋转')}${btn('drop','移除')}</div>`;
        c.style.cssText='display:block;max-width:100%;max-height:360px;margin:auto';section.append(c);list.append(section);
        hook(section,op=>{
          if(files.disabled)return;
          if(op==='drop'){removed={index:i,items:pages.splice(i,1)}}
          else if(op==='rotate'){
            pages[i].c=rotate(c);
          }else{pages=HZZ.reorder(pages,i,{first:0,last:pages.length-1,up:i-1,down:i+1}[op])}
          draw();
        });
      });
    }
    draw();
    files.onchange=async()=>{
      if(!files.files.length)return;
      files.disabled=true;let skipped=0;
      for(const file of files.files){
        if(!list.isConnected)break;
        if(pages.length>=24){skipped++;continue}
        status.textContent='正在读取第 '+(pages.length+1)+' 页…';
        try{
          const im=await decode(file),c=document.createElement('canvas'),ratio=Math.min(1,1800/Math.max(im.naturalWidth,im.naturalHeight));
          c.width=Math.max(1,Math.round(im.naturalWidth*ratio));c.height=Math.max(1,Math.round(im.naturalHeight*ratio));
          if(c.width*c.height+pages.reduce((n,p)=>n+p.c.width*p.c.height,0)>24000000){skipped++;continue}
          c.getContext('2d').drawImage(im,0,0,c.width,c.height);removed=null;pages.push({c,name:file.name});
        }catch{skipped++}
      }
      files.disabled=false;files.value='';status.textContent=skipped?'跳过 '+skipped+' 张，格式、单张 20 MB、页数或总预览 2400 万像素超限。':'';draw();
    };
  });
  // @include 28
  register(28,root=>{
    const [f,out]=form(root,'<label style="grid-column:1/-1">会议原文<textarea name="text" rows="6" required placeholder="张三负责提交预算，截止周五&#10;更新排期，负责人：小林，明天前"></textarea></label>','提取待确认条目',d=>{
      const parts=[];
      for(const line of d.text.split(/[\n。；;]+/).map(t=>t.trim()).filter(Boolean)){
        if(parts.length&&/^(负责人|指派给|截止到?|期限|最晚)\s*[:：]/.test(line)&&!parts.at(-1).includes(line.split(/[:：]/)[0].trim()))parts[parts.length-1]+='，'+line
        else parts.push(line)
      }
      const rows=parts.map(t=>{
        let who='',due='';
        const owner=t.match(/(?:负责人|指派给|交给)\s*[:：]?\s*([\u4e00-\u9fa5a-zA-Z0-9_-]{1,12})(?=[，,\s]|$)/)||t.match(/@([\u4e00-\u9fa5a-zA-Z0-9_-]{1,12})/)||t.match(/^(?:[-*\d.、\s]*)(?:由)?([\u4e00-\u9fa5a-zA-Z_-]{1,8})\s*负责(?!人)/);
        if(owner){who=owner[1];t=t.replace(owner[0],'')}
        const time=t.match(/(?:截止到?|期限|最晚|于)?\s*[:：]?\s*((?:\d{4}[-/.年])?\d{1,2}[-/月]\d{1,2}日?|\d{4}\.\d{1,2}\.\d{1,2}|今天|明天|后天|本周末|月底|(?:下|本)?(?:周|星期)[一二三四五六日天])(?:上午|下午|晚上)?(?:\s*\d{1,2}[:点时]\d{0,2}分?)?前?/);
        if(time){due=time[0].replace(/^\s*(截止到?|期限|最晚|于)?\s*[:：]?\s*/,'');t=t.replace(time[0],'')}
        return {task:t.replace(/^[，,：:\s]+|[，,：:\s]+$/g,''),who,due};
      });
      if(!rows.length)return;
      const current=collect();
      if(current.length&&!confirm('将新条目追加到现有清单？取消可保留原清单和输入。'))return;
      draw([...current,...rows]);
    },'每行或每句生成一条候选。单独一行的“负责人：”和“截止：”会接到上一条。自动提取可能有误，请逐条核对。');
    function collect(){
      return Array.from(out.querySelectorAll('section'),s=>({task:s.querySelector('[name=task]').value,who:s.querySelector('[name=who]').value,due:s.querySelector('[name=due]').value,done:s.querySelector('[type=checkbox]').checked}));
    }
    const checked=()=>collect().filter(r=>r.done&&r.task.trim());
    const printChecked=printable(root,()=>{
      const rows=checked();
      return rows.length?[{title:'会议行动清单',blocks:rows.map((r,i)=>[
        (i+1)+'. '+r.task,'负责人：'+(r.who.trim()||'待定')+'　期限：'+(r.due.trim()||'待定')
      ])}]:[];
    });
    function draw(rows){
      out.innerHTML=rows.map((r,i)=>`<section><h3>行动 ${i+1}</h3>${field('task','任务',r.task)}<div class="grid">${field('who','负责人',r.who)}${field('due','期限',r.due)}</div><label><input style="width:auto" type="checkbox" ${r.done?'checked':''}> 已核对</label>${btn('remove:'+i,'移除条目')}</section>`).join('')+'<div class="actions">'+btn('add','手动添加')+btn('save','保存核对结果')+btn('export','导出已核对项')+'</div><p role="status"></p>';
      out.querySelector('.actions').insertAdjacentHTML('beforeend',btn('print','打印已核对项 / PDF'));
      const progress=document.createElement('div')
      progress.className='check-progress no-print'
      out.prepend(progress)
      const locate=document.createElement('button')
      locate.type='button'
      locate.className='secondary no-print'
      locate.textContent='定位待补信息'
      progress.after(locate)
      locate.onclick=()=>{
        const target=Array.from(out.querySelectorAll('section input:not([type=checkbox])')).find(el=>!el.value.trim())
        if(target){target.focus();target.scrollIntoView({block:'center'})}
      }
      function refresh(){
        const count=checked().length
        const missing=collect().filter(r=>!r.task.trim()||!r.who.trim()||!r.due.trim()).length
        locate.hidden=!missing
        progress.textContent=rows.length?'已核对 '+count+' / '+rows.length+' 项 · 信息不全 '+missing+' 项':'粘贴纪要提取任务，或手动添加第一条。'
        progress.style.setProperty('--checked',(rows.length?100*count/rows.length:0)+'%')
        out.querySelector('[role=status]').textContent=''
      }
      out.querySelectorAll('section').forEach(s=>s.oninput=e=>{
        const box=s.querySelector('[type=checkbox]')
        if(e.target!==box||!s.querySelector('[name=task]').value.trim())box.checked=false
        refresh()
      })
      refresh()
      hook(out,(op,i)=>{
        const current=collect();
        if(op==='remove'){if(confirm('移除这一条行动？')){current.splice(+i,1);draw(current)}return}
        if(op==='add'){draw([...current,{task:'',who:'',due:''}]);out.querySelector('section:last-of-type [name=task]').focus();return}
        const lines=current.filter(r=>r.done&&r.task.trim()).map(r=>[r.task,r.who,r.due].filter(Boolean).join(' · '));
        if(op==='print'){
          if(lines.length)printChecked();else out.querySelector('[role=status]').textContent='请先核对至少一条有任务内容的行动。';
          return;
        }
        if(op==='save'){if(!save('hz28',current)){out.querySelector('[role=status]').textContent='保存失败，请另存本次结果。';return}}
        else if(lines.length){
          const entries=checked()
          const missing=entries.filter(r=>!r.who.trim()||!r.due.trim()).length
          poster('会议行动清单',[],{kind:'work',summary:'已核对 '+entries.length+' 项'+(missing?' · 待补信息 '+missing+' 项':''),
            sections:[{title:'行动 / 负责人 / 期限',numbered:true,rows:entries.map(r=>
              r.task+'\n负责人：'+(r.who.trim()||'待定')+'　期限：'+(r.due.trim()||'待定'))}]})
        }else{out.querySelector('[role=status]').textContent='请先核对至少一条有任务内容的行动。';return}
        out.querySelector('[role=status]').textContent=(op==='save'?'已保存到'+locationLabel('hz28')+'。':'')+'已核对且有任务内容 '+lines.length+' 条。';
      });
    }
    draw(read('hz28',[]));
  });
  // @include 29
  register(29,root=>{
    const [f]=form(root,num('p','剩余本金（元）',300000,'min="0.01" max="10000000000"')+num('rate','年利率（%）',3.5,'max="100"')+num('n','剩余期限（月）',180,'min="1" step="1" max="600"')+num('extra','立即提前还款（元）',50000,'step="0.01"')+num('charge','一次性费用（元，选填 0 表示无）',0,'step="0.01" max="10000000000"'),'比较情境',(d,out)=>{
      const {p,n,extra,charge}=d,r=d.rate/1200;
      if(!Number.isInteger(n)||extra>p){out.textContent='请填写整数月，提前还款不能超过本金。';return}
      if(!extra&&charge){out.textContent='未提前还款时，请把一次性费用设为 0。';return}
      const pay=b=>r===0?b/n:b*r/-Math.expm1(-n*Math.log1p(r));
      let originalInterest;
      const results=[];
      function scenario(title,b,monthly){
        const principal=b;
        let interest=0,last=0,months=0,annual=0;
        const breakdown=[];
        while(b>1e-8&&months<n){
          const fee=b*r;interest+=fee;last=(months===n-1||b+fee<=monthly+1e-7)?b+fee:monthly;b+=fee-last;months++;annual+=fee;
          if(months%12===0||months===n||b<=1e-8){
            breakdown.push(`<li>第 ${months-((months-1)%12)}–${months} 期 · 利息 ¥${fmt(annual)} · 期末本金 ¥${fmt(Math.max(0,b))}</li>`);
            annual=0;
          }
        }
        const base=originalInterest===undefined
        const saved=base?0:Math.max(0,originalInterest-interest)
        const net=Math.round(saved*100)-Math.round(charge*100)
        const threshold='一次性费用临界值约 ¥'+fmt(saved)
        const delta=base?'':`<p>较原计划少付利息 ¥${fmt(saved)} · 缩短 ${n-months} 期</p>
          <p>扣除一次性费用后${net<0?'多支出':net>0?'少支出':'支出不变'} ¥${fmt(Math.abs(net)/100)}</p>`
        results.push({title,months,interest,base,net,threshold,regular:months>1?monthly:last,last})
        originalInterest??=interest
        return `<section><h3>${title}</h3>${delta}<p>计息本金 ¥${fmt(principal)} · 剩余 ${months} 期 · 总利息 ¥${fmt(interest)}</p>
          ${!base&&extra?'<p>'+threshold+' · 费用高于节省的利息时，总支出增加。</p>':''}
          <p>常规月供 ¥${fmt(months>1?monthly:last)} · 末期 ¥${fmt(last)}</p>
          <p>从现在起总支出 ¥${fmt(p+interest+(base?0:charge))}（含本金、利息及适用费用）</p>
          ${months?`<details><summary>按还款年度查看利息与剩余本金</summary><ol>${breakdown.join('')}</ol></details>`:''}</section>`;
      }
      const original=scenario('原计划',p,pay(p))
      out.innerHTML=original+(extra===p?scenario('一次性还清',0,0):
        scenario('A · 维持期限，降低月供',p-extra,pay(p-extra))+scenario('B · 维持月供，缩短期限',p-extra,pay(p)))
      exportEstimate(out,'提前还款情境','loan','剩余本金 ¥'+fmt(p),[
        {title:'测算条件',rows:['年利率 '+d.rate+'% · 剩余 '+n+' 期','提前款 ¥'+fmt(extra)+' · 一次性费用 ¥'+fmt(charge)]},
        {title:'总利息对比 · 不含费用',rows:results.map(x=>({left:x.title,right:'¥'+fmt(x.interest),bar:originalInterest?x.interest/originalInterest:0}))},
        ...results.map(x=>({title:x.title+' · '+x.months+' 期',rows:[
          ...(x.months?['常规月供 ¥'+fmt(x.regular)+' · 末期 ¥'+fmt(x.last)]:[]),
          {left:'含本金及费用总支出',right:'¥'+fmt(p+x.interest+(x.base?0:charge))},
          ...(!x.base&&extra?[x.threshold]:[]),
          ...(x.base?[]:[{left:'扣费后较原计划',right:x.net===0?'支出不变':(x.net>0?'少支出 ':'多支出 ')+'¥'+fmt(Math.abs(x.net)/100),warn:x.net<0}])]})),
        {title:'计算口径',rows:['固定利率、等额本息、月末还款，提前款在下期前冲减本金。未计日息、重定价和资金时间价值，以实际账单为准。']}
      ])
    },'按固定利率、等额本息、月末还款，提前款在下期计息前冲减本金。逐期不取整，汇总后显示至分。仅计填入的一次性费用，不含重定价、日息与资金时间价值。仅供比较，以实际账单为准。');
    f.elements.p.step='0.01'
    f.oninput=()=>f.nextElementSibling.replaceChildren()
    f.requestSubmit();
  });
  // @include 30
  register(30,root=>{
    let data=read('hz30',{entries:{},target:'',cup:''});
    if(!data.entries||typeof data.entries!=='object'||Object.values(data.entries).some(row=>
       !row||!Number.isFinite(row.target)||row.target<=0||!Array.isArray(row.cups)||row.cups.some(c=>!Number.isFinite(c)||c<=0))){
      root.textContent='记录格式异常，未修改原数据。';return
    }
    function commit(next){
      if(JSON.stringify(read('hz30',{entries:{},target:'',cup:''}))!==JSON.stringify(data)){
        notifyStorage('其他页面已经更新打卡记录，请刷新后再试。');return
      }
      if(save('hz30',next)){data=next;draw()}
    }
    const [f,out]=form(root,field('date','记录日期',day(),'date','max="'+day()+'"')+num('target','本人计划（毫升）',data.entries[day()]?.target??data.target,'min="1" max="1000000"')+num('cup','本杯容量（毫升）',data.cup,'min="1" max="1000000"'),'记一杯',d=>{
      const row={target:d.target,cups:[...(data.entries[d.date]?.cups||[]),d.cup]};
      const next={target:d.date===day()?d.target:data.target,cup:d.cup,entries:{...data.entries,[d.date]:row}};
      commit(next)
    },'按个人计划自主填写，记录保存在'+locationLabel('hz30')+'。切换日期回看，或下载空白打卡纸。');
    f.elements.date.onchange=()=>{f.elements.target.value=data.entries[f.elements.date.value]?.target??data.target;draw()};
    function draw(){
      const sum=cups=>Number(cups.reduce((n,x)=>n+x,0).toFixed(6));
      const date=f.elements.date.value,row=data.entries[date],cups=row?.cups||[],total=sum(cups);
      if(!date||!f.elements.date.validity.valid){out.textContent='请选择有效记录日期';return}
      const days=Array.from({length:7},(_,i)=>{
        const current=new Date(date+'T00:00:00Z');current.setUTCDate(current.getUTCDate()+i-6);
        const key=current.toISOString().split('T')[0],entry=data.entries[key];
        const volume=sum(entry?.cups||[]);
        return {key,volume,target:entry?.target,logged:!!entry?.cups.length,met:!!entry&&volume>=entry.target};
      });
      out.innerHTML=`<h3>${esc(date)} · ${cups.length} 杯</h3><p>已记录 ${+total.toFixed(2)} 毫升${row?' / 计划 '+row.target+' 毫升':''}</p>${row?`<progress aria-label="个人计划进度" max="${row.target}" value="${Math.min(total,row.target)}"></progress><p>${Math.floor(100*total/row.target+1e-9)}% · ${total>=row.target?'已完成个人计划':'距个人计划还差 '+ +(row.target-total).toFixed(2)+' 毫升'}</p>`:''}<p>${cups.join(' + ')}</p><div class="actions">${cups.length?btn('undo','撤销最后一杯'):''}${btn('paper','下载打卡纸')}</div>
        <section><h3>截至所选日期的 7 天</h3>
        <p>记录 ${days.filter(d=>d.logged).length} 天 · 达成个人计划 ${days.filter(d=>d.met).length} 天</p>
        <ul>${days.map(d=>`<li><span>${esc(d.key)}</span><progress aria-label="${esc(d.key)}" max="${d.target||1}" value="${Math.min(d.volume,d.target||1)}"></progress><b>${d.logged?+d.volume.toFixed(2)+' 毫升':'未记录'}${d.met?' ✓':''}</b></li>`).join('')}</ul></section>`;
      const logged=days.filter(d=>d.logged)
      const volume=sum(logged.map(d=>d.volume))
      const recap=logged.length?'合计 '+ +volume.toFixed(2)+' 毫升 · 记录日均 '+ +(volume/logged.length).toFixed(2)+' 毫升':'本周暂无记录'
      const summary=document.createElement('p')
      summary.textContent=recap
      out.querySelector('section ul').before(summary)
      out.querySelector('.actions').insertAdjacentHTML('beforeend',btn('weekly','下载七日记录'));
      hook(out,op=>{
        if(op==='weekly'){
          poster('七日饮水记录',[],{kind:'water',summary:'已记录 '+logged.length+' 天 · 达成计划 '+logged.filter(d=>d.met).length+' 天',
            sections:[{title:'记录量 / 当日个人计划（毫升）',rows:days.map(d=>({
              left:d.key,right:d.logged?d.volume+' / '+d.target+(d.met?' ✓':''):'未记录',bar:d.logged?d.volume/d.target:0
            }))},{rows:[recap,'按每天填写的个人计划计算，未记录不代表没有饮水。']}]})
          return
        }
        if(op==='undo'){
          const entries={...data.entries};
          if(cups.length===1)delete entries[date];else entries[date]={...row,cups:cups.slice(0,-1)};
          commit({...data,entries});return
        }
        if(!f.reportValidity())return;
        const target=+f.elements.target.value,cup=+f.elements.cup.value,n=Math.ceil(target/cup);
        poster('饮水打卡纸',[date,'个人计划 '+target+' 毫升 · 杯量 '+cup+' 毫升',...Array.from({length:Math.min(12,Math.ceil(n/5))},(_,i)=>'□　'.repeat(Math.min(5,n-i*5))),...(n>60?['本页 60 格，可另印续页。']:[])]);
      });
    }draw();
  });
  // @include all
})();
