"""Offline WebGL inspection at each machine. Debug positioning only in the temporary test copy."""
from pathlib import Path
import tempfile
import os
import sys
from playwright.sync_api import sync_playwright
shots=Path(os.environ.get('ROLLOUT_SHOTS','/tmp/rollout-machines'))
shots.mkdir(exist_ok=True,parents=True)
preview=Path(sys.argv[1]).read_text()
probe="""window.__inspectCourse=(id,stage,clock)=>{
  G.xp=10000;G.world=id;
  if(G.mode!=='solo')startSolo();
  G.seed=61407; G.stage=stage; G.trackWorld=id;
  G.alive=G.marbles.slice(0,[30,22,15,8][stage]);
  applyWorld(id);beginStage();
  G.adPause=true;G.state='race';G.simT=clock;clearBanner();
  const kind=stage===2?WorldObstacles.specials[id]:WorldObstacles.kindFor(id,stage);
  const o=G.track.machines.find(o=>o.kind===kind);
  window.__rollout.warp(o.s-7,0,9);
  return [o.kind,WorldObstacles.notes[o.kind][0],o.base.children.length];
};"""
preview=preview.replace('window.__rollout = {',probe+'window.__rollout = {')
with tempfile.TemporaryDirectory() as tmp,sync_playwright() as pw:
    path=Path(tmp)/'inspect.html'
    path.write_text(preview)
    b=pw.chromium.launch(executable_path=os.getenv('CHROME_BIN'),args=['--enable-unsafe-swiftshader','--use-angle=swiftshader','--ignore-gpu-blocklist'])
    p=b.new_page(viewport=dict(width=390,height=740),is_mobile=True,has_touch=True)
    p.set_default_timeout(60000)
    errors=[]
    p.on('pageerror',lambda e: (print(e.stack),errors.append(e.stack)))
    p.on('console',lambda m:errors.append(m.text[:256]) if m.type=='error' else None)
    p.context.set_offline(True)
    p.add_init_script("localStorage.rollout_coach='1';localStorage.rollout_quality='"+os.getenv('QUALITY','low')+"';")
    p.goto(path.as_uri()+'?debug=1')
    p.wait_for_function('window.__inspectCourse && window.__rollout')
    ids='coast toy desk pool savanna neon candy frost copper observatory rooftops zen foundry rack snowfall'
    kinds=set()
    for world in os.getenv('WORLDS',ids).split():
        for stage in map(int,os.getenv('HEATS','0 1 2').split()):
            info=p.evaluate('([w,s,t])=>window.__inspectCourse(w,s,t)',[world,stage,float(os.getenv('CLOCK','1.45'))])
            assert info[0] not in kinds and info[2]>1,info
            kinds.add(info[0])
            p.wait_for_function("label=>document.querySelector('#approach').textContent.includes(label)",arg=info[1])
            p.evaluate("Promise.all(document.getAnimations().filter(a=>a.playState==='running' && isFinite(a.effect.getTiming().iterations)).map(a=>a.finished.catch(()=>{})))")
            p.screenshot(path=shots/(world+'-'+info[0]+'.png'))
            print('rendered',world,info[0])
            assert not errors,errors
    print('PASS',len(kinds),'unique mechanisms')
    b.close()
