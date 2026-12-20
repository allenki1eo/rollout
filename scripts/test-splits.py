"""Capture each express lane from a moving player's camera using a temporary offline build."""
import os
import sys
import tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright

shots=Path(os.environ.get('ROLLOUT_SHOTS','/tmp/rollout-splits'))
shots.mkdir(exist_ok=True, parents=True)
probe="""window.probeSplit=(id,z)=>{
  G.xp=10000;G.world=id;
  if(!G.zen)startZen();
  if(G.trackWorld!==id || G.seed!==61407){
    G.seed=61407;G.trackWorld=id;applyWorld(id);beginStage();
  }
  G.adPause=true;G.state='race';clearBanner();hudT=0;
  const o=G.track.split;
  G.simT=(Math.PI*4+.25-o.phase)/o.speed;
  const s=o.s+z,d=o.side*2.1;
  window.__rollout.warp(s,d,14);
  G.player.branch=z<-30?0:o.side;
  return [o.label,o.world,G.track.get(s,{},d,G.simT).floor,!!o.root];
};"""
html=Path(sys.argv[1]).read_text().replace('window.__rollout = {',probe+'window.__rollout = {')
with tempfile.TemporaryDirectory() as tmp,sync_playwright() as pw:
    path=Path(tmp)/'inspect.html'
    path.write_text(html)
    b=pw.chromium.launch(executable_path=os.getenv('CHROME_BIN'),
        args=['--enable-unsafe-swiftshader','--use-angle=swiftshader','--ignore-gpu-blocklist'])
    p=b.new_page(viewport=dict(width=390,height=780),is_mobile=True,has_touch=True)
    p.set_default_timeout(45000)
    errors=[]
    p.on('pageerror',lambda e:(print(e.stack),errors.append(e.stack)))
    p.on('console',lambda m:errors.append(m.text[:256]) if m.type=='error' else None)
    p.context.set_offline(True)
    p.add_init_script("localStorage.rollout_coach='1';localStorage.rollout_quality='low';")
    p.goto(path.as_uri()+'?debug=1')
    p.wait_for_function('window.__rollout')
    p.add_style_tag(content='#toast{display:none!important}')
    ids='pool coast desk toy rack snowfall observatory savanna candy frost neon copper rooftops zen foundry'
    for world in os.getenv('WORLDS',ids).split():
        views=[int(os.getenv('POSITION','-14'))]
        if world=='pool': views.extend([-39,-8])
        for z in views:
            data=p.evaluate('a=>probeSplit(...a)',[world,z])
            assert data[1:]==[world,True,True],data
            p.evaluate('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true))))')
            p.screenshot(path=shots/(world+str(z)+'.png'))
            assert not errors,errors
            print('PASS',world,data[0],z)
    b.close()
