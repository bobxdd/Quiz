// The same unarmed studio mascot in four poses and eight fabric colours.
// One pre-coloured sprite sheet avoids filters and late palette swaps.
export const suits=['#ff6861','#ffdc56','#46d994','#6ba5ff','#b68aff','#ff86ca','#ff9d43','#5ce3ed'];
const models=['rogue','blades','mage','druid'];
export function mascot(p,team=false,pose=0){
 if(!team)return '<img alt="" draggable="false" class="mascot" src="./characters/'+models[p%4]+'.webp">';
 return '<span class="mascot cloak" aria-hidden="true" style="background-position:'+p*100/7+'% '+pose*100/3+'%"></span>';
}
export function pawn(p,i){
 return '<span class="sentinel" data-pawn="'+p+'-'+i+'" style="--suit:'+suits[p]+'" aria-hidden="true">'+mascot(p,true)+'<b>'+(i+1)+'</b></span>';
}
