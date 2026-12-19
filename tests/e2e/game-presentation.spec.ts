import { expect, test } from '@playwright/test';
import type { Locator } from '@playwright/test';

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

async function sampleTravel(locator: Locator) {
  return locator.evaluate((element) => {
    const animation = element.getAnimations()[0]!;
    animation.pause();
    const duration = Number(animation.effect!.getTiming().duration);
    return [0, .5, 1].map((progress) => {
      animation.currentTime = progress * duration;
      return element.getBoundingClientRect().y;
    });
  });
}

test('Senterej shows the board before instructions and carries a medeq to its new square', async ({ page }) => {
  await page.goto('/games/senterej');
  const board = page.getByTestId('senterej-board');
  await expect(board).toBeInViewport();
  await page.getByTestId('square-e2').tap();
  await page.getByTestId('square-e3').tap();
  const [start, middle, end] = await sampleTravel(page.getByTestId('square-e3').locator('.senterej-piece'));
  expect(start).toBeGreaterThan(middle!);
  expect(middle).toBeGreaterThan(end!);
  await expect(page.getByTestId('square-e3')).toHaveAccessibleName(/Light medeq/);
  await page.getByTestId('square-e3').tap();
  await page.getByTestId('square-e4').tap();
  await page.getByTestId('senterej-restart').evaluate((button: HTMLButtonElement) => button.click());
  await expect(page.getByTestId('square-e2')).toHaveAccessibleName(/Light medeq/);
  expect(await board.evaluate((node) => node.getAnimations({ subtree: true }).length)).toBe(0);
});

test('Gebeta follows the first pits in order and cancels the relay on restart', async ({ page }) => {
  await page.goto('/games/gebeta');
  await page.getByTestId('start-game').tap();
  await page.getByTestId('pit-0').tap();
  const positions = await page.locator('.seed-trail').evaluate((seed) => {
    const animation = seed.getAnimations()[0]!;
    animation.pause();
    const effect = animation.effect as KeyframeEffect;
    return effect.getKeyframes().slice(0, 5).map((frame, i) => {
      animation.currentTime = frame.computedOffset * Number(effect.getTiming().duration);
      const rect = document.querySelector(`[data-pit="${i}"]`)!.getBoundingClientRect();
      return Math.abs(seed.getBoundingClientRect().x - (rect.x + rect.width / 2));
    });
  });
  expect(positions).toHaveLength(5);
  expect(Math.max(...positions)).toBeLessThan(1);
  await expect(page.getByTestId('status-bar')).toContainText('Player 2 to move');
  await page.getByRole('button', { name: 'Restart profile' }).tap();
  expect(await page.locator('.seed-trail').evaluate((node) => node.getAnimations().length)).toBe(0);
  await expect(page.getByTestId('pit-0')).toHaveAccessibleName(/4 counters/);
});

test('reduced motion keeps destination cues without board travel', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/games/gebeta');
  await page.getByTestId('start-game').tap();
  await page.getByTestId('pit-0').tap();
  await expect(page.locator('[data-arrival=true]')).toHaveCount(1);
  expect(await page.locator('.seed-trail').evaluate((node) => node.getAnimations().length)).toBe(0);
  await page.goto('/games/senterej');
  await page.getByTestId('square-e2').tap();
  await page.getByTestId('square-e3').tap();
  const target = page.getByTestId('square-e3');
  await expect(target).toHaveAttribute('data-last-move', 'true');
  expect(await target.evaluate((node) => node.getAnimations({ subtree: true }).length)).toBe(0);
});

test('Genna starts with both the field and touch controls in view', async ({ page }) => {
  await page.goto('/games/genna');
  await page.getByRole('button', { name: 'Sound off' }).tap();
  await expect(page.getByRole('button', { name: 'Sound on' })).toHaveAttribute('aria-pressed', 'true');
  await page.getByTestId('start-game').tap();
  await expect(page.getByTestId('genna-field')).toBeInViewport({ ratio: 1 });
  await expect(page.getByTestId('touch-controls')).toBeInViewport({ ratio: 1 });
});
