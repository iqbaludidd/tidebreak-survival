// Keyboard and pointer input for TIDEBREAK.
// WASD/arrows move, Shift runs, Space attacks, E gathers, F feeds the fire,
// C opens the recipe book, B opens the bestiary, Q eats, Enter confirms.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_CRAFT = 4;
export const ACTION_BESTIARY = 8;

const MOVE = {
  ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1],
  ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0],
};

export function createInput(canvas) {
  const held = new Set();
  let actions = 0;
  let attackHeld = false;
  let gatherPressed = false;
  let feedPressed = false;
  let eatPressed = false;
  let click = null;
  let selDelta = 0;

  window.addEventListener('keydown', (event) => {
    if (MOVE[event.code]) { held.add(event.code); event.preventDefault(); return; }
    if (event.code === 'ShiftLeft' || event.code === 'ShiftRight') { held.add(event.code); return; }
    if (event.code === 'Space') { attackHeld = true; if (!event.repeat) actions |= ACTION_CONFIRM; event.preventDefault(); return; }
    if (event.code === 'Enter') { if (!event.repeat) actions |= ACTION_CONFIRM; return; }
    if (event.code === 'KeyE') { if (!event.repeat) gatherPressed = true; return; }
    if (event.code === 'KeyF') { if (!event.repeat) feedPressed = true; return; }
    if (event.code === 'KeyQ') { if (!event.repeat) eatPressed = true; return; }
    if (event.code === 'KeyC') { if (!event.repeat) actions |= ACTION_CRAFT; return; }
    if (event.code === 'KeyB') { if (!event.repeat) actions |= ACTION_BESTIARY; return; }
    if (event.code === 'KeyP' || event.code === 'Escape') { if (!event.repeat) actions |= ACTION_PAUSE; }
  });
  window.addEventListener('keyup', (event) => {
    held.delete(event.code);
    if (event.code === 'Space') attackHeld = false;
  });
  window.addEventListener('blur', () => { held.clear(); attackHeld = false; });
  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    click = { x: (event.clientX - rect.left) * (canvas.width / rect.width), y: (event.clientY - rect.top) * (canvas.height / rect.height) };
    attackHeld = true;
  });
  window.addEventListener('pointerup', () => { attackHeld = false; });

  return {
    move() {
      let mx = 0; let my = 0;
      for (const code of held) {
        const d = MOVE[code];
        if (d) { mx += d[0]; my += d[1]; }
      }
      return { mx, my, run: held.has('ShiftLeft') || held.has('ShiftRight') };
    },
    attackHeld() { return attackHeld; },
    takeOneShots() {
      const out = { gather: gatherPressed, feed: feedPressed, eat: eatPressed, click };
      gatherPressed = false; feedPressed = false; eatPressed = false; click = null;
      return out;
    },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
