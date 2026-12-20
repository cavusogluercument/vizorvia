// Minimal bounded MP4 container validation. Not a malware scan or codec decoder.
const MAX_VIDEO=10*1024*1024;
function boxes(buffer,start,end){
  const list=[];let offset=start;
  while(offset<end){
    if(offset+8>end||list.length>=10000)throw Error('Invalid MP4 box');
    let size=buffer.readUInt32BE(offset),header=8;
    const type=buffer.toString('ascii',offset+4,offset+8);
    if(size===1){if(offset+16>end)throw Error('Invalid MP4 box');const n=buffer.readBigUInt64BE(offset+8);if(n>BigInt(end-offset))throw Error('Invalid MP4 size');size=Number(n);header=16}
    else if(size===0)size=end-offset;
    if(size<header||offset+size>end)throw Error('Invalid MP4 size');
    list.push({type,start:offset+header,end:offset+size});offset+=size;
  }
  return list;
}
export function parseVideo(value){
  if(typeof value!=='string'||value.length>Math.ceil(MAX_VIDEO/3)*4+30)throw Error('Video en fazla 10 MB olabilir.');
  const m=/^data:video\/mp4;base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);
  if(!m)throw Error('Yalnızca MP4 video desteklenir.');
  const bytes=Buffer.from(m[1],'base64');if(bytes.length>MAX_VIDEO||bytes.toString('base64').replace(/=+$/,'')!==m[1].replace(/=+$/,''))throw Error('Video geçersiz.');
  try{
    const top=boxes(bytes,0,bytes.length);
    if(top[0]?.type!=='ftyp'||!top.some(x=>x.type==='mdat'))throw Error();
    const moov=top.find(x=>x.type==='moov');if(!moov)throw Error();
    const children=boxes(bytes,moov.start,moov.end),mvhd=children.find(x=>x.type==='mvhd');if(!mvhd)throw Error();
    const v=bytes[mvhd.start];let scale,duration;
    if(v===0&&mvhd.end-mvhd.start>=20){scale=bytes.readUInt32BE(mvhd.start+12);duration=bytes.readUInt32BE(mvhd.start+16)}
    else if(v===1&&mvhd.end-mvhd.start>=32){scale=bytes.readUInt32BE(mvhd.start+20);duration=Number(bytes.readBigUInt64BE(mvhd.start+24))}
    else throw Error();
    const seconds=duration/scale;
    if(!Number.isFinite(seconds)||seconds<1||seconds>60)throw Error('duration');
    const tracks=children.filter(x=>x.type==='trak');
    const isVideo=tracks.some(t=>{const mdia=boxes(bytes,t.start,t.end).find(x=>x.type==='mdia');if(!mdia)return false;const h=boxes(bytes,mdia.start,mdia.end).find(x=>x.type==='hdlr');return h&&h.end-h.start>=12&&bytes.toString('ascii',h.start+8,h.start+12)==='vide'});
    if(!isVideo)throw Error();
    return {bytes,duration:Math.round(seconds*1000)/1000,mime:'video/mp4'};
  }catch(e){throw Error(e.message==='duration'?'Kısa video 1–60 saniye aralığında olmalıdır.':'Geçersiz MP4 video dosyası.')}
}
export function parseRange(value,length){
  if(!value)return {start:0,end:length-1,partial:false};
  const m=/^bytes=(\d*)-(\d*)$/.exec(value);
  if(!m||(!m[1]&&!m[2]))return null;
  let start,end;
  if(!m[1]){const count=Number(m[2]);if(!Number.isSafeInteger(count)||count<=0)return null;start=Math.max(0,length-count);end=length-1}
  else{start=Number(m[1]);end=m[2]?Number(m[2]):length-1;if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start>=length||start>end)return null;end=Math.min(end,length-1)}
  return {start,end,partial:true};
}
