import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { researchEntries } from '../../src/data/researchEntries';

function captureBrowserErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error') {
      errors.push(`console: ${message.text()}`);
    }
  });
  return errors;
}

test('home honestly separates ready games from pending research candidates', async ({ page }) => {
  const errors = captureBrowserErrors(page);
  await page.goto('/');

  await expect(page).toHaveTitle(/Game catalog/);
  await expect(page.getByTestId('home-page')).toBeVisible();
  await expect(page.getByText('1 available', { exact: true })).toBeVisible();
  await expect(page.getByTestId('pending-game-card')).toHaveCount(13);
  await expect(page.getByRole('link', { name: /play game/i })).toHaveCount(1);
  await expect(page.getByTestId('game-root')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('archive filters entries and opens a sourced research dossier', async ({ page }) => {
  const errors = captureBrowserErrors(page);
  await page.goto('/research');

  await expect(page.getByTestId('research-entry')).toHaveCount(28);
  await page.getByRole('searchbox', { name: 'Search the archive' }).fill('Anywoli');
  await expect(page.getByTestId('research-entry')).toHaveCount(1);
  await expect(page.getByText('Showing 1 of 28 research entries.')).toBeVisible();
  await page.getByRole('link', { name: 'Anywoli', exact: true }).click();

  await expect(page).toHaveURL(/\/research\/anywoli$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Anywoli' })).toBeVisible();
  await expect(page.getByRole('heading', { name: '5. Documented rules' })).toBeVisible();
  const source = page.getByRole('link', { name: /Wikipedia, “Anywoli”/ });
  await expect(source).toHaveAttribute('href', 'https://en.wikipedia.org/wiki/Anywoli');
  await expect(source).toHaveAttribute('target', '_blank');
  expect(errors).toEqual([]);
});

test('pending and blocked routes never expose fake game controls', async ({ page }) => {
  const errors = captureBrowserErrors(page);

  await page.goto('/games/senterej');
  await expect(page.getByTestId('pending-game-page')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'No playable module has been released yet.' })).toBeVisible();
  await expect(page.getByTestId('game-root')).toHaveCount(0);
  await expect(page.getByRole('button', { name: /restart game/i })).toHaveCount(0);

  await page.goto('/games/donga');
  await expect(page.getByTestId('blocked-game-page')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'This is not a playable game page.' })).toBeVisible();
  await expect(page.getByText(/Team scoring and overall contest structure are undocumented/)).toBeVisible();
  await expect(page.getByTestId('game-root')).toHaveCount(0);

  await page.goto('/not-a-real-page');
  await expect(page.getByTestId('not-found-page')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
  expect(errors).toEqual([]);
});

test('mobile navigation and skip link remain usable', async ({ page }) => {
  const errors = captureBrowserErrors(page);
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/');

  const toggle = page.getByTestId('nav-toggle');
  await expect(toggle).toBeVisible();
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await page.getByRole('link', { name: 'Research', exact: true }).click();
  await expect(page.getByTestId('research-page')).toBeVisible();
  await expect(page.getByTestId('research-entry')).toHaveCount(28);
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(page.getByRole('main')).toBeFocused();

  // Route changes deliberately focus <main>. Start a fresh document to verify
  // the first-tab skip-link flow rather than tabbing onward from that landmark.
  await page.reload();
  const skipLink = page.getByRole('link', { name: 'Skip to main content' });
  await page.keyboard.press('Tab');
  await expect(skipLink).toBeFocused();
  await expect(skipLink).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('main')).toBeFocused();
  await expect(page).toHaveURL(/\/research$/);
  expect(errors).toEqual([]);
});

test('all 28 dossier routes load sources and complete research content without browser errors', async ({ page }) => {
  test.setTimeout(120_000);
  const errors = captureBrowserErrors(page);

  for (const entry of researchEntries) {
    await page.goto(`/research/${entry.id}`);
    const article = page.getByTestId('research-entry-page');
    await expect(article).toHaveAttribute('data-entry-id', entry.id);
    await expect(article.locator('.source-list li').first()).toBeVisible();
    await expect(article.getByRole('heading', { name: '10. Acceptance criteria' })).toBeVisible();
    await expect(article.getByRole('heading', { name: '11. Unverified, disputed or missing information' })).toBeVisible();
  }

  expect(errors).toEqual([]);
});
