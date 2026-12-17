import fs from 'node:fs'
import zlib from 'node:zlib'
const crcTable=Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=n&1?0xedb88320^(n>>>1):n>>>1;return n>>>0})
function chunk(name,data){const type=Buffer.from(name),len=Buffer.alloc(4),crc=Buffer.alloc(4);len.writeUInt32BE(data.length);let n=0xffffffff;for(const byte of Buffer.concat([type,data]))n=crcTable[(n^byte)&255]^(n>>>8);crc.writeUInt32BE((n^0xffffffff)>>>0);return Buffer.concat([len,type,data,crc])}
function segmentDistance(x,y,x1,y1,x2,y2){const dx=x2-x1,dy=y2-y1,t=Math.max(0,Math.min(1,((x-x1)*dx+(y-y1)*dy)/(dx*dx+dy*dy)));return Math.hypot(x-x1-t*dx,y-y1-t*dy)}
const strokes=[[166,130,166,378],[166,378,356,378]]
function icon(size){const raw=Buffer.alloc((size*4+1)*size),s=size/512
  function fill(x,y,r,g,b,a=255){const i=y*(size*4+1)+1+x*4;raw[i]=r;raw[i+1]=g;raw[i+2]=b;raw[i+3]=a}
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const X=x/s,Y=y/s,corner=Math.min(X,512-X,Y,512-Y),rounded=corner>=108||Math.hypot(Math.max(0,108-X),Math.max(0,108-Y))<108||Math.hypot(Math.max(0,X-404),Math.max(0,108-Y))<108||Math.hypot(Math.max(0,108-X),Math.max(0,Y-404))<108||Math.hypot(Math.max(0,X-404),Math.max(0,Y-404))<108
    if(!rounded){fill(x,y,0,0,0,0);continue}
    let color=[7,59,116]
    if(strokes.some(([x1,y1,x2,y2])=>segmentDistance(X,Y,x1,y1,x2,y2)<21))color=[255,255,255]
    if(Math.hypot(X-365,Y-143)<22)color=[67,220,203]
    fill(x,y,...color)
  }
  const hdr=Buffer.alloc(13);hdr.writeUInt32BE(size,0);hdr.writeUInt32BE(size,4);hdr[8]=8;hdr[9]=6
  return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',hdr),chunk('IDAT',zlib.deflateSync(raw)),chunk('IEND',Buffer.alloc(0))])
}
fs.mkdirSync('public/icons',{recursive:true})
for(const size of [192,512])fs.writeFileSync(`public/icons/icon-${size}.png`,icon(size))
