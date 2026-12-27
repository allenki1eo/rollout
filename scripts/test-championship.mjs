import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');
const {Championship:C,Detours:D}=vm.runInNewContext(
  read('championship.js')+'\n'+read('detours.js')+'\n({Championship,Detours})');
for(const world of Object.keys(D.designs))for(const side of [-1,1]){
  const o=D.create(world,100,side,1,3);
  o.sprint=true;
  const x=D.gate(o,1);
  for(const [clipped,offset] of [[false,0],[true,0],[false,1.1]]){
    const m={d:(x+offset)*side,s:116,y:0,vs:15,dashT:3,clipped};
    const won=!(clipped||offset);
    assert.equal(D.step(o,m,1,.36,0),won?'sprint':undefined);
    assert.equal(m.dashT,won?0:3);
    assert.equal(m.vs,won?22:15);
    assert.equal(D.step(o,m,1,.36,0),undefined);
  }
}
function race(reverse,slow,reduce=false){
  const player={id:0,s:1,y:0,d:1},bot={id:1,s:1,y:0,d:-1};
  const g={player,racers:[player,bot],finish:[],q:1,stage:0,trackWorld:'coast',
    track:{finishS:20,get:()=>({y:0})}};
  const run=g.line=C.begin(g,37,null);
  const finish=m=>{m.done=true;g.finish.push(m);};
  for(let i=0;i<slow;i++)C.resolve(g,finish,reduce);
  // Bot crosses at 75% of the step, player at 50%, even though bot travels farther.
  Object.assign(bot,{previousS:19.7,s:20.1});
  Object.assign(player,{previousS:19.95,s:20.05});
  for(const m of reverse?[bot,player]:[player,bot])C.cross(run,m,20);
  C.resolve(g,finish,reduce);
  assert.equal(g.finish[0],player);
  assert.equal(!!run.photo,!reduce);
  if(!reduce)assert(Math.abs(run.photo.margin-.1)<.00001);
}
race(true,24);
assert.equal(C.best('coast',0).ticks,25);
race(false,50);
assert.equal(C.best('coast',0).ticks,25);
race(false,23,true);
assert.equal(C.best('coast',0).ticks,24);
assert.equal(C.best('coast',0).data.length,9);
C.clear();
assert(!C.best('coast',0));
console.log('PASS 30 mirrored shortcut gates, reward once, clipped and missed gates, crossing order, margin, reduced motion, best-only ghost and reset');

// A photo can now occur mid-pack. Record exactly one pair and preserve the cut.
{
  const leader={id:0,done:true,s:22}, player={id:1,s:19,y:0,d:0},bot={id:2,s:19};
  const g={player,racers:[leader,player,bot],finish:[leader],q:3,stage:1,trackWorld:'coast',
    track:{tour:true,crafted:true,finishS:20,get:()=>({y:0})}};
  const run=g.line=C.begin(g,42,null);
  const finish=m=>{m.done=true;g.finish.push(m);};
  for(let k=0;k<18;k++)C.resolve(g,finish,false);
  Object.assign(bot,{previousS:19.95,s:20.15});
  Object.assign(player,{previousS:19.85,s:20.05});
  for(const m of [player,bot])C.cross(run,m,20);
  C.resolve(g,finish,false);
  assert.equal(run.photo.place,2);assert.equal(run.photo.first,bot);
  assert.equal(run.photo.second,player);assert.equal(run.photo.deciding,false);
  assert.deepEqual(g.finish,[leader,bot,player]);
  assert(Math.abs(run.photo.margin-.1)<1e-6);
  assert.equal(C.best('coast',1).tour,true);
  assert.equal(C.best('coast',1).crafted,true);
  console.log('PASS close mid-pack finish, tour ghost flag and unchanged qualification order');
}
