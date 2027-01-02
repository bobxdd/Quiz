import {range,next,teamEnd,finish} from './game-kit.mjs';
const alphabet=[...'ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÜ'];
export const gallows={
 info:['Galgenmännchen',[2,3,4,5,6,7,8],'Ein Wort, sieben Fehlversuche','Platz 1 gibt geheim ein Wort ein. Die anderen raten im Team. Wer trifft, rät erneut. Nach sieben Fehlern gewinnt Platz 1. ß zählt als SS.'],
 art:['☘A','◆?','☀Z'],
 start(s){s.word='';s.tried=[];s.errors=0},
 show(s,p){
  if(!s.word)return {o:p?[]:[['set','Verdecken']],inputs:p?null:['Geheimwort'],caption:'Ein Wort mit 2 bis 24 Buchstaben'};
  const grid=alphabet.map(x=>[x,x,s.tried.includes(x)?s.word.includes(x)?'sun':'hazard':'']);
  return {o:s.turn===p?grid.filter(([x])=>!s.tried.includes(x)):[],grid,columns:7,caption:[...s.word].map(x=>s.tried.includes(x)||!p||s.winner!==null?x:'_').join(' '),lines:['♥ '.repeat(7-s.errors)+' · '+s.errors+' / 7 Fehler']};
 },
 act(s,p,k,a){
  if(k==='set'){
   const word=typeof a.texts?.[0]==='string'?a.texts[0].trim().toUpperCase():'';
   if(!/^[A-ZÄÖÜ]{2,24}$/.test(word))throw Error('2 bis 24 Buchstaben ohne Leerzeichen');
   s.word=word;s.turn=1;return;
  }
  s.tried.push(k);
  if(!s.word.includes(k)){s.turn=next(s)||1;if(++s.errors===7)finish(s,0,'Gesucht war '+s.word)}
  else if([...s.word].every(x=>s.tried.includes(x)))teamEnd(s,range(s.n).slice(1),'Gelöst · '+s.word);
 }
};