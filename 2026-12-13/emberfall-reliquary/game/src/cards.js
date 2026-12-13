// Emberfall Reliquary — card, relic, potion and foe definitions.
// Every name, number and flavour line here is original to this game.
//
// Card fields: cost (energy), kind (attack/skill/power), rarity, text shown to
// the player, and an fx bag the engine interprets:
//   dmg, hits, block, draw, energy, heal, str (strength), vuln, weak, poison,
//   thorns, exhaustSelf, aoe, gold, maxhp, retainBlock, copyDraw
// `up` holds the upgraded overrides; an upgraded card merges them over the base.

export const CARDS = {
  // ---- starting deck ----
  ember_strike: { name: 'Ember Strike', cost: 1, kind: 'attack', rarity: 'starter', icon: 'flame',
    text: 'Deal 6 damage.', fx: { dmg: 6 }, up: { text: 'Deal 9 damage.', fx: { dmg: 9 } } },
  ash_guard: { name: 'Ash Guard', cost: 1, kind: 'skill', rarity: 'starter', icon: 'shield',
    text: 'Gain 5 Block.', fx: { block: 5 }, up: { text: 'Gain 8 Block.', fx: { block: 8 } } },
  kindle: { name: 'Kindle', cost: 0, kind: 'skill', rarity: 'starter', icon: 'spark',
    text: 'Draw 1 card. Exhaust.', fx: { draw: 1, exhaustSelf: true },
    up: { text: 'Draw 2 cards. Exhaust.', fx: { draw: 2, exhaustSelf: true } } },

  // ---- common ----
  twin_cinders: { name: 'Twin Cinders', cost: 1, kind: 'attack', rarity: 'common', icon: 'flame',
    text: 'Deal 4 damage twice.', fx: { dmg: 4, hits: 2 },
    up: { text: 'Deal 5 damage twice.', fx: { dmg: 5, hits: 2 } } },
  soot_step: { name: 'Soot Step', cost: 1, kind: 'skill', rarity: 'common', icon: 'boot',
    text: 'Gain 4 Block. Draw 1 card.', fx: { block: 4, draw: 1 },
    up: { text: 'Gain 6 Block. Draw 1 card.', fx: { block: 6, draw: 1 } } },
  coal_toss: { name: 'Coal Toss', cost: 0, kind: 'attack', rarity: 'common', icon: 'coal',
    text: 'Deal 3 damage. Exhaust.', fx: { dmg: 3, exhaustSelf: true },
    up: { text: 'Deal 5 damage. Exhaust.', fx: { dmg: 5, exhaustSelf: true } } },
  bellows: { name: 'Bellows', cost: 1, kind: 'skill', rarity: 'common', icon: 'wind',
    text: 'Gain 1 Energy. Draw 1 card. Exhaust.', fx: { energy: 1, draw: 1, exhaustSelf: true },
    up: { cost: 0, text: 'Gain 1 Energy. Draw 1 card. Exhaust.' } },
  crackle: { name: 'Crackle', cost: 1, kind: 'attack', rarity: 'common', icon: 'bolt',
    text: 'Deal 5 damage. Apply 1 Vulnerable.', fx: { dmg: 5, vuln: 1 },
    up: { text: 'Deal 7 damage. Apply 2 Vulnerable.', fx: { dmg: 7, vuln: 2 } } },
  smoke_veil: { name: 'Smoke Veil', cost: 1, kind: 'skill', rarity: 'common', icon: 'cloud',
    text: 'Apply 2 Weak. Gain 3 Block.', fx: { weak: 2, block: 3 },
    up: { text: 'Apply 3 Weak. Gain 5 Block.', fx: { weak: 3, block: 5 } } },
  slag_wall: { name: 'Slag Wall', cost: 2, kind: 'skill', rarity: 'common', icon: 'wall',
    text: 'Gain 12 Block.', fx: { block: 12 }, up: { text: 'Gain 16 Block.', fx: { block: 16 } } },
  poke_the_coals: { name: 'Poke the Coals', cost: 1, kind: 'attack', rarity: 'common', icon: 'poker',
    text: 'Deal 7 damage. Take 2 damage.', fx: { dmg: 7, selfDmg: 2 },
    up: { text: 'Deal 10 damage. Take 2 damage.', fx: { dmg: 10, selfDmg: 2 } } },
  warm_hands: { name: 'Warm Hands', cost: 1, kind: 'skill', rarity: 'common', icon: 'hands',
    text: 'Heal 4 HP. Exhaust.', fx: { heal: 4, exhaustSelf: true },
    up: { text: 'Heal 7 HP. Exhaust.', fx: { heal: 7, exhaustSelf: true } } },
  cinder_rain: { name: 'Cinder Rain', cost: 1, kind: 'attack', rarity: 'common', icon: 'rain',
    text: 'Deal 4 damage to ALL enemies.', fx: { dmg: 4, aoe: true },
    up: { text: 'Deal 6 damage to ALL enemies.', fx: { dmg: 6, aoe: true } } },

  // ---- uncommon ----
  forge_heart: { name: 'Forge Heart', cost: 1, kind: 'power', rarity: 'uncommon', icon: 'heart',
    text: 'Gain 2 Strength.', fx: { str: 2 }, up: { text: 'Gain 3 Strength.', fx: { str: 3 } } },
  ember_poison: { name: 'Salamander Spit', cost: 1, kind: 'skill', rarity: 'uncommon', icon: 'vial',
    text: 'Apply 5 Poison.', fx: { poison: 5 }, up: { text: 'Apply 8 Poison.', fx: { poison: 8 } } },
  thornmail: { name: 'Briar Ash Mail', cost: 1, kind: 'power', rarity: 'uncommon', icon: 'thorn',
    text: 'Gain 3 Thorns.', fx: { thorns: 3 }, up: { text: 'Gain 5 Thorns.', fx: { thorns: 5 } } },
  anvil_drop: { name: 'Anvil Drop', cost: 2, kind: 'attack', rarity: 'uncommon', icon: 'anvil',
    text: 'Deal 16 damage.', fx: { dmg: 16 }, up: { text: 'Deal 22 damage.', fx: { dmg: 22 } } },
  second_wind: { name: 'Second Wind', cost: 1, kind: 'skill', rarity: 'uncommon', icon: 'wind',
    text: 'Draw 3 cards. Exhaust.', fx: { draw: 3, exhaustSelf: true },
    up: { cost: 0, text: 'Draw 3 cards. Exhaust.' } },
  molten_core: { name: 'Molten Core', cost: 2, kind: 'power', rarity: 'uncommon', icon: 'core',
    text: 'At the start of your turn, gain 1 Energy.', fx: { energyPerTurn: 1 },
    up: { cost: 1, text: 'At the start of your turn, gain 1 Energy.' } },
  mirror_ash: { name: 'Mirror Ash', cost: 1, kind: 'skill', rarity: 'uncommon', icon: 'mirror',
    text: 'Your Block is not removed at the start of next turn. Draw 1.',
    fx: { retainBlock: true, draw: 1 },
    up: { cost: 0, text: 'Your Block is not removed at the start of next turn. Draw 1.' } },
  rending_spark: { name: 'Rending Spark', cost: 1, kind: 'attack', rarity: 'uncommon', icon: 'bolt',
    text: 'Deal 8 damage. If the target is Vulnerable, deal 6 more.',
    fx: { dmg: 8, bonusVsVuln: 6 },
    up: { text: 'Deal 11 damage. If the target is Vulnerable, deal 8 more.', fx: { dmg: 11, bonusVsVuln: 8 } } },
  gilded_prayer: { name: 'Gilded Prayer', cost: 1, kind: 'skill', rarity: 'uncommon', icon: 'coin',
    text: 'Gain 18 gold. Exhaust.', fx: { gold: 18, exhaustSelf: true },
    up: { text: 'Gain 30 gold. Exhaust.', fx: { gold: 30, exhaustSelf: true } } },
  phoenix_feather: { name: 'Phoenix Feather', cost: 2, kind: 'skill', rarity: 'uncommon', icon: 'feather',
    text: 'Heal 10 HP. Exhaust.', fx: { heal: 10, exhaustSelf: true },
    up: { text: 'Heal 16 HP. Exhaust.', fx: { heal: 16, exhaustSelf: true } } },

  // ---- rare ----
  supernova: { name: 'Supernova', cost: 3, kind: 'attack', rarity: 'rare', icon: 'star',
    text: 'Deal 14 damage to ALL enemies. Exhaust.', fx: { dmg: 14, aoe: true, exhaustSelf: true },
    up: { text: 'Deal 20 damage to ALL enemies. Exhaust.', fx: { dmg: 20, aoe: true, exhaustSelf: true } } },
  eternal_flame: { name: 'Eternal Flame', cost: 2, kind: 'power', rarity: 'rare', icon: 'flame',
    text: 'Gain 3 Strength and 2 Thorns.', fx: { str: 3, thorns: 2 },
    up: { cost: 1, text: 'Gain 3 Strength and 2 Thorns.' } },
  time_ember: { name: 'Time Ember', cost: 0, kind: 'skill', rarity: 'rare', icon: 'hourglass',
    text: 'Gain 2 Energy. Draw 2 cards. Exhaust.', fx: { energy: 2, draw: 2, exhaustSelf: true },
    up: { text: 'Gain 2 Energy. Draw 3 cards. Exhaust.', fx: { energy: 2, draw: 3, exhaustSelf: true } } },
  heart_of_the_mountain: { name: 'Heart of the Mountain', cost: 2, kind: 'skill', rarity: 'rare', icon: 'mountain',
    text: 'Gain 8 Max HP. Heal 8 HP. Exhaust.', fx: { maxhp: 8, heal: 8, exhaustSelf: true },
    up: { cost: 1, text: 'Gain 8 Max HP. Heal 8 HP. Exhaust.' } },
  executioners_brand: { name: "Executioner's Brand", cost: 2, kind: 'attack', rarity: 'rare', icon: 'brand',
    text: 'Deal 12 damage. Double damage if the target is below half HP.',
    fx: { dmg: 12, execute: true },
    up: { text: 'Deal 16 damage. Double damage if the target is below half HP.', fx: { dmg: 16, execute: true } } },
  ash_phoenix: { name: 'Ash Phoenix', cost: 2, kind: 'attack', rarity: 'rare', icon: 'phoenix',
    text: 'Deal 10 damage. Heal HP equal to unblocked damage. Exhaust.',
    fx: { dmg: 10, lifesteal: true, exhaustSelf: true },
    up: { text: 'Deal 14 damage. Heal HP equal to unblocked damage. Exhaust.', fx: { dmg: 14, lifesteal: true, exhaustSelf: true } } },
};

export const STARTER_DECK = [
  'ember_strike', 'ember_strike', 'ember_strike', 'ember_strike',
  'ash_guard', 'ash_guard', 'ash_guard', 'ash_guard',
  'kindle', 'crackle',
];

export const RELICS = {
  coal_heart: { name: 'Coal Heart', icon: 'heart', text: 'Start each combat with 6 Block.' },
  brass_bellows: { name: 'Brass Bellows', icon: 'wind', text: 'Gain 1 Energy on the first turn of each combat.' },
  lucky_ember: { name: 'Lucky Ember', icon: 'spark', text: 'Draw 1 extra card on the first turn of each combat.' },
  iron_skin: { name: 'Iron Skin', icon: 'shield', text: 'Gain 10 Max HP and heal 10.' },
  thorn_crown: { name: 'Thorn Crown', icon: 'thorn', text: 'Start each combat with 2 Thorns.' },
  misers_purse: { name: "Miser's Purse", icon: 'coin', text: 'Enemies drop 25% more gold.' },
  vial_rack: { name: 'Vial Rack', icon: 'vial', text: 'Gain a random potion after every elite or boss.' },
  phoenix_down: { name: 'Phoenix Down', icon: 'feather', text: 'The first time you would die, revive at 30% HP instead.' },
  war_drum: { name: 'War Drum', icon: 'drum', text: 'Start each combat with 1 Strength.' },
  ember_lantern: { name: 'Ember Lantern', icon: 'lantern', text: 'Rest sites heal 50% instead of 30%.' },
};

export const POTIONS = {
  fire_flask: { name: 'Fire Flask', icon: 'flame', text: 'Deal 12 damage to a random enemy.' },
  stone_skin: { name: 'Stone Skin Draught', icon: 'shield', text: 'Gain 12 Block.' },
  swift_tea: { name: 'Swift Tea', icon: 'wind', text: 'Gain 2 Energy and draw 2 cards.' },
  mending_salve: { name: 'Mending Salve', icon: 'heart', text: 'Heal 12 HP.' },
  venom_vial: { name: 'Venom Vial', icon: 'vial', text: 'Apply 8 Poison to a random enemy.' },
};

// Foe templates. `moves` is the intent cycle the engine walks (with a little
// seeded jitter): atk = damage, blk = block it gains, buff/debuff as named.
export const FOES = {
  soot_imp: { name: 'Soot Imp', hp: [20, 26], shape: 'imp', hue: 18,
    moves: [{ atk: 6 }, { atk: 4, hits: 2 }, { buffStr: 2 }, { atk: 8 }] },
  cinder_hound: { name: 'Cinder Hound', hp: [26, 33], shape: 'hound', hue: 28,
    moves: [{ atk: 7 }, { atk: 5, weak: 1 }, { atk: 9 }] },
  ash_wraith: { name: 'Ash Wraith', hp: [22, 29], shape: 'wraith', hue: 260,
    moves: [{ atk: 5, vuln: 1 }, { blk: 8 }, { atk: 10 }] },
  slag_golem: { name: 'Slag Golem', hp: [44, 54], shape: 'golem', hue: 200,
    moves: [{ atk: 10 }, { blk: 12 }, { atk: 14 }, { buffStr: 2 }] },
  ember_cultist: { name: 'Ember Cultist', hp: [29, 36], shape: 'cultist', hue: 340,
    moves: [{ buffStr: 3 }, { atk: 8 }, { atk: 6, hits: 2 }, { heal: 8 }] },
  glass_serpent: { name: 'Glass Serpent', hp: [32, 40], shape: 'serpent', hue: 150,
    moves: [{ poison: 3 }, { atk: 8 }, { atk: 5, hits: 3 }] },
  furnace_knight: { name: 'Furnace Knight', hp: [66, 78], shape: 'knight', hue: 8, elite: true,
    moves: [{ atk: 12 }, { blk: 14, buffStr: 1 }, { atk: 7, hits: 2 }, { atk: 18 }] },
  mirror_witch: { name: 'Mirror Witch', hp: [55, 66], shape: 'witch', hue: 290, elite: true,
    moves: [{ vuln: 2, weak: 1 }, { atk: 13 }, { blk: 10, heal: 6 }, { atk: 9, hits: 2 }] },
  reliquary_warden: { name: 'The Reliquary Warden', hp: [118, 118], shape: 'warden', hue: 45, boss: true,
    moves: [{ atk: 14 }, { blk: 16, buffStr: 2 }, { atk: 9, hits: 2 }, { vuln: 2, atk: 10 }, { atk: 22 }] },
};

export const ENCOUNTERS = {
  early: [['soot_imp'], ['cinder_hound'], ['soot_imp', 'soot_imp'], ['ash_wraith']],
  mid: [['ember_cultist'], ['glass_serpent'], ['slag_golem'], ['cinder_hound', 'ash_wraith'], ['soot_imp', 'ember_cultist']],
  late: [['slag_golem', 'soot_imp'], ['glass_serpent', 'ember_cultist'], ['ash_wraith', 'ash_wraith'], ['slag_golem', 'cinder_hound']],
  elite: [['furnace_knight'], ['mirror_witch']],
  boss: [['reliquary_warden']],
};

export const EVENTS = [
  { id: 'shrine', title: 'A Shrine of Cold Ash', body: 'A stone bowl still smoulders. Something in it wants feeding.',
    choices: [
      { label: 'Offer 8 HP — gain a random relic', fx: { hpCost: 8, relic: true } },
      { label: 'Warm your hands — heal 12 HP', fx: { heal: 12 } },
      { label: 'Walk away', fx: {} },
    ] },
  { id: 'pedlar', title: 'The Ash Pedlar', body: '“Cards for coin, coin for cards. No refunds, no names.”',
    choices: [
      { label: 'Buy a rare card for 60 gold', fx: { goldCost: 60, rareCard: true } },
      { label: 'Sell a memory — lose 5 Max HP, gain 70 gold', fx: { maxhpCost: 5, gold: 70 } },
      { label: 'Walk away', fx: {} },
    ] },
  { id: 'forge', title: 'A Sleeping Forge', body: 'The coals breathe slowly. One card could be reforged here.',
    choices: [
      { label: 'Upgrade a random card', fx: { upgradeRandom: true } },
      { label: 'Melt a card down — remove a random card, gain 25 gold', fx: { removeRandom: true, gold: 25 } },
      { label: 'Walk away', fx: {} },
    ] },
  { id: 'pool', title: 'The Ember Pool', body: 'Liquid light laps at black stone. It looks… drinkable. Probably.',
    choices: [
      { label: 'Drink — heal to full, gain a random potion', fx: { healFull: true, potion: true } },
      { label: 'Bottle it — gain 2 random potions', fx: { potion: true, potion2: true } },
      { label: 'Walk away', fx: {} },
    ] },
];

export function cardDef(id, upgraded) {
  const base = CARDS[id];
  if (!base) throw new Error('unknown card ' + id);
  if (!upgraded || !base.up) return { id, upgraded: false, ...base, fx: { ...base.fx } };
  const merged = { id, upgraded: true, ...base, ...base.up, fx: { ...base.fx, ...(base.up.fx || {}) } };
  delete merged.up;
  return merged;
}

export function rewardPool() {
  return Object.keys(CARDS).filter((id) => CARDS[id].rarity !== 'starter');
}
