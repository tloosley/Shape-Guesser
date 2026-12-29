import { expect, test } from '@playwright/test';
import { answer, guess, puzzle, TODAY, wrong } from './helpers.ts';

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(TODAY);
});

test('play a Daily, refresh part way, win and share', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.addInitScript(() => Object.defineProperty(navigator, 'share', { value: undefined }));
  await page.goto('./');
  await page.getByRole('link', { name: 'Play today’s Daily' }).click();
  await expect(page.getByRole('heading', { name: `Daily No. ${puzzle}` })).toBeVisible();

  await guess(page, wrong[0]!);
  await guess(page, wrong[1]!);
  await expect(page.getByTestId('guesses').getByRole('listitem')).toHaveCount(2);
  await page.getByRole('button', { name: /Hint/ }).click();

  await page.reload();
  await expect(page.getByTestId('guesses').getByRole('listitem')).toHaveCount(2);
  await expect(page.getByTestId('hints')).toContainText('Continent');
  await expect(page.getByTestId('guesses-left')).toHaveText('4 guesses left');

  await guess(page, answer.name);
  await expect(page.getByTestId('answer')).toHaveText(answer.name);
  await expect(page.getByTestId('confetti')).toBeAttached();
  await expect(page.getByTestId('streak')).toContainText('1');

  await page.getByRole('button', { name: 'Share result' }).click();
  await expect(page.getByRole('button', { name: 'Copied' })).toBeVisible();
  const text = await page.evaluate(() => navigator.clipboard.readText());
  expect(text).toContain(`Shape Guesser No. ${puzzle}\nFound in 3 of 6, 1 hint`);
  expect(text).not.toContain(answer.name);

  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Share image' }).click();
  expect((await download).suggestedFilename()).toBe(`shape-guesser-${puzzle}.png`);

  await page.goto('./');
  await expect(page.getByRole('link', { name: 'See the result' })).toBeVisible();
});

test('archive play does not touch the streak, and future days are closed', async ({ page }) => {
  await page.goto(`./#/daily/${puzzle + 1}`);
  await expect(page.getByRole('heading', { name: 'Daily archive' })).toBeVisible();
  await page.getByRole('link', { name: new RegExp(`^${puzzle - 1} `) }).click();
  await expect(page.getByRole('heading', { name: `Archive No. ${puzzle - 1}` })).toBeVisible();
  await page.getByRole('button', { name: 'Give up' }).click();
  await page.getByRole('button', { name: 'Show the answer' }).click();
  await expect(page.getByTestId('answer')).toBeVisible();
  await expect(page.getByTestId('streak')).toHaveCount(0);
});
