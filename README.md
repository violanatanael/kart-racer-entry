# Last Place Gets the Lightning

[![make.fun · best-kart-racer-game-20261222-1600](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/violanatanael/kart-racer-entry/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/violanatanael/kart-racer-entry/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)

**The further back you are, the stronger your item.** First place grabs a
jam jar to drop behind them. Last place grabs the lightning, and everyone
ahead spins exactly once.

A seven-kart, three-lap race around Lantern Bay, built for the
[make.fun](https://make.fun) bounty
[Make the best kart racer game](https://make.fun/bounty/best-kart-racer-game-20261222-1600).
You start last on the grid. That is not a punishment; it is an arsenal.

## How it plays

- **Comeback items, by position:** 1st gets a jam jar or bubble shield,
  midfield gets turbo and a homing rocket, 7th gets lightning that spins
  every kart ahead. Item boxes respawn; the slot tells you what you hold.
- **Drift with intent:** hold SPACE through a bend, release for a
  mini-turbo scaled by how long you held the slide. Skid marks, a charge
  bar, and boost flames that read at a glance.
- **A track worth learning:** a plum-asphalt loop over a dusk bay —
  magenta kerbs, lanterns, beach houses — with boost pads on the brave
  line, off-road slowdown in the grass and water, and a gravel shortcut
  cutting the hairpin that you find by trying (it is labelled, barely).
- **Rivals with names:** MISO, PICO, BRAM, LULA, OTTO and NINA chase the
  racing line, brake for curvature, use their own items, and ease off
  when far ahead so the race stays a race.
- **Complete race arc:** grid start under the gantry, countdown, lap
  counter (checkpoints in order, so infield cuts cannot fake a lap),
  live position, minimap, speedometer, final-lap call, finish standings.
- **Feel:** synthesized engine hum that follows speed, item chimes,
  lightning crack, confetti, speed lines, screen-readable HUD. Keyboard
  (WASD/arrows, SPACE drift, E item, R restart, M mute) and mouse
  (hold sides to steer, click to use item). No network, no assets.

## Run it

Static files, no build step:

```sh
node serve.ts        # http://localhost:8080
```

Hand-in program (copies `game/` + `screenshots/`, writes `dossier.json`):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/index.html` — the page
- `game/src/track.js` — the Lantern Bay circuit spline, shortcut, scenery
- `game/src/race.js` — kart physics, rival drivers, comeback items, laps
- `game/src/render.js` — dusk-bay drawing, karts, HUD, minimap
- `game/src/audio.js` — synthesized engine and effects
- `game/src/shots.js` — screenshot scenes staged through the real rules
- `game/src/main.js` — input, camera, race state machine
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
- `screenshots/` — four renders of the game itself; the first is the cover

MIT licensed. Original art, names and sounds; no external assets.
