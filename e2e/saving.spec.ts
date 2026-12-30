import { expect, test } from '@playwright/test';
import { guess, onScreen } from './helpers.ts';

test('the atlas survives closing, and an old tab cannot undo it', async ({ page, context }) => {
  const old = await context.newPage();
  // Asleep in the background, so it never hears that another tab has saved.
  await old.addInitScript(() => addEventListener('storage', (event) => event.stopImmediatePropagation(), true));
  await old.goto('./#/settings');

  await page.goto('./#/classic');
  await page.getByRole('radio', { name: 'Medium' }).check();
  await page.getByRole('button', { name: 'Start' }).click();
  await guess(page, await onScreen(page));
  await expect(page.getByTestId('answer')).toBeVisible();
  await page.close();

  await old.getByRole('radio', { name: 'Miles' }).check();
  await old.close();
  const again = await context.newPage();
  await again.goto('./#/atlas');
  await expect(again.getByText('1 of 193 countries collected')).toBeVisible();
});

test('says so when progress cannot be saved', async ({ page }) => {
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new Error('blocked');
    };
  });
  await page.goto('./#/settings');
  await page.getByRole('radio', { name: 'Miles' }).check();
  await page.getByRole('button', { name: 'Back to home' }).click();
  await expect(page.getByRole('alert')).toContainText('not being saved');
});
