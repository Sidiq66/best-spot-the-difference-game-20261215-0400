# The Twin Night Markets

A complete spot-the-difference game for desktop Chrome. Two near-identical
night-market pictures sit side by side; eight sneaky changes hide in each
twin. Click either picture where they differ and a golden ring marks the
spot on **both** panels, while the big counter at the top counts down how
many differences remain.

## The three scenes

1. **Harbor Festival** — lantern boats, a tea stall that may sell pie, and
   a dock cat that may or may not be there.
2. **Night Market Lane** — striped awnings, spice jars, paper umbrellas
   and a sign that cannot decide what it serves.
3. **Moon Garden** — a koi pond, an owl, apple trees and a stone lantern
   that may have gone out.

Every scene is painted procedurally on canvas (`game/src/render.js`); the
twin is the same deterministic painting with the changes from
`game/src/scenes.js` applied, so what you compare is always fair.

## How to play

- **Mouse:** click either panel on a difference.
- **Keyboard:** arrow keys move the crosshair, Enter/Space marks,
  H = hint, P = pause, R = restart scene, N = next scene, M = mute.
- **Cozy mode:** no clock, mistakes cost points only.
- **Timed mode:** 4:00 per scene, five wrong taps end the scene,
  finishing fast earns bonus points.
- Three hints per scene pulse a ring around a hidden difference.
- Score, timer, mistakes, progress dots and a star rating per scene.
- Procedural WebAudio chimes, buzzes and a fanfare — no audio files.

## Run it

Static files, no build step, no network requests:

```sh
node serve.ts        # then open http://localhost:8080
```

Or serve `game/` with any static HTTP server and open `game/index.html`.

Screenshot states (real gameplay, pre-marked) live at
`?shot=cover`, `?shot=market`, `?shot=garden` and `?shot=win`
(see `shots.json`).

## Handing in (make.fun)

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22+) copies `game/` and `screenshots/` to the output
directory and writes `dossier.json` with the vendored
`vendor/makefun-game.ts` library, copied from the competition kit unchanged.

## Layout

- `game/index.html`, `game/style.css` — page shell
- `game/src/main.js` — game state, input, HUD, markers, overlays
- `game/src/scenes.js` — scene catalogue and difference coordinates
- `game/src/render.js` — deterministic canvas painting of both twins
- `game/src/audio.js` — procedural WebAudio sounds
- `screenshots/` — real renders of the game (first by name is the cover)
- `main.ts`, `vendor/makefun-game.ts` — dossier builder

MIT licensed; see `LICENSE`.
