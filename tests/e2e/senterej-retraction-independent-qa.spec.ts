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

test('independent retraction browser QA: both seats, immutable replayed order, rapid input and restart', async ({ page }) => {
  const errors = captureErrors(page);
  await page.goto('/games/senterej');
  const retract = page.getByTestId('retract-werera');
  await expect(retract).toBeDisabled();

  await move(page, 'e2', 'e3');
  await page.getByTestId('seat-dark').click();
  await move(page, 'd7', 'd6');
  await move(page, 'd6', 'd5');
  await page.getByTestId('seat-light').click();
  await retract.click();

  await expect(page.getByTestId('square-e2')).toHaveAccessibleName(/Light medeq/);
  await expect(page.getByTestId('square-e3')).toHaveAccessibleName(/empty/);
  await expect(page.getByTestId('square-d5')).toHaveAccessibleName(/Dark medeq/);
  await expect(page.getByTestId('square-e2')).toBeFocused();
  await expect(page.getByTestId('square-e2')).toHaveAttribute('tabindex', '0');
  const replayedItems = page.getByTestId('move-history').locator('ol li');
  await expect(replayedItems).toHaveCount(2);
  await expect(replayedItems.nth(0)).toContainText('1.');
  await expect(replayedItems.nth(0)).toContainText(/Dark medeq d7 – d6/);
  await expect(replayedItems.nth(1)).toContainText('2.');
  await expect(replayedItems.nth(1)).toContainText(/Dark medeq d6 – d5/);

  await move(page, 'g1', 'f3');
  await page.getByTestId('seat-dark').click();
  await retract.click();
  await expect(page.getByTestId('square-d6')).toHaveAccessibleName(/Dark medeq/);
  await expect(page.getByTestId('square-d5')).toHaveAccessibleName(/empty/);
  await expect(page.getByTestId('square-f3')).toHaveAccessibleName(/Light feresenya/);
  await move(page, 'g8', 'f6');
  await expect(page.getByTestId('square-f6')).toHaveAccessibleName(/Dark feresenya/);
  await expect(page.getByTestId('move-history').locator('ol li')).toHaveCount(3);

  await retract.dblclick();
  await expect(page.getByTestId('square-g8')).toHaveAccessibleName(/Dark feresenya/);
  await expect(page.getByTestId('square-f6')).toHaveAccessibleName(/empty/);
  // Two click activations may retract two successive own-latest Dark moves,
  // but must never consume the retained Light substitution.
  await expect(page.getByTestId('square-d7')).toHaveAccessibleName(/Dark medeq/);
  await expect(page.getByTestId('square-d6')).toHaveAccessibleName(/empty/);
  await expect(page.getByTestId('square-f3')).toHaveAccessibleName(/Light feresenya/);
  await expect(page.getByTestId('move-history').locator('ol li')).toHaveCount(1);
  await expect(page.getByTestId('move-history')).toContainText(/Light feresenya g1 – f3/);
  await expect(retract).toBeDisabled();

  await page.getByTestId('senterej-restart').click();
  await page.getByTestId('senterej-restart').click();
  await expect(page.getByTestId('move-history')).toContainText(/No moves yet/);
  await expect(page.getByTestId('square-e2')).toHaveAccessibleName(/Light medeq/);
  await expect(page.getByTestId('square-d7')).toHaveAccessibleName(/Dark medeq/);
  await expect(page.getByTestId('square-f3')).toHaveAccessibleName(/empty/);
  await expect(page.getByTestId('seat-light')).toHaveAttribute('aria-pressed', 'true');
  await expect(retract).toBeDisabled();
  expect(errors).toEqual([]);
});

test('independent retraction browser QA: Dark first capture locks all takebacks and convention is visible', async ({ page }) => {
  const errors = captureErrors(page);
  await page.goto('/games/senterej');
  await move(page, 'a2', 'a3');
  await move(page, 'a3', 'a4');
  await move(page, 'a4', 'a5');
  await page.getByTestId('seat-dark').click();
  await move(page, 'b7', 'b6');
  await move(page, 'b6', 'a5');

  await expect(page.getByTestId('senterej-game')).toHaveAttribute('data-phase', 'alternating');
  await expect(page.getByTestId('phase-indicator')).toHaveText('Light turn');
  await expect(page.getByTestId('werera-controls')).toHaveCount(0);
  await expect(page.getByTestId('retract-werera')).toHaveCount(0);
  await expect(page.getByTestId('move-history').locator('ol li')).toHaveCount(5);
  await expect(page.getByTestId('move-history')).toContainText(/first capture: werera ends/i);
  await expect(page.getByTestId('square-a5')).toHaveAccessibleName(/Dark medeq/);
  await expect(page.getByTestId('status-bar')).toContainText(/non-capturer-first convention/i);

  const visibleConvention = page.locator('.senterej-instructions__body li').filter({ hasText: 'Local deterministic choice—not settled sourced fact' });
  await expect(visibleConvention).toBeVisible();
  await expect(visibleConvention).toContainText(/non-capturer takes the first ordinary alternating turn/i);
  await expect(visibleConvention).toContainText(/do not settle which player moves first/i);
  await page.getByTestId('rules-button').click();
  await expect(page.getByTestId('sources-panel')).toContainText(/Local deterministic digital convention, not a settled sourced rule/i);
  await expect(page.getByTestId('sources-panel')).toContainText(/non-capturer-first mapping is not established by the cited passages/i);
  expect(errors).toEqual([]);
});

test('independent retraction browser QA: mobile touch retraction remains operable without overflow', async ({ browser }) => {
  const context = await browser.newContext({
    viewport: { width: 320, height: 568 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 2,
  });
  const page = await context.newPage();
  const errors = captureErrors(page);
  await page.goto('/games/senterej');
  await page.getByTestId('square-e2').tap();
  await page.getByTestId('square-e3').tap();
  await page.getByTestId('seat-dark').tap();
  await page.getByTestId('square-d7').tap();
  await page.getByTestId('square-d6').tap();
  await page.getByTestId('seat-light').tap();
  const retract = page.getByTestId('retract-werera');
  const target = await retract.boundingBox();
  expect(target?.width ?? 0).toBeGreaterThanOrEqual(24);
  expect(target?.height ?? 0).toBeGreaterThanOrEqual(24);
  await retract.tap();
  await expect(page.getByTestId('square-e2')).toHaveAccessibleName(/Light medeq/);
  await expect(page.getByTestId('square-d6')).toHaveAccessibleName(/Dark medeq/);
  await expect(page.getByTestId('move-history').locator('ol li')).toHaveCount(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  expect(errors).toEqual([]);
  await context.close();
});

test('independent retraction browser QA: keyboard promotion cancellation and confirmation restore logical focus', async ({ page }) => {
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
  await expect(page.getByTestId('square-b7')).toHaveAccessibleName(/Light medeq/);
  await expect(page.getByTestId('move-history').locator('ol li')).toHaveCount(9);

  await page.keyboard.press('Enter');
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('promote-fers')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('promotion-dialog')).toHaveCount(0);
  await expect(page.getByTestId('square-b8')).toHaveAccessibleName(/Light fers/);
  await expect(page.getByTestId('square-b8')).toBeFocused();
  await expect(page.getByTestId('square-b8')).toHaveAttribute('tabindex', '0');
  await expect(page.getByTestId('move-history').locator('ol li')).toHaveCount(10);
  expect(errors).toEqual([]);
});
