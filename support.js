/* Platform fallbacks for older embedded browsers. No storage or external SDK. */
(() => {
 const proto=window.CanvasRenderingContext2D?.prototype;
 if(proto&&!proto.roundRect){
  Object.defineProperty(proto,'roundRect',{configurable:true,writable:true,value:function(x,y,w,h,radii=0){
   let r=(Array.isArray(radii)?radii:[radii]).map(v=>typeof v==='number'?v:Math.min(v.x||0,v.y||0));
   if(!r.length||r.length>4||r.some(v=>v<0))throw new RangeError('Invalid radius');
   let [a,b=a,c=a,d=b]=r;
   if(w<0){x+=w;w=-w;[a,b,c,d]=[b,a,d,c]}
   if(h<0){y+=h;h=-h;[a,b,c,d]=[d,c,b,a]}
   const m=Math.min(1,w/(a+b||1),w/(c+d||1),h/(a+d||1),h/(b+c||1));
   a*=m;b*=m;c*=m;d*=m;
   this.moveTo(x+a,y);this.arcTo(x+w,y,x+w,y+h,b);this.arcTo(x+w,y+h,x,y+h,c);
   this.arcTo(x,y+h,x,y,d);this.arcTo(x,y,x+w,y,a);this.closePath();this.moveTo(x,y);
  }});
 }
 const style=document.createElement('style');
 style.textContent='@supports not (height: 100dvh){dialog{max-height:88vh;overflow-y:auto}body{min-height:100vh}}@media(any-pointer:coarse){button,a{touch-action:manipulation}input,textarea,select{scroll-margin-block:75px}}@media(prefers-reduced-motion:reduce){html:focus-within{scroll-behavior:auto}}';
 document.head.appendChild(style);
})();
