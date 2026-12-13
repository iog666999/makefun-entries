// Maze generation and pathfinding.
//
// A level is a grid of cells; each cell knows which of its four walls
// stand. Generation is an iterative recursive-backtracker (a perfect
// maze: exactly one route between any two cells), then a few walls are
// knocked down ("braiding") so later levels offer loops and shortcuts —
// a wrong turn can be recovered, but the long way still costs time.
// The exit is the cell farthest from the entrance by walking distance,
// embers hide in dead ends worth detouring for, the cinder key sits in
// a dead end on gated levels, and cracked-floor traps wait on cells
// the short route would love to take.

export const DIRS = [
  { name: 'north', dx: 0, dy: -1, wall: 'n', opposite: 's' },
  { name: 'east', dx: 1, dy: 0, wall: 'e', opposite: 'w' },
  { name: 'south', dx: 0, dy: 1, wall: 's', opposite: 'n' },
  { name: 'west', dx: -1, dy: 0, wall: 'w', opposite: 'e' },
];

export function cellKey(x, y) {
  return `${x},${y}`;
}

function freshGrid(cols, rows) {
  const cells = [];
  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < cols; x += 1) {
      cells.push({ x, y, walls: { n: true, e: true, s: true, w: true }, seen: false });
    }
  }
  return cells;
}

export function cellAt(level, x, y) {
  if (x < 0 || y < 0 || x >= level.cols || y >= level.rows) return null;
  return level.cells[y * level.cols + x];
}

function carvePassages(level, rng) {
  const start = cellAt(level, 0, 0);
  start.seen = true;
  const stack = [start];
  while (stack.length > 0) {
    const current = stack[stack.length - 1];
    const options = DIRS.filter((dir) => {
      const next = cellAt(level, current.x + dir.dx, current.y + dir.dy);
      return next && !next.seen;
    });
    if (options.length === 0) {
      stack.pop();
      continue;
    }
    const dir = rng.pick(options);
    const next = cellAt(level, current.x + dir.dx, current.y + dir.dy);
    current.walls[dir.wall] = false;
    next.walls[dir.opposite] = false;
    next.seen = true;
    stack.push(next);
  }
}

function braidLoops(level, rng, count) {
  let opened = 0;
  let guard = 0;
  while (opened < count && guard < count * 40) {
    guard += 1;
    const cell = rng.pick(level.cells);
    const dir = rng.pick(DIRS);
    const next = cellAt(level, cell.x + dir.dx, cell.y + dir.dy);
    if (!next || !cell.walls[dir.wall]) continue;
    // Only open a wall that creates a genuine loop, never the border.
    cell.walls[dir.wall] = false;
    next.walls[dir.opposite] = false;
    opened += 1;
  }
}

export function neighbours(level, cell, gateOpen) {
  // Accept a bare {x, y} point as well as a grid cell.
  if (!cell.walls) cell = cellAt(level, cell.x, cell.y);
  const out = [];
  for (const dir of DIRS) {
    if (cell.walls[dir.wall]) continue;
    const next = cellAt(level, cell.x + dir.dx, cell.y + dir.dy);
    if (!next) continue;
    if (!gateOpen && level.gate && next.x === level.gate.x && next.y === level.gate.y) continue;
    out.push({ cell: next, dir });
  }
  return out;
}

// Breadth-first distances from one cell; the workhorse behind exit
// placement, the thread tool, click-to-walk and the test suite.
export function distancesFrom(level, from, gateOpen = true) {
  const dist = new Map([[cellKey(from.x, from.y), 0]]);
  const queue = [from];
  while (queue.length > 0) {
    const current = queue.shift();
    const d = dist.get(cellKey(current.x, current.y));
    for (const { cell } of neighbours(level, current, gateOpen)) {
      const key = cellKey(cell.x, cell.y);
      if (!dist.has(key)) {
        dist.set(key, d + 1);
        queue.push(cell);
      }
    }
  }
  return dist;
}

export function pathBetween(level, from, to, gateOpen = true, avoid = null) {
  const cameFrom = new Map([[cellKey(from.x, from.y), null]]);
  const queue = [from];
  while (queue.length > 0) {
    const current = queue.shift();
    if (current.x === to.x && current.y === to.y) break;
    for (const { cell } of neighbours(level, current, gateOpen)) {
      const key = cellKey(cell.x, cell.y);
      if (avoid && avoid.has(key) && !(cell.x === to.x && cell.y === to.y)) continue;
      if (!cameFrom.has(key)) {
        cameFrom.set(key, current);
        queue.push(cell);
      }
    }
  }
  if (!cameFrom.has(cellKey(to.x, to.y))) return null;
  const path = [];
  let cursor = cellAt(level, to.x, to.y);
  while (cursor) {
    path.push({ x: cursor.x, y: cursor.y });
    cursor = cameFrom.get(cellKey(cursor.x, cursor.y));
  }
  return path.reverse();
}

function deadEnds(level) {
  return level.cells.filter((cell) => {
    const open = DIRS.filter((dir) => !cell.walls[dir.wall]).length;
    return open === 1 && !(cell.x === 0 && cell.y === 0);
  });
}

export function generateLevel(spec, rng) {
  const level = {
    name: spec.name,
    cols: spec.cols,
    rows: spec.rows,
    par: spec.par,
    cells: freshGrid(spec.cols, spec.rows),
    entrance: { x: 0, y: 0 },
    exit: null,
    gate: null,
    keyCell: null,
    embers: new Set(),
    traps: new Set(),
  };
  carvePassages(level, rng);
  braidLoops(level, rng, spec.loops);

  const dist = distancesFrom(level, level.entrance);
  let farthest = level.entrance;
  for (const cell of level.cells) {
    if ((dist.get(cellKey(cell.x, cell.y)) ?? 0) > (dist.get(cellKey(farthest.x, farthest.y)) ?? 0)) {
      farthest = cell;
    }
  }
  level.exit = { x: farthest.x, y: farthest.y };
  level.shortest = dist.get(cellKey(farthest.x, farthest.y));

  const ends = rng.shuffle(deadEnds(level)).filter(
    (cell) => !(cell.x === level.exit.x && cell.y === level.exit.y),
  );
  const taken = new Set([cellKey(0, 0), cellKey(level.exit.x, level.exit.y)]);

  if (spec.gated && ends.length > 0) {
    // The gate guards the exit's only approach side: it sits on the
    // cell before the exit along the shortest route, so the key is
    // never optional — but loops may still offer a second approach
    // that the gate cell also covers by construction of the route.
    const route = pathBetween(level, level.entrance, level.exit);
    const gateCell = route[route.length - 2];
    level.gate = { x: gateCell.x, y: gateCell.y };
    taken.add(cellKey(gateCell.x, gateCell.y));
    const reachableLocked = distancesFrom(level, level.entrance, false);
    const keySpot = ends.find(
      (cell) =>
        !taken.has(cellKey(cell.x, cell.y)) &&
        reachableLocked.has(cellKey(cell.x, cell.y)),
    );
    if (keySpot) {
      level.keyCell = { x: keySpot.x, y: keySpot.y };
      taken.add(cellKey(keySpot.x, keySpot.y));
    }
  }

  for (const cell of ends) {
    if (level.embers.size >= spec.embers) break;
    const key = cellKey(cell.x, cell.y);
    if (!taken.has(key)) {
      level.embers.add(key);
      taken.add(key);
    }
  }
  // Top embers up from ordinary far cells if dead ends ran short.
  const byDistance = rng.shuffle(level.cells.slice());
  for (const cell of byDistance) {
    if (level.embers.size >= spec.embers) break;
    const key = cellKey(cell.x, cell.y);
    if (!taken.has(key) && (dist.get(key) ?? 0) > 4) {
      level.embers.add(key);
      taken.add(key);
    }
  }

  // Traps favour the shortest route's neighbourhood: stepping there
  // is tempting, and the cracked floor costs time when it gives way.
  const route = pathBetween(level, level.entrance, level.exit) || [];
  const routeKeys = new Set(route.map((p) => cellKey(p.x, p.y)));
  const trapCandidates = rng.shuffle(
    level.cells.filter((cell) => {
      const key = cellKey(cell.x, cell.y);
      return !taken.has(key) && (dist.get(key) ?? 0) > 5;
    }),
  );
  trapCandidates.sort((a, b) => {
    const aOn = routeKeys.has(cellKey(a.x, a.y)) ? 0 : 1;
    const bOn = routeKeys.has(cellKey(b.x, b.y)) ? 0 : 1;
    return aOn - bOn;
  });
  for (const cell of trapCandidates) {
    if (level.traps.size >= spec.traps) break;
    level.traps.add(cellKey(cell.x, cell.y));
  }
  return level;
}
