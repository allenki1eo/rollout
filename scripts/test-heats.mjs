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
const {routes,track,rules,R}=vm.runInNewContext([
  read('hazards.js'),extract('const clamp =','const $ ='),extract('const WORLDS =','let curWorld'),
  extract('const DS =','/* ---------- Track meshes'),
  '({routes:SOLO_ROUTES,track:buildTrack,rules:RaceHazards,R})'
].join('\n'));

// Count what actually spawns, including the obstacles inside forks and launch lanes.
const families = {
  bridges:'bridges',pegs:'pegs',gaps:'jump',currents:'current',spinners:'spinner',sliders:'slider',
  bumpers:'bumper',honey:'surface',launch:'launch',forks:'fork'
};
let runs=0, comparisons=0;
const seen=new Set();
for (const [world,heats] of Object.entries(routes)){
  assert.equal(heats.length,4);
  const zen=track(771,0,world,true,true);
  assert(zen.loop>0 && zen.F.every(Boolean) && !zen.hazards.length && !zen.gems.length);
  const a=zen.get(zen.startS,{}), b=zen.get(zen.finishS,{});
  for(let ds=-8;ds<100;ds+=.5){
    const c=zen.get(zen.startS+ds,{}), d=zen.get(zen.finishS+ds,{});
    for(const key of ['x','y','z','h','hw','slope']){
      assert(Math.abs((c[key]-a[key])-(d[key]-b[key]))<1e-6,world+' loop '+key);
    }
  }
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
      assert.equal(track(seed,heat,world,false).hazards.length,0);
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
console.log('PASS',runs,'seeded tracks,',comparisons,'adjacent heat pairs, all seven collision and clearance checks');
