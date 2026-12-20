"""Drive Zen offline with touch. Position near specific hazards via the debug API."""
import os
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

shots = Path(os.getenv("ROLLOUT_SHOTS", "/tmp/rollout-zen"))
shots.mkdir(exist_ok=True, parents=True)
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=os.getenv('CHROME_BIN'),
        args=['--enable-unsafe-swiftshader','--use-angle=swiftshader','--ignore-gpu-blocklist'])
    page = b.new_page(viewport=dict(width=320,height=680),is_mobile=True,has_touch=True)
    page.set_default_timeout(45000)
    errors=[]
    page.on('pageerror',lambda e: (print(e.stack),errors.append(e.stack)))
    page.context.set_offline(True)
    page.add_init_script("""localStorage.rollout_coach='1';localStorage.rollout_world='coast';
                           localStorage.rollout_quality='low';""")
    page.goto(Path(sys.argv[1]).resolve().as_uri()+'?debug=1')
    page.tap('#btnZen')
    def snap():
        return page.evaluate('__rollout.snap()')
    def warp(s,d=0,vs=4):
        page.evaluate('a=>__rollout.warp(...a)', [s,d,vs])
    def wait(test):
        page.wait_for_function('()=>{const p=__rollout.snap();return '+test+'}')
    def shot(name):
        page.screenshot(path=shots/(name+'.png'))
    wait('p.zen && p.metres>1')
    start=snap()
    print('Zen',start)
    course=page.evaluate('__rollout.course()')
    assert start['racers']==1 and start['quality']=='low'
    assert page.is_visible('#zenRecover') and not page.is_visible('#coinChip')
    assert page.locator('#zenRecover').bounding_box()['height']>=44
    machines=page.evaluate('__rollout.machines()')
    machine=machines[0]
    warp(machine['s']-10)
    wait("document.querySelector('#approach').textContent.length>0")
    shot('First-turn')
    before=snap()
    page.tap('#zenRecover')
    wait('p.recoveries===1 && p.grounded')
    after=snap()
    assert after['s']>=course['recoveries'][0]['at']
    assert before['metres']<=after['metres']<before['metres']+12, (before,after)
    print('PASS tap to get clear, distance preserved',before['metres'],after['metres'])
    gap=course['gaps'][0]
    warp(gap['s0']+.5,0,2)
    wait('p.recoveries===2 && p.grounded')
    assert snap()['s']>gap['s1']
    print('PASS automatic gap recovery')
    wheel=course['paddles'][0]
    warp(wheel['s']-11,0,5)
    wait("document.querySelector('#approach').textContent.includes('Paddle')")
    shot('Paddle-lift')
    page.set_viewport_size(dict(width=740,height=340))
    warp(wheel['s']-10,0,4)
    wait('!__rollout.portrait()')
    shot('Coast-wide')
    bridge=course['bridges'][0]
    warp(bridge['s0']-9,-2*bridge['side'])
    page.tap('#btnPause')
    assert snap()['paused']
    shot('Zen-pause')
    page.tap('#btnUnstuck')
    wait('!p.paused && p.recoveries===3')
    assert snap()['s']>course['bridges'][1]['s1']
    print('PASS landscape pause recovery')
    kinds = 'Array.from(new Set(__rollout.hazards().map(h=>h.kind)))'
    previous=page.evaluate(kinds)
    seen=set(previous)
    for lap in range(1,4):
        warp(start['finish']-1,0,15)
        before=snap()
        wait('p.s<70')
        after=snap()
        assert after['metres']>=before['metres'] and after['coins']==start['coins']
        assert 'Finish' not in page.inner_text('#approach')
        assert page.evaluate('__rollout.machines()[2].side')==(-1)**lap*machines[2]['side']
        current=page.evaluate(kinds)
        assert len(current)==3 and not set(previous).intersection(current)
        seen.update(current)
        previous=current
    assert len(seen)==7
    page.tap('#btnPause')
    page.tap('#btnQuit')
    page.wait_for_selector('#scrMenu.on')
    assert not page.is_visible('#zenRecover')
    print('PASS 3 wraps, alternate sides, no coins, exit')
    assert not errors,errors
    b.close()
