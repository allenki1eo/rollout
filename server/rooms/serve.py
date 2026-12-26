"""Single-process Rollout rooms. Run behind a TLS proxy for internet use."""
import argparse
import asyncio
import json
import secrets
import socket
import time
from pathlib import Path

from aiohttp import web, WSMsgType


class Room:
    def __init__(self, host):
        self.host = host
        self.guests = {}
        self.next_id = 0


def create_app(source, origins=()):
    app = web.Application()
    rooms = {}
    page = source.read_text().replace('name="rollout-rooms" content=""',
                                     'name="rollout-rooms" content="/rooms"')
    if 'name="rollout-rooms" content="/rooms"' not in page:
        raise ValueError('Build an unconfigured single-file preview first')

    async def game(_):
        return web.Response(text=page, content_type='text/html', headers={'Cache-Control':'no-store'})

    async def connect(req):
        # No wildcard origins or null/file origins. Proxied sites specify the
        # exact HTTPS origin explicitly, including https://localhost for Android.
        origin = req.headers.get('Origin')
        if origin not in (origins or (f'{req.scheme}://{req.host}',)):
            raise web.HTTPForbidden()
        ws = web.WebSocketResponse(max_msg_size=16384, heartbeat=25, compress=False)
        await ws.prepare(req)
        room = None
        code = None
        seat = 0
        try:
            first = await ws.receive_json(timeout=8)
            if not isinstance(first, dict):
                return ws
            if first.get('op') == 'create' and len(rooms) < 256:
                while True:
                    code = ''.join(secrets.choice('ABCDEFGHJKLMNPQRSTUVWXYZ23456789') for _ in range(6))
                    if code not in rooms:
                        break
                room = rooms[code] = Room(ws)
            elif first.get('op') == 'join':
                code = first.get('code')
                found = rooms.get(code) if isinstance(code, str) else None
                if not found or found.host.closed or len(found.guests) >= 7:
                    await ws.send_json({'op':'deny', 'full':bool(found and len(found.guests) >= 7)})
                    return ws
                room = found
                room.next_id += 1
                seat = room.next_id
                room.guests[seat] = ws
                await room.host.send_json({'op':'add', 'id':seat})
            else:
                return ws
            await ws.send_json({'op':'ready', 'code':code})
            created = start = time.monotonic()
            count = 0
            while True:
                msg = await ws.receive(timeout=180)
                if msg.type != WSMsgType.TEXT:
                    break
                now = time.monotonic()
                if now-created > 7200:
                    break
                if now-start >= 1:
                    count = 0
                    start = now
                count += 1
                if count > (90 if seat else 420) or (seat and len(msg.data) > 1024):
                    break
                packet = json.loads(msg.data)
                if not isinstance(packet, dict):
                    break
                # Only the host chooses a recipient. The server supplies the
                # guest's identity so a guest cannot impersonate another seat.
                target = room.host if seat else room.guests.get(packet.get('id'))
                if not target or target.closed:
                    continue
                if packet.get('op') == 'drop':
                    if seat:
                        break
                    await target.close()
                    continue
                data = packet.get('data')
                if packet.get('op') != 'data' or not isinstance(data,dict):
                    continue
                if seat and data.get('t') not in ('hello','in','perk'):
                    continue
                try:
                    await target.send_json({'op':'data','id':seat,'data':data})
                except ConnectionError:
                    await target.close()
        except (ValueError, TypeError, TimeoutError, ConnectionError, RecursionError):
            pass
        finally:
            if room and seat:
                room.guests.pop(seat,None)
                if not room.host.closed:
                    try:
                        await room.host.send_json({'op':'drop','id':seat})
                    except ConnectionError:
                        pass
            elif room:
                rooms.pop(code,None)
                await asyncio.gather(*(g.close() for g in list(room.guests.values())),return_exceptions=True)
            await ws.close()
        return ws

    app.router.add_get('/', game)
    app.router.add_get('/rooms', connect)
    return app


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--bind', default='127.0.0.1')
    parser.add_argument('--port', default=8787, type=int)
    parser.add_argument('--origin', action='append', help='Allowed browser origin, repeat for each site')
    parser.add_argument('--game', type=Path, default=Path(__file__).with_name('RollOut-Friends.html'))
    args = parser.parse_args()
    if args.bind == '0.0.0.0':
        print('Private Wi-Fi only. Open on both phones and keep this window open.')
        for ip in socket.gethostbyname_ex(socket.gethostname())[2]:
            if not ip.startswith('127.'):
                print(f'http://{ip}:{args.port}/')
    web.run_app(create_app(args.game, args.origin), host=args.bind, port=args.port, access_log=None)
