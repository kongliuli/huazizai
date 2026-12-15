(() => {
 const palettes=[
  ['#15255d','#355bcd','#ffce59','LEAGUE','芝士'],
  ['#562016','#b84428','#ffe5a5','BISTRO','大橘'],
  ['#60243b','#bd4566','#ffc6ae','LOVE','大橘'],
  ['#133e36','#2b7661','#cfe28d','TRAIL','探险家'],
  ['#28224d','#6154aa','#e3ceff','DREAM','小梦'],
  ['#471526','#921644','#ffcf9c','STAGE','小星']
 ]
 const emblem=[
  '<path d="M8 -40L-22 6H-4L-10 40L26 -10H6Z"/>',
  '<path d="M-35 21v-14l10-4 10-15H8L22 2l11 3 4 16Z"/><path d="M-12-8h17l9 10h-33Z" fill="var(--velvet)"/><g fill="var(--velvet)"><circle cx="-21" cy="21" r="8"/><circle cx="20" cy="21" r="8"/></g><path d="M17-35a13 13 0 1 0 16 17Q14-15 17-35Z"/>',
  '<g transform="rotate(-23)"><ellipse rx="41" ry="14"/><ellipse rx="30" ry="7" fill="var(--velvet)"/><path d="M-28 19h34m-22 8h22m-9-47h22" fill="none"/></g>',
  '<path d="M-23 25Q-37-22 31-31Q35 27-23 25Z"/><path d="M-31 34L14-14M-3 6V-9M-12 14H6" fill="none" stroke="var(--velvet)" stroke-width="4"/>',
  '<circle cy="3" r="29"/><path d="M-25-34l-12 13M24-34l13 13M-18 27l-6 7M18 27l6 7"/><path d="M0-16V4L15 12" fill="none" stroke="var(--velvet)" stroke-width="5"/>',
  '<path d="M-38 -5H38Q34 25 11 27V32H-11V27Q-34 25-38-5Z"/><path d="M-17 -14q8 -6 0 -15M0 -14q8 -8 0 -20M17 -14q8 -6 0 -15" fill="none"/>',
  '<path d="M-35 0L0-32L35 0H27V29H-27V0Z"/><path d="M-10 29V1H10V29" fill="var(--velvet)"/>',
  '<path d="M0 33C-76 -11 -22 -51 0 -19C22 -51 76 -11 0 33Z"/>',
  '<ellipse cx="-29" cy="-7" rx="7" ry="11" transform="rotate(-24 -29 -7)"/><ellipse cx="29" cy="-7" rx="7" ry="11" transform="rotate(24 29 -7)"/><ellipse cx="-11" cy="-23" rx="8" ry="12"/><ellipse cx="11" cy="-23" rx="8" ry="12"/><path d="M-26 22Q-25 12-12 3Q0-9 12 3Q25 12 26 22Q25 36 9 31Q0 27-9 31Q-25 36-26 22Z"/>',
  '<circle r="32" fill="none"/><path d="M23 -30L9 8L-23 30L-9 -8Z"/><circle r="4" fill="#765732"/>',
  '<path d="M-38 25Q-23 21-18 7L-34-26Q-13-21 2-5Q15-30 26-13L38-7L24-4Q10 31-38 25Z"/><circle cx="18" cy="-10" r="2" fill="var(--velvet)" stroke="none"/>',
  '<path d="M-28-10L0-22L28-10V19L0 33L-28 19Z"/><path d="M-28-10L0 4L28-10M0 4V33" stroke="var(--velvet)" fill="none"/><path d="M-28-10L-39-21L-12-34L0-22ZM28-10L39-21L12-34L0-22Z"/>',
  '<circle r="20"/><path d="M0-39v10M0 39v-10M-39 0h10M39 0H29M-28-28l7 7M28 28l-7-7M28-28l-7 7M-28 28l7-7" stroke-width="6"/>',
  '<path d="M-36-3L-28-7L-15-3L16-34Q32-40 34-25L10-1L17 28L8 35L-9 10L-20 18L-22 33L-31 24L-39 16L-29 10Z"/>',
  '<path d="M2 -36A36 36 0 1 0 36 8Q-9 17 2 -36Z"/><path d="M23 -31L26 -22L35 -19L26 -16L23 -7L20 -16L11 -19L20 -22Z"/>',
  '<path d="M-34-18H-15L-10-27H10L15-18H34V26H-34Z"/><circle cy="4" r="16" fill="var(--velvet)"/><circle cx="5" cy="-1" r="3" fill="#fff"/><circle cx="23" cy="-9" r="2" fill="var(--velvet)" stroke="none"/>',
  '<ellipse cy="-10" rx="24" ry="27"/><path d="M-10-9L4-23M-5 1L11-15" stroke="var(--velvet)" fill="none"/><rect x="-5" y="18" width="10" height="22" rx="5"/>',
  '<path d="M-15 -26L27 -36V18C27 33 2 33 2 21Q3 10 18 12V-19L-7 -13V24C-7 39 -33 39 -33 26Q-33 16 -15 17Z"/>'
 ]
 const motifs=['冲刺闪电','月夜赛车','凌空飞盘','一片青叶','准点闹钟','热气饭碗','迎归小屋','贴贴爱心','暖心爪印','寻宝罗盘','飞鸟','开箱礼物','小太阳','云间飞机','晚安星月','拍照相机','分身镜','跃动音符']
 const outlines=[
  'M0 -117A117 117 0 1 1 0 117A117 117 0 1 1 0 -117Z',
  'M0 -119Q59 -91 103 -94L99 9Q91 79 0 122Q-91 79 -99 9L-103 -94Q-59 -91 0 -119Z',
  'M0 -126L33 -84L89 -89L84 -33L126 0L84 33L89 89L33 84L0 126L-33 84L-89 89L-84 33L-126 0L-84 -33L-89 -89L-33 -84Z'
 ]
 const names=['圆章','盾章','星章']
 let serial=0
 function jewel(t,j){
  const id='petGem-'+(++serial)
  const gold='url(#'+id+')'
  const edge=outlines[j]
  return `<svg viewBox="-136 -144 272 288" aria-hidden="true">
   <defs>
    <linearGradient id="${id}" x2="85%" y2="100%">
    <stop stop-color="#a76422"/><stop offset=".23" stop-color="#ffeda2"/><stop offset=".42" stop-color="#b96d21"/><stop offset=".61" stop-color="#fff9c8"/><stop offset=".81" stop-color="#b5702a"/><stop offset="1" stop-color="#ffe898"/>
    </linearGradient>
    <linearGradient id="${id}glaze" x1="30%" x2="65%" y2="96%"><stop stop-color="white" stop-opacity=".35"/><stop offset=".48" stop-color="white" stop-opacity="0"/><stop offset=".5" stop-color="black" stop-opacity=".1"/><stop offset="1" stop-color="black" stop-opacity="0"/></linearGradient>
   </defs>
   <g stroke-linejoin="round" stroke-linecap="round">
    <path d="${edge}" transform="translate(0 5)" stroke="#7d461b" stroke-width="9" fill="#7d461b"/>
    <path d="${edge}" stroke="${gold}" stroke-width="9" fill="var(--enamel)"/>
    <path d="${edge}" transform="scale(.90)" stroke="${gold}" stroke-width="2" fill="none"/>
    <circle r="69" stroke="${gold}" stroke-width="4" fill="var(--velvet)"/>
    <circle r="61" stroke="#ffdf91" stroke-width="3" stroke-dasharray="0.1 7.565" fill="none"/>
    ${[-1,1].map(sign=>`<g transform="scale(1 ${sign})" fill="${gold}"><path d="M0 -99L4 -88L15 -84L4 -80L0 -69L-4 -80L-15 -84L-4 -88Z"/>${j===0?'<circle cx="84" r="5"/><circle cx="-84" r="5"/>':''}</g>`).join('')}
    <g stroke="${gold}" stroke-width="3.5" fill="var(--honey)" transform="scale(1.12)">${emblem[t*3+j]}</g>
    <path d="${edge}" fill="url(#${id}glaze)"/>
   </g>
  </svg>`
 }
 window.samples.a=()=>{
  const team=Number(document.querySelector('.a-arena')?.className.match(/a-team-(\d)/)?.[1]||0)
  const {title,art}=window.petCatalog.a()[team]
  const [velvet,enamel,honey,label,pet]=palettes[team]
  const open=`<div class="sampleMedal" style="--velvet:${velvet};--enamel:${enamel};--honey:${honey}"><div class="samLine"><span>PAW CLUB</span><span>NO. 0${team+1}　/　${label}</span></div>`
  const titles=window.medalTitles.slice(team*3,team*3+3)
  const set=titles.map((name,j)=>({
   title:name+' · '+names[j],
   description:['金色珠点围住中央的','盾形外框内嵌一枚','八角星托起一枚'][j]+motifs[team*3+j]+'徽记。',
   get html(){return open+`<div class="samTitle">${title}　·　珐琅${names[j]}</div><div class="samJewel">${jewel(team,j)}</div><b>${name}</b><div class="samCode">✦　COLLECTOR’S SERIES　/　0${j+1}　✦</div></div>`}
  }))
  const artImage=window.petArt?.[art]
  set.push({title:title+' · 颁奖海报',description:'三枚主题勋章同框，颁给生活里闪闪发光的小主角。',get html(){return open+`<div class="samCup">${title} · 荣誉之星</div><div class="samPortrait">${artImage?`<img alt="${pet}" src="${artImage}">`:portrait(0)}</div><div class="samPodium">${titles.map((name,j)=>`<div>${jewel(team,j)}<strong>${name}</strong></div>`).join('')}</div><div class="samCode">★　ALL-STAR AWARDS　★</div></div>`}})
  return set
 }
})()
