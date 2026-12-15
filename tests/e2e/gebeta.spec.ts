import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

function captureBrowserErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`console: ${message.text()}`);
  });
  return errors;
}

test('catalog loads the lazy Gebeta route and modern keyboard play without errors', async ({ page }) => {
  const errors = captureBrowserErrors(page);
  await page.goto('/');
  await page.locator('a[href="/games/gebeta"]').filter({ hasText: /play game/i }).click();

  await expect(page).toHaveURL(/\/games\/gebeta$/);
  await expect(page.getByTestId('game-root')).toHaveAttribute('data-game-id', 'gebeta');
  await expect(page.getByTestId('gebeta-setup')).toBeVisible();
  await page.getByTestId('start-game').click();
  await expect(page.getByTestId('gebeta-board').getByRole('button')).toHaveCount(12);
  await expect(page.getByRole('heading', { name: /48 counters in play/ })).toBeVisible();

  const firstPit = page.getByTestId('pit-0');
  await firstPit.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('status-bar')).toContainText('The last counter lands in empty pit');
  await expect(page.getByTestId('scoreboard')).toContainText('captured counters');

  await page.getByTestId('restart-button').click();
  await expect(page.getByTestId('gebeta-setup')).toBeVisible();
  expect(errors).toEqual([]);
});

test('Pankhurst opening, source links and undocumented formats remain distinct', async ({ page }) => {
  const errors = captureBrowserErrors(page);
  await page.goto('/games/gebeta');
  await page.getByTestId('profile-pankhurst').check();
  await page.getByTestId('start-game').click();
  await page.getByTestId('opening-button').click();

  const expected = [4, 3, 5, 3, 5, 3, 5, 3, 5, 3, 5, 4];
  for (const [pit, count] of expected.entries()) {
    await expect(page.getByTestId(`pit-${pit}`)).toHaveAccessibleName(new RegExp(`${count} counters`));
  }
  await expect(page.getByTestId('pit-11')).toHaveAttribute('data-weg', '1');
  await expect(page.getByTestId('scoreboard')).toContainText('owned holes');
  await expect(page.getByText(/1-kinchibosh, 2-kinchibosh, 3-kinchibosh and effisosh/)).toBeVisible();
  await expect(page.getByRole('radio', { name: /kinchibosh|effisosh/i })).toHaveCount(0);

  const source = page.getByRole('link', { name: /Edgepedia \/ Pankhurst source/ }).first();
  await expect(source).toHaveAttribute('href', 'https://www.edgepedia.org/gabata-shoa-and-adegrat');
  await expect(source).toHaveAttribute('target', '_blank');
  expect(errors).toEqual([]);
});

test('mobile board and controls fit a narrow viewport', async ({ page }) => {
  const errors = captureBrowserErrors(page);
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/games/gebeta');
  await page.getByTestId('start-game').click();

  await expect(page.getByTestId('gebeta-board')).toBeVisible();
  await expect(page.getByTestId('pit-0')).toBeVisible();
  const dimensions = await page.evaluate(() => ({
    content: document.documentElement.scrollWidth,
    viewport: window.innerWidth,
  }));
  expect(dimensions.content).toBeLessThanOrEqual(dimensions.viewport);
  await page.getByTestId('pit-5').click();
  await expect(page.getByTestId('status-bar')).toContainText('Player 2 to move');
  expect(errors).toEqual([]);
});
