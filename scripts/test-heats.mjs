// Exercise the shipped generator without a browser or a second set of course definitions.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const read = file=>readFileSync(new URL('../'+file,import.meta.url),'utf8');
const src=read('index.html');
function extract(a,b){
  const start=src.indexOf(a), end=src.indexOf(b,start);
  assert(start>=0 && end>start);
  return src.slice(start,end);
}
const {routes,track,rules,R,paddleHit,rotateZenHazards,obstacles}=vm.runInNewContext([
  read('mayhem.js'),read('hazards.js'),read('world-obstacles.js'),read('detours.js'),extract('const clamp =','const $ ='),extract('const WORLDS =','let curWorld'),
  extract('const DS =','/* ---------- Track meshes'),
  '({routes:SOLO_ROUTES,track:buildTrack,rules:RaceHazards,R,paddleHit,rotateZenHazards,obstacles:WorldObstacles})'
].join('\n'));

// Count what actually spawns, including the obstacles inside forks and launch lanes.
const families = {
  bridges:'bridges',pegs:'pegs',gaps:'jump',currents:'current',spinners:'spinner',sliders:'slider',
  bumpers:'bumper',honey:'surface',launch:'launch',forks:'fork'
};
let runs=0, comparisons=0;
const seen=new Set(), exclusive=new Map();
for (const [world,heats] of Object.entries(routes)){
  assert.equal(heats.length,4);
  const zen=track(771,0,world,true,true);
  assert(zen.loop>450 && zen.gaps.length && zen.bridges.length && !zen.gems.length);
  assert.deepEqual(new Set(zen.machines.map(o=>o.kind)),new Set(obstacles.worlds[world]));
  assert.equal(new Set(zen.hazards.map(o=>o.kind)).size,3);
  assert.equal(zen.machines.length,6);
  for(const [i,o] of zen.machines.slice(0,2).entries()){
    const copy=zen.machines[i+4];
    assert.deepEqual({...copy},{...o,s:o.s+zen.loop});
  }
  for(const o of [...zen.hazards,...zen.machines.slice(0,4),...zen.bridges,...zen.gaps,...zen.paddles||[]]){
    const s=o.s??o.s0;
    assert(zen.recoveries.some(exit=>s>=exit.from && s<exit.at));
  }
  for(const {at} of zen.recoveries){
    for(let s=at;s<at+12;s+=.5){
      const floor=zen.get(s,{});
      assert(floor.floor && !floor.bank && !floor.curv);
    }
  }
  const a=zen.get(zen.startS,{}), b=zen.get(zen.finishS,{});
  for(let ds=-8;ds<100;ds+=.5){
    const c=zen.get(zen.startS+ds,{}), d=zen.get(zen.finishS+ds,{});
    for(const key of ['x','y','z','h','hw','slope','bank']){
      assert(Math.abs((c[key]-a[key])-(d[key]-b[key]))<1e-6,world+' loop '+key);
    }
  }
  const bank=new Set();
  for(let lap=0;lap<6;lap++){
    const old=new Set(zen.hazards.map(o=>o.kind));
    rotateZenHazards(zen);
    for(const o of zen.hazards){
      assert(!old.has(o.kind) && zen.get(o.s,{}).floor);
      assert(zen.recoveries.some(exit=>o.s>=exit.from && o.s<exit.at-5));
      bank.add(o.kind);
    }
  }
  assert.equal(bank.size,7);
  let previous=new Set();
  for (const [heat,[name,recipe]] of heats.entries()){
    const current=new Set(), orders=new Set();
    if (recipe.split(' ').includes('narrow')) current.add('narrow');
    for(let i=0;i<32;i++){
      const seed=31662+i*997+heat*977;
      const tr=track(seed,heat,world,true);
      assert.equal(tr.route,name);
      orders.add(tr.features.join(' '));
      if(tr.features.includes('bridges')){
        assert.equal(tr.bridges.length,2);
        assert.equal(tr.bridges[0].side,-tr.bridges[1].side);
        for(const span of tr.bridges){
          assert.equal(Math.abs(span.side),1);
          assert(!tr.get((span.s0+span.s1)/2,{}).floor);
          assert(tr.get(span.s0-1,{}).floor && tr.get(span.s1+1,{}).floor);
        }
      }
      if(heat===2) assert(tr.finishS-tr.startS>330,name);
      if(heat===3) assert(tr.finishS-tr.startS>460,name);
      assert(tr.finishS>180 && tr.HW.every(w=>Number.isFinite(w)&&w>=1.65),name);
      for(const [list,family] of Object.entries(families)) if(tr[list].length) current.add(family);
      const classic=track(seed,heat,world,false);
      assert.equal(classic.hazards.length,0);
      assert(!classic.machines && !classic.banks && !classic.paddles);
      if(world==='coast'){
        assert(tr.Z.every((z,i)=>!i || z>tr.Z[i-1]),'Sea folds across the track');
        assert(tr.banks.some(b=>Math.abs(b)>.1) && tr.banks.every(b=>Math.abs(b)<=.29));
        assert.equal(tr.paddles.length,heat===0?1:heat===2?2:0);
        for(const o of tr.paddles){
          current.add('tidewheel');
          const m={s:o.s,y:tr.get(o.s,{}).y,d:o.side*1.5};
          assert(paddleHit(o,m,o.phase/o.speed));
          assert(!paddleHit(o,{...m,lastPaddle:o},o.phase/o.speed));
          for(let j=0;j<32;j++)assert(!paddleHit(o,{...m,d:-o.side},j*.1));
        }
      }
      const kind=obstacles.kindFor(world,heat);
      assert.equal(tr.machines.filter(o=>!o.challenge && !o.boss).length,heat<2?2:3);
      assert.equal(tr.machines.filter(o=>o.challenge).length,(heat+1)*(heat===3?4:3));
      assert(tr.machines.every((o,i,a)=>!i || o.s>a[i-1].s));
      assert.equal(tr.machines.filter(o=>o.boss===world).length,heat===3?3:0);
      if(exclusive.has(kind))assert.equal(exclusive.get(kind),world);
      exclusive.set(kind,world);
      current.add(kind);
      assert(orders.size && tr.features.includes(kind));
      for(const o of tr.machines){
        assert(o.boss===world && heat===3 || o.kind===kind || (o.challenge && o.kind===obstacles.challengeFor(world,heat)));
        assert(o.s>tr.startS+18 && o.s<tr.finishS-12 && tr.get(o.s,{}).floor);
        for(let j=0;j<32;j++){
          const t=j*.157;
          const safe=obstacles.steer([o],{s:o.s-6,vs:12},t-.5,0);
          const parts=obstacles.bodies(o,t);
          assert(parts.length && Math.abs(safe)+R<tr.get(o.s,{}).hw);
          for(const b of parts){
            assert(Object.values(b).every(Number.isFinite));
            assert(!obstacles.contact(b,safe*o.side,R,b.z,R),kind+' blocked');
            assert(!obstacles.contact(b,b.x,b.y+6,b.z,R));
            if(i===0 && b.h>.04){
              const m={s:o.s+b.z,d:b.x*o.side,y:b.y-R,vd:0,vs:14};
              assert.equal(obstacles.step([o],m,t,0,R,1/120),o.kind);
              assert.equal(obstacles.step([o],m,t,0,R,1/120),null);
              assert([m.vy,m.vd,m.vs].every(Number.isFinite));
            }
          }
        }
      }
      for(const o of tr.hazards){
        seen.add(o.kind);
        current.add(o.kind);
        const at=tr.get(o.s,{});
        assert(at.floor && o.s<tr.finishS);
        for(let j=0;j<24;j++){
          const p=rules.pose(o,j*.19);
          const safe=rules.steer([o],{s:o.s-5,vs:10},j*.19-.5,0);
          assert(Math.abs(safe)+R<at.hw && !rules.contact(o,p,safe,0,R),name+' blocked '+o.kind);
        }
      }
      runs++;
    }
    if(world!=='coast' || heat!==0)assert(orders.size>1,name+' never varies');
    const repeats=[...current].filter(id=>previous.has(id));
    assert.deepEqual(repeats,[],world+' / '+name+' repeats '+repeats);
    assert(current.size>=3,name);
    if(heat) comparisons++;
    previous=current;
  }
}
assert.equal(exclusive.size,30);
assert.equal(seen.size,7);
assert.equal(runs,60*32);
for(const kind of seen){
  const list=[];
  rules.section(kind,20,3.3,1,()=>0,()=>{},()=>{},list);
  const o=list[0], p=rules.pose(o,0);
  const marble={s:o.s-.1,d:kind==='shutters'?2.4:kind==='weave'?0:p.d,y:0,vs:14,vd:0,grounded:true};
  assert(rules.collide(list,marble,0,0,R),kind+' hit');
  assert(marble.vs<14 && !rules.collide(list,marble,0,0,R),kind+' duplicate hit');
  assert(!rules.collide(list,{...marble,y:2,lastHazard:null},0,0,R),kind+' clearance');
}
console.log('PASS',runs,'seeded tracks,',comparisons,'adjacent heat pairs, 30 world mechanisms, 7 shared, Coast paddle lifts and 15 Zen loops');

// New solo layouts use measured, shared poses at every speed and stage.
// Legacy seeds without the tour flag keep the old final-only layout above.
let gates=0;
for(const world of Object.keys(routes)){
  for(const heat of [0,1,2,3]){
    const tr=track(6622,heat,world,true,false,false,true,true);
    const chiefs=tr.machines.filter(o=>o.boss);
    assert.equal(chiefs.length,heat);
    for(const [round,o] of chiefs.entries()){
      assert.equal(o.boss,world);assert.equal(o.round,round);
      assert.equal(o.beats,heat);
      assert(o.s<tr.finishS-19 && tr.get(o.s,{}).floor);
      for(let k=0;k<96;k++){
        const t=k*.092;
        for(const body of obstacles.bodies(o,t)){
          assert(!obstacles.contact(body,obstacles.safe(o,t),R,body.z,R),world+' blocked bypass');
          assert(obstacles.contact(body,body.x,body.y,body.z,R));
        }
      }
      gates++;
    }
  }
}
assert.equal(gates,90);
console.log('PASS 90 championship encounters in 15 worlds, contact and bypass at 96 phases');
