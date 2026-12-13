// Run state: five levels, one lantern, a clock that never forgives.
//
// The state machine is deliberately small — title, playing, level-clear
// card, victory — and every rule that can cost or earn points lives
// here, so render.js only draws and input.js only asks.

import { LEVELS, SCORE, TOOLS } from './config.js';
import { cellKey, distancesFrom, generateLevel, neighbours, pathBetween } from './maze.js';
import { makeRandom } from './random.js';

export function createRun(seed) {
  const rng = makeRandom(seed);
  return {
    seed,
    rng,
    screen: 'title',
    levelIndex: 0,
    level: null,
    player: { x: 0, y: 0, px: 0, py: 0, facing: 'east' },
    explored: new Set(),
    trail: [],
    steps: 0,
    levelSteps: 0,
    elapsed: 0,
    levelElapsed: 0,
    penaltySeconds: 0,
    score: 0,
    embersTaken: 0,
    embersTotal: 0,
    hasKey: false,
    gateOpen: false,
    tools: { flare: TOOLS.flare.start, compass: TOOLS.compass.start, thread: TOOLS.thread.start },
    flareUntil: 0,
    compassUntil: 0,
    threadPath: null,
    threadUntil: 0,
    walkQueue: [],
    message: '',
    messageUntil: 0,
    lastClear: null,
    finishedAt: null,
    muted: false,
    paused: false,
    bumpAt: 0,
    bumpDir: null,
  };
}

export function startLevel(run, index) {
  const spec = LEVELS[index];
  run.levelIndex = index;
  run.level = generateLevel(spec, run.rng);
  run.player = { x: 0, y: 0, px: 0, py: 0, facing: 'east' };
  run.explored = new Set();
  run.trail = [{ x: 0, y: 0 }];
  run.levelSteps = 0;
  run.levelElapsed = 0;
  run.hasKey = false;
  run.gateOpen = !spec.gated;
  run.embersTotal = run.level.embers.size;
  run.walkQueue = [];
  run.threadPath = null;
  revealAround(run, 3.4);
  say(run, `${spec.name} — find the green door. Par ${spec.par}s.`, 4);
}

export function startRun(run) {
  run.score = 0;
  run.steps = 0;
  run.elapsed = 0;
  run.penaltySeconds = 0;
  run.embersTaken = 0;
  run.tools = { flare: TOOLS.flare.start, compass: TOOLS.compass.start, thread: TOOLS.thread.start };
  run.finishedAt = null;
  run.screen = 'playing';
  run.paused = false;
  startLevel(run, 0);
}

export function say(run, text, seconds = 3) {
  run.message = text;
  run.messageUntil = run.elapsed + seconds;
}

// Fog of war: cells within lantern sight are revealed for good, so
// the map visibly fills in as you walk. Walls do not block sight —
// the lantern glow spills over them, which keeps the board readable.
export function revealAround(run, radius) {
  const { level, player } = run;
  const reach = Math.ceil(radius);
  for (let y = player.y - reach; y <= player.y + reach; y += 1) {
    for (let x = player.x - reach; x <= player.x + reach; x += 1) {
      if (x < 0 || y < 0 || x >= level.cols || y >= level.rows) continue;
      const dx = x - player.x;
      const dy = y - player.y;
      if (Math.hypot(dx, dy) <= radius) run.explored.add(cellKey(x, y));
    }
  }
}

export function sightRadius(run) {
  return run.elapsed < run.flareUntil ? 6.5 : 3.4;
}

function collectHere(run, events) {
  const key = cellKey(run.player.x, run.player.y);
  const level = run.level;
  if (level.embers.has(key)) {
    level.embers.delete(key);
    run.embersTaken += 1;
    run.score += SCORE.ember;
    events.push('ember');
    say(run, `Ember gathered (+${SCORE.ember}). ${level.embers.size} left on this floor.`);
  }
  if (level.keyCell && run.player.x === level.keyCell.x && run.player.y === level.keyCell.y && !run.hasKey) {
    run.hasKey = true;
    run.score += SCORE.key;
    events.push('key');
    say(run, `Cinder key in hand (+${SCORE.key}). The barred gate will open.`, 4);
  }
  if (level.traps.has(key)) {
    level.traps.delete(key);
    run.penaltySeconds += SCORE.trapPenaltySeconds;
    run.levelElapsed += SCORE.trapPenaltySeconds;
    events.push('trap');
    say(run, `Cracked floor! The fall costs ${SCORE.trapPenaltySeconds}s.`, 3);
  }
}

// One step in a compass direction. Returns the events it caused so the
// caller can play sounds; a wall bump is an event too — a dead end
// should be felt, not silently ignored.
export function step(run, dirName) {
  const events = [];
  if (run.screen !== 'playing' || run.paused) return events;
  const cell = run.level.cells[run.player.y * run.level.cols + run.player.x];
  const option = neighbours(run.level, cell, run.gateOpen || run.hasKey).find(
    (entry) => entry.dir.name === dirName,
  );
  run.player.facing = dirName;
  if (!option) {
    // Distinguish a barred gate from plain stone for the message.
    const dir = { north: [0, -1], east: [1, 0], south: [0, 1], west: [-1, 0] }[dirName];
    const tx = run.player.x + dir[0];
    const ty = run.player.y + dir[1];
    const gate = run.level.gate;
    if (gate && tx === gate.x && ty === gate.y && !cell.walls[{ north: 'n', east: 'e', south: 's', west: 'w' }[dirName]]) {
      say(run, 'A barred gate. It wants the cinder key from a dead end.');
      events.push('locked');
    } else {
      events.push('bump');
    }
    run.bumpAt = run.elapsed;
    run.bumpDir = dirName;
    return events;
  }
  if (run.level.gate && option.cell.x === run.level.gate.x && option.cell.y === run.level.gate.y && !run.gateOpen) {
    run.gateOpen = true;
    events.push('gate');
    say(run, 'The cinder key turns. The gate swings wide.', 3);
  }
  run.player.x = option.cell.x;
  run.player.y = option.cell.y;
  run.steps += 1;
  run.levelSteps += 1;
  run.score = Math.max(0, run.score - SCORE.stepCost);
  run.trail.push({ x: run.player.x, y: run.player.y });
  revealAround(run, sightRadius(run));
  collectHere(run, events);
  events.push('step');
  if (run.player.x === run.level.exit.x && run.player.y === run.level.exit.y) {
    clearLevel(run);
    events.push('clear');
  }
  return events;
}

export function clearLevel(run) {
  const spec = LEVELS[run.levelIndex];
  const underPar = Math.max(0, Math.floor(spec.par - run.levelElapsed));
  const bonus = underPar * SCORE.parSecondBonus;
  run.score += SCORE.levelClear + bonus;
  run.lastClear = {
    name: spec.name,
    time: run.levelElapsed,
    par: spec.par,
    steps: run.levelSteps,
    shortest: run.level.shortest,
    bonus,
    embersLeft: run.level.embers.size,
  };
  // Restock one charge of each tool between floors, capped just above
  // the starting load: tools should be spent, not hoarded for a
  // finale that never lets you use them.
  for (const name of Object.keys(run.tools)) {
    run.tools[name] = Math.min(TOOLS[name].start + 1, run.tools[name] + 1);
  }
  run.screen = run.levelIndex >= LEVELS.length - 1 ? 'victory' : 'clear';
  if (run.screen === 'victory') run.finishedAt = run.elapsed;
}

export function nextLevel(run) {
  if (run.screen !== 'clear') return;
  run.screen = 'playing';
  startLevel(run, run.levelIndex + 1);
}

// Tools. Each costs points as well as a charge, so a fast clean run
// outscores a tool-spamming one — but a lost run is worse than either.
export function useTool(run, name) {
  if (run.screen !== 'playing' || run.paused) return null;
  if (!run.tools[name] || run.tools[name] <= 0) {
    say(run, `No ${name} charges left.`);
    return null;
  }
  run.tools[name] -= 1;
  run.score = Math.max(0, run.score - SCORE.toolCost);
  if (name === 'flare') {
    run.flareUntil = run.elapsed + 4;
    revealAround(run, 6.5);
    say(run, 'Flare! The halls stand revealed for a breath.');
  } else if (name === 'compass') {
    run.compassUntil = run.elapsed + 3;
    say(run, 'The compass needle swings toward the green door.');
  } else if (name === 'thread') {
    run.threadPath = pathBetween(
      run.level,
      { x: run.player.x, y: run.player.y },
      run.level.entrance,
      run.gateOpen || run.hasKey,
    );
    run.threadUntil = run.elapsed + 8;
    say(run, 'A glowing thread unspools back to the entrance.');
  }
  return name;
}

// Click-to-walk: pathfind only through cells already on your map.
// The mouse is a convenience for retracing, never a way to cheat the
// fog — unexplored cells are not offered as destinations.
export function queueWalkTo(run, target) {
  if (run.screen !== 'playing') return false;
  if (!run.explored.has(cellKey(target.x, target.y))) {
    say(run, 'That ground is not on your map yet. Walk it first.');
    return false;
  }
  const path = pathBetween(
    run.level,
    { x: run.player.x, y: run.player.y },
    target,
    run.gateOpen || run.hasKey,
  );
  if (!path || path.length < 2) return false;
  if (!path.every((p) => run.explored.has(cellKey(p.x, p.y)))) {
    say(run, 'No mapped route there yet.');
    return false;
  }
  run.walkQueue = path.slice(1);
  return true;
}

export function directionBetween(from, to) {
  if (to.x > from.x) return 'east';
  if (to.x < from.x) return 'west';
  if (to.y > from.y) return 'south';
  return 'north';
}

export function mapPercent(run) {
  if (!run.level) return 0;
  return Math.round((run.explored.size / (run.level.cols * run.level.rows)) * 100);
}

export function exitDistance(run) {
  const dist = distancesFrom(run.level, { x: run.player.x, y: run.player.y }, run.gateOpen || run.hasKey);
  return dist.get(cellKey(run.level.exit.x, run.level.exit.y)) ?? null;
}

export function formatTime(seconds) {
  const total = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(total / 60);
  const rest = total % 60;
  return `${minutes}:${String(rest).padStart(2, '0')}`;
}
