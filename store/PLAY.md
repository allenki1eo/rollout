# Rollout 1.0.0 · Android release checklist

Package `tz.co.hanki.rollout` · version code 3 · Android 16 target (API 36) · Android 7.0 minimum (API 24) for Play automatic protection.

## Sign the bundle on your computer

Extract the entire kit. Open a terminal in the folder containing `SignRollout.java` and `Rollout-unsigned.aab`. Use JDK 21. Keep passwords and private keys on your own computer.

- If this package has never been registered with an upload key, run `java SignRollout.java --new`. Enter a strong unique password at the prompts. The key is created at `.rollout/upload.p12` inside your home folder with alias `upload`. Back up the key and password privately, in separate locations.
- If the package already has an upload key, use that key. Run `java SignRollout.java "/path/to/your-keystore" yourAlias`. Check its certificate fingerprint against Play Console → App integrity before upload. Never substitute a debug key.
- The helper verifies signed entries and writes `Rollout-upload.aab`. Keep that file for Play App Signing. The separate debug APK is for local testing. Never submit the APK or the unsigned bundle.
- In the repository, `node scripts/check-aab.mjs Rollout-upload.aab bundletool.jar` validates the manifest, assets and signature using a local Google bundletool JAR and JDK. Reserve `--unsigned-review` for inspecting an unsigned artifact.

## Console preparation

- Use the supplied title, short description and full description in google-play.txt. Category is Racing. Add the icon, feature graphic, phone screenshots, support email and developer identity. The screenshots are from the game in a touch browser. Confirm they accurately represent the Android build.
- The standard APK and release AAB have no ads, purchases, advertising ID or ad SDK. The developer-only debug flag `-ProlloutTestAds=true` creates a separate test package with Google demo units. Do not distribute that experiment to children or use its settings for this release.
- Select the age groups the game really serves, including children. Review the Families policy, content rating, online interactions, user-generated content and data practices. The Android app checks age locally before online connections. Children and unknown ages have offline races, daily personal runs and Zen. Adults can use private rooms. The local decision lasts for one app session. It is not identity verification.
- Review privacy.html with the actual developer contact and hosting details. Publish a publicly accessible, non-geoblocked HTML policy before submitting the listing. In the game the policy is under Settings → Privacy. This kit does not publish a site.
- Complete Data safety using the actual shipped behavior. Review peer signalling, STUN, network addresses, generated alias, room participation and device-only saves. The supplied Android build has no shared leaderboard endpoint. Before enabling it, also review daily pseudonyms, input replay verification, hosting logs and retention. There is no account sign-in. Testers can open the game and play offline. To review rooms they need two adult sessions and a room code.
- Test on real phones, including a lower-memory model, edge-to-edge displays, rotation, backgrounding, hardware Back, airplane mode and two-device rooms. Run Play's pre-launch report. For personal developer accounts created after 13 November 2023, plan a closed test with at least 12 continuously opted-in testers for 14 days before applying for production access.
- Check package ownership, version code availability, app signing and the production access status in the developer account. Rebuild with an increased version code if a prior upload used code 3.

## Primary references

- https://developer.android.com/google/play/requirements/target-sdk
- https://developer.android.com/studio/publish/app-signing
- https://support.google.com/googleplay/android-developer/answer/9893335
- https://support.google.com/googleplay/android-developer/answer/9859455
- https://support.google.com/googleplay/android-developer/answer/14151465
