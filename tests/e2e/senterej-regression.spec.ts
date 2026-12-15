import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

function captureErrors(page: Page): string[] {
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

test('senterej regression: independent seats retract only their own latest werera action', async ({ page }) => {
  const errors = captureErrors(page);
  await page.goto('/games/senterej');
  const retract = page.getByTestId('retract-werera');
  await expect(retract).toBeDisabled();

  await move(page, 'e2', 'e3');
  await page.getByTestId('seat-dark').click();
  await move(page, 'd7', 'd6');
  await page.getByTestId('seat-light').click();
  await expect(retract).toBeEnabled();
  await retract.click();

  await expect(page.getByTestId('square-e2')).toHaveAccessibleName(/Light medeq/);
  await expect(page.getByTestId('square-e3')).toHaveAccessibleName(/empty/);
  await expect(page.getByTestId('square-d6')).toHaveAccessibleName(/Dark medeq/);
  await expect(page.getByTestId('move-history')).toContainText('1 move');
  await expect(page.getByTestId('move-history')).toContainText(/Dark medeq d7 – d6/);
  await expect(retract).toBeDisabled();
  await expect(page.getByTestId('square-e2')).toBeFocused();

  await page.getByTestId('seat-dark').click();
  await expect(retract).toBeEnabled();
  await retract.click();
  await expect(page.getByTestId('square-d7')).toHaveAccessibleName(/Dark medeq/);
  await expect(page.getByTestId('square-d6')).toHaveAccessibleName(/empty/);
  await expect(page.getByTestId('move-history')).toContainText(/No moves yet/i);
  await expect(page.getByTestId('senterej-game')).toHaveAttribute('data-phase', 'werera');
  expect(errors).toEqual([]);
});

test('senterej regression: ordinary keyboard promotion restores origin and destination focus', async ({ page }) => {
  const errors = captureErrors(page);
  await page.goto('/games/senterej');
  await move(page, 'a2', 'a3');
  await move(page, 'a3', 'a4');
  await move(page, 'a4', 'a5');
  await page.getByTestId('seat-dark').click();
  await move(page, 'b7', 'b6');
  await move(page, 'b8', 'c6');
  await page.getByTestId('seat-light').click();
  await move(page, 'a5', 'b6');
  await move(page, 'e7', 'e6');
  await move(page, 'b6', 'b7');
  await move(page, 'e6', 'e5');

  // Reach the dialog from the invoking board square using only the keyboard.
  await page.getByTestId('square-b7').focus();
  await page.keyboard.press('Enter');
  await page.keyboard.press('ArrowUp');
  await expect(page.getByTestId('square-b8')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('promote-fers')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Cancel' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('promotion-dialog')).toHaveCount(0);
  await expect(page.getByTestId('square-b7')).toBeFocused();
  await expect(page.getByTestId('square-b7')).toHaveAttribute('tabindex', '0');

  // Repeat through real board controls and confirm with the keyboard as well.
  await page.keyboard.press('Enter');
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('promote-fers')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('promotion-dialog')).toHaveCount(0);
  await expect(page.getByTestId('square-b8')).toHaveAccessibleName(/Light fers/);
  await expect(page.getByTestId('square-b8')).toBeFocused();
  await expect(page.getByTestId('square-b8')).toHaveAttribute('tabindex', '0');
  await expect(page.getByTestId('move-history')).toContainText(/b7 – b8 = fers/);
  expect(errors).toEqual([]);
});
