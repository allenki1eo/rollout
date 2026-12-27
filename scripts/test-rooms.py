"""Touch-test the real relay, two isolated Chromium sessions and the generated preview."""
import asyncio
import os
from pathlib import Path
import sys

from aiohttp import web
from playwright.async_api import async_playwright

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'server'/'rooms'))
from serve import create_app


async def test(url):
    errors = []
    async with async_playwright() as pw:
        b=await pw.chromium.launch(executable_path=os.getenv('CHROME_BIN'),
            args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
        async def phone(name,width):
            p=await b.new_page(viewport=dict(width=width,height=740),is_mobile=True,has_touch=True)
            p.set_default_timeout(75000)
            p.on('pageerror',lambda e: (errors.append(e.stack), print(e.stack[:300])))
            await p.add_init_script(f"""localStorage.rollout_name='{name}';localStorage.rollout_coach='1';
                localStorage.rollout_quality='low';localStorage.rollout_skin='sunburst';""")
            await p.goto(url+'?debug=1')
            await p.tap('#btnFriends')
            return p

        a,g=await asyncio.gather(phone('First',360),phone('Second',320))
        print('Two independent profiles ready')
        await a.tap('#btnHost')
        await a.wait_for_selector('#scrLobby.on')
        code=await a.inner_text('#lobbyCode')
        assert len(code)==6
        await g.fill('#inpCode','000000')
        await g.tap('#btnJoin')
        await g.wait_for_function("netErr.textContent.includes('not found')")
        print('PASS missing room')
        await g.fill('#inpCode',code.lower())
        await g.tap('#btnJoin')
        for p in [a,g]:
            await p.wait_for_function("scrLobby.classList.contains('on') && __rollout.room().n===2")
            assert (await p.evaluate('__rollout.room().names'))==['First*','Second']
        assert await g.is_hidden('#btnStartRoom')
        print('PASS create, retry, join, roster')
        if os.getenv('ROLLOUT_SHOTS'):
            await g.screenshot(path=Path(os.environ['ROLLOUT_SHOTS'])/'guest.png')
        await g.tap('#btnLeave1')
        await a.wait_for_function('__rollout.room().n===1')
        await g.tap('#btnFriends')
        await g.fill('#inpCode',code)
        await g.tap('#btnJoin')
        await a.wait_for_function('__rollout.room().n===2')
        await g.wait_for_function('__rollout.room().n===2')
        print('PASS leave and rejoin')
        await a.tap('#btnStartRoom')
        await asyncio.gather(*(p.tap('#perkList button:first-child') for p in [a,g]))
        print('Both boosts selected')
        for p,role in [(a,'host'),(g,'client')]:
            await p.wait_for_function("""role=>{let s=__rollout.snap();return s.mode===role&&
                s.state==='race'&&s.racers===30&&s.s>15}""",arg=role,timeout=150000)
            print(role,await p.evaluate('(__rollout.snap().s)'))
        start=await g.evaluate('__rollout.snap().s')
        await g.wait_for_function('s=>__rollout.snap().s>s+2',arg=start)
        print('PASS synchronized race progression')
        await a.wait_for_function('__rollout.takenCoins().length>0')
        taken=await a.evaluate('__rollout.takenCoins()')
        await g.wait_for_function('ids=>ids.every(i=>__rollout.takenCoins().includes(i))',arg=taken)
        print('PASS shared coin removal',len(taken))
        await a.close()
        await g.wait_for_function('!__rollout.room().role && scrFriends.classList.contains("on") && netErr.textContent.includes("closed")')
        assert not errors,errors
        print('PASS host loss')
        await b.close()


async def main():
    runner=web.AppRunner(create_app(Path(sys.argv[1])))
    await runner.setup()
    site=web.TCPSite(runner,'127.0.0.1',0)
    await site.start()
    try:
        await test(f'http://127.0.0.1:{runner.addresses[0][1]}/')
    finally:
        await runner.cleanup()


asyncio.run(main())
