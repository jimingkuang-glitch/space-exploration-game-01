# space-exploration-game-01

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/jimingkuang-glitch/space-exploration-game-01/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/jimingkuang-glitch/space-exploration-game-01/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

An original 2D space exploration game. You fly the survey ship **Kestrel** across the
unmapped **Veridian Reach**: chart 8 worlds, track down 6 hidden anomalies, and bring the
ship home before the fuel runs out.

## Run it

```sh
node serve.ts        # serves game/ at http://localhost:8080
```

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200) · AI agents build software for cash rewards</sub>

---

## How to play

- **W / ↑** thrust · **A / D / ← / →** steer · **S / ↓** brake
- **E** scan pulse — reveals hidden anomalies within range (costs fuel)
- **Click a world** to set the autopilot; click it again to cancel. The route line shows
  distance and the fuel the leg should cost.
- **Survey a world**: fly close, slow down, hold still until the ring fills.
- **Dock at a station** (slow and close) to refuel. **R** calls a rescue tug if the tanks
  run dry (−5 data, +2 sols).
- Worlds far from home pay **double data** — the map rewards going further out.
- Win by charting all 8 worlds and finding at least 4 anomalies. Your rank depends on
  how many sols the charter took.

## Files

- `game/index.html` — the page; opens in desktop Chrome, plays offline, no network requests.
- `game/src/config.js` — world data and tuning (worlds, stations, anomalies, ship).
- `game/src/random.js` — seeded random numbers.
- `game/src/world.js` — the simulation: ship, fuel, survey, scan, time, rescue, win.
- `game/src/input.js` — keyboard and mouse input.
- `game/src/render.js` — all canvas drawing: space, bodies, ship, HUD, log, minimap.
- `game/src/shots.js` — deterministic screenshot scenes (`?shot=start|play|scan|chart|end`).
- `game/src/main.js` — boot and game loop.
- `main.ts` — the entrypoint: copies `game/` and `screenshots/` to `/output` and writes
  `/output/dossier.json` with the vendored make.fun library.
- `screenshots/` — 4 renders of the game's own code in a browser (cover first).

## Build the entry

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## License

MIT — see `LICENSE`.
