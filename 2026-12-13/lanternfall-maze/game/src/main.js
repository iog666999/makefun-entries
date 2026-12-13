// Boot and the frame loop. Movement is cell-to-cell in the rules but
// tweened on screen, so a step answers instantly yet glides; holding
// a direction chains steps at a brisk walking pace, and a queued
// click-to-walk route plays out step by step along mapped ground.

import { playCue } from './audio.js';
import { attachInput } from './input.js';
import { seedFromQuery } from './random.js';
import { cellFromPoint, draw } from './render.js';
import { shotNameFromQuery, stageShot } from './shots.js';
import {
  createRun,
  directionBetween,
  nextLevel,
  queueWalkTo,
  startLevel,
  startRun,
  step,
  useTool,
} from './state.js';

const canvas = document.getElementById('board');
const ctx = canvas.getContext('2d');
const seed = seedFromQuery(window.location.search);
const run = createRun(seed);
startLevel(run, 0);
run.screen = 'title';

const shot = shotNameFromQuery(window.location.search);
if (shot) stageShot(run, shot);

let lastStepAt = 0;
const STEP_INTERVAL_MS = 150;

function applyEvents(events) {
  for (const event of events) playCue(event, run.muted);
}

function doStep(dirName) {
  const events = step(run, dirName);
  applyEvents(events);
  lastStepAt = performance.now();
}

const input = attachInput(canvas, {
  onDirection(dir) {
    run.walkQueue = [];
    if (run.screen === 'playing') doStep(dir);
  },
  onTool(name) {
    if (useTool(run, name)) playCue(name, run.muted);
  },
  onPause() {
    if (run.screen === 'playing') run.paused = !run.paused;
  },
  onMute() {
    run.muted = !run.muted;
  },
  onRestart() {
    input.clearHeld();
    startRun(run);
  },
  onAdvance() {
    if (run.screen === 'title' || run.screen === 'victory') startRun(run);
    else if (run.screen === 'clear') nextLevel(run);
  },
  onClick(x, y) {
    if (run.screen === 'title' || run.screen === 'victory') {
      startRun(run);
      return;
    }
    if (run.screen === 'clear') {
      nextLevel(run);
      return;
    }
    const cell = cellFromPoint(run.level, x, y);
    if (cell) queueWalkTo(run, cell);
  },
});

let previous = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - previous) / 1000);
  previous = now;

  if (run.screen === 'playing' && !run.paused && !shot) {
    run.elapsed += dt;
    run.levelElapsed += dt;
  }

  // Held keys and queued click-routes chain steps at walking pace.
  if (run.screen === 'playing' && !run.paused && now - lastStepAt >= STEP_INTERVAL_MS) {
    if (run.walkQueue.length > 0) {
      const target = run.walkQueue.shift();
      doStep(directionBetween(run.player, target));
      if (run.player.x !== target.x || run.player.y !== target.y) run.walkQueue = [];
    } else {
      const held = input.heldDirection();
      if (held) doStep(held);
    }
  }

  // Tween the drawn position toward the logical cell.
  const ease = Math.min(1, dt * 14);
  run.player.px += (run.player.x - run.player.px) * ease;
  run.player.py += (run.player.y - run.player.py) * ease;
  if (Math.abs(run.player.x - run.player.px) < 0.01) run.player.px = run.player.x;
  if (Math.abs(run.player.y - run.player.py) < 0.01) run.player.py = run.player.y;

  draw(ctx, run, now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// A tiny handle for local verification scripts; harmless in play.
window.__lanternfall = { run, step: (dir) => doStep(dir), startRun: () => startRun(run) };
