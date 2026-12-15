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

async function startProfile(page: Page, profile: 'modern' | 'pankhurst'): Promise<void> {
  await page.goto('/games/gebeta');
  if (profile === 'pankhurst') await page.getByTestId('profile-pankhurst').check();
  await page.getByTestId('start-game').click();
  await expect(page.getByTestId('gebeta-game')).toHaveAttribute('data-profile', profile);
}

test('QA browser: a complete modern game reaches the independently fixed 12–36 result and replay resets it', async ({ page }) => {
  const errors = captureBrowserErrors(page);
  await startProfile(page, 'modern');
  const actions = [0, 7, 4, 11, 2, 6, 1, 10, 1, 9, 2, 9, 3];

  for (const pit of actions) {
    const button = page.getByTestId(`pit-${pit}`);
    await expect(button).toBeEnabled();
    await button.click();
  }

  const result = page.getByTestId('result-panel');
  await expect(result).toBeVisible();
  await expect(result).toContainText('Player 2 wins');
  await expect(result).toContainText('Final captured-counter score: 12–36.');
  await expect(result).toContainText('Modern popular · capture-fours');
  await expect(result).toContainText('not to a universal traditional code');
  await expect(page.getByTestId('gebeta-board').getByRole('button')).toHaveCount(12);
  await expect(page.getByTestId('pit-0')).toBeDisabled();

  await page.getByRole('button', { name: 'Replay this ruleset' }).click();
  await expect(page.getByTestId('result-panel')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: /48 counters in play/ })).toBeVisible();
  await expect(page.getByTestId('pit-0')).toHaveAccessibleName(/4 counters/);
  expect(errors).toEqual([]);
});

test('QA browser: a complete Pankhurst match exercises passing, a 2/2 refill, territorial transfer and victory', async ({ page }) => {
  test.setTimeout(120_000);
  const errors = captureBrowserErrors(page);
  await startProfile(page, 'pankhurst');
  const actions: (number | 'opening' | 'pass' | 'resolve')[] = [
    'opening', 6, 8, 0, 10, 0, 7, 5, 4, 7, 3, 11, 6, 3, 8, 6, 4, 10, 7, 6,
    6, 8, 2, 6, 11, 6, 10, 8, 2, 6, 3, 11, 5, 7, 1, 11, 2, 7, 0, 6,
    10, 8, 4, 'pass', 1, 'pass', 3, 'pass', 4, 7, 2, 6, 8, 3, 'pass', 4, 'pass', 5, 6, 'resolve',
  ];

  for (const action of actions) {
    if (action === 'opening') {
      await page.getByTestId('opening-button').click();
    } else if (action === 'pass') {
      await expect(page.getByTestId('pass-button')).toBeVisible();
      await page.getByTestId('pass-button').click();
    } else if (action === 'resolve') {
      await expect(page.getByTestId('round-summary')).toBeVisible();
      await expect(page.getByTestId('round-summary')).toContainText('Both players have two left');
      await expect(page.getByTestId('round-summary')).toContainText('2');
      await expect(page.getByTestId('round-summary')).toContainText('46');
      await page.getByTestId('resolve-round-button').click();
    } else {
      const pit = page.getByTestId(`pit-${action}`);
      await expect(pit).toBeEnabled();
      await pit.click();
    }
  }

  const result = page.getByTestId('result-panel');
  await expect(result).toBeVisible();
  await expect(result).toContainText('Player 2 wins');
  await expect(result).toContainText('Pankhurst Shoa/Adigrat · Mengas');
  await expect(result).toContainText('Final owned holes: 0–12');
  await expect(result).toContainText('The opponent owns no holes');
  await expect(page.locator('.gebeta-last-refill')).toContainText('2–46 counters became 0–12 holes');
  await expect(page.locator('.gebeta-last-refill')).toContainText('Player 2 won the lot');

  await page.getByRole('button', { name: 'Replay this ruleset' }).click();
  await expect(page.getByTestId('result-panel')).toHaveCount(0);
  await expect(page.getByTestId('opening-button')).toContainText('Player 1');
  await expect(page.getByRole('heading', { name: /48 counters in play/ })).toBeVisible();
  expect(errors).toEqual([]);
});

test('QA browser: keyboard radio selection, opening and sowing remain operable with accessible feedback', async ({ page }) => {
  const errors = captureBrowserErrors(page);
  await page.goto('/games/gebeta');
  const modern = page.getByTestId('profile-modern');
  await modern.focus();
  await expect(modern).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(page.getByTestId('profile-pankhurst')).toBeChecked();

  await page.getByTestId('start-game').focus();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('opening-button')).toBeVisible();
  await page.getByTestId('opening-button').focus();
  await page.keyboard.press('Space');
  await expect(page.getByTestId('pit-11')).toHaveAttribute('data-weg', '1');

  const legalPit = page.getByTestId('pit-6');
  await expect(legalPit).toHaveAttribute('data-legal', 'true');
  await legalPit.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('status-bar')).toHaveAttribute('aria-live', 'polite');
  await expect(page.getByTestId('status-bar')).toContainText('captures the final counter plus one weg counter');
  await expect(page.getByTestId('status-bar')).toContainText('Player 2 to move');
  await expect(legalPit).toHaveAccessibleName(/Player 2 hole/);
  expect(errors).toEqual([]);
});

test('QA browser: rapid double activation applies one turn and repeated restart is idempotent', async ({ page }) => {
  const errors = captureBrowserErrors(page);
  await startProfile(page, 'modern');
  await page.getByTestId('pit-0').dblclick();
  await expect(page.getByTestId('status-bar')).toContainText('Player 2 to move');
  await expect(page.getByTestId('pit-0')).toBeDisabled();

  await page.getByTestId('pit-6').dblclick();
  await expect(page.getByTestId('status-bar')).toContainText('Player 1 to move');
  await expect(page.getByTestId('pit-6')).toBeDisabled();

  for (let attempt = 0; attempt < 3; attempt += 1) {
    await page.getByRole('button', { name: 'Restart profile' }).click();
    await expect(page.getByRole('heading', { name: /48 counters in play/ })).toBeVisible();
    await expect(page.getByTestId('pit-0')).toHaveAccessibleName(/4 counters/);
    await expect(page.getByTestId('status-bar')).toContainText('Player 1 to move');
  }
  expect(errors).toEqual([]);
});

test('QA browser: invalid opponent controls are disabled and shell/profile restarts do not leak state', async ({ page }) => {
  const errors = captureBrowserErrors(page);
  await startProfile(page, 'modern');
  await expect(page.getByTestId('pit-6')).toBeDisabled();
  await expect(page.getByTestId('pit-6')).toHaveAttribute('data-legal', 'false');
  const before = await page.getByTestId('pit-6').getAttribute('aria-label');
  await page.getByTestId('pit-6').evaluate((element: HTMLButtonElement) => element.click());
  await expect(page.getByTestId('pit-6')).toHaveAttribute('aria-label', before ?? '');
  await expect(page.getByTestId('status-bar')).toContainText('Player 1 to move');

  await page.getByTestId('restart-button').click();
  await expect(page.getByTestId('gebeta-setup')).toBeVisible();
  await page.getByTestId('profile-pankhurst').check();
  await page.getByTestId('start-game').click();
  await page.getByTestId('opening-button').click();
  await expect(page.getByTestId('pit-11')).toHaveAttribute('data-weg', '1');
  await page.getByTestId('restart-button').click();
  await expect(page.getByTestId('gebeta-setup')).toBeVisible();
  await expect(page.getByTestId('gebeta-board')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('QA browser: 320px and 375px boards fit the viewport and retain usable pit targets', async ({ page }) => {
  const errors = captureBrowserErrors(page);
  for (const width of [320, 375]) {
    await page.setViewportSize({ width, height: 812 });
    await startProfile(page, 'modern');
    await expect(page.getByTestId('gebeta-board')).toBeVisible();
    const dimensions = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    expect(dimensions.scrollWidth).toBeLessThanOrEqual(width);
    expect(dimensions.innerWidth).toBe(width);

    for (let pit = 0; pit < 12; pit += 1) {
      const box = await page.getByTestId(`pit-${pit}`).boundingBox();
      expect(box).not.toBeNull();
      expect(box?.x ?? -1).toBeGreaterThanOrEqual(0);
      expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(width);
      expect(box?.width ?? 0).toBeGreaterThanOrEqual(24);
      expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
    }
    await page.getByTestId('pit-5').click();
    await expect(page.getByTestId('status-bar')).toContainText('Player 2 to move');
  }
  expect(errors).toEqual([]);
});

test('QA browser: registry route and game-information sources regress without console errors', async ({ page }) => {
  const errors = captureBrowserErrors(page);
  await page.goto('/');
  await expect(page.getByText('2 available', { exact: true })).toBeVisible();
  await page.locator('a[href="/games/gebeta"]').filter({ hasText: /play game/i }).click();
  await expect(page).toHaveURL(/\/games\/gebeta$/);
  await expect(page.getByTestId('game-root')).toHaveAttribute('data-game-id', 'gebeta');
  await page.getByTestId('rules-button').click();
  await expect(page.getByTestId('sources-panel')).toBeVisible();
  await expect(page.getByTestId('sources-panel')).toContainText('Modern popular · capture-fours');
  await expect(page.getByTestId('sources-panel')).toContainText('Pankhurst Shoa/Adigrat · Mengas');
  await expect(page.getByTestId('sources-panel')).toContainText('not a universal traditional rule');

  const sources = page.getByTestId('sources-panel').locator('.source-list a');
  await expect(sources).toHaveCount(3);
  for (let index = 0; index < 3; index += 1) {
    await expect(sources.nth(index)).toHaveAttribute('href', /^https:\/\//);
    await expect(sources.nth(index)).toHaveAttribute('target', '_blank');
    await expect(sources.nth(index)).toHaveAttribute('rel', /noopener/);
  }
  expect(errors).toEqual([]);
});
