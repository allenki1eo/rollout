"""Simulate Capacitor's Android JS surface. Does not require or test Android hardware."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright
from datetime import date

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROME_BIN'),
        args=['--enable-unsafe-swiftshader','--use-angle=swiftshader','--ignore-gpu-blocklist'])
    calls=[]
    errors=[]
    for adult in (False,True):
        page=browser.new_page(viewport=dict(width=320,height=568),is_mobile=True,has_touch=True)
        page.set_default_timeout(45000)
        page.on('pageerror',lambda e: errors.append(e.stack))
        page.add_init_script("""localStorage.rollout_coach='1';localStorage.rollout_name='Private';
          localStorage.rollout_quality='low';window.Capacitor={isNativePlatform:()=>true,Plugins:{}};
          """)
        def handle(route):
            calls.append(route.request.method)
            route.fulfill(json={'date':date.today().isoformat(),'rows':[]},headers={'Access-Control-Allow-Origin':'*'})
        page.route('https://test.invalid/**',handle)
        # Set the test endpoint before the game's inline startup script runs.
        def home(route):
            html=Path('dist/index.html').read_text().replace('name="rollout-board" content=""','name="rollout-board" content="https://test.invalid/api/winter"')
            route.fulfill(body=html,content_type='text/html')
        def serve(route):
            path=route.request.url.split('rollout.invalid/')[-1]
            if path=='': return home(route)
            route.fulfill(path=Path('dist')/path)
        page.route('https://rollout.invalid/**',serve)
        page.goto('https://rollout.invalid/')
        page.tap('#btnWinter')
        page.tap('#boardTab')
        page.tap('#boardConnect')
        page.tap('#offlineOnly')
        assert not calls
        page.tap('#winterBack')
        page.tap('#btnFriends')
        page.select_option('#birthMonth','1')
        year=str(date.today().year-(30 if adult else 10))
        page.fill('#birthYear',year)
        page.tap('#onlineDialog [type=submit]')
        page.wait_for_selector('#onlineDialog',state='hidden')
        assert not page.input_value('#birthYear')
        assert page.is_visible('#scrFriends')==adult
        if adult:
            assert page.input_value('#inpName').startswith('Racer ')
            assert page.locator('#inpName').evaluate('(el)=>el.readOnly')
            page.tap('#btnFriendsBack')
        page.tap('#btnWinter')
        page.tap('#boardTab')
        if adult: page.wait_for_function("document.getElementById('boardNote').textContent!=='Getting times…'")
        assert calls==(['GET'] if adult else []),calls
        assert not page.is_visible('#boardConnect')
        page.tap('#winterBack')
        page.tap('#btnSettings')
        page.tap('#scrSettings details.set-quiet summary')
        assert not page.is_visible('#adChoices')
        assert not page.is_visible('#adsInfo')
        page.close()
        print('PASS', 'adult' if adult else 'child', calls)
    assert not errors,errors
    browser.close()
