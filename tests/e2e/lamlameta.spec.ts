import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { createGame, legalPits, sow } from '../../src/games/lamlameta/engine';
import type {
  LamlametaState,
  RuleSuccess,
} from '../../src/games/lamlameta/types';

function captureBrowserErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`console: ${message.text()}`);
  });
  return errors;
}

interface Candidate {
  readonly pit: number;
  readonly result: RuleSuccess;
}

function candidates(state: LamlametaState): Candidate[] {
  return legalPits(state).flatMap((pit) => {
    const result = sow(state, pit);
    return result.ok ? [{ pit, result }] : [];
  });
}

test('lazy catalog route supports an actual keyboard opening, sources and clean shell restart', async ({ page }) => {
  const errors = captureBrowserErrors(page);
  await page.goto('/');
  await page.locator('a[href="/games/lamlameta"]').filter({ hasText: /play game/i }).click();

  await expect(page).toHaveURL(/\/games\/lamlameta$/);
  await expect(page.getByTestId('game-root')).toHaveAttribute('data-game-id', 'lamlameta');
  await expect(page.getByTestId('lamlameta-board').getByRole('button')).toHaveCount(24);
  await expect(page.getByTestId('seed-ledger')).toContainText('48 seeds accounted for (complete set)');

  await page.getByTestId('pit-0').focus();
  await expect(page.getByTestId('move-preview')).toContainText('Opening · no skips');
  await expect(page.getByTestId('move-preview')).toContainText('pit 1 → pit 3');
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('status-bar')).toContainText('Player 2 to move');
  await expect(page.getByTestId('last-move')).toContainText('Seeds dropped26');
  await expect(page.getByTestId('pit-0')).toHaveAttribute('data-count', '1');
  await expect(page.getByTestId('pit-2')).toHaveAttribute('data-count', '1');

  await page.getByTestId('rules-button').click();
  const sources = page.getByTestId('sources-panel');
  await expect(sources).toContainText('Konso · Pankhurst 1971 secondary summary');
  await expect(sources).toContainText('original article');
  await expect(sources.getByRole('link', { name: /Wikipedia — “Lamlameta”/ })).toHaveAttribute(
    'href',
    'https://en.wikipedia.org/wiki/Lamlameta',
  );
  await expect(sources.getByRole('link', { name: /AfricaBib/ })).toHaveAttribute(
    'href',
    'https://www.africabib.org/rec.php?RID=P00045254',
  );

  await page.getByTestId('restart-button').click();
  await expect(page.getByTestId('pit-0')).toHaveAttribute('data-count', '2');
  await expect(page.getByTestId('pit-2')).toHaveAttribute('data-count', '2');
  await expect(page.getByTestId('move-guide')).toBeVisible();
  await expect(page.getByTestId('status-bar')).toContainText('Player 1 opening');
  expect(errors).toEqual([]);
});

test('real pass-and-play moves from the standard setup produce skip and all-twos capture feedback', async ({ page }) => {
  test.setTimeout(60_000);
  const errors = captureBrowserErrors(page);
  await page.goto('/games/lamlameta');
  await expect(page.getByTestId('lamlameta-game')).toBeVisible();

  let state = createGame();
  let sawSkip = false;
  let sawCapture = false;
  let completedTurns = 0;

  for (let turn = 0; turn < 100 && state.phase === 'playing' && (!sawSkip || !sawCapture); turn += 1) {
    const legal = candidates(state);
    expect(legal.length, `turn ${state.turn} has a legal non-cycling move`).toBeGreaterThan(0);
    const ranked = [...legal].sort((a, b) => {
      const score = (candidate: Candidate): number => {
        const move = candidate.result.state.lastMove;
        const missingSkip = !sawSkip && (move?.skipped.length ?? 0) === 0 ? 100 : 0;
        const missingCapture = !sawCapture && move?.capture === null ? 100 : 0;
        const terminalBeforeBoth = candidate.result.state.phase === 'finished' && (!sawSkip || !sawCapture) ? 30 : 0;
        return missingSkip + missingCapture + terminalBeforeBoth + (move?.path.length ?? 0) / 100;
      };
      return score(a) - score(b) || a.pit - b.pit;
    });
    const choice = ranked[0];
    expect(choice).toBeDefined();
    if (choice === undefined) break;

    await page.getByTestId(`pit-${choice.pit}`).click();
    state = choice.result.state;
    completedTurns += 1;

    for (let pit = 0; pit < 24; pit += 1) {
      await expect(page.getByTestId(`pit-${pit}`)).toHaveAttribute('data-count', String(state.pits[pit] ?? 0));
    }
    await expect(page.getByTestId('seed-ledger')).toContainText('48 seeds accounted for (complete set)');

    const move = state.lastMove;
    if ((move?.skipped.length ?? 0) > 0) {
      sawSkip = true;
      await expect(page.getByTestId('last-move')).toContainText('held exactly two opposing seeds');
      expect(await page.locator('.lamlameta-pit[data-skipped="true"]').count()).toBeGreaterThan(0);
    }
    if (move?.capture != null) {
      sawCapture = true;
      await expect(page.getByTestId('last-move')).toContainText('Every opposing two-seed pit');
      await expect(page.getByTestId('last-move')).toContainText(`${move.capture.seeds} seeds`);
      expect(await page.locator('.lamlameta-pit[data-captured="true"]').count()).toBe(move.capture.capturedPits.length);
    }
  }

  expect(completedTurns).toBeGreaterThan(1);
  expect(sawSkip, 'actual play reaches a post-opening opponent-two path skip').toBe(true);
  expect(sawCapture, 'actual play reaches an own-empty opposite-two all-twos capture').toBe(true);
  expect(errors).toEqual([]);
});

test('mobile board keeps touch targets, contains horizontal overflow and supports Space and restart', async ({ page }) => {
  const errors = captureBrowserErrors(page);
  for (const width of [320, 375]) {
    await page.setViewportSize({ width, height: 812 });
    await page.goto('/games/lamlameta');
    await expect(page.getByTestId('lamlameta-board')).toBeVisible();

    const dimensions = await page.evaluate(() => ({
      content: document.documentElement.scrollWidth,
      viewport: window.innerWidth,
    }));
    expect(dimensions.content).toBeLessThanOrEqual(dimensions.viewport);

    const targetSizes = await page.getByTestId('lamlameta-board').getByRole('button').evaluateAll((buttons) =>
      buttons.map((button) => {
        const box = button.getBoundingClientRect();
        return { width: box.width, height: box.height };
      }),
    );
    expect(targetSizes).toHaveLength(24);
    for (const size of targetSizes) {
      expect(size.width).toBeGreaterThanOrEqual(44);
      expect(size.height).toBeGreaterThanOrEqual(44);
    }

    const scroll = page.getByTestId('lamlameta-board-scroll');
    const scrollWidth = await scroll.evaluate((element) => {
      element.scrollLeft = element.scrollWidth;
      return { left: element.scrollLeft, content: element.scrollWidth, visible: element.clientWidth };
    });
    expect(scrollWidth.content).toBeGreaterThan(scrollWidth.visible);
    expect(scrollWidth.left).toBeGreaterThan(0);

    await page.getByTestId('pit-11').focus();
    await expect(page.getByTestId('move-preview')).toContainText('Opening · no skips');
    await page.keyboard.press('Space');
    await expect(page.getByTestId('status-bar')).toContainText('Player 2 to move');
    await page.getByTestId('restart-button').click();
    await expect(page.getByTestId('pit-11')).toHaveAttribute('data-count', '2');
    await expect(page.getByTestId('status-bar')).toContainText('Player 1 opening');
  }
  expect(errors).toEqual([]);
});
