// Independent question-library data model. No board-quiz data access.
export const KEY='bq-elimination-library-v2';
const trim=(v,n)=>typeof v==='string'?v.trim().slice(0,n):'';
export function parseEstimateValue(raw){const v=String(raw??'').trim().replace(',','.');if(!/^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(v)||!Number.isFinite(Number(v))||Math.abs(Number(v))>1e15)throw Error('Schätzfragen benötigen eine Zahl ohne Einheit oder Tausendertrennzeichen.');return Number(v);}
export function normalizeQuestion(q){
 const prompt=trim(q?.prompt,1000),solution=trim(q?.solution,1000);
 if(!prompt||!solution)throw Error('Frage und Lösung erforderlich.');
 const kind=q.kind==='estimate'?'estimate':'normal';if(kind==='estimate')parseEstimateValue(solution);
 const image=typeof q.image==='string'&&/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(q.image)&&q.image.length<=180000?q.image:'';
 return {id:typeof q.id==='string'&&/^[a-zA-Z0-9_-]{8,80}$/.test(q.id)?q.id:crypto.randomUUID(),prompt,solution,kind,difficulty:['leicht','mittel','schwer'].includes(q.difficulty)?q.difficulty:'mittel',notes:trim(q.notes,1000),image};
}
export function normalizeLibrary(data){
 if(!Array.isArray(data)||data.length>2000)throw Error('Ungültiger Fragenpool (maximal 2000 Fragen).');
 const ids=new Set();return data.map(q=>{const x=normalizeQuestion(q);if(ids.has(x.id))throw Error('Doppelte Fragen-ID.');ids.add(x.id);return x});
}
export function legacy(text){return String(text||'').split('\n').map(line=>line.split('|')).filter(p=>p.length>=2&&p[0].trim()&&p.slice(1).join('|').trim()).map(p=>normalizeQuestion({prompt:p[0],solution:p.slice(1).join('|')}))}
export function loadLibrary(store=localStorage){const raw=store.getItem(KEY);if(raw!==null)return normalizeLibrary(JSON.parse(raw));const list=legacy(store.getItem('bq-elimination-bank-v1'));if(list.length)saveLibrary(list,store);return list}
export function saveLibrary(list,store=localStorage){const normalized=normalizeLibrary(list);store.setItem(KEY,JSON.stringify(normalized));return normalized}
export function filterQuestions(list,{query='',difficulty='',kind='',used=[]}={}){const q=query.trim().toLocaleLowerCase('de'),u=new Set(used);return list.filter(x=>!u.has(x.id)&&(!kind||(x.kind||'normal')===kind)&&(!difficulty||x.difficulty===difficulty)&&(!q||[x.prompt,x.solution].some(v=>v.toLocaleLowerCase('de').includes(q))))}
export function parseImport(text){const v=JSON.parse(text);return normalizeLibrary(Array.isArray(v)?v:v?.questions)}

// A single localStorage record makes creation, migration and deletion atomic.
const LEGACY_ID='legacy-quiz';
const titleOf=v=>String(v||'').trim().slice(0,100);
function collection(store){
 const raw=store.getItem(KEY);
 if(raw===null){const questions=legacy(store.getItem('bq-elimination-bank-v1')).map((q,i)=>({...q,id:'legacy-question-'+i}));return questions.length?[{id:LEGACY_ID,title:'Mein Fragenpool',revision:1,updatedAt:0,questions}]:[]}
 const data=JSON.parse(raw);
 if(Array.isArray(data))return [{id:LEGACY_ID,title:'Mein Fragenpool',revision:1,updatedAt:0,questions:normalizeLibrary(data)}];
 if(data?.version!==3||!Array.isArray(data.quizzes)||data.quizzes.length>100)throw Error('Quizverzeichnis ungültig.');
 const ids=new Set();return data.quizzes.map(q=>{if(!/^[a-zA-Z0-9_-]{8,80}$/.test(q.id)||ids.has(q.id)||!titleOf(q.title)||!Number.isSafeInteger(q.revision)||q.revision<1)throw Error('Quizverzeichnis beschädigt.');ids.add(q.id);return {...q,title:titleOf(q.title),questions:normalizeLibrary(q.questions)}});
}
function writeCollection(store,quizzes){store.setItem(KEY,JSON.stringify({version:3,quizzes}));}
export function listQuizzes(store=localStorage){return collection(store).map(({questions,...q})=>({...q,count:questions.length,normalCount:questions.filter(x=>x.kind!=='estimate').length,estimateCount:questions.filter(x=>x.kind==='estimate').length,...playedCounts(questions,loadPlayed(q.id,store))}));}
export function loadQuiz(id,store=localStorage){const q=collection(store).find(x=>x.id===id);if(!q)throw Error('Quiz nicht gefunden.');return q;}
export function createQuiz(title,store=localStorage,makeId=()=>crypto.randomUUID()){const list=collection(store),id=makeId(),name=titleOf(title);if(!name||list.length>=100||!/^[a-zA-Z0-9_-]{8,80}$/.test(id)||list.some(x=>x.id===id))throw Error('Ungültiger Quizname oder Quizlimit erreicht.');const q={id,title:name,revision:1,updatedAt:Date.now(),questions:[]};writeCollection(store,[...list,q]);return q;}
export function saveQuiz(id,revision,questions,store=localStorage){const list=collection(store),i=list.findIndex(q=>q.id===id);if(i<0||list[i].revision!==revision)throw Error('Quiz gelöscht oder in einem anderen Tab geändert. Bitte neu öffnen.');const next={...list[i],questions:normalizeLibrary(questions),revision:revision+1,updatedAt:Date.now()};list[i]=next;writeCollection(store,list);return next;}
export function deleteQuiz(id,revision,store=localStorage){const list=collection(store),q=list.find(x=>x.id===id);if(!q||q.revision!==revision)throw Error('Quiz wurde inzwischen geändert. Bitte erneut prüfen.');writeCollection(store,list.filter(x=>x.id!==id));store.removeItem?.(playedKey(id));}

 // Portable AI-friendly JSON format. Existing exports remain supported.
 export const importTemplate=()=>({format:'brainquiz-elimination',version:1,questions:[
 {prompt:'Welcher Planet ist der Sonne am nächsten?',solution:'Merkur',kind:'normal',difficulty:'leicht'},
 {prompt:'Wie viele Sekunden hat eine Woche?',solution:604800,kind:'estimate',difficulty:'mittel'}
 ]});
 export const importPrompt='Erstelle eine gültige JSON-Datei für BrainQuiz Studio (Der Dümmste fliegt). Verwende das Format {"format":"brainquiz-elimination","version":1,"questions":[{"prompt":"Frage","solution":"Antwort","kind":"normal","difficulty":"mittel"},{"prompt":"Schätzfrage mit Einheit in der Frage","solution":1234,"kind":"estimate","difficulty":"mittel"}]}. Keine Kategorien, keine doppelten Fragen. Jede Frage braucht eine korrekte Lösung. Bei Schätzfragen muss solution eine Zahl ohne Einheit sein. difficulty: leicht, mittel oder schwer. Optionale private notes als Text. Keine IDs nötig. Gib mir die fertige UTF-8-JSON-Datei zum Importieren.';
 const importKey=q=>q.prompt.normalize('NFKC').toLocaleLowerCase('de').replace(/[\p{P}\s]+/gu,' ').trim();
 export function prepareImport(text,existing=[],makeId=()=>crypto.randomUUID()){
 let data;try{data=JSON.parse(String(text).replace(/^\uFEFF/,''))}catch{throw Error('Ungültiges JSON. Bitte eine vollständige JSON-Datei auswählen.')}
 const rows=Array.isArray(data)?data:data?.questions;
 if(!Array.isArray(rows)||!rows.length||rows.length>2000)throw Error('Die Datei muss 1 bis 2000 Fragen enthalten.');
 const ids=new Set(existing.map(q=>q.id)),keys=new Set(existing.map(importKey)),questions=[],errors=[];let duplicates=0;
 rows.forEach((row,index)=>{try{
 if(!row||typeof row!=='object'||Array.isArray(row))throw Error('Ungültiger Eintrag.');
 const prompt=row.prompt??row.frage,answer=row.solution??row.antwort;
 const kind=row.kind??row.typ??'normal';
 if(!['normal','estimate','schätzfrage','schaetzfrage'].includes(kind))throw Error('Unbekannter Fragetyp.');
 if(typeof prompt!=='string'||!prompt.trim()||prompt.length>1000)throw Error('Frage fehlt oder ist zu lang.');
 if(!['string','number'].includes(typeof answer)||!String(answer).trim()||String(answer).length>1000||typeof answer==='number'&&!Number.isFinite(answer))throw Error('Lösung fehlt oder ist ungültig.');
 const q=normalizeQuestion({...row,id:ids.has(row.id)||!row.id?makeId():row.id,prompt,solution:String(answer),kind:kind==='normal'?'normal':'estimate'});
 const key=importKey(q);if(keys.has(key)){duplicates++;return}
 if(ids.has(q.id))throw Error('Doppelte ID.');ids.add(q.id);keys.add(key);questions.push(q);
 }catch(e){errors.push({row:index+1,message:e.message})}});
 if(existing.length+questions.length>2000)throw Error('Der Fragenpool darf insgesamt höchstens 2000 Fragen enthalten.');
 return {questions,errors,duplicates,normal:questions.filter(q=>q.kind==='normal').length,estimate:questions.filter(q=>q.kind==='estimate').length,total:rows.length};
 }

// Separate history record: gameplay must not overwrite question edits or images.
// IDs and normalized wording both survive editing, duplicates and repeat imports.
export const playedKey=id=>'bq-elimination-played-v1:'+id;
export function loadPlayed(id,store=localStorage){
 const raw=store.getItem(playedKey(id));if(raw===null)return {ids:[],prompts:[]};
 const data=JSON.parse(raw);
 if(!Array.isArray(data?.ids)||!Array.isArray(data?.prompts)||![...data.ids,...data.prompts].every(x=>typeof x==='string'))throw Error('Spielhistorie beschädigt. Bitte sichern, bevor du weiterspielst.');
 return {ids:[...new Set(data.ids)],prompts:[...new Set(data.prompts)]};
}
export function mergePlayed(id,ids,prompts,store=localStorage){
 const old=loadPlayed(id,store),next={ids:[...new Set([...old.ids,...ids])],prompts:[...new Set([...old.prompts,...prompts])]};
 if(next.ids.length!==old.ids.length||next.prompts.length!==old.prompts.length)store.setItem(playedKey(id),JSON.stringify(next));
 return next;
}
export function isPlayed(q,history){return history.ids.includes(q.id)||history.prompts.includes(importKey(q));}
export function playedMatcher(questions,history){const ids=new Set(history.ids),keys=new Set(history.prompts);for(const q of questions)if(ids.has(q.id))keys.add(importKey(q));return q=>ids.has(q.id)||keys.has(importKey(q));}
export function playedCounts(questions,history){
 const isUsed=playedMatcher(questions,history),unique=new Set(),counts={playedCount:0,unplayedCount:0,unplayedNormal:0,unplayedEstimate:0};
 for(const q of questions){const k=importKey(q);if(unique.has(k))continue;unique.add(k);if(isUsed(q))counts.playedCount++;else{counts.unplayedCount++;q.kind==='estimate'?counts.unplayedEstimate++:counts.unplayedNormal++;}}
 return counts;
}
export function unplayedQuestions(questions,history){
 const isUsed=playedMatcher(questions,history),seen=new Set();
 return questions.filter(q=>{const k=importKey(q);if(isUsed(q)||seen.has(k))return false;seen.add(k);return true});
}
export function markPlayedQuestions(id,questions,store=localStorage){return mergePlayed(id,questions.map(q=>q.id),questions.map(importKey),store);}
export function markPlayedQuestion(id,q,store=localStorage){return markPlayedQuestions(id,[q],store);}
export function resetPlayed(id,store=localStorage){store.removeItem(playedKey(id));}
