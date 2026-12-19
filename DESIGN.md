# Rollout design notes

Rollout is still a 30-marble knockout: four heats, a shrinking qualifying field, and one winner. The toy-box look, worlds, skins, and upgrade picks stay. This pass makes the race feel like a game you restart on purpose, and makes the build something CrazyGames can review.

## Feel

Hits were correct and quiet. Hard landings, bumpers, pegs, and marble clashes now throw a small spark burst, kick the camera, and (on the big ones) hold the sim for a few frames. Dashes and high speed leave a short trail behind the marble you are watching. Only that marble gets a trail, and sparks come from one shared point cloud, so phones are not drawing thirty ribbons.

Coins, close overtakes, clean gap landings, and bumper pops feed one combo. The chain fades if you go quiet for a couple of seconds. A big chain is a happy-time moment, and the best chain pays a few extra coins at the end. Place is still what knocks you out. The combo is the reason to take the risky line.

## Difficulty

Bots now have a personality (safe lane, balanced, or the fast lane with the spinner) and a skill that scales with the heat. Heat 1 is a loose pack. The final is a sharp one. In solo, bots far ahead of you ease off a little and bots buried in the back get a small shove, so the photo at the line stays crowded. They do not get a boost for being near you in multiplayer.

## First thirty seconds

A brand-new player skips the menu and drops into heat 1. A yellow ring and a YOU tag sit on their marble, and a named rival wears a small tag of their own. A coach card points at that ring and asks for a steer or an accelerate, then a jump, then a dash, then gets out of the way. Skip is always there. Every solo race starts the same way: Play goes straight to the countdown, and the first upgrade pick waits until heat 2, so the opening is driving, not a menu. Marbles unlock with coins only; the build has no rewarded-ad buttons, since Basic Launch serves no ads. Pause is P only, because Escape leaves CrazyGames fullscreen. The daily reward waits until that first race is over, and invite links and instant multiplayer skip it. It opens by itself at most once each day, and only when a reward is ready. The Daily chip on the menu opens the sheet any time. The streak pays through day 7, then the next day starts day 1 of the next cycle, and a week badge counts finished cycles. After that, the menu offers the streak, three missions that change with the local date, and one weekly goal. Solo races also name a rival marble, leave a shield orb and a magnet orb after the coach is done, and pay the combo for a close graze. A photo finish in solo can briefly slow down. Multiplayer does not.

## Sessions

Play again is on the knockout and the podium. Progress (coins, skins, level, worlds, stars, best place, audio, graphics) is saved. On CrazyGames that goes through the SDK data module. Anywhere else it falls back to localStorage. If a player already had a local save and later opens the game on CrazyGames, those keys are copied into the data module once.

## Graphics

The game picks low graphics on very small devices, medium on phones and modest memory, and high otherwise. Low uses pixel ratio 1, no shadows, and fewer sparks and scenery pieces. Medium keeps small shadows and a 1.15 pixel-ratio cap. High caps the pixel ratio at 1.5. Settings and the pause screen can switch it. Volume, camera shake, touch sensitivity, joystick side, and an FPS counter are saved there too.

Settings also stores the control layout. Arrow keys are the default: Up accelerates, Down brakes, Left and Right steer, Space jumps, Shift dashes. WASD is the same set with the letters first. Custom rebinds each action to a primary key and an optional second key. Bindings use the physical key and show the letter the keyboard prints. Holding accelerate adds a push that fades out by speed 24, and steering gets looser, so the extra speed is a line choice. Brake scrubs down to a crawl. Dash stays a separate charged burst. The course wears a dashed chevron down the middle and a line of props just outside the rails, so the chase view reads as a track. On a phone the default has dedicated Go, Brake, Jump and Dash buttons, plus a drag-to-steer pad. Go and Brake are held; Jump and Dash are tapped. The optional Gestures layout keeps the original swipe up/down and double-tap Go gestures. Both layouts can mirror the steering side. The right mouse button accelerates. Hints, the coach, and How to play read the current keys.

A profile chip on the menu holds the player name, a marble color, and games, wins, best place, level, and coins. When the CrazyGames user module is available and the player is logged in, the chip uses that username and avatar. Otherwise it keeps a guest profile on the device. Sign-in is a button that calls the SDK auth prompt. It never opens by itself.

## Sound

Effects and music are still synthesized in WebAudio. There is a rising combo blip. Music and effects keep separate mute buttons. Ads mute only once an ad actually starts, and the context resumes on the next tap after the page was hidden. CrazyGames `settings.muteAudio` silences both buses on top of those sliders and does not rewrite the saved volumes. The listener is `addSettingsChangeListener`.

## Multiplayer

Friends rooms hold up to 8 people. Bots fill the rest, and the host can start whenever. Creating a room calls `updateRoom`, `inviteLink`, and `showInviteButton` with the room code. Leaving calls `hideInviteButton` and `leftRoom`. The copied invite is the SDK link. `getInviteParam('room')` and `inviteParams` join that lobby on load, and `isInstantMultiplayer` creates one. Signalling is the public PeerJS broker at `0.peerjs.com`. Midgame ads run between rounds only, and a request during a multiplayer race is ignored so the room stays up.


## Mobile race program
The returning-player menu puts the course ticket and Race now near the thumb. The ticket opens a compact World view with the four solo heat names and level locks. All five worlds use original GPT Image miniature dioramas, optimized as local WebP art; the race itself is still real-time 3D.

Solo worlds now have ordered obstacle recipes, while seeded variation still controls lanes, turns and obstacle phases. Toy Box teaches boost lines and bumper timing; Savanna adds alternating clay pockets; Candy Canyon chains bumpers and an aerial coin line; Frost Peak alternates ice with clean recovery sections; Neon Night alternates launch lanes and full-track gaps. Each world retains four knockout heats. Friend rooms keep the prior seeded course generator and existing race protocol.

## Garage, pickups, and new courses
- The garage has a catalog, collection filter, and equipped state. Purchases show the remaining balance before confirming, and equipping is separate. All skins are cosmetic and use the same physics. Existing coins, purchased marbles, and equipped-skin saves are retained. Reef Glass, Patina, and Tide Pool round out the catalog.
- In solo races after the tutorial, collect Shield, Magnet or Nitro and trigger one with Power (or E unless rebound). Only one can be held or active. Shield blocks one hard rail impact or expires in 12 seconds; Magnet attracts nearby coins for 7 seconds; Nitro is one burst. Slots reset each heat. Friend rooms do not gain any solo pickup effects.
- Coral Coast brings a lighthouse skyline, coral stacks, and marked alternating cross-current strips. Copperworks brings a foundry skyline and staggered press gates. The seven worlds offer 28 named solo heats total, in the same 30-marble knockout format. Illustrations are local WebP cards; the tracks and props are rendered in real time.
