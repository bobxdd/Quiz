// Bounded solution media. Local compression keeps quiz storage and WebRTC traffic manageable.
export const IMAGE_LIMIT=180000;
export const validImage=v=>typeof v==='string'&&v.length<=IMAGE_LIMIT&&/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(v);
export async function compressAnswerImage(file){
 if(!['image/png','image/jpeg','image/webp'].includes(file?.type)||!file.size||file.size>6000000)throw Error('PNG, JPG oder WebP bis 6 MB auswählen.');
 const url=URL.createObjectURL(file);
 try{
  const img=new Image();img.src=url;await img.decode();
  if(!img.naturalWidth||!img.naturalHeight||img.naturalWidth*img.naturalHeight>40000000)throw Error('Ungültige oder zu große Bildabmessungen.');
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');if(!ctx)throw Error('Bildverarbeitung nicht verfügbar.');
  for(const max of [1280,1024,800,640,480,320]){
   const scale=Math.min(1,max/Math.max(img.naturalWidth,img.naturalHeight));canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));ctx.clearRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);
   for(const quality of [.85,.72,.58,.42]){
    let data=canvas.toDataURL('image/webp',quality);
    if(!data.startsWith('data:image/webp')){ctx.fillStyle='#ffffff';ctx.globalCompositeOperation='destination-over';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.globalCompositeOperation='source-over';data=canvas.toDataURL('image/jpeg',quality);}
    if(validImage(data))return data;
   }
  }
  throw Error('Bild konnte nicht ausreichend komprimiert werden.');
 }finally{URL.revokeObjectURL(url)}
}
// Ordered chunks stay well below the conservative 64 KiB WebRTC message limit.
const CHUNK=10000,MAX=300000;
export function statePackets(state){
 const raw=JSON.stringify(state);if(raw.length>MAX)throw Error('Spielstand zu groß.');
 if(raw.length<=CHUNK)return [{t:'state',data:state}];
 const count=Math.ceil(raw.length/CHUNK);return Array.from({length:count},(_,index)=>({t:'state-part',rev:state.rev,index,count,part:raw.slice(index*CHUNK,(index+1)*CHUNK)}));
}
export function stateReceiver(onState){
 let pending=null;
 return msg=>{
  if(msg?.t==='state'){pending=null;onState(msg.data);return;}
  if(msg?.t!=='state-part')return;
  const {rev,index,count,part}=msg;
  if(!Number.isSafeInteger(rev)||!Number.isInteger(index)||!Number.isInteger(count)||count<2||count>30||index<0||index>=count||typeof part!=='string'||part.length>CHUNK){pending=null;return;}
  if(index===0)pending={rev,count,parts:[]};
  if(!pending||pending.rev!==rev||pending.count!==count||pending.parts.length!==index){pending=null;return;}
  pending.parts.push(part);if(pending.parts.length===count){const raw=pending.parts.join('');pending=null;try{const data=JSON.parse(raw);if(data.rev===rev)onState(data)}catch{}}
 };
}
