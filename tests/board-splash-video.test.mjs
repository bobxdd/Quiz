import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizedQuiz,publicQuestion,isVideoData,splashStageZoom} from '../docs/core.mjs';
import {templateScene,reconcileQuestion} from '../docs/studio-model.mjs';
import {buzzerCoverActive} from '../docs/round-rules.mjs';
const image='data:image/png;base64,AAAA',crop='data:image/jpeg;base64,BBBB',video='data:video/mp4;base64,AAAA';
test('splash editor keeps original image private and supports five increasing reveal stages',()=>{let q={id:'splash',type:'splash',image,zoom:6,answer:'Champion',prompt:'Which champion?'};q.scene=templateScene('splash',q);reconcileQuestion(q);assert.equal(q.type,'splash');assert.equal(q.image,image);const pub=publicQuestion(q,false,crop);assert.equal(pub.image,crop);assert.equal(pub.scene,undefined);assert.equal(JSON.stringify(pub).includes(image),false);assert.equal(publicQuestion(q,true,image).image,image);assert.ok([0,1,2,3].every(i=>splashStageZoom(6,i)>splashStageZoom(6,i+1)));});
test('video is preserved in quiz and public question, only bounded MP4/WebM data accepted',()=>{assert.equal(isVideoData(video),true);assert.equal(isVideoData('javascript:alert(1)'),false);assert.equal(isVideoData('data:video/mp4;base64,'+'A'.repeat(1600200)),false);const q=normalizedQuiz({questions:[{id:'video1',type:'text',prompt:'Clip?',answer:'Answer',video}]}).questions[0];assert.equal(q.video,video);assert.equal(publicQuestion(q).video,video);assert.equal(publicQuestion(q).answer,undefined);});
test('splash question keeps clue visible during buzzer judgement',()=>{const state={phase:'question',round:1,current:{type:'splash',roundMode:'buzzer'}};assert.equal(buzzerCoverActive(state,{'1':{uid:'p'}}),false);});
