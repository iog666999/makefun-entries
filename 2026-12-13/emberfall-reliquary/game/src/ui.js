// Emberfall Reliquary — browser UI. Renders the engine's state, turns clicks
// and keys into engine calls, draws every creature and card face as inline
// SVG (no image files, no network), and stages deterministic screenshot
// scenes when the page is opened with ?shot=map|combat|reward|boss.
import { CARDS, RELICS, POTIONS, cardDef } from './cards.js';
import {
  newRun, reachable, enterNode, playCard, endTurn, usePotion, intentText,
  takeRewardCard, restHeal, restUpgrade, shopBuy, shopRemoveCard,
  chooseEvent, leaveRoom, FLOORS,
} from './engine.js';

const stage = document.getElementById('stage');
const topbar = document.getElementById('topbar');
const modal = document.getElementById('modal');
const params = new URLSearchParams(location.search);

let run = null;
let screen = 'title'; // title | game
let selectedCard = -1;
let picking = null; // {kind:'upgrade'|'remove'} while choosing a deck card
let muted = false;
let audioCtx = null;

// ---------- tiny synth: card whoosh, hit thud, coin, victory arpeggio ----------
function tone(freq, dur = 0.12, type = 'triangle', gain = 0.06, slide = 0) {
  if (muted) return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const t = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const amp = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
    amp.gain.setValueAtTime(gain, t);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(amp).connect(audioCtx.destination);
    osc.start(t); osc.stop(t + dur);
  } catch { /* audio is decoration; never break the game for it */ }
}
const sfx = {
  card: () => tone(520, 0.1, 'triangle', 0.05, 260),
  hit: () => tone(140, 0.16, 'sawtooth', 0.07, -70),
  block: () => tone(240, 0.1, 'square', 0.04, -60),
  coin: () => { tone(988, 0.09, 'sine', 0.05); setTimeout(() => tone(1319, 0.14, 'sine', 0.05), 70); },
  win: () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.06), i * 110)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.3, 'triangle', 0.06), i * 160)),
  turn: () => tone(330, 0.08, 'sine', 0.04, 60),
};

// ---------- drifting ember particles behind everything ----------
function startEmbers() {
  const canvas = document.getElementById('embers');
  const ctx = canvas.getContext('2d');
  let w = 0, h = 0;
  const resize = () => { w = canvas.width = innerWidth; h = canvas.height = innerHeight; };
  resize(); addEventListener('resize', resize);
  const sparks = Array.from({ length: 70 }, () => ({
    x: Math.random(), y: Math.random(), r: 0.8 + Math.random() * 2.2,
    vy: 0.0004 + Math.random() * 0.0011, sway: Math.random() * Math.PI * 2,
  }));
  (function frame(t) {
    ctx.clearRect(0, 0, w, h);
    for (const s of sparks) {
      s.y -= s.vy; if (s.y < -0.02) { s.y = 1.02; s.x = Math.random(); }
      const x = (s.x + Math.sin(t / 1600 + s.sway) * 0.012) * w;
      ctx.beginPath();
      ctx.arc(x, s.y * h, s.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255,${140 + Math.floor(60 * Math.sin(s.sway))},60,0.55)`;
      ctx.fill();
    }
    requestAnimationFrame(frame);
  })(0);
}

// ---------- inline SVG art: one silhouette family per creature ----------
const ICONS = {
  flame: 'M32 4 C40 18 52 24 52 40 a20 20 0 1 1 -40 0 C12 26 24 18 32 4 Z M32 30 c5 7 10 9 10 16 a10 10 0 1 1 -20 0 c0-7 5-9 10-16Z',
  shield: 'M32 4 L54 12 V32 C54 48 44 57 32 62 C20 57 10 48 10 32 V12 Z',
  spark: 'M32 2 L38 26 L62 32 L38 38 L32 62 L26 38 L2 32 L26 26 Z',
  boot: 'M20 4 h16 v34 l18 8 v10 H20 Z',
  coal: 'M14 44 L22 18 L42 10 L54 30 L46 52 L24 56 Z',
  wind: 'M8 22 h30 a9 9 0 1 0 -9-9 M4 36 h40 a9 9 0 1 1 -9 9 M10 50 h22',
  bolt: 'M38 2 L14 38 h16 L24 62 L52 24 H34 Z',
  cloud: 'M18 50 a12 12 0 1 1 4-23 a16 16 0 0 1 30 4 a11 11 0 1 1 -2 19 Z',
  wall: 'M6 14 h52 v38 H6 Z M6 27 h52 M6 40 h52 M22 14 v13 M42 14 v13 M32 27 v13 M22 40 v12 M42 40 v12',
  poker: 'M14 56 L44 14 l6 6 L24 56 Z M44 8 a7 7 0 1 1 8 8 a7 7 0 1 1 -8-8Z',
  hands: 'M14 54 V26 a6 6 0 0 1 12 0 V18 a6 6 0 0 1 12 0 v8 a6 6 0 0 1 12 0 v16 c0 12-8 18-18 18 S14 66 14 54Z',
  rain: 'M18 12 l-6 16 M34 10 l-6 16 M50 12 l-6 16 M24 36 l-6 16 M42 36 l-6 16',
  heart: 'M32 58 C10 40 6 26 14 15 C21 6 32 10 32 20 C32 10 43 6 50 15 C58 26 54 40 32 58Z',
  vial: 'M26 4 h12 M28 4 v14 L16 46 a8 8 0 0 0 8 10 h16 a8 8 0 0 0 8-10 L36 18 V4 M20 40 h24',
  thorn: 'M32 60 C32 40 32 24 32 6 M32 34 L16 22 M32 26 L48 14 M32 46 L18 38 M32 42 L46 32',
  anvil: 'M6 22 h52 l-14 10 h-8 v12 h10 v10 H18 V44 h10 V32 h-8 Z',
  core: 'M32 6 a26 26 0 1 0 0 52 a26 26 0 1 0 0-52 M32 20 a12 12 0 1 0 0 24 a12 12 0 1 0 0-24',
  mirror: 'M32 4 a22 22 0 1 0 0 44 a22 22 0 1 0 0-44 M26 54 h12 l4 8 H22 Z M22 20 l14 14 M30 14 l14 14',
  coin: 'M32 6 a26 26 0 1 0 0 52 a26 26 0 1 0 0-52 M32 18 v28 M40 24 c-2-3-14-3-14 3 c0 8 16 4 16 11 c0 6-12 6-15 2',
  feather: 'M52 6 C30 8 14 26 12 52 l-4 6 8-2 C42 52 56 32 52 6Z M14 50 C24 34 36 22 48 14',
  star: 'M32 4 L39 25 L61 25 L43 38 L50 60 L32 46 L14 60 L21 38 L3 25 L25 25 Z',
  hourglass: 'M16 4 h32 M16 60 h32 M20 4 c0 16 24 16 24 26 c0 10-24 10-24 26 M44 4 c0 16-24 16-24 26 c0 10 24 10 24 26',
  mountain: 'M4 56 L24 18 L34 34 L42 22 L60 56 Z M24 18 l-4 10 h9 Z',
  brand: 'M32 4 a28 28 0 1 0 0 56 a28 28 0 1 0 0-56 M32 18 v28 M20 28 h24',
  phoenix: 'M32 58 C20 46 12 34 14 16 C22 26 26 26 28 12 C34 24 40 24 50 14 C52 34 44 48 32 58Z',
  drum: 'M12 18 a20 7 0 1 0 40 0 a20 7 0 1 0 -40 0 M12 18 v28 a20 7 0 0 0 40 0 V18 M18 6 l10 12 M46 6 L36 18',
  lantern: 'M24 4 h16 M20 14 h24 l4 34 H16 Z M32 24 c5 6 8 8 8 13 a8 8 0 1 1 -16 0 c0-5 3-7 8-13Z',
};
function iconSvg(name, size = 44, color = '#7a3a10') {
  const path = ICONS[name] || ICONS.spark;
  return `<svg width="${size}" height="${size}" viewBox="0 0 64 64" fill="none" stroke="${color}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`;
}

function creatureSvg(shape, hue, size = 168) {
  const body = `hsl(${hue} 55% 42%)`, dark = `hsl(${hue} 60% 26%)`, glow = `hsl(${hue} 95% 68%)`;
  const eyes = (x1, x2, y, r = 5) =>
    `<circle cx="${x1}" cy="${y}" r="${r}" fill="${glow}"/><circle cx="${x2}" cy="${y}" r="${r}" fill="${glow}"/>`;
  const shapes = {
    hero: `<path d="M70 178 L82 92 Q100 74 118 92 L130 178 Z" fill="#8a3a0c"/>
      <path d="M82 92 Q100 60 118 92 L112 118 Q100 128 88 118 Z" fill="#5a2410"/>
      <circle cx="100" cy="84" r="17" fill="#e8b98a"/>
      <path d="M83 80 Q100 58 117 80 Q108 66 100 68 Q92 66 83 80Z" fill="#3a1c08"/>
      <path d="M128 96 L162 52 L170 58 L140 108 Z" fill="#d9d9e2"/><path d="M124 104 l14-8 5 8-14 8Z" fill="#8a5a28"/>
      <path d="M100 118 c7 10 12 13 12 21 a12 12 0 1 1 -24 0 c0-8 5-11 12-21Z" fill="#ffb066"/>`,
    imp: `<path d="M55 170 Q40 105 62 78 L46 34 L78 58 Q100 46 122 58 L154 34 L138 78 Q160 105 145 170 Z" fill="${body}"/>
      <path d="M62 170 Q100 150 138 170 L132 184 H68Z" fill="${dark}"/>${eyes(82, 118, 96, 7)}
      <path d="M78 128 Q100 144 122 128 L112 142 L100 132 L88 142Z" fill="#fff3d6"/>`,
    hound: `<ellipse cx="100" cy="132" rx="58" ry="40" fill="${body}"/>
      <path d="M128 108 L176 84 L182 104 L142 130Z" fill="${dark}"/>
      <path d="M136 92 L128 56 L156 78Z M150 84 L160 50 L172 84Z" fill="${body}"/>
      <circle cx="162" cy="96" r="6" fill="${glow}"/>
      <path d="M150 116 l8 12 7-11 8 10" stroke="#fff3d6" stroke-width="5" fill="none"/>
      <path d="M52 118 Q18 96 26 62 Q48 88 62 104Z" fill="${dark}"/>
      <path d="M70 166 v18 M128 166 v18" stroke="${dark}" stroke-width="13" stroke-linecap="round"/>`,
    wraith: `<path d="M58 182 Q48 92 72 58 Q100 30 128 58 Q152 92 142 182 L124 162 L108 184 L92 162 L76 184Z" fill="${body}" opacity=".92"/>
      <ellipse cx="100" cy="82" rx="26" ry="30" fill="${dark}"/>${eyes(88, 112, 80, 6)}
      <ellipse cx="100" cy="104" rx="8" ry="13" fill="#0d0714"/>`,
    golem: `<path d="M52 184 L58 96 L76 66 H124 L142 96 L148 184Z" fill="${body}"/>
      <path d="M58 96 L26 130 L40 148 L62 124 M142 96 L174 130 L160 148 L138 124" fill="${dark}"/>
      <rect x="76" y="34" width="48" height="38" rx="9" fill="${dark}"/>${eyes(90, 110, 52, 5)}
      <path d="M70 120 h60 M84 96 v40 M116 96 v40" stroke="${glow}" stroke-width="4" opacity=".8"/>`,
    cultist: `<path d="M64 184 L76 92 Q100 70 124 92 L136 184Z" fill="${body}"/>
      <path d="M76 92 Q100 44 124 92 Q112 74 100 76 Q88 74 76 92Z" fill="${dark}"/>
      <circle cx="100" cy="86" r="16" fill="#160a12"/>${eyes(93, 107, 86, 3.6)}
      <path d="M138 184 V84 M138 84 c8 10 12 13 12 20 a12 12 0 1 1 -24 0 c0-7 4-10 12-20Z" fill="#8a5a28"/>`,
    serpent: `<path d="M40 178 Q120 190 138 140 Q150 104 104 96 Q62 90 74 58 Q82 34 112 30" fill="none" stroke="${body}" stroke-width="30" stroke-linecap="round"/>
      <path d="M104 14 L142 30 L106 52 Q88 34 104 14Z" fill="${dark}"/><circle cx="116" cy="30" r="5" fill="${glow}"/>
      <path d="M138 34 l24-4 M138 40 l22 6" stroke="#e5484d" stroke-width="4" stroke-linecap="round"/>`,
    knight: `<path d="M62 184 L70 104 H130 L138 184Z" fill="${body}"/>
      <path d="M74 104 Q72 52 100 44 Q128 52 126 104Z" fill="${dark}"/>
      <path d="M100 44 Q96 18 122 8 Q112 30 116 48Z" fill="#e5484d"/>
      <rect x="82" y="72" width="36" height="7" rx="3" fill="${glow}"/>
      <path d="M138 96 L176 60 L184 68 L148 112Z" fill="#d9d9e2"/>
      <path d="M44 100 h30 v52 q-15 14-30 0Z" fill="${dark}"/><path d="M59 112 c5 7 8 9 8 14 a8 8 0 1 1 -16 0 c0-5 3-7 8-14Z" fill="#ffb066"/>`,
    witch: `<path d="M66 184 L80 108 Q100 92 120 108 L134 184Z" fill="${body}"/>
      <circle cx="100" cy="92" r="17" fill="#e8c9a8"/>
      <path d="M52 82 Q100 62 148 82 L108 78 L96 26 Q88 58 70 76Z" fill="${dark}"/>
      ${eyes(93, 107, 92, 3.4)}
      <circle cx="152" cy="70" r="17" fill="#cfe8ff" opacity=".85"/><path d="M140 84 L128 128" stroke="#8a5a28" stroke-width="6" stroke-linecap="round"/>`,
    warden: `<path d="M48 186 L58 96 Q100 66 142 96 L152 186Z" fill="${body}"/>
      <path d="M58 96 L22 140 L40 156 L64 122 M142 96 L178 140 L160 156 L136 122" fill="${dark}"/>
      <path d="M72 74 Q72 30 100 24 Q128 30 128 74 L116 92 H84Z" fill="${dark}"/>
      <path d="M72 40 L44 12 L76 24 M128 40 L156 12 L124 24" fill="${body}"/>
      ${eyes(88, 112, 58, 6)}
      <rect x="78" y="112" width="44" height="52" rx="8" fill="#2a1608" stroke="${glow}" stroke-width="3"/>
      <path d="M100 122 c8 11 13 14 13 22 a13 13 0 1 1 -26 0 c0-8 5-11 13-22Z" fill="#ffc46b"/>`,
  };
  return `<svg class="portrait" width="${size}" height="${size}" viewBox="0 0 200 200">${shapes[shape] || shapes.imp}</svg>`;
}

// ---------- shared fragments ----------
const NODE_ICON = { battle: '⚔', elite: '☠', boss: '♛', rest: '🔥', shop: '⚖', event: '?', treasure: '✦' };
const NODE_NAME = { battle: 'Battle', elite: 'Elite', boss: 'The Warden', rest: 'Rest', shop: 'Shop', event: 'Mystery', treasure: 'Treasure' };

function cardHtml(id, upgraded, extra = '', attrs = '') {
  const def = cardDef(id, upgraded);
  const hue = { attack: 18, skill: 140, power: 265 }[def.kind];
  return `<div class="card ${def.kind} ${def.rarity} ${extra}" ${attrs} title="${def.name}${upgraded ? '+' : ''} — ${def.text}">
    <div class="cost">${def.cost}</div>
    <h3>${def.name}${upgraded ? '+' : ''}</h3>
    <div class="art" style="background:radial-gradient(circle at 50% 38%, hsl(${hue} 80% 78%), hsl(${hue} 62% 52%))">${iconSvg(def.icon, 52)}</div>
    <div class="kind">${def.rarity} · ${def.kind}</div>
    <div class="text">${def.text}</div>
  </div>`;
}

function statusChips(c, isHero) {
  const chips = [];
  if (c.block > 0) chips.push(`<span class="chip block">🛡 Block ${c.block}</span>`);
  if (c.str) chips.push(`<span class="chip ${c.str > 0 ? 'good' : 'bad'}">Strength ${c.str > 0 ? '+' : ''}${c.str}</span>`);
  if (c.thorns) chips.push(`<span class="chip good">Thorns ${c.thorns}</span>`);
  if (c.vuln) chips.push(`<span class="chip bad">Vulnerable ${c.vuln}</span>`);
  if (c.weak) chips.push(`<span class="chip bad">Weak ${c.weak}</span>`);
  if (c.poison) chips.push(`<span class="chip bad">☠ Poison ${c.poison}</span>`);
  if (isHero && c.energyPerTurn) chips.push(`<span class="chip good">+${c.energyPerTurn} Energy/turn</span>`);
  return chips.join('');
}

function logHtml() {
  return `<div id="log">${run.log.slice(-6).map((line) => `<div>${line}</div>`).join('')}</div>`;
}

function renderTop() {
  if (screen === 'title' || !run) {
    topbar.innerHTML = `<div class="brand">EMBERFALL<small>RELIQUARY</small></div><div class="spacer"></div>
      <span class="stat" style="color:var(--dim)">a roguelike deckbuilder · 13 floors · one Warden</span>`;
    return;
  }
  const hpPct = Math.max(0, (run.hp / run.maxhp) * 100);
  topbar.innerHTML = `
    <div class="brand">EMBERFALL<small>RELIQUARY</small></div>
    <div class="stat">❤ <div class="hpbar"><i style="width:${hpPct}%"></i><span>${run.hp} / ${run.maxhp}</span></div></div>
    <div class="stat" title="Gold">🪙 ${run.gold}</div>
    <div class="stat" title="Floor">🏯 ${Math.max(0, run.floor + 1)} / ${FLOORS}</div>
    <div class="relics">${run.relics.map((id) => `<div class="relic" title="${RELICS[id].name} — ${RELICS[id].text}">${iconSvg(RELICS[id].icon, 20, '#ffc46b')}</div>`).join('')}</div>
    <div class="relics">${run.potions.map((id, i) => `<div class="relic potion" data-potion="${i}" title="${POTIONS[id].name} — ${POTIONS[id].text} (click in combat to use)">${iconSvg(POTIONS[id].icon, 20, '#7fe8d2')}</div>`).join('')}</div>
    <div class="spacer"></div>
    <button id="deckBtn">🂠 Deck (${run.deck.length})</button>
    <button id="muteBtn" title="Toggle sound">${muted ? '🔇' : '🔊'}</button>
    <button id="newBtn">New run</button>`;
  document.getElementById('deckBtn').onclick = () => showDeck();
  document.getElementById('muteBtn').onclick = () => { muted = !muted; render(); };
  document.getElementById('newBtn').onclick = () => { screen = 'title'; render(); };
  topbar.querySelectorAll('[data-potion]').forEach((el) => {
    el.onclick = () => {
      if (run.phase !== 'combat') return;
      usePotion(run, Number(el.dataset.potion));
      sfx.card(); afterAction();
    };
  });
}

function showDeck(pickKind = null) {
  picking = pickKind ? { kind: pickKind } : null;
  const sorted = [...run.deck].sort((a, b) => CARDS[a.id].name.localeCompare(CARDS[b.id].name));
  modal.innerHTML = `<div class="modalbox">
    <h2>${pickKind === 'upgrade' ? 'Choose a card to reforge (+)' : pickKind === 'remove' ? 'Choose a card to melt down' : `Your deck — ${run.deck.length} cards`}</h2>
    <div class="deckgrid">${sorted.map((c) => cardHtml(c.id, c.upgraded, 'static', `data-uid="${c.uid}"`)).join('')}</div>
    <p style="margin-top:20px"><button id="closeModal">${pickKind ? 'Cancel' : 'Close'}</button></p>
  </div>`;
  modal.classList.add('open');
  document.getElementById('closeModal').onclick = closeModal;
  if (pickKind) {
    modal.querySelectorAll('.card').forEach((el) => {
      el.style.cursor = 'pointer';
      el.onclick = () => {
        const uid = Number(el.dataset.uid);
        if (pickKind === 'upgrade') { if (restUpgrade(run, uid)) { sfx.win(); closeModal(); render(); } }
        if (pickKind === 'remove') { if (shopRemoveCard(run, uid)) { sfx.coin(); closeModal(); render(); } }
      };
    });
  }
}
function closeModal() { modal.classList.remove('open'); modal.innerHTML = ''; picking = null; }
modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });

// ---------- screens ----------
function renderTitle() {
  const seed = params.get('seed') || Math.floor(Math.random() * 90000 + 10000);
  stage.innerHTML = `<div class="screen">
    <div style="font-size:54px">🔥</div>
    <h1 class="title">EMBERFALL</h1>
    <div class="subtitle">— R E L I Q U A R Y —</div>
    <p style="max-width:640px; text-align:center; font-size:17px; line-height:1.6">
      You are the last keeper of a burning reliquary. Climb <b>13 floors</b> of branching rooms,
      build a deck from the ashes, and take the Heart of the Mountain back from the Warden.</p>
    <div class="howto">
      <div><b>⚔ READ THE INTENT</b>Every foe telegraphs its next move above its head. Block the big hits, punish the quiet turns.</div>
      <div><b>🂠 BUILD THE DECK</b>Win cards, relics and potions. Upgrade at rest sites, melt weak cards at the shop. A lean deck beats a fat one.</div>
      <div><b>♛ KILL THE WARDEN</b>Elites guard relics, mysteries gamble with your blood, and floor 13 holds the Warden. Death is permanent; the seed is not.</div>
    </div>
    <button class="primary" id="beginBtn">Begin the climb</button>
    <div class="seedrow">Seed <input id="seedInput" value="${seed}"> <span>same seed, same reliquary · keys 1–9 play cards, E ends turn</span></div>
  </div>`;
  document.getElementById('beginBtn').onclick = () => {
    const value = parseInt(document.getElementById('seedInput').value, 10);
    startRun(Number.isFinite(value) ? value : seed);
  };
}

function startRun(seed) {
  run = newRun(seed);
  screen = 'game';
  selectedCard = -1;
  sfx.turn();
  render();
}

function renderMap() {
  const reach = reachable(run);
  const nextFloor = run.floor + 1;
  const pos = (node, floor) => ({
    x: 14 + node.col * 24,
    y: 94 - (floor / (FLOORS - 1)) * 88,
  });
  let lines = '';
  run.map.forEach((row, f) => {
    if (f >= FLOORS - 1) return;
    row.forEach((node) => {
      const a = pos(node, f);
      (node.next || []).forEach((j) => {
        const b = pos(run.map[f + 1][j], f + 1);
        const lit = run.visited.includes(node.id) && run.visited.includes(run.map[f + 1][j].id);
        lines += `<line x1="${a.x}%" y1="${a.y}%" x2="${b.x}%" y2="${b.y}%" stroke="${lit ? '#ff8a3c' : '#5a3a1e'}" stroke-width="${lit ? 3 : 2}" stroke-dasharray="${lit ? '' : '5 6'}"/>`;
      });
    });
  });
  let nodes = '';
  run.map.forEach((row, f) => {
    nodes += `<div class="floorlabel" style="top:calc(${pos(row[0], f).y}% - 8px)">F${f + 1}</div>`;
    row.forEach((node, i) => {
      const p = pos(node, f);
      const isReach = f === nextFloor && reach.includes(i);
      const cls = ['node', node.type,
        run.visited.includes(node.id) ? 'visited' : '',
        f === run.floor && i === run.nodeIndex ? 'current' : '',
        isReach ? 'reachable' : (f > nextFloor || (f === nextFloor && !isReach) ? 'dim' : ''),
      ].join(' ');
      nodes += `<div class="${cls}" style="left:${p.x}%; top:${p.y}%" ${isReach ? `data-node="${i}"` : ''}
        title="Floor ${f + 1} — ${NODE_NAME[node.type]}">${NODE_ICON[node.type]}</div>`;
    });
  });
  stage.innerHTML = `<div class="mapwrap">
    <div class="mapside">
      <div class="panel"><h2>Choose your path</h2>
        <p>Glowing rooms are within reach. Every route ends at the Warden on floor ${FLOORS} — pick the risks your deck can afford.</p></div>
      <div class="panel legend">
        ⚔ Battle &nbsp; ☠ Elite (relic!)<br>🔥 Rest / upgrade &nbsp; ⚖ Shop<br>
        ? Mystery &nbsp; ✦ Treasure &nbsp; ♛ Boss
      </div>
      <div class="panel"><h2>Seed ${run.seed}</h2><p>${run.deck.length} cards · ${run.relics.length} relics · ${run.stats.battles} battles won</p></div>
    </div>
    <div class="mapboard"><svg>${lines}</svg>${nodes}</div>
  </div>${logHtml()}`;
  stage.querySelectorAll('[data-node]').forEach((el) => {
    el.onclick = () => { enterNode(run, Number(el.dataset.node)); selectedCard = -1; sfx.turn(); render(); };
  });
}

function renderCombat() {
  const c = run.combat;
  const foesAlive = c.foes.filter((f) => f.hp > 0);
  const needsPick = selectedCard >= 0 && foesAlive.length > 1;
  const foeHtml = c.foes.map((foe) => {
    if (foe.hp <= 0) return `<div class="foe" style="opacity:.25; filter:grayscale(1)">
      ${creatureSvg(foe.shape, foe.hue, 150)}<div class="nameplate">${foe.name} — slain</div></div>`;
    const calm = !(foe.intent && foe.intent.atk);
    return `<div class="foe ${needsPick ? 'targetable' : ''}" data-foe="${foe.uid}">
      <div><span class="intent ${calm ? 'calm' : ''}" title="What this foe will do when you end your turn">${intentText(foe)}</span></div>
      ${creatureSvg(foe.shape, foe.hue, foe.boss ? 205 : 168)}
      <div class="nameplate">${foe.name}${foe.elite ? ' ☠' : ''}${foe.boss ? ' ♛' : ''}</div>
      <div class="foehp"><i style="width:${(foe.hp / foe.maxhp) * 100}%"></i><span>${foe.hp} / ${foe.maxhp}</span></div>
      <div class="statusrow">${statusChips(foe, false)}</div>
    </div>`;
  }).join('');
  const handHtml = c.hand.map((card, i) => {
    const def = cardDef(card.id, card.upgraded);
    const playable = def.cost <= c.energy;
    const tilt = (i - (c.hand.length - 1) / 2) * 3.2;
    const lift = Math.abs(i - (c.hand.length - 1) / 2) * 5;
    return cardHtml(card.id, card.upgraded,
      `${playable ? '' : 'unplayable'} ${i === selectedCard ? 'selected' : ''}`,
      `data-hand="${i}" style="transform:rotate(${tilt}deg) translateY(${lift}px)"`);
  }).join('');
  stage.innerHTML = `<div class="arena">
    <div class="field">
      <div class="hero">
        ${creatureSvg('hero', 24, 178)}
        <div class="nameplate">The Keeper</div>
        <div class="statusrow">${statusChips(c, true)}</div>
      </div>
      <div class="foes">${foeHtml}</div>
      <div style="width:120px"></div>
    </div>
    <div class="ground"></div>
    <div class="hintbar">${needsPick ? 'Choose a target…' : `Turn ${c.turn} · click a card to play it${foesAlive.length > 1 ? ', then click its target' : ''} · keys 1–9, E = end turn`}</div>
    <div class="handbar">
      <div class="energy"><div><b>${c.energy}</b><br><small>ENERGY</small></div></div>
      <div class="piles"><span>🂠 Draw pile ${c.drawPile.length}</span><span>♻ Discard ${c.discard.length}</span><span>✦ Exhausted ${c.exhaust.length}</span></div>
      <div class="hand">${handHtml || '<div style="color:var(--dim); padding-bottom:70px">No cards in hand.</div>'}</div>
      <div class="endturn"><button class="primary" id="endBtn">End turn ⏎</button></div>
    </div>
  </div>${logHtml()}`;
  stage.querySelectorAll('[data-hand]').forEach((el) => {
    el.onclick = () => clickCard(Number(el.dataset.hand));
  });
  stage.querySelectorAll('[data-foe]').forEach((el) => {
    el.onclick = () => {
      if (selectedCard < 0) return;
      const res = playCard(run, selectedCard, Number(el.dataset.foe));
      if (res.ok) { sfx.hit(); selectedCard = -1; afterAction(); }
    };
  });
  document.getElementById('endBtn').onclick = doEndTurn;
}

function clickCard(index) {
  const c = run.combat;
  const card = c.hand[index];
  if (!card) return;
  const def = cardDef(card.id, card.upgraded);
  if (def.cost > c.energy) { tone(160, 0.12, 'square', 0.05); return; }
  const fx = def.fx;
  const needsTarget = (fx.dmg && !fx.aoe) || fx.vuln || fx.weak || fx.poison;
  const foesAlive = c.foes.filter((f) => f.hp > 0);
  if (needsTarget && foesAlive.length > 1) {
    selectedCard = selectedCard === index ? -1 : index;
    sfx.card(); render();
    return;
  }
  const res = playCard(run, index, foesAlive[0] && foesAlive[0].uid);
  if (res.ok) { (fx.dmg ? sfx.hit : sfx.card)(); selectedCard = -1; afterAction(); }
}

function doEndTurn() {
  selectedCard = -1;
  sfx.turn();
  endTurn(run);
  afterAction();
}

function afterAction() {
  if (run.phase === 'won') sfx.win();
  if (run.phase === 'dead') sfx.lose();
  if (run.phase === 'reward') sfx.coin();
  render();
}

function renderReward() {
  const r = run.reward;
  stage.innerHTML = `<div class="screen">
    <div class="bigpanel">
      <h2>⚔ Victory</h2>
      <p>The ash settles. You gather <b style="color:var(--gold)">${r.gold} gold</b>${r.relic ? `, the relic <b>${RELICS[r.relic].name}</b> (${RELICS[r.relic].text})` : ''}${r.potion ? ` and a <b>${POTIONS[r.potion].name}</b>` : ''}.<br>Choose a card for your deck — or walk away lean.</p>
      <div class="choices">
        ${r.cards.map((id) => `<div class="choice">${cardHtml(id, false, '', `data-reward="${id}"`)}<button data-reward="${id}">Take ${CARDS[id].name}</button></div>`).join('')}
      </div>
      <p style="margin-top:26px"><button id="skipBtn">Skip — keep the deck lean</button></p>
    </div>
  </div>${logHtml()}`;
  stage.querySelectorAll('[data-reward]').forEach((el) => {
    el.onclick = () => { takeRewardCard(run, el.dataset.reward); sfx.card(); render(); };
  });
  document.getElementById('skipBtn').onclick = () => { takeRewardCard(run, null); render(); };
}

function renderRest() {
  const healAmt = Math.round(run.maxhp * (run.relics.includes('ember_lantern') ? 0.5 : 0.3));
  stage.innerHTML = `<div class="screen"><div class="bigpanel">
    <div style="font-size:52px">🔥</div>
    <h2>A Banked Fire</h2>
    <p>Thirteen floors of ash, and one quiet landing. Rest, or reforge a card in the coals — not both.</p>
    <div class="optionlist">
      <button id="healBtn">🛌 Rest — heal ${healAmt} HP (${run.hp} → ${Math.min(run.maxhp, run.hp + healAmt)})</button>
      <button id="smithBtn">🔨 Reforge — upgrade a card in your deck (+)</button>
    </div>
  </div></div>${logHtml()}`;
  document.getElementById('healBtn').onclick = () => { restHeal(run); sfx.win(); render(); };
  document.getElementById('smithBtn').onclick = () => showDeck('upgrade');
}

function renderShop() {
  const s = run.shop;
  stage.innerHTML = `<div class="screen" style="justify-content:flex-start; padding-top:26px">
    <div class="bigpanel" style="max-width:1020px">
      <h2>⚖ The Ash Pedlar</h2>
      <p>“Cards for coin, coin for cards.” You carry <b style="color:var(--gold)">${run.gold} gold</b>.</p>
      <div class="choices">
        ${s.cards.map((item, i) => `<div class="choice ${item.sold ? 'soldout' : ''}">
          ${cardHtml(item.id, false, 'static')}
          <button data-buy-card="${i}" ${item.sold || run.gold < item.price ? 'disabled' : ''}>${item.sold ? 'Sold' : `Buy · ${item.price}g`}</button></div>`).join('')}
      </div>
      <div class="optionlist" style="max-width:640px; margin:24px auto 0">
        ${s.relic ? `<button id="buyRelic" ${s.relicSold || run.gold < s.relicPrice ? 'disabled' : ''}>✦ Relic: ${RELICS[s.relic].name} — ${RELICS[s.relic].text} <span class="pricetag">${s.relicSold ? '· Sold' : `· ${s.relicPrice}g`}</span></button>` : ''}
        <button id="buyPotion" ${s.potionSold || run.gold < s.potionPrice || run.potions.length >= 3 ? 'disabled' : ''}>🧪 Potion: ${POTIONS[s.potion].name} — ${POTIONS[s.potion].text} <span class="pricetag">${s.potionSold ? '· Sold' : `· ${s.potionPrice}g`}</span></button>
        <button id="buyRemove" ${s.removed || run.gold < s.removePrice ? 'disabled' : ''}>🗑 Melt a card out of your deck <span class="pricetag">${s.removed ? '· Done' : `· ${s.removePrice}g`}</span></button>
        <button class="primary" id="leaveBtn">Leave the shop →</button>
      </div>
    </div>
  </div>${logHtml()}`;
  stage.querySelectorAll('[data-buy-card]').forEach((el) => {
    el.onclick = () => { if (shopBuy(run, 'card', Number(el.dataset.buyCard)).ok) { sfx.coin(); render(); } };
  });
  const relicBtn = document.getElementById('buyRelic');
  if (relicBtn) relicBtn.onclick = () => { if (shopBuy(run, 'relic').ok) { sfx.coin(); render(); } };
  document.getElementById('buyPotion').onclick = () => { if (shopBuy(run, 'potion').ok) { sfx.coin(); render(); } };
  document.getElementById('buyRemove').onclick = () => showDeck('remove');
  document.getElementById('leaveBtn').onclick = () => { leaveRoom(run); render(); };
}

function renderEvent() {
  const ev = run.event;
  stage.innerHTML = `<div class="screen"><div class="bigpanel">
    <div style="font-size:52px">?</div>
    <h2>${ev.title}</h2>
    <p>${ev.body}</p>
    <div class="optionlist">
      ${ev.choices.map((choice, i) => `<button data-event="${i}">${choice.label}</button>`).join('')}
    </div>
  </div></div>${logHtml()}`;
  stage.querySelectorAll('[data-event]').forEach((el) => {
    el.onclick = () => { chooseEvent(run, Number(el.dataset.event)); afterAction(); };
  });
}

function renderTreasure() {
  const r = run.reward || {};
  stage.innerHTML = `<div class="screen"><div class="bigpanel">
    <div style="font-size:60px">✦</div>
    <h2>A Reliquary Chest</h2>
    <p>Inside: <b style="color:var(--gold)">${r.gold || 0} gold</b>${r.relic ? ` and <b>${RELICS[r.relic].name}</b> — ${RELICS[r.relic].text}` : ''}.</p>
    <p style="margin-top:24px"><button class="primary" id="takeBtn">Take it and climb →</button></p>
  </div></div>${logHtml()}`;
  document.getElementById('takeBtn').onclick = () => { leaveRoom(run); render(); };
}

function renderEnd(won) {
  const s = run.stats;
  stage.innerHTML = `<div class="screen"><div class="bigpanel">
    <div style="font-size:64px">${won ? '♛' : '🕯'}</div>
    <h2>${won ? 'The Reliquary Is Yours' : 'The Embers Go Cold'}</h2>
    <p>${won
      ? 'The Warden crumbles into kind ash. The Heart of the Mountain beats in your hands, warm as a held coal. The climb is done — this seed, at least.'
      : `You fell on floor ${run.floor + 1}. The Reliquary keeps another keeper, and the deck you built becomes kindling for the next.`}</p>
    <div class="stats">
      <div><b>${run.floor + 1}</b>floor reached</div>
      <div><b>${s.battles}</b>battles won</div>
      <div><b>${s.elites}</b>elites slain</div>
      <div><b>${run.deck.length}</b>cards in deck</div>
      <div><b>${run.relics.length}</b>relics</div>
      <div><b>${s.damageDealt}</b>damage dealt</div>
    </div>
    <p>Seed ${run.seed} · ${s.cardsPlayed} cards played · ${s.goldEarned} gold earned</p>
    <p style="margin-top:24px; display:flex; gap:14px; justify-content:center">
      <button class="primary" id="againBtn">Climb again (new seed)</button>
      <button id="retryBtn">Retry seed ${run.seed}</button>
    </p>
  </div></div>${logHtml()}`;
  document.getElementById('againBtn').onclick = () => startRun(Math.floor(Math.random() * 90000 + 10000));
  document.getElementById('retryBtn').onclick = () => startRun(run.seed);
}

function render() {
  renderTop();
  if (screen === 'title') return renderTitle();
  switch (run.phase) {
    case 'map': return renderMap();
    case 'combat': return renderCombat();
    case 'reward': return renderReward();
    case 'rest': return renderRest();
    case 'shop': return renderShop();
    case 'event': return renderEvent();
    case 'treasure': return renderTreasure();
    case 'won': return renderEnd(true);
    case 'dead': return renderEnd(false);
    default: return renderMap();
  }
}

document.addEventListener('keydown', (e) => {
  if (screen !== 'game' || !run || modal.classList.contains('open')) return;
  if (run.phase === 'combat') {
    if (e.key >= '1' && e.key <= '9') clickCard(Number(e.key) - 1);
    else if (e.key === 'e' || e.key === 'E' || e.key === 'Enter') doEndTurn();
    else if (e.key === 'Escape') { selectedCard = -1; render(); }
  }
});

// ---------- deterministic screenshot scenes (?shot=…) ----------
function stageShot(kind, seed) {
  run = newRun(seed);
  screen = 'game';
  if (kind === 'map') {
    // Walk a few floors so the map shows a lit path and real choices.
    enterNode(run, reachable(run)[0]);
    if (run.phase === 'combat') { run.combat.foes.forEach((f) => { f.hp = 0; }); }
    run.phase = 'map'; run.reward = null;
    const next = reachable(run);
    enterNode(run, next[Math.min(1, next.length - 1)]);
    run.phase = 'map'; // whatever room that was, the shot shows the map itself
    run.reward = null; run.shop = null; run.event = null;
    run.hp = 54; run.gold = 137;
    if (!run.relics.length) run.relics.push('coal_heart', 'war_drum');
    run.potions = ['fire_flask', 'swift_tea'];
  } else if (kind === 'combat' || kind === 'boss') {
    run.floor = kind === 'boss' ? FLOORS - 1 : 5;
    run.nodeIndex = 0;
    run.deck.push(
      { uid: 9001, id: 'forge_heart', upgraded: true },
      { uid: 9002, id: 'twin_cinders', upgraded: false },
      { uid: 9003, id: 'supernova', upgraded: false },
      { uid: 9004, id: 'slag_wall', upgraded: false },
    );
    run.relics.push('coal_heart', 'war_drum', 'thorn_crown');
    run.potions = ['fire_flask', 'mending_salve'];
    run.hp = kind === 'boss' ? 61 : 58;
    run.gold = 214;
    // Enter through the real door so combat state is genuine engine state.
    const { startCombat } = window.__engine || {};
    if (startCombat) startCombat(run, kind === 'boss' ? 'boss' : 'mid');
    if (kind === 'combat' && run.combat.foes.length < 2) {
      // Prefer a two-foe frame: re-roll the encounter with a fixed offset.
      let guard = 0;
      while (run.combat.foes.length < 2 && guard++ < 12) startCombat(run, 'mid');
    }
    run.combat.block = 9;
    run.combat.foes[0].vuln = 2;
    if (run.combat.foes[1]) run.combat.foes[1].poison = 4;
  } else if (kind === 'reward') {
    run.floor = 6; run.hp = 49; run.gold = 186;
    run.relics.push('misers_purse');
    run.reward = { gold: 64, relic: 'phoenix_down', potion: 'venom_vial', cards: ['ash_phoenix', 'molten_core', 'rending_spark'] };
    run.phase = 'reward';
    run.log.push('Furnace Knight takes 14.', 'Victory. 64 gold gathered, 4 HP mended by the warm ash.');
  }
  render();
  window.__shotReady = true;
}

async function boot() {
  startEmbers();
  const shot = params.get('shot');
  if (shot) {
    window.__engine = await import('./engine.js');
    stageShot(shot, parseInt(params.get('seed') || '7', 10));
    return;
  }
  render();
}
boot();
