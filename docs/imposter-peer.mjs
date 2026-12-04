import {loadPeerJS,peerOptions,peerError} from './peer-client.mjs';
import {statePackets,stateReceiver} from './elimination-media.mjs';
import {coordinator} from './imposter-room.mjs';
const prefix='brainquiz-imposter-v1-',storage='brainquiz-imposter-host-v1';
const safeCode=x=>/^[A-F0-9]{8}$/.test(x);
function waitOpen(peer){return new Promise((resolve,reject)=>{let done=false;const finish=e=>{if(done)return;done=true;clearTimeout(timer);e?reject(e):resolve()};const timer=setTimeout(()=>finish(Error('Signalisierungsdienst nicht erreichbar')),26000);peer.once('open',()=>finish());peer.once('error',e=>finish(Error(peerError(e,'host'))));if(peer.open)finish()})}
export function peerTransport(){
 let hostPeer=null,hostRoom=null,hostTimer=null,guestPeer=null,conn=null,connecting=null,sequence=0,waiting=new Map(),guestCode='';
 const failPending=()=>{for(const x of waiting.values()){clearTimeout(x.timer);x.reject(Error('Verbindung getrennt – erneut versuchen'))}waiting.clear()};
 function stopGuest(){failPending();conn?.close();guestPeer?.destroy();guestPeer=null;conn=null;guestCode='';connecting=null}
 function stopHost(){clearInterval(hostTimer);hostPeer?.destroy();hostPeer=null;hostRoom=null}
 const save=room=>localStorage.setItem(storage,JSON.stringify(room));
 async function openHost(room){const Peer=await loadPeerJS();const p=new Peer(prefix+room.code().toLowerCase(),peerOptions());hostPeer=p;hostRoom=room;
  p.on('connection',c=>{c.on('data',msg=>{if(!c.open||!msg||msg.t!=='rpc'||!Number.isSafeInteger(msg.id)||JSON.stringify(msg).length>65536)return;let result;try{result={data:room.request(msg.path,msg.body,msg.token)}}catch(e){result={error:String(e.message).slice(0,200)}}try{for(const packet of statePackets({rev:msg.id,...result}))c.send(packet)}catch{c.close()}});c.on('error',()=>{})});
  p.on('disconnected',()=>{if(!p.destroyed)try{p.reconnect()}catch{}});
  p.on('error',()=>{});try{await waitOpen(p)}catch(e){stopHost();throw e}hostTimer=setInterval(()=>{try{room.tick()}catch(e){console.error('Imposter timer',e)}},500);
 }
 async function ensureGuest(code){if(!safeCode(code))throw Error('Lobbycode muss acht Zeichen haben');if(conn?.open&&guestCode===code)return;if(connecting&&guestCode===code)return connecting;
  stopGuest();guestCode=code;let task;task=(async()=>{const Peer=await loadPeerJS();if(connecting!==task)throw Error('Verbindungsversuch ersetzt');const p=new Peer(peerOptions());guestPeer=p;p.on('error',()=>{});p.on('disconnected',()=>{if(!p.destroyed)try{p.reconnect()}catch{}});await waitOpen(p);if(guestPeer!==p)throw Error('Verbindung abgebrochen');
   const c=p.connect(prefix+code.toLowerCase(),{reliable:true,serialization:'json'});conn=c;const receive=stateReceiver(msg=>{const x=waiting.get(msg.rev);if(!x)return;waiting.delete(msg.rev);clearTimeout(x.timer);msg.error?x.reject(Error(msg.error)):x.resolve(msg.data)});
   c.on('data',receive);c.on('close',()=>{if(conn===c){conn=null;failPending()}});c.on('error',()=>{if(conn===c){conn=null;failPending()}});
   await new Promise((resolve,reject)=>{const timeout=setTimeout(()=>{c.close();reject(Error('WebRTC-Datenkanal konnte nicht verbunden werden. Netzwerk oder TURN prüfen.'))},26000);c.once('open',()=>{clearTimeout(timeout);resolve()});c.once('error',e=>{clearTimeout(timeout);reject(Error(peerError(e))) });c.once('close',()=>{clearTimeout(timeout);reject(Error('Verbindung geschlossen'))})});
  })();connecting=task;try{await task}catch(e){if(connecting===task)stopGuest();throw e}finally{if(connecting===task)connecting=null}}
 async function request(path,body,token){
  if(path==='create'){stopGuest();stopHost();let initial,created=false;const room=coordinator(null,next=>{if(created)save(next);else initial=next}),result=room.create(body);await openHost(room);try{save(initial);created=true}catch(e){stopHost();throw Error('Lobby konnte nicht lokal gespeichert werden: '+e.message)}return result}
  const code=String(path).split('/')[0];
  if(hostRoom?.code()===code&&hostRoom.hostToken()===token)return hostRoom.request(path,body,token);
  if(token&&!hostRoom){let stored=null;try{stored=JSON.parse(localStorage.getItem(storage)||'null')}catch{}if(stored?.code===code&&stored.players.find(p=>p.id===stored.host)?.token===token){const room=coordinator(stored,save);await openHost(room);return room.request(path,body,token)}}
  await ensureGuest(code);const id=++sequence;return new Promise((resolve,reject)=>{const timer=setTimeout(()=>{waiting.delete(id);reject(Error('Keine Antwort vom Host – bitte erneut verbinden'))},12000);waiting.set(id,{resolve,reject,timer});try{conn.send({t:'rpc',id,path,body,token})}catch(e){clearTimeout(timer);waiting.delete(id);reject(e)}});
 }
 return {request,closeGuest:stopGuest,close(){stopGuest();stopHost()}};
}
