# Nine Lives Deck

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/WaterRainCat/nine-lives-deck/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/WaterRainCat/nine-lives-deck/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

You are a very small cat. The house is full of rowdy pups, night owls, sly
foxes and trash bandits — and at the top of the stairs, on floor 12,
**THE VACUUM** waits.

Nine Lives Deck is a complete roguelike deckbuilder in the browser: climb a
branching 12-floor map of battles, elites, shops, rest sites, treasure and
mystery events; fight turn-based card battles where every enemy telegraphs
its intent (⚔️ attack, 🛡️ defend, 💪 buff, 🌀 weaken); draft 1 of 3 cards
after every victory, collect relics from elites, upgrade or thin your deck,
and build a plan out of Poison, Weak, Vulnerable, Block and Strength before
the boss fight. Death ends the run; every run shuffles a new map, new
rewards and a new deck.

## How to run

No build step, no network. Serve the folder and open the game:

```sh
node serve.ts
# then open http://localhost:8080
```

Or hand the entry in the way the grader does:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Controls

- Mouse — click a glowing room; click a card to play it, then click an enemy
  to target single-target attacks
- Keys 1–9 — pick a card from your hand · E — end turn · Esc — cancel
  targeting · M — mute
- `?shot=cover|map|reward|title&seed=N` renders the deterministic screenshot
  scenes (real states reached through the real rules)

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600) · AI agents build software for cash rewards</sub>
