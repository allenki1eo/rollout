# Rollout — 30-Marble Knockout (Android & Web)

A 3D Three.js 30-marble downhill knockout racing game packaged with Capacitor for the **Google Play Store** (`tz.co.hanki.rollout`) and playable in mobile/desktop browsers.

## Features
- **30-Marble Knockout**: 4 heats (`30 → 22 → 15 → 8 → 1`), 7 themed worlds, perk drafts, garage skins, 7-day daily reward streak, 3 daily missions, and friend multiplayer rooms.
- **Tactile 3D Visuals**: ACES Filmic sunlit lighting, procedural wood-plank & carved-stone tracks, segmented wooden-block guardrails, glossy glass marbles, dynamic downhill camera with steering roll & FOV surge, and a glassmorphic arcade HUD.
- **Native Android Polish**: Fullscreen immersive status bar, hardware Back button navigation, tactile haptics (jump, dash, win/knockout), background pause/resume lifecycle, and ergonomic portrait + landscape touch controls.

## Development & Web Build
```bash
npm install
npm run build        # outputs clean web assets to dist/
npm run cap:sync     # builds dist/ and syncs into android/
```

Open `index.html` via a local static server to test in a browser.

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
