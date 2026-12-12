// Turn-based combat: energy, hand, draw/discard/exhaust piles, enemy intents,
// statuses (Poison, Weak, Vulnerable, Strength, Regen) and card resolution.
// Pure state transitions — main.js renders and animates what happens here.

import { CARD_DEFS, ENEMY_DEFS, cardView } from './cards.js';

export function pickEnemies(run, nodeType) {
  const rng = run.rng, floor = run.floor;
  if (nodeType === 'boss') return ['vacuum'];
  if (nodeType === 'elite') return [rng.pick(['golem', 'witch'])];
  const pool = floor < 3 ? ['pup', 'owl', 'bat']
    : floor < 7 ? ['pup', 'owl', 'fox', 'bat', 'raccoon']
    : ['fox', 'boar', 'raccoon', 'owl'];
  const count = floor < 2 ? 1 : rng.chance(0.45) ? 2 : rng.chance(0.25) ? 3 : 1;
  return Array.from({ length: count }, () => rng.pick(pool));
}

export function startCombat(run, nodeType) {
  const rng = run.rng;
  const scale = 1 + run.floor * 0.06;
  const enemies = pickEnemies(run, nodeType).map((id, i) => {
    const def = ENEMY_DEFS[id];
    const hp = Math.round(rng.int(def.hp[0], def.hp[1]) * (def.boss ? 1 : scale));
    return {
      key: `${id}-${i}`, id, name: def.name, icon: def.icon,
      hp, maxHp: hp, block: 0, poison: run.relics.includes('gem') ? 2 : 0,
      weak: 0, vulnerable: 0, strength: 0, moveIndex: rng.int(0, def.moves.length - 1),
      elite: !!def.elite, boss: !!def.boss,
    };
  });
  const combat = {
    nodeType, enemies, turn: 0,
    energy: 3, maxEnergy: 3,
    block: run.relics.includes('bell') ? 6 : 0,
    strength: run.relics.includes('collar') ? 1 : 0,
    regen: 0, weak: 0, vulnerable: 0,
    drawPile: rng.shuffle(run.deck.map((c) => ({ ...c }))),
    hand: [], discardPile: [], exhaustPile: [],
    log: [], floaters: [], over: false, won: false,
  };
  beginPlayerTurn(run, combat, true);
  return combat;
}

export function enemyIntent(enemy) {
  const def = ENEMY_DEFS[enemy.id];
  const [kind, value] = def.moves[enemy.moveIndex % def.moves.length];
  if (kind === 'attack') {
    let dmg = value + enemy.strength;
    if (enemy.weak > 0) dmg = Math.floor(dmg * 0.75);
    return { kind, value: dmg, icon: '⚔️', label: `Attacks for ${dmg}` };
  }
  if (kind === 'defend') return { kind, value, icon: '🛡️', label: `Gains ${value} Block` };
  if (kind === 'buff') return { kind, value, icon: '💪', label: `Gains ${value} Strength` };
  return { kind, value, icon: '🌀', label: 'Weakens you' };
}

export function drawCards(run, combat, n) {
  for (let i = 0; i < n; i++) {
    if (combat.hand.length >= 10) return;
    if (!combat.drawPile.length) {
      if (!combat.discardPile.length) return;
      combat.drawPile = run.rng.shuffle(combat.discardPile);
      combat.discardPile = [];
      combat.log.push('Discard pile shuffled into draw pile.');
    }
    combat.hand.push(combat.drawPile.pop());
  }
}

export function beginPlayerTurn(run, combat, first = false) {
  combat.turn++;
  run.turns++;
  combat.energy = combat.maxEnergy + (first && run.relics.includes('mouse') ? 1 : 0);
  if (!first) combat.block = 0;
  drawCards(run, combat, 5 + (first && run.relics.includes('feather') ? 1 : 0));
}

function damageEnemy(run, combat, enemy, base) {
  if (enemy.dead) return 0;
  let dmg = base + combat.strength;
  if (combat.weak > 0) dmg = Math.floor(dmg * 0.75);
  if (enemy.vulnerable > 0) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(enemy.block, dmg);
  enemy.block -= blocked;
  const dealt = dmg - blocked;
  enemy.hp = Math.max(0, enemy.hp - dealt);
  combat.floaters.push({ target: enemy.key, text: blocked && !dealt ? 'Blocked' : `-${dealt}`, kind: 'damage' });
  if (enemy.hp <= 0 && !enemy.dead) {
    enemy.dead = true; enemy.hp = 0; run.kills++;
    combat.log.push(`${enemy.name} is defeated!`);
  }
  return dealt;
}

export function canPlay(combat, card) {
  const view = cardView(card);
  return !combat.over && !view.fx.unplayable && view.cost <= combat.energy;
}

// Returns true when the card was played. targetKey names an enemy for
// single-target cards; area and self cards ignore it.
export function playCard(run, combat, uid, targetKey) {
  const index = combat.hand.findIndex((c) => c.uid === uid);
  if (index < 0) return false;
  const card = combat.hand[index];
  const view = cardView(card);
  if (!canPlay(combat, card)) return false;
  const alive = combat.enemies.filter((e) => !e.dead);
  const target = targetKey ? alive.find((e) => e.key === targetKey) : alive[0];
  if (view.target === 'enemy' && !target) return false;

  combat.energy -= view.cost;
  combat.hand.splice(index, 1);
  const fx = view.fx;
  combat.log.push(`You play ${view.name}${view.upgraded ? '+' : ''}.`);

  if (fx.damage) for (let h = 0; h < (fx.hits || 1); h++) damageEnemy(run, combat, target, fx.damage);
  if (fx.damageAll) for (const e of [...alive]) damageEnemy(run, combat, e, fx.damageAll);
  if (fx.poison && target && !target.dead) target.poison += fx.poison;
  if (fx.vulnerable && target && !target.dead) target.vulnerable += fx.vulnerable;
  if (fx.weakAll) for (const e of alive) e.weak += fx.weakAll;
  if (fx.vulnerableAll) for (const e of alive) e.vulnerable += fx.vulnerableAll;
  if (fx.block) combat.block += fx.block;
  if (fx.doubleBlock) combat.block *= 2;
  if (fx.strength) combat.strength += fx.strength;
  if (fx.regen) combat.regen += fx.regen;
  if (fx.energy) combat.energy += fx.energy;
  if (fx.heal) {
    const healed = Math.min(run.maxHp - run.hp, fx.heal);
    run.hp += healed;
    combat.floaters.push({ target: 'player', text: `+${healed} HP`, kind: 'heal' });
  }
  if (fx.draw) drawCards(run, combat, fx.draw);

  (fx.exhaust || view.kind === 'power' ? combat.exhaustPile : combat.discardPile).push(card);
  checkCombatEnd(run, combat);
  return true;
}

export function endPlayerTurn(run, combat) {
  if (combat.over) return;
  if (combat.weak > 0) combat.weak--;
  if (combat.vulnerable > 0) combat.vulnerable--;
  // End-of-turn effects: regen heals, fleas bite, hand discards.
  if (combat.regen) run.hp = Math.min(run.maxHp, run.hp + combat.regen);
  const fleas = combat.hand.filter((c) => c.id === 'curseFlea').length;
  if (fleas) { run.hp -= fleas; combat.log.push(`Fleas bite for ${fleas}.`); }
  combat.discardPile.push(...combat.hand);
  combat.hand = [];

  for (const enemy of combat.enemies) {
    if (enemy.dead) continue;
    if (enemy.poison > 0) {
      enemy.hp -= enemy.poison;
      combat.floaters.push({ target: enemy.key, text: `☠️ ${enemy.poison}`, kind: 'poison' });
      enemy.poison = Math.max(0, enemy.poison - 1);
      if (enemy.hp <= 0) { enemy.dead = true; enemy.hp = 0; run.kills++; combat.log.push(`${enemy.name} succumbs to poison.`); continue; }
    }
    enemy.block = 0;
    const intent = enemyIntent(enemy);
    if (intent.kind === 'attack') {
      let dmg = intent.value;
      if (combat.vulnerable > 0) dmg = Math.floor(dmg * 1.5);
      const blocked = Math.min(combat.block, dmg);
      combat.block -= blocked;
      const dealt = dmg - blocked;
      run.hp -= dealt;
      combat.floaters.push({ target: 'player', text: dealt ? `-${dealt}` : 'Blocked', kind: 'damage' });
      combat.log.push(`${enemy.name} hits you for ${dealt}${blocked ? ` (${blocked} blocked)` : ''}.`);
    } else if (intent.kind === 'defend') {
      enemy.block += intent.value;
      combat.log.push(`${enemy.name} braces behind ${intent.value} Block.`);
    } else if (intent.kind === 'buff') {
      enemy.strength += intent.value;
      combat.log.push(`${enemy.name} grows stronger (+${intent.value} Strength).`);
    } else {
      combat.weak += intent.value;
      combat.log.push(`${enemy.name} weakens you.`);
    }
    enemy.moveIndex++;
    if (enemy.weak > 0) enemy.weak--;
    if (enemy.vulnerable > 0) enemy.vulnerable--;
    if (run.hp <= 0) break;
  }
  checkCombatEnd(run, combat);
  if (!combat.over) beginPlayerTurn(run, combat);
}

export function checkCombatEnd(run, combat) {
  if (run.hp <= 0) { run.hp = 0; combat.over = true; combat.won = false; return; }
  if (combat.enemies.every((e) => e.dead)) { combat.over = true; combat.won = true; }
}

export function combatRewards(run, combat) {
  const rng = run.rng;
  let gold = combat.nodeType === 'boss' ? 0
    : combat.nodeType === 'elite' ? rng.int(35, 55) : rng.int(14, 28);
  if (run.relics.includes('boot')) gold = Math.round(gold * 1.25);
  const pool = Object.keys(CARD_DEFS).filter((id) => !['starter', 'curse'].includes(CARD_DEFS[id].rarity));
  const weighted = [];
  for (const id of pool) {
    const r = CARD_DEFS[id].rarity;
    const w = r === 'common' ? 6 : r === 'uncommon' ? 3 : 1;
    for (let i = 0; i < w; i++) weighted.push(id);
  }
  const choices = [];
  while (choices.length < 3) {
    const id = rng.pick(weighted);
    if (!choices.includes(id)) choices.push(id);
  }
  return { gold, choices };
}
