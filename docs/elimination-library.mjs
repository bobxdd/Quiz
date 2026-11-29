// Independent question-library data model. No board-quiz data access.
export const KEY='bq-elimination-library-v2';
const trim=(v,n)=>typeof v==='string'?v.trim().slice(0,n):'';
export function normalizeQuestion(q){
 const prompt=trim(q?.prompt,1000),solution=trim(q?.solution,1000);
 if(!prompt||!solution)throw Error('Frage und Lösung erforderlich.');
 const image=typeof q.image==='string'&&/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(q.image)&&q.image.length<=180000?q.image:'';
 return {id:typeof q.id==='string'&&/^[a-zA-Z0-9_-]{8,80}$/.test(q.id)?q.id:crypto.randomUUID(),prompt,solution,category:trim(q.category,60)||'Allgemein',difficulty:['leicht','mittel','schwer'].includes(q.difficulty)?q.difficulty:'mittel',notes:trim(q.notes,1000),image};
}
export function normalizeLibrary(data){
 if(!Array.isArray(data)||data.length>2000)throw Error('Ungültiger Fragenpool (maximal 2000 Fragen).');
 const ids=new Set();return data.map(q=>{const x=normalizeQuestion(q);if(ids.has(x.id))throw Error('Doppelte Fragen-ID.');ids.add(x.id);return x});
}
export function legacy(text){return String(text||'').split('\n').map(line=>line.split('|')).filter(p=>p.length>=2&&p[0].trim()&&p.slice(1).join('|').trim()).map(p=>normalizeQuestion({prompt:p[0],solution:p.slice(1).join('|')}))}
export function loadLibrary(store=localStorage){const raw=store.getItem(KEY);if(raw!==null)return normalizeLibrary(JSON.parse(raw));const list=legacy(store.getItem('bq-elimination-bank-v1'));if(list.length)saveLibrary(list,store);return list}
export function saveLibrary(list,store=localStorage){const normalized=normalizeLibrary(list);store.setItem(KEY,JSON.stringify(normalized));return normalized}
export function filterQuestions(list,{query='',category='',difficulty='',used=[]}={}){const q=query.trim().toLocaleLowerCase('de'),u=new Set(used);return list.filter(x=>!u.has(x.id)&&(!category||x.category===category)&&(!difficulty||x.difficulty===difficulty)&&(!q||[x.prompt,x.solution,x.category].some(v=>v.toLocaleLowerCase('de').includes(q))))}
export function parseImport(text){const v=JSON.parse(text);return normalizeLibrary(Array.isArray(v)?v:v?.questions)}
