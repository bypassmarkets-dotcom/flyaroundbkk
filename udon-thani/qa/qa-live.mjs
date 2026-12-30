// Live check on the real interactive page: engine loads, sound toggle runs without errors, film preset keeps motion blur off.
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import { fileURLToPath } from 'node:url';
import { serve } from '../../tools/serve.mjs';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const HERE = path.resolve(DIR, '..'); // udon-thani/
// headless Chromium in a bare VM may need libs and fonts from /tmp/sysroot (not needed on a normal machine)
const extraEnv = fs.existsSync('/tmp/sysroot/usr/lib/x86_64-linux-gnu')
  ? { LD_LIBRARY_PATH: '/tmp/sysroot/usr/lib/x86_64-linux-gnu:/tmp/sysroot/lib/x86_64-linux-gnu', FONTCONFIG_FILE: '/tmp/fonts.conf' }
  : {};

const root = HERE;
const server = await serve({ port: 0, root });
const browser = await chromium.launch({
  headless: true,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-sandbox', '--disable-gpu-watchdog', '--no-sandbox', '--autoplay-policy=no-user-gesture-required'],
  env: { ...process.env, ...extraEnv },
});
const page = await browser.newPage({ viewport: { width: 960, height: 600 }, deviceScaleFactor: 1 });
const errors = [];
page.on('pageerror', (e) => errors.push('error: ' + (e.stack || e.message).slice(0, 300)));
page.on('console', (m) => m.type() === 'error' && errors.push('console: ' + m.text().slice(0, 200)));
const t0 = Date.now();
await page.goto(server.url + '?lite&lens=clean&q=0.12#udon', { timeout: 60000 });
await page.waitForFunction(() => document.querySelector('#load.done') && window.B?.gov, null, { timeout: 200000, polling: 300 });
await page.evaluate(() => { B.gov.frame = () => {}; B.E.Q.scale = 0.02; B.E.Q.out = 0; B.E.resize(innerWidth, innerHeight); });
await page.waitForTimeout(1500);
console.log('loaded in', ((Date.now() - t0) / 1000).toFixed(0) + 's');
const st = () => page.evaluate(() => ({
  refine: window.__refine || null,
  snd: document.querySelector('#snd').getAttribute('aria-pressed'),
  film: document.querySelector('#film').getAttribute('aria-pressed'),
  lens: { motion: B.mods.lens.settings.motion, preset: B.mods.lens.current, dof: B.mods.lens.settings.dof },
  audio: typeof AudioContext !== 'undefined',
  places: document.querySelectorAll('#places button').length,
  shots: document.querySelectorAll('#shots li').length,
  where: document.querySelector('#whereName')?.textContent,
  load: document.querySelector('#load').className,
}));
console.log('start', JSON.stringify(await st()));
await page.evaluate(() => document.getElementById('snd').click());
await page.waitForTimeout(2500);
console.log('after sound on', JSON.stringify(await st()));
await page.evaluate(() => document.getElementById('snd').click());
await page.waitForTimeout(1200);
console.log('after sound off', JSON.stringify(await st()));
await page.evaluate(() => document.getElementById('more').click());
await page.waitForTimeout(300);
await page.evaluate(() => document.getElementById('film').click());
await page.waitForTimeout(300);
console.log('after film toggle', JSON.stringify(await st()));
await page.evaluate(() => document.getElementById('film').click());
await page.evaluate(() => document.getElementById('more').click());
await page.waitForTimeout(300);
await page.evaluate(() => document.getElementById('goto').click());
await page.waitForTimeout(400);
const p = await page.evaluate(() => { const b = document.querySelector('#places button'); b.click(); return { t: b.textContent }; });
await page.waitForTimeout(1500);
console.log('place click', JSON.stringify(p), '->', await page.evaluate(() => ({ where: document.querySelector('#whereName')?.textContent, whereTh: document.querySelector('#whereTh')?.textContent, body: document.body.className })));
console.log('ERRORS', JSON.stringify(errors));
await browser.close();
server.close?.();
