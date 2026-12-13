// Everything drawn, on one canvas: the maze board with its fog and
// lantern glow on the left, and a parchment-dark side panel on the
// right carrying the clock, the step count, the filling map and the
// tools. The exit is always faintly beaconed through the dark — the
// palette keeps the way out findable even before the map reaches it.

import { LEVELS, PALETTE, TOOLS, VIEW } from './config.js';
import { cellKey } from './maze.js';
import { formatTime, mapPercent, sightRadius } from './state.js';

export function boardGeometry(level) {
  const cell = Math.floor(Math.min(VIEW.boardW / level.cols, VIEW.boardH / level.rows));
  const width = cell * level.cols;
  const height = cell * level.rows;
  return {
    cell,
    x: VIEW.boardX + Math.floor((VIEW.boardW - width) / 2),
    y: VIEW.boardY + Math.floor((VIEW.boardH - height) / 2),
    width,
    height,
  };
}

export function cellFromPoint(level, px, py) {
  const geo = boardGeometry(level);
  const x = Math.floor((px - geo.x) / geo.cell);
  const y = Math.floor((py - geo.y) / geo.cell);
  if (x < 0 || y < 0 || x >= level.cols || y >= level.rows) return null;
  return { x, y };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawBackdrop(ctx) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  grad.addColorStop(0, '#0d1430');
  grad.addColorStop(1, PALETTE.ink);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // A scatter of dust motes in the dark, fixed so frames are stable.
  ctx.fillStyle = 'rgba(159,176,216,0.16)';
  for (let i = 0; i < 90; i += 1) {
    const x = (i * 173) % VIEW.width;
    const y = (i * 97) % VIEW.height;
    ctx.fillRect(x, y, 2, 2);
  }
}

function drawHeader(ctx, run) {
  ctx.fillStyle = PALETTE.lantern;
  ctx.font = '700 34px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('LANTERNFALL MAZE', 36, 52);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '16px Georgia, serif';
  const level = run.level;
  ctx.fillText(
    level ? `Floor ${run.levelIndex + 1} of ${LEVELS.length} — ${level.name}` : '',
    38,
    80,
  );
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.text;
  ctx.font = '700 26px Georgia, serif';
  ctx.fillText(`Score ${run.score}`, VIEW.width - 36, 52);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '16px Georgia, serif';
  ctx.fillText(`Total time ${formatTime(run.elapsed)}`, VIEW.width - 36, 80);
  ctx.textAlign = 'left';
}

function drawCellFloors(ctx, run, geo) {
  const { level } = run;
  for (const cell of level.cells) {
    const x = geo.x + cell.x * geo.cell;
    const y = geo.y + cell.y * geo.cell;
    const explored = run.explored.has(cellKey(cell.x, cell.y));
    if (!explored) {
      ctx.fillStyle = '#070b18';
      ctx.fillRect(x, y, geo.cell, geo.cell);
      continue;
    }
    const inSight =
      Math.hypot(cell.x - run.player.x, cell.y - run.player.y) <= sightRadius(run);
    ctx.fillStyle = (cell.x + cell.y) % 2 === 0 ? PALETTE.floor : PALETTE.floorAlt;
    if (!inSight) ctx.fillStyle = PALETTE.explored;
    ctx.fillRect(x, y, geo.cell, geo.cell);
  }
  // The walked trail: a dotted thread of where you have already been.
  ctx.fillStyle = 'rgba(111,139,216,0.55)';
  const seen = new Set();
  for (const point of run.trail) {
    const key = cellKey(point.x, point.y);
    if (seen.has(key)) continue;
    seen.add(key);
    const cx = geo.x + (point.x + 0.5) * geo.cell;
    const cy = geo.y + (point.y + 0.5) * geo.cell;
    ctx.beginPath();
    ctx.arc(cx, cy, Math.max(2, geo.cell * 0.09), 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawWalls(ctx, run, geo) {
  const { level } = run;
  const thick = Math.max(4, Math.floor(geo.cell * 0.22));
  ctx.lineCap = 'square';
  for (const cell of level.cells) {
    if (!run.explored.has(cellKey(cell.x, cell.y))) continue;
    const x = geo.x + cell.x * geo.cell;
    const y = geo.y + cell.y * geo.cell;
    const inSight =
      Math.hypot(cell.x - run.player.x, cell.y - run.player.y) <= sightRadius(run);
    ctx.strokeStyle = inSight ? PALETTE.wallTop : PALETTE.wall;
    ctx.lineWidth = thick;
    const segments = [];
    if (cell.walls.n) segments.push([x, y, x + geo.cell, y]);
    if (cell.walls.s) segments.push([x, y + geo.cell, x + geo.cell, y + geo.cell]);
    if (cell.walls.w) segments.push([x, y, x, y + geo.cell]);
    if (cell.walls.e) segments.push([x + geo.cell, y, x + geo.cell, y + geo.cell]);
    for (const [x1, y1, x2, y2] of segments) {
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }
    // A pale top edge so walls read as raised stone, not lines.
    ctx.strokeStyle = inSight ? 'rgba(180,200,255,0.5)' : 'rgba(111,139,216,0.25)';
    ctx.lineWidth = 2;
    for (const [x1, y1, x2, y2] of segments) {
      ctx.beginPath();
      ctx.moveTo(x1, y1 - thick / 2 + 1);
      ctx.lineTo(x2, y2 - thick / 2 + 1);
      ctx.stroke();
    }
  }
  // Board frame.
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 3;
  ctx.strokeRect(geo.x - 3, geo.y - 3, geo.width + 6, geo.height + 6);
}

function drawFeatures(ctx, run, geo, now) {
  const { level } = run;
  const centre = (p) => [geo.x + (p.x + 0.5) * geo.cell, geo.y + (p.y + 0.5) * geo.cell];

  // Entrance marker.
  if (run.explored.has(cellKey(0, 0))) {
    const [ex, ey] = centre(level.entrance);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `700 ${Math.max(11, geo.cell * 0.42)}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.fillText('IN', ex, ey + geo.cell * 0.16);
  }

  // Cracked floors, once mapped, warn before they bite again.
  ctx.strokeStyle = PALETTE.trap;
  ctx.lineWidth = 2;
  for (const key of level.traps) {
    if (!run.explored.has(key)) continue;
    const [tx, ty] = key.split(',').map(Number);
    const [cx, cy] = centre({ x: tx, y: ty });
    const r = geo.cell * 0.32;
    ctx.beginPath();
    ctx.moveTo(cx - r, cy - r * 0.4);
    ctx.lineTo(cx - r * 0.2, cy + r * 0.1);
    ctx.lineTo(cx + r * 0.3, cy - r * 0.3);
    ctx.lineTo(cx + r, cy + r * 0.5);
    ctx.moveTo(cx - r * 0.2, cy + r * 0.1);
    ctx.lineTo(cx + r * 0.1, cy + r);
    ctx.stroke();
  }

  // Embers: warm sparks worth a detour into a dead end.
  for (const key of level.embers) {
    if (!run.explored.has(key)) continue;
    const [tx, ty] = key.split(',').map(Number);
    const [cx, cy] = centre({ x: tx, y: ty });
    const pulse = 1 + Math.sin(now / 280 + tx * 2 + ty) * 0.18;
    const glow = ctx.createRadialGradient(cx, cy, 1, cx, cy, geo.cell * 0.55 * pulse);
    glow.addColorStop(0, 'rgba(255,190,90,0.95)');
    glow.addColorStop(1, 'rgba(255,120,40,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, geo.cell * 0.55 * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff3d6';
    ctx.beginPath();
    ctx.arc(cx, cy, Math.max(3, geo.cell * 0.14), 0, Math.PI * 2);
    ctx.fill();
  }

  // The cinder key.
  if (level.keyCell && !run.hasKey && run.explored.has(cellKey(level.keyCell.x, level.keyCell.y))) {
    const [cx, cy] = centre(level.keyCell);
    ctx.strokeStyle = PALETTE.key;
    ctx.lineWidth = Math.max(3, geo.cell * 0.12);
    ctx.beginPath();
    ctx.arc(cx - geo.cell * 0.14, cy, geo.cell * 0.18, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + geo.cell * 0.34, cy);
    ctx.moveTo(cx + geo.cell * 0.24, cy);
    ctx.lineTo(cx + geo.cell * 0.24, cy + geo.cell * 0.18);
    ctx.moveTo(cx + geo.cell * 0.34, cy);
    ctx.lineTo(cx + geo.cell * 0.34, cy + geo.cell * 0.22);
    ctx.stroke();
  }

  // The barred gate.
  if (level.gate && !run.gateOpen && run.explored.has(cellKey(level.gate.x, level.gate.y))) {
    const gx = geo.x + level.gate.x * geo.cell;
    const gy = geo.y + level.gate.y * geo.cell;
    ctx.fillStyle = 'rgba(255,93,115,0.16)';
    ctx.fillRect(gx, gy, geo.cell, geo.cell);
    ctx.strokeStyle = '#c8d4f5';
    ctx.lineWidth = Math.max(3, geo.cell * 0.1);
    for (let i = 1; i <= 3; i += 1) {
      const bx = gx + (geo.cell * i) / 4;
      ctx.beginPath();
      ctx.moveTo(bx, gy + 3);
      ctx.lineTo(bx, gy + geo.cell - 3);
      ctx.stroke();
    }
    ctx.fillStyle = PALETTE.trap;
    ctx.font = `700 ${Math.max(10, geo.cell * 0.34)}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.fillText('LOCKED', gx + geo.cell / 2, gy + geo.cell / 2 + 4);
  }

  // The exit door, plus its beacon through the fog.
  const [exitX, exitY] = centre(level.exit);
  const beacon = ctx.createRadialGradient(exitX, exitY, 2, exitX, exitY, geo.cell * 2.6);
  const beaconAlpha = 0.2 + Math.sin(now / 420) * 0.07;
  beacon.addColorStop(0, `rgba(46,230,168,${beaconAlpha + 0.18})`);
  beacon.addColorStop(1, 'rgba(46,230,168,0)');
  ctx.fillStyle = beacon;
  ctx.beginPath();
  ctx.arc(exitX, exitY, geo.cell * 2.6, 0, Math.PI * 2);
  ctx.fill();
  const doorW = geo.cell * 0.66;
  const doorH = geo.cell * 0.86;
  ctx.fillStyle = PALETTE.exitDark;
  roundRect(ctx, exitX - doorW / 2, exitY - doorH / 2, doorW, doorH, 6);
  ctx.fill();
  ctx.strokeStyle = PALETTE.exit;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = PALETTE.exit;
  ctx.beginPath();
  ctx.arc(exitX + doorW * 0.26, exitY, Math.max(2.5, geo.cell * 0.08), 0, Math.PI * 2);
  ctx.fill();
  ctx.font = `700 ${Math.max(11, geo.cell * 0.4)}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.fillText('EXIT', exitX, exitY - doorH / 2 - 6);
  ctx.textAlign = 'left';
}

function drawThreadAndCompass(ctx, run, geo, now) {
  const centre = (p) => [geo.x + (p.x + 0.5) * geo.cell, geo.y + (p.y + 0.5) * geo.cell];
  if (run.threadPath && run.elapsed < run.threadUntil) {
    ctx.strokeStyle = 'rgba(255,209,102,0.9)';
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    run.threadPath.forEach((point, i) => {
      const [x, y] = centre(point);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();
    ctx.setLineDash([]);
  }
  if (run.elapsed < run.compassUntil) {
    const [px, py] = centre(run.player);
    const [ex, ey] = centre(run.level.exit);
    const angle = Math.atan2(ey - py, ex - px);
    const bob = Math.sin(now / 160) * 3;
    const tipX = px + Math.cos(angle) * geo.cell * 1.5;
    const tipY = py + Math.sin(angle) * geo.cell * 1.5 + bob * 0.2;
    ctx.strokeStyle = PALETTE.exit;
    ctx.fillStyle = PALETTE.exit;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(tipX, tipY);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(tipX, tipY);
    ctx.lineTo(tipX - Math.cos(angle - 0.45) * 16, tipY - Math.sin(angle - 0.45) * 16);
    ctx.lineTo(tipX - Math.cos(angle + 0.45) * 16, tipY - Math.sin(angle + 0.45) * 16);
    ctx.closePath();
    ctx.fill();
  }
}

function drawPlayer(ctx, run, geo, now) {
  const cx = geo.x + (run.player.px + 0.5) * geo.cell;
  const cy = geo.y + (run.player.py + 0.5) * geo.cell;
  // Lantern glow first: it is the light the whole board is read by.
  const radius = geo.cell * sightRadius(run);
  const glow = ctx.createRadialGradient(cx, cy, geo.cell * 0.4, cx, cy, radius);
  glow.addColorStop(0, 'rgba(255,205,110,0.30)');
  glow.addColorStop(0.65, 'rgba(255,170,80,0.10)');
  glow.addColorStop(1, 'rgba(255,170,80,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fill();

  const bumpAge = run.elapsed - run.bumpAt;
  let shakeX = 0;
  let shakeY = 0;
  if (bumpAge < 0.18 && run.bumpDir) {
    const strength = (0.18 - bumpAge) * 26;
    const vec = { north: [0, -1], east: [1, 0], south: [0, 1], west: [-1, 0] }[run.bumpDir];
    shakeX = vec[0] * strength;
    shakeY = vec[1] * strength;
  }
  const bob = Math.sin(now / 300) * geo.cell * 0.03;
  const bodyR = geo.cell * 0.3;
  // Cloak.
  ctx.fillStyle = '#7c3f58';
  ctx.beginPath();
  ctx.arc(cx + shakeX, cy + bob + shakeY, bodyR, Math.PI, 0);
  ctx.lineTo(cx + shakeX + bodyR, cy + bob + shakeY + bodyR * 1.15);
  ctx.lineTo(cx + shakeX - bodyR, cy + bob + shakeY + bodyR * 1.15);
  ctx.closePath();
  ctx.fill();
  // Hood and face.
  ctx.fillStyle = '#a8546f';
  ctx.beginPath();
  ctx.arc(cx + shakeX, cy + bob + shakeY - bodyR * 0.25, bodyR * 0.72, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd9b3';
  ctx.beginPath();
  ctx.arc(cx + shakeX, cy + bob + shakeY - bodyR * 0.18, bodyR * 0.44, 0, Math.PI * 2);
  ctx.fill();
  // Eyes look where you last stepped.
  const look = { north: [0, -1], east: [1, 0], south: [0, 1], west: [-1, 0] }[run.player.facing];
  ctx.fillStyle = PALETTE.ink;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(
      cx + shakeX + look[0] * bodyR * 0.16 + side * bodyR * 0.18,
      cy + bob + shakeY - bodyR * 0.2 + look[1] * bodyR * 0.12,
      Math.max(1.6, geo.cell * 0.045),
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }
  // The lantern itself, held out to one side.
  const lx = cx + shakeX + bodyR * 1.15;
  const ly = cy + bob + shakeY + bodyR * 0.35 + Math.sin(now / 240) * 2;
  ctx.strokeStyle = '#5a4326';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx + shakeX + bodyR * 0.6, cy + bob + shakeY + bodyR * 0.2);
  ctx.lineTo(lx, ly - geo.cell * 0.16);
  ctx.stroke();
  ctx.fillStyle = '#3a2c18';
  roundRect(ctx, lx - geo.cell * 0.13, ly - geo.cell * 0.16, geo.cell * 0.26, geo.cell * 0.34, 3);
  ctx.fill();
  ctx.fillStyle = PALETTE.lantern;
  roundRect(ctx, lx - geo.cell * 0.09, ly - geo.cell * 0.11, geo.cell * 0.18, geo.cell * 0.24, 2);
  ctx.fill();
}

function drawMinimap(ctx, run, x, y, w) {
  const { level } = run;
  const cell = Math.min(w / level.cols, 150 / level.rows);
  const mapW = cell * level.cols;
  const mapH = cell * level.rows;
  ctx.fillStyle = '#0a0f22';
  roundRect(ctx, x, y, w, mapH + 34, 10);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '700 13px Georgia, serif';
  ctx.fillText(`MAP — ${mapPercent(run)}% charted`, x + 12, y + 20);
  const ox = x + (w - mapW) / 2;
  const oy = y + 28;
  for (const cellObj of level.cells) {
    if (!run.explored.has(cellKey(cellObj.x, cellObj.y))) continue;
    ctx.fillStyle = '#31457f';
    ctx.fillRect(ox + cellObj.x * cell, oy + cellObj.y * cell, Math.max(1, cell - 0.5), Math.max(1, cell - 0.5));
  }
  // Exit and player always mark the little map: it is your chart.
  ctx.fillStyle = PALETTE.exit;
  ctx.fillRect(ox + level.exit.x * cell - 1, oy + level.exit.y * cell - 1, cell + 2, cell + 2);
  ctx.fillStyle = PALETTE.lantern;
  ctx.beginPath();
  ctx.arc(ox + (run.player.x + 0.5) * cell, oy + (run.player.y + 0.5) * cell, Math.max(3, cell * 0.55), 0, Math.PI * 2);
  ctx.fill();
  return mapH + 34;
}

function statLine(ctx, x, y, label, value, colour) {
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '15px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, x, y);
  ctx.fillStyle = colour || PALETTE.text;
  ctx.font = '700 17px Georgia, serif';
  ctx.textAlign = 'right';
  ctx.fillText(value, x + VIEW.panelW - 24, y);
  ctx.textAlign = 'left';
}

function drawPanel(ctx, run) {
  const x = VIEW.panelX;
  const w = VIEW.panelW;
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, x, VIEW.boardY, w, VIEW.boardH, 14);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.stroke();

  const spec = LEVELS[run.levelIndex];
  let y = VIEW.boardY + 36;
  statLine(ctx, x + 12, y, 'Floor time', `${formatTime(run.levelElapsed)} / par ${formatTime(spec.par)}`,
    run.levelElapsed > spec.par ? PALETTE.trap : PALETTE.exit);
  y += 30;
  statLine(ctx, x + 12, y, 'Steps', `${run.levelSteps} (shortest ${run.level.shortest})`);
  y += 30;
  statLine(ctx, x + 12, y, 'Embers', `${run.embersTotal - run.level.embers.size} / ${run.embersTotal} this floor`,
    PALETTE.ember);
  y += 30;
  statLine(ctx, x + 12, y, 'Cinder key', run.level.gate ? (run.gateOpen ? 'gate open' : run.hasKey ? 'in hand' : 'not found') : 'no gate here',
    PALETTE.key);
  y += 18;

  // Time bar against par.
  const barW = w - 24;
  const frac = Math.min(1, run.levelElapsed / spec.par);
  ctx.fillStyle = '#0a0f22';
  roundRect(ctx, x + 12, y, barW, 12, 6);
  ctx.fill();
  ctx.fillStyle = frac < 0.75 ? PALETTE.exit : frac < 1 ? PALETTE.lantern : PALETTE.trap;
  if (frac > 0) {
    roundRect(ctx, x + 12, y, Math.max(12, barW * frac), 12, 6);
    ctx.fill();
  }
  y += 30;

  y += drawMinimap(ctx, run, x + 12, y, w - 24) + 16;

  ctx.fillStyle = PALETTE.lantern;
  ctx.font = '700 15px Georgia, serif';
  ctx.fillText('TOOLS  (each use −25 pts)', x + 12, y);
  y += 8;
  for (const [name, tool] of Object.entries(TOOLS)) {
    y += 24;
    ctx.fillStyle = run.tools[name] > 0 ? PALETTE.text : PALETTE.muted;
    ctx.font = '700 15px Georgia, serif';
    ctx.fillText(`[${tool.key}] ${tool.label} × ${run.tools[name]}`, x + 12, y);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '13px Georgia, serif';
    ctx.fillText(tool.blurb, x + 12, y + 16);
    y += 16;
  }
  y += 26;
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '14px Georgia, serif';
  const help = [
    'Arrows / WASD — walk',
    'Click mapped ground — walk there',
    'P pause · M mute · R restart',
  ];
  for (const line of help) {
    ctx.fillText(line, x + 12, y);
    y += 20;
  }
}

function drawMessage(ctx, run) {
  if (!run.message || run.elapsed > run.messageUntil) return;
  ctx.font = '600 19px Georgia, serif';
  const width = ctx.measureText(run.message).width + 36;
  const x = (VIEW.boardW + 72 - width) / 2;
  const y = VIEW.height - 44;
  ctx.fillStyle = 'rgba(10,15,34,0.88)';
  roundRect(ctx, x, y - 26, width, 38, 10);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.stroke();
  ctx.fillStyle = PALETTE.text;
  ctx.textAlign = 'center';
  ctx.fillText(run.message, x + width / 2, y);
  ctx.textAlign = 'left';
}

function overlayCard(ctx, title, lines, footer) {
  ctx.fillStyle = 'rgba(5,8,20,0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const w = 680;
  const h = 120 + lines.length * 34 + 70;
  const x = (VIEW.width - w) / 2;
  const y = (VIEW.height - h) / 2;
  ctx.fillStyle = '#141d3d';
  roundRect(ctx, x, y, w, h, 18);
  ctx.fill();
  ctx.strokeStyle = PALETTE.lantern;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.lantern;
  ctx.font = '700 44px Georgia, serif';
  ctx.fillText(title, VIEW.width / 2, y + 66);
  ctx.fillStyle = PALETTE.text;
  ctx.font = '20px Georgia, serif';
  lines.forEach((line, i) => ctx.fillText(line, VIEW.width / 2, y + 116 + i * 34));
  ctx.fillStyle = PALETTE.exit;
  ctx.font = '700 21px Georgia, serif';
  ctx.fillText(footer, VIEW.width / 2, y + h - 34);
  ctx.textAlign = 'left';
}

function drawOverlay(ctx, run) {
  if (run.paused && run.screen === 'playing') {
    overlayCard(ctx, 'Paused', ['The lantern waits. The clock does not run.'], 'Press P to walk on');
    return;
  }
  if (run.screen === 'title') {
    overlayCard(
      ctx,
      'Lanternfall Maze',
      [
        'Five floors of dark halls. One lantern. One green door each.',
        'Walk with arrows or WASD; click mapped ground to retrace.',
        'Your map fills in as you go — the fog keeps the rest.',
        'Embers hide in dead ends. Cracked floors cost time.',
        'From floor 3, a cinder key bars the way to the exit.',
        'F flare · C compass · T thread. Beat par, waste no steps.',
      ],
      'Press Enter to descend',
    );
  } else if (run.screen === 'clear' && run.lastClear) {
    const c = run.lastClear;
    overlayCard(
      ctx,
      `${c.name} — cleared!`,
      [
        `Time ${formatTime(c.time)} against par ${formatTime(c.par)}`,
        `Steps ${c.steps} · shortest route ${c.shortest}`,
        c.bonus > 0 ? `Under-par bonus +${c.bonus}` : 'No under-par bonus this floor',
        c.embersLeft > 0 ? `${c.embersLeft} ember(s) left in the dark` : 'Every ember gathered',
        `Score so far ${run.score} · tools restocked +1 each`,
      ],
      'Press Enter for the next floor',
    );
  } else if (run.screen === 'victory') {
    overlayCard(
      ctx,
      'You reached the dawn',
      [
        `All five floors cleared in ${formatTime(run.elapsed)}`,
        `Total steps ${run.steps} · embers gathered ${run.embersTaken}`,
        `Trap penalties ${run.penaltySeconds}s`,
        `FINAL SCORE  ${run.score}`,
      ],
      'Press Enter to descend again',
    );
  }
}

export function draw(ctx, run, now) {
  drawBackdrop(ctx);
  drawHeader(ctx, run);
  if (run.level) {
    const geo = boardGeometry(run.level);
    drawCellFloors(ctx, run, geo);
    drawFeatures(ctx, run, geo, now);
    drawWalls(ctx, run, geo);
    drawThreadAndCompass(ctx, run, geo, now);
    drawPlayer(ctx, run, geo, now);
    drawPanel(ctx, run);
  }
  drawMessage(ctx, run);
  drawOverlay(ctx, run);
}
