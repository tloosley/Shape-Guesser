import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';
import { COUNTRIES } from '../src/game/countries.ts';
import { shapeOf } from '../src/game/shapes.ts';
import { guess, onScreen } from './helpers.ts';

async function startTwist(page: Page, name: string) {
  await page.goto('./#/classic');
  await page.getByRole('radio', { name: 'Medium' }).check();
  await page.getByRole('radio', { name: new RegExp(`^${name}`) }).check();
  await page.getByRole('button', { name: 'Start' }).click();
}
const byPath = (path: string | null) => COUNTRIES.find((c) => shapeOf(c.id).path === path)!.name;
const answer = (page: Page) => page.getByTestId('answer');

for (const [twist, label] of [
  ['Spin', 'Outline of a country, turned'],
  ['Peek', 'Outline of a country, partly covered'],
  ['Sketch', 'Outline of a country, being drawn'],
  ['Jigsaw', 'Outline of a country, cut into four pieces'],
] as const) {
  test(`${twist} can be played`, async ({ page }) => {
    await startTwist(page, twist);
    const name = byPath(await page.getByRole('img', { name: label }).locator('g > path, path').last().getAttribute('d'));
    if (twist === 'Peek') {
      const covered = page.locator('[data-covered=true]');
      await expect(covered).toHaveCount(13);
      await guess(page, COUNTRIES.find((c) => c.tier === 'Easy' && c.name !== name)!.name);
      await expect.poll(() => covered.count()).toBeLessThan(13);
    }
    await guess(page, name);
    await expect(answer(page)).toHaveText(name);
  });
}

test('Neighbours shows the surroundings and not the answer', async ({ page }) => {
  await startTwist(page, 'Neighbours');
  await expect(page.getByRole('img', { name: 'Map of the countries around a gap' })).toBeVisible();
  await page.getByRole('button', { name: 'Give up' }).click();
  await page.getByRole('button', { name: 'Show the answer' }).click();
  await expect(answer(page)).toBeVisible();
});

test('Impostor asks for the shape that matches the name', async ({ page }) => {
  await startTwist(page, 'Impostor');
  const name = (await page.getByText(/^Which one is /).textContent())!.replace(/^Which one is (the )?/, '').replace('?', '');
  const id = COUNTRIES.find((c) => c.name === name)!.id;
  await page.locator(`[data-shape]:not([data-shape=${id}])`).first().click();
  await expect(page.getByTestId('guesses-left')).toHaveText('2 guesses left');
  await page.locator(`[data-shape=${id}]`).click();
  await expect(answer(page)).toHaveText(name);
});

test('a right answer is collected, counted and earns an achievement', async ({ page }) => {
  await page.goto('./#/classic');
  await page.getByRole('radio', { name: 'Medium' }).check();
  await page.getByRole('button', { name: 'Start' }).click();
  const name = await onScreen(page);
  await guess(page, name);
  await expect(page.getByTestId('toast')).toContainText('Landfall');

  await page.goto('./#/atlas');
  await expect(page.getByText('1 of 193 countries collected')).toBeVisible();
  const id = COUNTRIES.find((c) => c.name === name)!.id;
  await expect(page.locator(`path[data-id=${id}]`)).toHaveAttribute('fill', 'var(--level-1)');
  await page.getByRole('button', { name: 'Zoom in' }).click();
  await page.getByRole('radio', { name: 'Globe' }).check();
  await expect(page.locator('canvas')).toBeVisible();
  await page.getByRole('radio', { name: 'List' }).check();
  await page.getByRole('button', { name: `${name} Seen` }).click();
  await expect(page.getByRole('dialog')).toContainText('1 right, 0 wrong');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);

  await page.goto('./#/stats');
  await expect(page.getByText('Achievements, 1 of 22')).toBeVisible();
});

test('export, then import; a bad file changes nothing', async ({ page }) => {
  await page.goto('./#/settings');
  await page.getByRole('radio', { name: 'Dark' }).check();
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Export' }).click()]);
  const good = await readFile(await download.path());
  const saved = () => page.evaluate(() => localStorage.getItem('shape-guesser:save'));
  await page.getByRole('radio', { name: 'Light' }).check();
  const before = await saved();
  const send = (text: string | Buffer) =>
    page.getByTestId('import-file').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from(text) });

  for (const bad of ['{nope', '{"version":2}', '{"version":99}', good.toString().replace('"dark"', '"plaid"')]) {
    await send(bad);
    await expect(page.getByTestId('backup-message')).toContainText('Nothing has changed');
    expect(await saved()).toBe(before);
  }
  await send(good);
  await page.getByRole('button', { name: 'Replace my progress' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});
