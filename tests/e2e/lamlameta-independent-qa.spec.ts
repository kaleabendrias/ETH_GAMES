import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import {
  completedMove,
  oracleSow,
} from '../helpers/lamlametaIndependentOracle';
import type {
  QaCompletedMove,
  QaPosition,
} from '../helpers/lamlametaIndependentOracle';

const REAL_GAME_SOURCES = [
  0, 13, 10, 13, 7, 22, 1, 12, 1, 13, 6, 14, 11, 21, 9, 22, 2, 12, 4, 13, 3, 14, 5, 18,
  3, 17, 11, 17, 2, 19, 1, 18, 0, 20, 5, 19, 4, 21, 3, 20, 2, 22, 1, 21, 6, 22,
] as const;

interface MotionActor {
  readonly id: number;
  readonly x: number;
  readonly y: number;
}

interface MotionSample {
  readonly time: number;
  readonly counts: readonly string[];
  readonly actors: readonly MotionActor[];
}

interface MotionObservation {
  readonly travel: boolean;
  readonly intermediateCountStates: number;
  readonly animatedActorCount: number;
  readonly samples: number;
  readonly distinctCountStates: number;
}

type MotionWindow = Window & {
  __lamlametaQaSamples?: MotionSample[];
  __lamlametaQaFrame?: number;
};

const browserErrors = new WeakMap<Page, string[]>();

test.beforeEach(({ page }) => {
  const errors: string[] = [];
  browserErrors.set(page, errors);
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`console: ${message.text()}`);
  });
});

test.afterEach(({ page }) => {
  expect(browserErrors.get(page) ?? [], 'browser console and uncaught errors').toEqual([]);
});

function initialPosition(): QaPosition {
  return {
    pits: Array<number>(24).fill(2),
    captured: [0, 0],
    currentPlayer: 0,
    turn: 1,
  };
}

function nextPosition(move: QaCompletedMove): QaPosition {
  return {
    pits: move.pits,
    captured: move.captured,
    currentPlayer: move.currentPlayer,
    turn: move.turn,
  };
}

async function expectCounts(page: Page, pits: readonly number[]): Promise<void> {
  const counts = await page.getByTestId('lamlameta-board').getByRole('button').evaluateAll((buttons) => {
    const byPit = Array<number>(24).fill(-1);
    for (const button of buttons) {
      const index = Number(button.getAttribute('data-testid')?.replace('pit-', ''));
      byPit[index] = Number(button.getAttribute('data-count'));
    }
    return byPit;
  });
  expect(counts).toEqual([...pits]);
}

async function playExpected(
  page: Page,
  position: QaPosition,
  source: number,
  input: 'click' | 'tap' = 'click',
): Promise<QaCompletedMove> {
  const expected = completedMove(oracleSow(position, source));
  const pit = page.getByTestId(`pit-${source}`);
  await expect(pit).toBeEnabled();
  if (input === 'tap') await pit.tap();
  else await pit.click();
  await expectCounts(page, expected.pits);
  return expected;
}

async function attachFrame(page: Page, name: string): Promise<void> {
  const path = test.info().outputPath(`${name}.png`);
  await page.screenshot({ path, fullPage: true });
  await test.info().attach(name, { path, contentType: 'image/png' });
}

async function beginMotionObservation(page: Page): Promise<void> {
  await page.evaluate(() => {
    const motionWindow = window as MotionWindow;
    const root = document.querySelector('[data-testid="lamlameta-game"]');
    if (root === null) throw new Error('Lamlameta root is unavailable for motion observation.');
    const samples: MotionSample[] = [];
    const ids = new WeakMap<Element, number>();
    let nextId = 1;

    const frame = (): void => {
      const actors = new Set<Element>();
      for (const animation of document.getAnimations()) {
        const effect = animation.effect;
        if (!(effect instanceof KeyframeEffect) || effect.target === null) continue;
        const target = effect.target;
        if (root.contains(target) && !(target instanceof HTMLButtonElement && target.classList.contains('lamlameta-pit'))) {
          actors.add(target);
        }
      }
      root.querySelectorAll('[data-seed-flight], [data-sowing-motion]').forEach((element) => actors.add(element));

      const counts = Array<string>(24).fill('');
      root.querySelectorAll('.lamlameta-pit').forEach((pit) => {
        const index = Number(pit.getAttribute('data-testid')?.replace('pit-', ''));
        counts[index] = pit.getAttribute('data-count') ?? '';
      });
      samples.push({
        time: performance.now(),
        counts,
        actors: Array.from(actors, (actor) => {
          let id = ids.get(actor);
          if (id === undefined) {
            id = nextId;
            nextId += 1;
            ids.set(actor, id);
          }
          const box = actor.getBoundingClientRect();
          return { id, x: box.x, y: box.y };
        }),
      });
      motionWindow.__lamlametaQaFrame = requestAnimationFrame(frame);
    };

    motionWindow.__lamlametaQaSamples = samples;
    frame();
  });
}

async function finishMotionObservation(page: Page, expectedPits: readonly number[]): Promise<MotionObservation> {
  const samples = await page.evaluate(() => {
    const motionWindow = window as MotionWindow;
    if (motionWindow.__lamlametaQaFrame !== undefined) cancelAnimationFrame(motionWindow.__lamlametaQaFrame);
    return motionWindow.__lamlametaQaSamples ?? [];
  });
  const signatures = samples.map((sample) => sample.counts.join(','));
  const initial = signatures[0];
  const settled = expectedPits.join(',');
  const intermediateCountStates = signatures.filter((signature) => signature !== initial && signature !== settled).length;
  const tracks = new Map<number, MotionActor[]>();
  for (const sample of samples) {
    for (const actor of sample.actors) {
      const track = tracks.get(actor.id) ?? [];
      track.push(actor);
      tracks.set(actor.id, track);
    }
  }
  const movingTrack = [...tracks.values()].some((track) => {
    if (track.length < 2) return false;
    const first = track[0];
    if (first === undefined) return false;
    return track.some((actor) => Math.hypot(actor.x - first.x, actor.y - first.y) > 2);
  });
  return {
    travel: intermediateCountStates > 0 || movingTrack,
    intermediateCountStates,
    animatedActorCount: tracks.size,
    samples: samples.length,
    distinctCountStates: new Set(signatures).size,
  };
}

async function observeKeyboardMove(
  page: Page,
  source: number,
  key: 'Enter' | 'Space',
  expected: QaCompletedMove,
  label: string,
): Promise<MotionObservation> {
  await page.getByTestId(`pit-${source}`).focus();
  await expect(page.getByTestId('move-preview')).toBeVisible();
  await attachFrame(page, `${label}-start`);
  await beginMotionObservation(page);
  await page.keyboard.press(key);
  await page.waitForTimeout(100);
  await attachFrame(page, `${label}-in-transit-100ms`);
  await page.waitForTimeout(550);
  const observation = await finishMotionObservation(page, expected.pits);
  await attachFrame(page, `${label}-settled`);
  await expectCounts(page, expected.pits);
  return observation;
}

test('independent browser QA: catalog, direct route, sources, desktop layout and keyboard accessibility', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await expect(page.getByText('6 available', { exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: /play game/i })).toHaveCount(6);
  expect(await page.getByRole('link', { name: /play game/i }).evaluateAll((links) =>
    links.map((link) => link.getAttribute('href')))).toEqual([
    '/games/gebeta',
    '/games/genna',
    '/games/lamlameta',
    '/games/leyla',
    '/games/senterej',
    '/games/tapata',
  ]);
  await page.getByRole('searchbox', { name: 'Search games' }).fill('Lamlaleta');
  await expect(page.getByRole('link', { name: /play game/i })).toHaveCount(1);
  await page.locator('a[href="/games/lamlameta"]').filter({ hasText: /play game/i }).click();

  await expect(page).toHaveURL(/\/games\/lamlameta$/);
  await expect(page.getByTestId('game-root')).toHaveAttribute('data-game-id', 'lamlameta');
  await expect(page.getByTestId('lamlameta-board').getByRole('button')).toHaveCount(24);
  await expectCounts(page, initialPosition().pits);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.getByTestId('pit-0').focus();
  await expect(page.getByTestId('move-preview')).toContainText('Opening · no skips');
  await page.keyboard.press('Tab');
  await expect(page.getByTestId('pit-1')).toBeFocused();
  const focusStyle = await page.getByTestId('pit-1').evaluate((element) => {
    const style = getComputedStyle(element);
    return { outline: style.outlineStyle, outlineWidth: style.outlineWidth, boxShadow: style.boxShadow };
  });
  expect(focusStyle.outline !== 'none' || focusStyle.boxShadow !== 'none').toBe(true);
  await attachFrame(page, 'desktop-1440-start');

  await page.getByTestId('rules-button').click();
  const sources = page.getByTestId('sources-panel');
  await expect(sources).toContainText('Konso · Pankhurst 1971 secondary summary');
  await expect(sources).toContainText('not the original article');
  await expect(sources.getByRole('link', { name: /Wikipedia — “Lamlameta”/ })).toHaveAttribute(
    'href', 'https://en.wikipedia.org/wiki/Lamlameta',
  );
  await expect(sources.getByRole('link', { name: /AfricaBib/ })).toHaveAttribute(
    'href', 'https://www.africabib.org/rec.php?RID=P00045254',
  );
  await expect(sources.getByRole('link', { name: /Pankhurst 1982/ })).toHaveAttribute(
    'href', 'https://doi.org/10.1080/00672708209511298',
  );

  await page.goto('/research/lamlameta');
  await expect(page.getByTestId('research-entry-page')).toHaveAttribute('data-entry-id', 'lamlameta');
  await expect(page.getByRole('heading', { name: '10. Acceptance criteria' })).toBeVisible();
  await expect(page.getByTestId('research-entry-page')).toContainText('each of the 24 pits contains exactly 2 seeds');
  await expect(page.getByTestId('research-entry-page')).toContainText('Pankhurst 1971');
  await expect(page.getByTestId('research-entry-page')).toContainText('original 1971 article was not read directly');
});

test('independent browser QA: fixed real 46-turn game reaches skip, all-twos captures, sweep, win and replay', async ({ page }) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/games/lamlameta');
  let position = initialPosition();
  let sawSkip = false;
  let sawCapture = false;
  let sawRelay = false;

  for (const source of REAL_GAME_SOURCES) {
    const expected = await playExpected(page, position, source);
    sawSkip ||= expected.skipped.length > 0;
    sawCapture ||= expected.capture !== null;
    sawRelay ||= expected.relays.length > 0;
    await expect(page.getByTestId('seed-ledger')).toContainText('48 seeds accounted for (complete set)');
    if (expected.skipped.length > 0) {
      await expect(page.getByTestId('last-move')).toContainText('held exactly two opposing seeds');
    }
    if (expected.capture !== null) {
      await expect(page.locator('.lamlameta-pit[data-captured="true"]')).toHaveCount(expected.capture.capturedPits.length);
    }
    position = nextPosition(expected);
  }

  expect(sawSkip).toBe(true);
  expect(sawCapture).toBe(true);
  expect(sawRelay).toBe(true);
  await expect(page.getByTestId('result-panel')).toHaveAttribute('data-result-status', 'win');
  await expect(page.getByTestId('result-panel')).toContainText('Player 1 wins Lamlameta');
  await expect(page.getByTestId('result-panel')).toContainText('34–14');
  await expect(page.getByTestId('last-move')).toContainText('sweeps 8 remaining seeds');
  await expect(page.getByTestId('move-log').locator('[data-event-kind="finish"]')).toContainText('34–14');
  await attachFrame(page, 'real-game-final-34-14');

  await page.getByRole('button', { name: 'Play Lamlameta again' }).click();
  await expectCounts(page, initialPosition().pits);
  await expect(page.getByTestId('result-panel')).toHaveCount(0);
  await expect(page.getByTestId('status-bar')).toContainText('Player 1 opening');
});

test('independent browser QA: normal motion visibly travels through ordered pits before settling', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/games/lamlameta');
  const expected = completedMove(oracleSow(initialPosition(), 0));
  const observation = await observeKeyboardMove(page, 0, 'Enter', expected, 'normal-opening');

  expect.soft(
    observation.travel,
    `Expected visible seed travel before settlement; observed ${JSON.stringify(observation)}. ` +
      'A settled endpoint/path outline is not travel.',
  ).toBe(true);
  await expect(page.getByTestId('status-bar')).toContainText('Player 2 to move');
  await expect(page.getByTestId('last-move')).toContainText('Seeds dropped26');
  await expect(page.getByTestId('pit-2')).toHaveAttribute('data-endpoint', 'true');
});

test('independent browser QA: normal-motion capture shows seed travel and a distinct capture outcome', async ({ page }) => {
  test.setTimeout(60_000);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/games/lamlameta');
  let position = initialPosition();
  for (const source of REAL_GAME_SOURCES.slice(0, 6)) {
    position = nextPosition(await playExpected(page, position, source));
  }
  const captureSource = REAL_GAME_SOURCES[6];
  const expected = completedMove(oracleSow(position, captureSource));
  expect(expected.capture?.seeds).toBe(12);
  const observation = await observeKeyboardMove(page, captureSource, 'Enter', expected, 'normal-capture');

  expect.soft(
    observation.travel,
    `Expected travel on the capturing relay; observed ${JSON.stringify(observation)}.`,
  ).toBe(true);
  await expect(page.locator('.lamlameta-pit[data-captured="true"]')).toHaveCount(6);
  await expect(page.getByTestId('last-move')).toContainText('Seeds captured12');
  await expect(page.getByTestId('last-move')).toContainText('for 12 seeds');
  await expect(page.getByTestId('move-feedback')).toContainText('capturing 12 seeds');
  await expect(page.getByTestId('scoreboard').locator('tbody tr').nth(0).locator('td')).toHaveText('12');
  await expect(page.getByTestId('scoreboard').locator('tbody tr').nth(1).locator('td')).toHaveText('0');
});

test('independent browser QA: reduced motion settles immediately with static path, destination, capture and announcements', async ({ page }) => {
  test.setTimeout(60_000);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/games/lamlameta');
  let position = initialPosition();
  const opening = completedMove(oracleSow(position, 0));
  const openingObservation = await observeKeyboardMove(page, 0, 'Space', opening, 'reduced-opening');
  expect(openingObservation.intermediateCountStates).toBe(0);
  await expect(page.getByTestId('status-bar')).toContainText('Player 2 to move');
  await expect(page.getByTestId('last-move')).toContainText('Player 1 · pit 1 → pit 3');
  await expect(page.getByTestId('pit-0')).toHaveAttribute('data-path', 'true');
  await expect(page.getByTestId('pit-2')).toHaveAttribute('data-endpoint', 'true');
  await expect(page.getByTestId('status-bar')).toHaveAttribute('aria-live', 'polite');
  position = nextPosition(opening);

  for (const source of REAL_GAME_SOURCES.slice(1, 6)) {
    position = nextPosition(await playExpected(page, position, source));
  }
  const captureSource = REAL_GAME_SOURCES[6];
  const capture = completedMove(oracleSow(position, captureSource));
  const captureObservation = await observeKeyboardMove(page, captureSource, 'Enter', capture, 'reduced-capture');
  expect(captureObservation.intermediateCountStates).toBe(0);
  await expect(page.locator('.lamlameta-pit[data-captured="true"]')).toHaveCount(6);
  await expect(page.getByTestId('last-move')).toContainText('Every opposing two-seed pit');
  await expect(page.getByTestId('last-move')).toContainText('12 seeds');
  await expect(page.getByTestId('move-feedback')).toContainText('capturing 12 seeds');
  await expect(page.getByTestId('move-log').locator('[data-event-kind="capture"]')).toContainText('capturing 12 seeds');
  await expect(page.getByTestId('status-bar')).toHaveAttribute('aria-atomic', 'true');
  await expect(page.locator('p[role="status"]')).toContainText('capturing 12 seeds');
});

test('independent browser QA: rapid double input is single-valued and settled restart is clean', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/games/lamlameta');
  const expected = completedMove(oracleSow(initialPosition(), 0));
  await page.getByTestId('pit-0').dblclick();
  await expectCounts(page, expected.pits);
  await expect(page.getByTestId('last-move')).toContainText('Turn 1 record');
  await expect(page.getByTestId('status-bar')).toContainText('Player 2 to move');

  await page.getByTestId('restart-button').click();
  await page.waitForTimeout(700);
  await expectCounts(page, initialPosition().pits);
  await expect(page.getByTestId('move-guide')).toBeVisible();
  await expect(page.getByTestId('last-move')).toHaveCount(0);
  await expect(page.getByTestId('status-bar')).toContainText('Player 1 opening');
  await expect(page.getByTestId('seed-ledger')).toContainText('48 seeds accounted for (complete set)');
});

test('independent browser QA: restart during required motion leaves a clean board without late mutation', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/games/lamlameta');
  await expect(page.getByTestId('lamlameta-game')).toBeVisible();
  const expected = completedMove(oracleSow(initialPosition(), 0));
  await beginMotionObservation(page);
  await page.getByTestId('pit-0').click();
  await page.waitForTimeout(50);
  const observation = await finishMotionObservation(page, expected.pits);
  await page.getByTestId('restart-button').click();
  await page.waitForTimeout(700);
  await expectCounts(page, initialPosition().pits);
  await expect(page.getByTestId('move-guide')).toBeVisible();
  await expect(page.getByTestId('last-move')).toHaveCount(0);
  await expect(page.getByTestId('status-bar')).toContainText('Player 1 opening');
  await expect(page.getByTestId('seed-ledger')).toContainText('48 seeds accounted for (complete set)');
  expect(
    observation.travel,
    `Restart was requested 50ms after activation, but no in-flight seed travel existed to cancel: ${JSON.stringify(observation)}.`,
  ).toBe(true);
});

test.describe('independent browser QA: phone touch and responsive board', () => {
  test.use({ hasTouch: true });

  test('320px and 375px retain 44px targets, contained scrolling, touch play and readable feedback', async ({ page }) => {
    for (const width of [320, 375]) {
      await page.setViewportSize({ width, height: 812 });
      await page.goto('/games/lamlameta');
      await expect(page.getByTestId('lamlameta-game')).toBeVisible();
      const dimensions = await page.evaluate(() => ({
        document: document.documentElement.scrollWidth,
        viewport: window.innerWidth,
      }));
      expect(dimensions.document).toBeLessThanOrEqual(dimensions.viewport);
      const sizes = await page.getByTestId('lamlameta-board').getByRole('button').evaluateAll((buttons) =>
        buttons.map((button) => {
          const box = button.getBoundingClientRect();
          return { width: box.width, height: box.height };
        }));
      for (const size of sizes) {
        expect(size.width).toBeGreaterThanOrEqual(44);
        expect(size.height).toBeGreaterThanOrEqual(44);
      }
      const scroll = page.getByTestId('lamlameta-board-scroll');
      const overflow = await scroll.evaluate((element) => ({
        content: element.scrollWidth,
        visible: element.clientWidth,
      }));
      expect(overflow.content).toBeGreaterThan(overflow.visible);
      await attachFrame(page, `phone-${width}-start`);

      let position = initialPosition();
      const opening = await playExpected(page, position, 0, 'tap');
      await expect(page.getByTestId('status-bar')).toContainText('Player 2 to move');
      await expect(page.getByTestId('last-move')).toContainText('Player 1 · pit 1 → pit 3');
      position = nextPosition(opening);

      await scroll.evaluate((element) => { element.scrollLeft = element.scrollWidth; });
      expect(await scroll.evaluate((element) => element.scrollLeft)).toBeGreaterThan(0);
      const second = await playExpected(page, position, 12, 'tap');
      await expect(page.getByTestId('status-bar')).toContainText('Player 1 to move');
      await expect(page.getByTestId('seed-ledger')).toContainText('48 seeds accounted for (complete set)');
      expect(second.currentPlayer).toBe(0);
      await attachFrame(page, `phone-${width}-two-touch-turns`);

      await page.getByTestId('restart-button').tap();
      await expectCounts(page, initialPosition().pits);
      await expect(page.getByTestId('status-bar')).toContainText('Player 1 opening');
    }
  });

  test('390px touch play shows ordered opening travel, a real final score, rules and clean replay', async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/games/lamlameta');
    await expect(page.getByTestId('lamlameta-game')).toBeVisible();
    let position = initialPosition();
    const opening = completedMove(oracleSow(position, REAL_GAME_SOURCES[0]));
    await beginMotionObservation(page);
    await page.getByTestId('pit-0').tap();
    await page.waitForTimeout(100);
    await attachFrame(page, 'phone-390-opening-in-transit-100ms');
    await page.waitForTimeout(550);
    const observation = await finishMotionObservation(page, opening.pits);
    await expectCounts(page, opening.pits);
    position = nextPosition(opening);

    for (const source of REAL_GAME_SOURCES.slice(1)) {
      position = nextPosition(await playExpected(page, position, source, 'tap'));
    }

    await expect(page.getByTestId('result-panel')).toHaveAttribute('data-result-status', 'win');
    await expect(page.getByTestId('result-panel')).toContainText('Player 1 wins Lamlameta');
    await expect(page.getByTestId('result-panel')).toContainText('34–14');
    await expect(page.getByTestId('scoreboard').locator('tbody tr').nth(0).locator('td')).toHaveText('34');
    await expect(page.getByTestId('scoreboard').locator('tbody tr').nth(1).locator('td')).toHaveText('14');
    await expectCounts(page, Array<number>(24).fill(0));
    await expect(page.getByTestId('seed-ledger')).toContainText('48 seeds accounted for (complete set)');
    await attachFrame(page, 'phone-390-real-game-final-34-14');

    await page.getByTestId('rules-button').tap();
    await expect(page.getByTestId('sources-panel')).toContainText('Konso · Pankhurst 1971 secondary summary');
    await expect(page.getByTestId('sources-panel').getByRole('link', { name: /AfricaBib/ })).toBeVisible();
    await page.getByRole('button', { name: 'Play Lamlameta again' }).tap();
    await expectCounts(page, initialPosition().pits);
    await expect(page.getByTestId('result-panel')).toHaveCount(0);
    await expect(page.getByTestId('status-bar')).toContainText('Player 1 opening');
    expect(
      observation.travel,
      `390px touch opening had no visible ordered seed travel before settlement: ${JSON.stringify(observation)}.`,
    ).toBe(true);
  });
});
