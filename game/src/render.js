// Drawing only: the world's state and the current screen in, pixels out.
// The 1280x800 playfield is scaled to fit the window. Teal salt-sea + amber
// fire palette — not a green fen, not an ember forest.
import { CAMP, CAMP_LINE, DAY_LEN, FONT, NIGHT_LEN, NIGHTS, SEA_LINE, SUBTITLE, TITLE, TOTAL_NIGHTS, TWIST, VIEW_H, VIEW_W } from './config.js';
import { CREATURES, bossIntent } from './creatures.js';
import { RECIPE_COLUMNS, RAFT_STAGES, canAfford, missingCost } from './craft.js';
import { gradeFor, nextGradeThreshold } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_CRAFT = 'craft';
export const SCREEN_BESTIARY = 'bestiary';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const INK = '#eef6f6';
const MUTED = '#9fc3c3';
const PANEL = 'rgba(6, 32, 40, 0.88)';
const PANEL_LINE = '#1e6f7a';
const AMBER = '#f59e0b';
const TEAL = '#0e7490';

function fmtClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const fonts = new Map();

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width; canvas.height = height;
    view.scale = Math.min(width / VIEW_W, height / VIEW_H);
    view.x = (width - VIEW_W * view.scale) / 2;
    view.y = (height - VIEW_H * view.scale) / 2;
  }

  function text(value, x, y, size, color, align = 'left', bold = false) {
    const key = `${size}${bold ? 'b' : ''}`;
    if (!fonts.has(key)) fonts.set(key, `${bold ? '700 ' : ''}${size}px ${FONT}`);
    ctx.font = fonts.get(key);
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.fillText(String(value), x, y);
  }

  function wrap(value, maxWidth, size, bold = false) {
    const key = `${size}${bold ? 'b' : ''}`;
    if (!fonts.has(key)) fonts.set(key, `${bold ? '700 ' : ''}${size}px ${FONT}`);
    ctx.font = fonts.get(key);
    const words = String(value).split(' ');
    const lines = [''];
    for (const w of words) {
      const test = lines[lines.length - 1] ? `${lines[lines.length - 1]} ${w}` : w;
      if (ctx.measureText(test).width > maxWidth && lines[lines.length - 1]) lines.push(w);
      else lines[lines.length - 1] = test;
    }
    return lines;
  }

  function panel(x, y, w, h, title) {
    ctx.fillStyle = PANEL;
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = PANEL_LINE;
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, w, h);
    if (title) {
      ctx.fillStyle = AMBER;
      ctx.fillRect(x, y, w, 22);
      text(title, x + 8, y + 16, 12, '#08222b', 'left', true);
    }
  }

  function bar(x, y, w, h, frac, color, label, value) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = color;
    ctx.fillRect(x, y, Math.max(0, Math.min(1, frac)) * w, h);
    text(label, x, y - 4, 11, INK, 'left', true);
    text(String(value), x + w, y - 4, 11, INK, 'right', true);
  }

  function drawGround(state) {
    const night = state.isNight;
    // High ground (camp rise), tidal flats, beach, open sea.
    ctx.fillStyle = night ? '#1d2f33' : '#c9b183';
    ctx.fillRect(0, 0, VIEW_W, CAMP_LINE);
    ctx.fillStyle = night ? '#274b4a' : '#b7a06e';
    ctx.fillRect(0, CAMP_LINE, VIEW_W, SEA_LINE - CAMP_LINE);
    ctx.fillStyle = night ? '#1c3a44' : '#8fb8a8';
    ctx.fillRect(0, SEA_LINE, VIEW_W, VIEW_H - SEA_LINE);
    // Scrub dots on the rise.
    ctx.fillStyle = night ? '#2f5d4a' : '#7d9b5a';
    for (let i = 0; i < 40; i += 1) {
      const x = (i * 173) % VIEW_W; const y = 40 + ((i * 97) % 380);
      ctx.fillRect(x, y, 5, 5);
    }
    // Tide water: rises from the sea line up the flats.
    const waterY = SEA_LINE - state.tide * 95;
    ctx.fillStyle = night ? 'rgba(14, 116, 144, 0.55)' : 'rgba(14, 165, 183, 0.5)';
    ctx.fillRect(0, Math.max(0, waterY), VIEW_W, VIEW_H - Math.max(0, waterY));
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(0, Math.max(0, waterY), VIEW_W, 2);
    text(`TIDE LINE ${state.tide.toFixed(1)} m`, 12, Math.max(14, waterY - 6), 11, '#d6f3f3', 'left', true);
    if (night) {
      ctx.fillStyle = 'rgba(4, 16, 32, 0.45)';
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    }
    // Sea fog tint.
    if (state.weather.name === 'SEA FOG') {
      ctx.fillStyle = 'rgba(180, 200, 205, 0.16)';
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    }
  }

  function drawNodes(state) {
    for (const n of state.nodes) {
      if (n.amount <= 0) continue;
      ctx.fillStyle = n.color;
      ctx.beginPath(); ctx.arc(n.x, n.y, 9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#08222b';
      ctx.beginPath(); ctx.arc(n.x, n.y, 4, 0, Math.PI * 2); ctx.fill();
      text(n.label, n.x, n.y - 14, 10, INK, 'center');
    }
  }

  function drawBuildings(state) {
    const names = { 'stilt-hut': 'STILT HUT', 'tide-wall': 'TIDE WALL', 'lantern-post': 'LANTERN', 'spike-row': 'SPIKES', lookout: 'LOOKOUT', 'fish-trap': 'FISH TRAP', 'smoke-rack': 'SMOKE RACK', 'store-chest': 'CHEST', beacon: 'BEACON', 'water-still': 'STILL', workbench: 'BENCH', 'drying-rack': 'DRYING RACK', campfire: 'FIRE' };
    for (const b of state.built) {
      ctx.fillStyle = '#5b4632';
      ctx.fillRect(b.x - 16, b.y - 12, 32, 24);
      ctx.fillStyle = '#8a6d4b';
      ctx.fillRect(b.x - 16, b.y - 12, 32, 6);
      text(names[b.id] || b.id.toUpperCase(), b.x, b.y - 18, 10, INK, 'center', true);
    }
    // Raft at the shore, stage by stage.
    const rx = 1080; const ry = 660;
    ctx.fillStyle = '#7c5a36';
    const raftW = 40 + state.raftStage * 14;
    ctx.fillRect(rx - raftW / 2, ry - 12, raftW, 24);
    if (state.raftStage >= 3) { ctx.fillRect(rx - 2, ry - 52, 4, 40); }
    if (state.raftStage >= 4) {
      ctx.fillStyle = '#f5f0dc';
      ctx.beginPath(); ctx.moveTo(rx, ry - 52); ctx.lineTo(rx + 26, ry - 14); ctx.lineTo(rx, ry - 14); ctx.closePath(); ctx.fill();
    }
    text(`RAFT ${state.raftStage}/5`, rx, ry - 60, 11, INK, 'center', true);
  }

  function drawFire(state) {
    const f = state.fire;
    if (!f.lit) {
      ctx.fillStyle = '#3a3a3a';
      ctx.beginPath(); ctx.arc(CAMP.x, CAMP.y, 12, 0, Math.PI * 2); ctx.fill();
      text('FIRE OUT — press F with wood', CAMP.x, CAMP.y - 26, 11, '#fca5a5', 'center', true);
      return;
    }
    const glow = ctx.createRadialGradient(CAMP.x, CAMP.y, 4, CAMP.x, CAMP.y, 110);
    glow.addColorStop(0, 'rgba(245, 158, 11, 0.55)');
    glow.addColorStop(1, 'rgba(245, 158, 11, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(CAMP.x, CAMP.y, 110, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f97316';
    ctx.beginPath(); ctx.arc(CAMP.x, CAMP.y, 12 + Math.sin(state.dayTime * 6) * 2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fde68a';
    ctx.beginPath(); ctx.arc(CAMP.x, CAMP.y, 6, 0, Math.PI * 2); ctx.fill();
    text(`FIRE ${Math.round((f.fuel / 150) * 100)}% · 1 wood = +18 s`, CAMP.x, CAMP.y - 26, 11, '#fde68a', 'center', true);
  }

  function drawPlayer(state) {
    const p = state.player;
    ctx.fillStyle = p.invuln > 0 ? 'rgba(255,255,255,0.6)' : '#38bdf8';
    ctx.beginPath(); ctx.arc(p.x, p.y, 14, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#08222b'; ctx.lineWidth = 2; ctx.stroke();
    // Spear.
    ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + p.facing * 26, p.y - 10); ctx.stroke();
    text('YOU', p.x, p.y - 22, 10, INK, 'center', true);
  }

  function drawCreatures(state) {
    for (const c of state.creatures) {
      ctx.fillStyle = c.flash > 0 ? '#ffffff' : c.def.color;
      ctx.beginPath(); ctx.arc(c.x, c.y, c.def.boss ? 30 : 13, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = c.def.eyes;
      ctx.beginPath(); ctx.arc(c.x - 4, c.y - 3, 2.5, 0, Math.PI * 2); ctx.arc(c.x + 4, c.y - 3, 2.5, 0, Math.PI * 2); ctx.fill();
      // HP bar.
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(c.x - 16, c.y - (c.def.boss ? 44 : 24), 32, 5);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(c.x - 16, c.y - (c.def.boss ? 44 : 24), 32 * Math.max(0, c.hp / c.def.hp), 5);
      text(c.def.name.toUpperCase(), c.x, c.y - (c.def.boss ? 50 : 30), 10, INK, 'center', true);
      if (c.def.boss) text('BOSS · 300 HP', c.x, c.y + 44, 11, '#fde68a', 'center', true);
    }
  }

  function drawHUD(state) {
    // Top banner: the one-sentence twist, on every shot.
    ctx.fillStyle = '#08222b';
    ctx.fillRect(0, 0, VIEW_W, 34);
    text(TITLE, 12, 23, 18, AMBER, 'left', true);
    text(TWIST, 640, 22, 12, INK, 'center');
    text(`DAY ${state.day} / 7`, 1268, 22, 12, INK, 'right', true);

    // Vitals, top-left.
    panel(12, 44, 250, 152, 'THE KEEPER');
    bar(22, 92, 180, 9, state.health / 100, '#ef4444', 'HEALTH', Math.round(state.health));
    bar(22, 116, 180, 9, state.hunger / 100, '#f59e0b', 'HUNGER', Math.round(state.hunger));
    bar(22, 140, 180, 9, state.thirst / 100, '#38bdf8', 'THIRST', Math.round(state.thirst));
    bar(22, 164, 180, 9, state.warmth / 100, '#fb923c', 'WARMTH', Math.round(state.warmth));
    text('STAMINA', 22, 186, 10, MUTED, 'left', true);
    ctx.fillStyle = '#a3e635';
    ctx.fillRect(82, 178, 120 * (state.stamina / 100), 5);

    // Clock + weather, top-center.
    const cycle = DAY_LEN + NIGHT_LEN;
    const toDawn = state.isNight ? cycle - state.dayTime : DAY_LEN - state.dayTime;
    panel(480, 44, 320, 56, state.isNight ? `NIGHT ${state.day} — ${state.nightName}` : `DAY ${state.day} — ${state.weather.name}`);
    text(state.isNight ? `Dawn in ${fmtClock(toDawn)}` : `Night in ${fmtClock(toDawn)}`, 490, 82, 13, INK, 'left', true);
    text(state.weather.effect, 490, 96, 10, MUTED, 'left');

    // Tide gauge, top-right.
    const crest = state.crest;
    const fireHeight = state.fire.stilt ? 3.4 : 0.9;
    const dryBy = fireHeight - crest;
    panel(1018, 44, 250, 128, 'THE TIDE');
    text(`TIDE ${state.tide.toFixed(1)} m · CREST ${crest.toFixed(1)} m`, 1028, 82, 12, INK, 'left', true);
    text(dryBy >= 0 ? `DRY BY ${dryBy.toFixed(1)} m — fires stand` : `DROWNED BY ${(-dryBy).toFixed(1)} m — low fires die`, 1028, 100, 11, dryBy >= 0 ? '#a3e635' : '#fca5a5', 'left', true);
    ctx.fillStyle = 'rgba(255,255,255,0.15)';
    ctx.fillRect(1028, 112, 230, 12);
    ctx.fillStyle = TEAL;
    ctx.fillRect(1028, 112, 230 * Math.min(1, state.tide / 3.6), 12);
    ctx.fillStyle = '#fca5a5';
    ctx.fillRect(1028 + 230 * Math.min(1, crest / 3.6) - 1, 108, 2, 20);
    text(`FIRE ${state.fire.lit ? Math.round((state.fire.fuel / 150) * 100) + '%' : 'OUT'} · ${state.fire.stilt ? 'STILT HEARTH' : 'LOW FIRE'}`, 1028, 142, 11, INK, 'left');
    text(`RAFT ${state.raftStage}/5 · ${state.raftStage >= 5 ? 'READY TO SAIL AT DAWN' : 'next: ' + RAFT_STAGES[Math.min(4, state.raftStage)].name}`, 1028, 160, 11, AMBER, 'left', true);

    // Tonight panel, left.
    const night = NIGHTS[Math.min(state.day, TOTAL_NIGHTS) - 1];
    panel(12, 208, 250, 132, `TONIGHT — NIGHT ${night.n}`);
    text(night.name, 22, 246, 13, INK, 'left', true);
    text(`Answer: ${night.answer}`, 22, 264, 11, AMBER, 'left');
    text(`${night.count} creatures come with the flood`, 22, 282, 11, INK, 'left');
    text(`Met ${Object.keys(state.met).length}/12 · Slain ${Object.values(state.slain).reduce((a, b) => a + b, 0)}`, 22, 300, 11, MUTED, 'left');
    text(`Made ${state.made}/40 · Built ${state.built.length}`, 22, 318, 11, MUTED, 'left');
    text(`Grade ${gradeFor(state.nightsHeld, state.feats)} — next: ${nextGradeThreshold(gradeFor(state.nightsHeld, state.feats))}`, 22, 334, 11, MUTED, 'left');

    // What stops them, right: up to 4 creatures, name + wrapped counter.
    const tonight = state.creatures.slice(0, 4);
    panel(1018, 184, 250, 212, 'WHAT STOPS THEM');
    let stopY = 222;
    if (tonight.length === 0) {
      text('No hunters yet — gather while', 1028, stopY, 11, INK, 'left');
      text('the tide is low.', 1028, stopY + 16, 11, INK, 'left');
      stopY += 32;
    } else {
      for (const c of tonight) {
        const d = Math.round(Math.hypot(c.x - state.player.x, c.y - state.player.y));
        text(`${c.def.name} — ${d} m`, 1028, stopY, 11, INK, 'left', true);
        stopY += 14;
        const lines = wrap(c.def.counter, 230, 10);
        for (const line of lines.slice(0, 2)) {
          text(line, 1028, stopY, 10, MUTED, 'left');
          stopY += 13;
        }
        stopY += 4;
      }
      if (state.creatures.length > 4) {
        text(`…and ${state.creatures.length - 4} more in the flood`, 1028, stopY, 10, MUTED, 'left');
        stopY += 18;
      }
    }
    const boss = state.creatures.find((c) => c.def.boss);
    if (boss) {
      const intent = bossIntent('tide-mother', Math.max(1, (DAY_LEN + NIGHT_LEN) - state.dayTime));
      text('TIDE MOTHER — WHAT IT DOES NEXT', 1028, stopY, 10, '#fde68a', 'left', true);
      stopY += 14;
      intent.slice(0, 2).forEach((step) => {
        text(`· ${step.text} (${step.at}s)`, 1028, stopY, 10, INK, 'left');
        stopY += 14;
      });
    }

    // Hotbar, bottom-center.
    const slots = [
      ['WOOD', state.inv.wood], ['STONE', state.inv.stone], ['FIBER', state.inv.fiber], ['FISH', state.inv.fish],
      ['EEL', state.inv.eel], ['OIL', state.inv.oil], ['SPEAR', 1], ['FLASK', state.inv.berry],
    ];
    panel(440, 736, 400, 52, null);
    slots.forEach((s, i) => {
      const x = 448 + i * 49;
      ctx.fillStyle = i === 6 ? 'rgba(245,158,11,0.35)' : 'rgba(255,255,255,0.08)';
      ctx.fillRect(x, 744, 42, 36);
      ctx.strokeStyle = PANEL_LINE;
      ctx.strokeRect(x + 0.5, 744.5, 42, 36);
      text(s[0], x + 21, 758, 9, INK, 'center', true);
      text(String(s[1]), x + 21, 774, 11, AMBER, 'center', true);
    });
    text('[E] gather · [F] feed fire · [Q] eat · [C] recipes · [B] bestiary · WASD move · Shift run · Space attack', 640, 726, 11, MUTED, 'center');

    // Minimap, bottom-right.
    panel(1068, 620, 200, 104, 'SHORE MAP');
    const mx = 1072; const my = 648; const mw = 192; const mh = 66;
    ctx.fillStyle = '#12333d';
    ctx.fillRect(mx, my, mw, mh);
    ctx.fillStyle = TEAL;
    ctx.fillRect(mx, my + mh - 10, mw, 10);
    ctx.fillStyle = AMBER;
    ctx.fillRect(mx + ((CAMP.x / VIEW_W) * mw) - 2, my + ((CAMP.y / VIEW_H) * mh) - 2, 4, 4);
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath(); ctx.arc(mx + ((state.player.x / VIEW_W) * mw), my + ((state.player.y / VIEW_H) * mh), 3, 0, Math.PI * 2); ctx.fill();
    for (const c of state.creatures) {
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(mx + ((c.x / VIEW_W) * mw) - 2, my + ((c.y / VIEW_H) * mh) - 2, 4, 4);
    }
    let nearest = null; let nearestD = 1e9;
    for (const c of state.creatures) {
      const d = Math.hypot(c.x - state.player.x, c.y - state.player.y);
      if (d < nearestD) { nearestD = d; nearest = c; }
    }
    text(state.creatures.length ? `HUNTERS ${state.creatures.length} · nearest ${Math.round(nearestD)} m ${nearest.x >= state.player.x ? 'E' : 'W'}` : 'No hunters near the camp', 1078, 706, 10, INK, 'left');

    // Message line.
    if (state.messageTimer > 0) {
      text(state.message, 640, 712, 13, '#fde68a', 'center', true);
    }
  }

  function drawTally(state) {
    const t = state.dawnTally;
    if (!t) return;
    panel(440, 180, 400, 210, `DAWN OF DAY ${t.day} — TALLY`);
    const rows = [
      [`Gather 15 wood`, `${t.wood}/15`, t.wood >= 15],
      [`Catch 5 fish`, `${t.fish}/5`, t.fish >= 5],
      [`Build 2 things`, `${t.built}/2`, t.built >= 2],
      [`Recipes made`, `${t.made}/40`, false],
      [`Built total`, `${t.builtTotal}`, false],
      [`Creatures met`, `${t.met}/12`, false],
    ];
    rows.forEach((r, i) => {
      const y = 226 + i * 24;
      text(r[2] ? '✓' : '·', 460, y, 13, r[2] ? '#a3e635' : MUTED, 'left', true);
      text(r[0], 480, y, 12, INK, 'left');
      text(r[1], 820, y, 12, INK, 'right', true);
    });
    text(`GRADE ${t.grade} — next: ${t.next}`, 460, 380, 13, AMBER, 'left', true);
  }

  function drawCraft(state) {
    ctx.fillStyle = 'rgba(4, 20, 26, 0.92)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    text('40 RECIPES — EVERY RECIPE ANSWERS A DANGER', 640, 40, 20, AMBER, 'center', true);
    text('16 slots in your pack · click a recipe to make it · missing ingredients are red', 640, 64, 12, MUTED, 'center');
    const colW = 200; const gap = 8;
    let flat = 0;
    RECIPE_COLUMNS.forEach((col, ci) => {
      const x = 12 + ci * (colW + gap);
      panel(x, 84, colW, 560, col.name);
      text(col.answers, x + 8, 124, 10, MUTED, 'left');
      col.recipes.forEach((r, ri) => {
        const y = 142 + ri * 70;
        if (flat === (state.selectedRecipe || 0)) {
          ctx.strokeStyle = AMBER;
          ctx.lineWidth = 2;
          ctx.strokeRect(x + 3.5, y - 15.5, colW - 7, 66);
        }
        flat += 1;
        text(r.name, x + 8, y, 12, INK, 'left', true);
        const textLines = wrap(r.text, colW - 16, 10);
        textLines.slice(0, 2).forEach((line, li) => text(line, x + 8, y + 14 + li * 12, 10, MUTED, 'left'));
        const miss = Object.entries(r.cost).filter(([k, v]) => (state.inv[k] || 0) < v);
        const costStr = Object.entries(r.cost).map(([k, v]) => `${k} ${state.inv[k] || 0}/${v}`).join(' · ');
        text(costStr, x + 8, y + 38, 10, miss.length ? '#fca5a5' : '#a3e635', 'left');
        text(miss.length ? `missing: ${miss.map(([k, v]) => `${v - (state.inv[k] || 0)} ${k}`).join(', ')} · [NEED MORE]` : '[READY]', x + 8, y + 52, 10, miss.length ? '#fca5a5' : '#a3e635', 'left', true);
      });
    });
    text('RAFT — 5 stages: ' + RAFT_STAGES.map((s, i) => `${i + 1}. ${s.name} (${Object.entries(s.cost).map(([k, v]) => `${v} ${k}`).join(' + ')})`).join('  ·  '), 640, 676, 11, AMBER, 'center');
    text(`Raft now: stage ${state.raftStage}/5`, 640, 698, 12, INK, 'center', true);
    text('[C] close · [E] craft the selected recipe', 640, 730, 12, MUTED, 'center');
  }

  function drawBestiary(state) {
    ctx.fillStyle = 'rgba(4, 20, 26, 0.92)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    text(`BESTIARY — met ${Object.keys(state.met).length}/12`, 640, 40, 20, AMBER, 'center', true);
    text('Every creature has one counter. Learn it or lose the fire.', 640, 64, 12, MUTED, 'center');
    CREATURES.forEach((c, i) => {
      const col = i % 4; const row = Math.floor(i / 4);
      const x = 12 + col * 318; const y = 84 + row * 220;
      const met = !!state.met[c.id];
      panel(x, y, 306, 200, c.name.toUpperCase());
      ctx.fillStyle = met ? c.color : '#334155';
      ctx.beginPath(); ctx.arc(x + 30, y + 52, 18, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = c.eyes;
      ctx.beginPath(); ctx.arc(x + 24, y + 48, 3, 0, Math.PI * 2); ctx.arc(x + 36, y + 48, 3, 0, Math.PI * 2); ctx.fill();
      text(`HP ${c.hp} · bite ${c.bite}`, x + 58, y + 48, 12, INK, 'left', true);
      text(c.boss ? 'BOSS — leads the flood on night 7' : c.habit, x + 58, y + 66, 10, MUTED, 'left');
      text('Counter:', x + 12, y + 104, 11, AMBER, 'left', true);
      text(met ? c.counter : '??? — meet it first', x + 12, y + 122, 11, INK, 'left');
      text(`Slain: ${state.slain[c.id] || 0}`, x + 12, y + 150, 11, MUTED, 'left');
      if (c.id === 'shallow-eel') text('Eel = food OR 2 lamp oil', x + 12, y + 172, 10, '#5ec8a7', 'left');
    });
    text('[B] close', 640, 760, 12, MUTED, 'center');
  }

  function drawOver(state) {
    ctx.fillStyle = 'rgba(4, 20, 26, 0.94)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    const won = state.over !== 'lost';
    text(state.overTitle, 640, 120, 34, won ? AMBER : '#fca5a5', 'center', true);
    state.overLines.forEach((line, i) => {
      text(line, 640, 170 + i * 26, 14, i < 2 ? INK : MUTED, 'center', i < 2);
    });
    // Bestiary strip: all 12 creatures with slain counts.
    panel(140, 380, 1000, 190, 'THE TIDE — ALL 12 CREATURES');
    CREATURES.forEach((c, i) => {
      const col = i % 4; const row = Math.floor(i / 4);
      const x = 160 + col * 250; const y = 432 + row * 48;
      ctx.fillStyle = c.color;
      ctx.beginPath(); ctx.arc(x, y, 10, 0, Math.PI * 2); ctx.fill();
      text(`${c.name} — HP ${c.hp} · slain ${state.slain[c.id] || 0}`, x + 18, y + 4, 11, INK, 'left');
      text(c.counter, x + 18, y + 20, 10, MUTED, 'left');
    });
    text('Press Space to play again', 640, 620, 14, INK, 'center');
    text(TWIST, 640, 660, 12, MUTED, 'center');
  }

  function drawTitle(state, best) {
    ctx.fillStyle = '#08222b';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    // Sea + moon.
    ctx.fillStyle = '#0e7490';
    ctx.fillRect(0, 520, VIEW_W, 280);
    ctx.fillStyle = '#fde68a';
    ctx.beginPath(); ctx.arc(1060, 140, 46, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(245,158,11,0.5)';
    ctx.beginPath(); ctx.arc(640, 620, 90, 0, Math.PI * 2); ctx.fill();
    text(TITLE, 640, 200, 84, AMBER, 'center', true);
    text(TWIST, 640, 250, 16, INK, 'center');
    text(SUBTITLE, 640, 282, 13, MUTED, 'center');
    text('WASD move · Shift run · Space attack · E gather · F feed fire · Q eat', 640, 420, 14, INK, 'center');
    text('C recipes · B bestiary · Build high, fish the low tide, sail out on the seventh dawn', 640, 448, 14, INK, 'center');
    text('Press Space or click to start', 640, 520, 18, '#fde68a', 'center', true);
    text(`Best run: ${best} nights held`, 640, 560, 12, MUTED, 'center');
    text('1 eel = food OR 2 lamp oil · 1 wood = +18 s of fire OR a wall', 640, 600, 12, MUTED, 'center');
  }

  function draw(state, screen, best) {
    resize();
    ctx.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    ctx.fillStyle = '#08222b';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    if (screen === SCREEN_TITLE) { drawTitle(state, best); return; }
    drawGround(state);
    drawNodes(state);
    drawBuildings(state);
    drawFire(state);
    drawPlayer(state);
    drawCreatures(state);
    drawHUD(state);
    if (screen === SCREEN_CRAFT) drawCraft(state);
    else if (screen === SCREEN_BESTIARY) drawBestiary(state);
    else if (screen === SCREEN_OVER) drawOver(state);
    else {
      if (state.dawnTally && !state.isNight && state.dayTime < 12) drawTally(state);
      if (screen === SCREEN_PAUSED) {
        ctx.fillStyle = 'rgba(4,20,26,0.7)';
        ctx.fillRect(0, 0, VIEW_W, VIEW_H);
        text('PAUSED', 640, 400, 40, INK, 'center', true);
      }
    }
  }

  return { draw };
}
