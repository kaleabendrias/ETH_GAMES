import { expect, test } from '@playwright/test';

test('the illustrated collection loads and filters by category, evidence and name', async ({ page }) => {
  await page.goto('/');
  const games = page.getByTestId('game-card');
  await expect(games).toHaveCount(4);
  await expect.poll(() => games.locator('img').evaluateAll((images) =>
    images.every((image) => image instanceof HTMLImageElement && image.naturalWidth > 0),
  )).toBe(true);
  await page.getByRole('button', { name: 'Filter games' }).click();
  await page.getByLabel('Category', { exact: true }).selectOption('chess / abstract strategy');
  await expect(games).toHaveCount(1);
  await expect(games).toContainText('Senterej');
  await page.getByLabel('Evidence', { exact: true }).selectOption('moderate');
  await expect(page.getByText('No games match these filters')).toBeVisible();
  await page.getByRole('button', { name: 'Clear all filters' }).click();
  await page.getByRole('searchbox', { name: 'Search games' }).fill('Genna');
  await expect(games).toHaveCount(1);
  await games.getByRole('link', { name: /Play game/ }).click();
  await expect(page.getByTestId('genna-setup')).toBeVisible();
});

test('mobile visitors can close the menu and follow archive section links', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const menu = page.getByTestId('nav-toggle');
  await menu.click();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Escape');
  await expect(menu).toBeFocused();
  await page.getByRole('link', { name: 'Explore the archive' }).click();
  await page.getByRole('searchbox', { name: 'Search the archive' }).fill('Senterej');
  await page.getByRole('link', { name: /Read the research dossier for Senterej/ }).click();
  await page.getByRole('navigation', { name: 'On this page' }).getByRole('link', { name: /5\. Documented rules/ }).click();
  const heading = page.getByRole('heading', { name: '5. Documented rules' });
  await expect(heading).toBeInViewport();
  await page.reload();
  await expect(heading).toBeInViewport();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});
