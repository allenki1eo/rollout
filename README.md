# Rollout — 30-Marble Knockout (Android & Web)

A 3D Three.js 30-marble downhill knockout racing game packaged with Capacitor for the **Google Play Store** (`tz.co.hanki.rollout`) and playable in mobile/desktop browsers.

## Features
- **30-Marble Knockout**: 4 heats (`30 → 22 → 15 → 8 → 1`), 15 themed worlds, perk drafts, garage skins, 7-day daily reward streak, 3 daily missions, and friend multiplayer rooms.
- **Tactile 3D Visuals**: ACES Filmic sunlit lighting, procedural wood-plank & carved-stone tracks, segmented wooden-block guardrails, glossy glass marbles, a close chase camera, and swipe controls.
- **Native Android Polish**: Fullscreen immersive status bar, hardware Back button navigation, tactile haptics (jump, dash, win/knockout), background pause/resume lifecycle, and ergonomic portrait + landscape touch controls.

## Collection and solo powers

New solo heats use a turn sequence and width profile for each of the 15 venues. Toy Box adds a crossing sports car. Pool Hall uses a sliding maple cue, rolling numbered balls and diamond sights on walnut rails. Snowfall has a moving snowplow. Existing ghost records retain their original course generation. Friend races and daily time trials keep their previous layouts.

- Steer through four gold puzzle pieces with purple rims in the same world. Pieces carry over across races. In **Missions → Collection**, tap tiles to turn the picture upright. Each of the 15 solved pictures pays 120 coins once.
- Complete all three daily goals and open a 100-coin gift in **Missions** before local midnight. The existing `rollout_missions` record also holds collection progress and the last gift date. No account or spending is required.
- Chains holds a target for 1.55 seconds. Confusion sends it backward for up to 0.95 seconds, stopping at gaps and fork boundaries. Jump a rival's warning or use a shield. Vanish phases through racers and obstacles for four seconds. You still need to jump gaps.
- Dash leaves cyan streaks and Nitro leaves amber streaks. Reduced motion removes the burst and its field-of-view change.

Run `node scripts/test-showcase.mjs`, `node scripts/test-pack.mjs` and `node scripts/test-field.mjs` for layouts, powers and simulated fields. After building the standalone preview, run `python scripts/test-expedition.py /tmp/rollout.html` with Playwright for the offline touch checks. The test uses a temporary copy to stage pickups, incoming attacks and completed daily goals.

## Friend rooms

Five-character rooms use PeerJS with the existing host ID and game protocol. The client reserves a guest ID locally, keeps the bundled TURN options, retries a broker failure once and waits for the room host to acknowledge the guest. No runtime credentials or separately provisioned service are required for this path.

For a private network or a separately configured relay, see the [room helper](server/rooms/README.md). A relay creates six-character rooms on the server serving the game. Both phones must open that same address. Opening a downloaded HTML directly uses the public broker. The default build has no public relay endpoint. Before shipping changes to the Android client review the published privacy notice against the updated draft in `store/privacy.html`.

Build the preview, then run `python scripts/test-rooms.py /tmp/rollout.html` with aiohttp and Playwright. This runs two browser contexts against a real loopback server. `python scripts/test-peer.py /tmp/rollout.html` exercises the bundled PeerJS client against scripted signaling responses. Both scripts respect `CHROME_BIN`.

## First race and practice

On a new save the home screen counts down to a live Coral Coast demonstration. Touching the screen, pressing a key or leaving the page cancels the countdown. Reduced motion keeps the demo manual. Choose **Watch demo** to replay or **Try it** to take over. Drag to steer, swipe up over the double hurdle, double-tap to dash and swipe down to brake. Practice waits for each input. Tap **Race now** to skip. The field starts together, with the full dash charge and no rewards from practice. Replay from **How to play → Try the tutorial** on any save. This runs on Coral Coast and keeps your selected world for later.

Run `node scripts/build.mjs`, then `python scripts/touch-flow.py` with Playwright and Chromium installed to drive the lesson and a seeded knockout with touch events. Set `CHROME_BIN` to a local Chromium path if needed. On CPU-only runners, `SPARSE_DRAW=1` skips intermediate renders and is unsuitable for measuring performance.

## Marble collection

New players start with Sunburst. Returning players keep their equipped marble, including Sunny on older saves without an equipped key. Swipe through the category row in **Garage**, drag a marble to turn it, and use **Owned** to switch back to a favourite. Coins only buy cosmetics. Reef Glass, Galaxy, Lava and Gold keep their IDs and prices.

The six material families in `glass.js` share a shader. It traces a ray through a unit sphere and approximates the surroundings from each world's sky and road colours. Low uses six samples for the ribbons instead of eleven. The Garage shares the race renderer and caches icons. Character artwork remains attached to the rolling shell.

After a build, run `node scripts/preview.mjs /tmp/rollout.html` and `python scripts/test-glass.py /tmp/rollout.html` with Playwright to check old and new saves, touch rotation, purchase and equipment across reloads.

## Championship

Open **Profile**, tap a cup and race that world. Qualifying earns bronze, reaching the final earns silver, and a win earns gold. Previous cups count. Win gold in 1, 5 or 15 different worlds to earn Surge, Flare and Halo respectively. Find them in **Garage → Awards**. The same characters race as a shortcut hunter, a sprinter and a defensive driver. Equipping their paint never changes your stats.

In the solo knockout each world introduces its boss once in heat two, twice in heat three and three times in the final. Watch for the hesitation on pass two and the reversed sweep on pass three. Legacy ghost courses, friend rooms, Zen and daily trials keep their original layouts.

Close solo finishes replay once on a 3D timing strip. The strip re-creates the measured distance along the course, separates the two lanes for visibility and orients the rolling prints for the finish photo. The stripe marks the centre crossing. Tap to skip. Reduced motion skips the replay.

Run `node scripts/test-heats.mjs` and `node scripts/test-championship.mjs` for bypass and timing checks. After building, run `node scripts/preview.mjs /tmp/rollout.html` and `python scripts/test-tour.py /tmp/rollout.html` to check the championship and staged finish with Playwright.

## Tabletop racing and Zen

- In Worlds, select Pool Hall, Office Desk or Shoe Rack (worlds 12–14). All three are available from level one. Each has four knockout routes. All four heats have extra sections, with longer combinations in the last two heats.
- Tap **Zen** on the home screen for an endless solo run in the selected world. Both signature obstacles, jumps and offset bridges stay in play. Three more sections change on each circuit, cycling through seven shared obstacle types. There is no timer, elimination, coin collection or XP.
- Tap **Unstuck** at the top left or in Pause to pass the current challenge and roll on. On clear road it recentres you. A fall recovers automatically. The distance counter excludes skipped track. Choose **End Zen** in Pause to leave.
- In Coral Coast solo races and Zen the wooden deck banks through bends. Watch for the gold paddle on Breakwater and Coral Crossing. Ride it for a lift or stay on the open side.
- Collect a power on the solo racing line. Tap once or press E to activate it. Freeze stops up to three nearby bots for 1.2 seconds. Shatter breaks one for two seconds. Racers ahead have priority within 18 metres. A missed attack stays in your slot. Neither effect changes qualification counts or applies in friend rooms.
- Settings → Christmas jingles controls the synthesised bells in Garage previews, solo starts and celebrations. The default is on in December. An explicit choice persists with your existing audio levels. The effects volume and master mute apply.

## Snowfall Village and the Festive Pass

World 15 is available at level one year-round. Tap **Festive → Race Snowfall** for a four-heat knockout. From December 1 through January 6 inclusive (UTC), finish any knockout for 10 stars, plus 5 per heat cleared and 10 for winning. Completing a daily run earns 10. The six free milestones grant 235 coins in total and three permanent cosmetic marbles. New seasons reset stars only. Local saves keep existing coin, inventory and selection keys.

**Festive → Leaderboard** opens the daily time trial. Everyone races the same seeded Lantern Run until midnight UTC. Each run has a two-minute limit, base stats and no pickups or perks. Your best inputs and ghost stay on this device. Open the single-file preview for private offline races.

### Shared times for a local group

Build the client and run the matching service with Node 24 from the repository root.

```bash
node scripts/build.mjs
node server/board.mjs
```

Open http://127.0.0.1:8787/ in two browser profiles. Finish and tap **Share best replay** in each to compare scores. The server verifies the control sequence at 120 Hz, calculates the time and keeps only the best per daily alias. Tied times share a rank. The board shows the top 20 and reports individual placement on submission. Clients send an installation key and control sequence only when sharing. SQLite stores the UTC day, daily hash of the key and tick count. Old rows are removed on the next day's first request. No account or real name is required.

The service defaults to loopback and `winter.sqlite`. Configure `HOST`, `PORT` and `BOARD_DB` as needed. For a hosted version use HTTPS, a persistent volume outside dist and the same game revision on both sides. The web client defaults to `/api/winter`. To connect a packaged build set the `rollout-board` meta content to the full HTTPS API URL before building, and set `APP_ORIGIN` on the service to the exact app origin. A static build alone has no shared service. Replay checks cannot distinguish automation from human inputs or prevent multiple installations. The development server limits submissions by socket address. Review proxy rate limiting and load-test before public use.

Run `node scripts/test-board.mjs` for calendar, replay and ranking tests. For the browser integration check use `BOARD_DB=:memory: node server/board.mjs` and, in another shell, `CHROME_BIN=/path/to/chromium python3 scripts/test-winter.py` with Playwright installed. On software GL, `SPARSE_DRAW=1` skips some rendered frames during trials only.

## Solo obstacles

In every world, heat two, the final and Zen have two routes through a moving set. Follow the mint arrows to try the shortcut or use the open outside bend. See the [driving guide and shortcut tour](docs/World-Obstacles.md#shortcuts).

Each of the 15 worlds has three exclusive moving obstacles across four solo heats. Follow the teal chevrons for the outside line or time the inside coins. Later heats bring faster, closer encounters. Consecutive heats change obstacle families. Breakwater repeats the practice jump just beyond the opening boost. See the [complete obstacle guide](docs/World-Obstacles.md) for all 45 moves and the optional browser tour.

Run `node scripts/test-heats.mjs` to check 32 seeds per course, including fork contents and passable lanes. Run `node scripts/test-showcase.mjs` for the new combinations, floor contact and bypasses. Classic friend rooms, daily challenges and older best times keep their original layouts.

The headless `node scripts/test-field.mjs` check drives one seeded bot field through each of the 60 courses using the game physics. To verify the offline phone preview, follow Mobile review below, then run `CHROME_BIN=/path/to/chromium python3 scripts/test-tabletop.py /tmp/Rollout-Preview.html`. This uses Playwright touch events and debug positioning for loop transitions and pickups.

## Development & Web Build
```bash
npm install
npm run build        # outputs clean web assets to dist/
npm run cap:sync     # builds dist/ and syncs into android/
```

Open `index.html` via a local static server to test in a browser.

For a packaged mobile smoke test, build first with `node scripts/build.mjs`, then run `CHROME_BIN=/path/to/chromium node scripts/test-mobile.mjs` and `CHROME_BIN=/path/to/chromium node scripts/test-controls.mjs` (Node 24+, Chromium with WebGL). These simulate a phone browser; they do not replace testing on Android hardware.


## Mobile review

Run `node scripts/build.mjs`, then `node scripts/preview.mjs /tmp/Rollout-Preview.html` to make a local single-file build. Open it in a WebGL browser. Solo play works offline. Online rooms still require signalling and a working peer connection.

A new profile starts on Breakwater in Coral Coast. On a phone, acceleration is automatic. Drag anywhere to steer. Swipe up to jump, swipe down to brake, or keep the downward swipe held for a longer stop. Double-tap to dash. Tap once to spend a held pickup. You can steer with one thumb and use the other for any action. Pause → Settings lets you adjust sensitivity and which side wins when both thumbs turn. Use the daily button on the home screen to collect a reward.

Run `CHROME_BIN=/path/to/chromium python3 scripts/test-zen.py /tmp/Rollout-Preview.html` with Python Playwright to check recovery, loop transitions and obstacle changes. The test uses debug positioning to reach hazards and touch input to operate the controls.

With Python Playwright and WebGL Chromium installed, run `CHROME_BIN=/path/to/chromium python3 scripts/touch-flow.py` after building. The test drives a fresh profile through a real first heat using CDP touch contacts. It reads telemetry and the visible hazard cue, picks a perk, then changes quality and steering priority in heat two. The separate Node mobile suite uses debug shortcuts for isolated pickup and final-slot checks.

[Before](docs/Breakwater-Before.png) and [after](docs/Breakwater-Swipe.png) show the same seeded Breakwater course at 390 × 844 CSS pixels at full throttle about 26 units along the course. Bot positions can vary between runs.

## Building for Android (APK & Play Store AAB)
Requires **JDK 21** and the **Android SDK (API 36)** (or use the included GitHub Actions workflow `.github/workflows/android-build.yml`, which automatically builds and uploads both `rollout-debug-apk` and `rollout-release-aab`).

### 1. Sideload a Debug APK on your Android phone
```bash
npm run android:apk
# Output: android/app/build/outputs/apk/debug/app-debug.apk
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
```

The launcher calls the debug build **Rollout Mayhem**. Local builds use `tz.co.hanki.rollout.preview`. GitHub Actions adds the run ID and attempt because a fresh runner signs with a different debug key. Each hosted preview has separate saves and can coexist with Championship and the Play build. Use the same local debug keystore and package for in-place preview updates. The optional ads experiment keeps its own `.testads` suffix.

Older debug builds used the release ID `tz.co.hanki.rollout`. Keep those installed if they hold saves you need. Test a future Play install on another device if the old build blocks installation. The game does not migrate saves between packages.

### 2. Build a Signed Release AAB for Google Play Console
Set your keystore environment variables (never commit keystores to git):
```bash
export ROLLOUT_KEYSTORE_PATH=/path/to/rollout-release.keystore
export ROLLOUT_KEYSTORE_PASSWORD=...
export ROLLOUT_KEY_ALIAS=...
export ROLLOUT_KEY_PASSWORD=...

npm run android:aab
# Output: android/app/build/outputs/bundle/release/app-release.aab
```
To sign automatically in GitHub Actions, add repository secrets: `ROLLOUT_KEYSTORE_BASE64`, `ROLLOUT_KEYSTORE_PASSWORD`, `ROLLOUT_KEY_ALIAS`, and `ROLLOUT_KEY_PASSWORD`.

To change the Android package ID, update `appId` in `capacitor.config.json` and `applicationId` / `namespace` in `android/app/build.gradle`.

## Family Android release

Read [the Play checklist](store/PLAY.md) before uploading. The default APK and AAB exclude advertising libraries. A local month and year check limits Android room access and shared scores to adults. The check never writes a date of birth or sends it to the server. Mobile rooms use generated aliases. Existing local saves keep their keys.

Run `node scripts/test-postrace.mjs`, `node scripts/test-board.mjs` and `CHROME_BIN=/path/to/chromium python3 scripts/test-family.py` after building. The last check emulates the native JavaScript interface. For the optional shared leaderboard, see [Cloudflare D1 setup](cloudflare/README.md).
