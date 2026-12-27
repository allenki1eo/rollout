import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');
const {M,P}=vm.runInNewContext(read('mayhem.js')+'\n'+read('pack.js')+'\n({M:Mayhem,P:RacePack})');
for(const side of [-1,1]){
  const b=M.zone('frost',0,100,side,3.65,1);
  for(const tile of b.tiles){
    const m={s:tile.s+2,d:side,grounded:true,vs:15};
    M.step(b,m,1,0,.4);
    assert(M.support(b,1.61,m.s,side));
    assert(!M.support(b,1.63,m.s,side));
    assert(M.support(b,1.63,m.s,-side));
    assert(M.support(b,4.56,m.s,side));
  }
  for(const world of ['coast','frost','foundry']){
    const o=M.zone(world,1,100,side,3.65,3);
    let contacts=0;
    for(let t=0;t<5;t+=.05)for(let i=0;i<M.count(o);i++){
      const d=M.debris(o,t,i),s=100+d.z;
      assert.equal(M.impact(o,t,s,-side*2.7,0,.4),-1);
      assert.equal(M.impact(o,t,s,side*d.x,4,.4),-1);
      if(d.h<=.07)continue;
      const m={s,d:d.x*side,vs:16,y:0,shield:1};
      assert.equal(M.step(o,m,t,0,.4),'block');
      assert.equal(m.shield,0);
      assert.equal(M.step(o,m,t,0,.4),undefined);
      m.stormHits=0;
      assert.equal(M.step(o,m,t,0,.4),'hit');
      assert(m.vs<16);contacts++;
    }
    assert(contacts>100);
  }
  const o=M.zone('coast',2,0,side,3.65,2);
  for(const z of [0,38,66,94,132]){
    const f=M.frame(o,z,.47);
    assert(Math.abs(f.ux*f.dx+f.uy*f.dy+f.uz*f.dz)<1e-6);
    if(z===66)assert.equal(f.uy,-1);
    if(z===38||z===94)assert(Math.abs(f.uy)<.6);
    assert.equal(M.frame(o,z,0,true).uy,1);
  }
}
const racers=Array.from({length:30},(_,id)=>({s:100-id,id,grounded:true,vs:20,d:1}));
const g={racers,finish:[],player:racers[0],stageT:9.99,nextCut:10,simT:0};
assert(!M.cut(g));
for(let i=29;i>=1;i--){
  g.stageT=g.nextCut;
  const result=M.cut(g);
  assert.equal(result.last.id,i);
  assert.equal(result.end,i===1);
}
const h={...g,racers,player:racers[29],stageT:10,nextCut:10};
assert(M.cut(h).end && h.player.place===30);
for(const m of racers){P.reset(m);m.out=false;}
racers[1].veil=2;
h.player=racers[0];h.player.human=true;
const targets=P.targets(h,h.player,'shock');
assert.equal(targets.length,4);
assert(!targets.includes(racers[1]));
assert(P.hit(h,targets[0],'shock',()=>{}));
assert.equal(targets[0].vs,12);
console.log('PASS collapse and return, safe lanes, hazards, inversion, 29 cuts and shockwave');
