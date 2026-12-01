// The 12 creatures of the tide. Each has HP, bite, a habit, and one named
// counter — the counter is the whole game: learn it or lose the fire.
export const CREATURES = [
  { id: 'brine-hound', name: 'Brine Hound', hp: 30, bite: 8, speed: 52, habit: 'Night hunter · circles the fire ring', counter: 'Torchlight holds it — spear in the ring', color: '#7fb3d5', eyes: '#ffd166', drop: 'hide' },
  { id: 'shallow-eel', name: 'Shallow Eel', hp: 12, bite: 5, speed: 64, habit: 'Rides the flood · strikes from the shallows', counter: 'Fish trap catches it — food or lamp oil', color: '#5ec8a7', eyes: '#e8f6f3', drop: 'eel' },
  { id: 'gull-thief', name: 'Gull Thief', hp: 8, bite: 0, speed: 90, habit: 'Day thief · steals from chests and drying racks', counter: 'Kill it to get the loot back', color: '#e8e8e8', eyes: '#222222', drop: 'feather' },
  { id: 'mud-crab', name: 'Mud Crab', hp: 40, bite: 10, speed: 30, habit: 'Day hunter · charges in a straight line', counter: 'Step aside, then strike', color: '#d97b4f', eyes: '#1a1a1a', drop: 'meat' },
  { id: 'drowned-wisp', name: 'Drowned Wisp', hp: 10, bite: 6, speed: 70, habit: 'Night hunter · drifts toward any light', counter: 'A lantern post draws it off your fire', color: '#9be7ff', eyes: '#ffffff', drop: 'glowcap' },
  { id: 'salt-adder', name: 'Salt Adder', hp: 16, bite: 12, speed: 58, habit: 'Night hunter · venom slows you', counter: 'A salve cures the venom', color: '#a3e635', eyes: '#111111', drop: 'venom' },
  { id: 'tide-leech', name: 'Tide Leech', hp: 14, bite: 4, speed: 44, habit: 'Latches on in the flood · drains warmth', counter: 'Burn it off at the fire', color: '#7a5c8e', eyes: '#ffd166', drop: 'none' },
  { id: 'storm-petrel', name: 'Storm Petrel', hp: 18, bite: 7, speed: 96, habit: 'Storm bird · swoops and snuffs torches', counter: 'A roofed hearth keeps the flame', color: '#cbd5e1', eyes: '#f97316', drop: 'feather' },
  { id: 'coral-wight', name: 'Coral Wight', hp: 70, bite: 18, speed: 38, habit: 'Night hunter · ignores torches, only fire burns it', counter: 'Only the campfire burns it', color: '#fb7185', eyes: '#ffe4e6', drop: 'coral' },
  { id: 'fog-heron', name: 'Fog Heron', hp: 45, bite: 14, speed: 55, habit: 'Fog hunter · strikes from the mist', counter: 'A bell rings before it comes', color: '#94a3b8', eyes: '#fde68a', drop: 'feather' },
  { id: 'reef-shark', name: 'Reef Shark', hp: 60, bite: 12, speed: 60, habit: 'Flood hunter · patrols the drowned flats', counter: 'A harpoon from high ground', color: '#64748b', eyes: '#ffffff', drop: 'meat' },
  { id: 'tide-mother', name: 'Tide Mother', hp: 300, bite: 30, speed: 26, habit: 'Boss · leads the flood on night 7', counter: 'The raft — or the beacon lamp', color: '#0ea5e9', eyes: '#fef08a', drop: 'none', boss: true },
];

export function creatureById(id) {
  return CREATURES.find((c) => c.id === id);
}

// Tonight's roster: count creatures, weighted toward the night's theme,
// with the boss leading on night 7.
export function rosterForNight(night, rng) {
  const count = [0, 2, 4, 6, 8, 11, 15, 20][night] || 2;
  const pool = ['brine-hound', 'shallow-eel', 'mud-crab', 'drowned-wisp', 'salt-adder', 'tide-leech', 'storm-petrel', 'coral-wight', 'fog-heron', 'reef-shark'];
  const roster = [];
  for (let i = 0; i < count; i += 1) roster.push(rng.pick(pool));
  if (night === 7) roster.unshift('tide-mother');
  return roster;
}

// What the boss does next: four telegraphed moves with timers.
export function bossIntent(boss, secondsToDawn) {
  if (boss !== 'tide-mother') return null;
  return [
    { text: 'RISE WITH THE FLOOD — crest +0.4 m', at: Math.max(4, secondsToDawn - 50) },
    { text: 'CALL THE SHALLOWS — 6 eels ride in', at: Math.max(3, secondsToDawn - 35) },
    { text: 'DROWN THE LOW FIRE — 2 s on it', at: Math.max(2, secondsToDawn - 18) },
    { text: 'LEAVE AT DAWN', at: Math.max(1, secondsToDawn) },
  ];
}
