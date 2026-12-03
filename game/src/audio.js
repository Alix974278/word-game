// Letter Rush — tiny Web Audio synth, no audio files. Lazily created on the
// first user gesture; every call is guarded so headless runs stay silent.
let ctx = null;

function ac() {
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(freq, dur, type = 'sine', vol = 0.12, when = 0) {
  const c = ac();
  if (!c) return;
  try {
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.value = freq;
    g.gain.setValueAtTime(vol, c.currentTime + when);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + when + dur);
    o.connect(g).connect(c.destination);
    o.start(c.currentTime + when);
    o.stop(c.currentTime + when + dur);
  } catch { /* audio is cosmetic */ }
}

export const sfx = {
  accept() { tone(660, 0.09); tone(880, 0.12, 'sine', 0.12, 0.07); },
  reject() { tone(160, 0.16, 'square', 0.07); },
  click() { tone(520, 0.04, 'sine', 0.05); },
  tick() { tone(980, 0.05, 'sine', 0.06); },
  roundEnd() { tone(523, 0.12); tone(659, 0.12, 'sine', 0.12, 0.11); tone(784, 0.2, 'sine', 0.12, 0.22); },
  ladder() { tone(740, 0.08); tone(988, 0.14, 'triangle', 0.12, 0.06); },
};
