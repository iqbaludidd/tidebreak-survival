// Recipes and buildings. 40 recipes in 6 columns, every one grouped by the
// danger it answers; costs show have/need, and a missing ingredient is red.
// Costs are { wood, stone, fiber, hide, meat, eel, fish, berry, sand, glass, coral, feather, oil, flint }.
export const RECIPE_COLUMNS = [
  {
    name: 'TOOLS', answers: 'Gather faster, fight back', recipes: [
      { name: 'Stone Axe', cost: { flint: 1 }, text: 'Chop driftwood twice as fast' },
      { name: 'Stone Pick', cost: { flint: 2 }, text: 'Break stone and coral' },
      { name: 'Spear', cost: { flint: 1, fiber: 1 }, text: 'Answers the Brine Hound' },
      { name: 'Harpoon', cost: { flint: 2, fiber: 2 }, text: 'Answers the Reef Shark' },
      { name: 'Sling', cost: { hide: 1 }, text: 'Answers the Gull Thief' },
      { name: 'Fishing Line', cost: { fiber: 2 }, text: 'Fish the low tide' },
      { name: 'Ice Pick', cost: { flint: 1, stone: 1 }, text: 'Breaks the salt crust' },
    ],
  },
  {
    name: 'LIGHT', answers: 'Hold the dark back', recipes: [
      { name: 'Torch', cost: { wood: 1, fiber: 1 }, text: 'Light 40 paces, burns fast' },
      { name: 'Campfire', cost: { stone: 2 }, text: 'The heart of the camp' },
      { name: 'Lantern Post', cost: { glass: 2 }, text: 'Draws wisps off your fire' },
      { name: 'Glass Lantern', cost: { glass: 2, oil: 1 }, text: 'Light 90 paces, burns slow' },
      { name: 'Sun Mirror', cost: { glass: 3, stone: 2 }, text: 'Answers the Fog Heron' },
      { name: 'Decoy Fire', cost: { wood: 4, oil: 1 }, text: 'Light 130 paces, burns 2.5x — draws the Tide Mother' },
      { name: 'Roofed Hearth', cost: { stone: 4 }, text: 'Answers the Storm Petrel' },
    ],
  },
  {
    name: 'FOOD', answers: 'Eat, or the hunger eats you', recipes: [
      { name: 'Cooked Fish', cost: { fish: 1 }, text: '+30 Hunger' },
      { name: 'Smoked Eel', cost: { eel: 1 }, text: '+40 Hunger, keeps 3 days' },
      { name: 'Fish Stew', cost: { fish: 1, berry: 3 }, text: '+45 Hunger, +10 Warmth' },
      { name: 'Salted Meat', cost: { meat: 1, sand: 1 }, text: '+35 Hunger, never rots' },
      { name: 'Waybread', cost: { berry: 2 }, text: '+20 Hunger, eat while running' },
      { name: 'Snare', cost: { fiber: 2 }, text: 'Catches a gull or a crab' },
      { name: 'Drying Rack', cost: { wood: 2 }, text: 'Dries meat in the sun' },
    ],
  },
  {
    name: 'MEDICINE', answers: 'Bites, venom, cold', recipes: [
      { name: 'Bandage', cost: { fiber: 2 }, text: '+25 Health' },
      { name: 'Salve', cost: { berry: 1, fiber: 1 }, text: 'Cures adder venom' },
      { name: 'Poultice', cost: { berry: 2, sand: 1 }, text: '+40 Health over a night' },
      { name: 'Warm Tea', cost: { berry: 1 }, text: '+20 Warmth at once' },
      { name: 'Hide Coat', cost: { hide: 3 }, text: 'Warmth drains half as fast' },
      { name: 'Wool Blanket', cost: { fiber: 4 }, text: 'Sleep warm by the fire' },
    ],
  },
  {
    name: 'WALLS & CAMP', answers: 'Keep the flood and the hunters out', recipes: [
      { name: 'Reed Fence', cost: { fiber: 4 }, text: 'Slows the hounds' },
      { name: 'Tide Wall', cost: { stone: 6 }, text: 'Stands above the crest' },
      { name: 'Spike Row', cost: { flint: 2, wood: 2 }, text: 'Answers the Salt Adder' },
      { name: 'Stilt Hut', cost: { wood: 8, fiber: 2 }, text: 'The tide cannot drown it' },
      { name: 'Lookout', cost: { wood: 6 }, text: 'See the flood coming' },
      { name: 'Store Chest', cost: { wood: 4 }, text: 'A sturdy chest by the fire' },
      { name: 'Bell Post', cost: { wood: 2, stone: 1 }, text: 'Rings before dusk' },
    ],
  },
  {
    name: 'STATIONS & RAFT', answers: 'Build the way out', recipes: [
      { name: 'Workbench', cost: { stone: 2, flint: 1 }, text: 'Unlocks ember tools' },
      { name: 'Kiln', cost: { stone: 6 }, text: 'Fires glass from sand' },
      { name: 'Smoke Rack', cost: { wood: 4 }, text: 'Smokes fish for the voyage' },
      { name: 'Water Still', cost: { glass: 1, fiber: 2 }, text: 'A flask of water every dawn' },
      { name: 'Beacon', cost: { wood: 10, glass: 4 }, text: 'Light it and the ships see you' },
      { name: 'Raft Hull', cost: { wood: 10 }, text: 'Raft stage 1 of 5' },
    ],
  },
];

export const RECIPES = RECIPE_COLUMNS.flatMap((col) => col.recipes.map((r) => ({ ...r, column: col.name })));

// The 16 buildings that stand in the world (the raft is built in 5 stages).
export const BUILDINGS = [
  { id: 'campfire', name: 'Campfire', cost: { stone: 2 } },
  { id: 'stilt-hut', name: 'Stilt Hut', cost: { wood: 8, fiber: 2 } },
  { id: 'tide-wall', name: 'Tide Wall', cost: { stone: 6 } },
  { id: 'fish-trap', name: 'Fish Trap', cost: { fiber: 4 }, note: 'a fish every 90 s' },
  { id: 'smoke-rack', name: 'Smoke Rack', cost: { wood: 4 } },
  { id: 'spike-row', name: 'Spike Row', cost: { flint: 2, wood: 2 } },
  { id: 'lantern-post', name: 'Lantern Post', cost: { glass: 2 } },
  { id: 'lookout', name: 'Lookout', cost: { wood: 6 } },
  { id: 'store-chest', name: 'Store Chest', cost: { wood: 4 } },
  { id: 'drying-rack', name: 'Drying Rack', cost: { wood: 2 } },
  { id: 'water-still', name: 'Water Still', cost: { glass: 1, fiber: 2 } },
  { id: 'reed-fence', name: 'Reed Fence', cost: { fiber: 4 } },
  { id: 'workbench', name: 'Workbench', cost: { stone: 2, flint: 1 } },
  { id: 'kiln', name: 'Kiln', cost: { stone: 6 } },
  { id: 'beacon', name: 'Beacon', cost: { wood: 10, glass: 4 } },
  { id: 'raft', name: 'Raft', cost: { wood: 10 }, stages: 5 },
];

export const RAFT_STAGES = [
  { stage: 1, name: 'Hull', cost: { wood: 10 } },
  { stage: 2, name: 'Deck', cost: { wood: 8, fiber: 4 } },
  { stage: 3, name: 'Mast', cost: { wood: 6, fiber: 2 } },
  { stage: 4, name: 'Sail', cost: { fiber: 8, hide: 2 } },
  { stage: 5, name: 'Provisions', cost: { meat: 4, fish: 4 } },
];

export const RESOURCE_NAMES = ['wood', 'stone', 'fiber', 'hide', 'meat', 'eel', 'fish', 'berry', 'sand', 'glass', 'coral', 'feather', 'oil', 'flint'];

export function canAfford(inv, cost) {
  return Object.entries(cost).every(([k, v]) => (inv[k] || 0) >= v);
}

export function payCost(inv, cost) {
  Object.entries(cost).forEach(([k, v]) => { inv[k] -= v; });
}

export function costText(inv, cost) {
  return Object.entries(cost).map(([k, v]) => `${k} ${(inv[k] || 0)}/${v}`).join(' · ');
}

export function missingCost(inv, cost) {
  return Object.entries(cost).filter(([k, v]) => (inv[k] || 0) < v).map(([k, v]) => `${v - (inv[k] || 0)} ${k}`).join(', ');
}
