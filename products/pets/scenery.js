// Story-specific scenery shared by the reader, printed page and keepsake.
function bookScenery(v,n,r){
 const gold='#ffce69',cream='#fff2cf',navy='#223955',coral='#dc6146'
 const idx=n<2?n:n+(r?4:0)
 const symbol=[
  ['rain','towel','box','window','box','box','window','bus','window','window'],
  ['ticket','bus','tower','tower','ticket','boat','sea','sea','boat','mail'],
  ['clock','mail','stars','bread','moon','mail','wind','stars','pot','pot']
 ][v][idx]
 const shapes={
 rain:Array.from({length:16},(_,j)=>`<path d="M${j*31} ${j*47%116}l-12 28" stroke="${cream}" stroke-width="4"/>`).join(''),
 towel:'<path fill="#78b3d8" d="M0 85Q60 40 190 88L180 156H0Z"/><path d="M0 96Q60 56 190 100" fill="none" stroke="white" stroke-width="7"/>',
 box:'<path fill="#b8793a" d="M10 65H139V151H10Z"/><path fill="#e3b87c" d="M10 65L36 19H173L139 65Z"/><circle cx="75" cy="113" r="31" fill="#633b24"/>',
 window:`<g stroke="${cream}" stroke-width="7"><rect x="7" y="4" width="141" height="147" fill="#6398a4"/><path d="M7 78H148M78 4V151"/></g><circle cx="42" cy="42" r="20" fill="${gold}"/>`,
 ticket:`<g transform="rotate(-14 96 76)"><rect x="7" y="30" width="180" height="92" rx="9" fill="${cream}"/><path stroke="${coral}" stroke-width="4" stroke-dasharray="5 4" d="M137 30V122"/><circle cx="48" cy="74" r="27" fill="${coral}"/><path stroke="${navy}" stroke-width="4" d="M85 61h32M85 75h32M85 89h17"/></g>`,
 bus:`<rect x="0" y="32" width="204" height="102" rx="20" fill="${coral}"/><path d="M0 102h204" stroke="${gold}" stroke-width="9"/>${[12,59,106,153].map(x=>`<rect x="${x}" y="44" width="38" height="42" fill="${cream}" rx="5"/>`).join('')}<circle cx="43" cy="136" r="18" fill="${navy}"/><circle cx="163" cy="136" r="18" fill="${navy}"/>`,
 tower:`<path d="M22 154L48 40H86L108 154Z" fill="${cream}"/><path fill="${coral}" d="M38 84H94L100 110H32Z M25 24L68 0L109 24Z"/><path d="M43 24H90V45H43Z" fill="${navy}"/><path d="M65 35L239 5V69Z" opacity=".6" fill="${gold}"/>`,
 boat:`<path fill="${cream}" d="M0 91L185 67L134 136H49Z"/><path fill="${coral}" d="M93 0L159 69L90 77Z"/><path d="M83 12L17 82L83 75Z" fill="${gold}"/>`,
 sea:Array.from({length:5},(_,j)=>`<path d="M0 ${j*23+22}q36 -26 72 0t72 0t72 0" fill="none" stroke="${cream}" stroke-width="5"/>`).join(''),
 mail:`<rect x="4" y="20" width="173" height="111" fill="${cream}"/><path d="M4 20L90 88L177 20" fill="#e4c397"/><circle cx="90" cy="83" r="14" fill="${coral}"/>`,
 clock:`<circle cx="75" cy="75" r="68" fill="${cream}" stroke="${gold}" stroke-width="7"/><path stroke="${navy}" d="M75 18V76L116 94" stroke-width="8" fill="none"/>`,
 stars:Array.from({length:9},(_,j)=>`<path transform="translate(${j*43%218} ${j*67%151})" fill="${gold}" d="M0 -24L6 -5L19 0L5 6L0 23L-6 5L-20 0L-5 -6Z"/>`).join(''),
 bread:`<path fill="${gold}" d="M17 115C-5 -11 184 -14 190 115Z"/><path stroke="${cream}" fill="none" stroke-width="9" d="M56 34l21 38M96 23l24 36M135 29l19 29"/>`,
 moon:`<path d="M114 2A75 75 0 1 0 156 119Q42 139 114 2" fill="${gold}"/>`,
 wind:`<path d="M0 45H131q52 0 25 -32M0 74H90q62 0 38 52M0 106H72" stroke="${cream}" stroke-width="7" fill="none"/>`,
 pot:`<path d="M9 73H182Q173 154 96 154Q19 154 9 73" fill="${coral}"/><ellipse cx="96" cy="73" rx="86" ry="16" fill="${gold}"/><path d="M56 48q-20 -22 1 -47M106 48q-20 -22 1 -47" fill="none" stroke="${cream}" stroke-width="7"/>`
 }
 return `<svg xmlns="http://www.w3.org/2000/svg" class="prop" viewBox="0 0 720 510" width="720" height="510" aria-hidden="true"><g transform="translate(${n%2?470:32} 25) rotate(${n%2?6:-5} 100 80)">${shapes[symbol]}</g></svg>`
}
