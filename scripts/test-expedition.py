"""Offline phone checks. Set up pickups and targets in a private test copy."""
import os,sys,tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright
shots=Path(os.getenv('ROLLOUT_SHOTS','/tmp/expedition'))
shots.mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw,tempfile.TemporaryDirectory() as tmp:
    b=pw.chromium.launch(executable_path=os.getenv('CHROME_BIN'),args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    p=b.new_page(viewport=dict(width=360,height=740),has_touch=True,is_mobile=True)
    p.set_default_timeout(70000)
    p.context.set_offline(True)
    errors=[]
    p.on('pageerror',lambda e:(errors.append(e.stack),print(e.stack)))
    p.on('console',lambda m:errors.append(m.text[:250]) if m.type=='error' else None)
    src=Path(sys.argv[1]).read_text().replace('window.__rollout = {','''Object.assign(window,{g:G,claim:()=>RacePack.claim(G,R,awardCoin),book:Missions,checkGems,stepMarble,packEvent,usePower,renderPower,dayKey});
    window.__rollout = {''')
    path=Path(tmp)/'test.html'
    path.write_text(src)
    p.goto(path.as_uri()+'?debug=1')
    p.wait_for_selector('#scrMenu.on')
    p.evaluate("""localStorage.rollout_world='coast';localStorage.rollout_coach='1';localStorage.rollout_quality='low'""")
    def shot(name):
        p.evaluate('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true))))')
        p.screenshot(path=shots/(name+'.png'))
        assert not errors,errors
    def home():
        p.reload()
        p.wait_for_selector('#scrMenu.on')
    home()
    p.tap('#btnMissions')
    shot('Daily')
    p.tap('#tabAlbum')
    shot('Empty')
    p.tap('#btnMissionsPlay')
    p.wait_for_function("g.state==='race' && g.mode==='solo'")
    assert p.evaluate("""()=>{g.adPause=true;const a=g.track.fragments;
      __rollout.warp(a[0].s-5,0,12);return a.length}""")==4
    shot('Piece')
    assert p.evaluate("""()=>{for(const item of g.track.fragments){
      __rollout.warp(item.s,item.d,12);checkGems();checkGems();
    }return book.album.pages.coast}""")==4
    p.evaluate("""()=>{__rollout.warp(g.track.machines[0].s-9,0,14);
      g.power='shield';usePower()}""")
    shot('Shield')
    assert p.evaluate("g.player.aura.shield.visible")
    assert p.evaluate("""()=>{g.player.shield=0;g.activePower=null;g.power='magnet';usePower();
      claim();g.simT+=.09;return g.track.gems.some(c=>c.pull===g.player)}""")
    shot('Magnet')
    p.evaluate("g.activePower=null;g.player.magnet=0;g.simT+=.45")
    p.evaluate("""()=>{__rollout.warp(g.track.machines[0].s-11,0,15);
      g.power='nitro';renderPower()}""")
    p.touchscreen.tap(215,472)
    p.wait_for_function("g.player.surgeType==='nitro' && g.player.surge>0")
    shot('Nitro')
    p.evaluate("g.player.surge=0;g.player.dashT=0;g.player.input.dash=true;stepMarble(g.player,1/120)")
    assert p.evaluate("g.player.surgeType==='dash'")
    shot('Dash')
    for kind in ['chain','freeze','confusion']:
        # Stage attacks independently, outside the previous hit's flashing protection.
        p.evaluate("""kind=>{const m=g.player;m.surge=0;m.shield=0;m.ghost=0;m.protectedUntil=0;
          RacePack.hit(g,m,kind,packEvent)}""",kind)
        shot(kind)
        assert p.evaluate("""kind=>{const m=g.player,start=m.s;
          if(!m.prison[kind].visible)return false;
          for(let i=0;i<85;i++)stepMarble(m,1/120);
          if(kind==='confusion'?m.s>=start-3:m.s!==start)return false;
          for(let i=0;i<125;i++)stepMarble(m,1/120);
          return !m.stun&&m.vs>0}""",kind)

    stalled=p.evaluate("""()=>{const m=g.player,start=m.s;m.jamAt=null;m.input.brake=false;
      for(let i=0;i<=365;i++){m.s=start;m.vs=.001;g.simT+=1/120;stepMarble(m,1/120);
        if(m.rescue>0)return i}}""")
    assert 360<=stalled<=362,stalled
    home()
    p.tap('#btnMissions')
    p.tap('#tabAlbum')
    shot('Puzzle')
    p.tap('#tiles button:first-child')
    turns=p.evaluate('book.album.turns.coast')
    home()
    assert p.evaluate('book.album.turns.coast')==turns
    p.tap('#btnMissions')
    p.tap('#tabAlbum')
    before=p.evaluate('g.coins')
    for i,n in enumerate(turns):
        for j in range((4-n)%4):
            p.tap(f'[data-tile="{i}"]')
    assert p.evaluate('g.coins')==before+120
    assert p.evaluate('book.album.pages.coast')==5
    p.wait_for_timeout(1700)
    shot('Solved')
    p.evaluate("""()=>{for(const m of book.list){m.p=m.n;book.complete(m)}book.save()}""")
    p.tap('#tabMissions')
    before=p.evaluate('g.coins')
    p.tap('#missionGift')
    assert p.evaluate('g.coins')==before+100
    home()
    p.tap('#btnMissions')
    assert p.is_disabled('#missionGift') and p.evaluate('g.coins')==before+100
    assert p.evaluate('book.album.pages.coast')==5
    p.set_viewport_size(dict(width=844,height=390))
    p.tap('#tabAlbum')
    shot('Landscape')
    assert not errors,errors
    b.close()
    print('PASS pickups, powers, picture, puzzle progress and once-only gifts across reloads')
