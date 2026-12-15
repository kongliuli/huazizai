// 炭团的四张肖像，共用脸部花纹。
function portrait(i,scene=0){
 const colors=['#ffbd25','#ffc1c4','#22245b','#94cbd1'], ink='#192039', cream='#fff6df'
 const star=(x,y,s,c=cream)=>`<path fill="${c}" transform="translate(${x} ${y}) scale(${s})" d="M0 -1 Q.12 -.12 1 0 Q.12 .12 0 1 Q-.12 .12 -1 0 Q-.12 -.12 0 -1"/>`
 const stars=Array.from({length:29},(_,n)=>star((n*131+24)%360,(n*73+26)%378,n%3?4:12)).join('')
 const head=(x,y,k,r,closed)=>`<g transform="translate(${x} ${y}) rotate(${r}) scale(${k})">
 <path fill="${ink}" d="M-113 9 Q-123 -116 -105 -118 Q-95 -123 -46 -76 Q0 -87 45 -76 Q100 -124 108 -115 Q119 -109 112 6 C145 140 -151 136 -113 9"/>
 <path fill="#ef8983" d="M-101 -55 L-100 -97 L-68 -68 Z M100 -55 L99 -97 L68 -68Z"/>
 <path fill="${cream}" d="M-82 64 Q-77 36 -34 28 Q-11 20 -6 -18 Q0 -60 8 -16 Q12 21 38 29 Q79 39 80 65 Q5 115 -82 64"/>
 ${[-1,1].map(d=>`<g transform="scale(${d} 1)">
 ${closed?`<path d="M27 0 Q48 26 71 -1" stroke="${cream}" stroke-linecap="round" stroke-width="7" fill="none"/>`:`<ellipse cx="51" cy="-4" rx="27" ry="30" fill="#ffdc60"/><ellipse cx="47" cy="-5" rx="15" ry="25" fill="#121523"/><circle cx="42" cy="-17" r="6" fill="white"/>`}
 <ellipse cx="79" cy="30" rx="15" ry="7" fill="#ff928c"/>
 <path d="M0 35 Q8 55 24 42 M89 34 l47 -9 M89 43 l44 8" stroke="${ink}" stroke-width="4" fill="none" stroke-linecap="round"/></g>`).join('')}
 <path fill="#e97570" d="M-11 27 Q0 22 11 27 Q0 46 -11 27"/></g>`
 const space=['#242459','#623793','#155767'][scene%3]
 const imgs=[
 `<path fill="#ff9723" d="M0 0L180 207 104 0H221L180 207 360 0V113L180 207 360 201V326L180 207 308 420H170L180 207 22 420H0V301L180 207 0 186Z"/>
 <path fill="#ed4932" stroke="${ink}" stroke-width="7" d="M132 282L73 403L130 389L159 416L193 296L217 413L255 386L300 402L231 267"/>
 <circle cx="180" cy="189" r="154" fill="${cream}" stroke="${ink}" stroke-width="8"/>
 <circle cx="180" cy="189" r="135" fill="#3170dd" stroke="${ink}" stroke-width="4"/>
 ${head(180,192,.92,-9,false)}
 <path d="M100 101L61 65L99 70L106 32L136 61L167 40L153 95Z" fill="#ffdf36" stroke="${ink}" stroke-width="6" stroke-linejoin="round"/>
 ${star(296,108,28)}${star(64,228,22)}
 <path fill="#f04c35" stroke="${ink}" stroke-width="6" d="M24 261Q180 306 336 261L325 296L337 318Q180 361 23 318L36 291Z"/>
 <text x="180" y="325" fill="white" font-family="Arial" font-size="38" font-weight="900" text-anchor="middle">★  MVP  ★</text>`,
 `<circle cx="180" cy="204" r="156" fill="#ffdfd7"/>
 <g transform="rotate(8 180 210)"><rect x="61" y="61" width="245" height="295" fill="${cream}"/>
 <path stroke="#ed918a" stroke-width="3" d="M90 92H271M90 117H225"/></g>
 ${head(172,194,.92,9,true)}
 <path d="M25 208L178 299L335 208V399H25Z" fill="#ed665d"/>
 <path d="M25 208L181 301L335 208M25 399L152 285M335 399L206 285" stroke="#ab3441" stroke-width="4" fill="none"/>
 <path fill="#ff8976" d="M25 399L155 285Q180 268 207 285L335 399Z"/>
 <path d="M180 353C88 299 154 269 180 303C206 269 272 299 180 353" fill="#a72d46"/>
 <g fill="${cream}" stroke="${ink}" stroke-width="5"><rect x="61" y="209" width="58" height="57" rx="26"/><rect x="236" y="209" width="58" height="57" rx="26"/></g>
 <path d="M276 104C199 39 262 26 280 63C314 29 346 77 276 104" fill="#cc284b"/>${star(46,133,22,'#fff')}`,
 `<rect width="360" height="420" fill="${space}"/>${stars}
 <circle cx="280" cy="66" r="39" fill="#fa956f"/><ellipse cx="280" cy="66" rx="69" ry="12" transform="rotate(-21 280 66)" stroke="#ffc685" stroke-width="5" fill="none"/>
 <path d="M39 431Q45 289 166 282Q290 277 321 432" fill="#d3dafa" stroke="#8b94da" stroke-width="14"/>
 <circle cx="172" cy="219" r="143" fill="#9295ef" stroke="#e4eaff" stroke-width="10"/>
 <circle cx="172" cy="219" r="126" fill="#413785"/>
 ${head(172,219,1,-12,false)}
 <path d="M68 157Q85 114 149 101" stroke="white" stroke-width="13" stroke-linecap="round" fill="none"/>
 <path d="M61 317Q164 392 282 317" stroke="#ee725a" stroke-width="22" fill="none"/>
 <rect x="135" y="372" width="76" height="42" rx="8" fill="#484387"/><circle cx="155" cy="392" r="9" fill="#ffac67"/>${star(312,259,33)}`,
 `<circle cx="111" cy="108" r="73" fill="#fff0b7"/>
 <path d="M0 216Q85 92 202 186T360 135V420H0Z" fill="#599790"/>
 <path d="M0 153Q104 276 261 179T360 264V420H0" fill="#246263"/>
 <path d="M35 207V126L92 81L146 126V207" fill="#ffda97"/><path d="M18 133L93 59L165 133" fill="#b85737"/>
 <path d="M56 156h23v25H56Z" fill="#fffae1"/>
 ${head(208,236,.85,7,true)}
 <path fill="#c96538" d="M0 299Q90 269 179 325Q270 270 360 299V420H0"/>
 <path fill="${cream}" d="M15 275Q103 248 179 315Q256 246 345 275V402Q262 383 179 423Q96 383 15 402"/>
 <path fill="#ebd9af" d="M179 315Q256 246 345 275L179 420Z"/>
 <path d="M179 315V420M43 311Q96 301 144 332M43 336Q96 326 144 356M43 361Q96 351 117 368" stroke="#b69263" stroke-width="4" fill="none"/>
 ${star(210,89,21)}${star(300,51,13)}${star(317,157,23)}`]
 if(i===2 && scene===1) imgs[2]+=`<path fill="#ef648c" d="M52 161Q118 -9 264 79L297 104Z"/><circle cx="154" cy="61" r="14" fill="#fecc59"/><g transform="rotate(34 275 325)"><rect x="265" y="290" width="19" height="150" rx="9" fill="#ffcb55"/><path d="M253 291Q239 266 279 220Q275 243 298 270L295 291Z" fill="#67ebce"/></g>`
 if(i===2 && scene===2) imgs[2]+=`<rect x="76" y="177" width="191" height="84" rx="38" fill="#3cebea" fill-opacity=".23" stroke="#f6bc5e" stroke-width="10"/><path d="M216 294Q314 338 314 247V119" fill="none" stroke="#ffa657" stroke-width="19"/><g stroke="#b1ffff" stroke-width="4" fill="none"><circle cx="308" cy="89" r="9"/><circle cx="335" cy="52" r="16"/></g>`
 if(i===3 && scene===1) imgs[3]=`<rect width="360" height="420" fill="#324e77"/>${stars}<path fill="#d39c62" d="M0 305H360V420H0Z"/><ellipse cx="180" cy="233" rx="159" ry="177" fill="#6cace7"/>${head(178,199,1,-9,true)}<path d="M25 225Q177 333 336 242L312 399H55Z" fill="#5091cb"/><path d="M25 225L307 373M333 251L180 306" stroke="#a7d7ff" stroke-width="14"/><ellipse cx="128" cy="280" rx="31" ry="22" fill="${cream}"/>`
 if(i===3 && scene===2) imgs[3]=`<rect width="360" height="420" fill="#ffe1a1"/><path fill="#9bcdd8" d="M39 24H321V248H39Z"/><circle cx="252" cy="93" r="47" fill="#fff2bc"/><path d="M180 24V248M39 138H321" stroke="#fff6df" stroke-width="13"/><path d="M0 310Q110 153 360 232V420H0Z" fill="#fff8df"/>${head(142,244,.92,-19,true)}<path d="M0 373Q217 316 360 237V420H0Z" fill="#589ec9"/>${star(284,204,22)}`
 return `<svg viewBox="0 0 360 420" aria-hidden="true" style="background:${colors[i]}">${imgs[i]}</svg>`
}
