# Embermoth: Lanternfall

[![Best Arcade Game](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![Rank](https://make.fun/badge/best-arcade-game-20261201-2000/herusetiawan27/embermoth-lanternfall/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![Reward](https://make.fun/badge/best-arcade-game-20261201-2000/herusetiawan27/embermoth-lanternfall/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

An original night-garden arena survival game in a single page of Canvas 2D.
You are **Pip**, a brass firefly — the Emberkeeper — defending the **Great
Lantern** at the centre of the garden. Gloommoths creep in to gnaw its light
away, cinderwasps dart at you, umbralbats swoop, spitters lob gloom from the
dark, and every fifth wave the vast **Duskmaw** stirs. The garden falls when
your three hearts are gone *or* the lantern's light is eaten to nothing.

All art is drawn procedurally on the canvas (no image files) and all sound —
effects plus a slow synthesized ember-waltz — is generated with WebAudio.

## Play it

```sh
node serve.ts
# then open http://localhost:8080
```

## Controls

| Input | Action |
| --- | --- |
| WASD / arrow keys | Fly |
| Mouse | Aim |
| Hold click / Space | Ember bolts |
| Shift / right-click | Dash (i-frames; burns what it crosses) |
| P | Pause |
| M | Mute |
| R / click | Restart on the game-over screen |
| 1 / 2 / 3 or click | Choose a gift between waves |

## Scoring

- Each foe felled pays its base value times the **combo multiplier** — chain
  kills within 3 seconds to raise it, up to ×8.
- Enemy orbs that *just* miss you pay a **+15 graze** bonus.
- Holding a wave pays **100 × the wave number**.
- Kills drop **Starlight Sap** that drifts toward you; between waves the
  lantern offers one of three gifts from a pool of ten (Twin Flames,
  Piercing Sparks, Rekindle the Lantern, Nova Charm, Swift Wings,
  Rapid Ember, Sap Magnet, Heart of the Garden, Thick Glass, Ember Trail).

## Layout

- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to the
  output directory and writes `dossier.json` with the kit library.
- `serve.ts` — a tiny local server for playing the game.
- `game/index.html` — the page.
- `game/src/` — the game itself, in plain ES modules: `config` (tuning),
  `random` (seeded RNG), `input`, `audio` (synth SFX + music), `waves`
  (wave composition), `upgrades` (the ten gifts), `world` (simulation),
  `sprites` (procedural character art), `render` (frame painter + HUD +
  screens), `shots` (posed scenes for the screenshots), `main` (bootstrap
  and frame loop).
- `screenshots/` — four captures of the game, referenced by `shots.json`.
- `vendor/makefun-game.ts` — the kit's dossier library, vendored unchanged.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```
