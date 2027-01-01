// Coordinates use a 100 × 100 board shared by SVG terrain and clickable fields.
export const realms=['vale','grove','frost'];
export function realmLayout({stations:n,step,starts,theme}){
 const size=n/2-2,angle=Math.PI*2/n;
 const unit=(theme==='vale'?[6.8,5.9,4.63]:theme==='grove'?[6.55,5.55,4.45]:[6.55,5.45,4.25])[size];
 const point=(a,r,t=0)=>[50+r*Math.sin(a)+t*Math.cos(a),50-r*Math.cos(a)+t*Math.sin(a)];
 const radius=a=>{
  if(theme==='vale')return 40/(Math.cos(a)**6+Math.sin(a)**6)**(1/6)-1.5*Math.cos(a*8);
  if(theme==='grove')return 41-4.1*Math.cos(n*a);
  return 42-6*Math.cos(2*a+Math.PI/2)-1.5*Math.cos(4*a);
 };
 // Sample by distance so cells stay evenly spaced through bends.
 const samples=[],segments=720;
 let length=0;
 for(let j=0;j<=segments;j++){
  const a=2*Math.PI*j/segments,pt=point(a,radius(a));
  if(j)length+=Math.hypot(pt[0]-samples[j-1].pt[0],pt[1]-samples[j-1].pt[1]);
  samples.push({a,pt,length});
 }
 const loop=[],arms=[];
 let cursor=0;
 for(let j=0;j<n*step;j++){
  const d=length*j/(n*step);
  while(samples[cursor+1].length<d)cursor++;
  const l=samples[cursor],r=samples[cursor+1],a=l.a+(d-l.length)*(r.a-l.a)/(r.length-l.length);
  const gate=radius(a);
  loop.push(point(a,gate));
  if(j%step)continue;
  const lane=[],yard=[],p=starts.indexOf(j);
  for(let i=0;i<4;i++){
   const shift=theme==='grove'?[0,-.04,-.085,-.18][i]:0;
   lane.push(point(a+angle*shift,gate-unit*(i+1)));
   yard.push(point(a+angle/2,[19,21,24][size]+(i>>1)*unit*1.12,(i%2-.5)*unit*1.12));
  }
  arms.push({lane,yard,p,gate:loop.at(-1)});
 }
 loop.push(loop.shift());
 return {unit,loop,arms};
}

const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
const poly=pts=>pts.map(pt=>pt.map(v=>+v.toFixed(2)).join(',')).join(' ');
const inks={
 vale:['#182f30','#496a3a','#95a54b','#f2ca78','#1f604c','#478357','#92b65d','#9df1e9'],
 grove:['#140f26','#47365b','#846589','#a98bca','#172637','#2c4962','#579a98','#7bf9cd'],
 frost:['#0d2038','#335372','#85aac6','#d6e5ec','#143457','#477399','#c0e8f5','#ffbd5c']
};
function motifs(theme){
 const [shadow,land,light,gold,low,leaf,edge,glow]=inks[theme];
 const symbol=(id,body)=>'<g id="'+theme+'-'+id+'">'+body+'</g>';
 return '<defs><radialGradient id="'+theme+'-ground"><stop stop-color="'+light+'"/><stop offset=".62" stop-color="'+land+'"/><stop offset="1" stop-color="'+shadow+'"/></radialGradient>'+
 '<radialGradient id="'+theme+'-glow"><stop stop-color="'+glow+'" stop-opacity=".85"/><stop offset="1" stop-color="'+glow+'" stop-opacity="0"/></radialGradient>'+
 '<pattern id="'+theme+'-grain" patternUnits="userSpaceOnUse" width="13" height="11">'+
 repeat(42,i=>'<path stroke="'+(i%3?shadow:gold)+'" stroke-width=".'+(i%3+1)+'" d="M'+(i*57%129)/10+' '+(i*23%109)/10+'l.7 -.35"/>')+'</pattern>'+
 symbol('pine',`<ellipse cy="1.7" rx="3" ry="1.4" fill="#081513" opacity=".55"/>
 <path fill="${low}" stroke="${shadow}" stroke-width=".34" d="M0-5.8L-1.6-2.6L-1-2.6L-2.5.1L-1.7 0L-3 1.8L-.5 1.3L0 2.4L2.8 1.7L1.7-.1L2.2-.3L1-2.5L1.5-2.3Z"/>
 <path fill="${leaf}" d="M0-5.5L-1.6-2.6L-1-2.7L-2.5.1L-1.5-.2L-2.7 1.6L-.6.7L.2 1.3L1.6.7L.5-.6L1.7-.5L.4-2.8L1-2.6Z"/>
 <path fill="${edge}" d="M0-5.5L-1.55-2.6L-.7-3L-2.3-.1L-.3-.95L.5-.6L-.35-2.6L.38-2.8ZM-1.45-.05L-2.6 1.55L-1 1L-.5.3Z"/>`)+
 symbol('rock',`<path fill="${shadow}" stroke="${shadow}" stroke-width=".45" d="M-3-.6L-1.5-2.2L1.2-2L3-.5L2 1.7L-1.3 2.3L-3 1Z"/>
 <path fill="${leaf}" d="M-3-.6L-1.5-2.2L1.2-2L3-.5L.2.9L-1.6.7Z"/><path fill="${edge}" d="M-3-.6L-1.5-2.2L1.2-2L-.9-1.5L-1.8.4Z"/>
 <path fill="${land}" d="M-1.6.7L.2.9L.1 1.8L-1.3 2Z"/>`)+
 symbol('thorn',`<path fill="#130f22" stroke="#120e21" stroke-width=".45" d="M-3.8 2L-1 .4L-1.7-2L-4-3L-4.8-6L-3.3-3.8L-1.8-3.7L-2-6.1L-.3-8L-.9-5.7L.45-2L2.6-3.6L3-6L3.7-4.4L5-4.3L3.5-3L1-1L.9.4L3.6 2.4L.2 1.7L-.5 2.8L-1.6 1.6Z"/>
 <path fill="#58395e" d="M-3.8 2L-1 .4L-1.7-2L-4-3L-4.8-6L-3.3-3.8L-1.3-3.2L-.2-.1L-.5 1Z M-2-6L-.3-8L-1-5.5L-.3-3Z M1-1.7L2.6-3.6L3-6L3.4-3.6Z"/>
 <path fill="${glow}" d="M-.8-1.6L-.3-.95L-.3-.3L-.75-.7ZM.1-.6L.6-1.4L.4-.5Z"/>`)+
 symbol('torch',`<path fill="#211626" stroke="#bd8654" stroke-width=".4" d="M-1.9-1.2H1.9L.8.3L1.3 1.5H-1.3L-.8.3Z"/>
 <circle cy="-2" r="5" fill="url(#${theme}-glow)"/><path fill="${glow}" d="M-1-1.1Q-2-2.3-.8-3.4L-.5-2.3L.3-5.2Q2-2.6 1-1.1Z"/><path fill="#fff3ba" d="M-.6-1L0-3L.6-1Z"/>`)+
 symbol('tower',`<path stroke="#181820" stroke-width=".5" fill="#584435" d="M-3.2 2L-2-1L-2.8-3.8L-1.4-4L0-3L1.4-4L2.8-3.8L2-1L3.2 2L0 3Z"/>
 <path fill="#ada484" d="M-2-1L0-.5L.1 2.5L-2.8 1.7Z"/><path fill="#e1bd70" d="M-2.8-3.8L0-2.7L2.8-3.8L2.4-2.4L0-1.5L-2.4-2.4ZM-2.9.6L0 1.6L2.9.6L3 1.2L0 2.2L-3 1.2Z"/>
 <circle cy="-5" r="6" fill="url(#${theme}-glow)"/><path fill="${glow}" stroke="#eafaf0" stroke-width=".28" d="M0-8L1.4-5L0-3L-1.4-5Z"/><path fill="#fff" d="M0-8L-.1-4L-1.4-5Z"/>`)+
 symbol('tuft',`<path fill="${edge}" d="M0 0L-1-1L-.2-.55L-.2-1.7L.2-.65L1-1.1L.5-.1Z"/><circle fill="${gold}" cx=".8" cy="-1.2" r=".28"/>`)+
 '</defs>';
}

function landscape(theme){
 const wood=theme==='grove',ice=theme==='frost';
 const [shadow,land,light,gold,,,edge,glow]=inks[theme];
 let seed=341;
 const rand=()=>((seed=seed*16807%2147483647)/2147483647);
 const use=(id,x,y,s=1,a=0)=>'<use href="#'+theme+'-'+id+'" transform="translate('+x.toFixed(2)+' '+y.toFixed(2)+') rotate('+a+') scale('+s.toFixed(2)+')"/>';
 const route=(d,c,w)=>'<path d="'+d+'" stroke="'+c+'" stroke-width="'+w+'" fill="none"/>';
 let out=motifs(theme)+'<rect width="100" height="100" fill="url(#'+theme+'-ground)"/>';
 // Split the valley with a river, or the two forest paths with a ravine.
 const river=wood?'M-6 55Q24 47 43 53T106 45':'M-6 -5C10 24 31 12 38 36S67 55 71 76Q72 90 107 102';
 if(!ice){
  for(const d of wood?['M-4 23Q44 41 104 22','M-4 77Q54 62 104 77']:['M-8 106L108-6','M-2 86Q17 64 16 24Q24 8 103 12','M8 104Q99 98 86 41L96 0']){
   out+=route(d,shadow+'88',6)+route(d,light,4.7)+route(d,gold+'66',3);
  }
  out+=route(river,shadow,15)+route(river,wood?'#725276':'#9a9f60',13)+route(river,wood?'#1e1637':'#235857',11.7)+route(river,wood?'#1b1129':'#328487',8.5);
  out+='<g stroke-dasharray=".9 2 3 6" opacity=".58">'+route(river,wood?'#9c7dba':'#83d8c0',.38)+'</g>';
  if(!wood)for(const [x,y,a] of [[22,17,-67],[74,83,-58],[50,50,-40]]){
   out+='<g transform="translate('+x+' '+y+') rotate('+a+')"><rect x="-9" y="-3.2" width="18" height="6.4" fill="#362b27"/>'+
    repeat(10,i=>'<rect x="'+(i*1.72-8.5)+'" y="-2.5" width="1.55" height="5" fill="'+(i%2?'#b78953':'#cd9c61')+'"/>')+'</g>';
  }
 }else{
  out+='<g transform="rotate(-45 50 50)"><rect x="-22" y="34" width="144" height="32" fill="#182739"/>'+
   repeat(10,i=>'<rect x="-22" y="'+(35+i*3)+'" width="144" height="2.8" fill="'+(i===0||i===9?'#d1e4ee':'#658197')+'"/>')+
   repeat(16,i=>'<path d="M'+(i*9-22)+' 38v24m-2-24v24" stroke="#36506b" stroke-width=".7"/>')+
   repeat(12,i=>'<path d="M'+(i*12-18)+' 36v28" stroke="#a4bdc8" stroke-width=".6"/>')+
   repeat(6,i=>use('torch',i*18+5,37,1,-1)+use('torch',i*18+5,63,1,-1))+'</g>';
 }
 for(let y=0;y<106;y+=3){
  for(let x=0;x<106;x+=4){
   const a=x+rand()*3,b=y+rand()*2;
   const edgeDist=Math.min(a,100-a,b,100-b);
   if(ice&&Math.abs(a+b-100)<25)continue;
   if(edgeDist>6&&rand()>.21)continue;
   const rock=rand()<.28;
   out+=use(rock?'rock':wood?'thorn':'pine',a,b,(edgeDist<6?.83:.44)+rand()*.48,rock?Math.floor(rand()*100):Math.floor(rand()*26-13));
  }
 }
 if(!ice)out+=repeat(62,()=>use('tuft',rand()*100,rand()*100,.6+rand()*.5));
 if(wood)for(const x of [18,82]){
  out+='<g transform="translate('+x+' 50)"><path fill="#170f26" stroke="#5d9788" stroke-width=".5" d="M-6 0L-3-4H3L6 0L3 4H-3Z"/><circle r="3" stroke="'+glow+'" stroke-width=".25" fill="#235555"/>'+use('torch',0,0,1.3)+'</g>';
 }
 for(const [x,y] of [[5,8],[95,8],[5,96],[95,96]]){
  out+=use('rock',x,y,1.4)+use(wood?'torch':'tower',x,y-1,wood?1.38:.97);
 }
 out+='<rect width="100" height="100" fill="url(#'+theme+'-grain)" opacity=".37"/>'+
 repeat(58,()=>'<circle cx="'+(100*rand()).toFixed(1)+'" cy="'+(100*rand()).toFixed(1)+'" r="'+(.08+.17*rand()).toFixed(2)+'" fill="'+(ice?'white':wood?glow:gold)+'"/>');
 return out;
}

const terrain=new Map();
export function realmArt(theme,loop,arms,unit,colors){
 if(!terrain.has(theme))terrain.set(theme,landscape(theme));
 const [, , ,gold,,,,glow]=inks[theme];
 const border=(stroke,w)=>'<polygon points="'+poly(loop)+'" stroke="'+stroke+'" stroke-width="'+w*unit+'" fill="none"/>';
 const bases=arms.map(({yard,p})=>{
  const c=colors[p]||'#7c8079',pts=poly([yard[0],yard[1],yard[3],yard[2]]);
  return '<polygon points="'+pts+'" stroke="#16151a" stroke-width="'+1.25*unit+'" fill="#16151a"/>'+
   '<polygon points="'+pts+'" stroke="'+c+'" stroke-width="'+1.05*unit+'" fill="'+c+'" opacity=".65"/>';
 }).join('');
 const rose='<g transform="translate(50 50)" stroke-width=".32"><circle r="7.5" fill="#141b25" stroke="'+gold+'"/><circle r="6.6" stroke="'+gold+'" stroke-dasharray=".3 .9"/>'+
 repeat(8,i=>'<path transform="rotate('+45*i+')" d="M-1.25-6.5L0-8.6L1.25-6.5L0-5.7Z" stroke="#322a29" fill="'+(i%2?gold:glow)+'"/>')+'</g>';
 return '<g stroke="none">'+terrain.get(theme)+border('#17161c',.85)+border(gold,.68)+border('#393734',.55)+bases+rose+'</g>';
}

const helms={
 vale:'M3 15L5 8L10 6L14 0L17 6L23 9L25 16L20 12L8 12Z',
 grove:'M3 16L0 3L6 8L10 6L14 3L18 6L22 8L28 3L25 16L20 12L8 12Z',
 frost:'M3 16L4 10L0 6L8 7L14 2L20 7L28 6L24 10L25 16L14 12Z'
};
export function sentinel(theme,color,number){
 return '<svg class="sentinel" aria-hidden="true" viewBox="0 0 28 32" style="color:'+color+'">'+
  '<g stroke="#191d25" stroke-linejoin="round" stroke-width="1.25" fill="currentColor">'+
  '<path d="M6 17L2 25L6 24L4 29Q14 33 24 29L22 24L26 25L22 17Z"/>'+
  '<path d="M3 16Q4 5 14 5Q24 5 25 16Q23 21 14 21Q5 21 3 16Z" fill="#19242c"/>'+
  '<path d="'+helms[theme]+'"/></g>'+
  '<path fill="#fff" opacity=".55" d="M5 11L13 5L11 9ZM5 23L8 19L10 20L7 25Z"/>'+
  '<path fill="#ffe99d" d="M7 13L12 14L11 17H8ZM21 13L16 14L17 17H20Z"/>'+
  '<path fill="#ffefb5" stroke="#483929" stroke-width=".6" d="M14 6L16 9L14 12L12 9Z"/>'+
  '<text x="14" y="29" text-anchor="middle" fill="#151921" font-family="system-ui" font-size="11" font-weight="900">'+number+'</text></svg>';
}
const emblems={
 vale:'M12 21V10M12 16Q3 16 3 7Q12 7 12 16M12 12Q12 3 21 3Q21 12 12 12',
 grove:'M3 12Q12 1 21 12Q12 23 3 12ZM12 8L14 12L12 16L10 12Z',
 frost:'M12 2V22M3 7L21 17M3 17L21 7M9 5L12 8L15 5M9 19L12 16L15 19'
};
export function emblem(theme){
 return '<svg aria-hidden="true" viewBox="0 0 24 24" class="emblem"><path d="'+emblems[theme]+'" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round" fill="none"/></svg>';
}
