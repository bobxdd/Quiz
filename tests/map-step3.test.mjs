import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {normalizePoint,encodePoint,decodePoint,DEFAULT_MAP_VIEW,normalizeMapView,mapScreenPosition,mapWorldPosition,mapZoomAt,mapPanBy,mapViewCss} from '../docs/map-tools.mjs';
import {normalizedQuiz,validateQuestion,publicQuestion} from '../docs/core.mjs';
import {templateScene,renderScene} from '../docs/studio-model.mjs';
import {canBuzz} from '../docs/round-rules.mjs';
const docs=new URL('../docs/',import.meta.url);
const source=path=>readFileSync(new URL(path,docs),'utf8');
const mk=(props={})=>normalizedQuiz({questions:[{id:'map1',category:'Weltkarte',title:'Frage',type:'map',roundMode:'written',prompt:'Wo ist der Ort?',answer:'',scene:templateScene('map',{prompt:'Wo ist der Ort?'}),...props}]}).questions[0];
test('map needs explicit host pin, not default 50/50 or numbers from imported quiz',()=>{
 for(const props of [{},{mapTargetX:50,mapTargetY:50},{mapTargetX:72,mapTargetY:32},{mapTargetSet:false,mapTargetX:24,mapTargetY:65}]){
  assert.match(validateQuestion(mk(props)),/Zielpunkt/);
 }
 assert.equal(validateQuestion(mk({mapTargetSet:true,mapTargetX:72.342,mapTargetY:32.23})), '');
});
test('normalized target flag survives host save/import, but never leaks to guests before reveal',()=>{
 const q=mk({mapTargetSet:true,mapTargetX:62.345,mapTargetY:38.112});
 assert.equal(q.mapTargetSet,true);
 const before=publicQuestion(q,false,'',0,0);
 for(const field of ['mapTargetSet','mapTargetX','mapTargetY','answer'])assert.equal(Object.hasOwn(before,field),false,field);
 const after=publicQuestion(q,true,'',0,6);
 assert.deepEqual({x:after.mapTargetX,y:after.mapTargetY},{x:62.345,y:38.112});
 assert.equal(Object.hasOwn(after,'mapTargetSet'),false);
});
test('older map questions keep their coordinates and points in a pin-only round',()=>{
 const q=mk({roundMode:'buzzer',mapTargetSet:true,mapTargetX:81.234,mapTargetY:27.456,points:300,seconds:75,answerTolerance:100});
 assert.equal(q.roundMode,'written');
 assert.deepEqual([q.mapTargetX,q.mapTargetY,q.points,q.seconds,q.answerTolerance],[81.234,27.456,300,75,100]);
 const current=publicQuestion({...q,roundMode:'buzzer'});
 assert.equal(current.roundMode,'written');
 assert.equal(canBuzz({phase:'question',round:1,current:{...current,roundMode:'buzzer'}},{},'player','t1'),false);
 assert.equal(Object.hasOwn(current,'answerTolerance'),false);
});
test('map normalizes, encodes and decodes sub-kilometer precision without injection',()=>{
 for(const p of [{x:50.0002,y:22.56789},{x:0,y:0},{x:100,y:100}]){
  const normalized=normalizePoint(p);
  assert.deepEqual(decodePoint(encodePoint(p)),normalized);
 }
 for(const p of [{x:-.01,y:1},{x:1,y:101},{x:null,y:2},{x:'',y:5},null]){
  assert.equal(normalizePoint(p),null);
 }
 assert.equal(decodePoint('@map:50,50<img>'),null);
 assert.equal(decodePoint('@map:1e5,10'),null);
});
test('zoom is anchored beneath pointer; map point does not drift',()=>{
 let view={...DEFAULT_MAP_VIEW};
 const p={x:70,y:20};
 assert.deepEqual(mapWorldPosition(mapScreenPosition(p,view),view),p);
 view=mapZoomAt(view,5.75,{x:70,y:20});
 const screen=mapScreenPosition(p,view);
 assert.ok(Math.abs(screen.x-70)<.03,JSON.stringify(screen));
 assert.ok(Math.abs(screen.y-20)<.03,JSON.stringify(screen));
 assert.deepEqual(mapWorldPosition(screen,view),p);
 const shifted=mapPanBy(view,-20,8);
 const shiftedPoint=mapScreenPosition(p,shifted);
 assert.ok(Number.isFinite(shiftedPoint.x)&&Number.isFinite(shiftedPoint.y));
 assert.equal(mapWorldPosition(shiftedPoint,shifted)?.x,p.x);
});
test('zoom clamps to 1–32 and never exposes empty map edges',()=>{
 for(const raw of [{zoom:-20,x:-90,y:500},{zoom:100,x:500,y:-5},{zoom:NaN,x:NaN,y:NaN}]){
  const v=normalizeMapView(raw),c=mapViewCss(v);
  assert.ok(v.zoom>=1&&v.zoom<=32);
  assert.ok(v.x>=50/v.zoom&&v.x<=100-50/v.zoom);
  assert.ok(v.y>=50/v.zoom&&v.y<=100-50/v.zoom);
  assert.ok(c.left<=0.00001&&c.top<=0.00001);
  assert.ok(c.left+c.width>=100-.00001&&c.top+c.height>=100-.00001);
 }
});
test('map scene uses a proportional, detailed atlas with unlabelled capitals and hidden guest solution',()=>{
 const scene=templateScene('map',{prompt:'Wo?'});
 const edit=renderScene(scene,{editing:true,mapCanEdit:true,mapEditorPoint:{x:60,y:40}});
 assert.match(edit,/bq-map-viewport/);assert.match(edit,/data-map-choice="true"/);
 assert.match(edit,/dagger-pin\.svg/);assert.match(edit,/Zielpunkt gesetzt/);
 const guest=renderScene(scene,{mapCanPick:true,mapPin:{x:20,y:30}});
 assert.doesNotMatch(guest,/dagger-pin\.svg/);
 assert.doesNotMatch(guest,/mapTargetX|mapTargetSet/);
 const reveal=renderScene(scene,{revealed:true,mapSolution:{x:60,y:40}});
 assert.match(reveal,/dagger-pin\.svg/);
 const atlas=source('world-map.svg');
 assert.match(atlas,/viewBox="0 0 1000 500"/);
 assert.match(atlas,/id="countries"/);
 assert.equal((atlas.match(/<path d="M/g)||[]).length,258);
 const capitals=atlas.match(/id="capital-points" d="([^"]+)"/)[1];
 assert.equal((capitals.match(/M/g)||[]).length,201);
 assert.doesNotMatch(atlas,/<(?:title|text)\b/);
 assert.match(atlas,/preserveAspectRatio="xMidYMid meet"/);
 const colorLuma=hex=>{
  const values=hex.slice(1).match(/../g).map(v=>parseInt(v,16)/255);
  const [red,green,blue]=values.map(v=>v<=0.04045?v/12.92:((v+.055)/1.055)**2.4);
  return red*.2126+green*.7152+blue*.0722;
 };
 assert.ok((colorLuma('#b5bfbc')+.05)/(colorLuma('#4f6568')+.05)>3,'Country borders remain distinguishable');
 assert.ok((colorLuma('#b5bfbc')+.05)/(colorLuma('#203d49')+.05)>3,'Capital dots remain distinguishable');
 const view=source('map-viewport.mjs');
 assert.match(view,/pointercancel/);assert.match(view,/wheel/);
 assert.match(view,/mapZoomAt/);assert.match(view,/setPointerCapture/);
});
test('host editor point is mandatory, save and publication paths stay private',()=>{
 const editor=source('studio-editor.mjs'),app=source('app.mjs'),model=source('studio-model.mjs');
 assert.match(editor,/item\.mapTargetSet=true/);
 assert.match(editor,/data-se-action="map-clear"/);
 assert.match(editor,/mapCanEdit:item\.scene\.template==='map'/);
 assert.match(editor,/mapPrompt/);
 assert.match(app,/quizAudit\(quiz\)/);
 assert.match(model,/mapMarkup\(/);
 assert.match(source('sw.js'),/map-viewport\.mjs/);
 assert.match(source('sw.js'),/dagger-pin\.svg/);
});

test('Rift map survives save and public question projection without exposing the target',()=>{
 const q=mk({mapId:'rift',mapTargetSet:true,mapTargetX:37.29,mapTargetY:26.96,answerTolerance:150});
 assert.equal(q.mapId,'rift');
 assert.equal(q.answerTolerance,100);
 assert.equal(mk({mapId:'unrecognized'}).mapId,'world');
 const before=publicQuestion(q);
 assert.equal(before.mapId,'rift');
 assert.equal(before.mapTargetX,undefined);
 const markup=renderScene(before.scene,{mapId:before.mapId,mapCanPick:true});
 assert.match(markup,/summoners-rift\.webp/);
 assert.match(markup,/3840\/2552/);
 assert.doesNotMatch(markup,/world-map\.svg|is-solution/);
 const after=publicQuestion(q,true);
 assert.equal(after.mapTargetX,37.29);
});


test('optional reference photo survives save/export and is available from the beginning without disclosing the pin',()=>{
 const photo='data:image/png;base64,iVBORw0KGgo=';
 const scene=templateScene('map',{prompt:'Wo wurde das Bild aufgenommen?'});
 scene.elements.push({kind:'image',role:'map-reference',step:0,src:photo,alt:'Referenzfoto'});
 for(const mapId of ['rift','world']){
  const q=mk({scene,mapId,mapTargetSet:true,mapTargetX:37.29,mapTargetY:26.96});
  const restored=normalizedQuiz(JSON.parse(JSON.stringify({questions:[q]}))).questions[0];
  const before=publicQuestion(restored,false,'',0,0);
  assert.equal(before.scene.elements.find(el=>el.role==='map-reference').src,photo);
  assert.equal(before.mapTargetX,undefined);
  const html=renderScene(before.scene,{mapId,mapCanPick:true,mapPin:{x:20,y:30}});
  assert.match(html,/<details class="bq-map-reference" open>/);
  assert.match(html,/Referenzfoto/);assert.match(html,/Einblenden/);assert.match(html,/Ausblenden/);
  assert.ok(html.includes(photo));assert.match(html,/data-map-choice="true"/);assert.match(html,/is-self/);assert.doesNotMatch(html,/is-solution/);
  const after=publicQuestion(restored,true);
  assert.ok(renderScene(after.scene,{mapId,revealed:true,mapSolution:{x:after.mapTargetX,y:after.mapTargetY}}).includes(photo));
 }
 assert.doesNotMatch(renderScene(mk().scene),/bq-map-reference/);
 const hidden=structuredClone(scene);hidden.elements.at(-1).step=6;
 assert.doesNotMatch(renderScene(publicQuestion(mk({scene:hidden})).scene),/bq-map-reference/);
 const invalid=structuredClone(scene);invalid.elements.at(-1).src='javascript:alert(1)';
 assert.doesNotMatch(renderScene(mk({scene:invalid}).scene),/bq-map-reference/);
});
