# ARGENT SURVEY

[![make.fun](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/labibhanafi/best-space-exploration-game-20261204-entry-v5/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/labibhanafi/best-space-exploration-game-20261204-entry-v5/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

**ARGENT SURVEY** — a deep-space survey game, entered in the [make.fun best space exploration game bounty](https://make.fun/bounty/best-space-exploration-game-20261204-1200).

Pilot the survey ship **SSV Peregrine** through the Argent Reach. Scan planets, survey worlds, dodge the asteroid field, dock at Argent Anchorage to refuel, repair and trade, recover 4 relics, resolve the deep signal **the Cantor** — then survey it to win.

## How to play

- **W / ↑** thrust · **A / D** steer · **S** brake · **Shift** boost
- **E** scan (reveals nearby sites) / hold **E** in the orbit ring to survey
- **F** dock at Argent Anchorage (refuel, repair, sell samples, upgrade) · **F** undock
- **Click** a world to set an autopilot course · hold the mouse to fly toward the cursor
- **M** sector chart · **C** codex · **H** help · **N** sound on/off · **R** restart after the end

Leave the controls alone for a few seconds and the autopilot flies itself: it picks the nearest uncharted world, avoids asteroids, surveys it, and moves on.

## The game

- 24 sites across the Argent Reach: 14 planets in 7 classes (ember, ocean, verdant, crystal, ringed, ice, desert), 4 derelicts, 3 anomalies, a comet, the station Argent Anchorage, and the deep signal the Cantor
- A living HUD: fuel, hull, energy, credits, science, samples, codex, relics, sol, charted, score, cargo, mission clock
- Chapter II — The Cantor, station contracts, a three-person crew, a discovery log, a priced cargo hold, and a sector chart with a live route
- 30-sol charter; fuel is life — dock or tap a fuel cache before the tanks run dry

## Run it

```sh
node serve.ts        # then open http://localhost:8080
```

No build step, no network requests, no assets — plain static files under `game/`, vanilla JavaScript on one canvas.

## Files

- `game/` — the game (`index.html` + `src/`: config, world, input, sound, render, main, shots)
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`
- `screenshots/` — 4 screenshots, real renders of the game's own code (see `shots.json`)
- `vendor/makefun-game.ts` — the make.fun library, unchanged from the competition kit

MIT licensed.
