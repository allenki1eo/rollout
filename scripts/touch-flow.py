"""Drive a fresh player with CDP touch contacts. Install Playwright and set CHROME_BIN if needed."""
import functools
import http.server
import os
from pathlib import Path
import threading
import time

from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
output = Path(os.getenv("ROLLOUT_SHOTS", "/tmp/rollout-flow"))
output.mkdir(exist_ok=True, parents=True)
server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(
    http.server.SimpleHTTPRequestHandler, directory=root / "dist"))
threading.Thread(target=server.serve_forever, daemon=True).start()

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROME_BIN"),
        args=["--enable-unsafe-swiftshader", "--use-angle=swiftshader"])
    page = browser.new_page(viewport={"width": 360, "height": 740},
                            has_touch=True, is_mobile=True)
    errors = []
    def report_error(error):
        errors.append(str(error))
        print(error.stack)

    page.on("pageerror", report_error)
    page.route("**/*crazygames.com/**", lambda route: route.abort())
    page.set_default_timeout(60000)
    page.goto(f"http://127.0.0.1:{server.server_port}/?debug=1")
    page.wait_for_function("window.__rollout?.snap().state === 'race'")
    cdp = page.context.new_cdp_session(page)

    def point(selector, number):
        box = page.locator(selector).bounding_box()
        return dict(x=box["x"]+box["width"]/2, y=box["y"]+box["height"]/2, id=number)

    def send(kind, *points):
        cdp.send("Input.dispatchTouchEvent",dict(type="touch"+kind,touchPoints=list(points)))

    def state():
        return page.evaluate("({...__rollout.snap(), cue:document.getElementById('approach').textContent})")

    def shot(name):
        page.screenshot(path=output / (name+".png"))

    def wait(expr):
        page.wait_for_function("() => {const s=__rollout.snap();return "+expr+"}")

    assert state()["route"] == "Breakwater" and state()["racers"] == 30
    print("New player", state())
    go, pad = point("#btnGo", 1), point("#steerPad", 2)
    jump, dash = point("#btnTouchJump", 1), point("#btnTouchDash", 1)
    send("Start",go)
    send("Start",go,pad)
    send("Move",go,dict(pad,x=pad["x"]+25))
    wait("s.accel && s.steer>0")
    send("Move",go,pad)
    send("Move",jump,pad)
    wait("s.jumps>0")
    send("Move",go,pad)
    send("Move",dash,pad)
    wait("s.dashT>0")
    send("Move",go,pad)
    print("Two thumbs",state())
    shot("race")
    deadline=time.monotonic()+360
    last=-1
    while time.monotonic()<deadline:
        snap=state()
        if snap["state"]=="perk":
            break
        if snap["state"]=="done" or page.is_visible("#scrOut.on"):
            raise AssertionError(("knocked out",snap))
        if snap["s"]//25!=last:
            print("Racing",snap)
            last=snap["s"]//25
        if snap["state"]=="race":
            # Stay off the divider, then centre for the jump. Read the actual HUD.
            target=1.6 if 123<snap["s"]<194 else 0
            offset=max(-44,min(44,(target-snap["d"])*22))
            steer=dict(pad,x=pad["x"]+offset)
            cue=snap["cue"]
            if cue.startswith("Jump") and int(cue.split()[-2])<=5:
                send("Move",jump,steer)
            elif snap["dashT"]==0 and snap["vs"]<18:
                send("Move",dash,steer)
            else:
                send("Move",go,steer)
        page.wait_for_timeout(55)
    send("End")
    assert state()["state"]=="perk", state()
    print("Qualified",state())
    shot("through")
    page.tap("#perkList button:first-child")
    wait("s.state==='race' && s.stage===1 && s.racers===22")
    page.tap("#btnPause")
    assert state()["paused"]
    page.tap("#btnPauseSettings")
    page.tap('[data-q="low"]')
    page.tap('[data-joy="right"]')
    page.tap('[data-touch-layout="gestures"]')
    page.tap("#btnSettingsBack")
    page.tap("#btnResume")
    wait("!s.paused && s.quality==='low'")
    page.set_viewport_size(dict(width=844,height=390))
    go=point("#btnGo",1)
    assert go["x"]<422
    before=state()["s"]
    send("Start",go)
    wait(f"s.accel && s.s>{before}")
    send("Move",dict(go,y=go["y"]-72))
    wait("s.jumps>1")
    send("End")
    shot("landscape")
    print("Heat two, resumed on Low",state())
    assert not errors, errors
    browser.close()
