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
  '<path d="M-38 -5H38Q34 25 11 27V32H-11V27Q-34 25-38-5Z"/><path d="M-17 -14q8 -6 0 -15M0 -14q8 -8 0 -20M17 -14q8 -6 0 -15" fill="none"/>',
  '<path d="M0 33C-76 -11 -22 -51 0 -19C22 -51 76 -11 0 33Z"/>',
  '<circle r="32" fill="none"/><path d="M23 -30L9 8L-23 30L-9 -8Z"/><circle r="4" fill="#765732"/>',
  '<path d="M2 -36A36 36 0 1 0 36 8Q-9 17 2 -36Z"/><path d="M23 -31L26 -22L35 -19L26 -16L23 -7L20 -16L11 -19L20 -22Z"/>',
  '<path d="M-15 -26L27 -36V18C27 33 2 33 2 21Q3 10 18 12V-19L-7 -13V24C-7 39 -33 39 -33 26Q-33 16 -15 17Z"/>'
 ]
 const outlines=[
  'M0 -117A117 117 0 1 1 0 117A117 117 0 1 1 0 -117Z',
  'M0 -119Q59 -91 103 -94L99 9Q91 79 0 122Q-91 79 -99 9L-103 -94Q-59 -91 0 -119Z',
  'M0 -126L33 -84L89 -89L84 -33L126 0L84 33L89 89L33 84L0 126L-33 84L-89 89L-84 33L-126 0L-84 -33L-89 -89L-33 -84Z'
 ]
 const names=['圆章','盾章','星章']
 function jewel(t,j,poster=false){
  const id='petGem'+t+j+(poster?'p':'')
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
    <g stroke="${gold}" stroke-width="3.5" fill="var(--honey)" transform="scale(1.12)">${emblem[t]}</g>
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
   description:['圆形金边环绕一圈珠点，中央嵌入'+title+'的主题纹章。','盾形外框收成一枚尖角，深色珐琅上托着金色徽记。','八个金色尖角沿外圈展开，留给这一组的最后一枚。'][j],
   html:open+`<div class="samTitle">${title}　·　珐琅${names[j]}</div><div class="samJewel">${jewel(team,j)}</div><b>${name}</b><div class="samCode">✦　COLLECTOR’S SERIES　/　0${j+1}　✦</div></div>`
  }))
  const artImage=window.petArt?.[art]
  set.push({title:title+' · 颁奖海报',description:'三枚主题勋章同框，颁给生活里闪闪发光的小主角。',html:open+`<div class="samCup">${title} · 荣誉之星</div><div class="samPortrait">${artImage?`<img alt="${pet}" src="${artImage}">`:portrait(0)}</div><div class="samPodium">${titles.map((name,j)=>`<div>${jewel(team,j,true)}<strong>${name}</strong></div>`).join('')}</div><div class="samCode">★　ALL-STAR AWARDS　★</div></div>`})
  return set
 }
})()
