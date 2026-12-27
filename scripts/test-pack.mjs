// Run the production solo pickup and targeting logic with a controlled clock.
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const pack=vm.runInNewContext(readFileSync(new URL('../pack.js',import.meta.url),'utf8')+'\nRacePack');
const specs={magnet:{secs:7},shield:{secs:12}};
function setup(kind){
  const racers=Array.from({length:5},(_,id)=>({
    id,s:50+id*2,y:0,d:0,vs:14,human:id===1,input:{},stats:{},grounded:true,dashT:4
  }));
  racers.forEach(pack.reset);
  const orb={s:50,d:0,y:.5,bit:1,claims:0,kind,taken:true};
  const g={mode:'solo',state:'race',simT:0,track:{finishS:200,gems:[]},racers,orbs:[orb]};
  const events=[];
  function tick(t){g.simT=t;pack.tick(g,specs,(m,event)=>events.push([m.id,event]),.4);}
  return {g,tick,events,orb,bot:racers[0],p:racers[1]};
}
for(const kind of ['freeze','shatter','chain','confusion']){
  const {g,tick,events,bot,p}=setup(kind);
  tick(0);
  assert(p.incoming && !p.stun && events[0][1]==='warn');
  tick(.9);
  assert(!p.stun);
  tick(1);
  assert.equal(p.stun,{freeze:1.2,shatter:2,chain:1.55,confusion:.95}[kind]);
  assert.equal(g.racers.filter(m=>m.stun).length,kind==='freeze'?3:1);
  p.stun=0;
  assert(!pack.targets(g,bot,kind).includes(p));
  tick(8);
  assert(pack.targets(g,bot,kind).includes(p));
  assert.equal(bot.usedPowers,1);
  for(const avoid of [{veil:1},{shield:1},{grounded:false},{s:82},{ghost:.4},{dodged:true}]){
    const {tick,p}=setup(kind);
    tick(0); Object.assign(p,avoid);
    if(avoid.dodged)p.dodged=p.incoming;
    tick(1);assert(!p.incoming && !p.stun && !p.shield);
  }
}
for(const mode of [{mode:'host'},{mode:'client'},{zen:true},{trial:true},{state:'perk'}]){
  const {g,tick,orb}=setup('nitro');
  Object.assign(g,mode); tick(0);assert.equal(orb.claims,0);
}
for(const mode of [{coaching:true},{track:{finishS:67}},{branch:true}]){
  const {g,tick,p,bot}=setup('shatter');
  if(mode.branch){p.branch=1;bot.branch=-1;}else Object.assign(g,mode);
  tick(0);assert(!p.incoming);
}
{
  const {g,tick,bot,orb}=setup('nitro');
  g.racers.forEach(m=>m.s=50);
  tick(0);tick(.1);assert.equal(orb.claims,3);assert.equal(bot.vs,21);
}
{
  const {g,tick,bot}=setup('magnet');
  g.track.gems.push({s:52,y:.4,d:1.5});
  tick(0);tick(.1);
  const won=[];
  for(let i=0;i<2;i++)pack.claim(g,.4,(m,index)=>won.push([m.id,index]));
  assert.equal(bot.dashT,3.68);assert(g.track.gems[0].taken);
  assert.deepEqual(won,[[0,0]]);
}
for(const reverse of [false,true]){
  const {g,p,bot}=setup('shield');
  g.mode='host';g.racers=reverse?[p,bot]:[bot,p];
  Object.assign(bot,{s:50.1,previousS:49});
  Object.assign(p,{s:50,previousS:49});
  g.track.gems=[{s:50,d:0,y:.4}];
  const won=[];
  pack.claim(g,.4,m=>won.push(m.id));
  pack.claim(g,.4,m=>won.push(m.id));
  assert.deepEqual(won,[0]);
  g.mode='client';g.track.gems[0].taken=false;
  pack.claim(g,.4,()=>assert.fail('client awarded a coin'));
}
{
  const {g,p}=setup('magnet');
  g.racers=[p];p.magnet=2;
  g.track.gems=[[-7,1],[0,-5],[0,6],[6,6]].map(([s,d])=>({s:s+p.s,d,y:.4}));
  const won=[];
  pack.claim(g,.4,(m,i)=>won.push(i));
  assert.deepEqual(won,[0,1,2]);
  assert(won.every(i=>g.track.gems[i].pull===p));
}
{
  const {bot,tick}=setup('shield');
  tick(0);assert(bot.shield);tick(12);assert(!bot.shield);
}
console.log('PASS rival pickups, attacks, warning, dodges, shield, immunity, magnet and mode boundaries');
