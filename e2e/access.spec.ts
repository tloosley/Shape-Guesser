import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { answer, guess, puzzle, TODAY, wrong } from './helpers.ts';

const LOOKS = [
  ['light', 'standard'],
  ['dark', 'standard'],
  ['light', 'colourblind'],
  ['dark', 'colourblind'],
] as const;

async function wearing(page: Page, theme: string, palette: string) {
  const settings = { theme, palette, units: 'km', motion: 'reduce', sound: false, vibration: false };
  const save = { version: 2, settings, daily: {}, countries: {}, modes: {}, confusions: {}, twists: [], achievements: {} };
  await page.addInitScript((text) => {
    if (!localStorage.getItem('shape-guesser:save')) localStorage.setItem('shape-guesser:save', text);
  }, JSON.stringify(save));
}

async function check(page: Page, where: string) {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect.soft(violations.map((v) => `${where}: ${v.id} ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`)).toEqual([]);
}

/** Nothing may stick out sideways, and in play nothing may be below the fold. */
async function fits(page: Page, where: string, wholeScreen = false) {
  const over = () =>
    page.evaluate(() => {
      const { scrollWidth, scrollHeight } = document.documentElement;
      return { x: scrollWidth - innerWidth, y: scrollHeight - innerHeight };
    });
  // Polled, because the app follows a change of size just after it happens.
  await expect.poll(async () => (await over()).x, `${where} is too wide`).toBeLessThanOrEqual(0);
  if (wholeScreen) await expect.poll(async () => (await over()).y, `${where} is too tall`).toBeLessThanOrEqual(0);
}

/** WCAG 2.2 asks for 24 px; this app's own rule is 44 px for anything that is not a link in text. */
async function targets(page: Page, where: string) {
  const small = await page.locator('button:visible, main nav a:visible, header a:visible, label:has(input):visible, select:visible, input[type=text]:visible').evaluateAll((nodes) =>
    nodes.map((n) => ({ n: n.textContent || n.getAttribute('aria-label'), r: n.getBoundingClientRect() })).filter(({ r }) => r.width < 43.5 || r.height < 43.5).map(({ n, r }) => `${n} ${r.width}×${r.height}`),
  );
  expect.soft(small, `${where} has small targets`).toEqual([]);
}

const PAGES = ['', 'classic', 'time-attack', 'survival', 'place', 'practice', 'duel', 'pass-and-play', 'archive', 'atlas', 'stats', 'settings', 'about'];

for (const [theme, palette] of LOOKS) {
  test(`screens are accessible and fit: ${theme}, ${palette}`, async ({ page }) => {
    await wearing(page, theme, palette);
    await page.clock.setFixedTime(TODAY);
    for (const path of PAGES) {
      await page.goto(`./#/${path}`);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await check(page, path || 'home');
      await fits(page, path || 'home');
      await targets(page, path || 'home');
    }
    await page.goto(`./#/daily/${puzzle}`);
    await guess(page, wrong[0]!);
    await page.getByRole('button', { name: /Hint/ }).click();
    await check(page, 'play');
    await fits(page, 'play', true);
    await targets(page, 'play');
    await page.getByRole('combobox').fill('an');
    await expect(page.getByRole('listbox')).toBeVisible();
    await check(page, 'suggestions');
    await guess(page, answer.name);
    await expect(page.getByTestId('answer')).toBeVisible();
    await check(page, 'reveal');
    await fits(page, 'reveal', true);
  });
}

test('fits a 320 px phone, with and without its keyboard', async ({ page }) => {
  await page.clock.setFixedTime(TODAY);
  await page.setViewportSize({ width: 320, height: 568 });
  for (const path of PAGES) {
    await page.goto(`./#/${path}`);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await fits(page, path || 'home');
  }
  await page.goto(`./#/daily/${puzzle}`);
  await page.setViewportSize({ width: 320, height: 315 });
  await guess(page, wrong[0]!);
  await fits(page, 'play with a keyboard', true);
  await expect(page.getByRole('combobox')).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole('img', { name: 'Outline of a country' })).toBeInViewport({ ratio: 1 });
  await expect(page.getByTestId('guesses').getByRole('listitem').first()).toBeInViewport({ ratio: 1 });
});

test('a round can be played with the keyboard alone', async ({ page }) => {
  await page.clock.setFixedTime(TODAY);
  await page.goto('./');
  const tabTo = async (name: RegExp) => {
    for (let i = 0; i < 40; i++) {
      await page.keyboard.press('Tab');
      const text = await page.evaluate(() => {
        const on = document.activeElement;
        return on === document.body ? '' : (on?.getAttribute('aria-label') ?? on?.textContent ?? '');
      });
      if (name.test(text)) return;
    }
    throw new Error(`Could not tab to ${name}`);
  };
  await tabTo(/Play today/);
  await page.keyboard.press('Enter');
  await tabTo(/Hint/);
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('hints')).toBeVisible();
  await page.getByRole('combobox').focus();
  await page.keyboard.type(answer.name.slice(0, 4));
  await expect(page.getByRole('listbox')).toBeVisible();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Escape');
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.type(answer.name);
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('answer')).toBeVisible();
  await tabTo(/Share result/);
});

test('reduced motion shows the answer at once and has no confetti', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.clock.setFixedTime(TODAY);
  await page.goto(`./#/daily/${puzzle}`);
  await guess(page, answer.name);
  await expect(page.getByTestId('answer')).toBeVisible({ timeout: 700 });
  await expect(page.getByTestId('confetti')).toHaveCount(0);
});

const TWISTS = ['Spin', 'Peek', 'Sketch', 'Jigsaw', 'Neighbours', 'Impostor'];
const GAMES: [string, string | RegExp, string?][] = [
  ['classic', 'Start'],
  ...TWISTS.map((twist): [string, string, string] => ['classic', 'Start', twist]),
  ['time-attack', 'Start the clock'],
  ['survival', 'Start'],
  ['place', 'Start'],
  ['practice', 'Start'],
  ['duel', /Start|Play/],
  ['pass-and-play', 'Start'],
];

for (const theme of ['light', 'dark']) {
  test(`every game fits and is accessible in play: ${theme}`, async ({ page, hasTouch }) => {
    await wearing(page, theme, 'standard');
    for (const [path, start, twist] of GAMES) {
      const where = `${twist ?? path} in play`;
      await page.goto('./#/about'); // Leaves the last game.
      await page.goto(`./#/${path}`);
      const press = async (name: string | RegExp) => {
        const button = page.getByRole('button', { name }).first();
        await (hasTouch ? button.tap() : button.click());
      };
      if (twist) await page.getByRole('radio', { name: new RegExp(`^${twist}`) }).check();
      await press(start);
      if (path === 'pass-and-play') await press('I’m ready');
      await expect(page.locator('main svg').first()).toBeVisible();
      await check(page, where);
      await fits(page, where, true);
      await targets(page, where);
      if (!hasTouch) continue;
      await page.setViewportSize({ width: 320, height: 568 });
      await fits(page, `${where} at 320 px`, true);
      await page.setViewportSize({ width: 375, height: 667 });
    }
  });
}
