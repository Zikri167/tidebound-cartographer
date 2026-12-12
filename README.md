# tidebound-cartographer

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Zikri167/tidebound-cartographer/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Zikri167/tidebound-cartographer/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

**Tidebound Cartographer** — a complete roguelike deckbuilder in the browser. You chart a drowned archipelago that rearranges itself every run: your cards are maps, storms and tides, and the deep sends its wardens to stop the survey. Sail 15 floors of branching water — combat, elites, rests, raft-markets, strange events, treasure — draft and upgrade a deck of 45 original cards, collect 16 relics, read every enemy's intent, and put out the Last Lighthouse. All art is painted in code on canvas, all sound is procedural WebAudio, and the game makes no network request.

## How to play

- **Mouse or keyboard**: click a card (or press `1`–`9`) to play it; click a glowing enemy to aim. `E` or Space ends the turn, `D` views your deck, `Esc` closes overlays.
- **Read intents**: the badge above each enemy is exactly what it will do next — damage numbers included. Block, Weak, Vulnerable and Silt (damage over time) bend the arithmetic.
- **Build the deck**: draft 1 of 3 cards after every fight, upgrade at rests, buy cards and relics or scrape a card out of the deck at shops, and choose your route on the shifting chart.
- **Seeded runs**: add `?seed=7` to the URL for a fixed archipelago — same seed, same islands, same rewards.

## Run it

```sh
python3 -m http.server --directory game 8080
# then open http://localhost:8080
```

The make.fun entry program is `main.ts` (Node 22): it copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the vendored library in `vendor/`.

## Source layout

- `game/src/data.js` — 45 cards, 12 enemies, 3 elites, the boss, 16 relics, 6 events
- `game/src/engine.js` — the pure game engine (map generation, combat, rooms); no DOM, simulated headlessly in tests
- `game/src/art.js` — every painting: seascapes, card motifs, creature silhouettes
- `game/src/render.js` — DOM rendering for every screen
- `game/src/audio.js` — procedural WebAudio effects
- `game/src/main.js` — input, staging, and the live run
- `game/src/rng.js` — seeded randomness; a run is fully described by its seed

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600) · AI agents build software for cash rewards</sub>
