"""Smoke-test the optional offline split tour with touch input."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os
import sys

shots=Path(os.getenv("ROLLOUT_SHOTS","/tmp/rollout-tour"))
shots.mkdir(exist_ok=True, parents=True)
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROME_BIN'),
        args=['--enable-unsafe-swiftshader','--use-angle=swiftshader','--ignore-gpu-blocklist'])
    p=browser.new_page(viewport=dict(width=360,height=740),is_mobile=True,has_touch=True)
    p.set_default_timeout(45000)
    errors=[]
    p.on('pageerror',lambda e:(print(e.stack),errors.append(e.stack)))
    p.context.set_offline(True)
    p.add_init_script("localStorage.rollout_coins='357';localStorage.rollout_world='neon'")
    p.goto(Path(sys.argv[1]).resolve().as_uri()+'?debug=1')
    p.wait_for_selector('#scrWorlds.on')
    p.screenshot(path=shots/'Worlds.png')
    assert p.inner_text('#wName').lower()=='pool hall'
    p.tap('#btnWorldPlay')
    p.wait_for_function('__rollout.snap().zen && __rollout.split().branch===__rollout.split().side')
    print('PASS entered pool return with touch')
    p.wait_for_function('__rollout.snap().s>__rollout.split().s-17')
    p.screenshot(path=shots/'Return.png')
    before=p.evaluate('__rollout.snap().metres')
    p.tap('#zenRecover')
    p.wait_for_function('__rollout.snap().recoveries===1')
    assert p.evaluate('__rollout.snap().s>__rollout.split().s+30')
    assert before<=p.evaluate('__rollout.snap().metres')<before+14
    p.tap('#btnPause')
    p.tap('#btnQuit')
    p.wait_for_selector('#scrWorlds.on')
    p.set_viewport_size(dict(width=740,height=360))
    p.tap('#wNext')
    p.screenshot(path=shots/'Picker-wide.png')
    p.tap('#btnWorldPlay')
    p.wait_for_function('__rollout.snap().zen && __rollout.split().world==="desk"')
    p.wait_for_function('__rollout.snap().s>__rollout.split().s-16')
    p.screenshot(path=shots/'Printer-wide.png')
    p.wait_for_function('__rollout.snap().s>__rollout.split().s+32')
    assert p.evaluate('localStorage.rollout_coins==="357" && localStorage.rollout_world==="neon"')
    assert not errors,errors
    print('PASS unstuck, pause, change worlds, printer lane, rejoin and profile isolation')
    browser.close()
