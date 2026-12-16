import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import LamlametaGame from '../../src/games/lamlameta/LamlametaGame';
import {
  LAMLAMETA_SOURCE_URL,
  PANKHURST_1971_URL,
  PIT_COUNT,
} from '../../src/games/lamlameta/board';
import { createGame } from '../../src/games/lamlameta/engine';
import type { LamlametaState } from '../../src/games/lamlameta/types';

function emptyPits(): number[] {
  return Array<number>(PIT_COUNT).fill(0);
}

function stateWith(
  pits: readonly number[],
  overrides: Partial<LamlametaState> = {},
): LamlametaState {
  return { ...createGame(), turn: 2, pits, ...overrides };
}

function renderGame(
  initialState?: LamlametaState,
  onAnnounce?: (message: string) => void,
) {
  const props: Parameters<typeof LamlametaGame>[0] = {
    ...(initialState === undefined ? {} : { initialState }),
    ...(onAnnounce === undefined ? {} : { onAnnounce }),
  };
  return render(<MemoryRouter><LamlametaGame {...props} /></MemoryRouter>);
}

describe('Lamlameta initial UI, accessibility and sourced instructions', () => {
  it('shows the exact 48-seed setup, legal controls and conserved ledger', () => {
    renderGame();
    const board = screen.getByTestId('lamlameta-board');
    const pits = within(board).getAllByRole('button');

    expect(pits).toHaveLength(24);
    for (let pit = 0; pit < 24; pit += 1) {
      expect(screen.getByTestId(`pit-${pit}`)).toHaveAttribute('data-count', '2');
      expect(screen.getByTestId(`pit-${pit}`)).toHaveAccessibleName(new RegExp(`Pit ${pit + 1}, 2 seeds`));
    }
    for (let pit = 0; pit < 12; pit += 1) {
      expect(screen.getByTestId(`pit-${pit}`)).toBeEnabled();
      expect(screen.getByTestId(`pit-${pit + 12}`)).toBeDisabled();
    }
    expect(screen.getByTestId('pit-10')).toHaveAttribute('data-opening-choice', 'true');
    expect(screen.getByTestId('pit-11')).toHaveAttribute('data-opening-choice', 'true');
    expect(screen.getByTestId('pit-0')).not.toHaveAttribute('data-opening-choice');
    expect(screen.getByTestId('seed-ledger')).toHaveTextContent('48 seeds accounted for (complete set)');
    expect(screen.getByTestId('scoreboard')).toHaveTextContent('Player 1');
    expect(screen.getByTestId('scoreboard')).toHaveTextContent('24 seeds on board · captured');
    expect(screen.getByTestId('status-bar')).toHaveTextContent('no opponent-two skips on this turn');
    expect(screen.getByTestId('lamlameta-board-scroll')).not.toBeNull();
  });

  it('identifies Konso, cites Pankhurst 1971 and discloses source and safeguard limits', () => {
    renderGame();
    expect(screen.getByText('How to play · Konso Lamlameta')).toBeInTheDocument();
    expect(screen.getByText(/Lamlameta is recorded among/)).toHaveTextContent('Konso people of the Olanta area');
    expect(screen.getByText(/Richard Pankhurst \(1971\), pages 187–188/)).toBeInTheDocument();
    expect(screen.getByText(/claimed name meaning “in couples” is unverified/)).toBeInTheDocument();
    expect(screen.getByText(/Opening custom, not a restriction/)).toBeInTheDocument();
    expect(screen.getByText(/every occupied own pit remains legal/)).toBeInTheDocument();
    expect(screen.getByText(/4096 seed placements/)).toBeInTheDocument();
    expect(screen.getByText(/never invents a winner/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Read the full research dossier' })).toHaveAttribute('href', '/research/lamlameta');

    const ruleLinks = screen.getAllByRole('link', { name: /Pankhurst-linked rules summary/ });
    expect(ruleLinks.length).toBeGreaterThanOrEqual(7);
    for (const link of ruleLinks) {
      expect(link).toHaveAttribute('href', LAMLAMETA_SOURCE_URL);
      expect(link).toHaveAttribute('target', '_blank');
      expect(link).toHaveAttribute('rel', expect.stringContaining('noopener'));
    }
    expect(screen.getByRole('link', { name: /AfricaBib’s Pankhurst 1971 record/ })).toHaveAttribute(
      'href',
      PANKHURST_1971_URL,
    );
  });
});

describe('Lamlameta preview, keyboard play and restart', () => {
  it('previews the full opening without committing, then supports keyboard sowing and restart', async () => {
    const announce = vi.fn();
    const user = userEvent.setup();
    renderGame(undefined, announce);
    const firstPit = screen.getByTestId('pit-0');

    firstPit.focus();
    expect(await screen.findByTestId('move-preview')).toHaveTextContent('Player 1 · pit 1 → pit 3');
    expect(screen.getByTestId('move-preview')).toHaveTextContent('Opening · no skips');
    expect(screen.getByTestId('pit-0')).toHaveAttribute('data-count', '2');
    expect(screen.getByTestId('status-bar')).toHaveTextContent('Player 1 opening');

    await user.keyboard('{Enter}');
    expect(screen.getByTestId('last-move')).toHaveTextContent('Player 1 · pit 1 → pit 3');
    expect(screen.getByTestId('status-bar')).toHaveTextContent('Player 2 to move');
    expect(screen.getByTestId('pit-0')).toHaveAttribute('data-count', '1');
    expect(screen.getByTestId('pit-1')).toHaveAttribute('data-count', '4');
    expect(screen.getByTestId('pit-2')).toHaveAttribute('data-count', '1');
    expect(screen.getByTestId('seed-ledger')).toHaveTextContent('48 seeds accounted for (complete set)');
    expect(announce).toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Restart board' }));
    expect(screen.getByTestId('pit-0')).toHaveAttribute('data-count', '2');
    expect(screen.getByTestId('pit-1')).toHaveAttribute('data-count', '2');
    expect(screen.getByTestId('status-bar')).toHaveTextContent('Player 1 opening');
    expect(screen.getByTestId('move-guide')).toBeInTheDocument();
    expect(screen.queryByTestId('last-move')).not.toBeInTheDocument();
  });

  it('prevents empty and opponent pit interaction while retaining descriptive names', () => {
    const pits = emptyPits();
    pits[1] = 1;
    pits[12] = 1;
    renderGame(stateWith(pits));

    expect(screen.getByTestId('pit-0')).toBeDisabled();
    expect(screen.getByTestId('pit-0')).toHaveAccessibleName(/empty/);
    expect(screen.getByTestId('pit-12')).toBeDisabled();
    expect(screen.getByTestId('pit-12')).toHaveAccessibleName(/opponent pit/);
    expect(screen.getByTestId('pit-1')).toBeEnabled();
  });
});

describe('Lamlameta skip and capture feedback', () => {
  it('shows path-level skips, unchanged two-seed pits and the relay endpoint', async () => {
    const user = userEvent.setup();
    const pits = emptyPits();
    pits[0] = 1;
    pits[11] = 4;
    pits[12] = 2;
    pits[13] = 2;
    renderGame(stateWith(pits));

    await user.click(screen.getByTestId('pit-11'));
    expect(screen.getByTestId('last-move')).toHaveTextContent('Player 1 · pit 12 → pit 18');
    expect(screen.getByTestId('last-move')).toHaveTextContent('pits 13, 14 held exactly two opposing seeds');
    expect(screen.getByTestId('pit-12')).toHaveAttribute('data-skipped', 'true');
    expect(screen.getByTestId('pit-13')).toHaveAttribute('data-skipped', 'true');
    expect(screen.getByTestId('pit-12')).toHaveAttribute('data-count', '2');
    expect(screen.getByTestId('pit-13')).toHaveAttribute('data-count', '2');
    expect(screen.getByTestId('pit-17')).toHaveAttribute('data-endpoint', 'true');
    expect(screen.getByTestId('last-move')).toHaveTextContent('No capture');
    expect(screen.getAllByText(/so the sowing path skips it/)).toHaveLength(2);
  });

  it('visualises every captured two-seed pit and updates captured totals and log', async () => {
    const user = userEvent.setup();
    const pits = emptyPits();
    pits[0] = 1;
    pits[11] = 1;
    pits[12] = 2;
    pits[15] = 2;
    pits[16] = 3;
    pits[17] = 1;
    pits[22] = 2;
    renderGame(stateWith(pits, { captured: [4, 1] }));

    await user.click(screen.getByTestId('pit-0'));
    for (const pit of [12, 15, 22]) {
      expect(screen.getByTestId(`pit-${pit}`)).toHaveAttribute('data-captured', 'true');
      expect(screen.getByTestId(`pit-${pit}`)).toHaveAttribute('data-count', '0');
    }
    expect(screen.getByTestId('pit-16')).not.toHaveAttribute('data-captured');
    expect(screen.getByTestId('last-move')).toHaveTextContent('Every opposing two-seed pit—13, 16, 23—was emptied');
    expect(screen.getByTestId('last-move')).toHaveTextContent('6 seeds');
    expect(screen.getByTestId('scoreboard')).toHaveTextContent('10');
    expect(screen.getByTestId('move-feedback')).toHaveTextContent('capturing 6 seeds');
    expect(within(screen.getByTestId('move-log')).getByText(/Player 1 empties every opponent two-seed pit/)).toBeInTheDocument();
  });

  it('does not claim a capture when only a non-opposite opposing pit contains two', async () => {
    const user = userEvent.setup();
    const pits = emptyPits();
    pits[0] = 1;
    pits[11] = 1;
    pits[12] = 2;
    pits[22] = 3;
    renderGame(stateWith(pits));

    await user.click(screen.getByTestId('pit-0'));
    expect(screen.getByTestId('last-move')).toHaveTextContent('No capture');
    expect(screen.getByTestId('pit-12')).toHaveAttribute('data-count', '2');
    expect(screen.getByTestId('pit-22')).toHaveAttribute('data-count', '3');
    expect(screen.queryByText(/empties every opponent two-seed pit/)).not.toBeInTheDocument();
  });
});

describe('Lamlameta result, replay and cycle feedback', () => {
  it('shows the final sweep, equal-seed draw and a clean replay', async () => {
    const user = userEvent.setup();
    const pits = emptyPits();
    pits[11] = 1;
    pits[13] = 1;
    renderGame(stateWith(pits, { captured: [3, 1] }));

    await user.click(screen.getByTestId('pit-11'));
    expect(screen.getByTestId('result-panel')).toHaveAttribute('data-result-status', 'draw');
    expect(screen.getByTestId('result-panel')).toHaveTextContent('Lamlameta draw');
    expect(screen.getByTestId('result-panel')).toHaveTextContent('3–3');
    expect(screen.getByTestId('last-move')).toHaveTextContent('Player 1 is exhausted; Player 2 sweeps 2 remaining seeds');
    expect(screen.getByTestId('seed-ledger')).toHaveTextContent('6 seeds accounted for');
    for (let pit = 0; pit < 24; pit += 1) {
      expect(screen.getByTestId(`pit-${pit}`)).toHaveAttribute('data-count', '0');
      expect(screen.getByTestId(`pit-${pit}`)).toBeDisabled();
    }

    await user.click(screen.getByRole('button', { name: 'Play Lamlameta again' }));
    expect(screen.queryByTestId('result-panel')).not.toBeInTheDocument();
    expect(screen.getByTestId('seed-ledger')).toHaveTextContent('48 seeds accounted for (complete set)');
    expect(screen.getByTestId('pit-0')).toHaveAttribute('data-count', '2');
  });

  it('rejects a repeating relay in preview and on commit without changing game state', async () => {
    const user = userEvent.setup();
    const pits = [1, 2, 0, 1, 2, 3, 1, 0, 6, 3, 4, 2, 1, 2, 3, 2, 1, 2, 2, 2, 2, 2, 2, 2];
    renderGame(stateWith(pits));
    const source = screen.getByTestId('pit-1');

    source.focus();
    expect(await screen.findByTestId('move-preview')).toHaveTextContent('Move safeguard');
    await user.keyboard('{Enter}');

    expect(screen.getByTestId('move-feedback')).toHaveTextContent('leaves the board and scores unchanged');
    expect(screen.getByTestId('status-bar')).toHaveTextContent('Player 1 to move');
    expect(screen.getByTestId('pit-1')).toHaveAttribute('data-count', '2');
    expect(screen.getByTestId('seed-ledger')).toHaveTextContent('48 seeds accounted for (complete set)');
    expect(screen.queryByTestId('result-panel')).not.toBeInTheDocument();
    expect(screen.getByText('No moves yet. Choose any occupied Player 1 pit; the rightmost pair is only a custom.')).toBeInTheDocument();
  });
});
