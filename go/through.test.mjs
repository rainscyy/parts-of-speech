import test from 'node:test';
import assert from 'node:assert/strict';
import {createThroughWorld} from './through.js';

function move(world,p,limit=1400){
  world.setTarget(p.x,p.y);
  for(let i=0;i<limit&&!world.won&&Math.hypot(world.player.x-p.x,world.player.y-p.y)>1;i++)world.step(1/60);
}
for(const [width,height] of [[1442,716],[374,722],[740,740]]){
  test(`wall collision and traversable route at ${width} x ${height}`,()=>{
    const w=createThroughWorld(width,height),cols=width>height?[3,6,9]:[2,4];
    const start={...w.player};
    move(w,{x:width-20,y:start.y});
    assert(w.player.x<(cols[0]+.5)*w.cw,'far pointer input must not jump through the first wall');
    assert(w.blocked);assert(!w.won);
    move(w,start);
    for(let i=0;i<cols.length;i++){
      const gap=i%2===0?w.rows-2:1;
      move(w,{x:(cols[i]-.7)*w.cw,y:gap*w.ch});
      const beyond={x:(cols[i]+1.7)*w.cw,y:gap*w.ch};
      move(w,beyond);assert(Math.hypot(w.player.x-beyond.x,w.player.y-beyond.y)<2,'each gap must be traversable');
    }
    move(w,{x:w.goal.x,y:w.player.y});move(w,w.goal);
    assert(w.won,'the door must be reachable');
    assert(w.polygons().every(({poly})=>poly.length>=3),'cells must retain visible area');
  });
}
test('the nucleus remains round while its cell and soft neighbours change shape',()=>{
  const w=createThroughWorld(1200,800),r=w.radius;
  const before=JSON.stringify(w.polygons().at(-1).poly);
  move(w,{x:w.cw*2.1,y:w.ch*1.4});
  assert.notEqual(JSON.stringify(w.polygons().at(-1).poly),before);
  assert(w.sites.some(s=>!s.fixed&&Math.hypot(s.x-s.ox,s.y-s.oy)>1));
  assert(w.sites.filter(s=>s.fixed).every(s=>s.x===s.ox&&s.y===s.oy));
  assert.equal(w.radius,r);
});
