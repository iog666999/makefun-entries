// Lanternfall Maze — tuning table. One place for every number the game
// balances on: level sizes, tool charges, scoring and the palette.

export const LEVELS = [
  { name: 'First Descent', cols: 15, rows: 11, loops: 4, embers: 5, traps: 0, gated: false, par: 45 },
  { name: 'The Braided Halls', cols: 19, rows: 13, loops: 7, embers: 7, traps: 3, gated: false, par: 70 },
  { name: 'Key of Cinders', cols: 21, rows: 15, loops: 9, embers: 8, traps: 5, gated: true, par: 95 },
  { name: 'The Drowned Stair', cols: 25, rows: 17, loops: 12, embers: 10, traps: 8, gated: true, par: 130 },
  { name: 'Heart of the Deep', cols: 29, rows: 19, loops: 15, embers: 12, traps: 11, gated: true, par: 175 },
];

export const TOOLS = {
  flare: { start: 3, label: 'Flare', key: 'F', blurb: 'burns bright: reveals a wide ring for 4s' },
  compass: { start: 3, label: 'Compass', key: 'C', blurb: 'needle points at the exit for 3s' },
  thread: { start: 2, label: 'Thread', key: 'T', blurb: 'lays a glowing path back to the entrance' },
};

export const SCORE = {
  ember: 120,
  key: 200,
  levelClear: 500,
  parSecondBonus: 6,
  stepCost: 1,
  trapPenaltySeconds: 4,
  toolCost: 25,
};

export const VIEW = {
  width: 1280,
  height: 800,
  boardX: 36,
  boardY: 108,
  boardW: 856,
  boardH: 640,
  panelX: 924,
  panelW: 320,
  sightRadius: 3.4,
  flareRadius: 6.5,
};

export const PALETTE = {
  ink: '#0b1020',
  deep: '#111831',
  wall: '#2b3a6b',
  wallTop: '#42579c',
  wallEdge: '#6f8bd8',
  floor: '#1a2342',
  floorAlt: '#1e294e',
  explored: '#141c36',
  trail: '#3d5a99',
  lantern: '#ffd166',
  ember: '#ff9f43',
  exit: '#2ee6a8',
  exitDark: '#0d5c43',
  key: '#ffe66d',
  trap: '#ff5d73',
  text: '#eef2ff',
  muted: '#9fb0d8',
  panel: '#151d38',
  panelEdge: '#33457e',
};
