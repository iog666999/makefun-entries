// Deterministic screenshot scenes (?shot=start|play|deep|end).
//
// Each scene stages a real run: the maze is generated from the seed,
// the lantern-bearer is walked along genuine routes with the same
// step() the keyboard uses, and the clock is set to a believable
// mid-run value. Nothing is painted by hand — a screenshot is the
// game's own code rendering a state a player could reach.

import { cellKey, pathBetween } from './maze.js';
import { mapPercent, nextLevel, revealAround, startRun, step, useTool } from './state.js';
import { directionBetween } from './state.js';

function walkPath(run, path) {
  if (!path) return;
  for (let i = 1; i < path.length; i += 1) {
    step(run, directionBetween(path[i - 1], path[i]));
    if (run.screen !== 'playing') break;
  }
  run.player.px = run.player.x;
  run.player.py = run.player.y;
}

// A staged player is a careful player: routes step around cracked
// floors once they are known, exactly as a human would.
function safeRoute(run, target, gateOpen = true) {
  return (
    pathBetween(run.level, { x: run.player.x, y: run.player.y }, target, gateOpen, run.level.traps) ||
    pathBetween(run.level, { x: run.player.x, y: run.player.y }, target, gateOpen)
  );
}

function walkTowardExit(run, fraction) {
  const route = safeRoute(run, run.level.exit, true);
  if (!route) return;
  const count = Math.max(2, Math.floor(route.length * fraction));
  walkPath(run, route.slice(0, count));
}

function detourToEmber(run) {
  const first = [...run.level.embers][0];
  if (!first) return;
  const [x, y] = first.split(',').map(Number);
  const route = safeRoute(run, { x, y }, true);
  walkPath(run, route);
}

export function stageShot(run, name) {
  if (name === 'start') {
    startRun(run);
    // Behind the title card, show a first floor already half-charted:
    // walk it for real first, then reset the counters for the card.
    walkTowardExit(run, 0.5);
    run.screen = 'title';
    run.elapsed = 0;
    run.levelElapsed = 0;
    run.steps = 0;
    run.levelSteps = 0;
    run.score = 0;
    run.message = '';
    return true;
  }
  if (name === 'play') {
    startRun(run);
    detourToEmber(run);
    walkTowardExit(run, 0.55);
    useTool(run, 'compass');
    run.elapsed = 38;
    run.levelElapsed = 38;
    run.compassUntil = run.elapsed + 3;
    run.message = `Compass needle swings to the green EXIT — map ${mapPercent(run)}% charted.`;
    run.messageUntil = run.elapsed + 99;
    return true;
  }
  if (name === 'deep') {
    startRun(run);
    // Play through to the gated third floor for real, then stage the
    // moment the key is in hand and a flare is burning.
    for (let floor = 0; floor < 2; floor += 1) {
      walkPath(run, safeRoute(run, run.level.exit, true));
      if (run.screen === 'clear') nextLevel(run);
    }
    if (run.level.keyCell) {
      walkPath(run, safeRoute(run, run.level.keyCell, false));
    }
    walkTowardExit(run, 0.4);
    useTool(run, 'flare');
    run.elapsed = 214;
    run.levelElapsed = 61;
    run.flareUntil = run.elapsed + 4;
    revealAround(run, 6.5);
    run.message = 'Cinder key in hand — flare lit, barred gate ahead.';
    run.messageUntil = run.elapsed + 99;
    return true;
  }
  if (name === 'end') {
    startRun(run);
    for (let floor = 0; floor < 5; floor += 1) {
      if (run.level.keyCell && !run.hasKey) {
        walkPath(run, safeRoute(run, run.level.keyCell, false));
      }
      detourToEmber(run);
      walkPath(run, safeRoute(run, run.level.exit, true));
      if (run.screen === 'clear') nextLevel(run);
      if (run.screen === 'victory') break;
    }
    // Keep the final floor visible behind the victory card.
    run.elapsed = 486;
    run.finishedAt = 486;
    run.message = '';
    return true;
  }
  return false;
}

export function shotNameFromQuery(search) {
  const params = new URLSearchParams(search || '');
  return params.get('shot');
}

export { cellKey };
