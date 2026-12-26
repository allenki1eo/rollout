"""Check the event cutoff, award persistence and selection on a phone-sized page.
The clock and finish setup are injected only in this temporary offline test."""
from pathlib import Path
import os, sys, tempfile
from playwright.sync_api import sync_playwright

html=Path(sys.argv[1]).read_text()
probe="""window.endEvent=()=>{Winter.day=()=> '2027-01-07'; syncSeason();};
window.fixtureRun=()=>{
  resetRun('solo'); G.trackWorld='coast'; G.run.gems=25;
  G.run.cleanBest=3; G.run.passed=new Set([1,2,3,4]); finishRun(2,3);
  const coins=G.coins;finishRun(2,3);if(G.coins!==coins)throw Error('duplicate reward');
  return G.run.trophies.map(t=>t.id);
};
"""
html=html.replace("window.__rollout = {",probe+"window.__rollout = {")
with tempfile.TemporaryDirectory() as td, sync_playwright() as pw:
    f=Path(td)/'game.html'
    f.write_text(html)
    b=pw.chromium.launch(executable_path=os.getenv('CHROME_BIN'),args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
    p=b.new_page(viewport={'width':360,'height':740},is_mobile=True,has_touch=True)
    p.set_default_timeout(45000)
    errs=[]
    p.on('pageerror',lambda e: (print(e.stack),errs.append(e.stack)))
    p.add_init_script("""localStorage.rollout_coach='1';localStorage.rollout_quality='low';""")
    p.context.set_offline(True)
    p.goto(f.as_uri()+'?debug=1')
    p.wait_for_selector('#scrMenu.on')
    p.evaluate("Winter.day=()=> '2026-12-22';document.dispatchEvent(new Event('visibilitychange'))")
    p.tap('#btnSkins');p.tap('[data-tab=awards]')
    assert p.locator('#skinGrid .skin').count()==7
    assert p.locator('#skinAct').is_disabled()
    p.screenshot(path='/tmp/apex-awards.png')
    p.tap('#btnSkinsBack')
    assert p.evaluate('fixtureRun()')==['kito','mako','pip','relay']
    p.reload()
    p.wait_for_selector('#scrMenu.on')
    p.evaluate("Winter.day=()=> '2027-01-06';document.dispatchEvent(new Event('visibilitychange'))")
    p.tap('#btnWinter')
    assert p.is_visible('#passPanel')
    p.evaluate('endEvent()')
    assert not p.is_visible('#passTab') and not p.is_visible('#passPanel')
    assert p.is_visible('#boardPanel') and p.is_visible('#winterGo')
    p.tap('#winterBack')
    assert 'Festive' not in p.inner_text('#btnWinter')
    p.tap('#btnSkins')
    assert not p.locator('[data-skin=evergreen]').count()
    assert p.locator('[data-skin=peppermint]').count()==1
    p.tap('[data-tab=awards]')
    p.tap('[data-skin=mako]');p.tap('#skinAct')
    assert p.inner_text('#skinAct').lower()=='equipped'
    p.reload()
    p.wait_for_selector('#scrMenu.on')
    assert p.evaluate("localStorage.rollout_skin==='mako'")
    assert not errs,errs
    print('PASS 7 award slots, 4 feat awards, one payout, expiry, leaderboard, permanent rewards, equip and reload')
    b.close()
