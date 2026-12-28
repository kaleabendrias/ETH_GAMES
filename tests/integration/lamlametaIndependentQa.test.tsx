import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import LamlametaGame from '../../src/games/lamlameta/LamlametaGame';
import { PANKHURST_1971_URL } from '../../src/games/lamlameta/board';
import { createGame } from '../../src/games/lamlameta/engine';
import { gameRegistry, getGameById } from '../../src/games/registry';
import type { LamlametaState } from '../../src/games/lamlameta/types';
import { completedMove, oracleSow } from '../helpers/lamlametaIndependentOracle';

function blankBoard(): number[] {
  return Array<number>(24).fill(0);
}

function fixture(
  pits: readonly number[],
  overrides: Partial<LamlametaState> = {},
): LamlametaState {
  return { ...createGame(), turn: 2, pits: [...pits], ...overrides };
}

function renderGame(initialState?: LamlametaState, onAnnounce?: (message: string) => void) {
  const props: Parameters<typeof LamlametaGame>[0] = {
    ...(initialState === undefined ? {} : { initialState }),
    ...(onAnnounce === undefined ? {} : { onAnnounce }),
  };
  return render(<MemoryRouter><LamlametaGame {...props} /></MemoryRouter>);
}

async function expectBoard(pits: readonly number[]): Promise<void> {
  for (let pit = 0; pit < 24; pit += 1) {
    expect(screen.getByTestId(`pit-${pit}`)).toHaveAttribute('data-count', String(pits[pit]));
  }
}

function captureFixture(): LamlametaState {
  const pits = blankBoard();
  pits[0] = 1;
  pits[11] = 1;
  pits[12] = 2;
  pits[15] = 2;
  pits[16] = 3;
  pits[22] = 2;
  return fixture(pits, { captured: [4, 1] });
}

describe('independent Lamlameta UI QA: registration, exact setup and evidence', () => {
  it('loads the registered module with Konso-specific metadata and all cited source links', async () => {
    expect(gameRegistry.map(({ id }) => id)).toEqual(['gebeta', 'senterej', 'genna', 'lamlameta', 'tapata', 'leyla']);
    const definition = getGameById(gameRegistry, 'lamlameta');
    expect(definition).toMatchObject({
      title: 'Lamlameta',
      region: 'Konso people · Olanta area, Ethiopia',
      evidence: 'moderate',
    });
    expect(definition?.rulesProfiles).toHaveLength(1);
    expect(definition?.rulesProfiles[0]?.name).toContain('Pankhurst 1971');
    expect(definition?.reconstructionNote).toContain('not the original article');
    expect(definition?.reconstructionNote).toContain('digital safeguard');
    expect(definition?.summary).toContain('every opposing two-seed pit');
    expect(definition?.sources.map(({ url }) => url)).toEqual([
      'https://en.wikipedia.org/wiki/Lamlameta',
      PANKHURST_1971_URL,
      'https://doi.org/10.1080/00672708209511298',
    ]);
    await expect(definition?.load()).resolves.toMatchObject({ default: LamlametaGame });
  });

  it('renders 24 native pit buttons, exact counts, row ownership and a conserved 48-seed tally', () => {
    renderGame();
    expect(screen.getByTestId('lamlameta-board').querySelectorAll('button')).toHaveLength(24);
    for (let pit = 0; pit < 24; pit += 1) {
      const button = screen.getByTestId(`pit-${pit}`);
      expect(button).toHaveAttribute('data-count', '2');
      expect(button).toHaveAccessibleName(new RegExp(`Pit ${pit + 1}, 2 seeds, Player ${pit < 12 ? 1 : 2} row`));
      expect(button).toHaveAccessibleName(new RegExp(`opposite pit ${24 - pit}`));
      if (pit < 12) expect(button).toBeEnabled();
      else expect(button).toBeDisabled();
    }
    expect(screen.getByTestId('seed-ledger')).toHaveTextContent('48 seeds accounted for (complete set)');
    expect(screen.getByTestId('scoreboard')).toHaveTextContent('24 seeds on board · captured');
    expect(screen.getByRole('status')).toHaveAttribute('aria-live', 'polite');
    expect(screen.getByRole('status')).toHaveAttribute('aria-atomic', 'true');
  });

  it('discloses Konso scope, Pankhurst 1971, source limitations and non-traditional safeguards', () => {
    renderGame();
    expect(screen.getByText('How to play · Konso Lamlameta')).toBeInTheDocument();
    expect(screen.getByText(/Lamlameta is recorded among/)).toHaveTextContent('Konso people of the Olanta area');
    expect(screen.getByText(/Richard Pankhurst \(1971\), pages 187–188/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /AfricaBib’s Pankhurst 1971 record/ })).toHaveAttribute(
      'href', PANKHURST_1971_URL,
    );
    expect(screen.getByText(/not directly through Pankhurst’s original 1971 article/)).toBeInTheDocument();
    expect(screen.getByText(/claimed name meaning “in couples” is unverified/)).toBeInTheDocument();
    expect(screen.getByText(/No Tapata\/Tagéga redirection/)).toHaveTextContent(
      /No Tapata\/Tagéga redirection, three-seed setup, five-win match, Gebeta capture-fours or generic opposite-pit capture/,
    );
    expect(screen.getByText(/4096 seed placements/)).toBeInTheDocument();
    for (const link of screen.getAllByRole('link', { name: /opens in a new tab/ })) {
      expect(link).toHaveAttribute('target', '_blank');
      expect(link).toHaveAttribute('rel', expect.stringContaining('noopener'));
    }
  });
});

describe('independent Lamlameta UI QA: previews, keyboard actions and logs', () => {
  it('previews without committing, then keyboard-sows the exact opening and updates every tally', async () => {
    const announce = vi.fn();
    const user = userEvent.setup();
    renderGame(undefined, announce);
    const source = screen.getByTestId('pit-0');
    act(() => source.focus());

    const preview = await screen.findByTestId('move-preview');
    expect(preview).toHaveTextContent('Player 1 · pit 1 → pit 3');
    expect(preview).toHaveTextContent('Opening · no skips');
    expect(preview).toHaveTextContent('Seeds dropped26');
    expect(preview).toHaveTextContent('Full-pit relays8');
    expect(screen.getByTestId('pit-0')).toHaveAttribute('data-count', '2');
    expect(screen.getByRole('status')).toHaveTextContent('Player 1 opening');

    await user.keyboard('{Enter}');
    const expected = completedMove(oracleSow(createGame(), 0));
    await expectBoard(expected.pits);
    expect(screen.getByTestId('last-move')).toHaveTextContent('Turn 1 record');
    expect(screen.getByTestId('last-move')).toHaveTextContent('Player 1 · pit 1 → pit 3');
    expect(screen.getByRole('status')).toHaveTextContent('Player 2 to move');
    expect(screen.getByTestId('seed-ledger')).toHaveTextContent('48 seeds accounted for (complete set)');
    expect(screen.getByTestId('move-log').querySelectorAll('li[data-event-kind="relay"]')).toHaveLength(8);
    expect(screen.getByTestId('move-log').querySelector('li[data-event-kind="lift"]')).toHaveTextContent(
      'opens by lifting all 2 seeds from pit 1',
    );
    expect(announce).toHaveBeenCalled();
  });

  it('supports Space, clears a preview on blur and restarts to a clean log and opening', async () => {
    const user = userEvent.setup();
    renderGame();
    const source = screen.getByTestId('pit-11');
    act(() => source.focus());
    expect(await screen.findByTestId('move-preview')).toBeInTheDocument();
    act(() => source.blur());
    expect(screen.queryByTestId('move-preview')).not.toBeInTheDocument();
    expect(screen.getByTestId('move-guide')).toBeInTheDocument();

    act(() => source.focus());
    await user.keyboard(' ');
    expect(screen.getByTestId('last-move')).toHaveTextContent('Player 1 · pit 12');
    expect(screen.getByRole('status')).toHaveTextContent('Player 2 to move');
    await user.click(screen.getByRole('button', { name: 'Restart board' }));
    await expectBoard(createGame().pits);
    expect(screen.getByTestId('move-guide')).toBeInTheDocument();
    expect(screen.queryByTestId('last-move')).not.toBeInTheDocument();
    expect(screen.getByText(/No moves yet/)).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Player 1 opening');
  });

  it('previews and records dynamic path skips without sowing into the skipped pits', async () => {
    const user = userEvent.setup();
    const pits = blankBoard();
    pits[0] = 1;
    pits[11] = 4;
    pits[12] = 2;
    pits[13] = 2;
    const initial = fixture(pits);
    renderGame(initial);
    const source = screen.getByTestId('pit-11');
    act(() => source.focus());
    expect(await screen.findByTestId('move-preview')).toHaveTextContent('pits 13, 14 held exactly two opposing seeds');
    expect(screen.getByTestId('pit-12')).toHaveAttribute('data-count', '2');
    expect(screen.getByTestId('pit-13')).toHaveAttribute('data-count', '2');

    await user.keyboard('{Enter}');
    const expected = completedMove(oracleSow(initial, 11));
    await expectBoard(expected.pits);
    expect(screen.getByTestId('pit-12')).toHaveAttribute('data-skipped', 'true');
    expect(screen.getByTestId('pit-13')).toHaveAttribute('data-skipped', 'true');
    expect(screen.getByTestId('pit-17')).toHaveAttribute('data-endpoint', 'true');
    expect(screen.getByTestId('last-move')).toHaveTextContent('No capture');
    expect(screen.getByTestId('move-log').querySelectorAll('li[data-event-kind="skip"]')).toHaveLength(2);
  });

  it('previews the all-opposing-twos capture, then updates captured pits, score, log and ledger once', async () => {
    const user = userEvent.setup();
    const initial = captureFixture();
    const expected = completedMove(oracleSow(initial, 0));
    renderGame(initial);
    const source = screen.getByTestId('pit-0');
    act(() => source.focus());
    const preview = await screen.findByTestId('move-preview');
    expect(preview).toHaveTextContent('Every opposing two-seed pit—13, 16, 23—was emptied');
    expect(preview).toHaveTextContent('6 seeds');
    expect(screen.getByTestId('pit-12')).toHaveAttribute('data-count', '2');
    expect(screen.getByTestId('scoreboard')).toHaveTextContent('4');

    await user.keyboard(' ');
    await expectBoard(expected.pits);
    for (const pit of [12, 15, 22]) {
      expect(screen.getByTestId(`pit-${pit}`)).toHaveAttribute('data-captured', 'true');
      expect(screen.getByTestId(`pit-${pit}`)).toHaveAttribute('data-count', '0');
    }
    expect(screen.getByTestId('pit-16')).not.toHaveAttribute('data-captured');
    expect(screen.getByTestId('last-move')).toHaveTextContent('6 seeds');
    expect(screen.getByTestId('move-log').querySelector('li[data-event-kind="capture"]')).toHaveTextContent(
      'capturing 6 seeds',
    );
    const rows = within(screen.getByTestId('scoreboard')).getAllByRole('row');
    expect(rows[1]).toHaveTextContent('Player 1');
    expect(rows[1]).toHaveTextContent('10');
    expect(rows[2]).toHaveTextContent('Player 2');
    expect(rows[2]).toHaveTextContent('1');
    expect(screen.getByTestId('seed-ledger')).toHaveTextContent('16 seeds accounted for');
  });

  it('does not display a capture when the opposite count is not two', async () => {
    const user = userEvent.setup();
    const initial = captureFixture();
    const pits = [...initial.pits];
    pits[22] = 3;
    renderGame(fixture(pits, { captured: [4, 1] }));
    await user.click(screen.getByTestId('pit-0'));
    expect(screen.getByTestId('last-move')).toHaveTextContent('No capture');
    expect(screen.getByTestId('pit-12')).toHaveAttribute('data-count', '2');
    expect(screen.getByTestId('pit-15')).toHaveAttribute('data-count', '2');
    expect(screen.getByTestId('pit-22')).toHaveAttribute('data-count', '3');
    expect(screen.getByTestId('move-log').querySelector('[data-event-kind="capture"]')).toBeNull();
  });
});

describe('independent Lamlameta UI QA: results, safeguards and repeated interaction', () => {
  it.each([
    {
      name: 'player two win',
      captured: [2, 5] as const,
      expectedTitle: 'Player 2 wins Lamlameta',
      expectedScore: '2–7',
      expectedStatus: 'win',
    },
    {
      name: 'draw',
      captured: [3, 1] as const,
      expectedTitle: 'Lamlameta draw',
      expectedScore: '3–3',
      expectedStatus: 'draw',
    },
  ])('shows $name with final sweep totals and supports replay', async ({ captured, expectedTitle, expectedScore, expectedStatus }) => {
    const user = userEvent.setup();
    const pits = blankBoard();
    pits[11] = 1;
    pits[13] = 1;
    const initial = fixture(pits, { captured });
    renderGame(initial);
    await user.click(screen.getByTestId('pit-11'));

    const expected = completedMove(oracleSow(initial, 11));
    expect(expected.phase).toBe('finished');
    await expectBoard(expected.pits);
    expect(screen.getByTestId('result-panel')).toHaveAttribute('data-result-status', expectedStatus);
    expect(screen.getByTestId('result-panel')).toHaveTextContent(expectedTitle);
    expect(screen.getByTestId('result-panel')).toHaveTextContent(expectedScore);
    expect(screen.getByTestId('last-move')).toHaveTextContent('sweeps 2 remaining seeds');
    expect(screen.getByTestId('move-log').querySelector('[data-event-kind="sweep"]')).not.toBeNull();
    expect(screen.getByTestId('move-log').querySelector('[data-event-kind="finish"]')).not.toBeNull();
    expect(screen.getByTestId('lamlameta-board').querySelectorAll('button:enabled')).toHaveLength(0);

    await user.click(screen.getByRole('button', { name: 'Play Lamlameta again' }));
    expect(screen.queryByTestId('result-panel')).not.toBeInTheDocument();
    await expectBoard(createGame().pits);
    expect(screen.getByTestId('seed-ledger')).toHaveTextContent('48 seeds accounted for (complete set)');
  });

  it('shows player one’s capture-then-sweep win with the correct final score', async () => {
    const user = userEvent.setup();
    const pits = blankBoard();
    pits[0] = 1;
    pits[11] = 1;
    pits[22] = 2;
    const initial = fixture(pits, { captured: [2, 1] });
    renderGame(initial);
    await user.click(screen.getByTestId('pit-0'));
    const expected = completedMove(oracleSow(initial, 0));
    expect(expected.capture?.seeds).toBe(2);
    expect(expected.sweep).toEqual({ exhaustedPlayer: 1, recipient: 0, seeds: 2 });
    await expectBoard(expected.pits);
    expect(screen.getByTestId('result-panel')).toHaveTextContent('Player 1 wins Lamlameta');
    expect(screen.getByTestId('result-panel')).toHaveTextContent('6–1');
    expect(screen.getByTestId('move-log').querySelector('[data-event-kind="capture"]')).not.toBeNull();
    expect(screen.getByTestId('move-log').querySelector('[data-event-kind="sweep"]')).not.toBeNull();
  });

  it('keeps empty, opposing and finished pits unavailable to pointer and keyboard users', () => {
    const pits = blankBoard();
    pits[0] = 1;
    pits[12] = 1;
    renderGame(fixture(pits));
    expect(screen.getByTestId('pit-1')).toBeDisabled();
    expect(screen.getByTestId('pit-1')).toHaveAccessibleName(/empty/);
    expect(screen.getByTestId('pit-12')).toBeDisabled();
    expect(screen.getByTestId('pit-12')).toHaveAccessibleName(/opponent pit/);
    expect(screen.getByTestId('pit-0')).toBeEnabled();
  });

  it('rejects a repeating relay in preview and commit without changing board, score, turn or prior log', async () => {
    const user = userEvent.setup();
    const pits = [1, 2, 0, 1, 2, 3, 1, 0, 6, 3, 4, 2, 1, 2, 3, 2, 1, 2, 2, 2, 2, 2, 2, 2];
    const initial = fixture(pits, {
      turn: 17,
      captured: [3, 4],
      events: [{ kind: 'end', message: 'Prior turn remains intact.' }],
    });
    renderGame(initial);
    const source = screen.getByTestId('pit-1');
    act(() => source.focus());
    expect(await screen.findByTestId('move-preview')).toHaveTextContent('Move safeguard');
    await user.keyboard('{Enter}');

    expect(screen.getByTestId('move-feedback')).toHaveTextContent('unchanged');
    expect(screen.getByRole('status')).toHaveTextContent('Player 1 to move');
    await expectBoard(initial.pits);
    expect(screen.getByTestId('seed-ledger')).toHaveTextContent('55 seeds accounted for');
    expect(screen.getByText('Prior turn remains intact.')).toBeInTheDocument();
    expect(screen.queryByTestId('result-panel')).not.toBeInTheDocument();
    expect(screen.getByTestId('pit-1')).toBeEnabled();
  });

  it('applies only one opening under a rapid double click', async () => {
    const user = userEvent.setup();
    renderGame();
    const expected = completedMove(oracleSow(createGame(), 0));
    await user.dblClick(screen.getByTestId('pit-0'));
    await expectBoard(expected.pits);
    expect(screen.getByTestId('last-move')).toHaveTextContent('Turn 1 record');
    expect(screen.getByRole('status')).toHaveTextContent('Player 2 to move');
    expect(screen.queryByText('Turn 2 record')).not.toBeInTheDocument();
  });

  it('provides unique labelled regions and visible static origin/path/destination cues after a move', async () => {
    const user = userEvent.setup();
    renderGame();
    const ids = Array.from(document.querySelectorAll('[id]'), (element) => element.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(screen.getByRole('region', { name: 'Scrollable Lamlameta board' })).toHaveAttribute('tabindex', '0');
    expect(document.getElementById('lamlameta-last-move-title')).toBeNull();
    await user.click(screen.getByTestId('pit-0'));
    expect(screen.getByTestId('pit-0')).toHaveAttribute('data-path', 'true');
    expect(screen.getByTestId('pit-2')).toHaveAttribute('data-endpoint', 'true');
    expect(screen.getByTestId('last-move')).toHaveAttribute('aria-labelledby', 'lamlameta-last-move-title');
    expect(document.getElementById('lamlameta-last-move-title')).toHaveTextContent('Player 1 · pit 1 → pit 3');
    expect(screen.getByTestId('move-log')).toHaveAttribute('aria-labelledby', 'lamlameta-log-title');
  });
});
