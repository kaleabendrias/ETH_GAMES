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

async function startTraditional(page: Page, target = 3) {
  await page.goto('/games/genna');
  await expect(page.getByTestId('genna-setup')).toBeVisible();
  await page.getByTestId('target-select').selectOption(String(target));
  await page.getByTestId('start-game').click();
}

/** Plays through the public keyboard controls until either side scores. */
async function playUntilGoal(page: Page) {
  await expect(page.getByTestId('genna-game')).toHaveAttribute('data-phase', 'playing', { timeout: 5_000 });
  const field = page.getByTestId('field-focus');
  await field.focus();
  await page.waitForTimeout(250);
  const directionKeys = (x: number, y: number) => {
    const keys: string[] = [];
    if (x > 0.35) keys.push('ArrowRight');
    if (x < -0.35) keys.push('ArrowLeft');
    if (y > 0.35) keys.push('ArrowDown');
    if (y < -0.35) keys.push('ArrowUp');
    return keys;
  };
  const holdDirection = async (x: number, y: number) => {
    const keys = directionKeys(x, y);
    for (const key of keys) await page.keyboard.down(key);
    await page.waitForTimeout(125);
    for (const key of keys) await page.keyboard.up(key);
  };
  for (let attempt = 0; attempt < 120; attempt += 1) {
    const home = Number(await page.getByTestId('score-home').textContent());
    const away = Number(await page.getByTestId('score-away').textContent());
    if (home + away > 0 || await page.getByTestId('result-panel').count() > 0) return;
    const ballX = Number(await page.getByTestId('genna-field').getAttribute('data-ball-x'));
    const ballY = Number(await page.getByTestId('genna-field').getAttribute('data-ball-y'));
    const playerX = Number(await page.getByTestId('controlled-player').getAttribute('data-x'));
    const playerY = Number(await page.getByTestId('controlled-player').getAttribute('data-y'));
    const distance = Math.hypot(ballX - playerX, ballY - playerY);
    if (distance > 14 && attempt % 3 === 0) {
      // Allow the production React switch to render before sampling the new
      // controlled player; otherwise the driver can navigate using stale state.
      await page.keyboard.press('KeyQ');
      await page.waitForTimeout(30);
    } else if (distance > 1.5) {
      await holdDirection(ballX - playerX, ballY - playerY);
    } else {
      // Carry into a clear goal lane before shooting straight across the line;
      // a distant diagonal would hit the touchline instead of the goal mouth.
      const targetY = ballY < 18 ? 14 : 22;
      if (Math.abs(ballY - targetY) > 1.2) {
        await holdDirection(0, targetY - ballY);
      } else {
        await page.keyboard.down('ArrowRight');
        await page.keyboard.press('Space');
        await page.waitForTimeout(45);
        await page.keyboard.up('ArrowRight');
        await page.waitForTimeout(90);
      }
    }
  }
  const home = await page.getByTestId('score-home').textContent();
  const away = await page.getByTestId('score-away').textContent();
  throw new Error(`No natural goal after 120 public-control attempts; score ${home}–${away}`);
}

test('traditional arcade gameplay performs the stick tap, scores, names the result and replays without console errors', async ({ page }) => {
  test.setTimeout(60_000);
  const errors = captureBrowserErrors(page);
  await startTraditional(page, 1);

  await expect(page.getByTestId('genna-game')).toHaveAttribute('data-phase', 'captains');
  await expect(page.getByTestId('genna-field')).toHaveAttribute('data-ball-x', '36.0000');
  await expect(page.getByTestId('genna-field')).toHaveAttribute('data-ball-y', '18.0000');
  await expect(page.locator('.genna-captain')).toHaveCount(2);
  await expect(page.getByTestId('strike-button')).toBeDisabled();
  await playUntilGoal(page);

  await expect(page.getByTestId('result-panel')).toBeVisible({ timeout: 5_000 });
  const home = Number(await page.getByTestId('score-home').textContent());
  const away = Number(await page.getByTestId('score-away').textContent());
  expect(home + away).toBe(1);
  await expect(page.getByTestId('result-panel')).toContainText('Traditional open-field');
  await expect(page.locator('.genna-event-log [data-event-kind="goal"]')).toHaveCount(1);

  await page.getByRole('button', { name: 'Replay traditional match' }).click();
  await expect(page.getByTestId('genna-game')).toHaveAttribute('data-phase', 'captains');
  await expect(page.getByTestId('score-home')).toHaveText('0');
  await expect(page.getByTestId('score-away')).toHaveText('0');
  await expect(page.getByTestId('result-panel')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('a non-winning browser goal returns both teams to their halves for a centre restart', async ({ page }) => {
  test.setTimeout(60_000);
  const errors = captureBrowserErrors(page);
  await startTraditional(page, 3);
  await playUntilGoal(page);

  const home = Number(await page.getByTestId('score-home').textContent());
  const away = Number(await page.getByTestId('score-away').textContent());
  expect(home + away).toBe(1);
  await expect(page.locator('.genna-event-log [data-event-kind="restart"]').filter({ hasText: /Teams return to their halves/ })).toBeVisible({ timeout: 5_000 });
  await expect(page.getByTestId('genna-game')).toHaveAttribute('data-phase', 'playing');
  const ballX = Number(await page.getByTestId('genna-field').getAttribute('data-ball-x'));
  const ballY = Number(await page.getByTestId('genna-field').getAttribute('data-ball-y'));
  expect(Math.abs(ballX - 36)).toBeLessThan(2);
  expect(Math.abs(ballY - 18)).toBeLessThan(2);
  const homePositions = await page.locator('.genna-player--team-1').evaluateAll((players) => players.map((player) => Number(player.getAttribute('data-x'))));
  const awayPositions = await page.locator('.genna-player--team-2').evaluateAll((players) => players.map((player) => Number(player.getAttribute('data-x'))));
  expect(homePositions.every((x) => x < 36)).toBe(true);
  expect(awayPositions.every((x) => x > 36)).toBe(true);
  expect(errors).toEqual([]);
});

test('modern exhibition profile, digital clock, pause, restart and source links work in a real browser', async ({ page }) => {
  const errors = captureBrowserErrors(page);
  await page.goto('/games/genna');
  await expect(page.locator('.genna-source-links a')).toHaveCount(5);
  const sourceHrefs = await page.locator('.genna-source-links a').evaluateAll((links) => links.map((link) => link.getAttribute('href')));
  expect(new Set(sourceHrefs).size).toBeGreaterThanOrEqual(3);

  await page.getByTestId('profile-exhibition').click();
  await expect(page.getByText('90 × 45 metres')).toBeVisible();
  await expect(page.getByTestId('clock-rate-select')).toHaveValue('60');
  await page.getByTestId('start-game').click();
  await expect(page.getByTestId('genna-game')).toHaveAttribute('data-profile', 'exhibition');
  await expect(page.getByTestId('genna-game')).toHaveAttribute('data-phase', 'playing');
  await expect(page.locator('[data-player-id]')).toHaveCount(20);
  await expect(page.getByTestId('genna-field')).toHaveAttribute('data-period', 'first-half');
  await expect(page.locator('.genna-captain')).toHaveCount(0);

  await page.getByTestId('field-focus').focus();
  await page.waitForTimeout(275);
  await page.keyboard.press('Space');
  await page.waitForTimeout(80);
  expect(Number(await page.getByTestId('genna-field').getAttribute('data-ball-x'))).toBeGreaterThan(45);

  await page.getByTestId('pause-button').click();
  await expect(page.getByTestId('phase-indicator')).toHaveText('Paused');
  const pausedClock = await page.getByTestId('match-clock').textContent();
  const pausedBall = await page.getByTestId('genna-field').getAttribute('data-ball-x');
  await page.waitForTimeout(350);
  await expect(page.getByTestId('match-clock')).toHaveText(pausedClock ?? '');
  await expect(page.getByTestId('genna-field')).toHaveAttribute('data-ball-x', pausedBall ?? '');

  await page.getByTestId('clock-1').click();
  await page.getByTestId('pause-button').click();
  await expect(page.getByTestId('clock-1')).toHaveAttribute('aria-pressed', 'true');
  await page.getByTestId('genna-restart').click();
  await expect(page.getByTestId('score-home')).toHaveText('0');
  await expect(page.getByTestId('score-away')).toHaveText('0');
  await expect(page.getByTestId('match-clock')).toHaveText('00:00');
  await expect(page.getByTestId('genna-field')).toHaveAttribute('data-period', 'first-half');
  expect(errors).toEqual([]);
});

test('portrait mobile keeps the live field and 44px touch controls reachable, with reduced motion and no overflow', async ({ page }) => {
  const errors = captureBrowserErrors(page);
  await page.setViewportSize({ width: 375, height: 812 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await startTraditional(page, 3);

  await expect(page.getByTestId('genna-game')).toHaveAttribute('data-reduced-motion', 'true');
  const animation = await page.locator('.genna-captain--1 .genna-player__stick').evaluate((element) => getComputedStyle(element).animationName);
  expect(animation).toBe('none');
  await expect(page.getByTestId('genna-game')).toHaveAttribute('data-phase', 'playing', { timeout: 5_000 });

  await page.getByTestId('genna-field').evaluate((element) => element.scrollIntoView({ block: 'center', behavior: 'instant' }));
  const fieldBox = await page.getByTestId('genna-field').boundingBox();
  const controlsBox = await page.getByTestId('touch-controls').boundingBox();
  expect(fieldBox).not.toBeNull();
  expect(controlsBox).not.toBeNull();
  expect((fieldBox?.y ?? -1)).toBeGreaterThanOrEqual(0);
  expect((fieldBox?.y ?? 0) + (fieldBox?.height ?? 1000)).toBeLessThanOrEqual(812);
  expect((controlsBox?.y ?? -1)).toBeGreaterThanOrEqual(0);
  expect((controlsBox?.y ?? 0) + (controlsBox?.height ?? 1000)).toBeLessThanOrEqual(812);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

  const targets = await page.getByTestId('touch-controls').locator('button').evaluateAll((buttons) => buttons.map((button) => {
    const box = button.getBoundingClientRect();
    return { name: button.getAttribute('aria-label') ?? button.textContent, width: box.width, height: box.height };
  }));
  for (const target of targets) {
    expect(target.height, `${target.name} touch height`).toBeGreaterThanOrEqual(44);
    expect(target.width, `${target.name} touch width`).toBeGreaterThanOrEqual(44);
  }

  const before = Number(await page.getByTestId('controlled-player').getAttribute('data-x'));
  const right = page.getByTestId('move-right');
  await right.dispatchEvent('pointerdown', { pointerId: 9, pointerType: 'touch', isPrimary: true });
  await expect(right).toHaveAttribute('aria-pressed', 'true');
  await page.waitForTimeout(350);
  await right.dispatchEvent('pointerup', { pointerId: 9, pointerType: 'touch', isPrimary: true });
  await expect(right).toHaveAttribute('aria-pressed', 'false');
  expect(Number(await page.getByTestId('controlled-player').getAttribute('data-x'))).toBeGreaterThan(before);

  await page.getByTestId('shield-button').click();
  await expect(page.getByTestId('shield-button')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('genna-field')).toBeVisible();
  await expect(page.getByRole('group', { name: /Genna field controls/i })).toBeVisible();
  expect(errors).toEqual([]);
});
