"""Phone-sized offline check using a staged finish on an isolated browser profile."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import tempfile,sys,os
html=Path(sys.argv[1]).read_text()
probe="""window.game=G;window.testFinish=(final)=>{
  G.seed=9843;
  if(final){G.alive=G.marbles.slice(0,8);G.stage=3;}
  beginStage();
  G.state='race';
  const p=G.player,a=G.racers[1],s=G.track.finishS-11;
  if(!final) __rollout.armCut();
  for(const [i,m] of [p,final?a:G.racers.at(-1)].entries()){
    Object.assign(m,{s:s-i*.33,d:i?1:-1,vs:16,vd:0,y:G.track.get(s-i*.33,{}).y,ghost:0});
  }
  camSnap=true;
};
window.quick=()=>{for(let k=0;k<50 && !G.line.photo && G.state==='race';k++)update(.035)};
window.recorded=()=>Championship.best('coast',0)?.seed;
window.restore=()=>{startSolo();testFinish(false);quick()};
window.wipe=resetProgress;
"""
html=html.replace("window.__rollout = {",probe+"window.__rollout = {")
out=Path(os.getenv('ROLLOUT_SHOTS','/tmp/championship'))
out.mkdir(exist_ok=True,parents=True)
with tempfile.TemporaryDirectory() as td, sync_playwright() as pw:
    f=Path(td)/'game.html'
    f.write_text(html)
    b=pw.chromium.launch(executable_path=os.getenv('CHROME_BIN'),args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
    p=b.new_page(viewport={'width':320,'height':568},is_mobile=True,has_touch=True)
    p.set_default_timeout(45000)
    errs=[]
    p.on('pageerror',lambda e:(print(e.stack),errs.append(e.stack)))
    p.add_init_script("localStorage.rollout_coach='1';localStorage.rollout_quality='low';localStorage.rollout_world='coast'")
    p.context.set_offline(True)
    p.goto(f.as_uri()+'?debug=1')
    p.wait_for_selector('#scrMenu.on')
    p.evaluate('restore()')
    p.wait_for_function('recorded()===9843')
    assert p.evaluate('game.stars.coast===1')
    p.reload()
    p.wait_for_selector('#scrMenu.on')
    p.wait_for_function('recorded()===9843')
    p.tap('#btnCourse')
    p.tap('#bestToggle')
    p.screenshot(path=out/'ghost-pick.png')
    assert p.is_checked('#bestToggle')
    p.tap('#btnWorldPlay')
    assert p.evaluate("game.line.seed===9843 && !!game.line.mesh && game.racers.length===30 && game.line.record.data[0]===Math.round(game.player.s*20)")
    print('PASS exact course, starting grid, 30 racers, ghost after reload')
    p.evaluate("testFinish(true);quick()")
    p.wait_for_selector('#photoFinish:visible')
    p.evaluate('game.line.photo.elapsed=1.32')
    p.screenshot(path=out/'close.png')
    print(p.evaluate('[game.player.place,game.line.photo.margin,game.line.photo.frames.length]'))
    p.evaluate('game.line.photo.elapsed=.1')
    p.tap('#photoFinish',timeout=1800)
    assert p.evaluate('game.line.photo.elapsed===3')
    p.evaluate('game.timers.slice().forEach(t=>t.t=.01)')
    p.wait_for_selector('#scrResult.on')
    assert 'Gold cup' in p.inner_text('#resText')
    p.screenshot(path=out/'result.png')
    p.reload()
    p.wait_for_selector('#scrMenu.on')
    assert p.evaluate('game.stars.coast===3')
    p.tap('#btnProfile')
    p.wait_for_selector('#scrProfile.on')
    p.locator('#cups [data-level="3"]').tap(timeout=4500)
    p.screenshot(path=out/'cups.png')
    assert 'Coral Coast' in p.inner_text('#cupNote') and p.locator('#cups button').count()==15
    p.tap('#btnProfileBack')
    p.set_viewport_size(dict(width=740,height=360))
    p.tap('#btnCourse')
    p.screenshot(path=out/'wide.png')
    p.evaluate('wipe()')
    assert not p.evaluate('recorded()')
    p.reload()
    p.wait_for_selector('#scrMenu.on')
    p.tap('#btnCourse')
    assert not p.is_visible('#raceBest')
    assert not errs,errs
    print('PASS replay, trophy, landscape, reset after reload')
    b.close()
