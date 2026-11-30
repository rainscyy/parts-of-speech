import test from 'node:test';
import assert from 'node:assert/strict';
import {createPromptTimeline,interpret,defaultSteering,composeFragments} from './prompt-model.js';
const advance=(m,n)=>{for(let i=0;i<n;i++)m.tick(1/13);};

test('pause and rewind restore the complete visual and output state',()=>{
 const m=createPromptTimeline();m.submit('Flow like water');advance(m,50);
 const snapshot=structuredClone(m.frame);const cursor=m.cursor;
 advance(m,24);m.seek(cursor);assert.deepEqual(m.frame,snapshot);
 advance(m,20);assert.deepEqual(m.frame,snapshot);assert.equal(m.playing,false);
 m.toggle();advance(m,1);assert.equal(m.cursor,cursor+1);
});
test('a revised instruction forks at the cursor and preserves the old future',()=>{
 const m=createPromptTimeline();m.submit('A quiet path');advance(m,90);
 const original=structuredClone(m.branch);m.seek(40);
 m.submit('Go left and burst with colour');
 assert.equal(m.branch.parent,1);assert.equal(m.branch.forkAt,40);
 assert.deepEqual(m.branch.frames.slice(0,41),original.frames.slice(0,41));
 advance(m,60);assert.notDeepEqual(m.frame,original.frames[m.cursor]);
 m.choose(0);assert.equal(m.cursor,40);assert.equal(m.head,90);
 assert.deepEqual(m.branch.frames,original.frames);assert.equal(m.playing,false);
});
test('instructions select matching material and move in the requested direction',()=>{
 assert(interpret('向左，慢慢流动的水').tags.includes('water'));
 assert.equal(interpret('向左，慢慢流动的水').heading,Math.PI);
 const left=createPromptTimeline(),right=createPromptTimeline();
 left.submit('left water');right.submit('right water');advance(left,25);advance(right,25);
 assert(left.frame.x<right.frame.x);
 assert(left.frame.links.some(id=>id===0||id===1||id===13));
});
test('empty input is ignored and playback finishes without losing the ending',()=>{
 const m=createPromptTimeline();assert.equal(m.submit('  '),false);assert.equal(m.branches.length,0);
 m.submit('静静的水');advance(m,160);assert.equal(m.playing,false);
 assert.equal(m.cursor,132);assert(m.frame.text.length>20);
 const end=structuredClone(m.frame);m.seek(0);m.toggle();advance(m,160);assert.deepEqual(m.frame,end);
});

test('tone, pace, surprise and a held phrase change the actual continuation',()=>{
 const base=defaultSteering(),normal=composeFragments('water',base,0);
 const wild=structuredClone(base);wild.tone={value:1,strength:1};
 assert.notEqual(composeFragments('water',wild,0).text,normal.text);
 const slow=structuredClone(base);slow.pace={value:0,strength:1};
 const fast=structuredClone(base);fast.pace={value:1,strength:1};
 assert(composeFragments('water',slow,0).text.length>composeFragments('water',fast,0).text.length);
 const random=structuredClone(base);random.surprise={value:1,strength:1};
 assert.notDeepEqual(composeFragments('water',random,0).sources,normal.sources);
 const held=structuredClone(base);held.lock='the quiet door';
 assert(composeFragments('water',held,0).text.includes('Around “the quiet door”'));
});
