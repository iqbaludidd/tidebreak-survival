// Node-level logic test for TIDEBREAK (no browser): gather, feed, attack,
// raft stages, dawn/win. Run: node --input-type=module -e ... (see below)
// Actually run as: node logic-test.mjs
import { createRandom } from './game/src/random.js';
import { createWorld } from './game/src/world.js';

const world = createWorld(createRandom(1));
const s = world.state;
const idle = { mx: 0, my: 0, run: false, attack: false, gather: false, feed: false };

// 1. Gather: teleport onto a node and press gather.
const node = s.nodes.find((n) => n.amount > 0);
s.player.x = node.x; s.player.y = node.y;
const before = s.inv[node.kind === 'shellfish' ? 'fish' : node.kind === 'eel' ? 'eel' : node.kind] ?? s.inv[node.kind];
world.step(1 / 60, { ...idle, gather: true }, false);
const after = s.inv[node.kind === 'shellfish' ? 'fish' : node.kind === 'eel' ? 'eel' : node.kind] ?? s.inv[node.kind];
console.log('gather:', node.kind, 'inv', before, '->', after, after > before ? 'OK' : 'FAIL');

// 2. Feed fire: 1 wood = +18 s.
s.inv.wood = 5;
const fuelBefore = s.fire.fuel;
world.step(1 / 60, { ...idle, feed: true }, false);
console.log('feed:', 'wood', s.inv.wood, 'fuel', fuelBefore.toFixed(1), '->', s.fire.fuel.toFixed(1), s.inv.wood === 4 && s.fire.fuel > fuelBefore ? 'OK' : 'FAIL');

// 3. Attack: spawn a creature next to the player and strike.
s.creatures.push({ id: 'brine-hound', def: { hp: 30, bite: 8, speed: 52 }, x: s.player.x + 20, y: s.player.y, hp: 30, cooldown: 0, flash: 0 });
world.step(1 / 60, { ...idle, attack: true }, false);
console.log('attack: creature hp', s.creatures[0]?.hp, s.creatures[0] && s.creatures[0].hp < 30 ? 'OK' : 'FAIL');

// 4. Raft stages: give resources, build all 5.
s.inv.wood = 60; s.inv.fiber = 30; s.inv.hide = 5; s.inv.meat = 5; s.inv.fish = 5;
for (let i = 0; i < 5; i += 1) world.buildRaftStage();
console.log('raft stage:', s.raftStage, s.raftStage === 5 ? 'OK' : 'FAIL');

// 5. Dawn after night 7 with a finished raft -> win (sailed).
// An active defender: feed the fire every 5 s, spear in hand.
s.day = 7; s.dayTime = 74; s.isNight = false; s.health = 90; s.inv.wood = 40;
let steps = 0;
for (let i = 0; i < 60 * 140; i += 1) {
  steps += 1;
  if (steps % 300 === 0) world.feedFire();
  world.step(1 / 60, { ...idle, attack: true }, false);
  if (s.over) break;
}
console.log('endgame:', s.over, s.overTitle, s.over === 'won-sail' ? 'OK' : 'CHECK');

// 6. Determinism: a fresh world with the same seed spawns identical nodes.
const w2 = createWorld(createRandom(1));
const same = JSON.stringify(w2.state.nodes) === JSON.stringify(createWorld(createRandom(1)).state.nodes);
console.log('seed determinism:', same ? 'OK' : 'FAIL');
