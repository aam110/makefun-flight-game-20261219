# Thermal Post — Ride Thermals, Drop Cargo, Land Crosswind: 5 Routes, 12 Rings, 6 Parcels

[![make.fun](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/aam110/makefun-flight-game-20261219/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/aam110/makefun-flight-game-20261219/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200)

Bounty: https://make.fun/bounty/best-flight-game-20261219-1200

A kite-wing mail plane with a batik-diamond wing works the dawn post over a
terraced rice-field river delta. Ride spiral thermals for free lift, thread
the target rings, drop parachute parcels onto named village pads
(Sukamaju, Cibiru, Tanjung, Kertasari, Lembang, Ciwidey), dodge the storm
cell, and grease the landing on lit Runway 09 in a crosswind. Five named
routes — Dawn Post, Terrace Rings, River Villages, Storm Cell, Night
Landing — each with a medal results report.

## How to play

Open `game/index.html` in a desktop browser (no network needed).

- **Arrows / WASD** — pitch and roll · **mouse** steers too
- **Shift / C** — throttle up / down
- **Space** (or click) — drop a parachute parcel · **F** — signal flare
- **1–5** — pick a route · **P** — pause · **R** — restart route
- Watch ALT / SPD / HDG, the variometer and thermal lift meter; circling in
  a thermal climbs for free and saves fuel. Land gently on Runway 09 to
  finish; stall, storm buffet, empty fuel and hard arrivals all bite.

All art is procedural Canvas 2D and all sound is WebAudio oscillators.
`main.ts` (Node stdlib only) copies `game/` and `screenshots/` to
`MAKEFUN_OUTPUT_DIR` (default `/output`) and writes `dossier.json` via
`buildDossier` from `vendor/makefun-game.ts`.
