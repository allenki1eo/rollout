# RollOut Mayhem on private Wi-Fi

Two to eight players can join. The computer runs a small room server and serves the game to the phones. The host player's browser runs the race. This mode works without the public PeerJS broker. The download includes an ad-free web build and has no effect on the Android installation or its saves.

1. Connect a computer and both phones to the same trusted Wi-Fi. Use a network that allows devices to communicate. Avoid guest Wi-Fi.
2. Install Python 3.11 or later if needed. Extract the ZIP. On Windows, double-click **Start-WiFi.cmd**. On macOS or Linux, open a terminal in the extracted directory and run `sh start-wifi.sh`. The first run needs internet access to install aiohttp into a local virtual environment. Allow incoming connections on your private network only.
3. Leave the computer window open. On both phones open the same displayed http address in Chrome. If the computer only shows 0.0.0.0 or 127.0.0.1, use its Wi-Fi IPv4 address with port 8787, for example `http://192.168.1.20:8787/`. Do not open the HTML directly for this mode.
4. Finish or skip the tutorial and quit the solo race to the main menu. Tap **Friends → Create a room** on one phone. On the other, open **Friends**, type the six-character code, and tap **Join**. Once both names appear, the host taps **Start race**. Both players pick a boost. Keep the host in the foreground.
5. Stop the helper with Ctrl+C. Rooms are kept in memory and end when the host disconnects. Sessions time out after two hours or three minutes without game messages.

The local HTTP game and WebSocket traffic are unencrypted. Use nicknames. The server receives codes, network addresses, nicknames, cosmetics and race messages. It does not save race messages or access logs. Anyone who knows the code and can reach the host can join. Never forward this port to the public internet. For adult testers only.

## Developer notes

From the repository root run `node scripts/build.mjs` then `node scripts/preview.mjs server/rooms/RollOut-Friends.html`. Install dependencies with `python -m pip install -r server/rooms/requirements.txt`. Run `python server/rooms/serve.py` for loopback testing. A separate, authorized public setup needs a TLS reverse proxy, explicit allowed origins via repeated `--origin` flags, connection limits at the edge and a single server process for in-memory rooms. The Android client uses `ROLLOUT_ROOMS_URL=wss://YOUR-HOST/rooms` at build time. The default Android origin is `https://localhost`. Set the HTTPS web origin too if serving the page behind a proxy. Review privacy notices and Play disclosures before releasing. Never put service keys in the client.
