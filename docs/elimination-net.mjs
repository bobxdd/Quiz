import {statePackets,stateReceiver} from './elimination-media.mjs';
import {loadPeerJS,peerOptions,peerError} from './peer-client.mjs';
export function createNetwork(prefix,allowed){
 const code=()=>Array.from(crypto.getRandomValues(new Uint8Array(8)),n=>"ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[n%32]).join("");
 const token=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,"0")).join("");
 const normalize=v=>String(v||"").trim().toUpperCase();
 const valid=v=>/^[A-HJ-NP-Z2-9]{8}$/.test(v);
 const identity=()=>({id:token(),secret:token()});
 async function host(onJoin,onMessage,onPresence,onError){
  const room=code(),Peer=await loadPeerJS(),peer=new Peer(prefix+room.toLowerCase(),peerOptions()),clients=new Map(),secrets=new Map(),removed=new Set();
  let opened=false;
  peer.on("error",e=>onError(peerError(e,"host")));
  peer.on("disconnected",()=>{if(!peer.destroyed)try{peer.reconnect()}catch(e){onError(peerError(e,"host"))}});
  await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error("Signalserver nicht erreichbar")),26000);peer.once("open",()=>{clearTimeout(timer);opened=true;resolve()});peer.once("error",e=>{if(!opened){clearTimeout(timer);reject(e)}})}).catch(e=>{peer.destroy();throw e});
  peer.on("connection",conn=>{
   let id=null;let deadline=setTimeout(()=>conn.close(),10000);
   conn.on("data",msg=>{
    try{
     if(!msg||typeof msg!=="object"||JSON.stringify(msg).length>3000)throw Error("Ungültige Nachricht");
     if(!id){
      if(msg.t!=="join"||!(/^[a-f0-9]{32}$/).test(msg.id)||!(/^[a-f0-9]{32}$/).test(msg.secret))throw Error("Ungültige Anmeldung");
      if(removed.has(msg.id))throw Error('Vom Host aus dem Raum entfernt');
      const old=secrets.get(msg.id);
      if(old&&old!==msg.secret)throw Error("Wiedereinstieg nicht erlaubt");
      if(!old){onJoin(msg.id,msg.name);secrets.set(msg.id,msg.secret)}
      const previous=clients.get(msg.id);id=msg.id;clients.set(id,conn);if(previous&&previous!==conn)previous.close();
      clearTimeout(deadline);conn.send({t:"joined",id});onPresence();return;
     }
     if(clients.get(id)!==conn)return;
     if(!allowed.includes(msg.t))throw Error("Unzulässige Aktion");
     onMessage(id,msg);
    }catch(e){if(conn.open)conn.send({t:"error",message:String(e.message).slice(0,200)});if(!id)setTimeout(()=>conn.close(),150)}
   });
   const remove=()=>{clearTimeout(deadline);if(id&&clients.get(id)===conn){clients.delete(id);onPresence()}};
   conn.on("close",remove);conn.on("error",remove);
  });
  return {room,connected:id=>clients.has(id),send:(id,data)=>{const c=clients.get(id);if(c?.open)for(const packet of statePackets(data))c.send(packet)},remove:id=>{removed.add(id);const c=clients.get(id);clients.delete(id);secrets.delete(id);c?.close()},close:()=>peer.destroy()};
 }
 async function join(room,name,credentials,onState,onStatus,onError){
  if(!valid(room))throw Error("Raumcode muss acht Zeichen haben");
  const Peer=await loadPeerJS(),peer=new Peer(peerOptions());let conn=null,closed=false,attempt=0,timer=null,connected=false;
  const clear=()=>{clearTimeout(timer);timer=null};
  const retry=()=>{if(closed||timer)return;connected=false;onStatus("Verbindung getrennt – erneuter Versuch …");timer=setTimeout(()=>{timer=null;connect()},Math.min(15000,1500*2**Math.min(attempt++,4)))};
  function connect(){
   if(closed||!peer.open)return;
   if(conn){const old=conn;conn=null;old.close()}
   const c=peer.connect(prefix+room.toLowerCase(),{reliable:true,serialization:"json"});conn=c;
   const receiveState=stateReceiver(onState);
   const timeout=setTimeout(()=>{if(conn===c&&!connected){c.close();retry()}},26000);
   c.on("open",()=>{if(conn===c)c.send({t:"join",...credentials,name})});
   c.on("data",msg=>{if(conn!==c||!msg)return;if(msg.t==="joined"){clearTimeout(timeout);clear();attempt=0;connected=true;onStatus("Verbunden")}else if(msg.t==="state"||msg.t==="state-part")receiveState(msg);else if(msg.t==="error"){onError(msg.message);if(!connected){closed=true;clear();clearTimeout(timeout);peer.destroy()}}});
   c.on("close",()=>{clearTimeout(timeout);if(conn===c)retry()});c.on("error",()=>{clearTimeout(timeout);if(conn===c)retry()});
  }
  peer.on("open",connect);
  peer.on("disconnected",()=>{if(!closed){onStatus("Signalserver getrennt");try{peer.reconnect()}catch{retry()}}});
  peer.on("error",e=>{onError(peerError(e));retry()});
  return {send:msg=>{if(!connected||!conn?.open)throw Error("Noch nicht verbunden");conn.send(msg)},close:()=>{closed=true;clear();peer.destroy()}};
 }
 return {host,join,normalize,valid,identity};
}
const network=createNetwork("brainquiz-elimination-v1-",["ready","estimate-answer","final-order"]);
export const {host,join,normalize,valid,identity}=network;
