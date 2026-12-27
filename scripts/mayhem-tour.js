// Isolated review build. Pick a world and a section. No writes to the main save.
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
  $('worldIndex').textContent='MAYHEM  /  '+(WORLDS.indexOf(WORLD_BY[G.world])+1)+' OF '+WORLDS.length;
  $('wInfo').textContent='Pick a section. Tap once to use your power.';
  $('btnWorldPlay').textContent='Race full course';
  $('btnWorldsBack').textContent='Menu';
  $('raceBest').hidden=true;
  const list=$('heatList');
  list.setAttribute('aria-label','Try a section');
  list.replaceChildren();
  for(const [i,kind] of ['giant','shock','veil'].entries()){
    const li=document.createElement('li'),b=document.createElement('button');
    li.style.padding='0';
    b.style.cssText='display:flex;align-items:center;justify-content:space-between;width:100%;min-height:44px;color:white;background:transparent;border:none;cursor:pointer;font:inherit';
    b.textContent=Mayhem.zone(G.world,i,0,1,3.65,1).label;
    const label=document.createElement('small');
    label.textContent=POWERS[kind].label+'  ›';b.append(label);
    b.onclick=()=>trySection(i,kind);li.append(b);list.append(li);
  }
};
function trySection(type,kind){
  Sfx.ensure();resetRun('solo');
  G.trackWorld=G.world;applyWorld(G.world);
  G.marbles=createMarbles([{slot:0,name:'You',skin:G.skin,isMe:true}]).slice(0,8);
  G.player=G.marbles[0];G.alive=G.marbles.slice();
  G.seed=921;G.stage=1;pickRival();buildTags();beginStage();
  G.line=null;G.power=kind;renderPower();
  const o=G.track.events.find(z=>z.type===type);
  for(const [i,m] of G.racers.entries()){
    m.s=o.s0-12+Math.floor(i/3)*1.8;
    m.d=[0,-1.6,1.6][i%3];m.y=G.track.get(m.s,{}).y;m.vs=12;
  }
  G.run.gateIndex=G.track.machines.filter(z=>z.s<G.player.s).length;
  camSnap=true;
}
$('btnQuit').addEventListener('click',()=>{renderWorldPick();showScreen('scrWorlds');});
