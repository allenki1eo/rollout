# Rollout design notes

Rollout is still a 30-marble knockout: four heats, a shrinking qualifying field, and one winner. Coral Coast opens at sunset. Each group of crosscurrents starts with a translucent arch and alternating arrows painted on the track. The open centre keeps the path ahead visible.

## Driving on a phone

New players start on Breakwater. A short countdown leads straight into the first heat. A small prompt teaches steering, jumping and dashing. The yellow marker follows the marble and its ring stays on the deck during a jump. Near a hazard the HUD gives the distance and direction. Rank and the cut stay at the top. Audio lives in Settings.

The camera follows the road height with a fraction of the marble’s rise. Contact shadows follow the slope on every quality setting. Landing pulses the ring, a pass flashes beside the rank, and the short trail is reserved for boosts. Shake defaults off. After a solo finish the remaining bots simulate faster until the cut. Multiplayer keeps the original clock.

On the home screen the selected world fills the artwork area. Race now starts the countdown. Daily rewards and missions open on request. The Garage sells cosmetic finishes for earned coins. Its Powers tab describes free pickups.

## Sessions

Play again is on the knockout and the podium. Progress (coins, skins, level, worlds, stars, best place, audio, graphics) is saved. On CrazyGames that goes through the SDK data module. Anywhere else it falls back to localStorage. If a player already had a local save and later opens the game on CrazyGames, those keys are copied into the data module once.

## Graphics

The game picks low graphics on very small devices, medium on phones and modest memory, and high otherwise. Low uses pixel ratio 1, contact shadows only, and fewer sparks and scenery pieces. Medium keeps small shadows and a 1.15 pixel-ratio cap. High caps the pixel ratio at 1.5. Settings is available from the menu and while paused. Volume, camera shake, touch sensitivity, steering priority, and an FPS counter are saved there too.

Settings also stores the control layout. Arrow keys are the default: Up accelerates, Down brakes, Left and Right steer, Space jumps, Shift dashes. WASD is the same set with the letters first. Custom rebinds each action to a primary key and an optional second key. Bindings use the physical key and show the letter the keyboard prints. Holding accelerate adds a push that fades out by speed 24, and steering gets looser, so the extra speed is a line choice. Brake scrubs down to a crawl. Dash stays a separate charged burst. Coral Coast uses a timber deck and painted rails. Chevrons there mark boosts and currents. The phone course is one touch surface. Speed is automatic. Drag to turn, swipe up to jump and down to brake. A short flick slows the marble briefly. Holding down keeps braking. Double-tap to dash. A single tap uses the current pickup after the 285 ms double-tap window. A second thumb can act without interrupting an ongoing turn. If both turn, the side selected in Settings gets priority. The old layout preference is superseded by gestures for everyone. Sensitivity, handedness and storage keys stay the same. The right mouse button accelerates. Hints, the coach, and How to play read the current keys.

A profile chip on the menu holds the player name, a marble color, and games, wins, best place, level, and coins. When the CrazyGames user module is available and the player is logged in, the chip uses that username and avatar. Otherwise it keeps a guest profile on the device. Sign-in is a button that calls the SDK auth prompt. It never opens by itself.

## Sound

Effects and music are still synthesized in WebAudio. There is a rising combo blip. Music and effects keep separate mute buttons. Ads mute only once an ad actually starts, and the context resumes on the next tap after the page was hidden. CrazyGames `settings.muteAudio` silences both buses on top of those sliders and does not rewrite the saved volumes. The listener is `addSettingsChangeListener`.

## Multiplayer

Friends rooms hold up to 8 people. Bots fill the rest, and the host can start whenever. Creating a room calls `updateRoom`, `inviteLink`, and `showInviteButton` with the room code. Leaving calls `hideInviteButton` and `leftRoom`. The copied invite is the SDK link. `getInviteParam('room')` and `inviteParams` join that lobby on load, and `isInstantMultiplayer` creates one. Signalling is the public PeerJS broker at `0.peerjs.com`. Midgame ads run between rounds only, and a request during a multiplayer race is ignored so the room stays up.


## Mobile race program
The returning-player menu puts the course name and Race now near the thumb. The ticket opens a compact World view with the four solo heat names and level locks. Worlds use local WebP previews. The picker uses illustrated miniature scenes, including eight new covers for the later worlds.

Solo worlds use a distinct set of obstacles per heat. A seed controls section order, lanes, turns, obstacle speeds and phases. Toy Box teaches boost lines and bumper timing; Savanna adds alternating clay pockets; Candy Canyon chains bumpers and an aerial coin line; Frost Peak alternates ice with clean recovery sections; Neon Night alternates launch lanes and full-track gaps. Each world retains four knockout heats. Friend rooms keep the prior seeded course generator and existing race protocol.

## Garage, pickups, and new courses
- The garage has a catalog, collection filter, and equipped state. Purchases show the remaining balance before confirming, and equipping is separate. All skins are cosmetic and use the same physics. Existing coins, purchased marbles, and equipped-skin saves are retained. Reef Glass, Patina, and Tide Pool round out the catalog.
- In solo races collect Freeze, Shatter, Shield, Magnet or Nitro and trigger one with a single tap (or E unless rebound). Only one can be held or active. Freeze and Shatter temporarily disable local bots. Shield blocks one hard rail impact or expires after 12 seconds. Magnet attracts nearby coins for 7 seconds. Nitro gives one burst. Slots reset each heat. Friend rooms do not gain any solo pickup effects.
- Coral Coast brings a lighthouse skyline, coral stacks, and marked alternating cross-current strips. Copperworks brings a foundry skyline and staggered press gates. The 15 worlds offer 60 named solo heats total, in the same 30-marble knockout format. Illustrations are local WebP cards; the tracks and props are rendered in real time.
