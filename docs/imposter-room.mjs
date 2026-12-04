import {newRoom,join,spectator,actor,act,view,expire} from './imposter-engine.mjs';
import {randomHex} from './imposter-rules.mjs';
// Pure host-side authority. Only the requesting player's projection leaves this object.
export function coordinator(initial=null,save=()=>{}){
 let room=initial, presence=new Map();
 function commit(next){save(next);room=next}
 function projection(p){presence.set(p.id,Date.now());const v=view(room,p);v.players=v.players.map(x=>({...x,online:!x.retired&&Date.now()-(presence.get(x.id)??0)<12000}));return v}
 return {
  create(body){if(room)throw Error('Lobby existiert bereits');const next=newRoom(randomHex(4).toUpperCase(),body.name,body.settings,body.playing!==false);commit(next);return {code:next.code,token:next.players[0].token}},
  request(path,body,token){if(!room)throw Error('Lobby nicht gefunden');const [code,op,...extra]=String(path).split('/');if(code!==room.code||extra.length)throw Error('Lobby nicht gefunden');
   if(['join','spectate'].includes(op)){const next=structuredClone(room),p=op==='join'?join(next,body?.name):spectator(next,body?.name);next.revision++;commit(next);presence.set(p.id,Date.now());return {code,token:p.token}}
   const p=actor(room,token);if(op==='view')return projection(p);
   if(op==='act'){const next=structuredClone(room);act(next,actor(next,token),body);commit(next);return projection(actor(room,token))}
   throw Error('Unbekannte Aktion');
  },
  tick(){if(!room)return;const next=structuredClone(room);if(expire(next))commit(next)},
  code:()=>room?.code,hostToken:()=>room?.players.find(p=>p.id===room.host)?.token
 }
}
