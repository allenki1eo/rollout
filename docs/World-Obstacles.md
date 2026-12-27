# Rollout obstacle guide

Solo knockout introduces a different lead obstacle in alternating heats. A third moving obstacle changes the line through every world, including Zen. The first heat leaves a longer landing area. The final links four moves at a time.

Watch the arrow beside the obstacle name. The teal chevrons and outer coin line mark a bypass. Inside coins reward a well-timed jump or pass. For the paper doors, follow the opening itself.

| World | Heats 1 and 3 | Heats 2 and 4 | New solo and Zen obstacle |
|---|---|---|---|
| Toy Box | Cross behind the toy train | Hop over a fallen domino | Pass under the high bouncing die |
| Jungle Temple | Dash under the stone jaw | Sidestep the rolling boulder | Cross behind sinking stone steps |
| Candy Canyon | Slip under stretched taffy | Ride a gumdrop for a spring jump | Slip underneath the spinning candy wheel |
| Frost Peak | Read the ripple of falling icicles | Leap over a sliding curling stone | Jump the second sliding ice floe |
| Neon Night | Clear both low beams together | Pass under the climbing drone | Wait for the pulse bars to sink |
| Coral Coast | Time the lifting harbour boom | Jump the crest of a reef breaker | Follow the second swinging buoy |
| Copperworks | Dodge the rotating gear teeth | Countersteer against the magnet | Cut under the rising twin press |
| Orbital Observatory | Pass beneath the higher moon | Escape the swirling gravity well | Wait for the tail of the comet |
| Hero Rooftops | Pass under a crane girder | Steer into a rooftop crosswind | Pass beneath the swinging crate |
| Zen Courtyard | Wait for the bamboo to tip up | Track the opening between sliding screens | Jump the rolling drum |
| Molten Foundry | Pass between molten pours | Weave around sequential fire vents | Slip past the lifting forge hammer |
| Pool Hall | Jump the extending cue | Read the bank shot off the cushion | Take the outside of the break shot |
| Office Desk | Race under the open stapler | Hop over a rolling pencil | Follow the falling keys |
| Shoe Rack | Skip a swinging shoelace | Stay off the stamping shoe's tread marks | Hop over the rolling shoe brush |
| Snowfall Village | Cut behind a snowplow | Thread the gap between revolving presents | Cut behind the sliding snowmen |

## Shortcuts

Heat two and the final each contain one split. Zen includes it on every circuit. Choose a lane before the divider. The outside bend is longer and stays clear. Mint arrows mark the shortcut, where a clean pass or a launch adds speed. Jumping after the divider keeps you in your chosen lane.

| World | Shortcut | Driving tip |
|---|---|---|
| Pool Hall | Ball return | Take the glass tube and steer around the rolling eight ball. |
| Office Desk | Paper feed | Counter the fan and jump the sliding printer tray. |
| Shoe Rack | Spring sole | Stay grounded at the heel for a bounce over the moving lace. |
| Coral Coast | Tide bridge | Follow the glass channel down to the rising bridge. Stay on it to launch across the opening. |
| Toy Box | Block lift | Catch the platform on the upswing for the strongest boost. |
| Snowfall Village | Sleigh run | Jump the marked ice seam and look for the crossing sleigh. |
| Jungle Temple | River ford | Jump the rolling log as it comes toward you. |
| Candy Canyon | Waffle press | Wait for the press to lift and dash underneath. |
| Frost Peak | Ice chute | Avoid oversteering and jump between the hazard stripes. |
| Neon Night | Phase tunnel | Jump the pulse when it drops near the floor. |
| Copperworks | Flux rail | Stay close to the centre between the magnetic coils for maximum speed. |
| Orbital Observatory | Orbit sling | Steer against the sideways pull on the way to the launch. |
| Hero Rooftops | Air duct | Stay on the grate and ride the gust. |
| Zen Courtyard | Water mill | Pass while the bamboo scoop is raised. |
| Molten Foundry | Cast iron | Steer past the swinging ladle or jump over its rim. |

For a quick drive, run `node scripts/build.mjs` then `node scripts/preview.mjs /tmp/Shortcuts.html --splits`. The tour opens the world picker with every route available and keeps progress in memory. Select a world, tap **Try shortcut**, then pause and choose **Shortcuts** to change worlds. The ordinary build retains progression and first-run coaching.

Run `node scripts/test-detours.mjs` to simulate both lanes, commitment at the divider, moving contacts and the rejoin. Run `python scripts/test-split-tour.py /tmp/Shortcuts.html` with Playwright to check touch input, recovery and profile isolation. Run `python scripts/test-splits.py /tmp/Rollout-Preview.html` on the ordinary single-file build for a camera check at each mechanism.

## Shared obstacles

Pendulums, rising drums, rollers, shutters, bouncing balls, side punches and slalom gates still appear in the course rotation. Tracks also use pegs, bumpers, spinners, sliding blocks, presses, gaps, half-width bridges, crosscurrents, slick ice and sticky surfaces. Narrow lanes, forks, bends, chicanes, launch pads and boosts shape the approach. Breakwater teaches touch controls before its first harbour boom.

## Try a specific move

Run the following commands from the repository root.

```sh
node scripts/build.mjs
node scripts/preview.mjs /tmp/Rollout-Worlds.html
node scripts/preview.mjs /tmp/Rollout-Obstacle-Tour.html --tour
```

Open the tour in a WebGL browser. Choose a world and tap an obstacle to start the field on its approach. Pause and choose Obstacle tour to switch. Full race starts from the grid. The tour uses a fixed seed for the short approaches, unlocks all worlds for review and keeps progress in memory. It is excluded from dist and the standard single-file build.

## Verify the courses

```sh
node scripts/test-heats.mjs
node scripts/test-field.mjs
node scripts/test-board.mjs
CHROME_BIN=/path/to/chromium python3 scripts/test-worlds.py /tmp/Rollout-Worlds.html
CHROME_BIN=/path/to/chromium python3 scripts/touch-flow.py
```

The Python checks need Playwright. The first captures each obstacle from seven metres away in a temporary instrumented copy of the ordinary preview. The second drives a fresh race using touch input. The screenshots below use Low graphics and a 390 by 740 viewport.

| Coral Coast | Office Desk | Orbital Observatory |
|---|---|---|
| ![Wave crest with the right lane open](Reef-Break.png) | ![Open stapler](Desk-Stapler.png) | ![Two orbiting moons](Twin-Moons.png) |

## Compatibility

Classic friend rooms retain their previous courses. Zen includes both signature mechanisms and the split. The Snowfall daily trial stays on its original first heat. Rendering, bot guidance and collision checks use the same timed course definitions. The daily replay verifier reads the same source. Rebuild the optional Worker physics with `node scripts/worker-physics.mjs` before using it with this client. Switch clients and server together at a UTC day boundary to avoid mixing layouts. The device ignores pre-update daily ghosts on the revised course. Save keys, coins, unlocks and owned marbles are unchanged.
