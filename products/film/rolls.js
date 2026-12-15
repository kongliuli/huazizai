(()=>{
 const list=document.querySelector('.roll-list')
 for(const [i,story] of window.filmStories.entries()){
  const link=document.createElement('a')
  link.href='../../apps/film/index.html?story='+(i+1)
  const label=document.createElement('small'),title=document.createElement('strong'),hint=document.createElement('span')
  label.textContent='VOL. '+String(i+1).padStart(2,'0')
  title.textContent=story.name
  hint.textContent=story.words.join(' · ')
  const strip=document.createElement('div')
  strip.className='roll-art'
  strip.setAttribute('aria-hidden','true')
  for(let j=0;j<4;j++)strip.append(printScene(i,j,256))
  link.append(strip,label,title,hint)
  list.append(link)
 }
})()
