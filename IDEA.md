# IDEA.md — Nine Lives Deck

## The game

A roguelike deckbuilder about being a very small cat in a very hostile
house. The whole genre loop is here and legible at a glance: a branching
map of rooms that ends in a boss, a hand of cards fanned over an energy
counter, draw and discard piles, and enemies whose next move is printed
above their heads so every turn is a small planning puzzle — block the
14-damage hit, or spend the energy finishing the poisoned fox first?

## Design

- **12-floor branching map**, regenerated every run from a seed: battles,
  💀 elites (relic drops), 🛒 shops, 🔥 rest sites, 🎁 treasure, ❓ mystery
  events, and THE VACUUM waiting on floor 12. Every room is reachable by
  construction; glowing nodes are the legal next step.
- **24 cards, all data-driven**: attacks, skills, powers and a Fleas! curse,
  each with an upgraded (+) form. Effects compose — damage (single, area,
  multi-hit), Block, Poison, Weak, Vulnerable, Strength, Regen, draw,
  energy, heal, exhaust — so drafts create real archetypes (poison stacking,
  block-doubling Mirror Paw, strength scaling Triple Scratch).
- **Readable intents**: enemies cycle authored move lists and telegraph
  attack/defend/buff/debuff with exact numbers, adjusted live by Weak and
  Strength. Statuses tick down honestly; poison kills through Block.
- **Run economy**: gold, a shop (cards, heal, potion, card removal), rest
  sites (heal or upgrade), events with risk/reward choices, 8 relics that
  bend the rules, a tuna potion, score and a persistent best.
- **Feel**: cards fan, tilt and lift on hover; damage numbers float; HP bars
  drain; synthesized WebAudio clicks, hits and victory arpeggios. No assets,
  no network, no library — emoji sprites and CSS only.
- **Honest screenshots**: `?shot=cover|map|reward|title&seed=N` builds real
  seeded states through the real rules (a mid-fight hand with statuses, a
  walked map, an elite reward draft).

## Structure

`game/src/cards.js` is the content (cards, relics, enemies as data);
`world.js` the seeded RNG, map generation and run state; `combat.js` pure
turn-based combat transitions; `render.js` every screen as HTML; `main.js`
the controller — clicks, keys, sound, screenshot scenes. `main.ts` hands
`game/` and `screenshots/` to `/output` with the kit's dossier builder.
