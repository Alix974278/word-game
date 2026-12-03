// Seeded randomness (mulberry32) so a seed always deals the same racks,
// and rack dealing that guarantees a playable rack.
import { WORDS } from './dictionary.js';
import { RACK_SIZE } from './config.js';

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const VOWELS = ['A', 'A', 'E', 'E', 'E', 'I', 'I', 'O', 'O', 'U'];
const CONSONANTS = [
  'T', 'T', 'T', 'N', 'N', 'N', 'S', 'S', 'S', 'R', 'R', 'R', 'H', 'H', 'L', 'L',
  'D', 'D', 'C', 'C', 'M', 'M', 'F', 'F', 'P', 'P', 'G', 'G', 'W', 'W', 'Y', 'Y',
  'B', 'B', 'V', 'K', 'J', 'X', 'Q', 'Z',
];

/** Can `word` be spelled from the rack's letters, each tile used at most once? */
export function fitsRack(word, rack) {
  const pool = rack.slice();
  for (const ch of word.toUpperCase()) {
    const i = pool.indexOf(ch);
    if (i < 0) return false;
    pool.splice(i, 1);
  }
  return true;
}

/** All dictionary words a rack can spell (3 letters or more). */
export function findableWords(rack) {
  const out = [];
  for (const w of WORDS) {
    if (w.length >= 3 && fitsRack(w, rack)) out.push(w);
  }
  return out;
}

/** Deal one rack: 3 vowels + 6 consonants, reshuffled until at least 8
 *  dictionary words are findable, so no round is a dead end. */
export function dealRack(rng) {
  for (let attempt = 0; attempt < 200; attempt += 1) {
    const rack = [];
    for (let i = 0; i < 3; i += 1) rack.push(VOWELS[Math.floor(rng() * VOWELS.length)]);
    for (let i = 0; i < RACK_SIZE - 3; i += 1) rack.push(CONSONANTS[Math.floor(rng() * CONSONANTS.length)]);
    // Fisher-Yates shuffle with the same rng.
    for (let i = rack.length - 1; i > 0; i -= 1) {
      const j = Math.floor(rng() * (i + 1));
      [rack[i], rack[j]] = [rack[j], rack[i]];
    }
    if (findableWords(rack).length >= 8) return rack;
  }
  // Fallback rack (known playable) if the rng is unkind.
  return ['S', 'T', 'A', 'R', 'E', 'L', 'O', 'N', 'D'];
}
