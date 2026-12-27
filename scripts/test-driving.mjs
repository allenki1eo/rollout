// Drive the same fixed-step integration as the game at the obstacles. Probe
// ordinary approaches from the deck, not just points inside a hit volume.
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
const src=read('index.html');
function chunk(a,b){
  const start=src.indexOf(a),end=src.indexOf(b,start);
  assert(start>=0 && end>start);
  return src.slice(start,end);
}
const {W,G,track,stats,step,dt,awards}=vm.runInNewContext([
  read('world-obstacles.js'),read('hazards.js'),read('detours.js'),read('trophies.js'),
  chunk('const clamp =','const $ ='),chunk('const WORLDS =','let curWorld'),
  chunk('const DS =','/* ---------- Track meshes'),chunk('const baseStats =','\n'),
  chunk('const STEP =','\n'),chunk('const GRAV =','/* =========================================================\n   Online multiplayer'),
  "const G={mode:'solo',state:'race'};",
  '({W:WorldObstacles,G,track:buildTrack,stats:baseStats,step:stepMarble,dt:STEP,awards:Trophies})'
].join('\n'));
let passes=0;
const tested=new Set();
for(const world of Object.keys(W.worlds)){
  for(const heat of [0,1,3]){
    const tr=G.track=track(7401,heat,world,true);
    for(const o of tr.machines){
      const id=o.boss||o.kind;
      if(tested.has(id))continue;
      const drive=(lane,start,vs)=>{
        const s=o.s-5;
        const m={id:1,s,d:lane*o.side,y:tr.get(s,{}).y,vd:0,vs,vy:0,grounded:true,
          input:{steer:0},stats:stats(),ghost:0,dashT:0,jumpBuf:0,glow:0,human:true};
        G.racers=[m];
        for(let i=0;i<160 && m.s<o.s+4.5;i++){
          G.simT=start+i*dt;
          step(m,dt);
          if(m.lastMachine===o)return true;
        }
        return false;
      };
      let hits=0,clears=0;
      for(const v of [12,25])for(let k=0;k<8;k++){
        const t=k*Math.PI/4/o.speed;
        for(const lane of [-2.1,-1,0,1,2.1]){
          const hit=drive(lane,t,v);
          if(hit)hits++;else clears++;
          passes++;
        }
      }
      assert(hits>0 && clears>0,id+' must be possible to hit and to clear');
      tested.add(id);
    }
  }
}
assert.equal(tested.size,49);
const vent=W.bodies({kind:'flame',phase:-Math.PI/2,speed:1},0)[1];
assert(!W.contact(vent,vent.x,.36,vent.z,.36),'retracted vent should be harmless');
const run={},owned=[];
const gate={};
awards.noteGate(run,{},false);awards.noteGate(run,gate,true);awards.noteGate(run,gate,false);
assert.equal(run.clean,0);
for(let i=0;i<3;i++)awards.noteGate(run,{},false);
assert.equal(awards.unlock(run,12,owned)[0].id,'kito');
assert.equal(awards.unlock(run,12,owned).length,0);
console.log('PASS',passes,'driving approaches across',tested.size,'machines, retracted vents and clean lines');
