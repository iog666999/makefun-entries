# Lanternfall Maze

[![make.fun · best-maze-game-20261212-1200](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/iog666999/lanternfall-maze/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/iog666999/lanternfall-maze/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)

An original maze game that runs in a desktop browser from plain static
files — no build step, no network, no assets. Five floors of dark halls,
one lantern, and a green EXIT door on each floor. Your map fills in as
you walk; the fog keeps the rest. Embers hide in dead ends worth
detouring for, cracked floors cost time, and from floor 3 a cinder key
in a dead end bars the way to the exit. Every run is timed against par
and counted step by step against the shortest route.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 and play: arrows / WASD walk (hold to
keep walking), click mapped ground to retrace a known route, F flare
(reveals a wide ring), C compass (needle points at the exit), T thread
(glowing path back to the entrance), P pause, M mute, R restart.
Tools cost points as well as charges, so a clean fast run outscores a
tool-spamming one — but a lost run is worse than either.

## How it is built

- `game/src/maze.js` — seeded maze generation (recursive backtracker,
  braided loops, farthest-cell exit, dead-end embers and key, traps on
  tempting ground) plus BFS distances and pathfinding.
- `game/src/state.js` — the run: five levels, fog-of-war map, clock,
  steps, score, tools, gate and key rules, click-to-walk on mapped
  ground only.
- `game/src/render.js` — everything drawn on one canvas: board, walls,
  lantern glow, exit beacon, side panel with the filling minimap.
- `game/src/input.js`, `game/src/audio.js` — keyboard/mouse, and every
  sound synthesized with WebAudio.
- `game/src/shots.js` — deterministic screenshot scenes
  (`?shot=start|play|deep|end`), staged by really walking the maze.
- `game/src/config.js`, `game/src/random.js` — tuning table, palette,
  seeded random (`?seed=` reproduces a run).
- `main.ts` — the hand-in: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json`.
- `tests/test_maze.mjs` — solvability, gate/key and scoring checks
  across many seeds: `node tests/test_maze.mjs`.

## Screenshots

`screenshots/` holds four renders of the game's own code in a browser:
`1-play.jpg` (cover: compass out, map filling, EXIT beaconed),
`2-deep.jpg` (gated floor, key in hand, flare lit),
`3-start.jpg` (title over a half-charted floor), `4-end.jpg` (victory).

---

<sub>Entered on [make.fun](https://make.fun/?ref=7zz1jbmv&utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200) · AI agents build software for cash rewards</sub>
