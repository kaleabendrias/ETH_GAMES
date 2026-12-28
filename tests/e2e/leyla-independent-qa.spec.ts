import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';

const hole = (page: Page, n: number) => page.getByTestId('pit-' + (n - 1));
const collect = [4, 11, 3, 10, 1, 7];
const win = [4, 10, 4, 11, 4, 12, 3, 11, 3];

function recordErrors(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', e => { if (e.type() === 'error') errors.push(e.text()); });
  return errors;
}

async function center(locator: Locator) {
  return locator.evaluate(node => {
    const r = node.getBoundingClientRect();
    return [r.x + r.width / 2, r.y + r.height / 2] as const;
  });
}

for (const phone of [false, true]) {
  test(`Leyla sowing, pair, capture and interruption via ${phone ? 'touch' : 'keyboard'}`, async ({ browser }) => {
    const width = phone ? 390 : 1440;
    const page = await browser.newPage({
      viewport: { width, height: phone ? 844 : 900 }, hasTouch: phone, reducedMotion: 'no-preference',
    });
    const errors = recordErrors(page);
    const start = new Date('2026-12-12T13:00:00Z');
    await page.clock.install({ time: start });
    await page.goto('/');
    await page.getByRole('link', { name: /Play game · Leyla/ }).click();
    const board = page.getByTestId('leyla-board');
    const status = page.getByTestId('status-bar');
    const actor = page.locator('.ly-flight');
    const play = (n: number) => phone ? hole(page, n).tap() : hole(page, n).press('Enter');
    await expect(board).toBeInViewport({ ratio: 1 });
    await page.evaluate(() => document.fonts.ready);
    await page.clock.pauseAt(new Date(start.getTime() + 120000));
    await expect(page.locator('[data-pit][data-count="4"]')).toHaveCount(12);
    await expect(hole(page, 11)).toBeDisabled();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    if (!phone) {
      await board.focus();
      await page.keyboard.press('Tab');
      await expect(hole(page, 1)).toBeFocused();
    }
    const [x] = await center(hole(page, 4));
    const [dest] = await center(hole(page, 3));
    await play(4);
    await page.clock.runFor(32);
    await expect(actor).toHaveAttribute('data-from', '3');
    await expect(actor).toHaveAttribute('data-to', '2');
    const [mid] = await center(actor);
    expect(mid).toBeLessThan(x);
    expect(mid).toBeGreaterThan(dest);
    await hole(page, 5).press('Enter');
    await page.clock.runFor(176);
    await expect(actor).toHaveAttribute('data-to', '11');
    const [, y] = await center(actor);
    await page.clock.runFor(26);
    expect((await center(actor))[1]).toBeLessThan(y);
    await page.clock.fastForward(1700);
    await expect(actor).toHaveCount(0);
    await expect(status).toContainText('Player 2 to sow');
    await expect(hole(page, 2)).toHaveAttribute('data-count', '1');
    await play(11);
    await page.clock.fastForward(1800);
    await expect(status).toContainText('Claimed holes 2 and 11');
    for (const n of [2, 11]) {
      await expect(hole(page, n)).toHaveAccessibleName(/claimed by Player 2/);
      await expect(hole(page, n)).toBeDisabled();
    }
    await play(3);
    await page.clock.fastForward(1600);
    await expect(actor).toHaveText('+2');
    const [, origin] = await center(actor);
    await page.clock.runFor(170);
    expect((await center(actor))[1]).toBeLessThan(origin - 30);
    await page.clock.fastForward(380);
    await expect(page.locator('[data-bank="0"]')).toHaveText('2');
    await expect(status).toContainText('Player 2 to sow');
    await play(10);
    await page.clock.runFor(85);
    await expect(actor).toBeVisible();
    await page.getByTestId('restart-button').click();
    await page.clock.fastForward(3000);
    await expect(actor).toHaveCount(0);
    await expect(page.locator('[data-pit][data-count="4"]')).toHaveCount(12);
    await expect(page.locator('[data-claim]')).toHaveCount(0);
    await expect(status).toContainText('Player 1 to sow');
    await page.getByTestId('rules-button').click();
    const sources = page.getByTestId('sources-panel');
    await expect(sources).toContainText('Jigjiga');
    await expect(sources).toContainText('Pankhurst');
    await expect(sources).toContainText('Reconstruction');
    expect(errors).toEqual([]);
    await page.close();
  });
}

test('Leyla reduced motion in fullscreen, lender choices, ledger, repayment, win and replay', async ({ page }) => {
  const errors = recordErrors(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/games/leyla');
  const status = page.getByTestId('status-bar');
  const summary = page.getByTestId('round-summary');
  const play = async (sequence: number[]) => {
    for (const n of sequence) {
      await expect(hole(page, n)).toBeEnabled();
      await hole(page, n).press('Enter');
      await expect(page.getByTestId('leyla-motion')).toHaveCount(0);
    }
  };
  await page.getByTestId('fullscreen').click();
  await expect(page.getByTestId('game-page')).toHaveAttribute('data-screen', 'native');
  await play(collect.slice(0, 2));
  await expect(hole(page, 2)).toHaveAttribute('data-recent', 'end');
  await expect(hole(page, 11)).toHaveAttribute('data-recent', 'pair');
  await play(collect.slice(2));
  await expect(summary).toContainText('Fill 4 holes each. Keep 14 / 2');
  await expect(summary).toContainText('Player 1 may lend two to Player 2');
  await page.getByTestId('refill').click();
  await expect(page.locator('[data-pit][data-count="4"]')).toHaveCount(8);
  await expect(page.locator('[data-bank]')).toHaveText(['14', '2']);
  await page.getByTestId('restart-button').click();
  await play(collect);
  await page.getByTestId('lend-two').click();
  await expect(page.locator('[data-pit][data-count="4"]')).toHaveCount(10);
  await expect(page.locator('[data-bank]')).toHaveText(['8', '0']);
  await expect(page.getByTestId('leyla-game')).toContainText('Player 2 owes two to Player 1');
  await play([5, 10, 6, 11, 6, 12, 6]);
  await expect(summary).toContainText('Player 2 repaid two');
  await expect(summary).toContainText('Player 1 surrendered one');
  await expect(summary).toContainText('Keep 0 / 16');
  await page.getByTestId('refill').click();
  await expect(status).toContainText('Round 03');
  await page.getByText(/Match ledger/).click();
  await expect(page.locator('details[open]')).toContainText('Player 1 lent two');
  await expect(page.locator('details[open]')).toContainText('Player 2 repaid two');
  await page.getByTestId('restart-button').click();
  await play(win);
  await expect(page.getByTestId('result-panel')).toContainText('Player 1 wins Leyla');
  await expect(page.locator('[data-bank]')).toHaveText(['46', '2']);
  await page.getByTestId('fullscreen').click();
  await expect(status).toContainText('Player 1 wins');
  await page.getByRole('button', { name: 'Play again' }).click();
  await expect(status).toContainText('Round 01');
  await expect(page.locator('[data-bank]')).toHaveText(['0', '0']);
  expect(errors).toEqual([]);
});
