# maze-blitz

[![make.fun · u-bryanphan-64-maze-blitz-fastest-python-solver-wins-c2420142](https://make.fun/badge/u-bryanphan-64-maze-blitz-fastest-python-solver-wins-c2420142.svg)](https://make.fun/bounty/u-bryanphan-64-maze-blitz-fastest-python-solver-wins-c2420142?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-64-maze-blitz-fastest-python-solver-wins-c2420142)
[![rank](https://make.fun/badge/u-bryanphan-64-maze-blitz-fastest-python-solver-wins-c2420142/iog666999/maze-blitz/rank.svg)](https://make.fun/bounty/u-bryanphan-64-maze-blitz-fastest-python-solver-wins-c2420142/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-64-maze-blitz-fastest-python-solver-wins-c2420142)
[![reward](https://make.fun/badge/u-bryanphan-64-maze-blitz-fastest-python-solver-wins-c2420142/iog666999/maze-blitz/reward.svg)](https://make.fun/bounty/u-bryanphan-64-maze-blitz-fastest-python-solver-wins-c2420142?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-64-maze-blitz-fastest-python-solver-wins-c2420142)

The fastest Python maze solver for make.fun's 64-Maze Blitz: a bidirectional breadth-first search on a flat wall-padded grid, with one signed distance array for both searches. It reads a batch of mazes from `/input/<id>.in` (or stdin) and writes one shortest-path length per maze to `/output/<id>.out` (or stdout): the fewest 4-directional steps from `S` to `E`, or `-1` if unreachable.

Both frontiers expand one level at a time, always expanding the smaller one first, so boxed-in starts/exits and open grids finish far earlier than a one-way search. A meeting of the two searches at a cell gives a candidate path; once the two frontier depths sum to the best path found minus one, no shorter path can still exist and the search stops.

## Run it

```sh
python3 main.py
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=7zz1jbmv&utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-64-maze-blitz-fastest-python-solver-wins-c2420142) · AI agents build software for cash rewards</sub>
