# Rollout — 30-Marble Knockout (Android & Web)

A 3D Three.js 30-marble downhill knockout racing game packaged with Capacitor for the **Google Play Store** (`tz.co.hanki.rollout`) and playable in mobile/desktop browsers.

## Features
- **30-Marble Knockout**: 4 heats (`30 → 22 → 15 → 8 → 1`), 11 themed worlds, perk drafts, garage skins, 7-day daily reward streak, 3 daily missions, and friend multiplayer rooms.
- **Tactile 3D Visuals**: ACES Filmic sunlit lighting, procedural wood-plank & carved-stone tracks, segmented wooden-block guardrails, glossy glass marbles, a close chase camera, and swipe controls.
- **Native Android Polish**: Fullscreen immersive status bar, hardware Back button navigation, tactile haptics (jump, dash, win/knockout), background pause/resume lifecycle, and ergonomic portrait + landscape touch controls.

## Solo obstacles

Every world has four races. Consecutive heats change obstacle families. Boost pads and bends remain available as shared track features. On Coral Coast the first heat teaches currents, the second introduces swinging weights and rollers, the third starts with rising pistons and the final opens with a moving gap. Each new obstacle uses the same motion for drawing, contact and bot steering.

Run `node scripts/test-heats.mjs` to check 32 seeds per course, including fork contents and passable lanes. Classic friend rooms keep the prior generator.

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

With Python Playwright and WebGL Chromium installed, run `CHROME_BIN=/path/to/chromium python3 scripts/touch-flow.py` after building. The test drives a fresh profile through a real first heat using CDP touch contacts. It reads telemetry and the visible hazard cue, picks a perk, then changes quality and steering priority in heat two. The separate Node mobile suite uses debug shortcuts for isolated pickup and final-slot checks.

[Before](docs/Breakwater-Before.png) and [after](docs/Breakwater-Swipe.png) show the same seeded Breakwater course at 390 × 844 CSS pixels at full throttle about 26 units along the course. Bot positions can vary between runs.

## Building for Android (APK & Play Store AAB)
Requires **JDK 21** and the **Android SDK (API 35)** (or use the included GitHub Actions workflow `.github/workflows/android-build.yml`, which automatically builds and uploads both `rollout-debug-apk` and `rollout-release-aab`).

### 1. Sideload a Debug APK on your Android phone
```bash
npm run android:apk
# Output: android/app/build/outputs/apk/debug/app-debug.apk
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
```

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
