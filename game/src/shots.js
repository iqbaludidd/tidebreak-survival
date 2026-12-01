// The screenshot scenes behind ?shot=night|day|craft|win.
// Each one stages a real world state with the real rules (seeded), then the
// real renderer paints it — so the frame is what the game really looks like
// and the same seed always gives the same frame.
import { SCREEN_CRAFT, SCREEN_OVER, SCREEN_PLAY } from './render.js';

export function stageShot(name, world) {
  if (name === 'day') {
    world.stageDay();
    return { screen: SCREEN_PLAY, best: 6 };
  }
  if (name === 'craft') {
    world.stageDay();
    return { screen: SCREEN_CRAFT, best: 6 };
  }
  if (name === 'win') {
    world.stageWin();
    return { screen: SCREEN_OVER, best: 7 };
  }
  world.stageNight();
  return { screen: SCREEN_PLAY, best: 6 };
}
