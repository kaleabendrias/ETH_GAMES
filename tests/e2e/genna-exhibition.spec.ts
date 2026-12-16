import { expect, test } from '@playwright/test';

test('exhibition advances real first-half, half-time and regulation phases through the production animation loop', async ({ page }) => {
  test.setTimeout(60_000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  await page.clock.install();
  await page.goto('/games/genna');
  await page.getByTestId('profile-exhibition').click();
  await page.getByTestId('start-game').click();
  await expect(page.getByTestId('genna-field')).toHaveAttribute('data-period', 'first-half');

  // The public 60× clock is selected by the exhibition profile. Virtual time
  // drives the same requestAnimationFrame/fixed-step engine without waiting
  // for half a minute of wall time or injecting match state into React.
  await page.clock.runFor(32_000);
  await expect(page.getByTestId('genna-game')).toHaveAttribute('data-phase', 'halftime');
  await expect(page.getByTestId('genna-field')).toHaveAttribute('data-period', 'first-half');
  await expect(page.getByTestId('strike-button')).toBeDisabled();
  await expect(page.locator('.genna-event-log [data-event-kind="halftime"]')).toHaveCount(1);
  await page.clock.runFor(10_100);
  await expect(page.getByTestId('genna-game')).toHaveAttribute('data-phase', 'playing');
  await expect(page.getByTestId('genna-field')).toHaveAttribute('data-period', 'second-half');
  await expect(page.getByTestId('strike-button')).toBeEnabled();
  await expect(page.locator('.genna-event-log [data-event-kind="second-half"]')).toHaveCount(1);

  await page.clock.runFor(30_100);
  const completedPhase = await page.getByTestId('genna-game').getAttribute('data-phase');
  if (completedPhase === 'extra-time-offer') {
    await expect(page.getByTestId('extra-time-offer')).toBeVisible();
    await expect(page.getByTestId('match-clock')).toHaveText('60:00');
    await page.getByTestId('start-extra-time').click();
    await expect(page.getByTestId('genna-field')).toHaveAttribute('data-period', 'extra-time');
  } else {
    await expect(page.getByTestId('genna-game')).toHaveAttribute('data-phase', 'finished');
    await expect(page.getByTestId('result-panel')).toBeVisible();
    await expect(page.getByTestId('result-panel')).toContainText('Modern exhibition');
    await expect(page.getByTestId('result-panel')).toContainText('two 30-minute halves are complete');
    await expect(page.getByTestId('extra-time-offer')).toHaveCount(0);
  }
  expect(errors).toEqual([]);
});

test('320px portrait keeps every match action reachable and restart clears held touch input', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto('/games/genna');
  await page.getByTestId('profile-exhibition').click();
  await page.getByTestId('start-game').click();
  await page.getByTestId('genna-field').evaluate((element) => element.scrollIntoView({ block: 'center', behavior: 'instant' }));

  const field = await page.getByTestId('genna-field').boundingBox();
  const controls = await page.getByTestId('touch-controls').boundingBox();
  expect(field).not.toBeNull();
  expect(controls).not.toBeNull();
  expect(field?.y).toBeGreaterThanOrEqual(0);
  expect((field?.y ?? 0) + (field?.height ?? 1000)).toBeLessThanOrEqual(740);
  expect(controls?.y).toBeGreaterThanOrEqual(0);
  expect((controls?.y ?? 0) + (controls?.height ?? 1000)).toBeLessThanOrEqual(740);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

  const targets = await page.getByTestId('touch-controls').locator('button').evaluateAll((buttons) => buttons.map((button) => {
    const box = button.getBoundingClientRect();
    return { name: button.getAttribute('aria-label') ?? button.textContent, width: box.width, height: box.height };
  }));
  for (const target of targets) {
    expect(target.width, `${target.name} width`).toBeGreaterThanOrEqual(44);
    expect(target.height, `${target.name} height`).toBeGreaterThanOrEqual(44);
  }

  const right = page.getByTestId('move-right');
  await right.dispatchEvent('pointerdown', { pointerId: 23, pointerType: 'touch', isPrimary: true });
  await expect(right).toHaveAttribute('aria-pressed', 'true');
  await page.getByTestId('genna-restart').click();
  await expect(page.getByTestId('move-right')).toHaveAttribute('aria-pressed', 'false');
  await expect(page.getByTestId('score-home')).toHaveText('0');
  await expect(page.getByTestId('score-away')).toHaveText('0');
  await expect(page.getByTestId('genna-field')).toHaveAttribute('data-ball-x', '45.0000');
  expect(errors).toEqual([]);
});
