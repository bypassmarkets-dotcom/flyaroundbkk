// QA for the Udon Thani 3D site: loads every place, checks errors, measures canvas resolution and takes pictures.
//   node qa-udon.mjs [--tag before|after] [--only id,id] [--root DIR] [--interactive] [--phone]
import fs from 'node:fs';
import path from 'node:path';
import { chromium, devices } from 'playwright';
import { fileURLToPath } from 'node:url';
import { serve } from '../../tools/serve.mjs';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const HERE = path.resolve(DIR, '..'); // udon-thani/
// headless Chromium in a bare VM may need libs and fonts from /tmp/sysroot (not needed on a normal machine)
const extraEnv = fs.existsSync('/tmp/sysroot/usr/lib/x86_64-linux-gnu')
  ? { LD_LIBRARY_PATH: '/tmp/sysroot/usr/lib/x86_64-linux-gnu:/tmp/sysroot/lib/x86_64-linux-gnu', FONTCONFIG_FILE: '/tmp/fonts.conf' }
  : {};

const args = process.argv.slice(2);
const opt = (k, d) => {
  const i = args.indexOf('--' + k);
  return i >= 0 ? args[i + 1] || true : d;
};
const tag = opt('tag', 'shot');
const only = String(opt('only', '')).split(',').filter(Boolean);
const root = path.resolve(String(opt('root', HERE)));
const interactive = args.includes('--interactive');
const phone = args.includes('--phone');
const noshot = args.includes('--noshot');
const out = DIR;
fs.mkdirSync(out, { recursive: true });

const PLACES = ['udon', 'lotus', 'khamchanod', 'banchiang', 'wangsammo'];
const server = await serve({ port: 0, root });
const browser = await chromium.launch({
  headless: true,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-sandbox', '--disable-gpu-watchdog', '--no-sandbox'],
  env: { ...process.env, ...extraEnv },
});
const ctxOpt = phone
  ? { ...devices['iPhone 14'], defaultBrowserType: undefined, deviceScaleFactor: 2 }
  : { viewport: { width: 480, height: 270 }, deviceScaleFactor: phone ? 2 : 1 };
let bad = 0;
for (const id of PLACES) {
  if (only.length && !only.includes(id)) continue;
  const context = await browser.newContext(ctxOpt);
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push('error: ' + (e.stack || e.message).slice(0, 400)));
  page.on('console', (m) => {
    if (m.type() !== 'error') return;
    const from = m.location().url || '';
    if (/Failed to load resource/.test(m.text()) && /favicon|fonts\.g/.test(from)) return;
    errors.push(`console: ${m.text().slice(0, 300)} ${from}`);
  });
  const q = interactive ? '?lite&lens=clean&q=0.3' : '?lite&still&lens=clean&h=15&q=1';
  const url = server.url + q + '#' + id;
  const t0 = Date.now();
  try {
    await page.goto(url, { timeout: 200000 });
    if (interactive) {
      await page.waitForFunction(() => document.querySelector('#load.done') && window.B?.gov, null, { timeout: 200000, polling: 300 });
      await page.waitForTimeout(2500);
    } else {
      await page.waitForFunction(() => document.title === 'ready' && window.B, null, { timeout: 200000, polling: 300 });
      await page.waitForTimeout(1000);
    }
    const info = await page.evaluate(() => {
      const c = document.getElementById('c');
      const Q = window.B?.E?.Q;
      return {
        id: CITY_BASE?.split('/').filter(Boolean).pop(),
        canvas: [c.width, c.height],
        css: [c.clientWidth, c.clientHeight],
        dpr: devicePixelRatio,
        gov: window.B?.gov ? { level: B.gov.level, rungs: B.gov.rungs, pace: Math.round(B.gov.pace || 0) } : null,
        spots: window.B?.SPOTS?.length,
        scale: Q?.scale ?? null,
        out: Q?.out ?? null,
        lens: window.B?.mods?.lens?.settings ? { motion: B.mods.lens.settings.motion, dof: B.mods.lens.settings.dof, cur: B.mods.lens.current } : null,
        refine: window.__refine || null,
      };
    });
    const file = path.join(out, `${tag}-${id}${phone ? '-phone' : ''}${interactive ? '-live' : ''}.png`);
    if (!noshot) await page.screenshot({ path: file, timeout: 60000 });
    console.log(id, `${((Date.now() - t0) / 1000).toFixed(0)}s`, JSON.stringify(info));
  } catch (e) {
    errors.push('gave up: ' + e.message.slice(0, 300) + ' / ' + (await page.evaluate(() => document.querySelector('#loadText')?.textContent).catch(() => '')));
  }
  for (const e of [...new Set(errors)]) console.log('  !', e);
  bad += errors.length;
  await context.close();
}
await browser.close();
await server.close();
console.log(bad ? 'NOT GOOD' : 'good');
process.exit(bad ? 1 : 0);
