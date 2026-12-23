// A short, isolated review build. Start directly at the showdown with 8 racers.
// These overrides are never shipped in the game or the Android assets.
Championship.open=()=>{};
Missions.hit=()=>{};
CG.load=key=>memStore[key]??null;
CG.save=(key,value)=>{memStore[key]=String(value);};
CG.save('rollout_coach',1);
CG.save('rollout_world','coast');
CG.save('rollout_quality','low');
CG.save('rollout_prog',JSON.stringify({xp:10000}));
const regularPick=renderWorldPick;
renderWorldPick=function(){
  regularPick();
  const [name,hint]=WorldObstacles.finals[G.world];
  $('worldIndex').textContent='BOSS TOUR  /  '+(WORLDS.indexOf(WORLD_BY[G.world])+1)+' OF '+WORLDS.length;
  $('wInfo').textContent=name+'  ·  '+hint;
  $('btnWorldPlay').textContent='Race '+name;
  $('btnWorldsBack').textContent='Menu';
  $('raceBest').hidden=true;
  $('heatList').setAttribute('aria-label','Driving tips');
  $('heatList').innerHTML='<li>Clear three passes. Beat seven rivals.</li><li>Follow the coins or risk the boost.</li><li>Drag to steer. Swipe up to jump.</li><li>Double-tap to dash.</li>';
};
startSolo=function(){
  Sfx.ensure();resetRun('solo');
  G.trackWorld=G.world;applyWorld(G.world);
  G.marbles=createMarbles([{slot:0,name:'You',skin:G.skin,isMe:true}]).slice(0,8);
  G.player=G.marbles[0];G.alive=G.marbles.slice();
  G.seed=12328;G.stage=3;pickRival();buildTags();beginStage();
  const first=G.track.machines.find(o=>o.boss);
  for(const [i,m] of G.racers.entries()){
    m.s=first.s-20-Math.floor(i/3)*1.5;
    m.d=[0,-1.6,1.6][i%3];m.y=G.track.get(m.s,{}).y;
  }
  G.run.gateIndex=G.track.machines.indexOf(first);
  camSnap=true;
};
const openTour=()=>{renderWorldPick();showScreen('scrWorlds');};
$('btnQuit').addEventListener('click',openTour);
$('btnMenu2').addEventListener('click',()=>setTimeout(openTour,100));
