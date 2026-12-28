import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

async function ready(page: Page) {
  await expect(page.getByTestId('tapata-game')).toHaveAttribute('data-busy', 'false');
}

for (const width of [1440, 390]) {
  test(`Tapata ${width}px opening travels to the opposing row and can be interrupted`, async ({ browser }) => {
    const phone = width === 390;
    const page = await browser.newPage({
      viewport: { width, height: phone ? 844 : 900 }, hasTouch: phone, reducedMotion: 'no-preference',
    });
    const errors: string[] = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', e => { if (e.type() === 'error') errors.push(e.text()); });
    const start = new Date('2026-01-01T10:00:00Z');
    await page.clock.install({ time: start });
    await page.goto('/');
    await page.getByRole('link', { name: /Play game · Tapata/ }).click();
    await ready(page);
    await page.evaluate(() => document.fonts.ready);
    await page.clock.pauseAt(new Date(start.getTime() + 120000));
    const sow = page.getByTestId('sow');
    const pit = (n: number) => page.getByTestId('pit-' + (n - 1));
    const flight = page.getByTestId('tapata-flight');
    const play = () => phone ? sow.tap() : pit(8).press('Enter');
    await expect(pit(2)).toBeDisabled();
    await expect(sow).toHaveText('Sow pit 8');
    await expect(page.getByTestId('move-preview')).toContainText('Redirect from pit 11 to pit 13');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    const pos = () => flight.evaluate(node => {
      const box = node.getBoundingClientRect();
      return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    });
    await play();
    await page.clock.runFor(32);
    const origin = await pos();
    await page.clock.runFor(112);
    expect((await pos()).x).toBeGreaterThan(origin.x);
    await sow.press('Enter');
    for (let i = 0; i < 15 && await flight.getAttribute('data-kind') !== 'redirect'; i++) {
      await page.clock.runFor(48);
    }
    await expect(flight).toHaveAttribute('data-via', '10');
    await expect(flight).toHaveAttribute('data-to', '12');
    await page.clock.runFor(170);
    const via = await pos();
    await page.clock.runFor(195);
    const across = await pos();
    expect(across.y).toBeLessThan(via.y - 35);
    expect(across.x).toBeGreaterThan(via.x);
    await page.clock.runFor(200);
    await ready(page);
    await expect(pit(11)).toHaveAttribute('data-count', '3');
    await expect(pit(13)).toHaveAttribute('data-count', '1');
    await expect(page.getByTestId('status-bar')).toContainText('Player 2');
    await expect(page.getByTestId('last-move')).toContainText('11 → 13');
    await sow.press('Enter');
    await page.clock.runFor(48);
    await expect(flight).toBeVisible();
    await page.getByTestId('restart-button').click();
    await page.clock.runFor(1100);
    await expect(flight).toHaveCount(0);
    await expect(pit(13)).toHaveAttribute('data-count', '0');
    await expect(page.getByTestId('status-bar')).toContainText('Player 1');
    await page.getByTestId('rules-button').click();
    await expect(page.getByTestId('sources-panel')).toContainText(/Disputed restriction/);
    await expect(page.getByTestId('sources-panel')).toContainText('Pankhurst');
    expect(errors).toEqual([]);
    await page.close();
  });
}

test('Tapata reduced motion, relay branch and full match scoring', async ({ page }) => {
  test.setTimeout(60000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/games/tapata');
  await page.getByTestId('disputed-restriction').uncheck();
  await page.getByTestId('pit-10').click();
  await expect(page.getByTestId('tapata-game')).toHaveAttribute('data-phase', 'choice');
  await expect(page.getByTestId('pit-13')).toBeEnabled();
  await expect(page.getByTestId('pit-14')).toBeDisabled();
  await page.getByTestId('pit-2').click();
  await expect(page.getByTestId('last-move')).toContainText('14 → 3');
  await page.getByTestId('restart-button').click();
  await page.getByTestId('fullscreen').click();
  await expect(page.getByTestId('game-page')).toHaveAttribute('data-screen', 'native');
  await expect(page.getByTestId('disputed-restriction')).toBeChecked();
  const game = [7,19,10,16,11,21,2,12,9,15,5,16,3,17,0,23,10,18,3,22,2,23];
  for (let round = 1; round <= 5; round++) {
    for (const [step,id] of game.entries()) {
      await page.getByTestId('pit-' + id).press('Enter');
      if (step === 2) {
        await expect(page.locator('[data-recent="capture"]')).toHaveAttribute('data-pit', '20');
        await expect(page.getByTestId('scoreboard')).toContainText('5 taken');
      }
    }
    await expect(page.getByTestId('tapata-flight')).toHaveCount(0);
    await expect(page.getByTestId('result-panel')).toContainText('Player 1 wins the ' + (round === 5 ? 'match' : 'game'));
    await expect(page.getByTestId('scoreboard')).toContainText(round + '/5');
    await page.getByRole('button', { name: round === 5 ? 'New match' : 'Next game' }).click();
  }
  await expect(page.getByTestId('scoreboard')).toContainText('Game 01');
  await expect(page.getByTestId('scoreboard')).not.toContainText('5/5');
});
