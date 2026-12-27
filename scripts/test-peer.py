"""Check the bundled PeerJS client with a local scripted signaling endpoint."""
import json
import os
import sys
from pathlib import Path
from urllib.parse import urlparse, parse_qs

from playwright.sync_api import sync_playwright


with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('CHROME_BIN'),
        args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
    p=b.new_page(viewport=dict(width=320,height=568),is_mobile=True,has_touch=True)
    p.set_default_timeout(45000)
    attempts,offers,errors=[],[],[]
    p.on('pageerror',lambda e:errors.append(e.stack))
    p.add_init_script("""localStorage.rollout_coach='1';localStorage.rollout_quality='low';
      const RTC=window.RTCPeerConnection;
      window.RTCPeerConnection=class extends RTC {
        constructor(opts){super(opts);if(opts?.iceServers?.length)
          window.hasTurn=opts.iceServers.some(s=>JSON.stringify(s.urls).includes('turn:'));}
      }""")

    def broker(ws):
        attempts.append(parse_qs(urlparse(ws.url).query)['id'][0])
        if len(attempts)==1:
            ws.send('{"type":"ERROR","payload":{"msg":"retry"}}')
            return
        if len(attempts)==4:
            return  # User cancels the pending broker connection.
        def respond(raw):
            packet=json.loads(raw)
            if packet['type']=='OFFER':
                offers.append(packet['dst'])
                ws.send(json.dumps({'type':'EXPIRE','src':packet['dst']}))
        ws.on_message(respond)
        ws.send('{"type":"OPEN"}')

    p.route_web_socket('wss://0.peerjs.com/**',broker)
    p.goto(Path(sys.argv[1]).resolve().as_uri())
    p.tap('#btnFriends')
    p.tap('#btnHost')
    p.wait_for_selector('#scrLobby.on')
    code=p.inner_text('#lobbyCode')
    assert attempts==['rollout-race-'+code]*2,attempts
    assert len(code)==5
    print('PASS retry and legacy room ID')
    p.tap('#btnLeave1')
    p.tap('#btnFriends')
    p.fill('#inpCode','abcde')
    p.tap('#btnJoin')
    p.wait_for_function("netErr.textContent.length>0")
    print(p.inner_text('#netErr'))
    assert 'not found' in p.inner_text('#netErr')
    assert attempts[-1].startswith('rollout-guest-')
    assert offers==['rollout-race-ABCDE']
    assert p.evaluate('window.hasTurn')
    print('PASS local guest ID, TURN configuration, missing peer')
    p.tap('#btnHost')
    p.tap('#btnFriendsBack')
    p.wait_for_selector('#scrMenu.on')
    p.tap('#btnFriends')
    p.tap('#btnHost')
    p.wait_for_selector('#scrLobby.on')
    assert len(attempts)==5 and not errors,errors
    print('PASS cancel and new lobby')
    b.close()
