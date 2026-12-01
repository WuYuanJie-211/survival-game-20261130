# DRIFTWOOD — Survive Three Nights

[![best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/WuYuanJie-211/survival-game-20261130/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/WuYuanJie-211/survival-game-20261130/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)

A complete original survival game for the make.fun "Make the best survival game" bounty. You are Wren, a castaway on a tidal isle. Gather driftwood, stone, berries and fiber by day, build a campfire and a lean-to before dark, and stay inside the firelight when the gloom wolves come out at night. Survive 3 nights to win.

## How to play

Serve `game/` with any static server (for example `node serve.ts` from the kit, or `python3 -m http.server` inside `game/`), then open it in desktop Chrome. No network is needed: all art is code-drawn canvas paths and all sound is WebAudio synth.

- **WASD / arrows** — move Wren around the isle
- **E or mouse click** — gather the nearest driftwood / stone / berry bush / beach grass
- **Q** — eat a berry (+26 hunger, +3 HP)
- **1** — build a campfire (5 wood + 3 stone); its light holds wolves back
- **2** — build a lean-to shelter (8 wood + 4 fiber, in two stages)
- **F** — stoke the campfire with 1 wood (+fuel) when standing near it
- **P** — pause, **M** — mute, **R** — restart after winning or losing

## The loop

Day drains hunger; night brings gloom wolves from the treeline. Wolves halt at the campfire's light edge and pace there — but if the fire dies, or if Wren strays outside the light, they close in and bite. Fuel burns down, so every night is a trade: spend wood on light, or save it for the shelter. Hunger at zero drains health; berries are the only food. Dawn after the third night is the win screen.

## Source outline

All game code is plain classic scripts under `game/src/`, one file per system, loaded in order by `game/index.html`:

- `config.js` — tuning constants, seeded RNG, math helpers
- `world.js` — **WorldGen**: the tidal isle, tide pools, palms, rocks, gather nodes
- `daynight.js` — **DayNightCycle**: day / dusk / night / dawn, sky palette, sun-moon dial
- `gather.js` — **GatherSystem**: chop / harvest nodes into the inventory
- `craft.js` — **CraftSystem**: campfire, two-stage lean-to, stoking, firelight radius
- `wolves.js` — **WolfAI**: night spawns, stalking, held-at-the-light, attacks, dawn flight
- `hud.js` — **HudRenderer**: health, hunger, day dial, inventory strip, fire fuel, wolf pips
- `input.js` — **InputManager**: keyboard + mouse
- `audio.js` — **AudioSynth**: WebAudio oscillator sounds, no audio files
- `shots.js` — **ShotDirector**: seeded `?shot=N` replay harness for the screenshots
- `main.js` — game state, **HealthSystem**, **HungerSystem**, inventory, loop, world render

`main.ts` (repo root) copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the kit's vendored `vendor/makefun-game.ts`.

## Screenshots

Four real renders of the game's own code, taken with the headless shell (`chrome-headless-shell --screenshot`, 1280×720; the desktop Chrome binary cannot launch from this environment, so the headless shell was used):

1. `1-gather.png` — Day 1 morning: Wren chopping driftwood, HP 100 / hunger 100
2. `2-build.png` — Day 1 dusk: campfire lit, lean-to half built, HP 96 / hunger 78
3. `3-night.jpg` — Night 1: wolves held at the firelight edge, HP 82 / hunger 61
4. `4-dawn.png` — Dawn Day 2: shelter complete, "DAY 2 — SURVIVED THE NIGHT", HP 74 / hunger 48

## Verified (2026-12-02, before submission)

- `node main.ts` twice under `umask 077`: byte-identical outputs, all files 0644, dirs 0755, dossier 813,883 bytes (< 1.5 MiB cap)
- Same run as uid 65534 against a read-only repo copy: exit 0, outputs identical
- Scripted self-test (`?selftest=1`, headless shell): 9/9 PASS — move, gather, campfire, shelter stages 1+2, eat berry, wolf spawn, damage, fire light
- Plain load in the headless shell: zero console errors; zero network references in `game/` + `main.ts` (only match is the SVG namespace string inside the data-URI favicon, which loads nothing)
- `vendor/makefun-game.ts` sha256 identical to the kit copy
- Screenshots: all 1280×720 real renders, each ≤ 256 KiB, HP/hunger monotonic 100/100 → 96/78 → 82/61 → 74/48
