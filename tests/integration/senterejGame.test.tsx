import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import SenterejGame from '../../src/games/senterej/SenterejGame';
import {
  SENTEREJ_PIECES_URL,
  SENTEREJ_RULES_URL,
} from '../../src/games/senterej/constants';
import { createGame } from '../../src/games/senterej/engine';
import type { SenterejState } from '../../src/games/senterej/types';
import { BASE_KINGS, fixturePosition } from '../helpers/senterejFixtures';

function renderGame(initialState?: SenterejState, onAnnounce?: (message: string) => void) {
  return render(
    <MemoryRouter>
      <SenterejGame
        {...(initialState === undefined ? {} : { initialState })}
        {...(onAnnounce === undefined ? {} : { onAnnounce })}
      />
    </MemoryRouter>,
  );
}

async function move(from: string, to: string) {
  const user = userEvent.setup();
  await user.click(screen.getByTestId(`square-${from}`));
  await user.click(screen.getByTestId(`square-${to}`));
  return user;
}

describe('Senterej setup, instructions and accessibility', () => {
  it('renders the reconstructed 8×8 setup with one roving board tab stop and source-linked rules', () => {
    renderGame();
    const board = screen.getByTestId('senterej-board');
    const squares = within(board).getAllByRole('button');
    expect(squares).toHaveLength(64);
    expect(squares.filter((square) => square.tabIndex === 0)).toHaveLength(1);
    expect(screen.getByTestId('square-e1')).toHaveAccessibleName(/Light negus/);
    expect(screen.getByTestId('square-d1')).toHaveAccessibleName(/Light fers/);
    expect(screen.getByTestId('square-d8')).toHaveAccessibleName(/Dark negus/);
    expect(screen.getByTestId('square-e8')).toHaveAccessibleName(/Dark fers/);
    expect(screen.getByTestId('square-c1')).toHaveAccessibleName(/Light fil/);
    expect(screen.getByTestId('senterej-game')).toHaveAttribute('data-phase', 'werera');
    expect(screen.getByTestId('seat-light')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('seat-dark')).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getAllByText(/Historical reconstruction/i).length).toBeGreaterThan(0);

    const rulesSource = screen.getByRole('link', { name: /^Rules source/ });
    expect(rulesSource).toHaveAttribute('href', SENTEREJ_RULES_URL);
    expect(rulesSource).toHaveAttribute('target', '_blank');
    expect(rulesSource).toHaveAttribute('rel', expect.stringContaining('noopener'));
    expect(screen.getAllByRole('link', { name: /^Piece source/ })[0]).toHaveAttribute('href', SENTEREJ_PIECES_URL);
    expect(screen.getByRole('link', { name: /full research dossier and acceptance criteria/ })).toHaveAttribute('href', '/research/senterej');
  });

  it('supports arrow-key navigation and Enter for selection and movement', async () => {
    const user = userEvent.setup();
    renderGame();
    const initialFocus = screen.getByTestId('square-e2');
    await user.click(initialFocus);
    expect(screen.getByTestId('square-e2')).toHaveAttribute('data-selected', 'true');
    expect(screen.getByTestId('square-e3')).toHaveAttribute('data-legal', 'true');
    expect(screen.getByTestId('square-e4')).toHaveAttribute('data-legal', 'false');

    await user.click(screen.getByTestId('square-e3'));
    expect(screen.getByTestId('square-e3')).toHaveAccessibleName(/Light medeq/);

    await user.click(screen.getByTestId('square-g1'));
    await user.keyboard('{ArrowLeft}');
    expect(screen.getByTestId('square-f1')).toHaveFocus();
    await user.keyboard('{ArrowUp}');
    expect(screen.getByTestId('square-f2')).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(screen.getByTestId('square-f2')).toHaveAttribute('data-selected', 'true');
    await user.keyboard('{ArrowUp}');
    await user.keyboard('{Enter}');
    expect(screen.getByTestId('square-f3')).toHaveAccessibleName(/Light medeq/);
  });
});

describe('Senterej werera and alternating interactions', () => {
  it('allows same-side repeated moves and either seat without ordinary alternation', async () => {
    const announce = vi.fn();
    renderGame(undefined, announce);
    await move('e2', 'e3');
    await move('e3', 'e4');
    expect(screen.getByTestId('square-e4')).toHaveAccessibleName(/Light medeq/);
    expect(screen.getByTestId('senterej-game')).toHaveAttribute('data-phase', 'werera');

    const user = userEvent.setup();
    await user.click(screen.getByTestId('seat-dark'));
    expect(screen.getByTestId('seat-dark')).toHaveAttribute('aria-pressed', 'true');
    await move('e7', 'e6');
    expect(screen.getByTestId('square-e6')).toHaveAccessibleName(/Dark medeq/);
    expect(screen.getByTestId('werera-controls')).toBeInTheDocument();
    expect(screen.getByText('3 moves')).toBeInTheDocument();
    expect(announce).toHaveBeenCalled();
  });

  it('announces first capture, removes werera controls and prevents a second Light move', async () => {
    const state = fixturePosition([
      ...BASE_KINGS,
      ['e4', 'light', 'medeq'],
      ['d5', 'dark', 'der'],
      ['a7', 'dark', 'medeq'],
      ['a2', 'light', 'medeq'],
    ], { phase: 'werera' });
    renderGame(state);
    await move('e4', 'd5');

    expect(screen.getByTestId('senterej-game')).toHaveAttribute('data-phase', 'alternating');
    expect(screen.queryByTestId('werera-controls')).not.toBeInTheDocument();
    expect(screen.getByTestId('phase-indicator')).toHaveTextContent('Dark turn');
    expect(screen.getByTestId('status-bar')).toHaveTextContent(/First capture: Light captured der; werera is over/);
    expect(screen.getByTestId('senterej-game')).toHaveTextContent(/First capture: werera ends/i);
    expect(screen.getByTestId('square-d5')).toHaveAccessibleName(/Light medeq/);

    const user = userEvent.setup();
    await user.click(screen.getByTestId('square-a2'));
    expect(screen.getByTestId('status-bar')).toHaveTextContent(/wait for your alternating turn/i);
    expect(screen.getByTestId('square-a2')).toHaveAccessibleName(/Light medeq/);
    await move('a7', 'a6');
    expect(screen.getByTestId('phase-indicator')).toHaveTextContent('Light turn');
  });

  it('surfaces no-castling and no-en-passant explanations through the board', async () => {
    const castling = fixturePosition([
      ['e1', 'light', 'negus'],
      ['d8', 'dark', 'negus'],
      ['h1', 'light', 'der'],
    ]);
    const first = renderGame(castling);
    await move('e1', 'g1');
    expect(screen.getByTestId('status-bar')).toHaveTextContent(/Senterej has no castling/i);
    expect(screen.getByTestId('square-e1')).toHaveAccessibleName(/Light negus/);
    first.unmount();

    const enPassant = fixturePosition([
      ...BASE_KINGS,
      ['e5', 'light', 'medeq'],
      ['d5', 'dark', 'medeq'],
    ]);
    renderGame(enPassant);
    await move('e5', 'd6');
    expect(screen.getByTestId('status-bar')).toHaveTextContent(/Senterej has no en passant/i);
    expect(screen.getByTestId('square-d5')).toHaveAccessibleName(/Dark medeq/);
  });
});

describe('Senterej promotion, terminal results and replay', () => {
  it('offers only fers, supports cancellation and confirms promotion with history', async () => {
    const state = fixturePosition([...BASE_KINGS, ['a7', 'light', 'medeq']]);
    renderGame(state);
    await move('a7', 'a8');

    const dialog = screen.getByTestId('promotion-dialog');
    expect(dialog).toHaveTextContent(/Fers is the only choice/);
    expect(within(dialog).getAllByRole('button')).toHaveLength(2);
    expect(within(dialog).getByRole('button', { name: 'Promote to fers' })).toHaveFocus();
    expect(within(dialog).queryByRole('button', { name: /queen|der|feresenya|fil/i })).not.toBeInTheDocument();
    expect(screen.getByTestId('square-a7')).toHaveAccessibleName(/Light medeq/);

    const user = userEvent.setup();
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByTestId('promotion-dialog')).not.toBeInTheDocument();
    expect(screen.getByTestId('square-a7')).toHaveAccessibleName(/Light medeq/);
    await move('a7', 'a8');
    await user.click(screen.getByTestId('promote-fers'));
    expect(screen.getByTestId('square-a8')).toHaveAccessibleName(/Light fers/);
    expect(within(screen.getByTestId('move-history')).getByText(/a7 – a8 = fers/)).toBeInTheDocument();
  });

  it('claims a bare-negus draw and replays into a clean initial game', async () => {
    const state = fixturePosition([
      ['e1', 'light', 'negus'],
      ['a1', 'light', 'der'],
      ['d8', 'dark', 'negus'],
      ['a7', 'dark', 'medeq'],
    ]);
    renderGame(state);
    expect(screen.getByTestId('claim-bare-dark')).toBeEnabled();
    expect(screen.getByTestId('claim-bare-light')).toBeDisabled();
    const user = userEvent.setup();
    await user.click(screen.getByTestId('claim-bare-dark'));

    expect(screen.getByTestId('result-panel')).toHaveTextContent('Draw · bare negus');
    expect(screen.getByTestId('result-panel')).toHaveTextContent(/claimed the draw/);
    await user.click(screen.getByRole('button', { name: 'Replay senterej' }));
    expect(screen.queryByTestId('result-panel')).not.toBeInTheDocument();
    expect(screen.getByTestId('senterej-game')).toHaveAttribute('data-phase', 'werera');
    expect(screen.getByTestId('square-e2')).toHaveAccessibleName(/Light medeq/);
    expect(screen.getByText('No moves yet. Werera begins with both seats free to mobilise.')).toBeInTheDocument();
  });

  it('shows the automatic seven-move result and a checkmate result', async () => {
    const seven = fixturePosition([
      ['e1', 'light', 'negus'],
      ['a1', 'light', 'der'],
      ['d8', 'dark', 'negus'],
      ['h8', 'dark', 'der'],
    ], {
      sevenMove: {
        light: { pieceId: 'light-der-a1', pieceKind: 'der', moves: 6 },
        dark: null,
      },
    });
    const first = renderGame(seven);
    await move('a1', 'a2');
    expect(screen.getByTestId('result-panel')).toHaveTextContent('Draw · seven-move rule');
    expect(screen.getByTestId('result-panel')).toHaveTextContent(/completed 7 moves without mate/);
    first.unmount();

    const mate = fixturePosition([
      ['c7', 'light', 'negus'],
      ['a8', 'dark', 'negus'],
      ['h8', 'dark', 'der'],
      ['h1', 'light', 'der'],
    ]);
    renderGame(mate);
    await move('h1', 'a1');
    expect(screen.getByTestId('result-panel')).toHaveTextContent('Light wins by checkmate');
    expect(screen.getByTestId('square-a1')).toBeDisabled();
  });

  it('labels unresolved stalemate without fabricating a result and restarts cleanly', async () => {
    const stalemate = fixturePosition([
      ['c7', 'light', 'negus'],
      ['b6', 'light', 'fers'],
      ['h6', 'light', 'der'],
      ['a8', 'dark', 'negus'],
      ['h7', 'dark', 'medeq'],
    ], { currentPlayer: 'dark' });
    renderGame(stalemate);
    expect(screen.getByTestId('stalemate-notice')).toHaveTextContent(/outcome unresolved/i);
    expect(screen.queryByTestId('result-panel')).not.toBeInTheDocument();

    const user = userEvent.setup();
    await user.click(screen.getByTestId('senterej-restart'));
    expect(screen.queryByTestId('stalemate-notice')).not.toBeInTheDocument();
    expect(screen.getByTestId('senterej-game')).toHaveAttribute('data-phase', 'werera');
    expect(screen.getByTestId('square-e1')).toHaveAccessibleName(/Light negus/);
  });

  it('restarts after ordinary play without retaining selection, capture or move history', async () => {
    renderGame(createGame());
    await move('e2', 'e3');
    const user = userEvent.setup();
    await user.click(screen.getByTestId('senterej-restart'));
    expect(screen.getByTestId('square-e2')).toHaveAccessibleName(/Light medeq/);
    expect(screen.getByTestId('square-e3')).toHaveAccessibleName(/empty/);
    expect(screen.getByTestId('square-e2')).toHaveAttribute('data-selected', 'false');
    expect(screen.getByText('No moves yet. Werera begins with both seats free to mobilise.')).toBeInTheDocument();
  });
});
