import http from 'node:http';
import {randomBytes} from 'node:crypto';
import {readFileSync,writeFileSync,renameSync,mkdirSync} from 'node:fs';
import {resolve,dirname,extname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {newRoom,join,spectator,actor,act,view,expire} from './engine.mjs';
const root=fileURLToPath(new URL('../docs/',import.meta.url));
const file=process.env.IMPOSTER_DATA??'./imposter-data/rooms.json';
let rooms=Object.create(null);try{rooms=Object.assign(Object.create(null),JSON.parse(readFileSync(file,'utf8')))}catch(e){if(e.code!=='ENOENT')throw e}
const persist=(code,next)=>{const updated=Object.assign(Object.create(null),rooms,{[code]:next});mkdirSync(dirname(file),{recursive:true});writeFileSync(file+'.tmp',JSON.stringify(updated),{mode:0o600});renameSync(file+'.tmp',file);rooms=updated};
const origin=process.env.IMPOSTER_ORIGIN??'https://bobxdd.github.io';
function json(res,status,body){res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(body))}
const rates=new Map(),presence=new Map();const touch=(r,p)=>presence.set(r.code+':'+p.id,Date.now());const projected=(r,p)=>{touch(r,p);const v=view(r,p);v.players=v.players.map(x=>({...x,online:!x.retired&&Date.now()-(presence.get(r.code+':'+x.id)??0)<12000}));return v};
setInterval(()=>{const now=Date.now();for(const [k,v] of rates)if(now-v.at>120000)rates.delete(k);for(const [k,v] of presence)if(now-v>60000)presence.delete(k)},60000).unref();
const server=http.createServer(async(req,res)=>{
 const o=req.headers.origin;if(o===origin)res.setHeader('Access-Control-Allow-Origin',o);
 res.setHeader('Vary','Origin');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','no-referrer');res.setHeader('Access-Control-Allow-Headers','Content-Type, Authorization');res.setHeader('Access-Control-Allow-Methods','GET, POST, OPTIONS');
 if(req.method==='OPTIONS'){res.writeHead(204);return res.end()}
 const url=new URL(req.url,'http://localhost');
 if(!url.pathname.startsWith('/api/')){
  const path=url.pathname==='/'?'imposter.html':url.pathname.slice(1);
  if(!['imposter.html','imposter.css','imposter.mjs','imposter-ui.mjs','imposter-engine.mjs','imposter-rules.mjs','imposter-room.mjs','imposter-peer.mjs','peer-client.mjs','elimination-media.mjs'].includes(path)&&!/^imposter-assets\/[a-z]+\.png$/.test(path)){res.writeHead(404);return res.end()}
  try{const content=readFileSync(resolve(root,path));res.writeHead(200,{'Content-Type':{'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.png':'image/png'}[extname(path)]});return res.end(content)}catch{res.writeHead(404);return res.end()}
 }
 try{
  if(o&&o!==origin&&o!=='http://'+req.headers.host&&o!=='https://'+req.headers.host)return json(res,403,{error:'Origin nicht erlaubt'});
  const ip=req.socket.remoteAddress,now=Date.now();let rate=rates.get(ip);if(!rate||now-rate.at>60000){rate={at:now,n:0};rates.set(ip,rate)}if(++rate.n>900)return json(res,429,{error:'Zu viele Anfragen'});
  if(req.method==='GET'&&url.pathname==='/api/health')return json(res,200,{ok:true});
  if(req.method!=='POST'&&req.method!=='GET')return json(res,405,{error:'Methode nicht erlaubt'});
  let body={};if(req.method==='POST'){let s='';for await(const chunk of req){s+=chunk;if(s.length>65536)return json(res,413,{error:'Anfrage zu groß'})}body=JSON.parse(s||'{}');if(!body||typeof body!=='object'||Array.isArray(body))return json(res,400,{error:'Ungültige Anfrage'})}
  const path=url.pathname.split('/').filter(Boolean);if(path.length>3)return json(res,404,{error:'Unbekannter Endpunkt'});
  if(path.length===2&&path[1]==='create'&&req.method==='POST'){
   let code;do{code=randomBytes(4).toString('hex').toUpperCase()}while(rooms[code]);
   const r=newRoom(code,body.name,body.settings,body.playing!==false);persist(code,r);return json(res,200,{code,token:r.players[0].token});
  }
  const code=String(path[1]??'').toUpperCase();if(!/^[A-F0-9]{8}$/.test(code))return json(res,404,{error:'Lobby nicht gefunden'});const r=rooms[code];if(!r)return json(res,404,{error:'Lobby nicht gefunden'});
  if(['join','spectate'].includes(path[2])&&req.method==='POST'){const next=structuredClone(r),p=path[2]==='join'?join(next,body.name):spectator(next,body.name);next.revision=(next.revision??0)+1;persist(code,next);touch(next,p);return json(res,200,{code,token:p.token})}
  const p=actor(r,String(req.headers.authorization??'').replace(/^Bearer /,''));
  if(path[2]==='view'&&req.method==='GET')return json(res,200,projected(r,p));
  if(path[2]==='act'&&req.method==='POST'){
   const next=structuredClone(r);act(next,actor(next,p.token),body);persist(code,next);return json(res,200,projected(next,actor(next,p.token)))
  }
  return json(res,404,{error:'Unbekannter Endpunkt'})
 }catch(e){return json(res,400,{error:e.message})}
});
setInterval(()=>{for(const [code,r] of Object.entries(rooms)){try{if(r.paused||!r.deadline||r.deadline>Date.now()||r.settings.autoAdvance===false||!['discussion','vote','runoff'].includes(r.phase))continue;const next=structuredClone(r);if(expire(next))persist(code,next)}catch(e){console.error('Timer update failed:',e.message)}}},500).unref();
server.listen(Number(process.env.PORT??8787),'0.0.0.0',()=>console.log('Imposter server listening'));
