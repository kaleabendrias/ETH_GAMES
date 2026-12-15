import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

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

test('independent browser QA: complete real opening, first-capture transition and restart', async ({ page }) => {
  const errors = captureErrors(page);
  await page.goto('/games/senterej');
  await expect(page.getByTestId('game-root')).toHaveAttribute('data-game-id', 'senterej');
  await expect(page.getByTestId('senterej-board').getByRole('button')).toHaveCount(64);
  await expect(page.getByTestId('square-e1')).toHaveAccessibleName('e1, Light negus');
  await expect(page.getByTestId('square-d1')).toHaveAccessibleName('d1, Light fers');
  await expect(page.getByTestId('square-d8')).toHaveAccessibleName('d8, Dark negus');
  await expect(page.getByTestId('square-e8')).toHaveAccessibleName('e8, Dark fers');
  await expect(page.getByTestId('square-c1')).toHaveAccessibleName(/Light fil/);
  await expect(page.getByTestId('square-b8')).toHaveAccessibleName(/Dark feresenya/);
  await expect(page.getByTestId('square-h1')).toHaveAccessibleName(/Light der/);

  // Independent source check: no initial double-step, but unlimited one-step werera moves.
  await move(page, 'e2', 'e4');
  await expect(page.getByTestId('status-bar')).toContainText(/cannot move from e2 to e4/i);
  await expect(page.getByTestId('move-history')).toContainText(/No moves yet/i);
  await page.getByTestId('square-e3').click();
  await move(page, 'e3', 'e4');
  await page.getByTestId('seat-dark').click();
  await move(page, 'd7', 'd6');
  await move(page, 'd6', 'd5');
  await expect(page.getByTestId('senterej-game')).toHaveAttribute('data-phase', 'werera');
  await expect(page.getByTestId('move-history')).toContainText('4 moves');

  await page.getByTestId('seat-light').click();
  await move(page, 'e4', 'd5');
  await expect(page.getByTestId('senterej-game')).toHaveAttribute('data-phase', 'alternating');
  await expect(page.getByTestId('werera-controls')).toHaveCount(0);
  await expect(page.getByTestId('phase-indicator')).toHaveText('Dark turn');
  await expect(page.getByTestId('status-bar')).toContainText(/First capture: Light captured medeq; werera is over and Dark moves first/i);
  await expect(page.getByTestId('move-history')).toContainText('5 moves');
  await expect(page.getByTestId('move-history')).toContainText(/first capture: werera ends/i);
  await expect(page.getByTestId('square-d5')).toHaveAccessibleName(/Light medeq/);

  // A queued second Light action cannot slip through after the first capture.
  await page.getByTestId('square-a2').click();
  await expect(page.getByTestId('status-bar')).toContainText(/wait for your alternating turn/i);
  await expect(page.getByTestId('move-history')).toContainText('5 moves');
  await move(page, 'a7', 'a6');
  await expect(page.getByTestId('phase-indicator')).toHaveText('Light turn');
  await expect(page.getByTestId('move-history')).toContainText('6 moves');

  await page.getByTestId('restart-button').click();
  await expect(page.getByTestId('senterej-game')).toHaveAttribute('data-phase', 'werera');
  await expect(page.getByTestId('square-e2')).toHaveAccessibleName(/Light medeq/);
  await expect(page.getByTestId('square-d5')).toHaveAccessibleName(/empty/);
  await expect(page.getByTestId('move-history')).toContainText(/No moves yet/i);
  expect(errors).toEqual([]);
});

test('independent browser QA: keyboard operation, names and all reconstruction disclosures', async ({ page }) => {
  const errors = captureErrors(page);
  await page.goto('/games/senterej');
  await page.getByTestId('square-e2').focus();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('square-e2')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('square-e3')).toHaveAttribute('data-legal', 'true');
  await expect(page.getByTestId('square-e4')).toHaveAttribute('data-legal', 'false');
  await page.keyboard.press('ArrowUp');
  await expect(page.getByTestId('square-e3')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('square-e3')).toHaveAccessibleName(/Light medeq/);

  await page.getByTestId('square-a1').focus();
  await page.keyboard.press('ArrowLeft');
  await expect(page.getByTestId('square-a1')).toBeFocused();
  await page.keyboard.press('End');
  await expect(page.getByTestId('square-h1')).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByTestId('square-h1')).toBeFocused();
  await page.keyboard.press('Home');
  await expect(page.getByTestId('square-a1')).toBeFocused();

  await page.getByTestId('rules-button').click();
  const sources = page.getByTestId('sources-panel');
  await expect(sources).toBeVisible();
  await expect(sources).toContainText(/Historical reconstruction, not a single uncontested traditional code/i);
  await expect(sources).toContainText(/serialises physical simultaneous werera actions in click order/i);
  await expect(sources).toContainText(/capturer’s opponent receives the first alternating turn/i);
  await expect(sources).toContainText(/Stalemate, repetition and fifty-move outcomes/i);
  await expect(sources.locator('.source-list li')).toHaveCount(5);
  await expect(sources.getByRole('link', { name: /Senterej.com — Rules/ })).toHaveAttribute('href', 'https://senterej.com/rules/');
  await expect(sources.getByRole('link', { name: /Senterej.com — Pieces and setup/ })).toHaveAttribute('href', 'https://senterej.com/pieces/');
  await expect(sources.getByRole('link', { name: /Wikipedia — Senterej/ })).toHaveAttribute('target', '_blank');

  await page.getByText('Digital mapping and unresolved evidence', { exact: true }).click();
  const caveats = page.locator('#senterej-reconstruction-details');
  await expect(caveats).toHaveAttribute('open', '');
  await expect(caveats).toContainText(/cannot reproduce physical simultaneity/i);
  await expect(caveats).toContainText(/No timer, cooldown, move quota or refusal penalty/i);
  await expect(caveats).toContainText(/only moves of the sole non-pawn supporting piece count/i);
  await expect(caveats).toContainText(/Mate takes precedence on the seventh move/i);
  await expect(caveats).toContainText(/Unresolved stalemate/i);
  await expect(caveats).toContainText(/no invented win or automatic draw/i);

  const audit = await page.evaluate(() => {
    const ids = [...document.querySelectorAll('[id]')].map((element) => element.id);
    const unnamedButtons = [...document.querySelectorAll('button')].filter((button) =>
      (button.getAttribute('aria-label') ?? button.textContent ?? '').trim().length === 0,
    ).length;
    const unsafeBlankLinks = [...document.querySelectorAll('a[target="_blank"]')].filter((link) => {
      const rel = link.getAttribute('rel') ?? '';
      return !rel.includes('noopener') || !rel.includes('noreferrer');
    }).length;
    const brokenDescriptions = [...document.querySelectorAll('[aria-describedby]')].flatMap((element) =>
      (element.getAttribute('aria-describedby') ?? '').split(/\s+/).filter((id) => id && document.getElementById(id) === null),
    ).length;
    return { ids, duplicateIds: ids.length - new Set(ids).size, unnamedButtons, unsafeBlankLinks, brokenDescriptions };
  });
  expect(audit.duplicateIds).toBe(0);
  expect(audit.unnamedButtons).toBe(0);
  expect(audit.unsafeBlankLinks).toBe(0);
  expect(audit.brokenDescriptions).toBe(0);
  expect(errors).toEqual([]);
});

test('independent browser QA: rapid repeated input cannot duplicate moves or leak seat selection', async ({ page }) => {
  const errors = captureErrors(page);
  await page.goto('/games/senterej');
  await page.getByTestId('square-e2').dblclick();
  await expect(page.getByTestId('move-history')).toContainText(/No moves yet/i);
  await page.getByTestId('square-e2').click();
  await page.getByTestId('square-e3').dblclick();
  await expect(page.getByTestId('move-history')).toContainText('1 move');
  await expect(page.getByTestId('square-e3')).toHaveAccessibleName(/Light medeq/);
  await page.getByTestId('square-e4').dblclick();
  await expect(page.getByTestId('move-history')).toContainText('2 moves');
  await expect(page.getByTestId('square-e4')).toHaveAccessibleName(/Light medeq/);

  await page.getByTestId('seat-dark').click();
  await page.getByTestId('seat-light').click();
  await page.getByTestId('seat-dark').click();
  await page.getByTestId('square-e7').click();
  await page.getByTestId('square-e6').dblclick();
  await expect(page.getByTestId('move-history')).toContainText('3 moves');
  await expect(page.getByTestId('square-e6')).toHaveAccessibleName(/Dark medeq/);
  await expect(page.getByTestId('square-e4')).toHaveAccessibleName(/Light medeq/);
  await expect(page.getByTestId('senterej-game')).toHaveAttribute('data-phase', 'werera');

  await page.getByTestId('senterej-restart').click();
  await page.getByTestId('senterej-restart').click();
  await expect(page.getByTestId('square-e2')).toHaveAccessibleName(/Light medeq/);
  await expect(page.getByTestId('square-e3')).toHaveAccessibleName(/empty/);
  await expect(page.getByTestId('move-history')).toContainText(/No moves yet/i);
  expect(errors).toEqual([]);
});

test('independent browser QA: ordinary-play fers promotion, cancellation and keyboard focus', async ({ page }) => {
  const errors = captureErrors(page);
  await page.goto('/games/senterej');
  await move(page, 'a2', 'a3');
  await move(page, 'a3', 'a4');
  await move(page, 'a4', 'a5');
  await page.getByTestId('seat-dark').click();
  await move(page, 'b7', 'b6');
  await move(page, 'b8', 'c6');
  await page.getByTestId('seat-light').click();
  await move(page, 'a5', 'b6');
  await expect(page.getByTestId('phase-indicator')).toHaveText('Dark turn');
  await move(page, 'e7', 'e6');
  await move(page, 'b6', 'b7');
  await move(page, 'e6', 'e5');
  await move(page, 'b7', 'b8');

  const dialog = page.getByTestId('promotion-dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('button')).toHaveCount(2);
  await expect(page.getByTestId('promote-fers')).toBeFocused();
  await expect(page.getByTestId('move-history')).toContainText('9 moves');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Cancel' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(dialog).toHaveCount(0);
  await expect(page.getByTestId('square-b7')).toHaveAccessibleName(/Light medeq/);
  await expect(page.getByTestId('move-history')).toContainText('9 moves');
  // WCAG focus-order regression: cancelling must not strand keyboard users on body.
  await expect.soft(page.getByTestId('square-b7')).toBeFocused({ timeout: 1_000 });

  await move(page, 'b7', 'b8');
  await page.getByTestId('promote-fers').click();
  await expect(page.getByTestId('square-b8')).toHaveAccessibleName(/Light fers/);
  await expect(page.getByTestId('move-history')).toContainText('10 moves');
  await expect(page.getByTestId('move-history')).toContainText(/b7 – b8 = fers/);
  await expect(page.getByTestId('phase-indicator')).toHaveText('Dark turn');
  expect(errors).toEqual([]);
});

test('independent browser QA: responsive layouts and playable touch-sized board', async ({ page }) => {
  const errors = captureErrors(page);
  for (const viewport of [
    { width: 320, height: 568 },
    { width: 375, height: 812 },
    { width: 768, height: 1024 },
    { width: 1280, height: 800 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto('/games/senterej');
    await expect(page.getByTestId('senterej-board')).toBeVisible();
    const dimensions = await page.evaluate(() => {
      const board = document.querySelector('[data-testid="senterej-board"]')?.getBoundingClientRect();
      const square = document.querySelector('[data-testid="square-e2"]')?.getBoundingClientRect();
      return {
        documentWidth: document.documentElement.scrollWidth,
        viewportWidth: window.innerWidth,
        boardLeft: board?.left ?? -1,
        boardRight: board?.right ?? -1,
        boardWidth: board?.width ?? 0,
        squareWidth: square?.width ?? 0,
        squareHeight: square?.height ?? 0,
      };
    });
    expect(dimensions.documentWidth, JSON.stringify(viewport)).toBeLessThanOrEqual(viewport.width);
    expect(dimensions.boardLeft).toBeGreaterThanOrEqual(0);
    expect(dimensions.boardRight).toBeLessThanOrEqual(viewport.width);
    expect(dimensions.boardWidth).toBeGreaterThan(240);
    expect(dimensions.squareWidth).toBeGreaterThanOrEqual(24);
    expect(dimensions.squareHeight).toBeGreaterThanOrEqual(24);
    await move(page, 'e2', 'e3');
    await expect(page.getByTestId('square-e3')).toHaveAccessibleName(/Light medeq/);
    await page.getByTestId('seat-dark').click();
    await move(page, 'e7', 'e6');
    await expect(page.getByTestId('square-e6')).toHaveAccessibleName(/Dark medeq/);
  }
  expect(errors).toEqual([]);
});

test('independent browser QA: mobile touch context remains usable without console errors', async ({ browser }) => {
  const context = await browser.newContext({
    viewport: { width: 375, height: 812 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 2,
  });
  const page = await context.newPage();
  const errors = captureErrors(page);
  await page.goto('/games/senterej');
  await page.getByTestId('square-e2').tap();
  await page.getByTestId('square-e3').tap();
  await expect(page.getByTestId('square-e3')).toHaveAccessibleName(/Light medeq/);
  await page.getByTestId('seat-dark').tap();
  await page.getByTestId('square-e7').tap();
  await page.getByTestId('square-e6').tap();
  await expect(page.getByTestId('square-e6')).toHaveAccessibleName(/Dark medeq/);
  await page.getByTestId('senterej-restart').tap();
  await expect(page.getByTestId('square-e2')).toHaveAccessibleName(/Light medeq/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  expect(errors).toEqual([]);
  await context.close();
});

test('independent browser QA: dossier exposes every acceptance criterion and uncertainty', async ({ page }) => {
  const errors = captureErrors(page);
  await page.goto('/research/senterej');
  const dossier = page.getByTestId('research-entry-page');
  await expect(dossier).toHaveAttribute('data-entry-id', 'senterej');
  await expect(dossier.getByRole('heading', { name: '10. Acceptance criteria' })).toBeVisible();
  await expect(dossier.getByRole('heading', { name: '11. Unverified, disputed or missing information' })).toBeVisible();
  await expect(dossier).toContainText(/both players can move without waiting for the opponent/i);
  await expect(dossier).toContainText(/first capture occurs/i);
  await expect(dossier).toContainText(/no castling/i);
  await expect(dossier).toContainText(/en passant opportunity/i);
  await expect(dossier).toContainText(/only the fers is offered/i);
  await expect(dossier).toContainText(/bare king, when they claim a draw/i);
  await expect(dossier).toContainText(/seven of their moves pass without mate/i);
  await expect(dossier).toContainText(/rules are a reconstruction and links to the sources/i);
  await expect(dossier).toContainText(/precise timing rules of werera/i);
  await expect(dossier).toContainText(/Piece names beyond negus and fers vary/i);
  await expect(dossier).toContainText(/Whether stalemate is a draw, a loss, or continues/i);
  await expect(dossier).toContainText(/capture of the king rather than checkmate/i);
  await expect(dossier).toContainText(/No archaeological or manuscript evidence/i);
  expect(errors).toEqual([]);
});

test('independent browser QA: catalog, Gebeta and foundation routes regress cleanly', async ({ page }) => {
  const errors = captureErrors(page);
  await page.goto('/');
  await expect(page.getByText('2 available', { exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: /play game/i })).toHaveCount(2);
  await page.locator('a[href="/games/gebeta"]').filter({ hasText: /play game/i }).click();
  await expect(page.getByTestId('game-root')).toHaveAttribute('data-game-id', 'gebeta');
  await page.getByTestId('start-game').click();
  await expect(page.getByTestId('gebeta-board').getByRole('button')).toHaveCount(12);
  await page.getByTestId('pit-0').focus();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('status-bar')).toContainText(/last counter lands/i);
  await page.getByTestId('restart-button').click();
  await expect(page.getByTestId('gebeta-setup')).toBeVisible();

  await page.goto('/research');
  await expect(page.getByTestId('research-entry')).toHaveCount(28);
  await page.getByRole('searchbox', { name: 'Search the archive' }).fill('Senterej');
  await expect(page.getByTestId('research-entry')).toHaveCount(1);
  await page.goto('/not-a-real-page');
  await expect(page.getByTestId('not-found-page')).toBeVisible();
  expect(errors).toEqual([]);
});
