// Every sound is synthesized with WebAudio — no audio files, no
// network. Short stone-and-lantern cues: soft steps, a dull bump for
// walls (a dead end you can hear), a bright chime for embers and the
// key, a crack for trapped floors, and a little fanfare at the door.

let context = null;

function ensureContext() {
  if (!context) {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    context = new AudioCtor();
  }
  if (context.state === 'suspended') context.resume();
  return context;
}

function tone(freq, duration, type, gain, slideTo) {
  const ctx = ensureContext();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  const now = ctx.currentTime;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
  amp.gain.setValueAtTime(gain, now);
  amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(amp).connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration);
}

const CUES = {
  step: () => tone(180 + Math.random() * 40, 0.07, 'triangle', 0.05),
  bump: () => tone(90, 0.12, 'sine', 0.12, 60),
  locked: () => {
    tone(140, 0.1, 'square', 0.05);
    setTimeout(() => tone(110, 0.14, 'square', 0.05), 90);
  },
  ember: () => {
    tone(880, 0.14, 'sine', 0.09);
    setTimeout(() => tone(1320, 0.18, 'sine', 0.07), 70);
  },
  key: () => {
    tone(660, 0.12, 'triangle', 0.1);
    setTimeout(() => tone(990, 0.2, 'triangle', 0.1), 100);
  },
  gate: () => tone(220, 0.35, 'sawtooth', 0.04, 330),
  trap: () => tone(320, 0.25, 'sawtooth', 0.08, 70),
  flare: () => tone(520, 0.3, 'sine', 0.07, 1040),
  compass: () => tone(740, 0.16, 'sine', 0.06),
  thread: () => tone(440, 0.2, 'triangle', 0.06, 660),
  clear: () => {
    [523, 659, 784, 1047].forEach((freq, i) =>
      setTimeout(() => tone(freq, 0.28, 'triangle', 0.1), i * 110),
    );
  },
};

export function playCue(name, muted) {
  if (muted || !CUES[name]) return;
  try {
    CUES[name]();
  } catch {
    // Audio is decoration; a blocked context must never break play.
  }
}
