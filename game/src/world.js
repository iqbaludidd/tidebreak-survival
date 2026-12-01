// TIDEBREAK rules and state — no drawing, no browser in it.
// step() advances one fixed step and returns what happened as bit flags.
import { CAMP, CAMP_LINE, DAY_LEN, NIGHT_LEN, NIGHTS, PLAYER, SEA_LINE, TOTAL_NIGHTS, VIEW_H, VIEW_W } from './config.js';
import { tideHeight, tonightCrest, weatherForDay } from './tide.js';
import { CREATURES, creatureById, rosterForNight } from './creatures.js';
import { RAFT_STAGES, canAfford, payCost } from './craft.js';

export const EVENT_HIT = 1;
export const EVENT_GATHER = 2;
export const EVENT_OVER = 4;
export const EVENT_WIN = 8;
export const EVENT_DAWN = 16;

const NODE_KINDS = [
  { kind: 'wood', label: 'Driftwood', y: 560, color: '#b08954' },
  { kind: 'stone', label: 'Stone', y: 520, color: '#94a3b8' },
  { kind: 'fiber', label: 'Reeds', y: 600, color: '#84cc16' },
  { kind: 'berry', label: 'Berries', y: 300, color: '#f472b6' },
  { kind: 'shellfish', label: 'Shellfish', y: 640, color: '#fda4af' },
  { kind: 'eel', label: 'Eel Pool', y: 660, color: '#5ec8a7' },
  { kind: 'flint', label: 'Flint', y: 480, color: '#e2e8f0' },
];

const BUILD_SLOTS = [
  { x: 520, y: 330 }, { x: 760, y: 330 }, { x: 500, y: 430 }, { x: 780, y: 430 },
  { x: 560, y: 280 }, { x: 720, y: 280 }, { x: 470, y: 380 }, { x: 810, y: 380 },
  { x: 600, y: 250 }, { x: 680, y: 250 }, { x: 540, y: 480 }, { x: 740, y: 480 },
  { x: 620, y: 520 }, { x: 660, y: 520 }, { x: 480, y: 300 }, { x: 800, y: 300 },
];

export function gradeFor(nightsHeld, feats) {
  const score = nightsHeld * 10 + feats;
  if (score >= 78) return 'S';
  if (score >= 62) return 'A';
  if (score >= 44) return 'B';
  if (score >= 24) return 'C';
  return 'D';
}

export function nextGradeThreshold(grade) {
  return { S: 'Held', A: 'S at 7 nights + 8 feats', B: 'A at 6 nights held', C: 'B at 4 nights held', D: 'C at 2 nights held' }[grade];
}

export function createWorld(random) {
  const state = {
    day: 1, dayTime: 0, isNight: false, weather: weatherForDay(random, 1),
    health: 100, hunger: 100, thirst: 100, warmth: 100, stamina: 100,
    inv: { wood: 6, stone: 4, fiber: 4, hide: 0, meat: 0, eel: 0, fish: 0, berry: 4, sand: 2, glass: 0, coral: 0, feather: 0, oil: 0, flint: 2 },
    fire: { fuel: 60, lit: true, stilt: false },
    player: { x: CAMP.x, y: CAMP.y + 60, cooldown: 0, invuln: 0, facing: 1 },
    nodes: [], creatures: [], built: [], raftStage: 0,
    tide: 0.4, crest: 1.7, spawnQueue: [], spawnTimer: 0,
    tally: { woodToday: 0, fishToday: 0, builtToday: 0, gathered: 0, fishCaught: 0, drivenOff: 0, woodGathered: 0, oilBurned: 0 },
    made: 0, met: {}, slain: {}, nightsHeld: 0, feats: 0,
    over: null, overTitle: '', overLines: [],
    message: '', messageTimer: 0,
    dawnTally: null, nightName: NIGHTS[0].name, nightAnswer: NIGHTS[0].answer,
  };

  function spawnNodes() {
    state.nodes = [];
    for (const kind of NODE_KINDS) {
      const n = 2 + random.int(0, 2);
      for (let i = 0; i < n; i += 1) {
        state.nodes.push({ kind: kind.kind, label: kind.label, x: 120 + random.next() * (VIEW_W - 240), y: kind.y + random.next() * 40 - 20, amount: random.int(2, 4), color: kind.color });
      }
    }
  }

  function reset() {
    state.day = 1; state.dayTime = 0; state.isNight = false;
    state.weather = weatherForDay(random, 1);
    state.health = 100; state.hunger = 100; state.thirst = 100; state.warmth = 100; state.stamina = 100;
    state.inv = { wood: 6, stone: 4, fiber: 4, hide: 0, meat: 0, eel: 0, fish: 0, berry: 4, sand: 2, glass: 0, coral: 0, feather: 0, oil: 0, flint: 2 };
    state.fire = { fuel: 60, lit: true, stilt: false };
    state.player = { x: CAMP.x, y: CAMP.y + 60, cooldown: 0, invuln: 0, facing: 1 };
    state.creatures = []; state.built = []; state.raftStage = 0;
    state.tide = 0.4; state.crest = tonightCrest(1, state.weather);
    state.spawnQueue = []; state.spawnTimer = 0;
    state.tally = { woodToday: 0, fishToday: 0, builtToday: 0, gathered: 0, fishCaught: 0, drivenOff: 0, woodGathered: 0, oilBurned: 0 };
    state.made = 0; state.met = {}; state.slain = {}; state.nightsHeld = 0; state.feats = 0;
    state.over = null; state.overTitle = ''; state.overLines = [];
    state.message = ''; state.messageTimer = 0; state.dawnTally = null;
    state.nightName = NIGHTS[0].name; state.nightAnswer = NIGHTS[0].answer;
    spawnNodes();
  }

  function tonightRoster() {
    return rosterForNight(Math.min(state.day, TOTAL_NIGHTS), random);
  }

  function startNight() {
    state.isNight = true;
    const night = NIGHTS[Math.min(state.day, TOTAL_NIGHTS) - 1];
    state.nightName = night.name; state.nightAnswer = night.answer;
    state.crest = tonightCrest(night.n, state.weather);
    state.spawnQueue = tonightRoster();
    state.spawnTimer = 1;
    state.message = `NIGHT ${night.n} — ${night.name}. Answer: ${night.answer}`;
    state.messageTimer = 5;
  }

  function spawnCreature(id) {
    const def = creatureById(id);
    const fromSea = random.next() < 0.6;
    const x = fromSea ? 80 + random.next() * (VIEW_W - 160) : (random.next() < 0.5 ? 30 : VIEW_W - 30);
    const y = fromSea ? SEA_LINE - 20 - random.next() * 60 : 120 + random.next() * 420;
    state.creatures.push({ id, def, x, y, hp: def.hp, cooldown: 0, flash: 0 });
    state.met[id] = (state.met[id] || 0) + 1;
  }

  function dawn() {
    state.nightsHeld += 1;
    state.feats += 2;
    const g = gradeFor(state.nightsHeld, state.feats);
    state.dawnTally = {
      day: state.day, grade: g, next: nextGradeThreshold(g),
      wood: state.tally.woodToday, fish: state.tally.fishToday, built: state.tally.builtToday,
      made: state.made, builtTotal: state.built.length, met: Object.keys(state.met).length,
    };
    state.tally.woodToday = 0; state.tally.fishToday = 0; state.tally.builtToday = 0;
    state.isNight = false;
    if (state.day >= TOTAL_NIGHTS) {
      endGame(state.raftStage >= 5 ? 'won-sail' : 'won-held');
      return EVENT_DAWN | EVENT_WIN;
    }
    state.day += 1;
    state.dayTime = 0;
    state.weather = weatherForDay(random, state.day);
    state.crest = tonightCrest(Math.min(state.day, TOTAL_NIGHTS), state.weather);
    state.creatures = [];
    state.fire.fuel = Math.max(state.fire.fuel, 40);
    state.fire.lit = true;
    spawnNodes();
    state.message = `DAWN OF DAY ${state.day} — ${state.weather.name}. ${state.weather.effect}`;
    state.messageTimer = 5;
    return EVENT_DAWN;
  }

  function endGame(kind) {
    const t = state.tally;
    const lines = [
      `Nights held: ${state.nightsHeld} / ${TOTAL_NIGHTS}`,
      `Fish caught: ${t.fishCaught} · Wood gathered: ${t.woodGathered}`,
      `Creatures driven off: ${t.drivenOff} · Slain: ${Object.values(state.slain).reduce((a, b) => a + b, 0)}`,
      `Recipes made: ${state.made} / 40 · Built: ${state.built.length} · Creatures met: ${Object.keys(state.met).length} / 12`,
      `Lamp oil burned: ${t.oilBurned} flasks · Raft: stage ${state.raftStage} / 5`,
      `Grade: ${gradeFor(state.nightsHeld, state.feats)}`,
    ];
    if (kind === 'won-sail') {
      state.over = 'won-sail'; state.overTitle = 'SAILED AT DAWN — DAY 7';
      state.overLines = ['The raft clears the reef as the seventh sun rises.', 'The tide took the camp twice a day — and you took the sea back.', ...lines];
    } else if (kind === 'won-held') {
      state.over = 'won-held'; state.overTitle = 'THE TIDE HELD — 7 NIGHTS';
      state.overLines = ['Seven floods came, seven floods went. The camp still stands.', ...lines];
    } else {
      state.over = 'lost'; state.overTitle = 'THE TIDE TOOK YOU';
      state.overLines = ['The camp is dark and the water keeps coming.', ...lines];
    }
  }

  function nearestNode(maxDist) {
    let best = null; let bestD = maxDist;
    for (const n of state.nodes) {
      if (n.amount <= 0) continue;
      const d = Math.hypot(n.x - state.player.x, n.y - state.player.y);
      if (d < bestD) { bestD = d; best = n; }
    }
    return best;
  }

  function gather() {
    const node = nearestNode(46);
    if (!node) return false;
    node.amount -= 1;
    const map = { wood: 'wood', stone: 'stone', fiber: 'fiber', berry: 'berry', shellfish: 'fish', eel: 'eel', flint: 'flint' };
    const key = map[node.kind] || 'wood';
    state.inv[key] = (state.inv[key] || 0) + 1;
    state.tally.gathered += 1;
    if (key === 'wood') { state.tally.woodToday += 1; state.tally.woodGathered += 1; }
    if (key === 'fish' || key === 'eel') { state.tally.fishToday += 1; state.tally.fishCaught += 1; }
    state.message = `+1 ${node.label}`; state.messageTimer = 1.2;
    return true;
  }

  function feedFire() {
    if ((state.inv.wood || 0) < 1) { state.message = 'No wood — gather driftwood at low tide'; state.messageTimer = 2; return false; }
    if (!state.fire.lit) {
      state.inv.wood -= 1; state.fire.lit = true; state.fire.fuel = 18;
      state.message = 'Fire relit — 1 wood'; state.messageTimer = 1.5; return true;
    }
    state.inv.wood -= 1; state.fire.fuel = Math.min(150, state.fire.fuel + 18);
    state.message = 'Fed the fire +18 s — 1 wood'; state.messageTimer = 1.2;
    return true;
  }

  function attack() {
    const p = state.player;
    if (p.cooldown > 0) return;
    p.cooldown = PLAYER.attackCooldown;
    let best = null; let bestD = PLAYER.attackRange;
    for (const c of state.creatures) {
      const d = Math.hypot(c.x - p.x, c.y - p.y);
      if (d < bestD) { bestD = d; best = c; }
    }
    if (!best) return;
    best.hp -= PLAYER.attackDamage; best.flash = 0.15;
    if (best.hp <= 0) {
      state.creatures.splice(state.creatures.indexOf(best), 1);
      state.slain[best.id] = (state.slain[best.id] || 0) + 1;
      state.tally.drivenOff += 1;
      if (best.def.drop && best.def.drop !== 'none') state.inv[best.def.drop] = (state.inv[best.def.drop] || 0) + 1;
      state.message = `${best.def.name} driven off — +1 ${best.def.drop || 'nothing'}`;
      state.messageTimer = 1.5;
    }
  }

  function build(id, cost) {
    if (state.built.some((b) => b.id === id)) return false;
    if (!canAfford(state.inv, cost)) return false;
    payCost(state.inv, cost);
    const slot = BUILD_SLOTS[state.built.length % BUILD_SLOTS.length];
    state.built.push({ id, x: slot.x, y: slot.y });
    state.tally.builtToday += 1;
    if (id === 'stilt-hut') state.fire.stilt = true;
    state.message = `Built ${id}`; state.messageTimer = 1.5;
    return true;
  }

  function buildRaftStage() {
    if (state.raftStage >= 5) return false;
    const stage = RAFT_STAGES[state.raftStage];
    if (!canAfford(state.inv, stage.cost)) return false;
    payCost(state.inv, stage.cost);
    state.raftStage += 1; state.feats += 1;
    state.message = `Raft stage ${state.raftStage}/5 — ${stage.name} done`; state.messageTimer = 2;
    return true;
  }

  function eatFish() {
    if ((state.inv.fish || 0) > 0) { state.inv.fish -= 1; state.hunger = Math.min(100, state.hunger + 30); return true; }
    if ((state.inv.eel || 0) > 0) { state.inv.eel -= 1; state.hunger = Math.min(100, state.hunger + 40); return true; }
    if ((state.inv.berry || 0) > 0) { state.inv.berry -= 1; state.hunger = Math.min(100, state.hunger + 12); return true; }
    return false;
  }

  function drink() {
    if ((state.inv.fish || 0) > 0) return false;
    state.thirst = Math.min(100, state.thirst + 20);
    return true;
  }

  // One fixed step. input: { mx, my, run, attack, gather, feed } booleans/numbers.
  function step(dt, input, harmless) {
    let events = 0;
    if (state.over) return events;
    state.dayTime += dt;
    const cycle = DAY_LEN + NIGHT_LEN;
    if (!state.isNight && state.dayTime >= DAY_LEN) startNight();
    if (state.isNight && state.dayTime >= cycle) {
      const ev = dawn();
      events |= ev;
      if (state.over) return events | EVENT_OVER;
    }
    state.tide = tideHeight(state.dayTime, state.day, state.weather);

    const p = state.player;
    const speed = input.run && state.stamina > 5 ? PLAYER.runSpeed : PLAYER.speed;
    const len = Math.hypot(input.mx, input.my) || 1;
    if (input.mx || input.my) {
      p.x = Math.min(VIEW_W - 20, Math.max(20, p.x + (input.mx / len) * speed * dt));
      p.y = Math.min(VIEW_H - 20, Math.max(20, p.y + (input.my / len) * speed * dt));
      p.facing = input.mx !== 0 ? Math.sign(input.mx) : p.facing;
      if (input.run && state.stamina > 0) state.stamina = Math.max(0, state.stamina - 6 * dt);
    } else {
      state.stamina = Math.min(100, state.stamina + 8 * dt);
    }
    if (p.cooldown > 0) p.cooldown -= dt;
    if (p.invuln > 0) p.invuln -= dt;
    if (state.messageTimer > 0) state.messageTimer -= dt;

    // Vitals drain.
    state.hunger = Math.max(0, state.hunger - 0.22 * dt);
    state.thirst = Math.max(0, state.thirst - 0.18 * dt);
    const fireOut = !state.fire.lit || state.fire.fuel <= 0;
    if (state.isNight && fireOut) state.warmth = Math.max(0, state.warmth - 1.6 * dt);
    else if (state.isNight) state.warmth = Math.max(0, state.warmth - 0.25 * dt);
    else state.warmth = Math.min(100, state.warmth + 0.5 * dt);
    if (state.weather.name === 'SALT GALE' && state.isNight) state.warmth = Math.max(0, state.warmth - 0.4 * dt);
    if (state.hunger <= 0 || state.thirst <= 0 || state.warmth <= 0) state.health = Math.max(0, state.health - 2.2 * dt);

    // Fire burns.
    if (state.fire.lit && state.fire.fuel > 0) {
      state.fire.fuel -= dt * state.weather.fireMult * (state.isNight ? 1.4 : 0.7);
      if (state.fire.fuel <= 0) { state.fire.fuel = 0; state.fire.lit = false; state.message = 'THE FIRE WENT OUT'; state.messageTimer = 3; }
    }
    // High tide drowns a low fire (above 2.1 m); a stilt hearth stands 3.4 m.
    if (state.tide > 2.1 && state.fire.lit && !state.fire.stilt) {
      state.fire.lit = false; state.message = 'THE TIDE DROWNED THE LOW FIRE — build a stilt hut'; state.messageTimer = 3;
    }

    if (input.attack && !harmless) attack();
    if (input.gather) gather();
    if (input.feed) feedFire();

    // Night spawns.
    if (state.isNight && state.spawnQueue.length > 0) {
      state.spawnTimer -= dt;
      if (state.spawnTimer <= 0) {
        spawnCreature(state.spawnQueue.shift());
        state.spawnTimer = 1.6;
      }
    }

    // Creatures move toward the fire / player and bite. A lit fire holds
    // them at the ring: they chew the fire (fuel) instead of the keeper —
    // the player is only bitten when a creature gets within arm's reach.
    for (let i = state.creatures.length - 1; i >= 0; i -= 1) {
      const c = state.creatures[i];
      if (c.flash > 0) c.flash -= dt;
      const target = state.fire.lit && c.def.id !== 'reef-shark' ? { x: CAMP.x, y: CAMP.y } : p;
      const dx = target.x - c.x; const dy = target.y - c.y;
      const d = Math.hypot(dx, dy) || 1;
      const slow = state.tide > 2.1 && c.y > CAMP_LINE ? 0.8 : 1;
      const atFire = state.fire.lit && Math.hypot(c.x - CAMP.x, c.y - CAMP.y) < 62;
      if (!atFire) {
        c.x += (dx / d) * c.def.speed * slow * dt;
        c.y += (dy / d) * c.def.speed * slow * dt;
      }
      if (c.cooldown > 0) c.cooldown -= dt;
      const pd = Math.hypot(c.x - p.x, c.y - p.y);
      if (target === p && pd < 30 && c.cooldown <= 0 && !harmless) {
        // Only a creature hunting the keeper bites: the flood wants the
        // fire (and chews it at the ring); the shark — and every creature
        // once the fire is out — wants you.
        c.cooldown = 1.4;
        if (p.invuln <= 0) {
          state.health = Math.max(0, state.health - c.def.bite);
          p.invuln = 0.8;
          events |= EVENT_HIT;
          state.message = `${c.def.name} bit you — ${c.def.bite}`; state.messageTimer = 1.5;
        }
      } else if (atFire && c.cooldown <= 0 && !harmless) {
        // At the ring it chews the fire, not the keeper: the ring is the
        // front line, and the spear answers from just outside it.
        c.cooldown = 1.4;
        state.fire.fuel = Math.max(0, state.fire.fuel - 0.4);
        state.message = `${c.def.name} is chewing the fire`; state.messageTimer = 1;
      }
      // Daylight drives the night creatures back.
      if (!state.isNight && c.def.id !== 'mud-crab' && c.def.id !== 'gull-thief') {
        c.x += (dx / d) * 40 * dt; // drift away at dawn (handled by dawn clearing)
      }
    }

    if (state.health <= 0 && !state.over) {
      endGame('lost');
      events |= EVENT_OVER;
    }
    return events;
  }

  // Deterministic scene staging for screenshots: build a real state with the
  // real rules, then hand it to the renderer. No randomness beyond the seed.
  function stageNight() {
    reset();
    state.day = 7; state.dayTime = DAY_LEN + 20; state.isNight = true;
    state.weather = { name: 'STORM SURGE', effect: 'Tide +0.8 m · fires burn 1.5x faster', tideBonus: 0.8, fireMult: 1.5, sight: 0.8 };
    state.nightName = 'TIDE MOTHER'; state.nightAnswer = 'The raft — or the beacon lamp';
    state.crest = tonightCrest(7, state.weather);
    state.tide = state.crest;
    state.health = 78; state.hunger = 52; state.thirst = 61; state.warmth = 70; state.stamina = 80;
    state.inv = { wood: 18, stone: 12, fiber: 9, hide: 5, meat: 4, eel: 3, fish: 6, berry: 8, sand: 6, glass: 4, coral: 2, feather: 3, oil: 4, flint: 5 };
    state.fire = { fuel: 44, lit: true, stilt: true };
    state.built = [
      { id: 'stilt-hut', x: 520, y: 330 }, { id: 'tide-wall', x: 760, y: 330 }, { id: 'lantern-post', x: 500, y: 430 },
      { id: 'spike-row', x: 780, y: 430 }, { id: 'lookout', x: 560, y: 280 }, { id: 'fish-trap', x: 720, y: 280 },
      { id: 'smoke-rack', x: 470, y: 380 }, { id: 'store-chest', x: 810, y: 380 }, { id: 'beacon', x: 600, y: 250 },
    ];
    state.raftStage = 3; state.made = 24;
    state.met = { 'brine-hound': 1, 'shallow-eel': 1, 'mud-crab': 1, 'drowned-wisp': 1, 'salt-adder': 1, 'tide-leech': 1, 'storm-petrel': 1, 'coral-wight': 1, 'fog-heron': 1 };
    state.slain = { 'brine-hound': 4, 'shallow-eel': 6, 'mud-crab': 2, 'drowned-wisp': 3, 'salt-adder': 1, 'tide-leech': 2, 'storm-petrel': 1, 'coral-wight': 1, 'fog-heron': 1 };
    state.tally = { woodToday: 12, fishToday: 5, builtToday: 2, gathered: 412, fishCaught: 72, drivenOff: 21, woodGathered: 186, oilBurned: 9 };
    state.nightsHeld = 6; state.feats = 9;
    const spots = [
      ['tide-mother', 640, 520], ['brine-hound', 560, 470], ['brine-hound', 730, 480], ['brine-hound', 600, 430],
      ['shallow-eel', 520, 560], ['shallow-eel', 760, 560], ['drowned-wisp', 580, 400], ['drowned-wisp', 700, 400],
      ['salt-adder', 540, 500], ['coral-wight', 740, 500], ['fog-heron', 640, 300],
    ];
    state.creatures = spots.map(([id, x, y]) => ({ id, def: creatureById(id), x, y, hp: creatureById(id).hp, cooldown: 0, flash: 0 }));
    state.player = { x: CAMP.x, y: CAMP.y + 70, cooldown: 0, invuln: 0, facing: 1 };
    state.message = 'THE TIDE MOTHER LEADS THE FLOOD'; state.messageTimer = 99;
  }

  function stageDay() {
    reset();
    state.day = 7; state.dayTime = 6; state.isNight = false;
    state.weather = { name: 'CLEAR', effect: 'Calm sea · fires burn true', tideBonus: 0, fireMult: 1, sight: 1 };
    state.health = 92; state.hunger = 71; state.thirst = 88; state.warmth = 84; state.stamina = 96;
    state.inv = { wood: 23, stone: 14, fiber: 11, hide: 6, meat: 5, eel: 2, fish: 7, berry: 10, sand: 8, glass: 3, coral: 2, feather: 4, oil: 5, flint: 4 };
    state.fire = { fuel: 88, lit: true, stilt: true };
    state.built = [
      { id: 'stilt-hut', x: 520, y: 330 }, { id: 'tide-wall', x: 760, y: 330 }, { id: 'lantern-post', x: 500, y: 430 },
      { id: 'spike-row', x: 780, y: 430 }, { id: 'lookout', x: 560, y: 280 }, { id: 'fish-trap', x: 720, y: 280 },
      { id: 'smoke-rack', x: 470, y: 380 }, { id: 'store-chest', x: 810, y: 380 }, { id: 'water-still', x: 600, y: 250 },
      { id: 'workbench', x: 680, y: 250 }, { id: 'drying-rack', x: 540, y: 480 },
    ];
    state.raftStage = 4; state.made = 31;
    state.met = { 'brine-hound': 1, 'shallow-eel': 1, 'mud-crab': 1, 'drowned-wisp': 1, 'salt-adder': 1, 'tide-leech': 1, 'storm-petrel': 1, 'coral-wight': 1, 'fog-heron': 1, 'reef-shark': 1, 'gull-thief': 1 };
    state.slain = { 'brine-hound': 6, 'shallow-eel': 9, 'mud-crab': 3, 'drowned-wisp': 4, 'salt-adder': 2, 'tide-leech': 3, 'storm-petrel': 1, 'coral-wight': 1, 'fog-heron': 1, 'reef-shark': 1 };
    state.tally = { woodToday: 12, fishToday: 4, builtToday: 1, gathered: 398, fishCaught: 68, drivenOff: 28, woodGathered: 179, oilBurned: 11 };
    state.nightsHeld = 6; state.feats = 11;
    state.dawnTally = { day: 7, grade: 'A', next: 'S at 7 nights + 8 feats', wood: 12, fish: 4, built: 1, made: 31, builtTotal: 11, met: 11 };
    state.creatures = [
      { id: 'gull-thief', def: creatureById('gull-thief'), x: 820, y: 300, hp: 8, cooldown: 0, flash: 0 },
      { id: 'mud-crab', def: creatureById('mud-crab'), x: 300, y: 560, hp: 40, cooldown: 0, flash: 0 },
    ];
    state.player = { x: CAMP.x + 90, y: CAMP.y + 90, cooldown: 0, invuln: 0, facing: -1 };
    state.message = 'DAWN OF DAY 7 — LOW TIDE. Fish it, then sail.'; state.messageTimer = 99;
  }

  function stageWin() {
    stageNight();
    state.over = 'won-sail'; state.overTitle = 'SAILED AT DAWN — DAY 7';
    state.nightsHeld = 7; state.feats = 12; state.raftStage = 5;
    state.tally = { woodToday: 15, fishToday: 6, builtToday: 2, gathered: 412, fishCaught: 72, drivenOff: 34, woodGathered: 194, oilBurned: 12 };
    state.made = 34; state.met = Object.fromEntries(CREATURES.map((c) => [c.id, 1]));
    state.slain = { 'brine-hound': 6, 'shallow-eel': 9, 'mud-crab': 3, 'drowned-wisp': 4, 'salt-adder': 2, 'tide-leech': 3, 'storm-petrel': 2, 'coral-wight': 2, 'fog-heron': 1, 'reef-shark': 1, 'gull-thief': 1 };
    const t = state.tally;
    state.overLines = [
      'The raft clears the reef as the seventh sun rises.',
      'The tide took the camp twice a day — and you took the sea back.',
      `Nights held: 7 / 7 · Grade: ${gradeFor(7, 12)}`,
      `Fish caught: ${t.fishCaught} · Wood gathered: ${t.woodGathered}`,
      `Creatures driven off: ${t.drivenOff} · Slain: ${Object.values(state.slain).reduce((a, b) => a + b, 0)}`,
      `Recipes made: ${state.made} / 40 · Built: 12 · Creatures met: 12 / 12`,
      `Lamp oil burned: ${t.oilBurned} flasks · Raft: stage 5 / 5 — SAILED`,
    ];
  }

  reset();
  return {
    state, reset, step, gather, feedFire, attack, build, buildRaftStage, eatFish, drink,
    stageNight, stageDay, stageWin, tonightRoster, gradeFor,
  };
}
