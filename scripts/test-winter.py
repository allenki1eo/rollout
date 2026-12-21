"""Run against the local Node board on an empty test database. Requires Playwright."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright

url = os.getenv('BOARD_URL', 'http://127.0.0.1:8787/') + '?debug=1'
shots = Path(os.getenv('ROLLOUT_SHOTS', '/tmp/rollout-winter'))
shots.mkdir(exist_ok=True, parents=True)
errors = []
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROME_BIN'),
        args=['--enable-unsafe-swiftshader','--use-angle=swiftshader','--ignore-gpu-blocklist'])
    def open_game(w,h):
        p = browser.new_page(viewport=dict(width=w,height=h),is_mobile=True,has_touch=True)
        p.set_default_timeout(120000)
        p.on('pageerror',lambda e: (print(e.stack), errors.append(e.stack)))
        p.add_init_script("""localStorage.rollout_coach='1';localStorage.rollout_quality='low';""")
        if os.getenv('SPARSE_DRAW'):
            # Optional for slow software GL. Keep the physics clock and all input events intact.
            def sparse(route):
                res=route.fetch()
                html=res.text().replace('renderer.render(scene, camera);',
                    'if(!G.trial || G.trial.codes.length%40<2)renderer.render(scene, camera);')
                route.fulfill(response=res,body=html)
            p.route('**/*?debug=1',sparse)
        p.goto(url)
        p.tap('#btnWinter')
        return p

    for idx,(w,h) in enumerate([(360,740),(740,360)]):
        p=open_game(w,h)
        p.screenshot(path=shots/('pass%d.png'%idx))
        print('pass',idx,p.inner_text('#passTotal'))
        p.tap('#boardTab')
        p.tap('#winterGo')
        p.wait_for_function('__rollout.snap().trialTicks>12')
        if idx==0:
            p.touchscreen.tap(172,505)
            p.touchscreen.tap(172,505)
        print('running',idx,p.evaluate('__rollout.snap()'))
        p.wait_for_selector('#scrWinter.on',timeout=360000)
        print('finished',idx,p.inner_text('#trialLast'))
        p.tap('#submitRun')
        p.wait_for_function("document.getElementById('boardNote').textContent.includes('Verified')")
        assert p.locator('#timeList li').count()==idx+1
        print(p.inner_text('#timeList'))
        p.screenshot(path=shots/('times%d.png'%idx))
        p.reload()
        p.tap('#btnWinter')
        if p.evaluate('Winter.season(Winter.day())'):
            assert p.evaluate("JSON.parse(localStorage.rollout_festive).stars===10 && +localStorage.rollout_coins===40")
        p.tap('#boardTab')
        assert 'personal best' in p.inner_text('#trialBest').lower()
        if idx==0:
            p.tap('#winterGo')
            p.wait_for_function('__rollout.snap().trialTicks>20')
            p.tap('#btnPause')
            p.tap('#btnQuit')
        p.close()
    assert not errors, errors
    print('PASS two profiles and server-verified runs')
    browser.close()
