"""Run on an offline preview. Only fixture data is seeded, all actions use touch."""
import os
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright


preview = Path(sys.argv[1]).resolve().as_uri()
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROME_BIN'),
        args=['--enable-unsafe-swiftshader', '--use-angle=swiftshader'])
    page = browser.new_page(viewport={'width': 320, 'height': 640},
                            has_touch=True, is_mobile=True, reduced_motion='reduce')
    page.set_default_timeout(45000)
    page.context.set_offline(True)
    errors = []
    page.on('pageerror', lambda e: errors.append(e.stack))
    page.on('console', lambda m: errors.append(m.text[:300]) if 'shader error' in m.text.lower() else None)
    page.goto(preview)
    page.tap('#watchDemo')
    page.tap('#tryNow')
    page.wait_for_selector('.demonstrating:not(.watching) #coach')
    assert page.evaluate('localStorage.rollout_skin') == 'sunburst'

    def open_garage(expected):
        page.reload()
        page.tap('#btnSkins')
        page.wait_for_selector(f'.eq[data-skin="{expected}"]', state='attached')
        assert page.locator('#skinAct').is_disabled()

    # Returning players may have never written the equipped key.
    page.evaluate("""localStorage.clear(); localStorage.rollout_coach='1';
        localStorage.rollout_quality='low'; localStorage.rollout_coins='250'""")
    open_garage('sunny')
    page.evaluate("""localStorage.rollout_owned='["reef","galaxy","gold","lava"]';
        localStorage.rollout_skin='reef'""")
    open_garage('reef')
    for skin in ['reef', 'galaxy', 'gold', 'lava']:
        assert 'locked' not in page.get_attribute(f'[data-skin="{skin}"]', 'class')

    for tab, count in [('glass',4), ('cosmic',2), ('magma',2), ('gem',4),
                       ('metal',3), ('characters',5), ('eye',3)]:
        page.tap(f'[data-tab="{tab}"]')
        assert page.locator('#skinGrid .skin').count() == count
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    page.tap('[data-skin=tigerEye]')
    page.wait_for_timeout(400)
    before = page.evaluate('document.querySelector("#skinBig").toDataURL()')
    box = page.locator('#skinBig').bounding_box()
    cdp = page.context.new_cdp_session(page)
    for event, x in [('Start',.2), ('Move',.55), ('Move',.8), ('End',0)]:
        points = [dict(x=box['x']+box['width']*x, y=box['y']+box['height']/2, id=1)]
        cdp.send('Input.dispatchTouchEvent', dict(type='touch'+event, touchPoints=points if x else []))
    page.wait_for_function('old => document.querySelector("#skinBig").toDataURL() !== old', arg=before)
    page.tap('#skinAct')
    page.wait_for_selector('#skinBuy:visible')
    assert '130 coins left' in page.inner_text('#skinBalancePreview').lower()
    page.tap('#skinBuy')
    page.wait_for_selector('#skinAct:visible')
    page.tap('#skinAct')
    page.wait_for_selector('.eq[data-skin=tigerEye]')
    page.set_viewport_size({'width': 844, 'height': 390})
    open_garage('tigerEye')
    assert page.evaluate('localStorage.rollout_coins') == '130'
    page.tap('[data-tab=characters]')
    page.tap('[data-skin=sunny]')
    page.tap('#skinAct')
    page.wait_for_selector('.eq[data-skin=sunny]')
    open_garage('sunny')
    assert not errors, errors
    browser.close()
    print('PASS new and legacy saves, six finishes, touch rotation, purchase, equip, reload and switching to Sunny')
