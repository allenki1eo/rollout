# Rollout

Rollout: 30-marble knockout. A Three.js game in one page.

Open `index.html` in a browser to play. Keep the CSS, `coast.js`, `art/`, `vendor/` and `fonts/` next to the page. The game does not need a build step to run on GitHub Pages.

`node scripts/build.mjs` writes `dist/` and `rollout-crazygames.zip`. Upload that zip in the CrazyGames developer portal. Store text and cover images are in `store/`. Why the game plays the way it does is in `DESIGN.md`.


For a packaged mobile smoke test, build first with `node scripts/build.mjs`, then run `CHROME_BIN=/path/to/chromium node scripts/test-mobile.mjs` and `CHROME_BIN=/path/to/chromium node scripts/test-controls.mjs` (Node 24+, Chromium with WebGL). These simulate a phone browser; they do not replace testing on Android hardware.


## Mobile review

Run `node scripts/build.mjs`, then `node scripts/preview.mjs /tmp/Rollout-Preview.html` to make a local single-file build. Open it in a WebGL browser. Solo play works offline. Online rooms still require signalling and a working peer connection.

A new profile starts on Breakwater in Coral Coast. On a phone, acceleration is automatic. Drag anywhere to steer. Swipe up to jump, swipe down to brake, or keep the downward swipe held for a longer stop. Double-tap to dash. Tap once to spend a held pickup. You can steer with one thumb and use the other for any action. Pause → Settings lets you adjust sensitivity and which side wins when both thumbs turn. Use the daily button on the home screen to collect a reward.

With Python Playwright and WebGL Chromium installed, run `CHROME_BIN=/path/to/chromium python3 scripts/touch-flow.py` after building. The test drives a fresh profile through a real first heat using CDP touch contacts. It reads telemetry and the visible hazard cue, picks a perk, then changes quality and steering priority in heat two. The separate Node mobile suite uses debug shortcuts for isolated pickup and final-slot checks.

[Before](docs/Breakwater-Before.png) and [after](docs/Breakwater-Swipe.png) show the same seeded Breakwater course at 390 × 844 CSS pixels at full throttle about 26 units along the course. Bot positions can vary between runs.
