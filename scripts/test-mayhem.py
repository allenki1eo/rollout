"""Playwright phone smoke test with staged elimination timings and one real touch per pickup."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from tempfile import TemporaryDirectory
import os,sys
with sync_playwright() as pw, TemporaryDirectory() as temp:
    b=pw.chromium.launch(executable_path=os.getenv("CHROME_BIN"),args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
    p=b.new_page(viewport=dict(width=320,height=640),is_mobile=True,has_touch=True)
    p.set_default_timeout(45000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(e.stack))
    p.context.set_offline(True)
    def load(file):
        # Show a few real frames on the software renderer. Keep the clocks and input intact.
        src=Path(file).read_text().replace('window.__rollout = {','window.game=G; window.__rollout = {')
        src=src.replace('renderer.render(scene, camera);','if(!window.draw||now-window.draw>430){window.draw=now;renderer.render(scene,camera);}')
        path=Path(temp)/Path(file).name
        path.write_text(src)
        p.goto(path.as_uri()+'?debug=1')
    def tap(selector):
        p.locator(selector).tap()
    try:
        load(sys.argv[1])
        p.wait_for_selector('#heatList button')
        p.screenshot(path=str(Path(temp)/'tour.png'))
        for i,kind in enumerate(['giant','shock','veil']):
            p.locator('#heatList button').nth(i).tap()
            p.wait_for_function("game.state==='race'")
            assert p.evaluate("game.power")==kind
            p.touchscreen.tap(182,413)
            p.wait_for_function('!game.power')
            assert p.evaluate('game.track.events.length===3')
            tap('#btnPause')
            tap('#btnQuit')
            print('Touch',kind)
        tap('#btnWorldsBack')
        for w,h in [(640,320),(320,640)]:
            p.set_viewport_size(dict(width=w,height=h))
            p.wait_for_timeout(450)
            p.screenshot(path='/tmp/may-menu-'+str(w)+'.png')
            for selector in ['#btnPlay','#btnZen','#btnSudden']:
                rect=p.locator(selector).bounding_box()
                assert rect['y']>=0 and rect['x']>=0 and rect['x']+rect['width']<=w+1 and rect['y']+rect['height']<=h+1,rect
        tap('#btnSudden')
        p.wait_for_function("game.state==='race'")
        assert p.evaluate('game.sudden && !game.line && game.racers.length===30')
        p.evaluate('game.player.s+=10;game.stageT=9.96')
        p.wait_for_function('game.racers.length===29')
        p.evaluate('game.player.s=1;game.stageT=13.96')
        p.wait_for_selector('#scrOut.on')
        assert p.evaluate('game.player.place===29 && game.run.awarded')
        assert p.locator('#btnWatch').is_hidden()
        tap('#btnAgain1')
        p.wait_for_function("game.state==='race'")
        assert p.evaluate('game.racers.length===30 && game.nextCut===10')
        p.evaluate('game.player.s+=10;game.racers=game.racers.slice(0,2);game.stageT=9.96')
        p.wait_for_selector('#scrOut.on')
        assert p.evaluate('game.player.place===1')
        tap('#btnMenu1')
        tap('#btnPlay')
        p.wait_for_function("game.state==='race'")
        assert p.evaluate('!game.sudden && game.racers.length===30 && game.q===22 && !!game.line')
        assert not errors,errors
        print('PASS two orientations, cut, elimination, retry, last survivor and return to knockout')
    finally:
        if errors: print(errors[:2])
        b.close()
