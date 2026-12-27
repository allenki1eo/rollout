// Run the live track, bot steering and fixed-step collision code without WebGL.
// Use a private random stream, no human catch-up and no between-heat perks.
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

const {RacePack,POWERS,orbLayout,R,routes,track,G,botThink,stepMarble,collideMarbles,baseStats,tuneBots,random,STEP,STAGES} =
  vm.runInNewContext([
    read('mayhem.js'),read('pack.js'),extract('const POWERS =','function renderPower'),extract('function orbLayout','function spawnOrb'),read('hazards.js'),read('world-obstacles.js'),read('detours.js'),extract('const clamp =','const $ ='),extract('const WORLDS =','let curWorld'),
    extract('const DS =','/* ---------- Track meshes'),extract('const baseStats =','\n'),
    extract('const STAGES =','\n'),extract('const STEP =','\n'),
    extract('function onFinish','function showThrough'),extract('const driverTypes=','function playerJuice'),
    extract('const GRAV =','/* =========================================================\n   Online multiplayer'),
    "const G={mode:'solo',state:'race'}; Math.random=mulberry32(56123);",
    '({RacePack,POWERS,orbLayout,R,routes:SOLO_ROUTES,track:buildTrack,G,botThink,stepMarble,collideMarbles,baseStats,tuneBots,random:Math.random,STEP,STAGES})'
  ].join('\n'));

// The same line at the same instant should only hit an unprotected marble.
{
  const tr=G.track=track(4242,0,'coast',true,false,false,true,true,true,true);
  G.simT=0; G.stage=0;
  const o=tr.machines[0], s=o.s-1.60;
  assert.equal(o.kind,'hurdles');
  for(const veil of [0,1]){
    const m={s,d:o.side,y:tr.get(s,{}).y,vs:15,vd:0,vy:0,grounded:true,input:{steer:0},human:true,
      stats:baseStats(),dashT:0,jumpBuf:0,glow:0,ghost:0,fx:0};
    RacePack.reset(m);
    m.veil=veil;
    stepMarble(m,STEP);
    assert.equal(m.lastMachine===o,!veil);
    if(veil)assert(m.vs>14.9);
  }
}
const used={},hits={};
function signal(m,event,kind){
  if(event==='use')used[kind]=(used[kind]||0)+1;
  if(event==='hit')hits[kind]=(hits[kind]||0)+1;
}
const cutTimes=[[],[],[],[]];
for(const world in routes) for(let heat=0;heat<4;heat++){
  const tr=G.track=track(5057+heat,heat,world,true,false,false,true,true,true,true);
  G.simT=0; G.stage=heat; G.finish=[]; G.q=STAGES[heat];
  G.racers=G.marbles=Array.from({length:heat ? STAGES[heat-1] : 30},(_,id)=>{
    const s=tr.startS-1.2-Math.floor(id/5)*1.25;
    return {
      id,s,d:id%5-2,y:tr.get(s,{}).y,vs:0,vd:0,vy:0,grounded:true,input:{},
      skill0:random(),stats:baseStats(),lane:random()*2-1,persona:random(),
      dashT:0,ghost:0,forkId:-1,jumpBuf:0,fx:0,glow:0,airLeft:0
    };
  });
  tuneBots();
  G.orbs=orbLayout(tr,heat);
  assert.equal(G.orbs.length,[10,10,12,14][heat]);
  for(const m of G.racers)RacePack.reset(m);
  while(G.simT<[160,160,210,270][heat] && G.finish.length<G.q){
    for(const m of G.racers) if(!m.stun)botThink(m);
    for(let i=0;i<2;i++){
      for(const m of G.racers){m.previousS=m.s;stepMarble(m,STEP);}
      RacePack.claim(G,R,()=>{});
      collideMarbles();
      G.simT+=STEP;
    }
    RacePack.tick(G,POWERS,signal,R);
  }
  assert.equal(G.finish.length,G.q,world+' / '+tr.route+' timed out');
  cutTimes[heat].push(G.simT);
}
console.log('PASS',cutTimes.flat().length,'fields. Mean simulation seconds to cut by heat',
  cutTimes.map(times=>(times.reduce((a,b)=>a+b)/times.length).toFixed(1)));

for(const kind of Object.keys(POWERS))assert(used[kind]>0,kind);
assert(hits.freeze>0 && hits.shatter>0);
console.log('Bot power uses',used,'hits',hits);
