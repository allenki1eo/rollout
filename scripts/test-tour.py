"""Local preview integration fixtures only. No shortcuts in the shipped game."""
import os, sys, tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright
out=Path(os.getenv('ROLLOUT_SHOTS','/tmp/tour-check'))
out.mkdir(exist_ok=True,parents=True)
html=Path(sys.argv[1]).read_text()
instrument="""window.series={
  info:()=>[G.player.mesh.quaternion.toArray(),G.rival.name,G.rival.driver,G.player.mood],
  reactions(){
    const p=G.player,copy={...p,mesh:{material:{}}};
    Object.assign(copy,{grounded:true,falling:false,done:false,stun:0,reactUntil:0,mood:''});
    const states=[];
    function check(){expression(copy);states.push(copy.mood);return copy.mesh.material.map;}
    copy.grounded=false;const air=check();
    copy.grounded=true;react(copy,'cheer',.5);const cheer=check();
    react(copy,'hit',.5);const hit=check();
    copy.done=true;check();
    if(new Set([air,cheer,hit]).size!==3)throw Error('missing expression');
    return states;
  },
  gold:n=>{
    for(const w of WORLDS.slice(0,n))G.stars[w.id]=3;
    const prizes=claimTour().map(s=>s.id);
    if(claimTour().length)throw Error('duplicate unlock');
    return prizes;
  },
  replay(){
    const first=G.player, second=G.rival;
    G.line.photo={first,second,margin:.27,elapsed:0,place:1,
      frames:[-6,-4,-2,0].map(d=>G.marbles.map(m=>m===first?d:d-.27))};
  },
  firstBoss(){
    G.stage=1;beginStage();
    const o=G.track.machines.find(o=>o.boss);
    const p=G.player;p.s=o.s-7;p.d=0;p.y=G.track.get(p.s,{}).y;camSnap=true;
    G.cd=100;
    return [o.boss,o.beats];
  }
};
"""
assert 'window.__rollout = {' in html
with tempfile.TemporaryDirectory() as td, sync_playwright() as pw:
    f=Path(td)/'game.html'
    f.write_text(html.replace('window.__rollout = {',instrument+'window.__rollout = {'))
    b=pw.chromium.launch(executable_path=os.getenv('CHROME_BIN'),args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
    p=b.new_page(viewport={'width':360,'height':740},is_mobile=True,has_touch=True)
    p.set_default_timeout(50000)
    errors=[]
    p.on('pageerror',lambda e:(print(e.stack),errors.append(e.stack)))
    p.on('console',lambda m:errors.append(m.text[:180]) if 'shader error' in m.text.lower() else None)
    p.add_init_script("""localStorage.rollout_coach='1';localStorage.rollout_quality='low';
      localStorage.rollout_world='coast';localStorage.rollout_prog=JSON.stringify({xp:3000,stars:{toy:3}});""")
    p.context.set_offline(True)
    p.goto(f.as_uri()+'?debug=1')
    p.tap('#btnProfile')
    assert p.inner_text('#tourProgress').lower().count('owned')==1
    p.locator('#tourRace').scroll_into_view_if_needed()
    p.screenshot(path=out/'cups.png')
    p.tap('#btnProfileBack')
    p.tap('#btnSkins');p.tap('[data-tab=awards]')
    p.tap('[data-skin=surge]');p.tap('#skinAct')
    assert p.evaluate("localStorage.rollout_skin==='surge'")
    p.screenshot(path=out/'garage.png')
    p.tap('#btnSkinsBack')
    p.tap('#btnCourse')
    p.screenshot(path=out/'course.png')
    p.tap('#btnWorldsBack')
    assert p.evaluate('series.gold(5)')==['flare']
    assert p.evaluate('series.gold(15)')==['halo']
    p.tap('#btnProfile')
    p.tap('#cups [data-world=coast]')
    p.tap('#tourRace')
    p.wait_for_function("__rollout.snap().state==='race'")
    state=p.evaluate('series.info()')
    print('Racing',state)
    assert state[1] in ('Flare','Halo')
    p.wait_for_function("q=>series.info()[0].some((x,i)=>Math.abs(x-q[i])>.18)",arg=state[0])
    assert p.evaluate('series.reactions()')==['air','cheer','hit','cheer']
    p.evaluate('series.replay()')
    p.wait_for_selector('#photoFinish:not([hidden])')
    p.wait_for_function("document.getElementById('photoGap').textContent.includes('27 cm')")
    p.screenshot(path=out/'finish.png')
    assert '27 cm' in p.text_content('#photoGap')
    p.tap('#photoFinish')
    p.wait_for_selector('#photoFinish',state='hidden')
    assert p.evaluate('series.firstBoss()')==['coast',1]
    p.wait_for_timeout(900)
    p.screenshot(path=out/'chief.png')
    assert not errors,errors
    print('PASS prior saves, one-time gold unlocks, equip, championship race, rival, rolling quaternion, staged close finish, first boss')
    b.close()
