// Static UI review: the real index.html/site.css/qr.js/inline script without the 3D engine
// (software WebGL in this VM takes minutes per frame), over a real still of the place.
//   node qa-static.mjs [--id udon] [--phone]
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
const root = path.resolve(String(opt('root', HERE)));
const id = String(opt('id', 'udon'));
const phone = args.includes('--phone');
const out = DIR;
fs.mkdirSync(out, { recursive: true });

const server = await serve({ port: 0, root });
const browser = await chromium.launch({
  headless: true,
  args: ['--no-sandbox', '--force-color-profile=srgb'],
  env: { ...process.env, LD_LIBRARY_PATH: '/tmp/sysroot/usr/lib/x86_64-linux-gnu:/tmp/sysroot/lib/x86_64-linux-gnu', FONTCONFIG_FILE: '/tmp/fonts.conf' },
});
const ctxOpt = phone
  ? { ...devices['iPhone 14'], defaultBrowserType: undefined, deviceScaleFactor: 2, viewport: { width: 390, height: 844 } }
  : { viewport: { width: 960, height: 600 }, deviceScaleFactor: 1 };
const context = await browser.newContext(ctxOpt);
const page = await context.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push('error: ' + (e.stack || e.message).slice(0, 300)));
await page.route(/\/js\/main\.js(\?|$)/, (r) => r.abort());
const tag = phone ? 'phone' : 'desk';
const shot = async (name) => {
  await page.screenshot({ path: path.join(out, `${tag}-${name}.png`), timeout: 30000 });
  console.log('shot', `${tag}-${name}.png`);
};
await page.goto(server.url + '?q=1#' + id, { waitUntil: 'load', timeout: 30000 });
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(500);

const bg = fs.readFileSync(path.join(out, 'after-udon-clean.png')).toString('base64');
await page.evaluate((bg) => {
  const $ = (i) => document.getElementById(i);
  document.documentElement.style.background = `#0b0f14 url(data:image/png;base64,${bg}) center/cover no-repeat`;
  document.body.style.background = `#0b0f14 url(data:image/png;base64,${bg}) center/cover no-repeat`;
  $('c').style.visibility = 'hidden';
  $('load').style.display = 'none';
  $('hint')?.classList.add('gone');
  for (const c of ['rest', 'invite', 'clean', 'bare']) document.body.classList.remove(c);
  // data that the engine fills at run time (sample of the real labels)
  document.title = 'หนองประจักษ์ – อุดรธานี';
  document.querySelector('h1[data-city=name]').textContent = 'อุดรธานี';
  $('whereName').textContent = 'หนองประจักษ์';
  $('whereTh').textContent = 'Nong Prajak Park';
  $('fact').textContent = 'เดิมชื่อหนองนาเกลือ มีมาก่อนตั้งเมือง เปิดหลังทุ่มกลับมาลอยน้ำเมื่อ 2 ส.ค. 2568';
  const names = ['หนองประจักษ์', 'ทุ่งศรีเมือง', 'ศาลหลักเมือง', 'อนุสาวรีย์หลวงประจำ-', 'ศาลเจ้าปู่-ย่า', 'สวนหนองบัว', 'วัดโพธิ์สมภรณ์', 'ยุติ761วานิช', 'สถานีรถไฟอุดรธานี', 'เซ็นทรัล อุดร', 'หนองสิม', 'สนามบินอุดรธานี'];
  const places = $('places');
  if (!places.children.length) {
    places.append(...names.map((n, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = n;
      b.dataset.id = 'p' + i;
      if (i === 0) b.setAttribute('aria-current', 'true');
      return b;
    }));
  }
  const shots = $('shots');
  if (!shots.children.length) {
    for (const [n, s] of [['บินผ่านหนองประจักษ์', 8], ['ทุ่งศรีเมืองยามเย็น', 9], ['ศาลหลักเมือง', 7], ['วัดโพธิ์สมภรณ์', 8]]) {
      const li = document.createElement('li'), b = document.createElement('button'), t = document.createElement('small');
      b.type = 'button';
      b.textContent = n;
      t.textContent = s + ' วินาที';
      b.append(t);
      li.append(b);
      shots.append(li);
    }
  }
}, bg);
await page.waitForTimeout(300);
console.log('DOM', JSON.stringify(await page.evaluate(() => ({
  body: document.body.className,
  tools: [...document.querySelectorAll('#tools button')].map((b) => { const r = b.getBoundingClientRect(); return [b.id, Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)]; }),
  bar: [...document.querySelectorAll('#bar button')].filter((b) => !b.hidden).map((b) => { const r = b.getBoundingClientRect(); return [b.id, Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)]; }),
  overflowX: document.documentElement.scrollWidth > innerWidth,
}))));
await shot('main');

await page.click('#goto');
await page.waitForTimeout(300);
await shot('places');
await page.click('#goto');
await page.waitForTimeout(200);

await page.click('#more');
await page.evaluate(() => document.body.classList.add('more')); // the engine adds this class on click
await page.waitForTimeout(300);
await shot('settings');
const sheet = await page.evaluate(() => {
  const r = document.querySelector('#tune')?.getBoundingClientRect();
  const vis = (s) => [...document.querySelectorAll(s)].map((e) => { const b = e.getBoundingClientRect(); return [e.id || e.textContent.trim().slice(0, 14), Math.round(b.x), Math.round(b.y), Math.round(b.width), Math.round(b.height)]; });
  return { tune: r && [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)], rows: vis('#tune h2, #tune button, #hide'), body: document.body.className };
});
console.log('SETTINGS', JSON.stringify(sheet));
await page.click('#more');
await page.evaluate(() => document.body.classList.remove('more'));
await page.waitForTimeout(200);

await page.click('#shoot');
await page.waitForTimeout(300);
await shot('shots');
await page.click('#studioClose');
await page.waitForTimeout(200);

await page.click('#help');
await page.waitForTimeout(300);
await shot('about');
const share = await page.evaluate(() => ({
  open: document.querySelector('#about').open,
  url: document.querySelector('#shareUrl')?.textContent,
  qrSvg: !!document.querySelector('#qrbox svg'),
  qrBox: (() => { const b = document.querySelector('#qrbox')?.getBoundingClientRect(); return b && [Math.round(b.x), Math.round(b.y), Math.round(b.width), Math.round(b.height)]; })(),
  focus: document.activeElement?.id || document.activeElement?.tagName,
}));
console.log('SHARE', JSON.stringify(share));
const qrEl = await page.$('#qrbox');
if (qrEl) await qrEl.screenshot({ path: path.join(out, `${tag}-qr.png`) });
await page.click('#copy');
await page.waitForTimeout(200);
console.log('COPY label:', await page.evaluate(() => document.querySelector('#copy').textContent));
const aboutRect = await page.evaluate(() => { const b = document.querySelector('#about').getBoundingClientRect(); return [Math.round(b.x), Math.round(b.y), Math.round(b.width), Math.round(b.height), innerWidth, innerHeight]; });
console.log('ABOUT rect', JSON.stringify(aboutRect));
console.log('ERRORS', JSON.stringify(errors));
await browser.close();
server.close?.();
