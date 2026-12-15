/* Store only flattened, local JPEGs. The source photo and crop data stay in the editor. */
(() => {
 const pages=[],dialog=$('album');
 let removed=null,rendering=false,assetSerial=0;
 const ids=new WeakMap();
 function stamp(){
  const tiles=photos.slice(0,count).map(({image,scale,x,y})=>{
   if(!ids.has(image))ids.set(image,++assetSerial);
   return [ids.get(image),x,y,scale];
  });
  const fields=['year','closing','tag0','tag1','tag2',...(layout===3?['from','to']:[])].map(k=>$(k).value.trim());
  return JSON.stringify([layout,tone,fields,tiles,storyCode,storyName('')]);
 }
 function render(){
  $('bookcount').textContent=pages.length+' 页';
  $('book-help').textContent=pages.length?'轻点成品放大。用前移、后移调整顺序，编辑区仍可继续制作下一页。':'先排好一页，轻点「收进这一页」。再换照片、换装帧或改结语，组成一本纪念册。';
  $('toPDF').disabled=$('toZIP').disabled=!pages.length;
  const size=pages.reduce((sum,p)=>sum+p.bytes.length,0);
  $('zip-info').textContent=pages.length?'按当前顺序打包 '+pages.length+' 张 JPG · 约 '+(size<1048576?Math.ceil(size/1024)+' KB':(size/1048576).toFixed(1)+' MB'):'解压后按页码查看 JPG 成片，适合挑选分享。';
  $('undo').hidden=!removed||pages.length>=6;
  $('leaves').replaceChildren();
  pages.forEach((p,i)=>{
   const li=document.createElement('li'),img=new Image(),text=document.createElement('div');
   img.src=p.url;img.alt='第 '+(i+1)+' 页 · '+p.name;img.tabIndex=0;img.setAttribute('role','button');
   img.setAttribute('aria-expanded','false');
   img.onclick=()=>img.setAttribute('aria-expanded',li.classList.toggle('opened'));
   img.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();img.click()}};
   const title=document.createElement('strong'),sub=document.createElement('p');
   title.textContent=(i+1)+'　'+p.name;sub.textContent=p.words||'未写结语';
   text.append(title,sub);
   for(const [name,delta] of [['前移',-1],['后移',1],['移除',0]]){
    const b=document.createElement('button');b.textContent=name;b.setAttribute('aria-label',name+'第 '+(i+1)+' 页');
    b.disabled=i+delta<0||i+delta>=pages.length;
    if(!delta)b.className='remove-page';
    b.onclick=()=>{
     if(delta){[pages[i],pages[i+delta]]=[pages[i+delta],pages[i]];$('book-msg').textContent='已移到第 '+(i+delta+1)+' 页。'}
     else{
      if(removed)URL.revokeObjectURL(removed.page.url);
      removed={page:pages.splice(i,1)[0],i};$('book-msg').textContent='已移除一页。';
     }
     render();
    };
    text.append(b);
   }
   const save=document.createElement('a');
   save.className='save-page';save.href=p.url;
   save.download='我的纪念册-第'+String(i+1).padStart(2,'0')+'页.jpg';
   save.textContent='保存本页 JPG';
   save.setAttribute('aria-label','保存第 '+(i+1)+' 页 JPG');
   text.append(save);
   li.append(img,text);$('leaves').append(li);
  });
 }
 function showBook(t=''){
  render();$('book-msg').textContent=t;
  if(!dialog.open)dialog.showModal();
 }
 $('book').onclick=()=>showBook();
 $('back-edit').onclick=()=>dialog.close();
 dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
 $('undo').onclick=()=>{
  if(!removed||pages.length>=6)return;
  pages.splice(removed.i,0,removed.page);removed=null;showBook('已放回原位。');
 };
 $('addPage').onclick=async()=>{
  if(rendering||busy)return;
  if(pages.length===6){showBook('本册已有六页。如需替换，请先移除一页。');return}
  if(missing()){msg('请先补齐这页的 '+missing()+' 张照片。');return}
  const signature=stamp();
  if(pages.some(p=>p.signature===signature)){showBook('这一页已收录。换个版式或修改内容后再试。');return}
  rendering=true;draw();
  const name=($('year').value.trim()||'留影')+' · '+storyName(presets[layout].name),words=$('closing').value.trim();
  try{
   const b=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.946));
   if(!b)throw Error();
   const bytes=new Uint8Array(await b.arrayBuffer());
   if(pages.some(p=>p.bytes.length===bytes.length&&bytes.every((v,i)=>v===p.bytes[i]))){
    showBook('这一页已收录。换个版式或修改内容后再试。');return;
   }
   pages.push({name,words,bytes,signature,url:URL.createObjectURL(b)});
   showBook('已收进第 '+pages.length+' 页。');
   $('leaves').lastElementChild.scrollIntoView({block:'nearest'});
  }catch{msg('未能收录这一页，已保留预览，请重试。')}
  finally{rendering=false}
 };
 // Baseline PDF 1.4. Three indirect objects per page, with binary JPEG streams.
 function bookPdf(){
  const parts=[],offset=[0],enc=new TextEncoder();
  let n=0;
  function add(s){const bytes=typeof s==='string'?enc.encode(s):s;parts.push(bytes);n+=bytes.length}
  function obj(id,body){offset[id]=n;add(id+' 0 obj\n');add(body);add('\nendobj\n')}
  add('%PDF-1.4\n%');add(new Uint8Array([197,209,219,211,10]));
  obj(1,'<< /Type /Catalog /Pages 2 0 R >>');
  obj(2,'<< /Type /Pages /Count '+pages.length+' /Kids ['+pages.map((_,i)=>3+i*3+' 0 R').join(' ')+'] >>');
  for(const [i,{bytes}] of pages.entries()){
   const id=3+i*3,draw='q\n450 0 0 600 0 0 cm\n/Art Do\nQ\n';
   obj(id,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 450 600] /Contents '+(id+1)+' 0 R /Resources << /XObject << /Art '+(id+2)+' 0 R >> >> >>');
   obj(id+1,'<< /Length '+draw.length+' >>\nstream\n'+draw+'endstream');
   offset[id+2]=n;add((id+2)+' 0 obj\n<< /Type /XObject /Subtype /Image /Width 1200 /Height 1600 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+bytes.length+' >>\nstream\n');
   add(bytes);add('\nendstream\nendobj\n');
  }
  const start=n;
  add('xref\n0 '+offset.length+'\n0000000000 65535 f \n');
  for(const addr of offset.slice(1))add(String(addr).padStart(10,'0')+' 00000 n \n');
  add('trailer\n<< /Root 1 0 R /Size '+offset.length+' >>\nstartxref\n'+start+'\n%%EOF\n');
  return new Blob(parts,{type:'application/pdf'});
 }
 $('toZIP').onclick=()=>{
  if(!pages.length)return;
  try{
   const files=new Map(pages.map((page,i)=>['page-'+String(i+1).padStart(2,'0')+'.jpg',page.bytes]));
   download(window.HZZArchive.zip(files),'逐页图片.zip');
   $('book-msg').textContent='已请求下载，解压后可单独分享每一页。';
  }catch{
   $('book-msg').textContent='图片打包失败，请重试或选择整本 PDF。';
  }
 };
 function download(blob,suffix){
  const file=URL.createObjectURL(blob);
  const a=document.createElement('a');a.href=file;a.download='我的纪念册-'+pages.length+'页'+suffix;
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(file),60000);
 }
 $('toPDF').onclick=()=>{
  if(!pages.length)return;
  download(bookPdf(),'.pdf');
  $('book-msg').textContent='已生成 '+pages.length+' 页 PDF，下载完成后请打开检查。';
 };
 window.addEventListener('pagehide',()=>{
  pages.forEach(p=>URL.revokeObjectURL(p.url));
  if(removed)URL.revokeObjectURL(removed.page.url);
 });
})();
