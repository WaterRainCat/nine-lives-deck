// Seeded randomness, the branching room map, and run-state creation.
// A run is 12 floors: three columns of choices per floor, one boss at the top.

export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  return {
    next() {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
    int(lo, hi) { return lo + Math.floor(this.next() * (hi - lo + 1)); },
    pick(list) { return list[Math.floor(this.next() * list.length)]; },
    shuffle(list) {
      const out = [...list];
      for (let i = out.length - 1; i > 0; i--) {
        const j = Math.floor(this.next() * (i + 1));
        [out[i], out[j]] = [out[j], out[i]];
      }
      return out;
    },
    chance(p) { return this.next() < p; },
  };
}

export const NODE_META = {
  battle:   { icon: '⚔️', label: 'Battle' },
  elite:    { icon: '💀', label: 'Elite — relic!' },
  event:    { icon: '❓', label: 'Mystery' },
  shop:     { icon: '🛒', label: 'Shop' },
  rest:     { icon: '🔥', label: 'Rest site' },
  treasure: { icon: '🎁', label: 'Treasure' },
  boss:     { icon: '🌪️', label: 'THE VACUUM' },
};

export function generateMap(rng) {
  const floors = [];
  const FLOORS = 12;
  for (let f = 0; f < FLOORS; f++) {
    if (f === FLOORS - 1) {
      floors.push([{ id: `${f}-0`, floor: f, col: 1, type: 'boss', next: [] }]);
      continue;
    }
    const cols = f === 0 ? 3 : rng.int(2, 3);
    const row = [];
    for (let c = 0; c < cols; c++) {
      let type = 'battle';
      if (f === 0) type = 'battle';
      else if (f === 5) type = rng.pick(['treasure', 'shop', 'event']);
      else if (f === 10) type = rng.pick(['rest', 'shop', 'elite']);
      else {
        const roll = rng.next();
        type = roll < 0.52 ? 'battle' : roll < 0.64 ? 'elite' : roll < 0.76 ? 'event'
          : roll < 0.86 ? 'rest' : roll < 0.94 ? 'shop' : 'treasure';
      }
      row.push({ id: `${f}-${c}`, floor: f, col: c, type, next: [] });
    }
    floors.push(row);
  }
  // Connect each node to 1-2 nodes on the next floor, then guarantee every
  // next-floor node has at least one parent so no room is unreachable.
  for (let f = 0; f < FLOORS - 1; f++) {
    const cur = floors[f], nxt = floors[f + 1];
    for (const node of cur) {
      const targets = new Set();
      const near = Math.round((node.col / Math.max(1, cur.length - 1)) * (nxt.length - 1));
      targets.add(Math.min(nxt.length - 1, Math.max(0, near)));
      if (rng.chance(0.55)) targets.add(rng.int(0, nxt.length - 1));
      node.next = [...targets].sort((a, b) => a - b).map((i) => nxt[i].id);
    }
    for (const node of nxt) {
      if (!cur.some((p) => p.next.includes(node.id))) {
        rng.pick(cur).next.push(node.id);
      }
    }
  }
  return floors;
}

let uidCounter = 1;
export function makeCard(id, upgraded = false) {
  return { id, upgraded, uid: uidCounter++ };
}

export function newRun(seed, starterIds) {
  const rng = makeRng(seed);
  return {
    seed, rng,
    hp: 72, maxHp: 72, gold: 99, floor: 0,
    deck: starterIds.map((id) => makeCard(id)),
    relics: [], potions: 1,
    map: generateMap(rng),
    currentNode: null, visited: new Set(),
    kills: 0, turns: 0, score: 0,
  };
}

export function availableNodes(run) {
  if (!run.currentNode) return run.map[0];
  const cur = run.map.flat().find((n) => n.id === run.currentNode);
  if (!cur) return [];
  return cur.next.map((id) => run.map.flat().find((n) => n.id === id)).filter(Boolean);
}
