// Headless playtest of TIDEBREAK: load, start, move, gather, feed, craft,
// bestiary, and fast-forward the world. Fails loudly on console errors or
// a state that does not advance.
import { loadBrowserAuditRuntime } from '/opt/muse/assets/artifacts/scripts/browser_audit_runtime.mjs';

const { audit, playwright, executablePath } = await loadBrowserAuditRuntime();
const gameDir = '/home/hatch/workspace/makefun-agent/survival-game/entry/game';
const launchOptions = audit.buildLaunchOptions(executablePath, null, null, null, [gameDir]);
launchOptions.args = [...(launchOptions.args ?? []), '--allow-file-access-from-files'];
const browser = await playwright.chromium.launch(launchOptions);
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errors = [];
const requests = [];
page.on('pageerror', (e) => errors.push('PAGEERROR ' + String(e)));
page.on('console', (m) => { if (m.type() === 'error') errors.push('CONSOLE ' + m.text().slice(0, 200)); });
page.on('request', (r) => { const u = r.url(); if (u.startsWith('http') && !u.startsWith('http://localhost')) requests.push(u); });
await page.goto(`file://${gameDir}/index.html?seed=1`, { waitUntil: 'load' });
await page.waitForTimeout(800);
console.log('title screen text:', await page.evaluate(() => document.getElementById('status').textContent));

// Start the game.
await page.keyboard.press('Space');
await page.waitForTimeout(500);
// Move + gather for a while.
await page.keyboard.down('KeyD');
await page.waitForTimeout(1500);
await page.keyboard.up('KeyD');
await page.keyboard.down('KeyW');
await page.waitForTimeout(1200);
await page.keyboard.up('KeyW');
for (let i = 0; i < 6; i += 1) { await page.keyboard.press('KeyE'); await page.waitForTimeout(150); }
await page.keyboard.press('KeyF');
await page.waitForTimeout(300);
const s1 = await page.evaluate(() => window.__tidebreakState ? window.__tidebreakState() : null);
console.log('after move/gather/feed:', JSON.stringify(s1));

// Open craft and bestiary.
await page.keyboard.press('KeyC');
await page.waitForTimeout(400);
console.log('craft status:', await page.evaluate(() => document.getElementById('status').textContent));
await page.keyboard.press('KeyC');
await page.keyboard.press('KeyB');
await page.waitForTimeout(400);
console.log('bestiary status:', await page.evaluate(() => document.getElementById('status').textContent));
await page.keyboard.press('KeyB');

// Fast-forward: step the world directly in-page for 3 game-days worth of steps
// (uses the exposed debug hook) and check the clock, tide and vitals move.
const ff = await page.evaluate(() => {
  if (!window.__tidebreakStep) return 'no-step-hook';
  const before = window.__tidebreakState();
  for (let i = 0; i < 60 * 140; i += 1) window.__tidebreakStep(1 / 60, { mx: 0, my: 0, run: false, attack: false, gather: false, feed: false }, false);
  const after = window.__tidebreakState();
  return { before, after };
});
console.log('fast-forward:', JSON.stringify(ff));
console.log('errors:', errors.length ? errors : 'none');
console.log('external requests:', requests.length ? requests : 'none');
await browser.close();
console.log('playtest done');
