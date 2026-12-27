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
const {album,orbLayout,routes,track,rules,R,paddleHit,rotateZenHazards,obstacles}=vm.runInNewContext([
  read('mayhem.js'),read('hazards.js'),read('world-obstacles.js'),read('detours.js'),extract('const clamp =','const $ ='),extract('const WORLDS =','let curWorld'),
  extract('const DS =','/* ---------- Track meshes'),
  read('album.js'),extract('function orbLayout','function spawnOrb'),
  '({album:RaceAlbum,orbLayout,routes:SOLO_ROUTES,track:buildTrack,rules:RaceHazards,R,paddleHit,rotateZenHazards,obstacles:WorldObstacles})'
].join('\n'));

assert.equal(new Set(Object.values(obstacles.profiles).map(p=>JSON.stringify(p))).size,Object.keys(routes).length);
const data=album.fresh();
assert.equal(album.gift(data,'2026-12-26',2),0);
assert.equal(album.gift(data,'2026-12-26',3),100);
assert.equal(album.gift(data,'2026-12-26',3),0);
assert.equal(album.gift(data,'2026-12-27',3),100);
const seen=new Set();
let cases=0;
for(const id of Object.keys(routes)){
  const special=obstacles.specials[id];
  assert(special && !seen.has(special) && obstacles.notes[special]);
  seen.add(special);
  for(const heat of [0,1,2,3]){
    const build=(seed,crafted)=>track(seed,heat,id,true,false,false,true,true,crafted,crafted);
    assert(!build(42,false).machines.some(o=>o.kind===special),'legacy ghost changed');
    for(const seed of [42,139,4242]){
      const tr=build(seed,true);
      const line=tr.machines.filter(o=>o.featured);
      assert.equal(line.map(o=>o.kind).join(),obstacles.opening(id,heat).join());
      for(const o of line.filter(o=>o.kind===obstacles.lead[id]||o.kind==='paper')){
        let hit=false;
        for(let j=0;j<96;j++){
          const t=j*2*Math.PI/(96*o.speed);
          for(const b of obstacles.bodies(o,t)){
            assert(!obstacles.contact(b,obstacles.safe(o,t),R,b.z,R),o.kind+' bypass blocked');
            const m={s:o.s+b.z,d:b.x*o.side,y:0,vs:15,vd:0,vy:0,grounded:true};
            if(obstacles.step([o],m,t,0,R,1/120)===o.kind){
              assert(m.vs<15 || m.vy>0);
              if(o.kind==='glue')assert(m.glued>1 && !m.vs);
              hit=true;
            }
          }
        }
        assert(hit,o.kind+' has no contact at road level');
      }
      if(id==='pool' && heat===3){
        const finale=tr.machines.find(o=>o.breakShot);
        assert(finale);
        for(let j=0;j<120;j++){
          const t=j/20,b=obstacles.bodies(finale,t);
          assert.equal(b.filter(x=>x.r).length,6);
          assert(b[6].shaft);
          for(const shape of b)assert(!obstacles.contact(shape,obstacles.safe(finale,t),R,shape.z,R));
        }
      }
      const orbs=orbLayout(tr,heat), pieces=album.layout(tr,orbs);
      assert.equal(orbs.length,[10,10,12,14][heat]);
      assert.equal(pieces.length,4,id+' '+heat+' '+seed);
      for(const p of pieces)assert(tr.get(p.s,{}).floor && orbs.every(o=>Math.abs(o.s-p.s)>=8) &&
        ![...tr.currents,...tr.honey,...tr.pads].some(o=>p.s>o.s0-7 && p.s<o.s1+7));
      if(id==='toy')assert(tr.machines.some(o=>o.kind==='roadster'));
      const gates=tr.machines.filter(o=>o.challenge);
      assert.equal(tr.machines.filter(o=>o.boss===id).length,[0,1,2,3][heat]);
      const count=heat===3?4:3;
      assert.equal(gates.length,(heat+1)*count);
      for(let j=0;j<gates.length;j+=count){
        const run=gates.slice(j,j+count);
        assert.equal(new Set(run.map(o=>o.kind)).size,count);
        assert(run.some(o=>o.kind===special));
        assert.equal(new Set(run.map(o=>o.side)).size,2);
        for(let i=1;i<count;i++)assert(run[i].s-run[i-1].s>=22);
      }
      if(id==='coast' && !heat){
        const first=tr.machines[0];
        assert.equal(first.kind,'hurdles');
        assert(first.s-tr.startS<100 && tr.machines[1].s-first.s>40);
        assert.equal(gates[0].kind,'hurdles');
        assert(gates[1].s-gates[0].s>=40);
      }
      for(const o of tr.machines.filter(o=>o.kind===special)){
        let hit=false;
        for(let i=0;i<60;i++){
          const t=i*2*Math.PI/(60*o.speed);
          for(const b of obstacles.bodies(o,t)){
            assert(Number.isFinite(b.x+b.y+b.z+b.a+b.w+b.h+b.l) && Math.min(b.w,b.h,b.l)>0);
            assert(!obstacles.contact(b,obstacles.safe(o,t),R,b.z,R),special+' bypass blocked');
            const m={s:o.s+b.z,d:b.x*o.side,y:0,vs:15,vd:0,vy:0,grounded:true};
            if(obstacles.step([o],m,t,0,R,1/120)===special){
              assert(!m.grounded && m.vs<15);
              hit=true;
            }
          }
        }
        assert(hit,special+' has no contact at road level');
      }
      cases++;
    }
  }
  const zen=track(42,0,id,true,true,false,true,false,true);
  assert(zen.machines.some(o=>o.kind===special),id+' Zen missing special');
  assert(!track(42,0,id,true,false,true).machines.some(o=>o.kind===special));
}
console.log('PASS',cases,'solo layouts,',seen.size,'world mechanisms, bypasses, contacts and Zen.');
