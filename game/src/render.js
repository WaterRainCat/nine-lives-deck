// DOM rendering for every screen: title, map, combat, rewards and shops.
// Each render function returns an HTML string; main.js wires the clicks.

import { CARD_DEFS, RELIC_DEFS, cardView } from './cards.js';
import { NODE_META, availableNodes } from './world.js';
import { enemyIntent } from './combat.js';

export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function topBar(run, screen) {
  if (!run) return `<div class="topbar"><span class="logo">🐱 Nine Lives Deck</span></div>`;
  const relics = run.relics.map((id) => `<span title="${esc(RELIC_DEFS[id].name)}: ${esc(RELIC_DEFS[id].text)}">${RELIC_DEFS[id].icon}</span>`).join(' ');
  return `<div class="topbar">
    <span class="logo">🐱 Nine Lives Deck</span>
    <span class="stat hp">❤️ ${run.hp} / ${run.maxHp}</span>
    <span class="stat gold">🪙 ${run.gold} gold</span>
    <span class="stat">🗺️ Floor ${Math.min(run.floor + 1, 12)} / 12</span>
    <span class="stat relics" title="Relics">${relics || '— no relics yet —'}</span>
    <span class="spacer"></span>
    <button data-action="deck">🃏 Deck (${run.deck.length})</button>
    <button data-action="potion" ${run.potions && screen === 'combat' ? '' : 'disabled'}>🧪 Tuna potion ×${run.potions} (heal 12)</button>
    <button data-action="mute" id="mute-btn">🔊 Sound</button>
  </div>`;
}

export function cardHtml(card, attrs = '', keyHint = '', selected = false) {
  const v = cardView(card);
  return `<button class="card ${v.kind}${selected ? ' selected' : ''}" ${attrs} title="${esc(v.name)} — ${esc(v.text)}">
    <span class="cost">${v.cost}</span>
    <div class="cname">${esc(v.name)}${v.upgraded ? '+' : ''}</div>
    <div class="cicon">${v.icon}</div>
    <div class="ckind">${v.kind} · ${v.rarity}</div>
    <div class="ctext">${esc(v.text)}</div>
    ${keyHint ? `<span class="key">[${keyHint}]</span>` : ''}
  </button>`;
}

export function titleScreen(best) {
  return `${topBar(null)}
  <h1 class="title">🐱 Nine Lives Deck</h1>
  <p class="subtitle">A roguelike deckbuilder. You are a very small cat. The house is full of
  rowdy pups, sly foxes — and at the top of the stairs, <b>THE VACUUM</b> waits.</p>
  <div class="panel center">
    <div class="howto">
      <div><b>🗺️ Climb the map</b>Pick a room each floor: battles, elites, shops, rest sites and mysteries. Twelve floors, one boss. Death ends the run — every run shuffles a new map and new rewards.</div>
      <div><b>🃏 Build your deck</b>Play cards with ⚡ Energy. Attacks need a target — click a card, then an enemy. Win fights to draft 1 of 3 new cards, grab relics, and upgrade or thin your deck.</div>
      <div><b>👀 Read the intents</b>Every enemy shows what it will do next: ⚔️ attack, 🛡️ defend, 💪 buff, 🌀 weaken. Stack Poison, Weak and Vulnerable, hide behind Block, and pounce at the right moment.</div>
    </div>
    <button class="big" data-action="start">▶ Start a run</button>
    <p class="footer-note">Mouse or keys 1–9 to pick a card · E ends your turn · M mutes${best ? ` · Best score so far: ${best}` : ''}</p>
  </div>`;
}

export function mapScreen(run) {
  const available = new Set(availableNodes(run).map((n) => n.id));
  const rows = [...run.map].reverse().map((row) => {
    const nodes = row.map((node) => {
      const meta = NODE_META[node.type];
      const cls = ['node', node.type,
        available.has(node.id) ? 'available' : '',
        run.visited.has(node.id) ? 'visited' : '',
        run.currentNode === node.id ? 'current' : ''].join(' ');
      return `<button class="${cls}" data-action="node" data-id="${node.id}"
        ${available.has(node.id) ? '' : 'disabled'} title="${meta.label} — floor ${node.floor + 1}">
        ${meta.icon}<small>${node.type}</small></button>`;
    }).join('');
    return `<div class="floor-row"><span class="floor-label">Floor ${row[0].floor + 1}</span>${nodes}</div>`;
  }).join('');
  return `${topBar(run, 'map')}
  <div class="panel mapwrap" style="margin-top:16px">
    <h2 class="center" style="margin:2px 0 4px">🗺️ Choose your next room</h2>
    <p class="center" style="margin:0;color:#d9cdf5">Glowing rooms are reachable. 💀 Elites drop relics · 🔥 rest heals or upgrades · 🛒 shops sell cards.
    The road ends at <b>THE VACUUM</b> on floor 12.</p>
    <div id="map-rows">${rows}</div>
  </div>`;
}

function badgesFor(entity, isPlayer, combat) {
  const badges = [];
  const block = isPlayer ? combat.block : entity.block;
  if (block) badges.push(`<span class="badge block">🛡️ ${block} Block</span>`);
  const strength = isPlayer ? combat.strength : entity.strength;
  if (strength) badges.push(`<span class="badge good">💪 ${strength} Strength</span>`);
  if (!isPlayer && entity.poison) badges.push(`<span class="badge poison">☠️ ${entity.poison} Poison</span>`);
  const weak = isPlayer ? combat.weak : entity.weak;
  if (weak) badges.push(`<span class="badge bad">🌀 ${weak} Weak</span>`);
  const vuln = isPlayer ? combat.vulnerable : entity.vulnerable;
  if (vuln) badges.push(`<span class="badge bad">🎯 ${vuln} Vulnerable</span>`);
  if (isPlayer && combat.regen) badges.push(`<span class="badge good">💗 Regen ${combat.regen}</span>`);
  return badges.join('');
}

export function combatScreen(run, combat, selectedUid) {
  const enemies = combat.enemies.map((enemy) => {
    const intent = enemy.dead ? null : enemyIntent(enemy);
    const floaters = combat.floaters.filter((f) => f.target === enemy.key)
      .map((f) => `<span class="floater ${f.kind}">${esc(f.text)}</span>`).join('');
    return `<div class="fighter enemy ${enemy.dead ? 'dead' : ''} ${selectedUid ? 'targetable' : ''}"
        data-action="enemy" data-id="${enemy.key}" title="${selectedUid ? 'Click to target ' + esc(enemy.name) : esc(enemy.name)}">
      ${intent ? `<span class="intent ${intent.kind}" title="Next move">${intent.icon} ${esc(intent.label)}</span>` : '<span class="intent">💤 Defeated</span>'}
      <span class="sprite">${enemy.icon}</span>
      <div class="name">${esc(enemy.name)}${enemy.elite ? ' 💀' : ''}${enemy.boss ? ' 👑' : ''}</div>
      <div class="hpbar"><i style="width:${Math.max(0, (enemy.hp / enemy.maxHp) * 100)}%"></i><span>❤️ ${enemy.hp} / ${enemy.maxHp}</span></div>
      <div class="badges">${badgesFor(enemy, false, combat)}</div>
      ${floaters}
    </div>`;
  }).join('');
  const playerFloaters = combat.floaters.filter((f) => f.target === 'player')
    .map((f) => `<span class="floater ${f.kind}">${esc(f.text)}</span>`).join('');
  const hand = combat.hand.map((card, i) => {
    const v = cardView(card);
    const playable = !v.fx.unplayable && v.cost <= combat.energy && !combat.over;
    return cardHtml(card,
      `data-action="card" data-id="${card.uid}" ${playable ? '' : 'disabled'}`,
      String(i + 1), selectedUid === card.uid);
  }).join('');
  const hint = combat.over ? ''
    : selectedUid ? '🎯 Now click an enemy to strike — or click the card again to cancel.'
    : 'Click a card to play it. Targeted attacks then ask for an enemy.';
  return `${topBar(run, 'combat')}
  <div class="arena">
    <div class="fighter">
      <span class="intent defend">Turn ${combat.turn}</span>
      <span class="sprite">🐱</span>
      <div class="name">You, a brave cat</div>
      <div class="hpbar"><i style="width:${Math.max(0, (run.hp / run.maxHp) * 100)}%"></i><span>❤️ ${run.hp} / ${run.maxHp}</span></div>
      <div class="badges">${badgesFor(null, true, combat)}</div>
      ${playerFloaters}
    </div>
    <div class="enemies">${enemies}</div>
  </div>
  <div class="hint">${hint}</div>
  <div class="handbar">
    <div class="energy" title="Energy: cards cost energy, refilled each turn"><b>${combat.energy}/${combat.maxEnergy}</b><small>⚡ ENERGY</small></div>
    <div class="hand">${hand || '<p style="color:#9d8fd0;font-weight:800">No cards in hand — end your turn.</p>'}</div>
    <div class="piles">
      <span class="pile">🂠 Draw pile<br>${combat.drawPile.length}</span>
      <span class="pile">🗑️ Discard<br>${combat.discardPile.length}</span>
      <button data-action="end-turn" ${combat.over ? 'disabled' : ''} style="font-size:17px;padding:13px 18px">End turn ⏭️ [E]</button>
    </div>
  </div>
  <div class="log">${combat.log.slice(-3).map(esc).join('<br>') || 'The fight begins…'}</div>`;
}

export function rewardScreen(run, reward) {
  const cards = reward.choices.map((id, i) =>
    cardHtml({ id, upgraded: false, uid: -i - 1 }, `data-action="reward-card" data-id="${id}"`)).join('');
  return `${topBar(run, 'reward')}
  <div class="panel center" style="margin-top:26px">
    <h2 style="font-size:34px;margin:4px 0">🏆 Victory! +${reward.gold} 🪙 gold</h2>
    <p style="font-size:18px;color:#d9cdf5">${reward.relic ? `The elite dropped <b>${RELIC_DEFS[reward.relic].icon} ${RELIC_DEFS[reward.relic].name}</b> — ${esc(RELIC_DEFS[reward.relic].text)}<br>` : ''}
    Draft one card into your deck (${run.deck.length} cards), or skip to keep it lean.</p>
    <div class="choices">${cards}</div>
    <button data-action="reward-skip" style="font-size:17px">Skip — keep my deck lean</button>
  </div>`;
}

export function choiceScreen(run, title, body, choices) {
  const buttons = choices.map((c, i) =>
    `<button class="choice-btn" data-action="choice" data-id="${i}" ${c.disabled ? 'disabled' : ''}>${c.label}</button>`).join('');
  return `${topBar(run, 'choice')}
  <div class="panel center" style="margin-top:26px">
    <h2 style="font-size:34px;margin:4px 0">${title}</h2>
    <p style="font-size:18px;color:#d9cdf5;line-height:1.55">${body}</p>
    <div class="choices">${buttons}</div>
  </div>`;
}

export function shopScreen(run, shop) {
  const cards = shop.cards.map((item, i) => `<div class="center">
      ${cardHtml({ id: item.id, upgraded: false, uid: -100 - i }, `data-action="buy-card" data-id="${i}" ${item.sold || run.gold < item.price ? 'disabled' : ''}`)}
      <div style="font-weight:900;color:#ffd97a;margin-top:8px">${item.sold ? 'SOLD' : `🪙 ${item.price} gold`}</div></div>`).join('');
  return `${topBar(run, 'shop')}
  <div class="panel center" style="margin-top:22px">
    <h2 style="font-size:34px;margin:4px 0">🛒 The Corner Shop</h2>
    <p style="color:#d9cdf5;font-size:17px">A raccoon in a tiny apron minds the till. You have <b style="color:#ffd97a">🪙 ${run.gold} gold</b>.</p>
    <div class="choices">${cards}</div>
    <div class="choices">
      <button class="choice-btn" data-action="buy-heal" ${run.gold < 40 || run.hp >= run.maxHp ? 'disabled' : ''}>🥛 Warm milk bath<br>Heal 18 HP — 🪙 40</button>
      <button class="choice-btn" data-action="buy-remove" ${run.gold < 60 || shop.removed ? 'disabled' : ''}>✂️ Card removal<br>Remove a card from your deck — 🪙 60</button>
      <button class="choice-btn" data-action="buy-potion" ${run.gold < 35 ? 'disabled' : ''}>🧪 Tuna potion<br>Heal 12 in combat — 🪙 35</button>
      <button class="choice-btn" data-action="leave">🚪 Leave the shop</button>
    </div>
  </div>`;
}

export function deckModal(run, mode) {
  const cards = run.deck.map((card) => {
    const action = mode === 'upgrade' && !card.upgraded && CARD_DEFS[card.id].up ? `data-action="upgrade-card" data-id="${card.uid}"`
      : mode === 'remove' ? `data-action="remove-card" data-id="${card.uid}"` : 'disabled';
    return cardHtml(card, action);
  }).join('');
  const title = mode === 'upgrade' ? '🔥 Choose a card to upgrade (+)'
    : mode === 'remove' ? '✂️ Choose a card to remove forever'
    : `🃏 Your deck (${run.deck.length} cards)`;
  return `<div class="modal-back"><div class="modal center">
    <h2 style="margin:2px 0">${title}</h2>
    <div class="deckgrid">${cards}</div>
    <button data-action="close-modal">${mode === 'view' ? 'Close' : 'Cancel'}</button>
  </div></div>`;
}

export function endScreen(run, won) {
  return `${topBar(run, 'end')}
  <div class="panel center" style="margin-top:30px">
    <div style="font-size:96px">${won ? '👑🐱' : '💤🐱'}</div>
    <h2 style="font-size:44px;margin:6px 0;color:${won ? '#ffd97a' : '#ff9d9d'}">
      ${won ? 'THE VACUUM IS SILENT!' : 'This life is spent…'}</h2>
    <p style="font-size:19px;color:#d9cdf5;line-height:1.6">
      ${won ? 'You rode the great machine into the sunset, deck held high. The house is yours, little cat.'
             : `You fell on floor ${run.floor + 1} of 12. Eight lives remain — shuffle up and climb again.`}<br>
      🏆 Score <b style="color:#ffd97a">${run.score}</b> · ⚔️ ${run.kills} enemies defeated ·
      🃏 ${run.deck.length} cards · 🔔 ${run.relics.length} relics · 🪙 ${run.gold} gold left</p>
    <button class="big" data-action="start">▶ New run</button>
    <p class="footer-note">Seed ${run.seed} · every run deals a different map, deck and boss fight.</p>
  </div>`;
}
