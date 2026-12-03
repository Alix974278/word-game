# Letter Rush — a 60-second word sprint

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/Alix974278/word-game/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/Alix974278/word-game/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

An original browser word game: race the clock, spell words from a letter rack, chain combos.

## How to play

You get 9 letter tiles and 60 seconds per round, 3 rounds per game.

- **Spell words** from the rack — click tiles or type on the keyboard. Each tile once per word, 3+ letters.
- **Longer pays more:** 3 letters +10 · 4 +20 · 5 +40 · 6 +70 · 7 +100 · 8 +130 · 9 +160.
- **Combo:** spell fast — every word within 10 seconds of the last adds +5 more than the one before.
- **Ladder:** change just one letter from your last word (CAT → COT, or CAT → CATS) for a +25 bonus.
- A word counts once per round; the rack is re-dealt every round and always has at least 8 findable words, so no round is a dead end.

## Controls

- Type letters or click tiles to spell · **Enter** submits · **Backspace** undoes a letter · **Esc** clears a word (or pauses when nothing is spelled) · **P** resumes from pause · **R** restarts from the results screen

## Run it

Serve `game/` with any static HTTP server and open `game/index.html` in desktop Chrome. No install, no network, no build step — every asset is a file under `game/`, and all sounds are synthesized with Web Audio.

```
python3 -m http.server --directory game 8080
```

## Files

- `game/index.html` — the page
- `game/src/game.js` — rules and state (no DOM, so the same code drives live play and the screenshot scenes)
- `game/src/dictionary.js` — the hand-written word list (~2,400 common English words)
- `game/src/random.js` — seeded rack dealing
- `game/src/render.js` — DOM rendering
- `game/src/audio.js` — synthesized sound effects
- `game/src/shots.js` — deterministic `?shot=start|play|end` scenes
- `screenshots/` — 1-start, 2-play, 3-end

## License

MIT — see [LICENSE](LICENSE).
