// Card, relic and enemy definitions for Nine Lives Deck.
// Every card is data: cost, kind, rarity, icon, rules text and an effect
// descriptor that combat.js interprets, so new cards need no new code paths.

export const CARD_DEFS = {
  scratch:    { name: 'Scratch', cost: 1, kind: 'attack', rarity: 'starter', icon: '🐾', target: 'enemy',
                text: 'Deal 6 damage.', fx: { damage: 6 }, up: { damage: 9, text: 'Deal 9 damage.' } },
  guard:      { name: 'Guard', cost: 1, kind: 'skill', rarity: 'starter', icon: '🛡️', target: 'self',
                text: 'Gain 5 Block.', fx: { block: 5 }, up: { block: 8, text: 'Gain 8 Block.' } },
  pounce:     { name: 'Pounce', cost: 2, kind: 'attack', rarity: 'common', icon: '💨', target: 'enemy',
                text: 'Deal 12 damage. Draw 1 card.', fx: { damage: 12, draw: 1 }, up: { damage: 16, text: 'Deal 16 damage. Draw 1 card.' } },
  hairball:   { name: 'Hairball', cost: 1, kind: 'attack', rarity: 'common', icon: '🟤', target: 'enemy',
                text: 'Deal 4 damage. Apply 3 Poison.', fx: { damage: 4, poison: 3 }, up: { damage: 6, poison: 5, text: 'Deal 6 damage. Apply 5 Poison.' } },
  nap:        { name: 'Cat Nap', cost: 1, kind: 'skill', rarity: 'common', icon: '😴', target: 'self',
                text: 'Gain 7 Block. Heal 2 HP.', fx: { block: 7, heal: 2 }, up: { block: 10, heal: 4, text: 'Gain 10 Block. Heal 4 HP.' } },
  zoomies:    { name: 'Zoomies', cost: 0, kind: 'skill', rarity: 'common', icon: '⚡', target: 'self',
                text: 'Draw 2 cards. Exhaust.', fx: { draw: 2, exhaust: true }, up: { draw: 3, text: 'Draw 3 cards. Exhaust.' } },
  hiss:       { name: 'Hiss', cost: 1, kind: 'skill', rarity: 'common', icon: '😾', target: 'all',
                text: 'Apply 2 Weak to ALL enemies.', fx: { weakAll: 2 }, up: { weakAll: 3, text: 'Apply 3 Weak to ALL enemies.' } },
  clawStorm:  { name: 'Claw Storm', cost: 2, kind: 'attack', rarity: 'uncommon', icon: '🌪️', target: 'all',
                text: 'Deal 8 damage to ALL enemies.', fx: { damageAll: 8 }, up: { damageAll: 11, text: 'Deal 11 damage to ALL enemies.' } },
  yarnTrap:   { name: 'Yarn Trap', cost: 1, kind: 'skill', rarity: 'common', icon: '🧶', target: 'enemy',
                text: 'Apply 2 Vulnerable.', fx: { vulnerable: 2 }, up: { vulnerable: 3, text: 'Apply 3 Vulnerable.' } },
  milk:       { name: 'Warm Milk', cost: 1, kind: 'skill', rarity: 'uncommon', icon: '🥛', target: 'self',
                text: 'Heal 6 HP. Exhaust.', fx: { heal: 6, exhaust: true }, up: { heal: 10, text: 'Heal 10 HP. Exhaust.' } },
  sharpClaws: { name: 'Sharpen Claws', cost: 1, kind: 'power', rarity: 'uncommon', icon: '🗡️', target: 'self',
                text: 'Gain 2 Strength.', fx: { strength: 2 }, up: { strength: 3, text: 'Gain 3 Strength.' } },
  nineLives:  { name: 'Nine Lives', cost: 2, kind: 'power', rarity: 'rare', icon: '✨', target: 'self',
                text: 'Gain 12 Block. Gain 1 Strength. Draw 2.', fx: { block: 12, strength: 1, draw: 2 }, up: { block: 16, strength: 2, text: 'Gain 16 Block. Gain 2 Strength. Draw 2.' } },
  bellyFlop:  { name: 'Belly Flop', cost: 2, kind: 'attack', rarity: 'uncommon', icon: '🛋️', target: 'enemy',
                text: 'Deal 10 damage. Gain 6 Block.', fx: { damage: 10, block: 6 }, up: { damage: 14, block: 8, text: 'Deal 14 damage. Gain 8 Block.' } },
  fishSnack:  { name: 'Fish Snack', cost: 0, kind: 'skill', rarity: 'common', icon: '🐟', target: 'self',
                text: 'Gain 1 Energy. Exhaust.', fx: { energy: 1, exhaust: true }, up: { energy: 2, text: 'Gain 2 Energy. Exhaust.' } },
  shadowStep: { name: 'Shadow Step', cost: 1, kind: 'skill', rarity: 'uncommon', icon: '🌙', target: 'self',
                text: 'Gain 9 Block. Draw 1 card.', fx: { block: 9, draw: 1 }, up: { block: 13, text: 'Gain 13 Block. Draw 1 card.' } },
  venomBite:  { name: 'Venom Bite', cost: 1, kind: 'attack', rarity: 'uncommon', icon: '🦷', target: 'enemy',
                text: 'Deal 5 damage. Apply 5 Poison.', fx: { damage: 5, poison: 5 }, up: { damage: 7, poison: 8, text: 'Deal 7 damage. Apply 8 Poison.' } },
  tripleScratch: { name: 'Triple Scratch', cost: 2, kind: 'attack', rarity: 'uncommon', icon: '✂️', target: 'enemy',
                text: 'Deal 4 damage 3 times.', fx: { damage: 4, hits: 3 }, up: { damage: 5, text: 'Deal 5 damage 3 times.' } },
  cardboard:  { name: 'Cardboard Fort', cost: 2, kind: 'skill', rarity: 'uncommon', icon: '📦', target: 'self',
                text: 'Gain 16 Block.', fx: { block: 16 }, up: { block: 22, text: 'Gain 22 Block.' } },
  moonHowl:   { name: 'Moon Howl', cost: 2, kind: 'skill', rarity: 'rare', icon: '🌕', target: 'all',
                text: 'Apply 3 Weak and 3 Vulnerable to ALL.', fx: { weakAll: 3, vulnerableAll: 3 }, up: { weakAll: 4, vulnerableAll: 4, text: 'Apply 4 Weak and 4 Vulnerable to ALL.' } },
  royalFeast: { name: 'Royal Feast', cost: 3, kind: 'attack', rarity: 'rare', icon: '👑', target: 'all',
                text: 'Deal 18 damage to ALL. Heal 4 HP.', fx: { damageAll: 18, heal: 4 }, up: { damageAll: 24, heal: 6, text: 'Deal 24 damage to ALL. Heal 6 HP.' } },
  sneak:      { name: 'Sneak', cost: 0, kind: 'attack', rarity: 'common', icon: '👀', target: 'enemy',
                text: 'Deal 3 damage. Draw 1 card.', fx: { damage: 3, draw: 1 }, up: { damage: 5, text: 'Deal 5 damage. Draw 1 card.' } },
  purr:       { name: 'Healing Purr', cost: 1, kind: 'power', rarity: 'uncommon', icon: '💗', target: 'self',
                text: 'At end of turn, heal 2 HP.', fx: { regen: 2 }, up: { regen: 3, text: 'At end of turn, heal 3 HP.' } },
  mirrorPaw:  { name: 'Mirror Paw', cost: 1, kind: 'skill', rarity: 'rare', icon: '🪞', target: 'self',
                text: 'Double your Block. Draw 1.', fx: { doubleBlock: true, draw: 1 }, up: { draw: 2, text: 'Double your Block. Draw 2.' } },
  curseFlea:  { name: 'Fleas!', cost: 1, kind: 'curse', rarity: 'curse', icon: '🪲', target: 'self',
                text: 'Unplayable. Lose 1 HP at end of turn.', fx: { unplayable: true } },
};

export const RELIC_DEFS = {
  bell:      { name: 'Lucky Bell', icon: '🔔', text: 'Start each combat with 6 Block.' },
  tuna:      { name: 'Tuna Tin', icon: '🥫', text: 'Heal 3 HP after each combat.' },
  feather:   { name: 'Feather Wand', icon: '🪶', text: 'Draw 1 extra card on turn 1.' },
  collar:    { name: 'Spiked Collar', icon: '⛓️', text: 'Start each combat with 1 Strength.' },
  cushion:   { name: 'Velvet Cushion', icon: '🛏️', text: '+10 Max HP. Heal 10 now.' },
  mouse:     { name: 'Clockwork Mouse', icon: '🐭', text: 'Gain 1 Energy on turn 1.' },
  gem:       { name: 'Moon Gem', icon: '💎', text: 'Enemies start with 2 Poison.' },
  boot:      { name: 'Tiny Boots', icon: '🥾', text: 'Gain 25% more gold.' },
};

export const ENEMY_DEFS = {
  pup:     { name: 'Rowdy Pup', icon: '🐶', hp: [28, 36], moves: [['attack', 7], ['attack', 9], ['buff', 2]] },
  owl:     { name: 'Night Owl', icon: '🦉', hp: [24, 32], moves: [['attack', 8], ['debuff', 1], ['attack', 11]] },
  fox:     { name: 'Sly Fox', icon: '🦊', hp: [32, 42], moves: [['attack', 10], ['defend', 8], ['attack', 13]] },
  boar:    { name: 'Bramble Boar', icon: '🐗', hp: [44, 56], moves: [['attack', 12], ['attack', 8], ['buff', 3]] },
  bat:     { name: 'Cave Bat', icon: '🦇', hp: [20, 26], moves: [['attack', 6], ['attack', 6], ['debuff', 1]] },
  raccoon: { name: 'Trash Bandit', icon: '🦝', hp: [36, 46], moves: [['attack', 9], ['defend', 10], ['attack', 14]] },
  golem:   { name: 'Garden Golem', icon: '🗿', hp: [70, 84], moves: [['defend', 14], ['attack', 16], ['attack', 11], ['buff', 2]], elite: true },
  witch:   { name: 'Broom Witch', icon: '🧙', hp: [62, 76], moves: [['debuff', 2], ['attack', 15], ['attack', 10], ['defend', 12]], elite: true },
  vacuum:  { name: 'THE VACUUM', icon: '🌪️', hp: [150, 150], moves: [['attack', 14], ['debuff', 1], ['attack', 20], ['defend', 16], ['attack', 11]], boss: true },
};

export function cardView(card) {
  const def = CARD_DEFS[card.id];
  const fx = card.upgraded && def.up ? { ...def.fx, ...def.up } : def.fx;
  const text = card.upgraded && def.up?.text ? def.up.text : def.text;
  return { ...def, fx, text, upgraded: !!card.upgraded, uid: card.uid };
}

export function starterDeck() {
  return ['scratch', 'scratch', 'scratch', 'scratch', 'guard', 'guard', 'guard', 'guard', 'pounce', 'zoomies'];
}
