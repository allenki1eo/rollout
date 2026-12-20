# Rollout obstacle guide

In solo knockout, each world teaches two moves. The first returns in heat three, the second in the final. The last two heats have three encounters per section instead of two. Timing, spacing and the starting side vary with the seed. The last encounter can stay on the same side to break the zigzag rhythm.

Watch the arrow beside the obstacle name. The teal chevrons and outer coin line mark a bypass. Inside coins reward a well-timed jump or pass. For the paper doors, follow the opening itself.

| World | Heats 1 and 3 | Heats 2 and 4 |
|---|---|---|
| Toy Box | Cross behind the toy train | Hop over a fallen domino |
| Jungle Temple | Dash under the stone jaw | Sidestep the rolling boulder |
| Candy Canyon | Slip under stretched taffy | Ride a gumdrop for a spring jump |
| Frost Peak | Read the ripple of falling icicles | Leap over a sliding curling stone |
| Neon Night | Clear both low beams together | Pass under the climbing drone |
| Coral Coast | Time the lifting harbour boom | Jump the crest of a reef breaker |
| Copperworks | Dodge the rotating gear teeth | Countersteer against the magnet |
| Orbital Observatory | Pass beneath the higher moon | Escape the swirling gravity well |
| Hero Rooftops | Pass under a crane girder | Steer into a rooftop crosswind |
| Zen Courtyard | Wait for the bamboo to tip up | Track the opening between sliding screens |
| Molten Foundry | Pass between molten pours | Weave around sequential fire vents |
| Pool Hall | Jump the extending cue | Read the bank shot off the cushion |
| Office Desk | Race under the open stapler | Hop over a rolling pencil |
| Shoe Rack | Skip a swinging shoelace | Stay off the stamping shoe's tread marks |
| Snowfall Village | Cut behind a snowplow | Thread the gap between revolving presents |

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

Classic friend rooms and endless Zen omit the new mechanisms. Rendering, bot guidance and collision checks use the same timed course definitions. The daily replay verifier reads the same source. Rebuild the optional Worker physics with `node scripts/worker-physics.mjs` before using it with this client. Switch clients and server together at a UTC day boundary to avoid mixing layouts. The device ignores pre-update daily ghosts on the revised course. Save keys, coins, unlocks and owned marbles are unchanged.
