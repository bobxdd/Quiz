import {questionKey} from './elimination-rules.mjs';
// Snapshot-based undo/redo, private to the host. Failed actions are atomic.
// Questions are immutable; share their references across checkpoints instead of
// repeatedly cloning large media payloads. Mutable state stays independent.
const copy=s=>({...s,players:s.players.map(p=>({...p,answers:[...p.answers]})),order:[...s.order],finalQuestions:[...(s.finalQuestions||[])],used:[...s.used],usedPrompts:[...s.usedPrompts],deck:[...s.deck],history:s.history.map(h=>({...h})),clock:s.clock?{...s.clock}:null,estimate:s.estimate?{...s.estimate,ids:[...s.estimate.ids],guesses:{...s.estimate.guesses}}:null,estimateResult:s.estimateResult?JSON.parse(JSON.stringify(s.estimateResult)):null,review:s.review?{...s.review}:null,result:s.result?JSON.parse(JSON.stringify(s.result)):null});
// Exposure is irreversible: undo restores scoring, not knowledge of a question.
function restore(entry,current){const next=copy(entry);next.used=[...new Set([...current.used,...next.used])];next.usedPrompts=[...new Set([...current.usedPrompts,...next.usedPrompts])];const ids=new Set(next.used),keys=new Set(next.usedPrompts);next.deck=next.deck.filter(q=>!ids.has(q.id)&&!keys.has(questionKey(q)));return next;}
export function createLedger(limit=400){let past=[],future=[];return {
 run(state,label,fn){const before=copy(state);try{fn(state)}catch(e){for(const k of Object.keys(state))delete state[k];Object.assign(state,before);throw e}past.push({label,state:before});if(past.length>limit)past.shift();future=[];return state},
 undo(state){if(!past.length)throw Error('Nichts rückgängig zu machen');const entry=past.pop();future.push({label:entry.label,state:copy(state)});return restore(entry.state,state)},
 redo(state){if(!future.length)throw Error('Nichts zu wiederholen');const entry=future.pop();past.push({label:entry.label,state:copy(state)});return restore(entry.state,state)},
 get undoLabel(){return past.at(-1)?.label||''},get redoLabel(){return future.at(-1)?.label||''},get labels(){return past.map(x=>x.label)},clear(){past=[];future=[]}
}}
