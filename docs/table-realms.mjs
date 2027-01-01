export const realms=['vale','grove','frost','blossom'];

// The woodland retains its own illustrated scenery. The other three maps use
// a single cached background per theme, shared by the lobby and play view.
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
const inks={
 grove:['#140f26','#47365b','#846589','#a98bca','#172637','#2c4962','#579a98','#7bf9cd'],
};
function motifs(theme){
 const [shadow,land,light,gold,low,leaf,edge,glow]=inks[theme];
 const symbol=(id,body)=>'<g id="'+theme+'-'+id+'">'+body+'</g>';
 return '<defs><radialGradient id="'+theme+'-ground"><stop stop-color="'+light+'"/><stop offset=".62" stop-color="'+land+'"/><stop offset="1" stop-color="'+shadow+'"/></radialGradient>'+
 '<radialGradient id="'+theme+'-glow"><stop stop-color="'+glow+'" stop-opacity=".85"/><stop offset="1" stop-color="'+glow+'" stop-opacity="0"/></radialGradient>'+
 '<pattern id="'+theme+'-grain" patternUnits="userSpaceOnUse" width="13" height="11">'+
 repeat(42,i=>'<path stroke="'+(i%3?shadow:gold)+'" stroke-width=".'+(i%3+1)+'" d="M'+(i*57%129)/10+' '+(i*23%109)/10+'l.7 -.35"/>')+'</pattern>'+
 symbol('rock',`<path fill="${shadow}" stroke="${shadow}" stroke-width=".45" d="M-3-.6L-1.5-2.2L1.2-2L3-.5L2 1.7L-1.3 2.3L-3 1Z"/>
 <path fill="${leaf}" d="M-3-.6L-1.5-2.2L1.2-2L3-.5L.2.9L-1.6.7Z"/><path fill="${edge}" d="M-3-.6L-1.5-2.2L1.2-2L-.9-1.5L-1.8.4Z"/>
 <path fill="${land}" d="M-1.6.7L.2.9L.1 1.8L-1.3 2Z"/>`)+
 symbol('thorn',`<path fill="#130f22" stroke="#120e21" stroke-width=".45" d="M-3.8 2L-1 .4L-1.7-2L-4-3L-4.8-6L-3.3-3.8L-1.8-3.7L-2-6.1L-.3-8L-.9-5.7L.45-2L2.6-3.6L3-6L3.7-4.4L5-4.3L3.5-3L1-1L.9.4L3.6 2.4L.2 1.7L-.5 2.8L-1.6 1.6Z"/>
 <path fill="#58395e" d="M-3.8 2L-1 .4L-1.7-2L-4-3L-4.8-6L-3.3-3.8L-1.3-3.2L-.2-.1L-.5 1Z M-2-6L-.3-8L-1-5.5L-.3-3Z M1-1.7L2.6-3.6L3-6L3.4-3.6Z"/>
 <path fill="${glow}" d="M-.8-1.6L-.3-.95L-.3-.3L-.75-.7ZM.1-.6L.6-1.4L.4-.5Z"/>`)+
 symbol('torch',`<path fill="#211626" stroke="#bd8654" stroke-width=".4" d="M-1.9-1.2H1.9L.8.3L1.3 1.5H-1.3L-.8.3Z"/>
 <circle cy="-2" r="5" fill="url(#${theme}-glow)"/><path fill="${glow}" d="M-1-1.1Q-2-2.3-.8-3.4L-.5-2.3L.3-5.2Q2-2.6 1-1.1Z"/><path fill="#fff3ba" d="M-.6-1L0-3L.6-1Z"/>`)+
 symbol('tuft',`<path fill="${edge}" d="M0 0L-1-1L-.2-.55L-.2-1.7L.2-.65L1-1.1L.5-.1Z"/><circle fill="${gold}" cx=".8" cy="-1.2" r=".28"/>`)+
 '</defs>';
}

function landscape(theme){
 const [shadow,land,light,gold,,,edge,glow]=inks[theme];
 let seed=341;
 const rand=()=>((seed=seed*16807%2147483647)/2147483647);
 const use=(id,x,y,s=1,a=0)=>'<use href="#'+theme+'-'+id+'" transform="translate('+x.toFixed(2)+' '+y.toFixed(2)+') rotate('+a+') scale('+s.toFixed(2)+')"/>';
 const route=(d,c,w)=>'<path d="'+d+'" stroke="'+c+'" stroke-width="'+w+'" fill="none"/>';
 let out=motifs(theme)+'<rect width="100" height="100" fill="url(#'+theme+'-ground)"/>';
 const river='M-6 55Q24 47 43 53T106 45';
 for(const d of ['M-4 23Q44 41 104 22','M-4 77Q54 62 104 77']){
  out+=route(d,shadow+'88',6)+route(d,light,4.7)+route(d,gold+'66',3);
 }
 out+=route(river,shadow,15)+route(river,'#725276',13)+route(river,'#1e1637',11.7)+route(river,'#1b1129',8.5);
 out+='<g stroke-dasharray=".9 2 3 6" opacity=".58">'+route(river,'#9c7dba',.38)+'</g>';
 for(let y=0;y<106;y+=3){
  for(let x=0;x<106;x+=4){
   const a=x+rand()*3,b=y+rand()*2;
   const edgeDist=Math.min(a,100-a,b,100-b);
   if(edgeDist>6&&rand()>.21)continue;
   const rock=rand()<.28;
   out+=use(rock?'rock':'thorn',a,b,(edgeDist<6?.83:.44)+rand()*.48,rock?Math.floor(rand()*100):Math.floor(rand()*26-13));
  }
 }
 out+=repeat(62,()=>use('tuft',rand()*100,rand()*100,.6+rand()*.5));
 for(const x of [18,82]){
  out+='<g transform="translate('+x+' 50)"><path fill="#170f26" stroke="#5d9788" stroke-width=".5" d="M-6 0L-3-4H3L6 0L3 4H-3Z"/><circle r="3" stroke="'+glow+'" stroke-width=".25" fill="#235555"/>'+use('torch',0,0,1.3)+'</g>';
 }
 for(const [x,y] of [[5,8],[95,8],[5,96],[95,96]]){
  out+=use('rock',x,y,1.4)+use('torch',x,y-1,1.38);
 }
 out+='<rect width="100" height="100" fill="url(#'+theme+'-grain)" opacity=".37"/>'+
 repeat(58,()=>'<circle cx="'+(100*rand()).toFixed(1)+'" cy="'+(100*rand()).toFixed(1)+'" r="'+(.08+.17*rand()).toFixed(2)+'" fill="'+glow+'"/>');
 return out;
}


let grove;
export function realmArt(theme,loop,unit){
 const ground=theme==='grove'?(grove??=landscape(theme)):'';
 const points=loop.map(pt=>pt.map(v=>+v.toFixed(2)).join(',')).join(' ');
 return '<g stroke="none">'+ground+'</g><polygon class="route" points="'+points+'" stroke="#101822" stroke-width="'+unit*.19+'"/>'+
  '<polygon points="'+points+'" stroke="var(--inlay)" stroke-width="'+unit*.075+'"/>';
}

const helms={
 blossom:'M3 16Q0 11 2 6Q6 6 9 9Q9 4 14 2Q19 4 19 9Q22 6 26 6Q28 11 25 16L14 12Z',
 vale:'M3 15L5 8L10 6L14 0L17 6L23 9L25 16L20 12L8 12Z',
 grove:'M3 16L0 3L6 8L10 6L14 3L18 6L22 8L28 3L25 16L20 12L8 12Z',
 frost:'M3 16L4 10L0 6L8 7L14 2L20 7L28 6L24 10L25 16L14 12Z'
};
export function sentinel(theme,color,number){
 return '<svg class="sentinel" aria-hidden="true" viewBox="0 0 28 32" style="color:'+color+'">'+
  '<g stroke="#191d25" stroke-linejoin="round" stroke-width="1.25" fill="currentColor">'+
  '<path d="M7 16Q8 21 4 26Q1 32 14 31Q27 32 24 26Q20 21 21 16Z"/><path fill="#101321" opacity=".35" stroke="none" d="M18 21Q24 29 9 30Q28 33 22 26L21 19Z"/>'+
  '<path d="M3 16Q4 5 14 5Q24 5 25 16Q23 21 14 21Q5 21 3 16Z" fill="#19242c"/>'+
  '<path d="'+helms[theme]+'"/></g>'+
  '<path fill="#fff" opacity=".55" d="M5 11L13 5L11 9ZM5 23L8 19L10 20L7 25Z"/>'+
  '<path fill="#ffe99d" d="M7 13L12 14L11 17H8ZM21 13L16 14L17 17H20Z"/>'+
  '<path fill="#ffefb5" stroke="#483929" stroke-width=".6" d="M14 6L16 9L14 12L12 9Z"/>'+
  '<text x="14" y="29" text-anchor="middle" fill="#151921" font-family="system-ui" font-size="11" font-weight="900">'+number+'</text></svg>';
}
const emblems={
 blossom:'M12 12C-2 12 4 22 12 14C20 22 26 12 12 12C26 12 20 2 12 10C4 2 -2 12 12 12Z',
 vale:'M12 21V10M12 16Q3 16 3 7Q12 7 12 16M12 12Q12 3 21 3Q21 12 12 12',
 grove:'M3 12Q12 1 21 12Q12 23 3 12ZM12 8L14 12L12 16L10 12Z',
 frost:'M12 2V22M3 7L21 17M3 17L21 7M9 5L12 8L15 5M9 19L12 16L15 19'
};
export function emblem(theme){
 return '<svg aria-hidden="true" viewBox="0 0 24 24" class="emblem"><path d="'+emblems[theme]+'" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round" fill="none"/></svg>';
}
