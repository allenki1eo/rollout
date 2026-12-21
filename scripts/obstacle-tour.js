// Browser review only. Inserted inside the game closure before boot by --tour.
// Keep this preview isolated from the player's actual coins, progress and ghost.
CG.load = key => memStore[key] ?? null;
CG.save = (key, value) => { memStore[key]=String(value); };
CG.save('rollout_coach',1);
CG.save('rollout_world','coast');
CG.save('rollout_quality','low');
CG.save('rollout_prog',JSON.stringify({xp:10000}));
const renderCourseList=renderWorldPick;
renderWorldPick=function(){
  renderCourseList();
  const id=G.world;
  $('worldIndex').textContent='OBSTACLE TOUR   /   '+String(WORLDS.indexOf(WORLD_BY[id])+1).padStart(2,'0')+' OF 15';
  $('wInfo').textContent='Choose an obstacle. Pause to switch worlds.';
  $('btnWorldPlay').textContent='Full race';
  $('btnWorldsBack').textContent='Menu';
  const list=$('heatList');
  list.setAttribute('aria-label','Try an obstacle');
  list.replaceChildren();
  WorldObstacles.worlds[id].forEach((kind,stage)=>{
    const [label,tip]=WorldObstacles.notes[kind];
    const row=document.createElement('li'),button=document.createElement('button');
    button.type='button';
    button.style.cssText='text-align:left;background:none;border:0;color:white;width:100%;padding:5px 0;font:inherit;cursor:pointer;line-height:1.28';
    button.innerHTML='<b style="color:var(--signal);font:var(--race);font-size:21px;text-transform:uppercase">'+esc(label)+'  ›</b><br>'+esc(tip);
    button.addEventListener('click',()=>tryObstacle(stage));
    row.append(button);list.append(row);
  });
};
function tryObstacle(stage){
  Sfx.ensure();resetRun('solo');
  G.trackWorld=G.world;applyWorld(G.world);
  G.marbles=createMarbles([{slot:0,name:'You',skin:G.skin,isMe:true}]);
  G.player=G.marbles[0];G.alive=G.marbles.slice(0,stage?22:30);
  G.seed=61407;G.stage=stage;pickRival();buildTags();beginStage();
  // Line up the whole field behind the first mechanism, on its approach straight.
  for(const [i,m] of G.racers.entries()){
    m.s=G.track.machines[0].s-12-Math.floor(i/5)*1.25;
    m.d=[0,-1,1,-2,2][i%5];
    m.y=G.track.get(m.s,{}).y;
  }
  camSnap=true;
}
$('btnQuit').addEventListener('click',()=>{renderWorldPick();showScreen('scrWorlds');});
