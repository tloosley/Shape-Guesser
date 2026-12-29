import { expect, test } from '@playwright/test';
import { guess, onScreen } from './helpers.ts';

test('complete a Classic game by typing', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('link', { name: /^Classic/ }).click();
  await page.getByRole('radio', { name: /Medium/ }).check();
  await page.getByRole('button', { name: 'Start' }).click();
  for (let i = 1; i <= 10; i++) {
    await expect(page.getByRole('heading', { name: `Round ${i} of 10` })).toBeVisible();
    const name = await onScreen(page);
    await guess(page, name);
    await expect(page.getByTestId('answer')).toHaveText(name);
    await page.getByRole('button', { name: i === 10 ? 'See your score' : 'Next country' }).click();
  }
  await expect(page.getByTestId('total')).toHaveText('1,250 points');
});
