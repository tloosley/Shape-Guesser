/** Draws the app icons and the social preview image, and writes them to public/. Needs Playwright's Chromium. */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { shapeOf } from '../src/game/shapes.ts';

const out = new URL('../public/', import.meta.url);
mkdirSync(out, { recursive: true });
const NAVY = '#12213f';
const PAPER = '#fdf8ec';
const CORAL = '#ff7452';

/** An invented island on a map sheet, with a question mark for a name. `inset` shrinks it for maskable icons. */
function icon({ inset = 0, corner = 0 }: { inset?: number; corner?: number } = {}): string {
  const scale = (512 - 2 * inset) / 512;
  const island =
    'M92 150 L118 132 L126 104 L158 110 L176 88 L214 96 L238 84 L262 102 L300 92 L330 70 L372 66 L404 48 L430 62 L418 92 L392 108 L384 134 L396 160 L386 186 L402 214 L396 246 L376 262 L380 292 L356 312 L350 344 L324 362 L318 398 L292 424 L286 456 L258 466 L242 440 L222 430 L216 396 L190 384 L184 350 L156 338 L150 304 L124 286 L132 254 L112 232 L116 200 L90 184 Z M396 352 L420 342 L432 362 L418 392 L394 398 L384 374 Z';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
<rect width="512" height="512" rx="${corner}" fill="${NAVY}"/>
<g transform="translate(${inset} ${inset}) scale(${scale})">
<path d="${island}" fill="${CORAL}" stroke="${CORAL}" stroke-width="14" stroke-linejoin="round"/>
<path d="M190 206 C190 142 318 138 318 210 C318 258 254 252 254 304" fill="none" stroke="${NAVY}" stroke-width="40" stroke-linecap="round" stroke-linejoin="round"/>
<circle cx="254" cy="368" r="26" fill="${NAVY}"/>
</g>
</svg>
`;
}

const font = readFileSync(new URL('../node_modules/@fontsource/young-serif/files/young-serif-latin-400-normal.woff2', import.meta.url)).toString('base64');

function social(): string {
  const shapes = ['ITA', 'JPN', 'NOR', 'CHL', 'IND', 'MDG']
    .map((id, i) => `<svg viewBox="0 0 1000 1000" style="left:${590 + (i % 3) * 178}px;top:${108 + Math.floor(i / 3) * 210}px"><path d="${shapeOf(id).path}" fill="${i === 4 ? CORAL : NAVY}"/></svg>`)
    .join('');
  return `<style>
@font-face{font-family:Y;src:url(data:font/woff2;base64,${font})}
*{box-sizing:border-box}body{margin:0;width:1200px;height:630px;background:#f5ecd9;color:${NAVY};font-family:Y;position:relative}
.frame{position:absolute;inset:34px;border:2px solid ${NAVY};outline:12px dashed ${NAVY};outline-offset:-1px}
.card{position:absolute;inset:48px;background:${PAPER};border:2px solid ${NAVY}}
h1{position:absolute;left:96px;top:186px;margin:0;font-size:104px;font-weight:400;line-height:1}
p{position:absolute;left:100px;top:416px;margin:0;font-size:34px}
svg{position:absolute;width:160px;height:190px}
</style><div class="frame"></div><div class="card"></div><h1>Shape<br>Guesser</h1><p>Name the country<br>from its outline</p>${shapes}`;
}

writeFileSync(new URL('favicon.svg', out), icon({ corner: 96 }));
const browser = await chromium.launch();
const page = await browser.newPage();
async function render(name: string, width: number, height: number, html: string, omitBackground = false) {
  await page.setViewportSize({ width, height });
  await page.setContent(html);
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  await page.screenshot({ path: new URL(name, out).pathname, omitBackground });
  console.log(`public/${name}  ${width}×${height}`);
}
const square = (name: string, size: number, svg: string) =>
  render(name, size, size, `<style>body{margin:0;background:transparent}svg{display:block;width:100vw;height:100vh}</style>${svg}`, true);
await square('icon-192.png', 192, icon({ corner: 96 }));
await square('icon-512.png', 512, icon({ corner: 96 }));
// Android cuts maskable icons to a shape: everything that matters is inside the central 80%.
await square('icon-maskable-512.png', 512, icon({ inset: 62 }));
await square('apple-touch-icon.png', 180, icon({ inset: 16 }));
await render('social.png', 1200, 630, social());
await browser.close();
