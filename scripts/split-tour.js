// Local review build only. Never read or alter the player's profile.
CG.load=key=>memStore[key]??null;
CG.save=(key,value)=>{memStore[key]=String(value);};
CG.save('rollout_coach',1);
CG.save('rollout_world','pool');
CG.save('rollout_quality','low');
CG.save('rollout_prog',JSON.stringify({xp:10000}));
const renderNormalPick=renderWorldPick;
renderWorldPick=function(){
  renderNormalPick();
  const [label,hint]=Detours.designs[G.world];
  $('worldIndex').textContent='SHORTCUTS  /  '+(WORLDS.indexOf(WORLD_BY[G.world])+1)+' OF '+WORLDS.length;
  $('wInfo').textContent=label+'  ·  '+hint;
  $('btnWorldPlay').textContent='Try shortcut';
  $('btnWorldsBack').textContent='Menu';
  $('heatList').setAttribute('aria-label','Driving tips');
  $('heatList').innerHTML='<li>Follow the mint arrows for speed.</li><li>Take the wider bend for safety.</li><li>Drag to steer. Swipe up to jump.</li><li>Pause to switch worlds.</li>';
};
$('btnWorldPlay').removeEventListener('click',playSelected);
$('btnWorldPlay').addEventListener('click',()=>{
  startZen();
  const o=G.track.split,p=G.player;
  p.s=o.s0-20; p.d=o.side*1.85; p.y=G.track.get(p.s,{}).y;
  G.run.metres=G.track.startS-p.s;camSnap=true;
  toast(o.label+'  ·  '+o.hint);
});
$('btnQuit').addEventListener('click',()=>{renderWorldPick();showScreen('scrWorlds');});
