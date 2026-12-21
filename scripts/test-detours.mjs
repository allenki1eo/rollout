// Real generator and fixed-step simulation, without WebGL.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read=file=>readFileSync(new URL('../'+file,import.meta.url),'utf8');
const src=read('index.html');
function extract(start,end){
  const a=src.indexOf(start),b=src.indexOf(end,a);
  assert(a>=0 && b>a);
  return src.slice(a,b);
}
const {track,worlds,step,G,dt,detours,stats}=vm.runInNewContext([
  read('world-obstacles.js'),read('hazards.js'),read('detours.js'),
  extract('const clamp =','const $ ='),extract('const WORLDS =','let curWorld'),
  extract('const DS =','/* ---------- Track meshes'),extract('const baseStats =','\n'),
  extract('const STEP =','\n'),extract('const GRAV =','/* =========================================================\n   Online multiplayer'),
  'const G={mode:"solo",state:"race"};',
  '({track:buildTrack,worlds:SOLO_ROUTES,step:stepMarble,G,dt:STEP,detours:Detours,stats:baseStats})'
].join('\n'));
const kinds=new Set();
let drives=0,fastClears=0;
for(const world of Object.keys(worlds)){
  for(const stage of [0,1,2,3]){
    assert(!track(917,stage,world).split);
    assert.equal(!!track(917,stage,world,true).split,stage%2===1);
  }
  for(const seed of [713,2234,304,5]){
    const tr=G.track=track(seed,0,world,true,true),o=tr.split;
    kinds.add(o.label);
    assert(tr.recoveries.some(r=>r.from<=o.s0 && r.at>o.s1 && tr.get(r.at,{}).floor));
    for(const side of [-1,1]){
      const d=2.1*side*o.side;
      for(const s of [o.s0,o.s1]){
        const a=tr.get(s,{}),b=tr.get(s,{},d,2);
        assert(b.floor && Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z)<1e-6);
      }
      for(const speed of [8,17,24]){
        const s=o.s0-1;
        const m={s,d,y:tr.get(s,{}).y,vs:speed,vd:0,vy:0,grounded:true,human:true,input:{accel:true,steer:0},
          stats:stats(),dashT:0,ghost:0,glow:0,fx:0,jumpBuf:0};
        G.simT=seed%5;G.racers=[m];
        for(let i=0;i<14/dt && m.s<o.s1+1 && !m.falling;i++){
          const z=m.s-o.s;
          if(side>0 && ['snowfall','frost'].includes(world) && z>-6 && z< -5.4 && m.grounded)m.jumpBuf=.1;
          if(z>9)m.input.steer=-Math.sign(d); // try to cross a separated rail
          step(m,dt);G.simT+=dt;
          assert([m.y,m.vs,m.vd,m.s,m.d].every(Number.isFinite));
          if(m.s>=o.s0 && m.s<=o.s1)assert(m.d*d>0);
          if(side<0)assert(!m.clipped && !m.launched && !m.express);
        }
        assert(m.s>o.s1 && !m.falling && !m.branch,[world,seed,side,speed,m.s-o.s]);
        if(side>0 && !m.clipped)fastClears++;
        drives++;
      }
    }
    for(const t of [.2,1.4,3.8]){
      const b=detours.obstacle(o,t);
      if(!b)continue;
      const m={s:o.s+b.z,d:b.x*o.side,y:b.y-.36};
      assert(detours.hit(o,m,t,.36,0));
      assert(!detours.hit(o,{...m,y:m.y+4},t,.36,0));
    }
  }
}
assert.equal(kinds.size,15);
console.log('PASS',drives,'runs through both lanes,',fastClears,'clean shortcut runs');
