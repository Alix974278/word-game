// Letter Rush — game logic, no DOM here. Pure state + rules so the same
// code drives live play (via requestAnimationFrame) and the deterministic
// screenshot scenes (via direct step calls).
import { WORDS, basePoints } from './dictionary.js';
import { dealRack, fitsRack, mulberry32 } from './random.js';
import {
  ROUND_SECONDS, ROUNDS, RACK_SIZE, MIN_WORD,
  COMBO_WINDOW_SECONDS, COMBO_STEP, LADDER_BONUS,
} from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSE = 'pause';
export const SCREEN_OVER = 'over';

export const REJECT_TOO_SHORT = 'too-short';
export const REJECT_NOT_WORD = 'not-word';
export const REJECT_NOT_IN_RACK = 'not-in-rack';
export const REJECT_DUPLICATE = 'duplicate';

/** True when `next` chains off `prev` by exactly one letter: same length with
 *  one letter different, or one letter longer with `prev` as a prefix. */
export function isLadder(prev, next) {
  if (!prev) return false;
  if (next.length === prev.length) {
    let diff = 0;
    for (let i = 0; i < prev.length; i += 1) if (prev[i] !== next[i]) diff += 1;
    return diff === 1;
  }
  if (next.length === prev.length + 1) return next.startsWith(prev);
  return false;
}

export class Game {
  constructor(seed = 1) {
    this.seed = seed;
    this.reset();
  }

  reset() {
    this.rng = mulberry32(this.seed);
    this.screen = SCREEN_TITLE;
    this.round = 1;
    this.score = 0;
    this.roundScore = 0;
    this.timeLeft = ROUND_SECONDS;
    this.rack = dealRack(this.rng);
    this.usedTiles = new Array(RACK_SIZE).fill(false);
    this.current = '';
    this.found = []; // { word, points, ladder } in acceptance order
    this.foundSet = new Set();
    this.best = null; // { word, points }
    this.combo = 0;
    this.lastAcceptAt = -Infinity;
    this.elapsed = 0;
    this.message = '';
    this.messageKind = '';
    this.rounds = []; // completed round summaries
  }

  start() {
    this.reset();
    this.screen = SCREEN_PLAY;
  }

  startRound() {
    this.rack = dealRack(this.rng);
    this.usedTiles = new Array(RACK_SIZE).fill(false);
    this.current = '';
    this.timeLeft = ROUND_SECONDS;
    this.roundScore = 0;
    this.found = [];
    this.foundSet = new Set();
    this.best = null;
    this.combo = 0;
    this.lastAcceptAt = -Infinity;
    this.elapsed = 0;
    this.screen = SCREEN_PLAY;
  }

  /** Advance the clock by dt seconds (real play calls this from rAF). */
  step(dt) {
    if (this.screen !== SCREEN_PLAY) return;
    this.elapsed += dt;
    this.timeLeft = Math.max(0, this.timeLeft - dt);
    if (this.timeLeft <= 0) this.endRound();
  }

  endRound() {
    this.rounds.push({
      round: this.round,
      score: this.roundScore,
      words: this.found.slice(),
      best: this.best,
    });
    if (this.round >= ROUNDS) {
      this.screen = SCREEN_OVER;
    } else {
      this.round += 1;
      this.startRound();
    }
  }

  /** Add one rack letter to the word being spelled. Returns false when the
   *  tile is already used or the word is already at rack length. */
  addLetter(index) {
    if (this.screen !== SCREEN_PLAY) return false;
    if (index < 0 || index >= RACK_SIZE || this.usedTiles[index]) return false;
    if (this.current.length >= RACK_SIZE) return false;
    this.usedTiles[index] = true;
    this.current += this.rack[index];
    this.message = '';
    return true;
  }

  removeLast() {
    if (this.screen !== SCREEN_PLAY) return false;
    if (!this.current) return false;
    const letter = this.current[this.current.length - 1];
    // Free the last-used tile holding that letter.
    for (let i = this.usedTiles.length - 1; i >= 0; i -= 1) {
      if (this.usedTiles[i] && this.rack[i] === letter) { this.usedTiles[i] = false; break; }
    }
    this.current = this.current.slice(0, -1);
    return true;
  }

  clearCurrent() {
    if (this.screen !== SCREEN_PLAY) return false;
    this.current = '';
    this.usedTiles.fill(false);
    this.message = '';
    return true;
  }

  /** Submit the current word. Returns { ok, points, reason } and updates score. */
  submit() {
    if (this.screen !== SCREEN_PLAY) return { ok: false, reason: 'not-playing' };
    const word = this.current.toLowerCase();
    const fail = (reason, text) => {
      this.clearCurrent();
      this.message = text;
      this.messageKind = 'bad';
      return { ok: false, reason };
    };
    if (word.length < MIN_WORD) return fail(REJECT_TOO_SHORT, `Too short — words need ${MIN_WORD}+ letters`);
    if (!fitsRack(word, this.rack)) return fail(REJECT_NOT_IN_RACK, 'Those letters are not on the rack');
    if (!WORDS.has(word)) return fail(REJECT_NOT_WORD, `"${word.toUpperCase()}" is not in the word list`);
    if (this.foundSet.has(word)) return fail(REJECT_DUPLICATE, `"${word.toUpperCase()}" already found this round`);

    const prev = this.found.length ? this.found[this.found.length - 1].word : null;
    const ladder = isLadder(prev, word);
    // Combo: each accepted word within the window of the previous one.
    if (this.elapsed - this.lastAcceptAt <= COMBO_WINDOW_SECONDS) this.combo += 1;
    else this.combo = 1;
    this.lastAcceptAt = this.elapsed;
    const comboBonus = (this.combo - 1) * COMBO_STEP;
    const points = basePoints(word.length) + comboBonus + (ladder ? LADDER_BONUS : 0);

    this.found.push({ word, points, ladder });
    this.foundSet.add(word);
    if (!this.best || points > this.best.points) this.best = { word, points };
    this.score += points;
    this.roundScore += points;
    const bits = [`+${points}`];
    if (ladder) bits.push('LADDER');
    if (this.combo > 1) bits.push(`COMBO x${this.combo}`);
    this.clearCurrent();
    this.message = `${word.toUpperCase()} ${bits.join(' · ')}`;
    this.messageKind = 'good';
    return { ok: true, points, ladder, combo: this.combo };
  }

  pause() { if (this.screen === SCREEN_PLAY) this.screen = SCREEN_PAUSE; }
  resume() { if (this.screen === SCREEN_PAUSE) this.screen = SCREEN_PLAY; }

  /** Snapshot for the HUD / capture tool. */
  state() {
    return {
      screen: this.screen,
      round: this.round,
      rounds: ROUNDS,
      score: this.score,
      roundScore: this.roundScore,
      timeLeft: Math.ceil(this.timeLeft),
      rack: this.rack.slice(),
      usedTiles: this.usedTiles.slice(),
      current: this.current,
      found: this.found.map((f) => ({ ...f })),
      best: this.best ? { ...this.best } : null,
      combo: this.combo,
      message: this.message,
      messageKind: this.messageKind,
      roundsSummary: this.rounds.map((r) => ({ round: r.round, score: r.score, words: r.words.length, best: r.best })),
    };
  }
}
