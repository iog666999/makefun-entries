// Local verification for Lanternfall Maze. Run: node tests/test_maze.mjs
// Checks, across many seeds, that every floor is solvable, the cinder
// key is always reachable before the gate, embers and traps are placed
// sanely, a scripted perfect run clears all five floors, and scoring
// rewards a fast clean run over a slow tool-heavy one.

import { LEVELS } from '../game/src/config.js';
import { cellKey, distancesFrom, generateLevel, pathBetween } from '../game/src/maze.js';
import { makeRandom } from '../game/src/random.js';
import {
  createRun,
  directionBetween,
  mapPercent,
  nextLevel,
  startRun,
  step,
  useTool,
} from '../game/src/state.js';

let passed = 0;
let failed = 0;
function check(name, condition, detail = '') {
  if (condition) {
    passed += 1;
  } else {
    failed += 1;
    console.error(`FAIL ${name} ${detail}`);
  }
}

for (let seed = 1; seed <= 60; seed += 1) {
  const rng = makeRandom(seed * 7919);
  LEVELS.forEach((spec, index) => {
    const level = generateLevel(spec, rng);
    const route = pathBetween(level, level.entrance, level.exit, true);
    check(`seed${seed} floor${index + 1} solvable`, route !== null && route.length > 5);
    check(
      `seed${seed} floor${index + 1} shortest matches`,
      level.shortest === route.length - 1,
    );
    const all = distancesFrom(level, level.entrance, true);
    check(
      `seed${seed} floor${index + 1} fully connected`,
      all.size === spec.cols * spec.rows,
      `${all.size}/${spec.cols * spec.rows}`,
    );
    check(`seed${seed} floor${index + 1} embers`, level.embers.size === spec.embers);
    check(`seed${seed} floor${index + 1} traps`, level.traps.size === spec.traps);
    if (spec.gated) {
      check(`seed${seed} floor${index + 1} has gate+key`, Boolean(level.gate && level.keyCell));
      const locked = distancesFrom(level, level.entrance, false);
      check(
        `seed${seed} floor${index + 1} key reachable locked`,
        locked.has(cellKey(level.keyCell.x, level.keyCell.y)),
      );
    } else {
      check(`seed${seed} floor${index + 1} ungated`, level.gate === null);
    }
  });
}

function walk(run, path) {
  for (let i = 1; i < path.length; i += 1) {
    step(run, directionBetween(path[i - 1], path[i]));
    if (run.screen !== 'playing') break;
  }
}

function perfectRun(seed, spendTools) {
  const run = createRun(seed);
  startRun(run);
  for (let floor = 0; floor < LEVELS.length; floor += 1) {
    if (spendTools) {
      useTool(run, 'flare');
      useTool(run, 'compass');
      run.levelElapsed += 40;
      run.elapsed += 40;
    }
    if (run.level.keyCell && !run.hasKey) {
      walk(run, pathBetween(run.level, { x: run.player.x, y: run.player.y }, run.level.keyCell, false));
    }
    walk(run, pathBetween(run.level, { x: run.player.x, y: run.player.y }, run.level.exit, true));
    if (run.screen === 'clear') nextLevel(run);
  }
  return run;
}

for (const seed of [1, 7, 42, 20261213]) {
  const run = perfectRun(seed, false);
  check(`perfect run seed${seed} victory`, run.screen === 'victory', run.screen);
  check(`perfect run seed${seed} steps counted`, run.steps > 100, String(run.steps));
  check(`perfect run seed${seed} score positive`, run.score > 2000, String(run.score));
  const wasteful = perfectRun(seed, true);
  check(
    `clean beats wasteful seed${seed}`,
    run.score > wasteful.score,
    `${run.score} vs ${wasteful.score}`,
  );
}

// Fog: the map starts small and fills as you walk.
{
  const run = createRun(5);
  startRun(run);
  const before = mapPercent(run);
  walk(run, pathBetween(run.level, { x: 0, y: 0 }, run.level.exit, true).slice(0, 12));
  const after = mapPercent(run);
  check('map fills as you go', after > before, `${before}% -> ${after}%`);
  check('map starts mostly dark', before < 25, `${before}%`);
}

// Walls bump instead of passing.
{
  const run = createRun(3);
  startRun(run);
  const events = step(run, 'north');
  check('border wall bumps', events.includes('bump') && run.player.y === 0);
}

console.log(`lanternfall tests: ${passed} passed, ${failed} failed`);
process.exitCode = failed === 0 ? 0 : 1;
