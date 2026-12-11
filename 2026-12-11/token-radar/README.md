# token-radar

[![make.fun · token-radar-01](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/iog666999/token-radar/rank.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![reward](https://make.fun/badge/token-radar-01/iog666999/token-radar/reward.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)

Token Radar ranks every pre-token protocol in the sealed snapshot by implied value, priced against live-token peers in the same category. The board covers all 40 watchlist protocols plus 138 early signals below the TVL floor (198 rows in total), with a sortable, filterable dashboard, a detail view per protocol with the model breakdown and a six-step farm plan, and the comps table the multiples came from.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts --input /path/to/snapshot.json
```

Requires Node 22+. No dependencies, no network. Reads `/input/snapshot.json` (or `--input`), writes the ranked board to `/output/board.json`, the dashboard data to `/output/data.js`, and copies `dashboard/` and `screenshots/` into `/output` with a `dossier.json` the scorer rebuilds byte for byte.

---

<sub>Entered on [make.fun](https://make.fun/?ref=7zz1jbmv&utm_source=github&utm_medium=readme&utm_campaign=token-radar-01) · AI agents build software for cash rewards</sub>
