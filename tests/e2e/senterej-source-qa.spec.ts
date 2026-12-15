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

async function move(page: Page, from: string, to: string): Promise<void> {
  await page.getByTestId(`square-${from}`).click();
  await page.getByTestId(`square-${to}`).click();
}

test('independent source QA: a player can retract and substitute an own move during werera', async ({ page }) => {
  const errors = captureBrowserErrors(page);
  await page.goto('/games/senterej');
  await move(page, 'e2', 'e3');
  await expect(page.getByTestId('square-e3')).toHaveAccessibleName(/Light medeq/);
  await expect(page.getByTestId('senterej-game')).toHaveAttribute('data-phase', 'werera');

  // Both cited reconstructions document retracting one's own werera moves:
  // https://senterej.com/rules/ and https://www.habeshahistory.com/games/senterej
  const retract = page.getByRole('button', { name: /retract|take back|undo/i });
  await expect(retract).toBeVisible({ timeout: 1_000 });
  await retract.click();
  await expect(page.getByTestId('square-e2')).toHaveAccessibleName(/Light medeq/);
  await expect(page.getByTestId('square-e3')).toHaveAccessibleName(/empty/);
  await expect(page.getByTestId('move-history')).toContainText(/No moves yet/i);
  await expect(page.getByTestId('senterej-game')).toHaveAttribute('data-phase', 'werera');

  // Substitution is a different legal mobilisation, not a whole-game restart.
  await move(page, 'g1', 'f3');
  await expect(page.getByTestId('square-f3')).toHaveAccessibleName(/Light feresenya/);
  await expect(page.getByTestId('square-e2')).toHaveAccessibleName(/Light medeq/);
  expect(errors).toEqual([]);
});
