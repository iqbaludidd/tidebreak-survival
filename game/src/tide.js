// The tide. Height in metres above the low-tide line, 0..~2.6.
// It rises twice a day: a slow sine over the day+night cycle, with a crest
// that grows every night and a bonus from the day's weather.
import { DAY_LEN, NIGHT_LEN, TOTAL_NIGHTS, WEATHERS } from './config.js';

// Tide height at a moment inside the current day (t seconds since dawn).
export function tideHeight(dayTime, dayIndex, weather) {
  const cycle = DAY_LEN + NIGHT_LEN;
  const phase = (dayTime / cycle) * Math.PI * 2;
  // Low at midday, high at dusk and again before dawn.
  const base = 1.0 + 0.8 * Math.sin(phase - Math.PI / 2 + 0.6);
  const nightGrow = 0.08 * Math.min(dayIndex, TOTAL_NIGHTS);
  return Math.max(0, base + nightGrow + (weather ? weather.tideBonus : 0));
}

// Tonight's crest (the highest water of the coming night) in metres.
export function tonightCrest(night, weather) {
  return 1.5 + 0.13 * night + (weather ? weather.tideBonus : 0);
}

// How far above tonight's crest the camp's fires stand, in metres.
// Fires on the rise (stilt hearth) stand 2.1 m; a low fire stands 0.9 m.
export function dryBy(fireHeight, crest) {
  return fireHeight - crest;
}

// Which weather the seeded world deals for a given day (1-based).
export function weatherForDay(rng, dayIndex) {
  // Deterministic per day: rotate through the list with a seeded shuffle offset.
  const order = [0, 2, 1, 4, 3, 2, 0];
  return WEATHERS[order[(dayIndex - 1) % order.length]];
}
