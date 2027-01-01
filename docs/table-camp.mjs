import {mascot,suits} from './table-mascots.mjs';

// Clockwise around the fire. The camera sits just behind the local player.
// Fill opposite seats first, keeping all occupied places fixed on join.
// Bottom centres of cushions, in percent. Perspective compresses the far
// arc and opens up the front. Pose indices look inward from either side.
export const places=[
 [35,88,3],[15,77,2],[20,54,2],[39,47,1],
 [61,47,1],[80,54,2],[85,77,2],[65,88,3]
];
const order=[0,4,2,6,3,7,1,5];
export function seatFor(player,self){
 return (order[player]-order[Math.max(0,self)]+places.length)%places.length;
}
// Shared woven, terracotta-coloured cushions. The badge carries the team colour.
const cushion=`<svg viewBox="0 0 64 20" class="cushion" aria-hidden="true" shape-rendering="crispEdges">
 <path fill="#180f1e" d="M1 7H4V5H9V3H16V2H48V3H55V5H60V7H63V14H59V16H53V18H44V19H20V18H11V16H5V14H1Z"/>
 <path fill="#572637" d="M3 8H61V13H57V15H50V16H43V17H21V16H14V15H7V13H3Z"/>
 <path fill="#ae5033" d="M3 7H6V5H12V4H19V3H45V4H52V5H58V7H61V10H58V12H51V13H42V14H22V13H13V12H6V10H3Z"/>
 <path fill="#df8546" d="M4 7H7V6H13V5H51V6H57V7H60V9H57V10H49V11H15V10H7V9H4Z"/>
 <path fill="#692434" d="M10 7H54V9H51V11H13V9H10Z"/>
 <path fill="#e89c53" d="M4 10H7V11H4ZM7 11H13V12H7ZM13 12H21V13H13ZM21 13H43V14H21ZM43 12H51V13H43ZM51 11H57V12H51ZM57 10H60V11H57Z"/>
</svg>`;
const glow='<span aria-hidden="true" class="firelight"></span>'+Array.from({length:10},(_,i)=>
 '<i aria-hidden="true" class="ember" style="--dx:'+((i*7)%11-5)*.8+'cqw;--delay:-'+i*.39+'s;--speed:'+(1.6+i%4*.41)+'s"></i>').join('');
const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function camp(players,state,self,previous=[]){
 const seats=players.map(({name,online},i)=>{
  const slot=seatFor(i,self),[x,y,pose]=places[slot],depth=(y-47)/41,done=state?.order.indexOf(i)??-1;
  const active=state&&state.turn===i&&state.winner===null;
  const title=state?.cards[i]||'Deine Identität ist geheim';
  const label=(self===i?'Du · ':'')+esc(name);
  const join=!state&&online&&!previous.includes(name);
  return '<div class="person'+(active?' asks':'')+(y<62?' rear':'')+(join?' arriving':'')+(online===false?' away':'')+'" data-seat="'+i+
   '" data-camp-slot="'+slot+'" style="--team:'+suits[i]+';--face:'+(x>50?-1:1)+';left:'+x+'%;top:'+y+'%;--size:'+(11.7+depth*4.5)+'cqw;--cast-x:'+((x-50)*.069)+'cqw;--cast-y:'+((y-62)*.048)+'cqw;--delay:-'+(i*.47)+'s;z-index:'+y+'">'+
   '<div class="seat-caption">'+(state?'<strong title="'+esc(title)+'" aria-label="'+esc(title)+'">'+esc(state.cards[i]||'?')+'</strong>':'')+
   '<b title="'+label+'"><i>'+(i+1)+'</i>'+label+(done>=0?' · ✓ '+(done+1):'')+'</b></div>'+
   '<div class="seat-sprite">'+cushion+mascot(i,true,pose)+'</div></div>';
 }).join('');
 const count=players.filter(p=>p.online!==false).length;
 return '<div class="identities'+(state?' playing':'')+'">'+seats+glow+
  (!state?'<span class="camp-count" role="status">'+count+' / 8 am Feuer</span>':'')+'</div>';
}
