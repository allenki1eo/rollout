"""Offline phone browser checks. Run after building the single-file preview."""
from pathlib import Path
import os
import sys
from playwright.sync_api import sync_playwright

preview = Path(sys.argv[1]).resolve().as_uri() + '?debug=1'
shots = Path(os.getenv("ROLLOUT_SHOTS", "/tmp/rollout-tabletop"))
shots.mkdir(exist_ok=True, parents=True)

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROME_BIN"),
        args=['--enable-unsafe-swiftshader','--use-angle=swiftshader','--ignore-gpu-blocklist'])
    page = browser.new_page(viewport=dict(width=360,height=740),is_mobile=True,has_touch=True)
    page.set_default_timeout(120000)
    errors = []
    page.on('pageerror',lambda e: errors.append(e.stack))
    page.context.set_offline(True)
    page.add_init_script("""localStorage.rollout_coach='1';localStorage.rollout_world='pool';
        localStorage.rollout_quality='low';
        if(!localStorage.rollout_audio) localStorage.rollout_audio='{"sfx":0.65,"bells":false}';
        window.bellNotes=0;
        const tone=AudioContext.prototype.createOscillator;
        AudioContext.prototype.createOscillator=function(){
          window.bellNotes++;
          return tone.call(this);
        }""")
    page.goto(preview)
    page.tap('#btnSettings')
    page.evaluate('window.bellNotes=0')
    page.tap('#togBells')
    assert page.evaluate('bellNotes>=18 && __rollout.audio().bells')
    page.wait_for_function('JSON.parse(localStorage.rollout_audio).bells===true')
    page.reload()
    page.wait_for_selector('#scrMenu.on')
    assert page.evaluate('__rollout.audio().bells && __rollout.audio().sfx===.65')
    print('PASS bell synth and persisted audio settings')
    page.tap('#btnZen')
    page.wait_for_function('__rollout.snap().zen && __rollout.snap().metres>2')
    assert page.evaluate('__rollout.snap().racers===1 && !__rollout.orbs().length')
    assert not page.locator('#coinChip').is_visible()
    loop=page.evaluate('__rollout.snap().finish-12')
    for lap in range(1,4):
        page.evaluate('__rollout.warp(__rollout.snap().finish-1,0,15)')
        page.wait_for_function(f'__rollout.snap().metres>{loop*lap} && __rollout.snap().s<70')
    page.tap('#btnPause')
    before = page.evaluate('__rollout.snap().metres')
    page.wait_for_timeout(450)
    assert page.evaluate('__rollout.snap().metres') == before
    page.tap('#btnResume')
    page.wait_for_function(f'__rollout.snap().metres>{before}')
    page.screenshot(path=shots/'Pool-Zen.png')
    page.tap('#btnPause')
    page.tap('#btnQuit')
    print('PASS Zen x3 wraps, pause, resume, quit')
    page.set_viewport_size(dict(width=740,height=360))
    page.tap('#btnPlay')
    page.wait_for_function('__rollout.snap().state==="race" && __rollout.snap().mode==="solo" && !__rollout.snap().zen')
    assert not page.is_visible('#zenRecover')
    assert page.evaluate('__rollout.snap().racers===30 && __rollout.orbs().length===5')
    for kind in ['freeze','shatter']:
        page.evaluate("""k=>{let a=__rollout,o=a.orbs().find(v=>v.kind===k);a.warp(o.s,o.d,0)}""",kind)
        page.wait_for_function(f'__rollout.power().slot==="{kind}"')
        # Position in the pack, then use an actual single touch on the road.
        page.evaluate("""()=>{let a=__rollout,t=a.targets().sort((x,y)=>x.s-y.s)[14];a.warp(t.s-3,0,10)}""")
        page.touchscreen.tap(393,280)
        page.wait_for_function('!__rollout.power().slot && __rollout.targets().some(t=>t.stun>0)')
        hit = page.evaluate('__rollout.targets().filter(t=>t.stun>0)')
        assert len(hit)==(3 if kind=='freeze' else 1),hit
        assert all(t['broken']==(kind=='shatter') for t in hit)
        if kind=='freeze':
            page.screenshot(path=shots/'Pool-Freeze.png')
        page.wait_for_function('__rollout.targets().every(t=>!t.stun&&!t.broken)')
        assert page.evaluate('__rollout.snap().racers===30')
        print('PASS',kind,'touch activation and recovery')
    assert not errors,errors
    browser.close()
