// TIDEBREAK — configuration. One tide, one camp, seven nights.
// All numbers are game design, not borrowed from any other entry.
export const STEP = 1 / 60;
export const VIEW_W = 1280;
export const VIEW_H = 800;

export const BEST_KEY = 'tidebreak-best-nights';

// A full day: 75 s of daylight, 60 s of night. Seven nights, then the seventh dawn.
export const DAY_LEN = 75;
export const NIGHT_LEN = 60;
export const TOTAL_NIGHTS = 7;

// The camp sits on the rise (y < CAMP_LINE is high ground, safe from the flood).
export const CAMP = { x: 640, y: 380 };
export const CAMP_LINE = 470; // below this line the ground floods at high tide
export const SEA_LINE = 700; // below this line is open water

export const PLAYER = { speed: 175, runSpeed: 260, radius: 14, attackRange: 78, attackDamage: 14, attackCooldown: 0.45 };

export const WEATHERS = [
  { name: 'CLEAR', effect: 'Calm sea · fires burn true', tideBonus: 0, fireMult: 1, sight: 1 },
  { name: 'SEA FOG', effect: 'Sight halved · creatures come closer unseen', tideBonus: 0.2, fireMult: 1, sight: 0.5 },
  { name: 'STORM SURGE', effect: 'Tide +0.8 m · fires burn 1.5x faster', tideBonus: 0.8, fireMult: 1.5, sight: 0.8 },
  { name: 'KING TIDE', effect: 'Crest +0.5 m · low fires drown', tideBonus: 0.5, fireMult: 1.2, sight: 0.9 },
  { name: 'SALT GALE', effect: 'Wind leans the fire · warmth drains faster', tideBonus: 0.1, fireMult: 1.3, sight: 0.9 },
];

// The seven nights: name, creature count, boss (null except night 7), printed answer.
export const NIGHTS = [
  { n: 1, name: 'FIRST FLOOD', count: 2, boss: null, answer: 'A campfire and a spear' },
  { n: 2, name: "GULL'S CRY", count: 4, boss: null, answer: 'A lantern post and a snare' },
  { n: 3, name: "SALT ADDER'S NIGHT", count: 6, boss: null, answer: 'A salve and a spike row' },
  { n: 4, name: 'FOG HERON', count: 8, boss: null, answer: 'A roofed hearth and a bell' },
  { n: 5, name: 'CORAL WIGHT', count: 11, boss: null, answer: 'A tide wall and a harpoon' },
  { n: 6, name: 'REEF SHARK', count: 15, boss: null, answer: 'A stilt hut and a smoke rack' },
  { n: 7, name: 'TIDE MOTHER', count: 20, boss: 'tide-mother', answer: 'The raft — or the beacon lamp' },
];

export const TWIST = 'THE TIDE TAKES THE CAMP TWICE A DAY — build high, fish the low tide, sail out on the seventh dawn.';
export const TITLE = 'TIDEBREAK';
export const SUBTITLE = '7 nights or sail out on the raft · 12 creatures · 40 recipes · 16 builds · 4 weathers · 5 tide stages';

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
