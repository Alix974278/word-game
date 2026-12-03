// The screenshot scenes behind ?shot=start|play|end. Each one plays the real
// rules forward from a fresh game for a fixed amount of simulated time,
// steered by a simple autopilot (longest findable word first), so the frame
// is what a short game really looks like and the same seed always gives the
// same frame.
import { findableWords } from './random.js';
import { ROUNDS, ROUND_SECONDS } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY } from './game.js';

/** Spell `word` through the rack by tile index, then submit. */
function playWord(game, word) {
  for (const ch of word.toUpperCase()) {
    for (let i = 0; i < game.rack.length; i += 1) {
      if (!game.usedTiles[i] && game.rack[i] === ch) { game.addLetter(i); break; }
    }
  }
  return game.submit();
}

/** The autopilot: longest findable words first, a breath of simulated time
 *  between them so combos chain like a fast player. */
function autopilot(game, count, gap = 2.5) {
  const words = findableWords(game.rack)
    .sort((a, b) => b.length - a.length || a.localeCompare(b));
  let played = 0;
  for (const w of words) {
    if (played >= count) break;
    if (game.screen !== SCREEN_PLAY) break;
    const res = playWord(game, w);
    if (res.ok) {
      played += 1;
      game.step(gap);
    }
  }
  return played;
}

/**
 * Set `game` to the named scene (start, play or end; any other name is start)
 * and return the screen to draw over it.
 */
export function stageShot(name, game) {
  game.reset();
  if (name !== 'play' && name !== 'end') {
    return { screen: game.screen };
  }
  game.start();
  if (name === 'play') {
    autopilot(game, 4);
    game.step(25);
    return { screen: game.screen };
  }
  // end: play every round out, then the results screen.
  for (let round = 1; round <= ROUNDS; round += 1) {
    autopilot(game, 5, 2);
    // Run the clock out for this round.
    game.step(ROUND_SECONDS);
    if (game.screen === SCREEN_OVER) break;
  }
  return { screen: game.screen };
}
