// Emberfall Reliquary — the rules engine. Pure logic, no DOM: the same code
// drives the browser UI and the headless autopilot that proves a full run
// (map → battles → rewards → boss) can be won and lost.
import { CARDS, STARTER_DECK, RELICS, POTIONS, FOES, ENCOUNTERS, EVENTS, cardDef, rewardPool } from './cards.js';

// ---- seeded randomness (mulberry32) so a seed is a reproducible run ----
export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  const next = () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    int: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)),
    pick: (arr) => arr[Math.floor(next() * arr.length)],
    shuffle(arr) {
      const a2 = [...arr];
      for (let i = a2.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [a2[i], a2[j]] = [a2[j], a2[i]];
      }
      return a2;
    },
    chance: (p) => next() < p,
  };
}

// ---- the map: 13 floors of branching rooms ending in the Warden ----
export const FLOORS = 13;
export function buildMap(rng) {
  const rows = [];
  for (let f = 0; f < FLOORS; f++) {
    if (f === FLOORS - 1) { rows.push([{ type: 'boss', col: 1 }]); continue; }
    if (f === FLOORS - 2) { rows.push([{ type: 'rest', col: 1 }]); continue; }
    const width = f === 0 ? 3 : rng.int(2, 4);
    const cols = rng.shuffle([0, 1, 2, 3]).slice(0, width).sort((x, y) => x - y);
    const row = cols.map((col) => {
      let type = 'battle';
      const r = rng.next();
      if (f >= 2 && r < 0.14) type = 'elite';
      else if (r < 0.30) type = 'event';
      else if (f >= 1 && r < 0.40) type = 'shop';
      else if (f >= 3 && r < 0.50) type = 'rest';
      else if (f >= 2 && r < 0.57) type = 'treasure';
      if (f === 0) type = 'battle';
      return { type, col };
    });
    rows.push(row);
  }
  // Edges: each room links to the nearest rooms on the next floor.
  rows.forEach((row, f) => {
    if (f === FLOORS - 1) return;
    const nextRow = rows[f + 1];
    row.forEach((node, i) => {
      const sorted = [...nextRow].sort((a, b) => Math.abs(a.col - node.col) - Math.abs(b.col - node.col));
      const links = new Set([nextRow.indexOf(sorted[0])]);
      if (sorted[1] && Math.abs(sorted[1].col - node.col) <= 1 && rng.chance(0.65)) links.add(nextRow.indexOf(sorted[1]));
      node.next = [...links].sort((x, y) => x - y);
      node.id = `${f}-${i}`;
    });
    // Guarantee every next-floor room is reachable from somewhere.
    nextRow.forEach((node, j) => {
      if (!row.some((n) => n.next.includes(j))) {
        const nearest = row.reduce((best, n, i) =>
          Math.abs(n.col - node.col) < Math.abs(row[best].col - node.col) ? i : best, 0);
        row[nearest].next.push(j);
        row[nearest].next.sort((x, y) => x - y);
      }
    });
  });
  rows[FLOORS - 1][0].id = `${FLOORS - 1}-0`;
  rows[FLOORS - 1][0].next = [];
  return rows;
}

let uidCounter = 1;
const uid = () => uidCounter++;

export function newRun(seed) {
  const rng = makeRng(seed);
  return {
    seed, rng,
    hp: 72, maxhp: 72, gold: 60,
    deck: STARTER_DECK.map((id) => ({ uid: uid(), id, upgraded: false })),
    relics: [], potions: ['fire_flask'],
    map: buildMap(rng),
    floor: -1, nodeIndex: -1, visited: [],
    phase: 'map', // map | combat | reward | rest | shop | event | treasure | won | dead
    combat: null, reward: null, shop: null, event: null,
    stats: { battles: 0, elites: 0, cardsPlayed: 0, damageDealt: 0, goldEarned: 0 },
    log: ['You enter the Reliquary. The Warden waits thirteen floors up.'],
  };
}

function say(run, msg) {
  run.log.push(msg);
  if (run.log.length > 60) run.log.splice(0, run.log.length - 60);
}

function gainGold(run, n) {
  const total = run.relics.includes('misers_purse') ? Math.round(n * 1.25) : n;
  run.gold += total;
  run.stats.goldEarned += total;
  return total;
}

function heal(run, n) {
  const before = run.hp;
  run.hp = Math.min(run.maxhp, run.hp + n);
  return run.hp - before;
}

export function randomRelic(run) {
  const owned = new Set(run.relics);
  const pool = Object.keys(RELICS).filter((id) => !owned.has(id));
  return pool.length ? run.rng.pick(pool) : null;
}

export function grantRelic(run, id) {
  if (!id || run.relics.includes(id)) return;
  run.relics.push(id);
  if (id === 'iron_skin') { run.maxhp += 10; heal(run, 10); }
  say(run, `Relic gained: ${RELICS[id].name}.`);
}

export function randomPotion(run) {
  return run.rng.pick(Object.keys(POTIONS));
}

function rollRewards(run, elite) {
  const pool = rewardPool();
  const picks = [];
  const weights = { common: 55, uncommon: 33, rare: elite ? 26 : 12 };
  while (picks.length < 3) {
    const total = pool.reduce((s, id) => s + weights[CARDS[id].rarity], 0);
    let r = run.rng.next() * total;
    let chosen = pool[pool.length - 1];
    for (const id of pool) { r -= weights[CARDS[id].rarity]; if (r <= 0) { chosen = id; break; } }
    if (!picks.includes(chosen)) picks.push(chosen);
  }
  return picks;
}

// ---- entering a room ----
export function reachable(run) {
  if (run.floor < 0) return run.map[0].map((_, i) => i);
  const node = run.map[run.floor][run.nodeIndex];
  return node ? node.next : [];
}

export function enterNode(run, index) {
  const floor = run.floor + 1;
  const node = run.map[floor][index];
  run.floor = floor;
  run.nodeIndex = index;
  run.visited.push(node.id);
  const tier = floor <= 3 ? 'early' : floor <= 7 ? 'mid' : 'late';
  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') {
    startCombat(run, node.type === 'battle' ? tier : node.type);
  } else if (node.type === 'rest') {
    run.phase = 'rest';
    say(run, 'A quiet landing. Embers banked for the night.');
  } else if (node.type === 'shop') {
    const cards = rollRewards(run, false).concat(rollRewards(run, true)).slice(0, 5);
    run.shop = {
      cards: cards.map((id) => ({ id, price: { common: 45, uncommon: 70, rare: 130 }[CARDS[id].rarity] + run.rng.int(-8, 12), sold: false })),
      relic: randomRelic(run), relicPrice: 160, relicSold: false,
      potion: randomPotion(run), potionPrice: 40, potionSold: false,
      removePrice: 60, removed: false,
    };
    run.phase = 'shop';
    say(run, 'The Ash Pedlar spreads a soot-black cloth.');
  } else if (node.type === 'event') {
    run.event = run.rng.pick(EVENTS);
    run.phase = 'event';
  } else if (node.type === 'treasure') {
    const relic = randomRelic(run);
    grantRelic(run, relic);
    const gold = gainGold(run, run.rng.int(30, 55));
    run.phase = 'treasure';
    run.reward = { gold, relic };
    say(run, `A reliquary chest: ${gold} gold${relic ? ' and ' + RELICS[relic].name : ''}.`);
  }
  return node;
}

// ---- combat ----
function makeFoe(run, id) {
  const def = FOES[id];
  const hp = run.rng.int(def.hp[0], def.hp[1]);
  return {
    uid: uid(), id, name: def.name, shape: def.shape, hue: def.hue,
    hp, maxhp: hp, block: 0, str: 0, vuln: 0, weak: 0, poison: 0,
    moveIndex: run.rng.int(0, def.moves.length - 1), intent: null,
    elite: !!def.elite, boss: !!def.boss,
  };
}

function planIntent(run, foe) {
  const def = FOES[foe.id];
  foe.intent = def.moves[foe.moveIndex % def.moves.length];
  foe.moveIndex++;
}

export function intentText(foe) {
  const m = foe.intent || {};
  const parts = [];
  if (m.atk) parts.push(`⚔ ${Math.max(0, m.atk + foe.str - (foe.weak > 0 ? Math.floor((m.atk + foe.str) / 4) : 0))}${m.hits > 1 ? '×' + m.hits : ''}`);
  if (m.blk) parts.push(`🛡 ${m.blk}`);
  if (m.buffStr) parts.push(`⬆ Strength`);
  if (m.heal) parts.push(`✚ Heal`);
  if (m.vuln) parts.push(`◈ Vulnerable`);
  if (m.weak) parts.push(`◈ Weak`);
  if (m.poison) parts.push(`☠ Poison`);
  return parts.join('  ') || '…';
}

export function startCombat(run, tier) {
  const group = run.rng.pick(ENCOUNTERS[tier]);
  const c = {
    foes: group.map((id) => makeFoe(run, id)),
    drawPile: run.rng.shuffle(run.deck.map((card) => ({ ...card }))),
    hand: [], discard: [], exhaust: [],
    energy: 3, maxEnergy: 3, block: 0, str: 0, thorns: 0,
    vuln: 0, weak: 0, poison: 0, retainBlock: false, energyPerTurn: 0,
    turn: 0, tier, over: false,
  };
  run.combat = c;
  run.phase = 'combat';
  if (run.relics.includes('coal_heart')) c.block += 6;
  if (run.relics.includes('thorn_crown')) c.thorns += 2;
  if (run.relics.includes('war_drum')) c.str += 1;
  c.foes.forEach((foe) => planIntent(run, foe));
  say(run, `${c.foes.map((f) => f.name).join(' and ')} ${c.foes.length > 1 ? 'block' : 'blocks'} the way.`);
  beginTurn(run, true);
}

function drawCards(run, n) {
  const c = run.combat;
  for (let i = 0; i < n; i++) {
    if (!c.drawPile.length) {
      if (!c.discard.length) return;
      c.drawPile = run.rng.shuffle(c.discard);
      c.discard = [];
    }
    if (c.hand.length >= 10) return;
    c.hand.push(c.drawPile.pop());
  }
}

function beginTurn(run, first = false) {
  const c = run.combat;
  c.turn++;
  if (!c.retainBlock) c.block = 0;
  c.retainBlock = false;
  c.energy = c.maxEnergy + c.energyPerTurn;
  if (first && run.relics.includes('brass_bellows')) c.energy += 1;
  if (c.poison > 0) {
    run.hp -= c.poison;
    say(run, `Poison bites for ${c.poison}.`);
    c.poison = Math.max(0, c.poison - 1);
    if (checkDeath(run)) return;
  }
  drawCards(run, 5 + (first && run.relics.includes('lucky_ember') ? 1 : 0));
}

function checkDeath(run) {
  if (run.hp > 0) return false;
  if (run.relics.includes('phoenix_down')) {
    run.relics = run.relics.filter((r) => r !== 'phoenix_down');
    run.hp = Math.max(1, Math.round(run.maxhp * 0.3));
    say(run, 'Phoenix Down flares — you rise from your own ashes!');
    return false;
  }
  run.hp = 0;
  run.phase = 'dead';
  if (run.combat) run.combat.over = true;
  say(run, 'The embers go cold. The Reliquary keeps another keeper.');
  return true;
}

function damageFoe(run, foe, raw) {
  const c = run.combat;
  let amount = raw;
  if (foe.vuln > 0) amount = Math.floor(amount * 1.5);
  const blocked = Math.min(foe.block, amount);
  foe.block -= blocked;
  const dealt = amount - blocked;
  foe.hp -= dealt;
  run.stats.damageDealt += dealt;
  if (dealt > 0) say(run, `${foe.name} takes ${dealt}.`);
  return dealt;
}

function livingFoes(run) {
  return run.combat.foes.filter((f) => f.hp > 0);
}

// Play hand[index] at foe (foeUid) when the card needs a target.
export function playCard(run, index, foeUid) {
  const c = run.combat;
  if (!c || c.over || run.phase !== 'combat') return { ok: false, why: 'no combat' };
  const card = c.hand[index];
  if (!card) return { ok: false, why: 'no card' };
  const def = cardDef(card.id, card.upgraded);
  if (def.cost > c.energy) return { ok: false, why: 'not enough energy' };
  const fx = def.fx;
  const needsTarget = (fx.dmg && !fx.aoe) || fx.vuln || fx.weak || fx.poison;
  let target = livingFoes(run).find((f) => f.uid === foeUid) || livingFoes(run)[0];
  if (needsTarget && !target) return { ok: false, why: 'no target' };

  c.energy -= def.cost;
  c.hand.splice(index, 1);
  run.stats.cardsPlayed++;
  say(run, `You play ${def.name}${card.upgraded ? '+' : ''}.`);

  if (fx.str) c.str += fx.str;
  if (fx.thorns) c.thorns += fx.thorns;
  if (fx.energyPerTurn) c.energyPerTurn += fx.energyPerTurn;
  if (fx.block) c.block += fx.block;
  if (fx.energy) c.energy += fx.energy;
  if (fx.heal) heal(run, fx.heal);
  if (fx.maxhp) { run.maxhp += fx.maxhp; }
  if (fx.gold) gainGold(run, fx.gold);
  if (fx.retainBlock) c.retainBlock = true;
  if (fx.selfDmg) run.hp -= fx.selfDmg;

  const targets = fx.aoe ? livingFoes(run) : (target ? [target] : []);
  let lifesteal = 0;
  if (fx.dmg) {
    for (const foe of targets) {
      const hits = fx.hits || 1;
      for (let h = 0; h < hits && foe.hp > 0; h++) {
        let raw = fx.dmg + c.str;
        if (c.weak > 0) raw = Math.floor(raw * 0.75);
        if (fx.bonusVsVuln && foe.vuln > 0) raw += fx.bonusVsVuln;
        if (fx.execute && foe.hp < foe.maxhp / 2) raw *= 2;
        lifesteal += damageFoe(run, foe, Math.max(0, raw));
      }
    }
  }
  if (fx.lifesteal && lifesteal) heal(run, lifesteal);
  for (const foe of targets) {
    if (fx.vuln) foe.vuln += fx.vuln;
    if (fx.weak) foe.weak += fx.weak;
    if (fx.poison) foe.poison += fx.poison;
  }
  if (fx.draw) drawCards(run, fx.draw);

  if (fx.exhaustSelf || def.kind === 'power') c.exhaust.push(card);
  else c.discard.push(card);

  if (checkDeath(run)) return { ok: true };
  if (!livingFoes(run).length) winCombat(run);
  return { ok: true };
}

export function usePotion(run, index) {
  const c = run.combat;
  if (!c || run.phase !== 'combat' || c.over) return { ok: false };
  const id = run.potions[index];
  if (!id) return { ok: false };
  run.potions.splice(index, 1);
  say(run, `You use ${POTIONS[id].name}.`);
  const foes = livingFoes(run);
  if (id === 'fire_flask' && foes.length) damageFoe(run, run.rng.pick(foes), 12);
  if (id === 'stone_skin') c.block += 12;
  if (id === 'swift_tea') { c.energy += 2; drawCards(run, 2); }
  if (id === 'mending_salve') heal(run, 12);
  if (id === 'venom_vial' && foes.length) run.rng.pick(foes).poison += 8;
  if (!livingFoes(run).length) winCombat(run);
  return { ok: true };
}

export function endTurn(run) {
  const c = run.combat;
  if (!c || c.over || run.phase !== 'combat') return;
  c.discard.push(...c.hand);
  c.hand = [];
  for (const foe of livingFoes(run)) {
    if (foe.poison > 0) {
      foe.hp -= foe.poison;
      say(run, `${foe.name} festers for ${foe.poison} poison.`);
      foe.poison = Math.max(0, foe.poison - 1);
      if (foe.hp <= 0) continue;
    }
    foe.block = 0;
    const m = foe.intent || {};
    if (m.blk) foe.block += m.blk;
    if (m.buffStr) foe.str += m.buffStr;
    if (m.heal) foe.hp = Math.min(foe.maxhp, foe.hp + m.heal);
    if (m.vuln) c.vuln += m.vuln;
    if (m.weak) c.weak += m.weak;
    if (m.poison) c.poison += m.poison;
    if (m.atk) {
      const hits = m.hits || 1;
      for (let h = 0; h < hits; h++) {
        let raw = m.atk + foe.str;
        if (foe.weak > 0) raw = Math.floor(raw * 0.75);
        if (c.vuln > 0) raw = Math.floor(raw * 1.5);
        const blocked = Math.min(c.block, raw);
        c.block -= blocked;
        const dealt = raw - blocked;
        run.hp -= dealt;
        say(run, `${foe.name} hits you for ${dealt}${blocked ? ` (${blocked} blocked)` : ''}.`);
        if (c.thorns > 0 && foe.hp > 0) damageFoe(run, foe, c.thorns);
        if (checkDeath(run)) return;
      }
    }
    foe.vuln = Math.max(0, foe.vuln - 1);
    foe.weak = Math.max(0, foe.weak - 1);
    if (foe.hp > 0) planIntent(run, foe);
  }
  c.vuln = Math.max(0, c.vuln - 1);
  c.weak = Math.max(0, c.weak - 1);
  if (!livingFoes(run).length) { winCombat(run); return; }
  beginTurn(run);
}

function winCombat(run) {
  const c = run.combat;
  c.over = true;
  run.stats.battles++;
  const elite = c.tier === 'elite';
  const boss = c.tier === 'boss';
  if (elite) run.stats.elites++;
  const gold = gainGold(run, boss ? 120 : elite ? run.rng.int(55, 80) : run.rng.int(16, 34));
  let relic = null;
  if (elite || boss) {
    relic = randomRelic(run);
    grantRelic(run, relic);
    if (run.relics.includes('vial_rack') && run.potions.length < 3) run.potions.push(randomPotion(run));
  }
  let potion = null;
  if (run.rng.chance(0.35) && run.potions.length < 3) {
    potion = randomPotion(run);
    run.potions.push(potion);
  }
  const mended = boss ? 0 : heal(run, 4);
  say(run, boss ? 'The Warden crumbles. The Reliquary is yours!' : `Victory. ${gold} gold gathered, ${mended} HP mended by the warm ash.`);
  run.reward = { gold, relic, potion, cards: boss ? [] : rollRewards(run, elite), boss };
  run.phase = boss ? 'won' : 'reward';
}

export function takeRewardCard(run, id) {
  if (id) {
    run.deck.push({ uid: uid(), id, upgraded: false });
    say(run, `${CARDS[id].name} joins your deck.`);
  }
  run.reward = null;
  run.phase = 'map';
}

// ---- rest / shop / event ----
export function restHeal(run) {
  const frac = run.relics.includes('ember_lantern') ? 0.5 : 0.3;
  const healed = heal(run, Math.round(run.maxhp * frac));
  say(run, `You rest and recover ${healed} HP.`);
  run.phase = 'map';
  return healed;
}

export function restUpgrade(run, cardUid) {
  const card = run.deck.find((c) => c.uid === cardUid && !c.upgraded);
  if (!card) return false;
  card.upgraded = true;
  say(run, `${CARDS[card.id].name} is reforged (+).`);
  run.phase = 'map';
  return true;
}

export function shopBuy(run, kind, index) {
  const s = run.shop;
  if (!s) return { ok: false };
  if (kind === 'card') {
    const item = s.cards[index];
    if (!item || item.sold || run.gold < item.price) return { ok: false, why: 'cannot buy' };
    run.gold -= item.price; item.sold = true;
    run.deck.push({ uid: uid(), id: item.id, upgraded: false });
  } else if (kind === 'relic') {
    if (!s.relic || s.relicSold || run.gold < s.relicPrice) return { ok: false, why: 'cannot buy' };
    run.gold -= s.relicPrice; s.relicSold = true;
    grantRelic(run, s.relic);
  } else if (kind === 'potion') {
    if (s.potionSold || run.gold < s.potionPrice || run.potions.length >= 3) return { ok: false, why: 'cannot buy' };
    run.gold -= s.potionPrice; s.potionSold = true;
    run.potions.push(s.potion);
  } else if (kind === 'remove') {
    if (s.removed || run.gold < s.removePrice) return { ok: false, why: 'cannot buy' };
    return { ok: true, needsCard: true };
  }
  return { ok: true };
}

export function shopRemoveCard(run, cardUid) {
  const s = run.shop;
  if (!s || s.removed || run.gold < s.removePrice) return false;
  const i = run.deck.findIndex((c) => c.uid === cardUid);
  if (i < 0) return false;
  run.gold -= s.removePrice;
  s.removed = true;
  say(run, `${CARDS[run.deck[i].id].name} is melted down.`);
  run.deck.splice(i, 1);
  return true;
}

export function leaveRoom(run) {
  run.shop = null; run.event = null; run.reward = null;
  if (run.phase !== 'won' && run.phase !== 'dead') run.phase = 'map';
}

export function chooseEvent(run, index) {
  const ev = run.event;
  if (!ev) return;
  const fx = ev.choices[index].fx;
  if (fx.goldCost && run.gold < fx.goldCost) { say(run, 'Not enough gold. The pedlar shrugs.'); }
  else {
    if (fx.goldCost) run.gold -= fx.goldCost;
    if (fx.hpCost) run.hp -= fx.hpCost;
    if (fx.maxhpCost) { run.maxhp -= fx.maxhpCost; run.hp = Math.min(run.hp, run.maxhp); }
    if (fx.heal) heal(run, fx.heal);
    if (fx.healFull) run.hp = run.maxhp;
    if (fx.gold) gainGold(run, fx.gold);
    if (fx.relic) grantRelic(run, randomRelic(run));
    if (fx.rareCard) {
      const rares = rewardPool().filter((id) => CARDS[id].rarity === 'rare');
      const id = run.rng.pick(rares);
      run.deck.push({ uid: uid(), id, upgraded: false });
      say(run, `${CARDS[id].name} joins your deck.`);
    }
    if (fx.upgradeRandom) {
      const pool = run.deck.filter((c) => !c.upgraded);
      if (pool.length) { const c = run.rng.pick(pool); c.upgraded = true; say(run, `${CARDS[c.id].name} is reforged (+).`); }
    }
    if (fx.removeRandom && run.deck.length > 5) {
      const i = run.rng.int(0, run.deck.length - 1);
      say(run, `${CARDS[run.deck[i].id].name} melts away.`);
      run.deck.splice(i, 1);
    }
    if (fx.potion && run.potions.length < 3) run.potions.push(randomPotion(run));
    if (fx.potion2 && run.potions.length < 3) run.potions.push(randomPotion(run));
  }
  run.event = null;
  if (!checkDeath(run)) run.phase = 'map';
}

// ---- autopilot: a greedy keeper, used to prove the loop end to end ----
function cardScore(run, def) {
  const fx = def.fx;
  let s = 0;
  if (fx.dmg) s += (fx.dmg + run.combat.str) * (fx.hits || 1) * (fx.aoe ? livingFoes(run).length : 1);
  const incoming = livingFoes(run).reduce((sum, f) => sum + ((f.intent && f.intent.atk) || 0) * ((f.intent && f.intent.hits) || 1), 0);
  if (fx.block) s += Math.min(fx.block, Math.max(0, incoming - run.combat.block)) * 1.15 + fx.block * 0.15;
  if (fx.str) s += fx.str * 7;
  if (fx.thorns) s += fx.thorns * 4;
  if (fx.poison) s += fx.poison * 1.6;
  if (fx.vuln) s += fx.vuln * 4;
  if (fx.weak) s += fx.weak * 3;
  if (fx.draw) s += fx.draw * 2;
  if (fx.energy) s += fx.energy * 3;
  if (fx.energyPerTurn) s += 9;
  if (fx.heal) s += Math.min(fx.heal, run.maxhp - run.hp) * 0.9;
  if (fx.maxhp) s += fx.maxhp;
  return s / (def.cost + 0.6);
}

export function autopilot(seed, maxSteps = 4000) {
  const run = newRun(seed);
  let steps = 0;
  while (run.phase !== 'won' && run.phase !== 'dead' && steps++ < maxSteps) {
    if (run.phase === 'map') {
      const options = reachable(run);
      // Prefer elites when healthy, rest when hurt, else the richest room.
      const nextFloor = run.floor + 1;
      const scored = options.map((i) => {
        const type = run.map[nextFloor][i].type;
        let s = { battle: 3, elite: run.hp > run.maxhp * 0.55 ? 6 : 0, event: 4, shop: run.gold > 90 ? 5 : 2, rest: run.hp < run.maxhp * 0.6 ? 7 : 2, treasure: 6, boss: 9 }[type];
        return { i, s };
      }).sort((a, b) => b.s - a.s);
      enterNode(run, scored[0].i);
    } else if (run.phase === 'combat') {
      const c = run.combat;
      let acted = true;
      while (acted && run.phase === 'combat') {
        acted = false;
        const playable = c.hand
          .map((card, i) => ({ i, def: cardDef(card.id, card.upgraded) }))
          .filter(({ def }) => def.cost <= c.energy)
          .sort((a, b) => cardScore(run, b.def) - cardScore(run, a.def));
        if (playable.length && cardScore(run, playable[0].def) > 0.5) {
          const weakest = livingFoes(run).sort((a, b) => a.hp - b.hp)[0];
          playCard(run, playable[0].i, weakest && weakest.uid);
          acted = true;
        }
      }
      if (run.phase === 'combat') {
        if (run.hp < 18 && run.potions.length) usePotion(run, 0);
        if (run.phase === 'combat') endTurn(run);
      }
    } else if (run.phase === 'reward') {
      const cards = run.reward.cards;
      const best = cards
        .map((id) => ({ id, def: cardDef(id, false) }))
        .sort((a, b) => (b.def.fx.dmg || 0) + (b.def.fx.str || 0) * 6 - ((a.def.fx.dmg || 0) + (a.def.fx.str || 0) * 6))[0];
      takeRewardCard(run, run.deck.length < 26 && best ? best.id : null);
    } else if (run.phase === 'rest') {
      const upgradable = run.deck.find((c) => !c.upgraded && CARDS[c.id].kind === 'attack');
      if (run.hp > run.maxhp * 0.55 && upgradable) restUpgrade(run, upgradable.uid);
      else restHeal(run);
    } else if (run.phase === 'shop') {
      const s = run.shop;
      const affordable = s.cards.map((item, i) => ({ item, i })).filter(({ item }) => !item.sold && run.gold >= item.price);
      if (s.relic && !s.relicSold && run.gold >= s.relicPrice) shopBuy(run, 'relic');
      else if (affordable.length) shopBuy(run, 'card', affordable[0].i);
      leaveRoom(run);
    } else if (run.phase === 'event') {
      chooseEvent(run, run.hp > 30 ? 0 : 1);
    } else if (run.phase === 'treasure') {
      leaveRoom(run);
    } else break;
  }
  return {
    seed, result: run.phase, floor: run.floor + 1, hp: run.hp, maxhp: run.maxhp,
    deckSize: run.deck.length, relics: run.relics.length, gold: run.gold,
    battles: run.stats.battles, elites: run.stats.elites, cardsPlayed: run.stats.cardsPlayed,
  };
}
