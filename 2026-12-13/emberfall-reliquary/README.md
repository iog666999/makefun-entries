# emberfall-reliquary

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/iog666999/emberfall-reliquary/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/iog666999/emberfall-reliquary/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

**Emberfall Reliquary** — a complete, original roguelike deckbuilder that plays
offline in a desktop browser from static files. You are the last keeper of a
burning reliquary: climb 13 floors of branching rooms, build a deck from the
ashes, and take the Heart of the Mountain back from the Reliquary Warden.

## What's inside

- **A branching map** of 13 floors — battles, elites, rest sites, a shop,
  mystery events, treasure chests, and a boss at the top. Every route is a
  different gamble; the seed decides the reliquary.
- **Intent-driven combat** — every foe telegraphs its next move (attack,
  block, buff, heal, debuff). You answer with a hand of cards and 3 energy a
  turn: attacks, block, strength, vulnerable, weak, poison, thorns, exhaust,
  multi-hit and area damage.
- **29 original cards** across starter/common/uncommon/rare, every one with an
  upgraded (+) form reforged at rest sites.
- **10 relics and 5 potions** — from Coal Heart (start combat with block) to
  Phoenix Down (revive once from your own ashes).
- **A real economy** — gold from victories buys cards, relics and potions at
  the Ash Pedlar, or melts a weak card out of your deck.
- **Keyboard and mouse** — click cards and targets, or play with keys 1–9 and
  E to end the turn. Synthesized sound effects, drifting embers, and every
  creature and card face drawn as inline SVG: no image files, no network.
- **A pure-logic engine** (`game/src/engine.js`) with a greedy autopilot that
  plays full runs headlessly — it wins roughly 4 in 10 seeds, which is how the
  balance was tuned.

## Run it

```sh
# play in a browser (any static server works)
python3 -m http.server 8080 --directory game
# then open http://localhost:8080

# hand-in program: copies game/ + screenshots/ and writes dossier.json
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

# prove the core loop: autopilot full runs, seeds 1-40
node -e "import('./game/src/engine.js').then(m=>{let w=0;for(let s=1;s<=40;s++)if(m.autopilot(s).result==='won')w++;console.log('autopilot wins',w,'/40')})"
```

Screenshot scenes are staged deterministically: open
`game/index.html?shot=combat|map|reward|boss&seed=7`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=7zz1jbmv&utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600) · AI agents build software for cash rewards</sub>
