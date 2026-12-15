import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

interface NaturalReplayScenario {
  readonly label: string;
  readonly retracting: 'light' | 'dark';
  readonly target: readonly [from: string, to: string];
  readonly replayPlayer: 'light' | 'dark';
  readonly replayMoves: readonly (readonly [from: string, to: string])[];
}

const NATURAL_SCENARIOS: readonly NaturalReplayScenario[] = [
  {
    label: 'Light takeback would turn Dark feresenya c3–b1 into a capture',
    retracting: 'light',
    target: ['b1', 'a3'],
    replayPlayer: 'dark',
    replayMoves: [['g8', 'f6'], ['f6', 'd5'], ['d5', 'c3'], ['c3', 'b1']],
  },
  {
    label: 'symmetric Dark takeback would turn Light feresenya f6–g8 into a capture',
    retracting: 'dark',
    target: ['g8', 'h6'],
    replayPlayer: 'light',
    replayMoves: [['b1', 'c3'], ['c3', 'e4'], ['e4', 'f6'], ['f6', 'g8']],
  },
] as const;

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

async function boardLabels(page: Page): Promise<Array<string | null>> {
  return page.getByTestId('senterej-board').getByRole('button').evaluateAll(
    (buttons) => buttons.map((button) => button.getAttribute('aria-label')),
  );
}

for (const scenario of NATURAL_SCENARIOS) {
  test(`independent D5 closure browser: ${scenario.label}`, async ({ page }) => {
    const errors = captureErrors(page);
    await page.goto('/games/senterej');

    // This dependency is reached entirely through the production initial board,
    // with no fixture injection, route hook, capture, or alternating move.
    await page.getByTestId(`seat-${scenario.retracting}`).click();
    await move(page, scenario.target[0], scenario.target[1]);
    await page.getByTestId(`seat-${scenario.replayPlayer}`).click();
    for (const [from, to] of scenario.replayMoves) await move(page, from, to);
    await page.getByTestId(`seat-${scenario.retracting}`).click();

    const history = page.getByTestId('move-history');
    const captured = page.locator('.senterej-captured');
    await expect(page.getByTestId('senterej-game')).toHaveAttribute('data-phase', 'werera');
    await expect(history.locator('ol li')).toHaveCount(5);
    await expect(history).not.toContainText(/first capture/i);
    await expect(captured.locator('li')).toHaveCount(0);
    await expect(page.getByTestId('result-panel')).toHaveCount(0);

    const boardBefore = await boardLabels(page);
    const historyBefore = await history.textContent();
    const capturedBefore = await captured.textContent();
    const retract = page.getByTestId('retract-werera');
    await expect(retract).toBeEnabled();
    await retract.click();
    await retract.focus();
    await page.keyboard.press('Enter');
    await page.keyboard.press('Enter');

    const lastReplay = scenario.replayMoves[scenario.replayMoves.length - 1]!;
    await expect(page.getByTestId('status-bar')).toContainText(
      new RegExp(`later ${scenario.replayPlayer} action ${lastReplay[0]}–${lastReplay[1]} illegal`, 'i'),
    );
    await expect(page.getByTestId('status-bar')).toContainText(/no state was changed/i);
    await expect(page.getByTestId('status-bar')).toContainText(/Werera mobilisation: both sides may move/i);
    await expect(page.getByTestId('status-bar')).not.toContainText(/Werera continues; choose a substitute move/i);
    await expect(page.getByTestId('status-bar')).not.toContainText(/Werera ended at the first capture/i);
    await expect(page.getByTestId('status-bar')).not.toContainText(/First capture: .* captured/i);
    await expect(page.getByTestId('senterej-game')).toHaveAttribute('data-phase', 'werera');
    await expect(page.getByTestId('phase-indicator')).toHaveText('Both seats free');
    await expect(page.getByTestId('result-panel')).toHaveCount(0);
    await expect(history.locator('ol li')).toHaveCount(5);
    await expect(history).not.toContainText(/first capture|captured/i);
    await expect(captured.locator('li')).toHaveCount(0);
    expect(await boardLabels(page)).toEqual(boardBefore);
    expect(await history.textContent()).toBe(historyBefore);
    expect(await captured.textContent()).toBe(capturedBefore);
    expect(errors).toEqual([]);
  });
}
