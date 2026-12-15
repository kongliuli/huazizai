;(() => {
  const journal={
    space:['舷窗亮起，月面细沙里有一串熟悉的脚印。','尾尖沾着一滴星尘，像你爱吃的蓝莓糖。','听见了吗？深蓝色的海水里藏着一声猫叫。'],
    ink:['檐下的雨一滴一滴，敲在它竖起的耳朵上。','渡口起雾了，水里映着半座桥和两只耳朵。','高台的风吹松了发带，也吹来一阵松香。'],
    palace:['海棠落了一地，它偏偏挑中最小的那一朵。','丝线牵着午后的光，绕过它柔软的脚掌。','它抬头时，满城灯火正一盏盏亮进眼睛。'],
    myth:['第一缕日光从叶尖滑下来，落在它的鼻头。','它停在谷口，等一团小小的蓝火追上来。','潮水退去之前，它想听完这只贝壳的歌。'],
    river:['小巷洗过一场雨，青石板上留了几枚爪印。','摇橹声慢下来，它的影子晃进了桥洞。','河风吹开扉页，它用爪子轻轻按住书角。'],
    cafe:['天还没亮，它的鼻尖先沾了一点面粉。','隔着橱窗看街景，来往行人都带着甜味。','纸袋沙沙作响，今天的最后一炉刚出炉。'],
    travel:['车票夹在书页里，它在等窗外的第一片田。','邮局的木桌上，一张小小的卡片等着落款。','推开木窗，山雾里散着雨后的青草味。'],
    school:['阳光斜斜照进来，课桌上多了一只毛爪子。','它蹲在白线外，等一声清脆的哨响。','合影前一秒，它朝镜头歪了歪脑袋。'],
    rock:['鼓棒敲了三下，它也跟着点了三下头。','收音灯亮了，耳机里传来轻轻的呼吸声。','风从屋顶跑过，吹起它额前的一小撮毛。'],
    magic:['它把爪子搭上扫帚，云朵已经在窗外排队。','月见草的花瓣上，映着两轮小小的月亮。','它屏住呼吸，在书页间找一枚走失的字。'],
    noir:['清晨的街道很安静，只有一行面粉脚印。','幕布刚落下，它听到远处多了一下掌声。','桥上的雾越来越浓，一点金光却越走越近。'],
    gear:['钟摆歇了一会儿，它听见了自己的心跳。','有一班小火车，在它的脚边停了下来。','关店前的最后十分钟，铜弹簧轻轻颤动。']
  }
  window.samples.c=()=>{
    const t=window.currentTheme()||petThemes[0]
    const no=String(petThemes.indexOf(t)+1).padStart(2,'0')
    const [bg,fg]=palettes[t.skin]
    const {log,selected}=window.tripRecord(t)
    return t.routes.map((r,n)=>{
      const id=no+'–0'+(n+1)
      const found=[0,1].filter(j=>log.has(2*n+j))
      const titles=found.map(j=>r.choices[j][1])
      const title=found.includes(selected[n])?r.choices[selected[n]][1]:titles[0]||r.role
      const stamp=['待启程','已到访','双线达成'][found.length]
      const code=found.map(j=>j?'B':'A').join('')||'–'
      const track=t.routes.map((s,i)=>`<span class="${i===n?'here':''}">${s.place}</span>`).join('')
      const memo=journal[t.skin][n]
      return {
        title:t.name+' · '+r.place,
        description:'第 '+(n+1)+' 站，'+r.coord+'。'+(titles.length?'已收集：'+titles.join('、')+'。':'在这一站完成一次选择，就能盖上专属票戳。'),
        html:`<div class="tripSample" style="--paper:${bg};--print:${fg}">
          <div class="ticketTop"><b>平行世界通行证</b><span>VOL. ${no} / ${petThemes.length}</span></div>
          <div class="ticketBody">
            <div class="ticketImage"><canvas width="540" height="720" data-theme="${t.id}" data-scene="${n}" data-title="${title}" data-sub="${r.coord}" aria-label="${t.name} · ${r.place} · ${title}"></canvas></div>
            <div class="ticketSide"><strong>0${n+1}</strong><b>${r.place}</b><span>${r.mark}</span></div>
          </div>
          <div class="ticketTrack">${track}</div>
          <div class="ticketStub">
            <div><b>${titles.join(' · ')||t.name+'　/　旅程手记'}</b><p>${memo}</p></div>
            <span class="tripStamp state${found.length} stop${n}"><i>${id} · ${code}</i><em>${stamp}</em><i>${r.mark}</i></span>
          </div>
        </div>`
      }
    })
  }
})()
