// Letter Rush — entry point. Wires the game to keyboard/mouse, the clock,
// and the ?shot= scenes the screenshot tool uses.
import { Game, SCREEN_PLAY, SCREEN_PAUSE, SCREEN_OVER, SCREEN_TITLE } from './game.js';
import { render } from './render.js';
import { stageShot } from './shots.js';
import { sfx } from './audio.js';

const params = new URLSearchParams(window.location.search);
const seed = Number.parseInt(params.get('seed') || '1', 10) || 1;
const game = new Game(seed);
const shot = params.get('shot');

const api = {
  game,
  state() { return { ...game.state(), shotReady: true }; },
  start() { game.start(); sfx.click(); render(game); },
  restart() { game.start(); sfx.click(); render(game); },
  resume() { game.resume(); render(game); },
  pick(i) {
    if (game.addLetter(i)) { sfx.click(); render(game); }
  },
  submit() {
    const res = game.submit();
    if (res.ok) { if (res.ladder) sfx.ladder(); else sfx.accept(); }
    else sfx.reject();
    render(game);
  },
};
window.LETTER = api;

if (shot) {
  // Deterministic screenshot scene: stage it synchronously, render once.
  stageShot(shot, game);
  render(game);
} else {
  // Live play.
  let last = performance.now();
  let lastTickSecond = -1;
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    const wasOver = game.screen === SCREEN_OVER;
    game.step(dt);
    const t = Math.ceil(game.timeLeft);
    if (game.screen === SCREEN_PLAY && t <= 5 && t !== lastTickSecond) {
      lastTickSecond = t;
      sfx.tick();
    }
    if (!wasOver && game.screen === SCREEN_OVER) sfx.roundEnd();
    render(game);
    requestAnimationFrame(frame);
  }

  document.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const key = e.key;
    if (key === 'Enter') {
      if (game.screen === SCREEN_TITLE || game.screen === SCREEN_OVER) api.start();
      else if (game.screen === SCREEN_PLAY) api.submit();
      e.preventDefault();
      return;
    }
    // P and R are letters first: while a round is live they always type.
    // Pause is Esc (clears the word first if one is being spelled), and R
    // restarts from the results / pause screens, where no typing happens.
    if (key === 'Escape') {
      if (game.screen === SCREEN_PAUSE) { game.resume(); render(game); return; }
      if (game.screen === SCREEN_PLAY) {
        if (game.current) game.clearCurrent();
        else game.pause();
        render(game);
      }
      return;
    }
    if (key === 'p' || key === 'P') {
      if (game.screen === SCREEN_PAUSE) { game.resume(); render(game); return; }
    }
    if (key === 'r' || key === 'R') {
      if (game.screen === SCREEN_OVER || game.screen === SCREEN_PAUSE) { api.restart(); return; }
    }
    if (game.screen !== SCREEN_PLAY) return;
    if (key === 'Backspace') { game.removeLast(); render(game); e.preventDefault(); return; }
    if (/^[a-zA-Z]$/.test(key)) {
      const letter = key.toUpperCase();
      for (let i = 0; i < game.rack.length; i += 1) {
        if (!game.usedTiles[i] && game.rack[i] === letter) { api.pick(i); break; }
      }
    }
  });

  document.getElementById('btn-submit').addEventListener('click', () => api.submit());
  document.getElementById('btn-clear').addEventListener('click', () => { game.clearCurrent(); render(game); });
  document.getElementById('btn-pause').addEventListener('click', () => {
    if (game.screen === SCREEN_PLAY) game.pause();
    else if (game.screen === SCREEN_PAUSE) game.resume();
    render(game);
  });

  render(game);
  requestAnimationFrame(frame);
}
