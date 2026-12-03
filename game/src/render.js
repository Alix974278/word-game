// Letter Rush — DOM rendering. Rebuilds the dynamic regions from game state;
// static chrome (title, how-to) lives in index.html.
import { SCREEN_TITLE, SCREEN_PAUSE, SCREEN_OVER } from './game.js';
import { ROUND_SECONDS } from './config.js';

const $ = (id) => document.getElementById(id);

function esc(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function renderRack(game) {
  const rack = $('rack');
  rack.innerHTML = game.rack.map((letter, i) => {
    const used = game.usedTiles[i];
    return `<button class="tile${used ? ' used' : ''}" data-i="${i}" ${used ? 'disabled' : ''}>${letter}</button>`;
  }).join('');
  for (const btn of rack.querySelectorAll('.tile')) {
    btn.addEventListener('click', () => window.LETTER.pick(Number(btn.dataset.i)));
  }
}

function renderCurrent(game) {
  const el = $('current');
  const letters = game.current.split('').map((c) => `<span class="cur-letter">${c}</span>`).join('');
  const placeholder = game.current ? '' : '<span class="cur-hint">Type letters or click tiles…</span>';
  el.innerHTML = letters + placeholder;
  el.classList.toggle('empty', !game.current);
}

function renderFound(game) {
  const el = $('found-list');
  if (!game.found.length) {
    el.innerHTML = '<li class="none">No words yet — spell your first!</li>';
  } else {
    el.innerHTML = game.found.map((f) =>
      `<li><span class="w">${esc(f.word.toUpperCase())}</span><span class="p">+${f.points}${f.ladder ? ' ⛓' : ''}</span></li>`,
    ).join('');
  }
  const best = $('best-word');
  if (game.best) {
    best.innerHTML = `BEST WORD <b>${esc(game.best.word.toUpperCase())}</b> <span>+${game.best.points}</span>`;
  } else {
    best.innerHTML = 'BEST WORD <b>—</b>';
  }
  $('found-count').textContent = `${game.found.length} word${game.found.length === 1 ? '' : 's'}`;
}

function renderOverlay(game) {
  const ov = $('overlay');
  if (game.screen === SCREEN_TITLE) {
    ov.className = 'show';
    ov.innerHTML = `
      <div class="panel">
        <h1>LETTER RUSH</h1>
        <p class="tag">60 seconds. 9 letters. How many words can you spell?</p>
        <div class="rules">
          <p><b>Spell words</b> from the letter rack — click tiles or type. Each tile once per word.</p>
          <p><b>Longer pays more:</b> 3 letters +10 · 4 +20 · 5 +40 · 6 +70 · 7 +100.</p>
          <p><b>Combo:</b> spell fast — every word within 10s of the last adds +5 more.</p>
          <p><b>Ladder:</b> change just one letter from your last word (CAT → COT) for +25.</p>
          <p>3 rounds, fresh rack each round. <b>Enter</b> submits · <b>Backspace</b> undoes · <b>Esc</b> pauses · <b>R</b> restarts from the results screen.</p>
        </div>
        <button class="big" id="btn-start">▶ START — press Enter</button>
      </div>`;
    $('btn-start').addEventListener('click', () => window.LETTER.start());
    return;
  }
  if (game.screen === SCREEN_PAUSE) {
    ov.className = 'show';
    ov.innerHTML = `
      <div class="panel">
        <h1>PAUSED</h1>
        <p class="tag">Take a breath. The clock is stopped.</p>
        <button class="big" id="btn-resume">▶ RESUME — press P</button>
      </div>`;
    $('btn-resume').addEventListener('click', () => window.LETTER.resume());
    return;
  }
  if (game.screen === SCREEN_OVER) {
    const rows = game.rounds.map((r) => {
      const best = r.best ? `${r.best.word.toUpperCase()} (+${r.best.points})` : '—';
      return `<tr><td>Round ${r.round}</td><td>${r.score}</td><td>${r.words.length} words</td><td>${best}</td></tr>`;
    }).join('');
    const allWords = game.rounds.flatMap((r) => r.words);
    const best = allWords.reduce((a, b) => (!a || b.points > a.points ? b : a), null);
    ov.className = 'show';
    ov.innerHTML = `
      <div class="panel wide">
        <h1>TIME'S UP!</h1>
        <p class="tag">Final score <b class="final">${game.score}</b> across ${game.rounds.length} rounds</p>
        <table class="results">
          <tr><th>Round</th><th>Score</th><th>Words</th><th>Best word</th></tr>
          ${rows}
        </table>
        <p class="best-line">🏆 Best word of the game: <b>${best ? `${best.word.toUpperCase()} (+${best.points})` : '—'}</b></p>
        <div class="all-words">${allWords.map((f) => `<span>${f.word.toUpperCase()} <i>+${f.points}</i></span>`).join('')}</div>
        <button class="big" id="btn-again">↻ PLAY AGAIN — press R</button>
      </div>`;
    $('btn-again').addEventListener('click', () => window.LETTER.restart());
    return;
  }
  ov.className = '';
  ov.innerHTML = '';
}

export function render(game) {
  // Skip re-rendering when nothing visible changed: rebuilding the tile
  // buttons every animation frame would drop clicks mid-press.
  const sig = [
    game.screen, game.score, Math.ceil(game.timeLeft), game.round, game.combo,
    game.rack.join(''), game.usedTiles.join(''), game.current, game.found.length,
    game.message, game.best ? game.best.word : '',
  ].join('|');
  if (sig === render._lastSig) return;
  render._lastSig = sig;
  $('score').textContent = game.score;
  const t = Math.ceil(game.timeLeft);
  $('time').textContent = t;
  $('time').classList.toggle('low', t <= 10 && game.screen === 'play');
  $('round').textContent = `${game.round}/${game.rounds ? 3 : 3}`;
  $('combo').textContent = game.combo > 1 ? `x${game.combo}` : '–';
  $('combo').classList.toggle('hot', game.combo > 1);
  const bar = $('timebar');
  if (bar) bar.style.width = `${(game.timeLeft / ROUND_SECONDS) * 100}%`;
  renderRack(game);
  renderCurrent(game);
  const msg = $('message');
  msg.textContent = game.message;
  msg.className = game.messageKind === 'bad' ? 'bad' : game.messageKind === 'good' ? 'good' : '';
  renderFound(game);
  renderOverlay(game);
}
