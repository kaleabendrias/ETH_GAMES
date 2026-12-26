import { expect, test } from '@playwright/test';

test('Lamlameta moves all six captured pairs toward the score before settling', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const start = new Date('2026-01-01T10:00:00Z');
  await page.clock.install({ time: start });
  await page.goto('/games/lamlameta');
  await expect(page.getByTestId('lamlameta-board')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await page.clock.pauseAt(new Date(start.getTime() + 120_000));

  // The seventh move in the independent 46-turn game captures six pairs.
  for (const index of [0, 13, 10, 13, 7, 22]) {
    await page.getByTestId('pit-' + index).press('Enter');
    await page.clock.runFor(1000);
  }

  const score = page.getByTestId('scoreboard').locator('tbody tr').first().locator('td');
  const actors = page.locator('[data-capture-flight]');
  const distances = () => actors.evaluateAll((nodes) => {
    const destination = document.querySelector('[data-testid="scoreboard"] tbody td')!.getBoundingClientRect();
    return nodes.map((node) => {
      const rect = node.getBoundingClientRect();
      return Math.hypot(
        rect.x + rect.width / 2 - destination.x - destination.width / 2,
        rect.y + rect.height / 2 - destination.y - destination.height / 2,
      );
    });
  });

  await page.getByTestId('pit-1').press('Enter');
  for (let i = 0; i < 60 && await actors.count() < 6; i++) await page.clock.runFor(16);
  await expect(actors).toHaveCount(6);
  await expect(score).toHaveText('0');
  const first = await distances();
  await page.clock.runFor(32);
  const next = await distances();
  expect(next).toHaveLength(6);
  next.forEach((distance, index) => expect(distance).toBeLessThan(first[index]!));
  await page.clock.runFor(1000);
  await expect(actors).toHaveCount(0);
  await expect(score).toHaveText('12');
  await expect(page.getByTestId('status-bar')).toContainText('Player 2 to move');
});
