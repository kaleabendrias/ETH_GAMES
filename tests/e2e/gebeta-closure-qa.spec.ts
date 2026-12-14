import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

const LUDII_SOURCE_URL = 'https://ludii.games/details.php?keyword=Gabata+%28Shoa+and+Adegrat%29';
const PANKHURST_SOURCE_URL = 'https://www.edgepedia.org/gabata-shoa-and-adegrat';

function captureBrowserErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`console: ${message.text()}`);
  });
  return errors;
}

test('QA closure browser: empty-weg UI and registry disclosures are visible, precise and directly sourced', async ({ page }) => {
  const errors = captureBrowserErrors(page);
  await page.goto('/games/gebeta');
  await page.getByTestId('profile-pankhurst').check();
  await page.getByTestId('start-game').click();

  const note = page.locator('.gebeta-interpretation p').filter({
    hasText: 'Digital interpretation · empty opponent’s weg.',
  });
  await expect(note).toBeVisible();
  await expect(note).toContainText('neither specifies an empty opponent’s weg');
  await expect(note).toContainText('captures the final counter, takes zero additional weg counters, and still grants the extra sow');
  await expect(note).toContainText('The zero-available-counter capture and the decision to retain the extra sow are digital interpretations, not sourced tradition.');
  await expect(note.getByRole('link', { name: /Fuller Ludii \/ Pankhurst transcription/ })).toHaveAttribute('href', LUDII_SOURCE_URL);
  await expect(note.getByRole('link', { name: /Edgepedia \/ Pankhurst source/ })).toHaveAttribute('href', PANKHURST_SOURCE_URL);

  await page.getByTestId('rules-button').click();
  const metadata = page.getByTestId('sources-panel');
  await expect(metadata).toBeVisible();
  await expect(metadata.locator('.rules-list__item').filter({ hasText: 'Pankhurst Shoa/Adigrat · Mengas' })).toContainText(
    'The empty-opponent-weg capture and extra-sow boundary is a disclosed digital interpretation, not sourced tradition.',
  );
  await expect(metadata.locator('.note-box')).toContainText('captures only the final counter (zero additional weg counters) and retains the extra sow');
  await expect(metadata.locator('.note-box')).toContainText('neither the zero-available-counter outcome nor the extra-sow decision at an empty weg is presented as sourced tradition');
  const ludii = metadata.getByRole('link', { name: /Ludii Portal — Pankhurst rule transcription/ });
  await expect(ludii).toHaveAttribute('href', LUDII_SOURCE_URL);
  await expect(ludii).toHaveAttribute('target', '_blank');
  await expect(ludii).toHaveAttribute('rel', 'noopener noreferrer');
  await expect(ludii.locator('..')).toContainText('including another sow after an ordinary capture from an opponent’s weg');
  await expect(ludii.locator('..')).toContainText('it does not document the empty-weg boundary, which is disclosed as a digital interpretation');
  expect(errors).toEqual([]);
});

test('QA closure browser: natural empty-weg feedback is truthful and a real terminal match has no active 48-counter board', async ({ page }) => {
  test.setTimeout(120_000);
  const errors = captureBrowserErrors(page);
  await page.goto('/games/gebeta');
  await page.getByTestId('profile-pankhurst').check();
  await page.getByTestId('start-game').click();
  const actions: (number | 'opening' | 'pass' | 'resolve')[] = [
    'opening', 6, 8, 0, 10, 0, 7, 5, 4, 7, 3, 11, 6, 3, 8, 6, 4, 10, 7, 6,
    6, 8, 2, 6, 11, 6, 10, 8, 2, 6, 3, 11, 5, 7, 1, 11, 2, 7, 0, 6,
    10, 8, 4, 'pass', 1, 'pass', 3, 'pass', 4, 7, 2, 6, 8, 3, 'pass', 4, 'pass', 5, 6, 'resolve',
  ];
  let emptyWegCapturesObserved = 0;

  for (const action of actions) {
    if (action === 'opening') {
      await page.getByTestId('opening-button').click();
    } else if (action === 'pass') {
      await page.getByTestId('pass-button').click();
    } else if (action === 'resolve') {
      await page.getByTestId('resolve-round-button').click();
    } else {
      const status = page.getByTestId('status-bar');
      const mover = (await status.textContent())?.match(/Player [12] to move/)?.[0];
      await page.getByTestId(`pit-${action}`).click();
      const feedback = page.locator('.gebeta-feedback');
      if ((await feedback.textContent())?.includes('captures only the final counter')) {
        emptyWegCapturesObserved += 1;
        await expect(feedback).toContainText('captures only the final counter because no additional weg counter was available');
        await expect(feedback).toContainText('under the disclosed digital empty-weg interpretation, they may sow again');
        await expect(feedback).not.toContainText('plus');
        expect(mover).toBeDefined();
        await expect(status).toContainText(mover ?? 'unreachable');
      }
    }
  }

  expect(emptyWegCapturesObserved).toBeGreaterThan(0);
  await expect(page.getByTestId('result-panel')).toContainText('Player 2 wins');
  await expect(page.getByTestId('result-panel')).toContainText('Pankhurst Shoa/Adigrat · Mengas');
  await expect(page.getByTestId('result-panel')).toContainText('Final owned holes: 0–12');
  await expect(page.locator('.gebeta-last-refill')).toContainText('2–46 counters became 0–12 holes; Player 2 won the lot');
  await expect(page.getByRole('heading', {
    name: 'Two-row board · final recorded position · 0 counters on board',
    exact: true,
  })).toBeVisible();
  await expect(page.getByRole('heading', { name: /counters in play/ })).toHaveCount(0);
  await expect(page.locator('.gebeta-pit__count')).toHaveText(Array(12).fill('0'));
  await expect(page.getByTestId('opening-button')).toHaveCount(0);
  await expect(page.getByTestId('round-summary')).toHaveCount(0);
  expect(errors).toEqual([]);
});
