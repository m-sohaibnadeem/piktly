// Takes the pictures for the galleries and the picture for sharing, and measures how tall each part is. Needs playwright.
//   node scripts/shots.mjs http://localhost:4173 [part…]     while `npx serve -l 4173 dist` is running
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const [, , at, ...only] = process.argv;
const root = path.resolve(import.meta.dirname, '..');
const out = path.join(root, 'public/shots');
fs.mkdirSync(out, { recursive: true });
const parts = JSON.parse(fs.readFileSync(path.join(root, 'src/content/names.json'), 'utf8'));
const pages = [
  ...fs.readFileSync(path.join(root, 'src/links.ts'), 'utf8').matchAll(/id: '(landing-[a-z]+)'/g),
].map((m) => m[1]);
const pictures = new Set([...parts.filter((p) => p.level === 'section').map((p) => p.name), ...pages]);
const ids = [...pictures, ...parts.filter((p) => p.level === 'background').map((p) => p.name)].filter(
  (n) => !only.length || only.includes(n),
);
const file = path.join(root, 'src/content/heights.json');
const heights = JSON.parse(fs.readFileSync(file, 'utf8'));
const browser = await chromium.launch();
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const light = await browser.newPage();
await light.goto('about:blank');
const webp = async (png, to, q) => {
  const data = await light.evaluate(
    async ([b, q]) => {
      const i = new Image();
      i.src = 'data:image/png;base64,' + b;
      await i.decode();
      const c = new OffscreenCanvas(i.width, i.height);
      c.getContext('2d').drawImage(i, 0, 0);
      const r = new FileReader();
      r.readAsDataURL(await c.convertToBlob({ type: 'image/webp', quality: q }));
      await new Promise((d) => {
        r.onload = d;
      });
      return r.result.split(',')[1];
    },
    [png.toString('base64'), q],
  );
  fs.writeFileSync(to, Buffer.from(data, 'base64'));
};
const jobs = ids.flatMap((id) =>
  (pictures.has(id) ? ['light', 'dark'] : ['light']).map((scheme) => ({ id, scheme })),
);
/** What is only a beginning at first is shown when somebody has begun. */
const AHEAD = {
  onboarding: async (p) => {
    await p.locator('.pkm-story input').fill('Nora');
    await p.keyboard.press('Enter');
    await wait(2500);
    await p.getByRole('button', { name: 'I build things' }).click();
    await p.mouse.move(2, 2);
  },
  'call-cover': async (p) => {
    await wait(4000);
    await p.getByRole('button', { name: 'Curls' }).click();
    await wait(3500);
    await p.getByRole('button', { name: 'Lift the paper' }).click();
    await p.mouse.move(2, 2);
  },
};
const work = async () => {
  for (let j; (j = jobs.shift());) {
    /* What is one line high is looked at from nearer. */
    const near = j.id === 'footer-line' ? 1.5 : 1;
    const c = await browser.newContext({
      viewport: { width: 1200 / near, height: 780 / near },
      deviceScaleFactor: 1.25 * near,
      colorScheme: j.scheme,
    });
    const p = await c.newPage();
    await p.goto(`${at}/stage/${j.id}`);
    await p.waitForSelector('#root > *');
    await p.addStyleTag({
      content:
        '#root > main:is(.show, .pricing) { min-height: 100vh !important; align-content: center; padding-block: 0 !important; } #root > main.piece { min-height: 100vh !important; align-content: center !important; }',
    });
    await AHEAD[j.id]?.(p);
    await wait(+(process.env.WAIT ?? 12000)); // the scenes draw themselves first
    if (pictures.has(j.id))
      await webp(await p.screenshot(), path.join(out, `${j.id}-${j.scheme}.webp`), 0.74);
    if (j.scheme === 'light') {
      await p.setViewportSize({ width: 1408, height: 900 });
      await p.evaluate(() => document.querySelector('.piece')?.classList.remove('piece'));
      await wait(500);
      heights[j.id] = await p.evaluate(() =>
        Math.ceil(document.getElementById('root').firstElementChild.getBoundingClientRect().height),
      );
    }
    await c.close();
  }
};
await Promise.all(Array.from({ length: +(process.env.AT_ONCE ?? 4) }, work));
fs.writeFileSync(file, JSON.stringify(Object.fromEntries(Object.entries(heights).sort()), null, 1) + '\n');
if (!only.length || only.includes('og')) {
  /* What others see when somebody sends them the link: the first words of the site over a real page. */
  const c = await browser.newContext({ viewport: { width: 1200, height: 630 }, colorScheme: 'light' });
  const p = await c.newPage();
  await p.goto(`${at}/licence`);
  await p.evaluate(() => {
    const logo = document.querySelector('.brand').innerHTML;
    document.body.innerHTML = `<div style="position:fixed;inset:0;padding:52px 64px;background:#f7f8f6;overflow:hidden"><span class="brand" style="font-size:26px">${logo}</span><h1 style="margin:30px 0 0;font-size:76px;line-height:80px;letter-spacing:-.045em;font-weight:600;color:#141815">Templates you can<br>take apart</h1><iframe src="/stage/landing-workflow" style="position:absolute;left:64px;top:330px;width:1340px;height:900px;border:0;border-radius:24px;box-shadow:0 0 0 1px rgb(0 0 0 / .07),0 30px 60px -20px rgb(0 0 0 / .25);transform:scale(.8);transform-origin:0 0"></iframe></div>`;
  });
  await wait(7000);
  await p.screenshot({ path: path.join(root, 'public/og.png') });
}
await browser.close();
console.log(`${ids.length} parts`);
