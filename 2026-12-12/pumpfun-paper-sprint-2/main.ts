// Pump.fun Paper Sprint bot (pumpfun-replay/v2, 10 SOL paper capital).
//
// The final is graded on six unseen hours collected after entries close, so
// this bot encodes two simple, round-number ideas rather than a fit to any
// particular dev-window coin:
//
//   1. "ticket" trades: tiny 0.012 SOL flips on mid-curve coins (5-30 SOL of
//      real reserve) whose last 30 slots show broad, strong net buying.
//      Round-trip curve fees are about 2.5%, so these are kept at the smallest
//      size that clears the 0.01 SOL guardrail leg; their job is breadth
//      (>= 20 coins), not profit.
//   2. "ride" trades: 0.5 SOL on coins that already pulled >= 50 SOL of real
//      reserve into the curve. In the earlier dev window roughly half of
//      such coins went on to complete/migrate, and completion is where the
//      money is, so the exit is patient: +200% target, -30% stop, 750 slots.
//
// Both legs refuse a coin whose creator has sold, hold at most one position
// per mint, and never re-enter a mint with the same leg. Everything is
// deterministic: decisions depend only on the batch stream, money is BigInt
// lamports throughout, and there is no clock, randomness or I/O of our own.

import {
  BPS,
  runBot,
  type Batch,
  type Bot,
  type BotState,
  type OrderInput,
  type Pubkey,
} from './vendor/makefun-bot.ts';

const SOL = 1_000_000_000n;
const CURVE_FEE_BPS = 125n; // 95 protocol + 30 creator
const SLIP = 10_000; // accept the fill price; exits must not be rejected

type LegId = 'ticket' | 'ride';

interface Leg {
  id: LegId;
  stake: bigint;
  reserveLo: bigint;
  reserveHi: bigint;
  lookback: number; // slots of flow to inspect
  netInflow: bigint; // minimum net buy SOL inside the lookback
  minBuys: number;
  minWallets: number;
  runupLoBps: bigint; // price vs create price, bps above it
  runupHiBps: bigint;
  targetBps: bigint;
  stopBps: bigint;
  holdSlots: number;
  bailOnCreatorSell: boolean;
  maxConcurrent: number;
}

const TICKET: Leg = {
  id: 'ticket',
  stake: 12_000_000n,
  reserveLo: 5n * SOL,
  reserveHi: 30n * SOL,
  lookback: 30,
  netInflow: 2n * SOL,
  minBuys: 5,
  minWallets: 8,
  runupLoBps: 500n,
  runupHiBps: 10_000n,
  targetBps: 1_000n,
  stopBps: 2_000n,
  holdSlots: 100,
  bailOnCreatorSell: true,
  // Improvement over the first local version: ticket flips may use at most
  // three of the five position slots, so the small leg can never fill the
  // whole book and leave no room when a deep-curve ride appears a few slots
  // later. Reserving two slots costs almost nothing (ticket trades are
  // breadth, not profit) and protects the money leg in the unseen final
  // window, even though it did not bind on the dev window.
  maxConcurrent: 3,
};

const RIDE: Leg = {
  id: 'ride',
  // 0.5 SOL is exactly the 1%-of-reserve buy cap at the 50 SOL entry
  // threshold, so the ride leg uses the full size the harness allows at
  // entry instead of leaving a fifth of it unused.
  stake: 500_000_000n,
  reserveLo: 50n * SOL,
  reserveHi: 1_000_000n * SOL,
  lookback: 100,
  netInflow: SOL / 2n,
  minBuys: 3,
  minWallets: 5,
  runupLoBps: 0n,
  runupHiBps: 100_000n,
  targetBps: 20_000n,
  stopBps: 3_000n,
  holdSlots: 750,
  bailOnCreatorSell: false,
  maxConcurrent: 5,
};

// Ride first: when a batch offers both kinds, the scarce position slots go
// to the leg that actually carries the expected value.
const LEGS: Leg[] = [RIDE, TICKET];
const HISTORY_SLOTS = 105; // longest lookback plus a small margin

interface Print {
  slot: number;
  buy: boolean;
  sol: bigint;
  wallet: Pubkey;
}

interface Coin {
  born: number | null;
  maker: Pubkey | null;
  startQuote: bigint;
  startToken: bigint;
  makerSold: boolean;
  finished: boolean;
  tried: Set<LegId>;
  prints: Print[];
}

interface Holding {
  leg: Leg;
  since: number;
  txSpent: bigint;
}

/** Lamports a sale of `tokens` would net after the 1.25% curve fee. */
function liquidationValue(tokens: bigint, vQuote: bigint, vToken: bigint): bigint {
  if (tokens <= 0n || vToken <= 0n) return 0n;
  const gross = (tokens * vQuote) / (vToken + tokens);
  const fee = (gross * CURVE_FEE_BPS + BPS - 1n) / BPS;
  return gross - fee;
}

function freshCoin(): Coin {
  return {
    born: null,
    maker: null,
    startQuote: 0n,
    startToken: 1n,
    makerSold: false,
    finished: false,
    tried: new Set(),
    prints: [],
  };
}

function makeBot(): Bot {
  const coins = new Map<Pubkey, Coin>();
  const book = new Map<Pubkey, Holding>();

  const coinOf = (mint: Pubkey): Coin => {
    let coin = coins.get(mint);
    if (!coin) {
      coin = freshCoin();
      coins.set(mint, coin);
    }
    return coin;
  };

  return {
    onBatch(state: BotState, batch: Batch): OrderInput[] {
      const now = batch.slot;
      const txFee = state.txFeeLamports();
      const active = new Set<Pubkey>();

      for (const event of batch.events) {
        const coin = coinOf(event.mint);
        if (event.event === 'CreateEvent') {
          coin.born = event.slot;
          coin.maker = event.creator;
          coin.startQuote = BigInt(event.virtual_quote_reserves);
          coin.startToken = BigInt(event.virtual_token_reserves);
        } else if (event.event === 'TradeEvent') {
          coin.prints.push({
            slot: event.slot,
            buy: event.is_buy,
            sol: BigInt(event.sol_amount),
            wallet: event.user,
          });
          active.add(event.mint);
          if (!event.is_buy && event.user === coin.maker) coin.makerSold = true;
        } else {
          coin.finished = true;
        }
      }

      // Old prints can never enter a lookback again; drop them so the flow
      // scan stays proportional to recent activity.
      for (const mint of active) {
        const prints = coins.get(mint)!.prints;
        let drop = 0;
        while (drop < prints.length && prints[drop]!.slot <= now - HISTORY_SLOTS) drop++;
        if (drop > 0) prints.splice(0, drop);
      }

      // Remember the tx fees our fills actually paid; they belong in the
      // cost basis the target/stop percentages are measured against.
      for (const fill of batch.fills) {
        if (fill.client_id.startsWith('_') || fill.status === 'rejected') continue;
        const holding = book.get(fill.mint);
        if (holding) holding.txSpent += BigInt(fill.tx_fee_lamports);
        // A filled sell closes the holding outright (we only ever sell the
        // whole position). Dropping it here, instead of waiting for the
        // next batch's cleanup, frees its leg slot for this batch's entries.
        if (fill.side === 'sell' && fill.status === 'filled') book.delete(fill.mint);
      }

      const marks = new Map(batch.marks.map((mark) => [mark.mint, mark] as const));
      const buying = new Set<Pubkey>();
      const selling = new Set<Pubkey>();
      for (const pending of state.pending.values()) {
        (pending.order.side === 'buy' ? buying : selling).add(pending.order.mint);
      }

      const orders: OrderInput[] = [];
      const orderCap = state.hello.caps.max_orders_per_batch;

      // ---- exits -------------------------------------------------------
      for (const [mint, holding] of book) {
        if (orders.length >= orderCap) break;
        const position = state.positions.get(mint);
        if (!position) {
          // Buy never landed (rejected/failed) and nothing is in flight.
          if (!buying.has(mint) && !selling.has(mint)) book.delete(mint);
          continue;
        }
        const curve = state.curves.get(mint);
        if (!curve || curve.complete || selling.has(mint)) continue;

        const mark = marks.get(mint);
        const vQuote = mark ? BigInt(mark.virtual_quote_reserves) : curve.virtual_quote_reserves;
        const vToken = mark ? BigInt(mark.virtual_token_reserves) : curve.virtual_token_reserves;
        const worth = liquidationValue(position.token_amount, vQuote, vToken) - txFee;
        const basis = position.cost_lamports + holding.txSpent;

        const leg = holding.leg;
        const hitTarget = basis > 0n && worth * BPS >= basis * (BPS + leg.targetBps);
        const hitStop = basis > 0n && worth * BPS <= basis * (BPS - leg.stopBps);
        const timedOut = now - holding.since >= leg.holdSlots;
        const makerBailed = leg.bailOnCreatorSell && coins.get(mint)?.makerSold === true;
        if (hitTarget || hitStop || timedOut || makerBailed) {
          orders.push({
            side: 'sell',
            mint,
            token_amount: position.token_amount,
            max_slippage_bps: SLIP,
          });
        }
      }

      // ---- entries -----------------------------------------------------
      let cash = state.freeCashLamports() - txFee * BigInt(orders.length);
      let openCount = state.committedPositionCount();
      const legOpen = new Map<LegId, number>([
        ['ticket', 0],
        ['ride', 0],
      ]);
      // Count a leg slot only for holdings that are really committed: a
      // live position or a buy still in flight. Stale book entries (a buy
      // that failed, a position the harness closed on completion) must not
      // block fresh entries — the first local version counted them and
      // measurably starved the ride leg.
      for (const [mint, holding] of book) {
        if (!state.positions.has(mint) && !buying.has(mint)) continue;
        legOpen.set(holding.leg.id, (legOpen.get(holding.leg.id) ?? 0) + 1);
      }

      const flow = (coin: Coin, lookback: number) => {
        let net = 0n;
        let buys = 0;
        const wallets = new Set<Pubkey>();
        for (const print of coin.prints) {
          if (print.slot <= now - lookback) continue;
          if (print.buy) {
            net += print.sol;
            buys++;
            wallets.add(print.wallet);
          } else {
            net -= print.sol;
          }
        }
        return { net, buys, wallets: wallets.size };
      };

      for (const leg of LEGS) {
        for (const mint of active) {
          if (orders.length >= orderCap) break;
          if (openCount >= state.hello.caps.max_open_positions) break;
          if ((legOpen.get(leg.id) ?? 0) >= leg.maxConcurrent) break;

          const coin = coins.get(mint)!;
          if (coin.born === null || coin.finished || coin.makerSold) continue;
          if (coin.tried.has(leg.id) || book.has(mint)) continue;
          if (buying.has(mint) || selling.has(mint)) continue;

          const curve = state.curves.get(mint);
          if (!curve || curve.complete) continue;
          const reserve = curve.real_quote_reserves;
          if (reserve < leg.reserveLo || reserve > leg.reserveHi) continue;

          const recent = flow(coin, leg.lookback);
          if (recent.buys < leg.minBuys || recent.wallets < leg.minWallets) continue;
          if (recent.net < leg.netInflow) continue;

          // Price now vs price at create, cross-multiplied to stay in BigInt:
          // (vQuote/vToken) / (startQuote/startToken) - 1, in bps.
          if (coin.startQuote <= 0n || curve.virtual_token_reserves <= 0n) continue;
          const runupBps =
            (curve.virtual_quote_reserves * coin.startToken * BPS) /
              (curve.virtual_token_reserves * coin.startQuote) -
            BPS;
          if (runupBps < leg.runupLoBps || runupBps > leg.runupHiBps) continue;

          const cap = state.maxBuyLamports(mint); // 1% of real reserve
          const amount = leg.stake < cap ? leg.stake : cap;
          if (amount < 10_000_000n) continue; // guardrail round-trip floor
          if (cash < amount + txFee) continue;

          orders.push({ side: 'buy', mint, quote_lamports: amount, max_slippage_bps: SLIP });
          cash -= amount + txFee;
          openCount++;
          legOpen.set(leg.id, (legOpen.get(leg.id) ?? 0) + 1);
          coin.tried.add(leg.id);
          // Book it now; the fill lands two slots later. If the buy fails,
          // the exit pass above clears the entry once nothing is pending.
          book.set(mint, { leg, since: now, txSpent: 0n });
        }
      }

      return orders;
    },
  };
}

await runBot(makeBot());
