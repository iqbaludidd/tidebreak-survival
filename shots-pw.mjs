// Take the 4 deterministic screenshots of TIDEBREAK with Playwright.
// Usage: node shots-pw.mjs [night,day,craft,win]
import { loadBrowserAuditRuntime } from '/opt/muse/assets/artifacts/scripts/browser_audit_runtime.mjs';
import { writeFileSync } from 'node:fs';

const { audit, playwright, executablePath } = await loadBrowserAuditRuntime();
const gameDir = '/home/hatch/workspace/makefun-agent/survival-game/entry/game';
const outDir = '/home/hatch/workspace/makefun-agent/survival-game/entry/screenshots';
const launchOptions = audit.buildLaunchOptions(executablePath, null, null, null, [gameDir]);
launchOptions.args = [...(launchOptions.args ?? []), '--allow-file-access-from-files'];
const browser = await playwright.chromium.launch(launchOptions);
const names = process.argv[2] ? process.argv[2].split(',') : ['night', 'day', 'craft', 'win'];
const map = { night: '1-night', day: '2-day', craft: '3-craft', win: '4-win' };
for (const name of names) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  page.on('pageerror', (e) => console.log(name, 'PAGEERROR', String(e)));
  page.on('console', (m) => { if (m.type() === 'error') console.log(name, 'CONSOLE-ERR', m.text().slice(0, 200)); });
  await page.goto(`file://${gameDir}/index.html?shot=${name}&seed=1`, { waitUntil: 'load' });
  try {
    await page.waitForFunction((n) => document.title === 'SHOT:' + n, name, { timeout: 20000 });
  } catch { console.log(name, 'TIMEOUT waiting for title, got:', await page.title()); }
  await page.waitForTimeout(600);
  console.log(name, 'title=', await page.title(), 'shotReady=', await page.evaluate(() => window.__shotReady));
  const buf = await page.screenshot({ path: `${outDir}/${map[name]}.jpg`, type: 'jpeg', quality: 82 });
  console.log(name, 'bytes=', buf.length);
  await page.close();
}
await browser.close();
console.log('done');
