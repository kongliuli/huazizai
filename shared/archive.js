// Store small, already compressed files under simple ASCII names.
window.HZZArchive=(()=>{
const encoder=new TextEncoder();
const table=Uint32Array.from({length:256},(_,n)=>{
  for(let i=0;i<8;i++)n=n&1?(n>>>1)^0xedb88320:n>>>1;
  return n;
});
function zip(files){
  const body=[],directory=[];
  let offset=0;
  const u16=n=>[n&255,(n>>>8)&255],u32=n=>[...u16(n),...u16(n>>>16)];
  for(const [name,data] of files){
    if(!/^[A-Za-z0-9_-][A-Za-z0-9_.-]*$/.test(name)||name.length>255||!(data instanceof Uint8Array))throw new Error('Invalid archive entry');
    let crc=-1;
    for(const b of data)crc=(crc>>>8)^table[(crc^b)&255];
    const info=[...u16(20),0,0,0,0,0,0,33,0,...u32(~crc),...u32(data.length),...u32(data.length),...u16(name.length),0,0];
    const header=new Uint8Array([...u32(0x04034b50),...info,...encoder.encode(name)]);
    body.push(header,data);
    directory.push(new Uint8Array([...u32(0x02014b50),20,0,...info,...Array(10).fill(0),...u32(offset),...encoder.encode(name)]));
    offset+=header.length+data.length;
  }
  const end=new Uint8Array([...u32(0x06054b50),0,0,0,0,...u16(files.size),...u16(files.size),...u32(directory.reduce((s,d)=>s+d.length,0)),...u32(offset),0,0]);
  return new Blob([...body,...directory,end],{type:'application/zip'});
}
return Object.freeze({zip});
})();
