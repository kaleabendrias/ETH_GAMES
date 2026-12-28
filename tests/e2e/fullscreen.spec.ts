import { expect, test } from '@playwright/test';

for (const game of ['gebeta', 'genna', 'lamlameta', 'leyla', 'senterej', 'tapata']) {
  test(`${game} can play in fullscreen and keep the match on exit`, async ({ page }) => {
    await page.goto('/games/' + game);
    if (game === 'gebeta' || game === 'genna') await page.getByTestId('start-game').click();
    const view = page.getByTestId('game-page');
    await page.getByRole('button', { name: 'Enter fullscreen' }).click();
    await expect(view).toHaveAttribute('data-screen', 'native');
    expect(await view.evaluate((node) => document.fullscreenElement === node)).toBe(true);
    if (game === 'genna') {
      await page.getByTestId('pause-button').click();
    } else if (game === 'senterej') {
      await page.getByTestId('square-e2').click();
      await page.getByTestId('square-e3').click();
    } else if (game === 'leyla' || game === 'tapata') {
      await page.getByTestId(game === 'leyla' ? 'pit-3' : 'pit-7').click();
      await expect(page.getByTestId('status-bar')).toContainText('Player 2');
    } else {
      await page.getByTestId('pit-0').click();
      await expect(page.getByTestId('status-bar')).toContainText('Player 2 to move');
    }
    await page.getByRole('button', { name: 'Exit fullscreen' }).click();
    await expect(view).not.toHaveAttribute('data-screen');
    expect(await page.evaluate(() => document.fullscreenElement)).toBeNull();
    if (game === 'genna') {
      await expect(page.getByTestId('pause-button')).toHaveText('Resume match');
    } else if (game === 'senterej') {
      await expect(page.getByTestId('square-e3')).toHaveAccessibleName(/Light medeq/);
    } else if (game === 'leyla' || game === 'tapata') {
      await expect(page.getByTestId(game === 'leyla' ? 'pit-1' : 'pit-12')).toHaveAttribute('data-count', '1');
      await expect(page.getByTestId('status-bar')).toContainText('Player 2');
    } else {
      await expect(page.getByTestId('status-bar')).toContainText('Player 2 to move');
    }
  });
}

test('window fallback keeps the game and its rules accessible on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    Object.defineProperty(Element.prototype, 'requestFullscreen', { value: undefined });
  });
  await page.goto('/games/senterej');
  await page.getByTestId('fullscreen').click();
  const view = page.getByTestId('game-page');
  await expect(view).toHaveAttribute('data-screen', 'window');
  await expect(page.getByTestId('senterej-board')).toBeInViewport({ ratio: 1 });
  await page.getByTestId('rules-button').click();
  await expect(page.getByTestId('sources-panel')).toBeInViewport();
  await expect(page.getByTestId('fullscreen')).toBeInViewport();
  await page.keyboard.press('Escape');
  await expect(view).not.toHaveAttribute('data-screen');
  await expect(page.getByTestId('fullscreen')).toBeFocused();
  await expect(page.getByTestId('primary-nav')).not.toHaveAttribute('inert');
});

test('saved games persist locally and each featured scene launches its game', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Save Lamlameta' }).click();
  await page.reload();
  await page.getByRole('button', { name: 'Saved (1)' }).click();
  await expect(page.getByTestId('game-card')).toHaveCount(1);
  await expect(page.getByTestId('game-card')).toContainText('Lamlameta');
  for (const id of ['gebeta', 'genna', 'lamlameta', 'leyla', 'senterej', 'tapata']) {
    await expect(page.locator('.play-now')).toHaveAttribute('href', '/games/' + id);
    await page.getByRole('button', { name: 'Next game' }).click();
  }
  await page.getByRole('button', { name: 'Previous game' }).click();
  await page.getByRole('link', { name: 'Play Tapata now' }).click();
  await expect(page.getByTestId('tapata-board')).toBeVisible();
});

test('a landscape phone fits the game surfaces and Genna controls in fullscreen', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  for (const id of ['lamlameta', 'senterej', 'gebeta', 'genna', 'leyla', 'tapata']) {
    await page.goto('/games/' + id);
    if (id === 'genna' || id === 'gebeta') await page.getByTestId('start-game').click();
    await page.getByTestId('fullscreen').click();
    await expect(page.getByTestId('game-page')).toHaveAttribute('data-screen', 'native');
    await expect(page.getByTestId(id === 'genna' ? 'genna-field' : id + '-board')).toBeInViewport({ ratio: 1 });
    if (id === 'genna') {
      await expect(page.getByTestId('move-left')).toBeInViewport({ ratio: 1 });
      await expect(page.getByTestId('strike-button')).toBeInViewport({ ratio: 1 });
    }
    await page.getByTestId('fullscreen').click();
  }
});
