// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps, and the renderer paints what is there. The game moves
// between six screens: title, play, craft, bestiary, paused and over.
//
// ?seed=N fixes the world. ?shot=night|day|craft|win (with &seed=N) stages
// that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_DAWN, EVENT_HIT, EVENT_OVER, EVENT_WIN } from './world.js';
import { BUILDINGS, RECIPES, canAfford, missingCost, payCost } from './craft.js';
import { ACTION_BESTIARY, ACTION_CONFIRM, ACTION_CRAFT, ACTION_PAUSE, createInput } from './input.js';
import { createRenderer, SCREEN_BESTIARY, SCREEN_CRAFT, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);

// Debug hooks for the headless playtest only: a read-only snapshot and a
// direct step function. Not part of the game UI.
window.__tidebreakState = () => ({ day: world.state.day, dayTime: +world.state.dayTime.toFixed(1), isNight: world.state.isNight, health: Math.round(world.state.health), hunger: Math.round(world.state.hunger), tide: +world.state.tide.toFixed(2), creatures: world.state.creatures.length, wood: world.state.inv.wood, fire: Math.round(world.state.fire.fuel), over: world.state.over });
window.__tidebreakStep = (dt, input, harmless) => world.step(dt, input, harmless);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off: the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else {
      document.title = 'SHOT:' + name;
      window.__shotReady = true;
    }
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let lastSelMy = 0;

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Playing. Survive 7 nights, or sail out on the raft.');
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (world.state.nightsHeld > best) {
      best = world.state.nightsHeld;
      saveBest(best);
    }
    announce(`${world.state.overTitle}. Nights held ${world.state.nightsHeld}.`);
  }

  // Recipes that raise a building, and the immediate effect of the rest.
  const BUILD_MAP = { Campfire: 'campfire', 'Stilt Hut': 'stilt-hut', 'Tide Wall': 'tide-wall', 'Fish Trap': 'fish-trap', 'Smoke Rack': 'smoke-rack', 'Spike Row': 'spike-row', 'Lantern Post': 'lantern-post', Lookout: 'lookout', 'Store Chest': 'store-chest', 'Drying Rack': 'drying-rack', 'Water Still': 'water-still', 'Reed Fence': 'reed-fence', Workbench: 'workbench', Kiln: 'kiln', Beacon: 'beacon' };
  const EFFECTS = { 'Cooked Fish': { hunger: 30 }, 'Smoked Eel': { hunger: 40 }, 'Fish Stew': { hunger: 45, warmth: 10 }, 'Salted Meat': { hunger: 35 }, Waybread: { hunger: 20 }, Bandage: { health: 25 }, Salve: { health: 10 }, Poultice: { health: 20 }, 'Warm Tea': { warmth: 20 }, 'Hide Coat': { warmth: 30 }, 'Wool Blanket': { warmth: 30 }, Torch: { oil: 1 } };

  function craftSelected() {
    const recipe = RECIPES[world.state.selectedRecipe || 0];
    if (!recipe) return;
    if (recipe.name === 'Raft Hull') {
      if (world.buildRaftStage()) { world.state.made += 1; announce(`Raft stage ${world.state.raftStage}/5 done.`); }
      else announce('Need more for the raft stage.');
      return;
    }
    const bid = BUILD_MAP[recipe.name];
    if (bid) {
      const b = BUILDINGS.find((x) => x.id === bid);
      if (b && world.build(bid, b.cost)) { world.state.made += 1; announce(`Built ${recipe.name}.`); }
      else announce(`Need more for ${recipe.name}.`);
      return;
    }
    if (!canAfford(world.state.inv, recipe.cost)) {
      announce(`Need more: ${missingCost(world.state.inv, recipe.cost)}.`);
      return;
    }
    payCost(world.state.inv, recipe.cost);
    const eff = EFFECTS[recipe.name] || {};
    if (eff.hunger) world.state.hunger = Math.min(100, world.state.hunger + eff.hunger);
    if (eff.health) world.state.health = Math.min(100, world.state.health + eff.health);
    if (eff.warmth) world.state.warmth = Math.min(100, world.state.warmth + eff.warmth);
    if (eff.oil) world.state.inv.oil = (world.state.inv.oil || 0) + 1;
    world.state.made += 1;
    announce(`Made ${recipe.name}.`);
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) {
      startGame();
      return;
    }
    if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
    if (actions & ACTION_CRAFT && screen === SCREEN_PLAY) {
      screen = SCREEN_CRAFT;
      announce('Recipe book. Every recipe answers a danger.');
    } else if (actions & ACTION_CRAFT && screen === SCREEN_CRAFT) {
      screen = SCREEN_PLAY;
    }
    if (actions & ACTION_BESTIARY && screen === SCREEN_PLAY) {
      screen = SCREEN_BESTIARY;
      announce('Bestiary. Every creature has one counter.');
    } else if (actions & ACTION_BESTIARY && screen === SCREEN_BESTIARY) {
      screen = SCREEN_PLAY;
    }
  }

  function step() {
    if (screen === SCREEN_TITLE) return;
    const move = input.move();
    const one = input.takeOneShots();
    const events = world.step(STEP, {
      mx: move.mx, my: move.my, run: move.run,
      attack: input.attackHeld(), gather: one.gather, feed: one.feed,
    }, false);
    if (one.eat) world.eatFish();
    if (events & EVENT_HIT) announce(`Hit. Health ${Math.round(world.state.health)}.`);
    if (events & EVENT_DAWN) announce(`Dawn of day ${world.state.day}.`);
    if (events & (EVENT_OVER | EVENT_WIN)) endGame();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_CRAFT) {
      // W/S (or arrows) move the recipe selection; E crafts the selected one.
      const mv = input.move();
      if (mv.my !== 0 && lastSelMy === 0) {
        const total = RECIPES.length;
        world.state.selectedRecipe = (((world.state.selectedRecipe || 0) + mv.my) % total + total) % total;
      }
      lastSelMy = mv.my;
      const one = input.takeOneShots();
      if (one.gather) craftSelected();
    } else {
      lastSelMy = 0;
    }
    if (screen === SCREEN_PLAY) {
      while (accumulator >= STEP && screen === SCREEN_PLAY) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, best);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Tidebreak. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
