import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

function errorsFrom(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`console: ${message.text()}`);
  });
  return errors;
}

async function startTraditional(page: Page, target: '1' | '3' = '3') {
  await page.goto('/games/genna');
  await expect(page.getByTestId('genna-setup')).toBeVisible();
  await page.getByTestId('target-select').selectOption(target);
  await page.getByTestId('start-game').click();
  await expect(page.getByTestId('genna-game')).toHaveAttribute('data-phase', 'playing', { timeout: 5_000 });
}

async function holdToward(page: Page, x: number, y: number, milliseconds = 125) {
  const keys: string[] = [];
  if (x > 0.35) keys.push('ArrowRight');
  if (x < -0.35) keys.push('ArrowLeft');
  if (y > 0.35) keys.push('ArrowDown');
  if (y < -0.35) keys.push('ArrowUp');
  for (const key of keys) await page.keyboard.down(key);
  await page.waitForTimeout(milliseconds);
  for (const key of keys) await page.keyboard.up(key);
}

/** Uses only visible production keyboard controls and live SVG state. */
async function playUntilAnyGoal(page: Page) {
  await expect(page.getByTestId('genna-game')).toHaveAttribute('data-phase', 'playing');
  await page.getByTestId('field-focus').focus();
  await page.waitForTimeout(250);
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
      await page.keyboard.press('KeyQ');
      await page.waitForTimeout(30);
    } else if (distance > 1.5) {
      await holdToward(page, ballX - playerX, ballY - playerY);
    } else {
      const targetY = ballY < 18 ? 14 : 22;
      if (Math.abs(ballY - targetY) > 1.2) {
        await holdToward(page, 0, targetY - ballY);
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

test('natural traditional play scores, names the result and replays without browser errors', async ({ page }) => {
  test.setTimeout(70_000);
  const errors = errorsFrom(page);
  await startTraditional(page, '1');
  await playUntilAnyGoal(page);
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

test('a natural non-winning traditional goal returns to centre and repeated restart is clean', async ({ page }) => {
  test.setTimeout(70_000);
  const errors = errorsFrom(page);
  await startTraditional(page, '3');
  await playUntilAnyGoal(page);
  await expect(page.locator('.genna-event-log [data-event-kind="restart"]').filter({ hasText: /Teams return to their halves/ })).toBeVisible({ timeout: 5_000 });
  await expect(page.getByTestId('genna-game')).toHaveAttribute('data-phase', 'playing');
  expect(Math.abs(Number(await page.getByTestId('genna-field').getAttribute('data-ball-x')) - 36)).toBeLessThan(2);
  expect(Math.abs(Number(await page.getByTestId('genna-field').getAttribute('data-ball-y')) - 18)).toBeLessThan(2);

  for (let index = 0; index < 4; index += 1) await page.getByTestId('genna-restart').click();
  await expect(page.getByTestId('genna-game')).toHaveAttribute('data-phase', 'captains');
  await expect(page.getByTestId('score-home')).toHaveText('0');
  await expect(page.getByTestId('score-away')).toHaveText('0');
  await expect(page.getByTestId('genna-field')).toHaveAttribute('data-ball-x', '36.0000');
  await expect(page.getByTestId('result-panel')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('production animation loop completes tied regulation, extra time and all six exhibition penalties', async ({ page }) => {
  test.setTimeout(90_000);
  const errors = errorsFrom(page);
  await page.clock.install();
  await page.goto('/games/genna');
  await page.getByTestId('profile-exhibition').click();
  await page.getByTestId('start-game').click();
  await expect(page.locator('[data-player-id]')).toHaveCount(20);
  await expect(page.getByTestId('genna-field')).toHaveAttribute('data-period', 'first-half');

  await page.clock.runFor(30_100);
  await expect(page.getByTestId('genna-game')).toHaveAttribute('data-phase', 'halftime');
  await expect(page.getByTestId('match-clock')).toHaveAttribute('aria-label', /^Half-time: /);
  await page.clock.runFor(10_100);
  await expect(page.getByTestId('genna-field')).toHaveAttribute('data-period', 'second-half');
  await page.clock.runFor(30_100);
  await expect(page.getByTestId('extra-time-offer')).toBeVisible();
  await expect(page.getByTestId('match-clock')).toHaveText('60:00');

  await page.getByTestId('start-extra-time').click();
  await expect(page.getByTestId('genna-field')).toHaveAttribute('data-period', 'extra-time');
  await page.clock.runFor(20_100);
  await expect(page.getByTestId('penalty-panel')).toBeVisible();

  for (let round = 1; round <= 3; round += 1) {
    await page.getByTestId('penalty-left').click();
    if (round < 3) await expect(page.locator('.genna-penalty-attempts li')).toHaveCount(round * 2, { timeout: 5_000 });
  }
  await expect(page.getByTestId('result-panel')).toBeVisible({ timeout: 5_000 });
  await expect(page.getByTestId('result-panel')).toContainText('Modern exhibition');
  await expect(page.getByTestId('result-panel')).toContainText(/All three penalty shots per side are complete/);
  await page.getByRole('button', { name: 'Replay modern exhibition' }).click();
  await expect(page.getByTestId('genna-field')).toHaveAttribute('data-period', 'first-half');
  await expect(page.getByTestId('score-home')).toHaveText('0');
  await expect(page.getByTestId('score-away')).toHaveText('0');
  expect(errors).toEqual([]);
});

test('exhibition keyboard and rapid repeated controls remain valid and restart cleanly', async ({ page }) => {
  const errors = errorsFrom(page);
  await page.goto('/games/genna');
  await page.getByTestId('profile-exhibition').click();
  await page.getByTestId('start-game').click();
  await page.getByTestId('clock-1').click();
  await page.getByTestId('field-focus').focus();
  await page.waitForTimeout(250);
  const initialX = Number(await page.getByTestId('controlled-player').getAttribute('data-x'));
  await page.keyboard.down('ArrowRight');
  await page.waitForTimeout(300);
  await page.keyboard.up('ArrowRight');
  expect(Number(await page.getByTestId('controlled-player').getAttribute('data-x'))).toBeGreaterThan(initialX);
  for (let index = 0; index < 12; index += 1) {
    await page.keyboard.press(index % 2 === 0 ? 'Space' : 'KeyE');
    if (index % 3 === 0) await page.keyboard.press('KeyQ');
  }
  await page.getByTestId('pause-button').click();
  const pausedClock = await page.getByTestId('match-clock').textContent();
  const pausedBall = await page.getByTestId('genna-field').getAttribute('data-ball-x');
  await page.waitForTimeout(250);
  await expect(page.getByTestId('match-clock')).toHaveText(pausedClock ?? '');
  await expect(page.getByTestId('genna-field')).toHaveAttribute('data-ball-x', pausedBall ?? '');
  await page.getByTestId('genna-restart').click();
  await expect(page.getByTestId('score-home')).toHaveText('0');
  await expect(page.getByTestId('score-away')).toHaveText('0');
  await expect(page.getByTestId('match-clock')).toHaveText('00:00');
  await expect(page.getByTestId('genna-field')).toHaveAttribute('data-period', 'first-half');
  expect(errors).toEqual([]);
});

for (const viewport of [{ width: 320, height: 740 }, { width: 375, height: 812 }]) {
  test(`${viewport.width}px portrait keeps the field and accessible 44px controls usable`, async ({ page }) => {
    const errors = errorsFrom(page);
    await page.setViewportSize(viewport);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await startTraditional(page, '3');
    await expect(page.getByTestId('genna-game')).toHaveAttribute('data-reduced-motion', 'true');
    await page.getByTestId('genna-field').evaluate((element) => element.scrollIntoView({ block: 'center', behavior: 'instant' }));
    const field = await page.getByTestId('genna-field').boundingBox();
    const controls = await page.getByTestId('touch-controls').boundingBox();
    expect(field).not.toBeNull();
    expect(controls).not.toBeNull();
    expect(field?.y).toBeGreaterThanOrEqual(0);
    expect((field?.y ?? 0) + (field?.height ?? 1000)).toBeLessThanOrEqual(viewport.height);
    expect(controls?.y).toBeGreaterThanOrEqual(0);
    expect((controls?.y ?? 0) + (controls?.height ?? 1000)).toBeLessThanOrEqual(viewport.height);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

    const buttons = page.getByTestId('touch-controls').locator('button');
    const targets = await buttons.evaluateAll((elements) => elements.map((button) => {
      const box = button.getBoundingClientRect();
      return { name: button.getAttribute('aria-label') ?? button.textContent?.trim(), width: box.width, height: box.height };
    }));
    for (const target of targets) {
      expect(target.name).toBeTruthy();
      expect(target.width, `${target.name} width`).toBeGreaterThanOrEqual(44);
      expect(target.height, `${target.name} height`).toBeGreaterThanOrEqual(44);
    }
    const before = Number(await page.getByTestId('controlled-player').getAttribute('data-x'));
    const right = page.getByTestId('move-right');
    await right.dispatchEvent('pointerdown', { pointerId: 9, pointerType: 'touch', isPrimary: true });
    await page.waitForTimeout(300);
    await right.dispatchEvent('pointerup', { pointerId: 9, pointerType: 'touch', isPrimary: true });
    expect(Number(await page.getByTestId('controlled-player').getAttribute('data-x'))).toBeGreaterThan(before);
    await expect(right).toHaveAttribute('aria-pressed', 'false');
    await page.getByTestId('shield-button').click();
    await expect(page.getByTestId('shield-button')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('img', { name: /Live Genna field/i })).toBeVisible();
    expect(errors).toEqual([]);
  });
}

test('keyboard accessibility, research link and source disclosures work on the public route', async ({ page }) => {
  const errors = errorsFrom(page);
  await page.goto('/games/genna');
  await expect(page.getByTestId('profile-traditional')).toBeChecked();
  await expect(page.getByTestId('profile-traditional')).toHaveAccessibleName(/Traditional open-field/);
  await expect(page.getByTestId('profile-exhibition')).toHaveAccessibleName(/Modern exhibition/);
  await expect(page.locator('.genna-source-links a')).toHaveCount(5);
  const hrefs = await page.locator('.genna-source-links a').evaluateAll((links) => links.map((link) => link.getAttribute('href')));
  expect(new Set(hrefs).size).toBeGreaterThanOrEqual(3);
  await expect(page.getByText(/No offside, cards, penalty areas or fixed foul code are presented as traditional/)).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Disclosed digital adaptations' })).toBeVisible();
  await page.getByRole('link', { name: /Read the complete Genna research dossier/ }).click();
  await expect(page).toHaveURL(/\/research\/genna$/);
  await expect(page.getByRole('heading', { name: '10. Acceptance criteria' })).toBeVisible();
  await expect(page.getByRole('heading', { level: 1, name: /Genna/ })).toBeVisible();
  expect(errors).toEqual([]);
});
