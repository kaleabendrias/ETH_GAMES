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

async function selectAndMove(page: Page, from: string, to: string) {
  await page.getByTestId(`square-${from}`).click();
  await page.getByTestId(`square-${to}`).click();
}

test('real initial setup supports repeated werera moves, first capture, alternating play and restart', async ({ page }) => {
  const errors = captureBrowserErrors(page);
  await page.goto('/games/senterej');

  await expect(page.getByTestId('game-root')).toHaveAttribute('data-game-id', 'senterej');
  await expect(page.getByTestId('senterej-board').getByRole('button')).toHaveCount(64);
  await expect(page.getByTestId('square-e1')).toHaveAccessibleName(/Light negus/);
  await expect(page.getByTestId('square-d1')).toHaveAccessibleName(/Light fers/);
  await expect(page.getByTestId('square-d8')).toHaveAccessibleName(/Dark negus/);
  await expect(page.getByTestId('werera-controls')).toBeVisible();

  // No initial double-step: the rejected action explains the medeq rule and
  // leaves the selected pawn available for a legal one-square move.
  await selectAndMove(page, 'e2', 'e4');
  await expect(page.getByTestId('status-bar')).toContainText(/cannot move from e2 to e4/);
  await expect(page.getByTestId('square-e2')).toHaveAccessibleName(/Light medeq/);
  await page.getByTestId('square-e3').click();
  await selectAndMove(page, 'e3', 'e4');

  await page.getByTestId('seat-dark').click();
  await selectAndMove(page, 'd7', 'd6');
  await selectAndMove(page, 'd6', 'd5');
  await expect(page.getByTestId('senterej-game')).toHaveAttribute('data-phase', 'werera');

  await page.getByTestId('seat-light').click();
  await selectAndMove(page, 'e4', 'd5');
  await expect(page.getByTestId('senterej-game')).toHaveAttribute('data-phase', 'alternating');
  await expect(page.getByTestId('werera-controls')).toHaveCount(0);
  await expect(page.getByTestId('phase-indicator')).toHaveText('Dark turn');
  await expect(page.getByTestId('status-bar')).toContainText(/First capture: Light captured medeq; werera is over/);
  await expect(page.getByTestId('square-d5')).toHaveAccessibleName(/Light medeq/);
  await expect(page.getByTestId('move-history')).toContainText('5 moves');

  await selectAndMove(page, 'a7', 'a6');
  await expect(page.getByTestId('phase-indicator')).toHaveText('Light turn');
  await expect(page.getByTestId('move-history')).toContainText('6 moves');

  await page.getByTestId('restart-button').click();
  await expect(page.getByTestId('senterej-game')).toHaveAttribute('data-phase', 'werera');
  await expect(page.getByTestId('square-e2')).toHaveAccessibleName(/Light medeq/);
  await expect(page.getByTestId('square-d5')).toHaveAccessibleName(/empty/);
  await expect(page.getByTestId('move-history')).toContainText('No moves yet');
  expect(errors).toEqual([]);
});

test('keyboard-only board play and source-linked reconstruction information work', async ({ page }) => {
  const errors = captureBrowserErrors(page);
  await page.goto('/games/senterej');

  await page.getByTestId('square-e2').focus();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('square-e3')).toHaveAttribute('data-legal', 'true');
  await page.keyboard.press('ArrowUp');
  await expect(page.getByTestId('square-e3')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('square-e3')).toHaveAccessibleName(/Light medeq/);

  await page.getByTestId('rules-button').click();
  const sources = page.getByTestId('sources-panel');
  await expect(sources).toBeVisible();
  await expect(sources).toContainText(/Historical reconstruction, not a single uncontested traditional code/);
  await expect(sources).toContainText(/fers moves one diagonal square and fil leaps two/);
  await expect(sources.getByRole('link', { name: /Senterej.com — Pieces and setup/ })).toHaveAttribute('href', 'https://senterej.com/pieces/');
  await expect(sources.getByRole('link', { name: /Wikipedia — Senterej/ })).toHaveAttribute('target', '_blank');

  await page.getByText('Learn the difference from international chess', { exact: true }).click();
  await expect(page.getByText(/Two-square diagonal leap/)).toBeVisible();
  await expect(page.getByText(/No double-step or en passant; promotes only to fers/)).toBeVisible();
  expect(errors).toEqual([]);
});

test('mobile Senterej remains playable without horizontal overflow or console errors', async ({ page }) => {
  const errors = captureBrowserErrors(page);
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/games/senterej');

  await expect(page.getByTestId('senterej-board')).toBeVisible();
  const dimensions = await page.evaluate(() => ({
    content: document.documentElement.scrollWidth,
    viewport: window.innerWidth,
    boardWidth: document.querySelector('[data-testid="senterej-board"]')?.getBoundingClientRect().width ?? 0,
  }));
  expect(dimensions.content).toBeLessThanOrEqual(dimensions.viewport);
  expect(dimensions.boardWidth).toBeGreaterThan(250);

  await selectAndMove(page, 'e2', 'e3');
  await page.getByTestId('seat-dark').click();
  await selectAndMove(page, 'e7', 'e6');
  await expect(page.getByTestId('square-e3')).toHaveAccessibleName(/Light medeq/);
  await expect(page.getByTestId('square-e6')).toHaveAccessibleName(/Dark medeq/);
  await expect(page.getByTestId('senterej-game')).toHaveAttribute('data-phase', 'werera');

  await page.getByTestId('senterej-restart').click();
  await expect(page.getByTestId('square-e2')).toHaveAccessibleName(/Light medeq/);
  expect(dimensions.content).toBeLessThanOrEqual(375);
  expect(errors).toEqual([]);
});
