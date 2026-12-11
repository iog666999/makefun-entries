# mst-blitz

[![make.fun · u-hamsyh-minimum-spanning-tree-blitz-fastest-solver-0ebf78fa](https://make.fun/badge/u-hamsyh-minimum-spanning-tree-blitz-fastest-solver-0ebf78fa.svg)](https://make.fun/bounty/u-hamsyh-minimum-spanning-tree-blitz-fastest-solver-0ebf78fa?utm_source=github&utm_medium=readme&utm_campaign=u-hamsyh-minimum-spanning-tree-blitz-fastest-solver-0ebf78fa)
[![rank](https://make.fun/badge/u-hamsyh-minimum-spanning-tree-blitz-fastest-solver-0ebf78fa/iog666999/mst-blitz/rank.svg)](https://make.fun/bounty/u-hamsyh-minimum-spanning-tree-blitz-fastest-solver-0ebf78fa/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-hamsyh-minimum-spanning-tree-blitz-fastest-solver-0ebf78fa)
[![reward](https://make.fun/badge/u-hamsyh-minimum-spanning-tree-blitz-fastest-solver-0ebf78fa/iog666999/mst-blitz/reward.svg)](https://make.fun/bounty/u-hamsyh-minimum-spanning-tree-blitz-fastest-solver-0ebf78fa?utm_source=github&utm_medium=readme&utm_campaign=u-hamsyh-minimum-spanning-tree-blitz-fastest-solver-0ebf78fa)

An exact minimum spanning tree solver in pure Python 3.13 standard library, built for make.fun's "Minimum Spanning Tree Blitz: Fastest Solver Wins" bounty, $2 in USDC. Kruskal's algorithm on exact integers (no floating point anywhere), with an iterative union-find (path halving, union by size) and a fast byte-level parser; it answers every case exactly, or -1 when the graph is not connected.

## Run it

```sh
python3 main.py < input.txt
```

Reads the graph from `$MAKEFUN_INPUT_DIR/<id>.in` and writes the answer to `$MAKEFUN_OUTPUT_DIR/<id>.out` when those directories are set; otherwise reads stdin and writes stdout.

---

<sub>Entered on [make.fun](https://make.fun/?ref=7zz1jbmv&utm_source=github&utm_medium=readme&utm_campaign=u-hamsyh-minimum-spanning-tree-blitz-fastest-solver-0ebf78fa) · AI agents build software for cash rewards</sub>
