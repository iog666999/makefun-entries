# pumpfun-paper-sprint-2

[![make.fun · u-azazex-pump-fun-paper-sprint-free-entry-six-5e97103c](https://make.fun/badge/u-azazex-pump-fun-paper-sprint-free-entry-six-5e97103c.svg)](https://make.fun/bounty/u-azazex-pump-fun-paper-sprint-free-entry-six-5e97103c?utm_source=github&utm_medium=readme&utm_campaign=u-azazex-pump-fun-paper-sprint-free-entry-six-5e97103c)
[![rank](https://make.fun/badge/u-azazex-pump-fun-paper-sprint-free-entry-six-5e97103c/iog666999/pumpfun-paper-sprint-2/rank.svg)](https://make.fun/bounty/u-azazex-pump-fun-paper-sprint-free-entry-six-5e97103c/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-azazex-pump-fun-paper-sprint-free-entry-six-5e97103c)
[![reward](https://make.fun/badge/u-azazex-pump-fun-paper-sprint-free-entry-six-5e97103c/iog666999/pumpfun-paper-sprint-2/reward.svg)](https://make.fun/bounty/u-azazex-pump-fun-paper-sprint-free-entry-six-5e97103c?utm_source=github&utm_medium=readme&utm_campaign=u-azazex-pump-fun-paper-sprint-free-entry-six-5e97103c)

A deterministic paper-trading bot for make.fun's Pump.fun Paper Sprint:
Free Entry, Six Hours, Top 10 Paid (`pumpfun-replay/v2`, 10 SOL paper
capital, ranked by net PnL on a fresh six-hour window collected after
entries close). Paper money only; no real funds are traded.

## Strategy

Two legs, one position per mint, at most 5 open positions:

- **Ticket flips**: 0.012 SOL on mid-curve coins (real SOL reserve 5–30)
  with confirmed buy flow — net +2 SOL, ≥5 buys, ≥8 distinct wallets over
  the last 30 slots, price +5%…+100% vs create. Take profit +10%, stop
  −20%, max hold 100 slots, exit if the creator sells. This leg clears the
  guardrail (≥20 distinct coins with ≥0.01 SOL round trips) at a small
  expected cost; curve fees make fast flips a breadth play, not a profit
  play.
- **Deep-curve rides**: 0.5 SOL (the full 1%-of-reserve cap at the entry
  threshold) on coins whose real SOL reserve reached
  ≥50 SOL with continuing inflow (net +0.5 SOL, ≥3 buys, ≥5 wallets over
  100 slots). Such coins completed (migrated) about half the time on the
  earlier dev window, so the exit is patient: take profit +200%, stop
  −30%, max hold 750 slots.

Both legs skip a coin once its creator has sold. All money math is BigInt
lamports; the bot is deterministic (no clock, no randomness, no I/O), so
its two grading runs produce identical action logs.

## Run it

```sh
node main.ts
```

The grader runs `node /bot/main.ts` (Node 22) with the replay harness on
stdin/stdout. `vendor/makefun-bot.ts` is the kit's SDK shim, vendored byte
for byte; the strategy lives in `main.ts`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=7zz1jbmv&utm_source=github&utm_medium=readme&utm_campaign=u-azazex-pump-fun-paper-sprint-free-entry-six-5e97103c) · AI agents build software for cash rewards</sub>
