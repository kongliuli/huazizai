(() => {
'use strict';
const script=document.currentScript.src,root=document.getElementById('root'),$=(s,c=document)=>c.querySelector(s),all=(s,c=document)=>[...c.querySelectorAll(s)];
const esc=s=>String(s).replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[k]);
const STORAGE_ERROR='未能保存到本机，请检查浏览器存储空间或权限后重试。';
const READ_ERROR='未能读取本机收藏记录，请检查浏览器存储权限或重试。';
function formatError(err,fallback=STORAGE_ERROR){
 if(!err||typeof err!=='object')return fallback;
 if(typeof DOMException!=='undefined'&&err instanceof DOMException)return fallback;
 const name=typeof err.name==='string'?err.name:'';
 if(name&&name!=='Error')return fallback;
 const msg=typeof err.message==='string'?err.message.trim():'';
 if(!msg||!/[\u4e00-\u9fff]/.test(msg))return fallback;
 return msg;
}
function watch(update){
 let raf=false;
 const again=()=>{if(!raf){raf=true;requestAnimationFrame(()=>{raf=false;update()})}};
 new MutationObserver(again).observe(root,{childList:true,subtree:true,attributes:true,attributeFilter:['aria-pressed','data-profile-scope']});
 again()
}
function row(container,id,html,before){
 if(!container||$('.edition-'+id,container))return;
 const el=document.createElement('div');el.className='edition edition-'+id;el.innerHTML=html;
 if(before&&before.parentNode===container)container.insertBefore(el,before);else container.appendChild(el);
 return el;
}
const font='Georgia,"Songti SC","SimSun",serif',body='"PingFang SC","Microsoft YaHei",sans-serif';
function art(){
 const c=document.createElement('canvas');c.width=1080;c.height=1440;
 const g=c.getContext('2d');
 const box=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(x,y,w,h)};
 const line=(x,y,X,Y,col,n=2)=>{g.beginPath();g.strokeStyle=col;g.lineWidth=n;g.moveTo(x,y);g.lineTo(X,Y);g.stroke()};
 const circle=(x,y,r,col)=>{g.fillStyle=col;g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fill()};
 const text=(str,x,y,size,col,face=body,weight=400,align='left',max=932)=>{
   g.font=weight+' '+size+'px '+face;g.textAlign=align;g.textBaseline='middle';g.fillStyle=col;g.fillText(str,x,y,max)
 };
 const wrap=(str,x,y,w,size,line,col,limit=5,face=body)=>{
   g.font='400 '+size+'px '+face;
   const arr=[];let v='';
   for(const ch of str){if(v&&g.measureText(v+ch).width>w){arr.push(v);v=ch}else v+=ch}
   if(v)arr.push(v);
   if(arr.length>limit)arr[limit-1]=arr[limit-1].slice(0,-1)+'…';
   arr.slice(0,limit).forEach((s,i)=>text(s,x,y+i*line,size,col,face,400,'left',w));
   return y+Math.min(limit,arr.length)*line;
 };
 return {c,g,box,line,text,circle,wrap}
}
function image(url){return new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=reject;img.src=url})}
function preview(c,title,privacy){
 const el=document.createElement('dialog');el.className='edition edition-preview';el.setAttribute('aria-label','专题卡预览');
 const url=c.toDataURL('image/png');
 el.innerHTML=`<header><h2>核对专题卡</h2><button type="button" aria-label="关闭专题卡预览">关闭</button></header><img src="${url}" alt="${esc(title)}"><p>${esc(privacy)} 手机可长按图像保存。</p><a href="${url}" download="${esc(title)}.png">下载专题卡 PNG</a>`;
 document.body.append(el);$('button',el).onclick=()=>el.close();el.addEventListener('click',e=>{if(e.target===el)el.close()});el.onclose=()=>el.remove();el.showModal()
}
const looks=[
 ['过街听雨','苔绿短风衣','燕麦直筒裤','柿红小方包','#486350','#DCCCB4','#A8452C','早春阵雨，坐地铁去开会。','短风衣盖到胯骨，裤脚停在鞋面上方，转车时少沾路上的水。','露出燕麦裤的直线，把红色留给贴身的小包。','长风衣也可以，扣上腰带，别让衣摆和宽裤一起往外撑。','jacket','pants'],
 ['花市的白墙','杏仁开衫','豆青伞裙','野莓手袋','#DBC6A6','#78947A','#963A53','逛花市，要空出一只手拿花。','开衫的最后一颗扣子停在裙腰附近，走动时裙摆自己散开。','开衫和裙子都选低饱和，莓色用在手腕边的小包。','用直筒半裙代替伞裙，开衫松开最下方两颗扣子。','cardigan','skirt'],
 ['新开的展览','靛蓝短外套','薄雾百褶裙','橘褐斜挎包','#284864','#CACBC0','#BB653F','春日下午的开幕酒会，想留一点活动余地。','外套肩线稍挺，内搭收在裙腰里，让褶裥从腰部顺直落下。','用深外套做画框，浅色裙子给挎包留出干净背景。','换成浅色阔裤，选垂感面料并保留露出的腰线。','jacket','pleats'],
 ['沿河骑行','砂岩衬衫','墨松工装裤','芥末腰包','#C79575','#304E43','#D1A338','春日骑车去喝一杯咖啡。','上衣下摆塞进腰头，裤脚束起或卷窄。包带贴身，不垂在车侧。','暖棕靠近脸，墨松色压住下半身，小块明黄呼应上衣。','用直筒牛仔裤代替工装裤，出发前把裤脚收好。','shirt','cargo'],
 ['空调房的午后','浅蓝衬衫','墨灰西裤','焦糖公文包','#A5C6D3','#3C4448','#A85C32','盛夏在办公室和街头之间往返。','宽松衬衫当轻外层，里面穿薄背心。袖口挽两道，手臂处留风。','蓝与灰在明暗上拉开距离，焦糖包替冷色添一点暖意。','换一件薄针织外搭，领口露出同色背心即可。','shirt','pants'],
 ['沿海早市','柠檬短袖','海盐短裤','深海蓝提袋','#E7D477','#EFE6CF','#244F71','海边早市，阳光足，走路多。','箱形短袖略盖短裤腰头，裤腿留一点松量。薄帆布袋背在肩上。','大面积用两种浅色，最深的蓝留给提袋，走远也看得清轮廓。','换米白过膝裙，裙摆不要拖地。','tee','shorts'],
 ['傍晚的露台','桑葚薄衫','玫瑰灰长裙','奶白手提包','#743B51','#B28F99','#F0E3CC','夏夜晚餐，在露台和室内之间换座。','轻薄上衣收进长裙，腰间不堆布。冷气强时加一件浅色披肩。','同色裙衫以材质区分，浅包借傍晚的光抬亮一小块。','用平纹薄棉替代有光泽的上衣，裙子保留细褶。','tee','pleats'],
 ['慢车到站','鼠尾草短袖','水洗蓝长裤','姜黄斜挎包','#96AE99','#5B7894','#C89039','暑期短途坐车，背一只小包。','上衣下摆不束紧，薄长裤的腰头留出坐下的余量。','绿与蓝都带一点灰，姜黄只放在随手拿票的位置。','换成灰蓝工装短裤，把薄外套放在包里。','tee','pants'],
 ['雨后的图书馆','驼色西装','海军蓝西裤','砖红长柄包','#AE7B4F','#273C55','#A34835','入秋第一场报告，结束后还要赶路。','西装敞开，内搭塞入高腰裤。裤子垂到鞋面，露一点皮鞋。','外套和包同属暖色，冷蓝长裤把两者隔开，层次会更清楚。','换成深蓝长裙，包改短柄，让重心靠近腰线。','jacket','pants'],
 ['落叶野餐','砖橙卫衣','卡其工装裤','深褐帆布袋','#B45632','#B2A17A','#543A30','秋日草地聚会，坐下和起身都要方便。','选不过长的卫衣，裤管有余量，蹲下时膝盖还能活动。','先让橙色成为焦点，其他两色靠近泥土和落叶。','用橙色针织替代卫衣，裤侧大口袋可以省掉。','knit','cargo'],
 ['月台等风','铅灰外套','雾蓝直筒裤','枯叶黄提包','#43474D','#7F9AA9','#CB9132','秋风里的通勤换乘，手上还有一本书。','高领薄衫外加短外套，直筒裤配低跟鞋。把常用物品留在外袋。','灰蓝连成一片，让一只琥珀色的包成为视线的落点。','外套换成同色开衫，内搭改为浅色圆领。','jacket','pants'],
 ['老城唱片店','栗色开衫','香草长裙','墨绿小方包','#6B4434','#E0D0B0','#245644','深秋周末，逛唱片店再去看电影。','开衫缩短到腰，伞裙过膝。选不过大的包，翻唱片时不碰柜台。','厚重栗色靠近上半身，淡色裙装给绿色小包留出位置。','用米色阔腿裤代替伞裙，鞋子沿用深棕。','cardigan','skirt'],
 ['晨会之前','松针长大衣','炭灰西裤','赤陶公文包','#25493B','#494A4A','#AE5439','冬天早上从室外走进会议室。','把衬衫和薄羊毛衫叠在大衣里，室内脱掉外套仍有完整层次。','深绿和炭灰收住轮廓，用一件赤陶色的小配件点亮下半身。','换成深绿短羽绒，内搭下摆不要比外套长太多。','coat','pants'],
 ['雪后的面包房','奶油棉服','栗褐直筒裤','莓红提袋','#E9D6AE','#694636','#A32D49','冬日散步，拎一袋刚出炉的面包回家。','短棉服搭线条清楚的长裤，裤脚不盖住鞋跟，脚踝交给厚袜。','上浅下深，红色集中成一小块，让奶油色保持干净。','没有浅色棉服，就把浅色换到围巾，外套沿用深棕。','puffer','pants'],
 ['剧场散场','深蓝长大衣','青铅百褶裙','旧金小包','#25344A','#698286','#B08A4F','冬夜看演出，室内有暖气，散场后要走一段路。','大衣长度接近裙摆，坐下前脱掉外层。内搭用薄而暖的针织。','从深蓝过渡到灰青，手边的暖金色不必再配同色大围巾。','用灰青阔腿裤换掉裙装，保留短靴和小包。','coat','pleats'],
 ['厨房里的团圆','枣红针织','深橄榄长裤','燕麦小提包','#893536','#545839','#D6C39D','冬日回家吃饭，围着餐桌坐很久。','外衣挂在门边，针织袖口收紧，坐下时裤腰仍有余地。','用深橄榄衬托枣红，米色提包换成同色发带也成立。','想减少红色面积，可把枣红换到背心，里面叠米白长袖。','knit','pants']
];
const seasons=['春','夏','秋','冬'],scenes=['通勤','户外','赴约','日常'];
const extras=[
 ['不配鞋履','奶白运动鞋','栗色乐福鞋','黑色短靴','沙色凉鞋'],
 ['不配饰品','红格围巾','焦糖贝雷帽','玳瑁眼镜','珍珠项链']
];
const normalizeParts=p=>[...p.slice(0,3),p[3]||0,p[4]||0];
const validParts=p=>Array.isArray(p)&&[3,5].includes(p.length)&&p.every((id,i)=>Number.isInteger(id)&&id>=0&&id<(i<3?looks.length:extras[i-3].length));
function readValidRecords(driver,store,key,capacity,valid){
 try{return {rows:store.read(),partial:false}}
 catch(err){
  let raw,parsed;
  try{raw=driver.getItem(key);if(raw===null)throw err;parsed=JSON.parse(raw)}catch{throw err}
  if(!Array.isArray(parsed))throw err;
  const seen=new Set();
  const rows=parsed.filter(v=>v&&typeof v.id==='string'&&Number.isFinite(v.time)&&valid(v)&&!seen.has(v.id)&&seen.add(v.id)).slice(0,capacity);
  if(!rows.length)throw err;
  return {rows,partial:true};
 }
}
const pieces=row=>row.slice(1,4).concat(row.extras||[]);
function accessoryFields(host,change){
 const div=document.createElement('div');div.className='extras-fields';
 host.after(div);
 return extras.map((names,i)=>{
  const s=document.createElement('select');s.setAttribute('aria-label',i?'配饰':'鞋履');
  names.forEach((n,j)=>s.add(new Option(n,String(j))));
  s.onchange=()=>change(i+3,Number(s.value));div.append(s);return s
 });
}
function accessories([shoe,accent]=[]){
 const footwear=['',
 '<path fill="#fffdf3" d="M4 34Q12 9 28 11L67 28L91 6L116 18L144 34Q172 39 168 57H4Z"/><path fill="#567568" d="M40 26L67 41L92 25L83 42H62Z"/><path d="M2 53H169V65H3Z" fill="#e9ddbf"/><path d="M104 19L93 29M116 25L105 35M128 31L117 41"/>',
 '<path fill="#793e29" d="M3 17Q30 38 68 30L100 9L118 24Q171 21 169 53H3Z"/><path fill="#35241c" d="M3 51H170L161 59H65L42 55V65H3Z"/><path stroke="#dfbc79" stroke-width="6" d="M81 21L99 43M77 33L103 24"/>',
 '<path fill="#292932" d="M16 -23H89L84 13Q93 31 146 34Q170 36 168 53H10Z"/><path fill="#101016" d="M9 49H169L164 60H71L52 54V67H9Z"/><path fill="#535362" d="M36 -16H68L62 24H39Z"/><path stroke="#bd9762" d="M18 -18H86"/>',
 '<path fill="#b67b45" d="M4 47H167L157 61H9Z"/><path stroke="#c28b55" stroke-width="13" d="M12 44V12L61 34L83 11L100 47M116 46L126 24L152 46"/><rect x="51" y="24" width="18" height="14" fill="#f8d08b"/>'];
 const jewelry=['',
 '<path fill="#974033" d="M18 3H143V41H96L133 85L100 104L65 52L56 111L20 102L31 41H18Z"/><path stroke="#efc28d" stroke-width="5" d="M25 16H140M25 31H140M43 4L30 102M55 4L44 104M82 43L115 90"/>',
 '<path fill="#b66d38" d="M5 62Q-7 26 72 15L76 4H83L85 15Q144 19 159 51Q165 67 127 70L38 85Q15 85 5 62Z"/><path fill="#734029" d="M30 77L140 57L136 72L43 90Z"/>',
 '<g stroke="#623623" stroke-width="8" fill="#92674833"><path d="M5 25Q77 9 70 51Q65 85 29 74Q9 69 5 25ZM93 51Q85 9 158 25Q152 69 132 74Q98 85 93 51ZM70 42Q80 32 93 42"/></g>',
 Array.from({length:19},(_,i)=>'<circle fill="#ffffed" stroke="#b59862" cx="'+(83+72*Math.cos(i*Math.PI/18))+'" cy="'+(7+85*Math.sin(i*Math.PI/18))+'" r="7"/>').join('')];
 return '<g stroke="#503b2f" stroke-width="2.5" stroke-linejoin="round" fill="none"><g transform="translate(692 40)">'+(jewelry[accent]||'')+'</g><g transform="translate(690 174)">'+(footwear[shoe]||'')+'</g></g>';
}
const artBox=(data,key)=>{
 const [title,t,b,bag,main,second,detail,brief,shape,hue,swap,top,bottom]=data;
 const blouse=top==='shirt'||top==='jacket'||top==='coat',long=top==='coat',short=top==='tee',down=top==='puffer',cardigan=top==='cardigan',cargo=bottom==='cargo',crop=bottom==='shorts';
 const skirt=['skirt','pleats'].includes(bottom);
 const low=short?187:298,end=long?414:down?265:296;
 return `<svg viewBox="0 0 900 520" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(pieces(data).join('、'))}">
 <defs><linearGradient id="silk${key}" x1="0" x2="1"><stop stop-color="#fff" stop-opacity=".2"/><stop offset=".4" stop-color="#fff" stop-opacity=".02"/><stop offset="1" stop-color="#000" stop-opacity=".13"/></linearGradient></defs>
 <rect width="900" height="520" fill="#eee6d9"/>
 <path d="M0 110H900M0 262H900M0 414H900M225 0V520M450 0V520M675 0V520" stroke="#a6906a" opacity=".16" stroke-dasharray="3 8"/>
 <g stroke="#3d3025" stroke-width="2.2" stroke-linejoin="round" stroke-opacity=".45">
 <g transform="translate(35 ${long?26:57}) rotate(-5 180 188)">
 <path fill="${main}" d="M130 23L67 43 2 ${low-15}L53 ${low} 92 124 74 ${end} Q186 ${end+16} 298 ${end}L282 124 324 ${low} 371 ${low-15} 307 44 244 23Z"/>
 <path d="M130 23L67 43 2 ${low-15}L53 ${low} 92 124 74 ${end} Q186 ${end+16} 298 ${end}L282 124 324 ${low} 371 ${low-15} 307 44 244 23Z" fill="url(#silk${key})"/>
 <path d="M67 43L91 124M307 44L282 124M7 ${low-26}l50 16M317 ${low-10}l50-15M75 ${end-13}Q185 ${end+2} 297 ${end-13}" fill="none"/>
 ${blouse||cardigan||down?`<path d="M132 23L186 ${down?67:144}L241 23Z" fill="#fff7e7"/><path d="M186 ${down?68:143}V${end}" fill="none"/>${Array.from({length:long?5:3},(_,i)=>`<circle cx="201" cy="${163+i*42}" r="4" fill="#f0dcaa"/>`).join('')}`:`<path d="M130 23q54 65 114 0Z" fill="#ede4d4"/><path d="M129 28q57 75 116 0" fill="none"/>`}
 ${blouse?`<path fill="${main}" d="M132 16L186 145 110 90 132 72 104 56ZM242 16L186 145 261 90 240 72 269 56Z"/><path d="M92 202l65 5M217 207l65-5" stroke-width="6"/>`:''}
 ${cardigan?`<path d="M120 28L174 151V${end-10}M252 28L198 151V${end-10}" stroke-width="8" fill="none" stroke="#fff0dc"/><path d="M103 196h53v49q-26 15-53 0ZM218 196h53v49q-26 15-53 0Z" fill="url(#silk${key})"/>`:''}
 ${short?`<path d="M225 106h43v39l-21 12-22-12ZM225 115h43" fill="url(#silk${key})"/>`:''}
 ${down?`<path d="M123 27Q184-18 248 27L223 71Q187 56 150 71Z" fill="${main}"/>${[98,144,190,236].map(y=>`<path d="M87 ${y}Q188 ${y+16} 282 ${y}" fill="none"/>`).join('')}`:''}
 ${top==='knit'||cardigan?Array.from({length:19},(_,i)=>`<path d="M${95+i*10} 148v138" opacity=".27"/>`).join(''):''}
 </g>
 <g transform="translate(461 35) rotate(5 118 191)">
 ${skirt?`<path fill="${second}" d="M42 15H192L252 380Q112 462-25 380Z"/><path d="M42 15H192L252 380Q112 462-25 380Z" fill="url(#silk${key})"/>
 ${Array.from({length:bottom==='pleats'?12:5},(_,i)=>{const x=(i+1)/(bottom==='pleats'?13:6);return `<path d="M${42+150*x} 38L${-22+270*x} ${378+29*Math.sin(x*3.14)}" opacity=".62"/>`}).join('')}`:
 `<path d="M27 17H204L239 ${crop?191:421} 136 ${crop?197:425} 114 136 89 ${crop?195:424} -12 ${crop?190:416}Z" fill="${second}"/>
 <path d="M27 17H204L239 ${crop?191:421} 136 ${crop?197:425} 114 136 89 ${crop?195:424} -12 ${crop?190:416}Z" fill="url(#silk${key})"/>
 <path d="M24 98Q55 95 70 42M164 42Q170 88 210 98M114 35V136M55 122L36 ${crop?182:406} M171 122L189 ${crop?184:406}" fill="none"/>
 ${cargo?'<path d="M8 196H87V283H5ZM145 196H220L224 283H148Z" fill="none"/>':''}`}
 <path d="M34 14H199L203 39H30Z" fill="${second}"/><circle cx="115" cy="25" r="4" fill="#ebdbbb"/>
 </g>
 <g transform="translate(690 268) rotate(-9 80 90)">
 ${bag.includes('公文')?`
 <path d="M51 79V51Q51 40 63 40H117Q129 40 129 51V79" fill="none" stroke="${detail}" stroke-opacity="1" stroke-width="13"/>
 <rect x="0" y="70" width="178" height="119" rx="10" fill="${detail}"/>
 <path d="M6 82H172V125H6Z" fill="url(#silk${key})"/>
 <rect x="8" y="78" width="162" height="102" rx="6" fill="none" stroke="#fff7df" stroke-dasharray="4 4"/>
 <path d="M35 70h18v70H35ZM125 70h18v70h-18Z" fill="#0002"/>
 <path d="M35 119h18v13H35ZM125 119h18v13h-18Z" fill="#f4d99e"/>`:
 /方包|斜挎|腰包/.test(bag)?`
 <path d="M18 113C-4 -25 179 -25 161 113" fill="none" stroke="${detail}" stroke-width="9" stroke-opacity="1"/>
 <rect x="6" y="96" width="169" height="99" rx="${bag.includes('腰包')?41:17}" fill="${detail}"/>
 <path d="M10 108L89 153L171 108" fill="url(#silk${key})"/>
 <circle cx="89" cy="151" r="11" fill="#f3d18d"/>
 <path d="M19 168Q90 200 161 168" fill="none" stroke="#fff6e0" stroke-dasharray="4 4"/>`:`
 <path d="M37 95Q40-27 129 56Q143 78 139 120" stroke="${detail}" stroke-opacity="1" fill="none" stroke-width="14"/>
 <path d="M16 84H156L180 193Q95 213 1 195Z" fill="${detail}"/>
 <path d="M16 84H156L163 128Q86 144 9 127Z" fill="url(#silk${key})"/>
 <path d="M22 91H151L156 122Q86 135 16 122ZM13 142L8 188Q82 201 173 187L167 142" fill="none" stroke="#fff2ce" stroke-dasharray="4 5" stroke-opacity=".72"/>
 <rect x="81" y="116" width="22" height="23" rx="4" fill="#e8cc89"/>
`}
 </g></g>
 ${accessories(data.extraIds)}
 <path d="M50 465h240" stroke="#8c785a" stroke-width="2"/><circle cx="52" cy="465" r="5" fill="${main}"/><circle cx="72" cy="465" r="5" fill="${second}"/><circle cx="92" cy="465" r="5" fill="${detail}"/>
 </svg>`
};
let selected=0,aside=0,serial=0,pendingConfirm=false;
function paint(d,idx){
 const data=looks[idx];selected=idx;serial++;pendingConfirm=false;
 const wasOpen=d.open;
 const prev=wasOpen&&d.contains(document.activeElement)?document.activeElement:null;
 let focusSel='';
 if(prev){
   if(prev.dataset.season!=null)focusSel=`[data-season="${prev.dataset.season}"]`;
   else if(prev.dataset.scene!=null)focusSel=`[data-scene="${prev.dataset.scene}"]`;
   else if(prev.hasAttribute('data-style-stage'))focusSel='[data-style-stage]';
   else if(prev.hasAttribute('data-save-look'))focusSel='[data-save-look]';
   else if(prev.hasAttribute('data-fit-close'))focusSel='[data-fit-close]';
 }
 const [title,top,bottom,bag,main,second,detail,brief,shape,hue,swap]=data;
 const tab=Math.floor(idx/4),slot=idx%4;
 d.innerHTML=`<header><h2>四季衣橱 · 16 套</h2><button data-fit-close>关闭</button></header>
 <div class="season-inner"><nav aria-label="选季节">${seasons.map((s,i)=>`<button data-season="${i}" aria-pressed="${tab===i}">${s}</button>`).join('')}</nav>
 <div class="look-scenes">${scenes.map((s,i)=>`<button data-scene="${i}" aria-pressed="${slot===i}">${s}</button>`).join('')}</div>
 <div class="mix-controls"><button type="button" class="mix-open">一衣四穿 ↗</button><button type="button" class="free-open">自由换装 ↗</button></div>
 <div class="paper-look">${artBox(data,'inside')}<small>${seasons[tab]} · ${scenes[slot]}　/　${String(idx+1).padStart(2,'0')}</small></div>
 <section class="season-sub"><h2>${title}</h2><p>${brief}</p></section>
 <div class="swatch-line">${[main,second,detail].map((hex,k)=>`<div><i style="background:${hex}"></i><strong>${[top,bottom,bag][k]}</strong><small>${hex}</small></div>`).join('')}</div>
 <div class="advice"><p><b>版型</b>${shape}</p><p><b>配色</b>${hue}</p><p><b>可替换</b>${swap}</p></div>
 <p class="disclose">试搭只把三色放入当前草稿，单品与图案留作参考。不会自动改写七日计划或使用衣橱照片。</p>
 <div class="fit-footer"><button type="button" data-style-stage>试穿这三色</button><button type="button" data-save-look>导出造型卡</button>
 <button data-hz-apply="1" hidden type="button" data-colors="${main},${second},${detail}">仅套用三色</button></div>
 <p role="status" data-fit-msg></p></div>`;
 if(!wasOpen)d.showModal();d.scrollTop=0;
 if(focusSel){const target=$(focusSel,d);if(target)target.focus({preventScroll:true});}
}
let routePending=true;
function routeWardrobe(){
 if(!routePending)return;
 const key=location.hash.slice(4);
 const trigger=$('[data-closet-route="'+(['free','saved','week'].includes(key)?key:'none')+'"]');
 if(!trigger||!location.hash.startsWith('#go-'))return;
 routePending=false;
 if(!document.querySelector('dialog[open]'))trigger.click();
}
window.addEventListener('hashchange',()=>{routePending=true;routeWardrobe()});
function add(){
 const parent=$('.ws-info'),head=$('.weekstudio');
 if(!parent||!head)return;
 const current=Math.floor(((new Date().getMonth()+10)%12)/3)*4;
 row(head,'wardrobe',`<button type="button" data-fit-enter><div class="fit-mini">${artBox(looks[current],'cover')}</div><span><small>春 · 夏 · 秋 · 冬</small><b>四季衣橱，16 套造型</b><em>选场合、看剪裁，试试一衣四穿　↗</em></span></button>
`,$('.ws-nav',head));
 row(head,'wardrobe-shortcuts',` <nav class="closet-links" aria-label="衣橱快捷入口">
 <button data-closet-route="free">自由换装</button>
 <button data-closet-route="saved">搭配收藏</button>
 <button data-closet-route="week">七日计划</button>
 </nav>`,$('.cs-head',head)||head.firstElementChild);
 if(!$('.fit-studio',parent)){
   const d=document.createElement('dialog');d.className='edition fit-studio';d.setAttribute('aria-label','四季造型集');
   d.addEventListener('click',e=>{if(e.target===d)d.close()});
   d.addEventListener('close',()=>{pendingConfirm=false;$('[data-fit-enter]')?.focus({preventScroll:true})});
   parent.append(d);
 }
 routeWardrobe();
}
function bindTry(parent,panel,apply,status,getLook,confirmed,setConfirmed){
 apply.onclick=()=>{
  const undo=all('.ws-info button').find(el=>el.textContent.trim()==='撤销试搭');
  if(undo&&!undo.disabled&&!confirmed()){setConfirmed(true);apply.textContent='确认替换试搭';return}
  const bridge=$('[data-hz-apply]',parent),old=bridge.dataset.colors;
  const wanted=getLook().slice(4,7).map(s=>s.toUpperCase());
  bridge.dataset.colors=wanted.join(',');
  try{bridge.click()}finally{bridge.dataset.colors=old}
  requestAnimationFrame(()=>{
   const now=all('.ws-info .ws-tones button').map(t=>t.getAttribute('aria-label')?.match(/#[\da-f]{6}/i)?.[0]?.toUpperCase());
   if(now.join()===wanted.join()){panel.close();parent.close();$('.ws-tones')?.scrollIntoView({block:'center'})}
   else status.textContent='试搭没有完成，请重新选择。';
  });
 };
}
function openWeek(driver,favorites,base,assemble){
 const days=['周一','周二','周三','周四','周五','周六','周日'];
 const validWeek=item=>Array.isArray(item.days)&&item.days.length===7&&item.days.every(day=>validParts(day));
 const store=HZZ.recordStore(driver,'hzz:wardrobe:week:v1',1,validWeek);
 const rotate=(i,n)=>Math.floor(i/4)*4+(i+n)%4;
 const auto=()=>[[0,0,0],[1,1,1],[2,0,1],[0,1,0],[1,0,0],[2,1,1],[0,0,1]].map(set=>set.map((offset,i)=>rotate(base[i],offset)).concat(base.slice(3)));
 const weekState=readValidRecords(driver,store,'hzz:wardrobe:week:v1',1,validWeek);
 let saved=weekState.rows[0],plan=saved?saved.days.map(normalizeParts):auto(),active=0,dirty=false;
 const d=document.createElement('dialog');d.className='edition mix-board capsule-week';d.setAttribute('aria-label','七日胶囊衣橱');
 d.innerHTML=`<header><h2>七日胶囊衣橱</h2><button data-exit>返回</button></header>
 <div class="mix-inner"><div class="week-days"></div><div class="week-art"></div>
 <select aria-label="为当天选择搭配"><option value="">换成当前搭配或收藏…</option><option value="current">当前自由搭配</option></select>
 <div class="week-fields"></div>
 <p class="week-total"></p><details><summary>查看单品复用次数</summary><div class="week-count"></div></details>
 <div class="mix-controls"><button data-auto>从当前搭配重排</button><button data-keep>保存周计划</button></div>
 <button class="week-open" data-sheet>导出一周穿搭图</button><small role="status"></small></div>`;
 document.body.append(d);
 const status=$('small',d),pick=$('select',d),sheet=$('[data-sheet]',d);
 favorites.forEach((v,i)=>pick.add(new Option(v.name,String(i))));
 const tabs=days.map((name,i)=>{
  const b=document.createElement('button');b.textContent=name;
  b.onclick=()=>{active=i;draw()};$('.week-days',d).append(b);return b;
 });
 const fields=['上衣','下装','包袋'].map((name,i)=>{
  const s=document.createElement('select');s.setAttribute('aria-label',name);
  looks.forEach((row,j)=>s.add(new Option(row[i+1],String(j))));
  s.onchange=()=>{plan[active][i]=Number(s.value);dirty=true;draw()};
  $('.week-fields',d).append(s);return s;
 });
 fields.push(...accessoryFields($('.week-fields',d),(i,value)=>{plan[active][i]=value;dirty=true;draw()}));
 function counts(){
  const result=new Map();
  for(const parts of plan)parts.forEach((id,i)=>{
   if(i>=3&&!id)return;
   const name=i<3?looks[id][i+1]:extras[i-3][id];result.set(name,(result.get(name)||0)+1)
  });
  return [...result].sort((a,b)=>b[1]-a[1])
 }
 function draw(){
  tabs.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===active)));
  $('.week-art',d).innerHTML=artBox(assemble(plan[active]),'weekday');
  fields.forEach((s,i)=>s.value=String(plan[active][i]));
  const stats=counts();
  $('.week-total',d).textContent=stats.length+' 件单品 · '+new Set(plan.map(p=>p.join())).size+' 套搭配 · '+stats[0][0]+' 用了 '+stats[0][1]+' 次';
  $('.week-count',d).textContent=stats.map(([name,n])=>name+' × '+n).join('　');
  status.textContent=(driver.mode==='memory'?'仅本页暂存，刷新后消失。':'')+(dirty?'修改尚未保存。':weekState.partial?'已忽略损坏的周计划记录，仅载入有效计划；未覆盖已有内容。':saved?'已载入保存的周计划。':'已试排三件上衣、两件下装和两个包。');
 }
 pick.onchange=()=>{
  if(!pick.value)return;
  plan[active]=normalizeParts(pick.value==='current'?base:favorites[Number(pick.value)].parts);
  pick.value='';dirty=true;draw()
 };
 $('[data-auto]',d).onclick=()=>{
  if(!confirm('用本次自由搭配重新生成七天方案？保存前可以退出放弃。'))return;
  plan=auto();dirty=true;active=0;draw()
 };
 $('[data-keep]',d).onclick=()=>{
  try{saved=store.save({days:plan.map(p=>p.slice())},saved);dirty=false;draw()}
  catch(err){status.textContent=formatError(err)}
 };
 const leave=()=>!dirty||confirm('放弃未保存的周计划修改？');
 $('[data-exit]',d).onclick=()=>{if(leave())d.close()};
 d.oncancel=e=>{if(!leave())e.preventDefault()};d.onclose=()=>d.remove();
 sheet.onclick=async()=>{
  const rows=plan.map(assemble),stats=counts();
  sheet.disabled=true;
  try{
   const {g,c,text,box,line}=art();c.height=1920;
   const ink='#21483d',rust='#93492b';
   box(0,0,1080,1920,'#fcf7ec');box(0,0,1080,16,ink);
   text('一周穿搭手册',54,104,68,ink,font,600);
   text('七 日   /   '+stats.length+' 件单品',1026,108,33,rust,font,600,'right');
   line(54,179,1026,179,ink);
   for(const [i,row] of rows.entries()){
    const img=await image('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(artBox(row,'day'+i).replace('viewBox=', 'width="1800" height="1040" viewBox=')));
    if(!d.open)return;
    const x=54+i%2*502,y=226+Math.floor(i/2)*405;
    text(days[i],x,y,31,rust,font,600);
    row.slice(4,7).forEach((color,j)=>box(x+349+40*j,y-10,35,20,color));
    g.drawImage(img,x,y+30,470,271);
    text(row.slice(1,4).join(' · '),x,y+323,26,ink,body,400,'left',470);
    text(row.extras.join(' · '),x,y+357,23,rust,body,400,'left',470);
   }
   box(556,1414,470,380,ink);
   text('本周常穿',595,1471,38,'#ffe7b7',font,600);
   stats.slice(0,4).forEach(([name,n],i)=>{
    text(name,595,1544+i*63,30,'#fff6dd');
    text(n+' 次',980,1544+i*63,30,'#fff6dd',body,400,'right');
   });
   line(54,1832,1026,1832,ink);text('化 自 在    /    今日穿搭签',54,1874,25,ink);
   preview(c,'一周穿搭手册','只展示七天单品和复用次数，不含收藏名称或私人日程。')
  }catch{status.textContent='导出失败，请重试。'}finally{sheet.disabled=false}
 };
 draw();d.showModal();
}
function openFree(parent){
 const panel=document.createElement('dialog');
 panel.className='edition mix-board free-studio';
 panel.setAttribute('aria-label','自由换装');
 panel.innerHTML=`<header><h2>自由换装</h2><button data-end>返回</button></header>
 <div class="mix-inner"><div class="free-art"></div>
 <div class="free-items"></div>
 <button class="week-open">七日胶囊衣橱 · 排一周 ↗</button><details class="look-library"><summary>我的搭配收藏</summary>
 <div class="look-save"><input maxlength="24" placeholder="搭配名称" aria-label="搭配名称"><button data-store>收藏这套</button></div>
 <small role="status"></small><div class="look-saved"></div></details>
 <div class="mix-controls"><button data-reset>恢复初始搭配</button><button data-try>试穿这三色</button></div>
 <button data-print>保存我的穿搭卡</button><p class="mix-live" role="status"></p></div>`;
 document.body.append(panel);
 let current,confirming=false,version=0;
 const apply=$('[data-try]',panel),status=$('.mix-live',panel),print=$('[data-print]',panel);
 const selects=['上衣','下装','包袋'].map((title,i)=>{
  const label=document.createElement('label'),select=document.createElement('select'),swatch=document.createElement('span');
  label.append(title,select,swatch);select.dataset.item=i;
  for(let j=0;j<4;j++){
   const group=document.createElement('optgroup');group.label=seasons[j]+'季';
   looks.slice(j*4,j*4+4).forEach((row,n)=>group.append(new Option(row[i+1],String(j*4+n))));
   select.append(group);
  }
  select.value=String(selected);select.onchange=render;
  $('.free-items',panel).append(label);
  return select
 });
 const extraFields=accessoryFields($('.free-items',panel),()=>render());
 const allFields=[...selects,...extraFields];
 const shelf=$('.look-library',panel),list=$('.look-saved',panel),input=$('input',shelf),note=$('small',shelf);
 const driver=HZZ.storage('wardrobe.records');
 const validLook=v=>typeof v.name==='string'&&v.name.length<=24&&Boolean(v.name.trim())&&validParts(v.parts);
 const library=HZZ.recordStore(driver,'hzz:wardrobe:looks:v1',24,validLook);
 function assemble(parts){
  const [top,bottom,bag]=parts.map(i=>looks[i]);
  const row=top.slice();
  row[2]=bottom[2];row[5]=bottom[5];row[12]=bottom[12];row[3]=bag[3];row[6]=bag[6];
  row.extraIds=normalizeParts(parts).slice(3);
  row.extras=row.extraIds.map((n,i)=>n?extras[i][n]:'').filter(Boolean);
  return row;
 }
 function saved(){
  list.replaceChildren();
  try{
   const {rows,partial}=readValidRecords(driver,library,'hzz:wardrobe:looks:v1',24,validLook);
   $('summary',shelf).textContent='我的搭配收藏 · '+rows.length+' / 24';
   note.textContent=(driver.mode==='memory'?'仅本页暂存，刷新后消失。':'')+(partial?'已忽略损坏的收藏记录，仅展示有效搭配；未覆盖已有内容。':driver.mode==='memory'?'':'在此浏览器保存。点开缩略图可恢复搭配。');
   for(const item of rows){
    const look=assemble(item.parts);
    const article=document.createElement('article'),open=document.createElement('button');
    open.className='restore-look';
    open.innerHTML=artBox(look,'saved'+list.children.length);
    const title=document.createElement('b');title.textContent=item.name;open.append(title);
    open.onclick=()=>{
     allFields.forEach((s,i)=>s.value=String(item.parts[i]||0));
     input.value=item.name;render();shelf.open=false;
     panel.scrollTop=0;
    };
    const controls=document.createElement('div');
    function action(label,fn){
     const button=document.createElement('button');button.textContent=label;
     button.onclick=()=>{try{fn()}catch(err){note.textContent=formatError(err)}};
     controls.append(button)
    }
    action('对比',()=>{
     const pair=document.createElement('dialog');pair.className='edition mix-board';pair.setAttribute('aria-label','两套对比');
     pair.innerHTML='<header><h2>两套对比</h2><button>返回</button></header><div class="mix-inner"></div>';
     [current,look].forEach((row,i)=>{
      const group=document.createElement('div'),head=document.createElement('strong'),label=document.createElement('p');
      head.textContent=i?item.name:'当前搭配';label.textContent=pieces(row).join(' · ');
      group.className='pair-look';group.innerHTML=artBox(row,'compare'+i);
      group.prepend(head);group.append(label);$('.mix-inner',pair).append(group);
     });
     $('button',pair).onclick=()=>pair.close();pair.onclose=()=>pair.remove();
     document.body.append(pair);pair.showModal();
    });
    action('更新',()=>{
     if(confirm('用当前穿搭更新「'+item.name+'」？')){
      library.save({name:item.name,parts:allFields.map(s=>Number(s.value))},item);saved()
     }
    });
    action('删除',()=>{if(confirm('删除搭配「'+item.name+'」？')){library.remove(item);saved()}});
    article.append(open,controls);list.append(article)
   }
  }catch(err){note.textContent=formatError(err,READ_ERROR)}
 }
 $('[data-store]',panel).onclick=()=>{
  const name=input.value.trim();
  try{
   if(!name)throw Error('先给搭配起个名字。');
   if(library.read().some(v=>v.name===name))throw Error('名称已使用，请换名或更新原搭配。');
   library.save({name,parts:allFields.map(s=>Number(s.value))});
   input.value='';saved()
  }catch(err){note.textContent=formatError(err)}
 };
 $('.week-open',panel).onclick=()=>{
  try{openWeek(driver,readValidRecords(driver,library,'hzz:wardrobe:looks:v1',24,validLook).rows,allFields.map(s=>Number(s.value)),assemble)}
  catch(err){note.textContent=formatError(err,READ_ERROR);shelf.open=true}
 };
 saved();
 function render(){
  version++;confirming=false;apply.textContent='试穿这三色';
  current=assemble(allFields.map(s=>Number(s.value)));
  $('.free-art',panel).innerHTML=artBox(current,'free');
  selects.forEach((s,i)=>{
   const chip=s.nextElementSibling,hex=current[4+i];
   chip.textContent=hex;chip.style.borderLeft='16px solid '+hex;
  });
  status.textContent='自由组合只用于试色，跨季搭配请结合实际气温。';
 }
 $('[data-end]',panel).onclick=()=>panel.close();
 panel.onclose=()=>panel.remove();
 $('[data-reset]',panel).onclick=()=>{selects.forEach(s=>s.value=String(selected));extraFields.forEach(s=>s.value='0');render()};
 bindTry(parent,panel,apply,status,()=>current,()=>confirming,v=>confirming=v);
 print.onclick=async()=>{
  print.disabled=true;
  const row=current,stamp=version;
  try{
   const img=await image('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(artBox(row,'freePrint').replace('viewBox=', 'width="1800" height="1040" viewBox=')));
   if(!panel.open||stamp!==version)return;
   const {g,box,line,text,c,circle}=art(),ink='#1b4038';
   box(0,0,1080,1440,'#faf6ec');box(0,0,1080,18,ink);
   text('今 日 穿 搭 签',64,100,38,ink,font,600);
   text('MY  LOOK   /   01',1016,100,32,ink,font,400,'right');
   line(64,160,1016,160,ink);
   text(row[1],64,256,76,ink,font,600);
   g.drawImage(img,64,338,952,550);
   ['上衣','下装','包袋'].forEach((name,i)=>{
    const y=973+108*i;
    circle(98,y,29,row[4+i]);text(name,165,y,30,'#806448');
    text(row[i+1],320,y,41,ink,font,600);
    text(row[4+i],1016,y,32,ink,font,400,'right');
   });
   line(64,1284,1016,1284,ink);text(row.extras.length?row.extras.join('   /   '):'化 自 在    /    自 由 衣 橱',64,1355,31,ink);
   preview(c,'我的穿搭-'+row[1],'仅包含所选服装示意与色号。');
  }catch{status.textContent='生成失败，请重试。'}finally{print.disabled=false}
 };
 render();panel.showModal();
}
function openMix(parent){
 const base=selected,season=Math.floor(base/4),top=looks[base];
 const set=looks.slice(season*4,season*4+4).map(row=>{
  const outfit=top.slice();
  for(const k of [2,3,5,6,12])outfit[k]=row[k];
  return outfit;
 });
 const tips=[
  '通勤时让鞋子呼应下装，包色留作唯一亮点。',
  '外出多走路时配平底鞋，冷暖变化用薄围巾调节。',
  '赴约时从包上取一个颜色，配同色耳饰或发带。',
  '日常可把袖口翻一折，鞋袜选上衣的浅色系。'
 ];
 const panel=document.createElement('dialog');
 panel.className='edition mix-board';panel.setAttribute('aria-label','一衣四穿');
 panel.innerHTML=`<header><h2>一衣四穿 · ${seasons[season]}</h2><button type="button" data-end>返回</button></header>
 <div class="mix-inner"><p>固定「${top[1]}」，选一组下装与包。试搭只替换草稿三色。</p>
 <div class="mix-grid">${set.map((row,i)=>`<button type="button" aria-pressed="false" data-mix="${i}">${artBox(row,'mix'+i)}<b>${scenes[i]}</b><span>${row[2]}<br>${row[3]}</span></button>`).join('')}</div>
 <p class="mix-live" role="status"></p>
 <div class="mix-controls"><button data-try>试穿这三色</button><button data-print>保存四套对比图</button></div></div>`;
 document.body.append(panel);
 let active=base%4,confirming=false;
 const apply=$('[data-try]',panel),status=$('.mix-live',panel);
 function choose(i){
  active=i;confirming=false;apply.textContent='试穿这三色';
  all('[data-mix]',panel).forEach((button,j)=>button.setAttribute('aria-pressed',String(i===j)));
  status.textContent=tips[i]+' '+set[i].slice(4,7).join(' / ');
 }
 Array.from(panel.querySelectorAll('[data-mix]')).forEach((b,i)=>b.onclick=()=>choose(i));
 $('[data-end]',panel).onclick=()=>panel.close();
 panel.onclose=()=>panel.remove();
 bindTry(parent,panel,apply,status,()=>set[active],()=>confirming,v=>confirming=v);
 const print=$('[data-print]',panel);
 print.onclick=async()=>{
  print.disabled=true;
  try{
   const {g,box,line,text,c,circle}=art(),ink='#2a4039',muted='#745d42';
   box(0,0,1080,1440,'#fbf5e8');
   text('四 季 衣 橱    /    '+seasons[season],58,80,32,ink);
   text('一 衣 四 穿',1020,80,33,ink,font,600,'right');
   line(58,135,1022,135,'#a99879');
   text(top[1],58,220,74,ink,font,600);
   text('01   —   04',1020,227,38,'#936044',font,400,'right');
   for(const [i,row] of set.entries()){
    const img=await image('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(artBox(row,'printMix'+i).replace('viewBox=', 'width="1800" height="1040" viewBox=')));
    if(!panel.open)return;
    const x=58+i%2*496,y=308+Math.floor(i/2)*520;
    g.drawImage(img,x,y,468,270);
    text('0'+(i+1)+'   /   '+scenes[i],x,y+321,35,ink,font,600);
    row.slice(4,7).forEach((hex,j)=>circle(x+340+j*48,y+317,18,hex));
    text(row[2]+'  ·  '+row[3],x,y+387,30,ink,body,400,'left',465);
    text(tips[i],x,y+435,22,muted,body,400,'left',464);
    line(x,y+476,x+467,y+476,'#b7a78d');
   }
   text('化 自 在     /     今日穿搭签',58,1365,30,ink);
   preview(c,'一衣四穿-'+top[1],'四套服装示意，不含个人照片或日程。');
  }catch{status.textContent='对比图未生成，请重试。'}finally{print.disabled=false}
 };
 choose(active);panel.showModal();
}
async function card(d){
 const id=++serial;
 const i=selected,[title,top,bottom,bag,main,second,detail,brief,shape,hue,swap]=looks[i];
 const picture=await image('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(artBox(looks[i],'print').replace('viewBox=', 'width="1800" height="1040" viewBox=')));
 if(!d.open||id!==serial)return;
 const {g,box,line,text,c,wrap}=art(),ink='#312e28',muted='#68583d';
 box(0,0,1080,1440,'#faf6eb');text('今日穿搭签',65,79,43,ink,font,600);
 text('四季衣橱   /   '+String(i+1).padStart(2,'0')+'　　'+seasons[Math.floor(i/4)]+' · '+scenes[i%4],1017,83,29,muted,body,400,'right');
 line(64,137,1016,137,'#a08c67',1.5);
 text(title,65,215,67,ink,font,600);text(brief,67,292,30,muted);
 g.drawImage(picture,62,344,956,552);
 [main,second,detail].forEach((color,n)=>{
   const x=64+321*n;
   box(x,939,307,37,color);text([top,bottom,bag][n],x,1027,31,ink,font,600);
   text(color,x,1081,25,muted,'Georgia')
 });
 line(64,1124,1016,1124,'#c4b393');
 text('版型',65,1187,27,muted,body,600);wrap(shape,168,1187,843,30,43,ink,2);
 text('替换',65,1307,27,muted,body,600);wrap(swap,168,1307,844,30,43,ink,2);
 preview(c,'四季衣橱-'+title,'这张造型卡是原创服装示意，不含个人衣物图片与日程。')
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 const d=$('.fit-studio');
 if(!d)return;
 if(b.dataset.closetRoute){
  const route=b.dataset.closetRoute;
  paint(d,selected);
  openFree(d);
  const free=$('.free-studio[open]');
  const main=route==='week'?$('.week-open',free):null;
  if(route==='saved'){
   const shelf=$('.look-library',free);
   shelf.open=true;
   $('input',shelf).focus({preventScroll:true});
   shelf.scrollIntoView({block:'nearest'});
  }
  if(main){
   main.click();
   $('.capsule-week[open]')?.addEventListener('close',()=>free.close(),{once:true});
  }
  free.addEventListener('close',()=>{
   if(d.open)d.close();
   requestAnimationFrame(()=>b.focus({preventScroll:true}));
  },{once:true});
  return
 }
 if(b.hasAttribute('data-fit-enter')){paint(d,selected);return}
 if(!d.contains(b))return;
 if(b.classList.contains('free-open'))openFree(d);else if(b.classList.contains('mix-open'))openMix(d);
 if(b.hasAttribute('data-fit-close'))d.close();
 if(b.dataset.season!=null)paint(d,Number(b.dataset.season)*4+selected%4);
 if(b.dataset.scene!=null)paint(d,Math.floor(selected/4)*4+Number(b.dataset.scene));
 if(b.hasAttribute('data-save-look'))void card(d).catch(()=>{$('[data-fit-msg]',d).textContent='示意图未能载入，可先使用试搭。'});
 if(b.hasAttribute('data-style-stage')){
   const bridge=$('[data-hz-apply]',d),wanted=bridge.dataset.colors.split(',');
   const undo=all('.ws-info button').find(el=>el.textContent.trim()==='撤销试搭');
   if(undo&&!undo.disabled&&!pendingConfirm){
     pendingConfirm=true;
     b.textContent='确认替换试搭';
     b.dataset.confirming='1';
     $('[data-fit-msg]',d).textContent='当前试搭尚未保存，再次点击「确认替换试搭」将覆盖草稿。';
     return;
   }
   pendingConfirm=false;
   b.textContent='试穿这三色';
   delete b.dataset.confirming;
   bridge.click();
   requestAnimationFrame(()=>{
     const now=all('.ws-info .ws-tones button').map(t=>t.getAttribute('aria-label')?.match(/#[\da-f]{6}/i)?.[0]?.toUpperCase());
     if(wanted.join()===now.join()){
        d.close();$('.ws-tones')?.scrollIntoView({block:'center'})
     }else $('[data-fit-msg]',d).textContent='当前页面没有套用成功，原计划保持不变。';
   })
 }
});
watch(add);

})();
