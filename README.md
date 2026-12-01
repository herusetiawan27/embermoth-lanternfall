# Embermoth: Lanternfall

[![make.fun bounty](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/herusetiawan27/embermoth-lanternfall/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/herusetiawan27/embermoth-lanternfall/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

An original night-garden arcade game, built for make.fun's
[best arcade game bounty](https://make.fun/bounty/best-arcade-game-20261201-2000).

You are Pip, the Emberkeeper — a brass firefly sworn to the Great Lantern,
the valley's last light. Every night the gloom sends its moths to snuff it:
fluttering **gloommoths** that gnaw at the glass, darting **cinderwasps**,
swooping **umbral bats**, and **spitters** that lob gloom from the dark.
Burn them back with ember bolts, gather the starlight sap they drop, and
choose a gift after every wave — twin flames, piercing sparks, a nova
charm, a rekindled lantern. Every fifth wave, the **Duskmaw** comes: a moth
the size of a harvest moon. The night ends when your three hearts are spent
or the lantern's light is — whichever the dark reaches first.

## Play

```sh
node serve.ts   # then open http://localhost:8080
```

Or serve `game/` with any static file server and open `game/index.html`.

- **WASD / arrows** — fly · **mouse** — aim · **hold click / space** — ember bolts
- **Shift / right click** — dash (brief, and it burns what you pass through)
- **1 / 2 / 3 or click** — choose a gift between waves · **P** — pause · **M** — sound
- Kills in quick succession raise your combo multiplier; letting a gloom orb
  slip past *just* wide is a graze, and grazes pay.

## Layout

- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to the
  output directory and writes `dossier.json` with the vendored library.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.
- `game/` — the game itself, plain static files, no build step, no network:
  - `index.html` — the page
  - `src/config.js` — every tuning number in one place
  - `src/world.js` — the simulation: keeper, lantern, foes, bolts, sap, score
  - `src/waves.js` — what each wave sends, and the Duskmaw's habits
  - `src/upgrades.js` — the gifts offered between waves
  - `src/sprites.js` — every creature drawn in canvas paths (no image files)
  - `src/render.js` — the garden, the HUD and the screens
  - `src/audio.js` — all sound synthesised with WebAudio (no audio files)
  - `src/input.js` — keyboard and mouse, as one control object
  - `src/shots.js` — the deterministic scenes behind `?shot=` for screenshots
  - `src/main.js` — boot, the fixed-step loop, and the screen flow
- `screenshots/` — real renders of the game, staged by `shots.json`.
- `serve.ts` — a tiny local server for play-testing.

MIT licensed.
