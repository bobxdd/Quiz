// The only inputs here are the fixed catalogue keys. No player text enters SVG.
const colors=['#d95d4e','#37746c','#8563ac','#357697','#b16b39','#4e618d'];
const ivory='#ffebbc',gold='#ffc462',dark='#1d2532',mint='#8bd7b8',red='#d55244';
const times=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
const g=(x,y,r,s,k=1)=>'<g transform="translate('+x+' '+y+') rotate('+r+') scale('+k+')">'+s+'</g>';
const path=(d,c,l=dark,w=2)=>'<path d="'+d+'" fill="'+c+'" stroke="'+l+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round"/>';
const dot=(x,y,r,c,l=dark,w=2)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'" stroke="'+l+'" stroke-width="'+w+'"/>';
const box=(x,y,w,h,c,r=5,l=dark)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+c+'" stroke="'+l+'" stroke-width="2"/>';
const text=(x,y,v,c=ivory,size=28)=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" fill="'+c+'" font-family="Georgia,Segoe UI Symbol,serif" font-size="'+size+'" font-weight="bold">'+v+'</text>';
const star=(x,y,k=1)=>g(x,y,0,path('M0 -9 2 -2 8 0 2 2 0 9 -2 2 -8 0 -2 -2Z',gold,'none'),k);
const card=(x,y,r,v,c=dark,bg=ivory)=>g(x,y,r,box(-30,-41,60,86,dark,7)+box(-30,-44,60,85,bg,7)+box(-25,-39,50,75,'none',4,c)+text(-14,-19,v,c,14)+text(0,12,v,c,33)+g(14,24,180,text(0,5,v,c,14)));
const pip=(x,y,r,n,col=ivory,k=1)=>g(x,y,r,box(-24,-19,48,48,dark,9)+box(-24,-24,48,48,col,9)+[[0,0],[-13,-13],[13,13],[-13,13],[13,-13],[-13,0],[13,0]].map(([x,y],i)=>i===0?n%2?dot(x,y,4,dark):'':i<=n-(n%2)?dot(x,y,4,dark):'').join(''),k);
const chip=(x,y,col)=>g(x,y,0,dot(0,3,23,dark)+dot(0,0,23,col)+times(8,i=>g(0,0,i*45,path('M0 -21V-16','none',ivory,4)))+dot(0,0,13,col,ivory,1)+text(0,6,'★',ivory,17));
const crown=()=>path('M-42 -19 -19 0 0 -32 19 0 42 -19 31 26H-31Z',gold)+path('M-33 13H33V25H-33Z','#c27d34')+dot(0,1,6,red)+[-40,0,40].map(x=>dot(x,x?-19:-32,5,ivory)).join('');
const gem=(c=mint)=>path('M-29 -6 -16 -22H16L29 -6 0 27Z',c)+path('M-29 -6H29M-16 -22 -9 -6 0 27 9 -6 16 -22M-9 -6 0 -22 9 -6','none',ivory,1.8);
const cat=(c='#4b4c58',wolf=false)=>path('M-39 1 -41 -42 -17 -28Q0 -34 17 -28L41 -42 39 1Q45 33 0 36Q-45 33 -39 1Z',c)+path('M-34 -32 -20 -24 -33 -14M34 -32 20 -24 33 -14',wolf?ivory:'#df927c')+
 (wolf?path('M-39 -2 -21 7 0 4 21 7 39 -2 23 25 0 42 -23 25Z',ivory):'')+
 [-16,16].map(x=>dot(x,-2,8,gold)+dot(x,-2,4,dark)+dot(x+2,-5,2,'white','none')).join('')+path('M-5 10H5L0 15ZM0 15Q-4 23 -10 18M0 15Q4 23 10 18',wolf?dark:'#ffb2a1')+
 (!wolf?path('M25 14 49 9M24 19 48 22M-25 14 -49 9M-24 19 -48 22','none',ivory,1.8):'');
const coin=(x,y,s)=>g(x,y,0,dot(0,0,39,gold)+dot(0,0,32,'#995732',ivory)+text(0,11,s,ivory,32));
const mask=()=>path('M-60 -20Q-24 -25 0 -9Q24 -25 60 -20L47 10Q30 34 0 11Q-30 34 -47 10Z',dark,gold,3)+path('M-42 -7Q-29 -10 -10 6Q-32 14 -42 -7M42 -7Q29 -10 10 6Q32 14 42 -7',mint);
const sketches={
 sparks:()=>card(-43,6,-23,'3',ivory,'#196e8d')+card(43,6,23,'7',ivory,'#36856b')+card(0,-4,5,'↺',ivory,red)+g(5,2,9,path('M9 -37 -15 4H-3L-10 34 20 -9H6Z',gold)),
 mau:()=>card(-20,1,-17,'7',red)+card(26,3,13,'8')+g(-48,16,-14,cat('#383844'),.64),
 president:()=>card(-33,5,-18,'♠')+card(33,5,18,'♣')+g(0,-5,-5,crown(),1.15),
 swim:()=>dot(0,-8,44,red,ivory,3)+dot(0,-8,30,'#254855',ivory,3)+text(0,2,'31')+times(3,i=>g(-3*i,25+i*9,0,path('M-78 0Q-65 -12 -52 0T-26 0T0 0T26 0T52 0T78 0','none',i===1?ivory:mint,5))),
 stages:()=>times(5,i=>g(i*29-58,23-i*12,0,box(-14,-18,28,40,i===4?gold:colors[i])+text(0,8,i===4?'10':i+6,i===4?dark:ivory,18)))+star(-44,-22,1.6)+star(27,30),
 rummy:()=>card(-44,5,-13,'B',red)+card(0,-4,0,'D',red)+card(44,5,13,'K',red),
 durak:()=>card(-22,0,-18,'6',red)+card(22,0,18,'A')+g(1,11,0,path('M-29 -20 0 -30 29 -20V0Q28 21 0 34Q-28 21 -29 0Z','#295865',gold,3)+text(0,12,'♠',ivory,34)),
 peter:()=>card(-35,2,-14,'P')+g(19,5,5,cat('#242435')),
 farm:()=>path('M-10 30Q-64 36 -55 -13Q-46 -34 -26 -21Q-13 -11 -24 5Q-4 -1 3 12Q8 23 -10 30','#b25634')+path('M12 30Q54 51 59 3Q64 -29 34 -18Q24 -11 31 6Q-5 -3 12 30',gold)+path('M0 18V-22Q7 -49 36 -42Q31 -18 0 -22Q-27 -16 -34 -42Q-8 -47 0 -22',mint)+dot(-41,1,3,dark)+dot(44,4,3,dark),
 flash:()=>g(-24,9,-10,cat('#ce7b42'),.93)+g(36,-10,26,path('M-36 19A36 36 0 0 1 36 19Z',gold)+path('M-32 15Q-34 2 -24 3Q-23 -10 -10 -5Q0 -18 10 -5Q24 -10 27 6L34 16',mint)+path('M-35 22Q0 -29 35 22Z','#ef9d4c'))+star(52,27),
 yat:()=>pip(-52,-3,-14,5,ivory,.82)+pip(52,0,14,5,ivory,.82)+pip(-21,-22,-9,5,gold,.78)+pip(20,-19,8,5,mint,.78)+pip(0,20,7,5,ivory),
 tenk:()=>pip(-36,14,-20,1,ivory)+pip(37,13,16,5,gold)+g(0,-6,0,coin(0,0,'10k'),.96),
 holdem:()=>card(-25,0,-13,'♠')+card(14,-2,8,'♥',red)+chip(47,20,red)+chip(-56,24,'#29526c'),
 black:()=>card(-27,-2,-20,'A')+card(27,1,18,'K',red)+g(0,15,0,coin(0,0,'21'),.82),
 rows:()=>g(0,0,-7,times(4,j=>times(6,i=>box(i*20-58,j*20-39,19,19,[red,gold,mint,'#67acd2'][j],3)+text(i*20-48,j*20-25,i+j<4?'×':j<2?i+2:12-i,dark,13))))+pip(49,20,12,4,ivory,.78),
 vault:()=>path('M-62 -17 0 -49 62 -17Z',gold)+box(-58,-17,116,10,'#b36e38')+box(-60,31,120,12,gold)+[-48,-30,18,36].map(x=>box(x,-7,12,38,ivory,2)).join('')+g(0,8,0,gem(),.78)+star(0,-28),
 maze:()=>g(0,0,-6,box(-53,-45,106,90,'#3f624a',6,gold)+path('M-47 -20H-15V-39M-27 -17V14H-47M-11 38V3H9V-15H32V-37M32 2V24H11M31 -15H47M8 -38V-30','none',ivory,6))+star(-38,27,1.3)+g(50,22,10,gem(gold),.67),
 wolves:()=>dot(26,-15,37,ivory,'none')+g(-9,6,-4,cat('#65758f',true),1.04),
 council:()=>g(0,-18,-7,crown(),.85)+g(0,10,3,mask()),
 majority:()=>times(5,i=>g(29*i-58,i===2?-12:i%2===0?10:1,(i-2)*7,box(-14,-20,28,40,i<3?mint:red)+text(0,7,i<3?'✓':'×',dark,20)))+star(0,-43),
 city:()=>path('M-76 25V-9H-49V-36H-22V-15H6V-40L23 -50 39 -40V-4H65V26Z','#305569',mint)+times(4,i=>box(-43+i*18,-9,8,12,gold,1))+path('M-76 33Q-59 21 -38 33T0 33T38 33T76 33M-60 44Q-41 33 -20 44T20 44T60 44','none','#81d6e0',5)+g(43,-15,12,dot(0,0,24,red,ivory)+text(0,9,'A')),
 agents:()=>g(-12,-2,-8,box(-52,-35,104,70,ivory)+times(3,i=>path('M-39 '+(-20+i*19)+'h72','none','#92785b',5))+box(-40,-9,56,15,dark,1))+g(26,-4,-34,path('M0 25V59','none',gold,12)+dot(0,0,27,'#356270',gold,5)+text(0,10,'?',ivory,32)),
 gallows:()=>g(-5,5,-8,box(-65,-32,130,64,'#294e48',6,gold)+text(0,7,'W _ R T',ivory,26)+path('M-52 18H52','none',ivory,1))+g(53,-4,29,box(-6,-38,12,67,gold,2)+path('M-6 28 0 41 6 28Z',ivory)),
 moon:()=>g(0,0,8,times(9,i=>g(i%3*34-34,Math.floor(i/3)*31-31,0,box(-15,-14,30,28,[mint,ivory,gold][i%3])+text(0,7,['3','?','7','3','2','−2','3','4','?'][i],dark,18))))+star(58,-25),
 stars:()=>g(4,1,-25,path('M-36 25Q-8 7 17 -47Q32 -42 39 26Z','#765098',gold)+box(-49,17,99,15,'#443562',7,gold)+star(16,-12,1.3)+star(0,5))+star(47,-26,1.4)+star(-49,18),
 backgammon:()=>g(0,0,-6,box(-76,-42,152,84,'#bd8e62',5,gold)+times(12,i=>g((i-5.5)*12,0,0,path('M-5 -38H5L0 -3ZM-5 38H5L0 3Z',i%2?'#773533':ivory,'none')))+box(-3,-40,6,80,'#714021',0)+times(4,i=>dot(-54,-33+i*12,6,ivory)+dot(54,33-i*12,6,dark,'#b48559')))+pip(15,9,15,6,ivory,.61)
};
export function cover(id){
 const i=Object.keys(sketches).indexOf(id),c=colors[i%colors.length],key='cover-'+id;
 const flecks=times(18,j=>g((j%2?1:-1)*(75+(j*37+i*7)%100),(31*j+i*13)%109-54,j*15,star(0,0,.33+(j%4)/6)));
 return '<svg viewBox="-170 -63 340 126" role="presentation" xmlns="http://www.w3.org/2000/svg"><defs><radialGradient id="'+key+'"><stop stop-color="'+c+'"/><stop offset="1" stop-color="#131d25"/></radialGradient></defs>'+
 box(-205,-125,410,250,'url(#'+key+')',0,'none')+
 '<g opacity=".36">'+times(3,j=>dot(0,0,62+j*24,'none',ivory,.5))+flecks+'</g>'+
 '<ellipse cx="0" cy="47" rx="72" ry="7" fill="#060911" opacity=".36"/>'+sketches[id]()+star(-85,-18,.9)+star(85,10,.68)+'</svg>';
}
