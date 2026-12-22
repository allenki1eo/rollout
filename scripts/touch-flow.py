"""Drive a fresh player with CDP touch contacts. Install Playwright and set CHROME_BIN if needed."""
import asyncio
import functools
import http.server
import os
from pathlib import Path
import threading
import time

from playwright.async_api import async_playwright

root = Path(__file__).resolve().parents[1]
output = Path(os.getenv("ROLLOUT_SHOTS", "/tmp/rollout-flow"))
output.mkdir(exist_ok=True, parents=True)
server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(
    http.server.SimpleHTTPRequestHandler, directory=root / "dist"))
threading.Thread(target=server.serve_forever, daemon=True).start()

async def run(pw):
    browser = await pw.chromium.launch(executable_path=os.getenv("CHROME_BIN"),
        args=["--enable-unsafe-swiftshader", "--use-angle=swiftshader"])
    page = await browser.new_page(viewport={"width": 360, "height": 740},
                            has_touch=True, is_mobile=True)
    errors = []
    def report_error(error):
        errors.append(str(error))
        print(error.stack)

    page.on("pageerror", report_error)
    await page.route("**/*crazygames.com/**", lambda route: route.abort())
    page.set_default_timeout(60000)
    if os.getenv('SPARSE_DRAW'):
        # Keep the simulation clock and real touch events. Skip some WebGL
        # submissions on CPU-only runners, after the demonstration.
        async def sparse(route):
            res=await route.fetch()
            html=(await res.text()).replace('renderer.render(scene, camera);',
                'if(G.lesson||!window.lastDraw||now-window.lastDraw>=520){window.lastDraw=now;renderer.render(scene, camera);}')
            await route.fulfill(response=res,body=html)
        await page.route("**/*?debug=1",sparse)
    await page.goto(f"http://127.0.0.1:{server.server_port}/?debug=1")
    await page.wait_for_function("document.querySelector('.demonstrating #coach[data-action=jump]')")
    await page.screenshot(path=output/'demo.png')
    await page.wait_for_function("window.__rollout?.snap().state === 'race'")
    cdp = await page.context.new_cdp_session(page)

    async def send(kind, *points):
        await cdp.send("Input.dispatchTouchEvent",dict(type="touch"+kind,touchPoints=list(points)))

    async def state():
        return await page.evaluate("({...__rollout.snap(), cue:document.getElementById('approach').textContent})")

    async def shot(name):
        await page.screenshot(path=output / (name+".png"))

    async def wait(expr):
        await page.wait_for_function("() => {const s=__rollout.snap();return "+expr+"}")

    assert (await state())["route"] == "Breakwater" and (await state())["racers"] == 30
    print("New player", await state())
    pad = dict(x=90,y=510,id=1)
    action = dict(x=274,y=535,id=2)
    async def flick_up(steer):
        await send("Start",steer,action)
        await send("Move",steer,dict(action,y=435))
        await send("End",dict(action,y=435))

    async def dash(steer):
        # Dispatch both taps in order without waiting for a GPU frame per event.
        await asyncio.gather(send("Start",steer,action),send("End",action),
                             send("Start",steer,action),send("End",action))

    await send("Start",pad)
    turn=dict(pad,x=119)
    await send("Move",turn)
    await wait("s.accel && s.steer>0")
    await flick_up(turn)
    await wait("s.jumps>0 && s.steer>0")
    await send("Move",pad)
    await dash(pad)
    print("Double tap",await state())
    await wait("s.dashT>0")
    print("Two thumbs",await state())
    await shot("race")
    deadline=time.monotonic()+360
    last=-1
    lastJump=-50
    uses=0
    while time.monotonic()<deadline:
        snap=await state()
        if snap["state"]=="perk":
            break
        if snap["state"]=="done" or await page.is_visible("#scrOut.on"):
            raise AssertionError(("knocked out",snap))
        if snap["s"]//25!=last:
            uses=max(uses,await page.evaluate('window.__rollout.targets().reduce((n,t)=>n+t.used,0)'))
            print("Racing",round(snap["s"]),uses,"rival powers")
            last=snap["s"]//25
        if snap["state"]=="race":
            # Stay off the divider, then centre for the jump. Read the actual HUD.
            target=1.6 if 123<snap["s"]<194 else 0
            cue=snap["cue"]
            if "←" in cue: target=-1.95
            if "→" in cue: target=1.95
            offset=max(-44,min(44,(target-snap["d"])*22))
            steer=dict(pad,x=pad["x"]+offset)
            await send("Move",steer)
            if cue.startswith("Jump") and int(cue.split()[-2])<=6 and snap["grounded"] and snap["s"]>lastJump+8:
                lastJump=snap["s"]
                await flick_up(steer)
            elif snap["dashT"]==0 and snap["vs"]<18:
                await dash(steer)
        await page.wait_for_timeout(55)
    await send("End")
    assert (await state())["state"]=="perk", await state()
    print("Qualified",uses,"rival powers",await state())
    assert uses>0
    await shot("through")
    await page.tap("#perkList button:first-child")
    await wait("s.state==='race' && s.stage===1 && s.racers===22")
    await page.tap("#btnPause")
    assert (await state())["paused"]
    await page.tap("#btnPauseSettings")
    await page.tap('[data-q="low"]')
    await page.tap('[data-joy="right"]')
    await page.tap("#btnSettingsBack")
    await page.tap("#btnResume")
    await wait("!s.paused && s.quality==='low'")
    await page.set_viewport_size(dict(width=844,height=390))
    before=await state()
    right=dict(x=680,y=235,id=1)
    await send("Start",right)
    await send("Move",dict(right,x=646))
    await wait(f"s.accel && s.steer<0 && s.s>{before['s']}")
    await send("Move",dict(right,x=646,y=160))
    await wait(f"s.jumps>{before['jumps']}")
    await send("End")
    await shot("landscape")
    print("Heat two, resumed on Low",await state())
    assert not errors, errors
    await browser.close()


async def main():
    async with async_playwright() as pw:
        await run(pw)


if __name__ == "__main__":
    asyncio.run(main())
