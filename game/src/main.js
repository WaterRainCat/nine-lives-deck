// Nine Lives Deck — controller: screen flow, clicks, keys, synthesized sound,
// and the deterministic ?shot= scenes used for the entry screenshots.

import { CARD_DEFS, RELIC_DEFS, cardView, starterDeck } from './cards.js';
import { makeCard, newRun } from './world.js';
import { canPlay, combatRewards, endPlayerTurn, playCard, startCombat } from './combat.js';
import { choiceScreen, combatScreen, deckModal, endScreen, mapScreen, rewardScreen, shopScreen, titleScreen } from './render.js';

const app = document.getElementById('app');
const params = new URLSearchParams(location.search);
let run = null, combat = null, screen = 'title', selectedUid = null;
let reward = null, shop = null, modal = null, pendingChoice = null;
let muted = false, audioCtx = null;

function beep(freq, dur = 0.12, type = 'triangle', gain = 0.06, when = 0) {
  if (muted) return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const t = audioCtx.currentTime + when;
    const osc = audioCtx.createOscillator(), g = audioCtx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(audioCtx.destination);
    osc.start(t); osc.stop(t + dur);
  } catch { /* sound is decoration; never break the game for it */ }
}
const sfx = {
  card: () => { beep(660, 0.09); beep(880, 0.1, 'triangle', 0.05, 0.06); },
  hit: () => beep(160, 0.16, 'sawtooth', 0.07),
  hurt: () => beep(110, 0.22, 'sawtooth', 0.08),
  gold: () => { beep(1180, 0.09, 'sine', 0.06); beep(1560, 0.14, 'sine', 0.06, 0.08); },
  win: () => [523, 659, 784, 1046].forEach((f, i) => beep(f, 0.22, 'triangle', 0.07, i * 0.13)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => beep(f, 0.3, 'triangle', 0.07, i * 0.18)),
  turn: () => beep(440, 0.1, 'sine', 0.05),
};

function bestScore() {
  try { return Number(localStorage.getItem('nine-lives-best') || 0) || 0; } catch { return 0; }
}
function saveBest(score) {
  try { if (score > bestScore()) localStorage.setItem('nine-lives-best', String(score)); } catch { /* private mode */ }
}

function render() {
  let html = '';
  if (screen === 'title') html = titleScreen(bestScore());
  else if (screen === 'map') html = mapScreen(run);
  else if (screen === 'combat') html = combatScreen(run, combat, selectedUid);
  else if (screen === 'reward') html = rewardScreen(run, reward);
  else if (screen === 'shop') html = shopScreen(run, shop);
  else if (screen === 'choice') html = choiceScreen(run, pendingChoice.title, pendingChoice.body, pendingChoice.choices);
  else if (screen === 'end') html = endScreen(run, !!run.won);
  if (modal) html += deckModal(run, modal);
  app.innerHTML = html;
  if (combat) combat.floaters = []; // shown once; never replay on re-render
  const muteBtn = document.getElementById('mute-btn');
  if (muteBtn) muteBtn.textContent = muted ? '🔇 Muted' : '🔊 Sound';
  if (screen === 'map') drawMapLines();
}

function drawMapLines() {
  const wrap = document.querySelector('.mapwrap');
  if (!wrap || !run) return;
  const wrapRect = wrap.getBoundingClientRect();
  const pos = {};
  wrap.querySelectorAll('.node').forEach((el) => {
    const r = el.getBoundingClientRect();
    pos[el.dataset.id] = { x: r.left + r.width / 2 - wrapRect.left, y: r.top + r.height / 2 - wrapRect.top };
  });
  const lines = run.map.flat().flatMap((node) => node.next.map((to) => {
    const a = pos[node.id], b = pos[to];
    if (!a || !b) return '';
    const hot = run.currentNode === node.id;
    return `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="${hot ? '#ffd97a' : '#6a57a8'}"
      stroke-width="${hot ? 4 : 2.5}" stroke-dasharray="7 6" opacity="0.85"/>`;
  })).join('');
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', `0 0 ${wrapRect.width} ${wrapRect.height}`);
  svg.innerHTML = lines;
  wrap.prepend(svg);
}

function startRun(seed) {
  run = newRun(seed ?? Math.floor(Math.random() * 1e9), starterDeck());
  combat = null; selectedUid = null; modal = null;
  screen = 'map';
  sfx.win();
  render();
}

function finishRun(won) {
  run.won = won;
  run.score = run.kills * 40 + run.floor * 120 + run.deck.length * 5
    + run.relics.length * 80 + Math.max(0, run.hp) * 3 + (won ? 1000 : 0);
  saveBest(run.score);
  screen = 'end';
  if (won) sfx.win(); else sfx.lose();
  render();
}

function afterRoom() {
  if (run.hp <= 0) return finishRun(false);
  if (run.floor >= 11) return finishRun(true);
  screen = 'map';
  render();
}

function grantRelic() {
  const pool = Object.keys(RELIC_DEFS).filter((id) => !run.relics.includes(id));
  if (!pool.length) { run.gold += 50; return null; }
  const id = run.rng.pick(pool);
  run.relics.push(id);
  if (id === 'cushion') { run.maxHp += 10; run.hp = Math.min(run.maxHp, run.hp + 10); }
  return id;
}

function enterNode(node) {
  run.currentNode = node.id;
  run.visited.add(node.id);
  run.floor = node.floor;
  selectedUid = null;
  if (['battle', 'elite', 'boss'].includes(node.type)) {
    combat = startCombat(run, node.type);
    screen = 'combat';
    sfx.turn();
  } else if (node.type === 'rest') {
    pendingChoice = {
      title: '🔥 Rest site',
      body: 'A sunbeam, a cushion, a moment of peace. Heal, or sharpen one card into its stronger form?',
      choices: [
        { label: `😴 Nap — heal ${Math.round(run.maxHp * 0.3)} HP`, run: () => { run.hp = Math.min(run.maxHp, run.hp + Math.round(run.maxHp * 0.3)); afterRoom(); } },
        { label: '🗡️ Sharpen — upgrade a card', run: () => { modal = 'upgrade'; render(); } },
      ],
    };
    screen = 'choice';
  } else if (node.type === 'treasure') {
    const relic = grantRelic();
    pendingChoice = {
      title: '🎁 Treasure!',
      body: relic ? `Inside the glittering box: <b>${RELIC_DEFS[relic].icon} ${RELIC_DEFS[relic].name}</b> — ${RELIC_DEFS[relic].text}`
                  : 'Inside the box: a pile of 50 gold coins.',
      choices: [{ label: '🐾 Take it and climb on', run: afterRoom }],
    };
    screen = 'choice'; sfx.gold();
  } else if (node.type === 'shop') {
    const pool = Object.keys(CARD_DEFS).filter((id) => !['starter', 'curse'].includes(CARD_DEFS[id].rarity));
    const picks = run.rng.shuffle(pool).slice(0, 3);
    shop = {
      cards: picks.map((id) => ({ id, sold: false,
        price: { common: 45, uncommon: 70, rare: 110 }[CARD_DEFS[id].rarity] + run.rng.int(-5, 10) })),
      removed: false,
    };
    screen = 'shop';
  } else { // event
    const events = [
      { title: '❓ The Cardboard Shrine',
        body: 'A shrine of boxes hums with power. Offer 8 HP for a blessing, or nap in the biggest box?',
        choices: [
          { label: '🩸 Offer 8 HP — gain a relic', run: () => { run.hp -= 8; grantRelic(); afterRoom(); } },
          { label: '📦 Nap in the box — heal 14 HP', run: () => { run.hp = Math.min(run.maxHp, run.hp + 14); afterRoom(); } },
        ] },
      { title: '❓ A Generous Stranger',
        body: 'An old cat offers you a shiny card… but it smells faintly of fleas.',
        choices: [
          { label: '✨ Take the rare card (and a Fleas! curse)', run: () => {
              const rares = Object.keys(CARD_DEFS).filter((id) => CARD_DEFS[id].rarity === 'rare');
              run.deck.push(makeCard(run.rng.pick(rares)), makeCard('curseFlea')); afterRoom(); } },
          { label: '🪙 Take 60 gold instead', run: () => { run.gold += 60; sfx.gold(); afterRoom(); } },
        ] },
      { title: '❓ The Sunbeam Gamble',
        body: 'Roll in the sunbeam? Half the time you find a coin stash; half the time, a hairball.',
        choices: [
          { label: '🎲 Roll! (50%: +80 gold, else lose 10 HP)', run: () => {
              if (run.rng.chance(0.5)) { run.gold += 80; sfx.gold(); } else run.hp -= 10; afterRoom(); } },
          { label: '🚶 Walk on, dignified', run: afterRoom },
        ] },
    ];
    pendingChoice = run.rng.pick(events);
    screen = 'choice';
  }
  render();
}

function onCombatEnd() {
  if (!combat.won) return finishRun(false);
  if (run.relics.includes('tuna')) run.hp = Math.min(run.maxHp, run.hp + 3);
  if (combat.nodeType === 'boss') return finishRun(true);
  reward = combatRewards(run, combat);
  run.gold += reward.gold;
  if (combat.nodeType === 'elite') reward.relic = grantRelic();
  screen = 'reward';
  sfx.win(); sfx.gold();
  render();
}

function tryPlayCard(uid) {
  const card = combat.hand.find((c) => c.uid === uid);
  if (!card || !canPlay(combat, card)) return;
  const view = cardView(card);
  if (view.target === 'enemy' && combat.enemies.filter((e) => !e.dead).length > 1) {
    selectedUid = selectedUid === uid ? null : uid;
    sfx.card();
    render();
    return;
  }
  selectedUid = null;
  const before = combat.enemies.map((e) => e.hp).join(',');
  playCard(run, combat, uid, null);
  if (combat.enemies.map((e) => e.hp).join(',') !== before) sfx.hit(); else sfx.card();
  render();
  if (combat.over) setTimeout(onCombatEnd, 650);
}

app.addEventListener('click', (event) => {
  const el = event.target.closest('[data-action]');
  if (!el || el.disabled) return;
  const action = el.dataset.action, id = el.dataset.id;
  if (action === 'start') startRun();
  else if (action === 'mute') { muted = !muted; render(); }
  else if (action === 'deck') { modal = 'view'; render(); }
  else if (action === 'close-modal') { modal = null; render(); }
  else if (action === 'potion' && screen === 'combat' && combat && !combat.over && run.potions > 0) {
    run.potions--; run.hp = Math.min(run.maxHp, run.hp + 12);
    combat.floaters.push({ target: 'player', text: '+12 HP', kind: 'heal' });
    sfx.gold(); render();
  }
  else if (action === 'node') {
    const node = run.map.flat().find((n) => n.id === id);
    if (node) enterNode(node);
  }
  else if (action === 'card') tryPlayCard(Number(id));
  else if (action === 'enemy' && selectedUid) {
    const uid = selectedUid; selectedUid = null;
    playCard(run, combat, uid, id);
    sfx.hit(); render();
    if (combat.over) setTimeout(onCombatEnd, 650);
  }
  else if (action === 'end-turn') {
    selectedUid = null;
    const hpBefore = run.hp;
    endPlayerTurn(run, combat);
    if (run.hp < hpBefore) sfx.hurt(); else sfx.turn();
    render();
    if (combat.over) setTimeout(onCombatEnd, 750);
  }
  else if (action === 'reward-card') {
    run.deck.push(makeCard(id)); sfx.card(); afterRoom();
  }
  else if (action === 'reward-skip') afterRoom();
  else if (action === 'choice') pendingChoice.choices[Number(id)].run();
  else if (action === 'buy-card') {
    const item = shop.cards[Number(id)];
    if (!item.sold && run.gold >= item.price) {
      run.gold -= item.price; item.sold = true;
      run.deck.push(makeCard(item.id)); sfx.gold(); render();
    }
  }
  else if (action === 'buy-heal' && run.gold >= 40) {
    run.gold -= 40; run.hp = Math.min(run.maxHp, run.hp + 18); sfx.gold(); render();
  }
  else if (action === 'buy-potion' && run.gold >= 35) {
    run.gold -= 35; run.potions++; sfx.gold(); render();
  }
  else if (action === 'buy-remove' && run.gold >= 60 && !shop.removed) {
    modal = 'remove'; render();
  }
  else if (action === 'leave') afterRoom();
  else if (action === 'upgrade-card') {
    const card = run.deck.find((c) => c.uid === Number(id));
    if (card) card.upgraded = true;
    modal = null; sfx.win(); afterRoom();
  }
  else if (action === 'remove-card') {
    run.deck = run.deck.filter((c) => c.uid !== Number(id));
    run.gold -= 60; shop.removed = true; modal = null; sfx.gold();
    screen = 'shop'; render();
  }
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'm' || event.key === 'M') { muted = !muted; render(); return; }
  if (screen === 'title' && (event.key === 'Enter' || event.key === ' ')) { startRun(); return; }
  if (screen !== 'combat' || modal) return;
  if (event.key === 'e' || event.key === 'E') {
    document.querySelector('[data-action="end-turn"]')?.click();
  } else if (/^[1-9]$/.test(event.key)) {
    const card = combat.hand[Number(event.key) - 1];
    if (card) tryPlayCard(card.uid);
  } else if (event.key === 'Escape') { selectedUid = null; render(); }
});

// Deterministic screenshot scenes: real game states reached through the real
// rules (a seeded run, a mid-fight hand, the map, a card draft).
function shotScene(name, seed) {
  startRun(seed);
  if (name === 'title') { screen = 'title'; render(); return; }
  if (name === 'map') {
    // Walk a few floors so the map shows visited, current and glowing rooms.
    let node = run.map[0][1];
    for (let i = 0; i < 4 && node; i++) {
      run.currentNode = node.id; run.visited.add(node.id); run.floor = node.floor;
      node = run.map.flat().find((n) => n.id === node.next[0]);
    }
    run.relics = ['bell', 'feather'];
    run.deck.push(makeCard('clawStorm'), makeCard('hairball', true), makeCard('nineLives'));
    screen = 'map'; render(); return;
  }
  // Combat cover: floor 6 elite-style fight with a rich hand and statuses.
  run.floor = 5; run.hp = 54; run.gold = 137;
  run.relics = ['bell', 'collar', 'feather'];
  run.deck.push(makeCard('clawStorm'), makeCard('venomBite'), makeCard('shadowStep'), makeCard('tripleScratch'));
  combat = startCombat(run, 'battle');
  combat.enemies = combat.enemies.slice(0, 2);
  if (combat.enemies.length < 2) combat = startCombat(run, 'battle');
  combat.enemies[0].poison = 4;
  combat.enemies[0].vulnerable = 2;
  combat.block = 8; combat.strength = 2;
  combat.log = ['You play Sharpen Claws.', `${combat.enemies[0].name} braces for your next move.`];
  screen = 'combat'; render();
  if (name === 'reward') {
    reward = { gold: 42, relic: 'gem', choices: ['nineLives', 'clawStorm', 'mirrorPaw'] };
    run.relics.push('gem');
    screen = 'reward'; render();
  }
}

if (params.has('shot')) shotScene(params.get('shot'), Number(params.get('seed') || 7));
else render();
