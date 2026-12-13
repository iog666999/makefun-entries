// Keyboard and mouse. Arrows / WASD step cell to cell (holding a key
// keeps walking), F/C/T spend tools, Enter advances cards, P pauses,
// M mutes, R restarts the run. Clicking a mapped cell walks the
// lantern-bearer there along known ground.

const KEY_DIRECTIONS = {
  ArrowUp: 'north',
  ArrowRight: 'east',
  ArrowDown: 'south',
  ArrowLeft: 'west',
  w: 'north',
  d: 'east',
  s: 'south',
  a: 'west',
  W: 'north',
  D: 'east',
  S: 'south',
  A: 'west',
};

export function attachInput(canvas, handlers) {
  const held = new Set();

  window.addEventListener('keydown', (event) => {
    const dir = KEY_DIRECTIONS[event.key];
    if (dir) {
      event.preventDefault();
      if (!held.has(dir)) {
        held.add(dir);
        handlers.onDirection(dir);
      }
      return;
    }
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    if (key === 'f') handlers.onTool('flare');
    else if (key === 'c') handlers.onTool('compass');
    else if (key === 't') handlers.onTool('thread');
    else if (key === 'p') handlers.onPause();
    else if (key === 'm') handlers.onMute();
    else if (key === 'r') handlers.onRestart();
    else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      handlers.onAdvance();
    }
  });

  window.addEventListener('keyup', (event) => {
    const dir = KEY_DIRECTIONS[event.key];
    if (dir) held.delete(dir);
  });

  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((event.clientY - rect.top) / rect.height) * canvas.height;
    handlers.onClick(x, y);
  });

  return {
    heldDirection() {
      // Most recently pressed direction wins: Set keeps insertion order.
      let last = null;
      for (const dir of held) last = dir;
      return last;
    },
    clearHeld() {
      held.clear();
    },
  };
}
