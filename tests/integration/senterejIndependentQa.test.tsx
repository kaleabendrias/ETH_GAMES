import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import SenterejGame from '../../src/games/senterej/SenterejGame';
import {
  HABESHA_HISTORY_URL,
  SENTEREJ_PIECES_URL,
  SENTEREJ_RULES_URL,
  WIKIPEDIA_URL,
} from '../../src/games/senterej/constants';
import type { SenterejState } from '../../src/games/senterej/types';
import { QA_KINGS, qaPosition } from '../helpers/senterejQaIndependent';

function renderGame(initialState?: SenterejState, announce?: (message: string) => void) {
  return render(
    <MemoryRouter>
      <SenterejGame
        {...(initialState === undefined ? {} : { initialState })}
        {...(announce === undefined ? {} : { onAnnounce: announce })}
      />
    </MemoryRouter>,
  );
}

async function clickMove(from: string, to: string) {
  const user = userEvent.setup();
  await user.click(screen.getByTestId(`square-${from}`));
  await user.click(screen.getByTestId(`square-${to}`));
  return user;
}

const mateState = () => qaPosition([
  ['c7', 'light', 'negus'], ['a8', 'dark', 'negus'], ['h8', 'dark', 'der'], ['h1', 'light', 'der'],
]);

describe('independent UI QA: setup, disclosures and accessible board', () => {
  it('renders all sourced pieces and one roving board tab stop with descriptive names', () => {
    renderGame();
    const board = screen.getByTestId('senterej-board');
    const squares = within(board).getAllByRole('button');
    expect(squares).toHaveLength(64);
    expect(squares.filter((square) => square.tabIndex === 0)).toHaveLength(1);
    expect(screen.getByTestId('square-e1')).toHaveAccessibleName('e1, Light negus');
    expect(screen.getByTestId('square-d1')).toHaveAccessibleName('d1, Light fers');
    expect(screen.getByTestId('square-d8')).toHaveAccessibleName('d8, Dark negus');
    expect(screen.getByTestId('square-e8')).toHaveAccessibleName('e8, Dark fers');
    expect(screen.getByTestId('square-c1')).toHaveAccessibleName(/Light fil/);
    expect(screen.getByTestId('square-b1')).toHaveAccessibleName(/Light feresenya/);
    expect(screen.getByTestId('square-a1')).toHaveAccessibleName(/Light der/);
    expect(screen.getByTestId('square-a2')).toHaveAccessibleName(/Light medeq/);
    expect(screen.getByTestId('senterej-game')).toHaveAttribute('data-phase', 'werera');
    expect(screen.getByTestId('seat-light')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('seat-dark')).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByRole('group', { name: /Use arrow keys/ })).toBe(board);
    expect(screen.getByTestId('status-bar')).toHaveAttribute('aria-live', 'polite');
  });

  it('presents reconstruction, local digital mapping, uncertainty and external sources honestly', async () => {
    const user = userEvent.setup();
    renderGame();
    expect(screen.getAllByText(/Historical reconstruction/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/not international chess with renamed pieces/i)).toBeVisible();
    expect(screen.getByRole('link', { name: /^Rules source/ })).toHaveAttribute('href', SENTEREJ_RULES_URL);
    expect(screen.getAllByRole('link', { name: /^Piece source/ })[0]).toHaveAttribute('href', SENTEREJ_PIECES_URL);
    expect(screen.getByRole('link', { name: /^Setup and movement source/ })).toHaveAttribute('href', SENTEREJ_PIECES_URL);
    expect(screen.getByRole('link', { name: /^Starting diagram/ })).toHaveAttribute('href', WIKIPEDIA_URL);
    expect(screen.getByRole('link', { name: /^historical account and named variations/ })).toHaveAttribute('href', HABESHA_HISTORY_URL);
    expect(screen.getByRole('link', { name: /full research dossier and acceptance criteria/ })).toHaveAttribute('href', '/research/senterej');
    for (const link of screen.getAllByRole('link').filter((item) => item.getAttribute('target') === '_blank')) {
      expect(link).toHaveAttribute('rel', expect.stringContaining('noopener'));
      expect(link).toHaveAttribute('rel', expect.stringContaining('noreferrer'));
    }

    await user.click(screen.getByText('Digital mapping and unresolved evidence', { exact: true }));
    const details = screen.getByText('Digital mapping and unresolved evidence', { exact: true }).closest('details');
    expect(details).toHaveAttribute('open');
    expect(details).toHaveTextContent(/shared local screen cannot reproduce physical simultaneity/i);
    expect(details).toHaveTextContent(/click order/i);
    expect(details).toHaveTextContent(/No timer, cooldown, move quota or refusal penalty/i);
    expect(details).toHaveTextContent(/only moves of the sole non-pawn supporting piece count/i);
    expect(details).toHaveTextContent(/resets if it is lost/i);
    expect(details).toHaveTextContent(/Mate takes precedence on the seventh move/i);
    expect(details).toHaveTextContent(/unsupported negus/i);
    expect(details).toHaveTextContent(/Unresolved stalemate/i);
    expect(details).toHaveTextContent(/repetition or fifty-move outcomes/i);
    expect(details).toHaveTextContent(/no invented win or automatic draw/i);
  });

  it('provides the international-chess differences without silently importing them', async () => {
    const user = userEvent.setup();
    renderGame();
    await user.click(screen.getByText('Learn the difference from international chess', { exact: true }));
    const table = screen.getByRole('table', { name: /Do not substitute familiar chess rules/i });
    expect(table).toHaveTextContent(/Both sides may move freely in werera until first capture/i);
    expect(table).toHaveTextContent(/One diagonal square/i);
    expect(table).toHaveTextContent(/Two-square diagonal leap/i);
    expect(table).toHaveTextContent(/No double-step or en passant; promotes only to fers/i);
    expect(table).toHaveTextContent(/No castling/i);
    expect(table).toHaveTextContent(/Bare-negus and sole-support seven-move rules/i);
  });

  it('supports keyboard-only play, rank Home/End and non-wrapping edge navigation', async () => {
    const user = userEvent.setup();
    renderGame();
    const e2 = screen.getByTestId('square-e2');
    act(() => e2.focus());
    await user.keyboard('{Enter}');
    expect(e2).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('square-e3')).toHaveAttribute('data-legal', 'true');
    expect(screen.getByTestId('square-e4')).toHaveAttribute('data-legal', 'false');
    await user.keyboard('{ArrowUp}{Enter}');
    expect(screen.getByTestId('square-e3')).toHaveAccessibleName(/Light medeq/);
    expect(screen.getByTestId('square-e2')).toHaveAccessibleName(/empty/);

    act(() => screen.getByTestId('square-a1').focus());
    await user.keyboard('{ArrowLeft}');
    expect(screen.getByTestId('square-a1')).toHaveFocus();
    await user.keyboard('{ArrowDown}');
    expect(screen.getByTestId('square-a1')).toHaveFocus();
    await user.keyboard('{End}');
    expect(screen.getByTestId('square-h1')).toHaveFocus();
    await user.keyboard('{ArrowRight}');
    expect(screen.getByTestId('square-h1')).toHaveFocus();
    await user.keyboard('{Home}');
    expect(screen.getByTestId('square-a1')).toHaveFocus();
    await user.keyboard('{ArrowUp}');
    expect(screen.getByTestId('square-a2')).toHaveFocus();
  });

  it('gives every rendered control a non-empty accessible name and unique id references', () => {
    const { container } = renderGame();
    for (const button of within(container).getAllByRole('button')) {
      expect(button.getAttribute('aria-label') ?? button.textContent?.trim()).not.toBe('');
    }
    const ids = [...container.querySelectorAll('[id]')].map((element) => element.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const element of container.querySelectorAll('[aria-describedby]')) {
      for (const id of element.getAttribute('aria-describedby')?.split(/\s+/) ?? []) {
        expect(container.querySelector(`#${id}`)).not.toBeNull();
      }
    }
  });
});

describe('independent UI QA: moves, errors, transition and rapid interaction', () => {
  it('surfaces invalid double-step feedback and permits a corrective legal move', async () => {
    renderGame();
    const user = await clickMove('e2', 'e4');
    expect(screen.getByTestId('status-bar')).toHaveTextContent(/cannot move from e2 to e4/i);
    expect(screen.getByTestId('square-e2')).toHaveAccessibleName(/Light medeq/);
    expect(screen.getByTestId('square-e4')).toHaveAccessibleName(/empty/);
    expect(screen.getByTestId('move-history')).toHaveTextContent(/No moves yet/i);
    await user.click(screen.getByTestId('square-e3'));
    expect(screen.getByTestId('square-e3')).toHaveAccessibleName(/Light medeq/);
    expect(screen.getByTestId('move-history')).toHaveTextContent('1 move');
  });

  it('surfaces explicit no-castling and no-en-passant explanations through real controls', async () => {
    const castling = qaPosition([
      ['e1', 'light', 'negus'], ['d8', 'dark', 'negus'], ['h1', 'light', 'der'],
    ]);
    const first = renderGame(castling);
    await clickMove('e1', 'g1');
    expect(screen.getByTestId('status-bar')).toHaveTextContent(/Senterej has no castling/i);
    expect(screen.getByTestId('square-e1')).toHaveAccessibleName(/Light negus/);
    first.unmount();

    renderGame(qaPosition([...QA_KINGS, ['e5', 'light', 'medeq'], ['d5', 'dark', 'medeq']]));
    await clickMove('e5', 'd6');
    expect(screen.getByTestId('status-bar')).toHaveTextContent(/Senterej has no en passant/i);
    expect(screen.getByTestId('square-d5')).toHaveAccessibleName(/Dark medeq/);
  });

  it('supports same-side and cross-seat werera moves and records their order', async () => {
    const announce = vi.fn();
    renderGame(undefined, announce);
    await clickMove('e2', 'e3');
    await clickMove('e3', 'e4');
    const user = userEvent.setup();
    await user.click(screen.getByTestId('seat-dark'));
    await clickMove('d7', 'd6');
    await clickMove('d6', 'd5');
    expect(screen.getByTestId('senterej-game')).toHaveAttribute('data-phase', 'werera');
    expect(screen.getByTestId('move-history')).toHaveTextContent('4 moves');
    expect(within(screen.getByTestId('move-history')).getAllByText('Werera', { exact: true })).toHaveLength(4);
    expect(screen.getByTestId('phase-indicator')).toHaveTextContent('Both seats free');
    expect(announce).toHaveBeenCalled();
    expect(announce.mock.lastCall?.[0]).toMatch(/Dark medeq d6 – d5/);
  });

  it('announces first capture, switches to the opponent, and blocks a second simultaneous action', async () => {
    const state = qaPosition([
      ...QA_KINGS, ['e4', 'light', 'medeq'], ['d5', 'dark', 'der'],
      ['a2', 'light', 'medeq'], ['a7', 'dark', 'medeq'],
    ], 'light', 'werera');
    renderGame(state);
    await clickMove('e4', 'd5');
    expect(screen.getByTestId('senterej-game')).toHaveAttribute('data-phase', 'alternating');
    expect(screen.queryByTestId('werera-controls')).not.toBeInTheDocument();
    expect(screen.getByTestId('phase-indicator')).toHaveTextContent('Dark turn');
    expect(screen.getByTestId('status-bar')).toHaveTextContent(/First capture: Light captured der; werera is over and Dark moves first/i);
    expect(screen.getByTestId('move-history')).toHaveTextContent(/first capture: werera ends/i);
    expect(screen.getByTestId('square-d5')).toHaveAccessibleName(/Light medeq/);
    expect(screen.getByText('Light captured')).toHaveTextContent('1');

    const user = userEvent.setup();
    await user.click(screen.getByTestId('square-a2'));
    expect(screen.getByTestId('status-bar')).toHaveTextContent(/wait for your alternating turn/i);
    expect(screen.getByTestId('move-history')).toHaveTextContent('1 move');
    await clickMove('a7', 'a6');
    expect(screen.getByTestId('phase-indicator')).toHaveTextContent('Light turn');
    expect(screen.getByTestId('move-history')).toHaveTextContent('2 moves');
  });

  it('handles a rapid burst without duplicate history or stale-seat moves', () => {
    renderGame();
    fireEvent.click(screen.getByTestId('square-e2'));
    fireEvent.click(screen.getByTestId('square-e3'));
    fireEvent.click(screen.getByTestId('square-e3'));
    expect(screen.getByTestId('move-history')).toHaveTextContent('1 move');
    expect(screen.getByTestId('square-e3')).toHaveAccessibleName(/Light medeq/);

    fireEvent.click(screen.getByTestId('seat-dark'));
    fireEvent.click(screen.getByTestId('seat-light'));
    fireEvent.click(screen.getByTestId('seat-dark'));
    fireEvent.click(screen.getByTestId('square-e7'));
    fireEvent.click(screen.getByTestId('square-e6'));
    fireEvent.click(screen.getByTestId('square-e6'));
    expect(screen.getByTestId('move-history')).toHaveTextContent('2 moves');
    expect(screen.getByTestId('square-e6')).toHaveAccessibleName(/Dark medeq/);
    expect(screen.getByTestId('square-e3')).toHaveAccessibleName(/Light medeq/);
    expect(screen.getByTestId('senterej-game')).toHaveAttribute('data-phase', 'werera');
  });

  it('resets all state after rapid input and repeated restart activation', async () => {
    const user = userEvent.setup();
    renderGame();
    fireEvent.click(screen.getByTestId('square-e2'));
    fireEvent.click(screen.getByTestId('square-e3'));
    await user.click(screen.getByTestId('senterej-restart'));
    await user.click(screen.getByTestId('senterej-restart'));
    expect(screen.getByTestId('square-e2')).toHaveAccessibleName(/Light medeq/);
    expect(screen.getByTestId('square-e3')).toHaveAccessibleName(/empty/);
    expect(screen.getByTestId('square-e3')).toHaveAttribute('data-selected', 'false');
    expect(screen.getByTestId('move-history')).toHaveTextContent(/No moves yet/i);
    expect(screen.getByTestId('seat-light')).toHaveAttribute('aria-pressed', 'true');
  });
});

describe('independent UI QA: promotion and every terminal presentation', () => {
  it('offers only fers, supports cancellation, and commits one promotion in history', async () => {
    const state = qaPosition([...QA_KINGS, ['a7', 'light', 'medeq']]);
    const snapshot = JSON.stringify(state);
    renderGame(state);
    await clickMove('a7', 'a8');
    const dialog = screen.getByRole('dialog', { name: /Promote medeq on a8/i });
    expect(dialog).toHaveTextContent(/Fers is the only choice/i);
    expect(within(dialog).getAllByRole('button')).toHaveLength(2);
    expect(within(dialog).getByRole('button', { name: 'Promote to fers' })).toHaveFocus();
    expect(screen.getByTestId('square-a7')).toHaveAccessibleName(/Light medeq/);
    expect(JSON.stringify(state)).toBe(snapshot);

    const user = userEvent.setup();
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByTestId('square-a7')).toHaveAccessibleName(/Light medeq/);
    expect(screen.getByTestId('move-history')).toHaveTextContent(/No moves yet/i);
    await clickMove('a7', 'a8');
    await user.click(screen.getByTestId('promote-fers'));
    expect(screen.getByTestId('square-a8')).toHaveAccessibleName(/Light fers/);
    expect(screen.getByTestId('move-history')).toHaveTextContent('1 move');
    expect(screen.getByTestId('move-history')).toHaveTextContent(/a7 – a8 = fers/);
    expect(JSON.stringify(state)).toBe(snapshot);
  });

  it('restores logical keyboard focus to the medeq when promotion is cancelled', async () => {
    renderGame(qaPosition([...QA_KINGS, ['a7', 'light', 'medeq']]));
    const user = userEvent.setup();
    act(() => screen.getByTestId('square-a7').focus());
    await user.keyboard('{Enter}{ArrowUp}{Enter}');
    expect(screen.getByTestId('promote-fers')).toHaveFocus();
    await user.keyboard('{Tab}');
    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(screen.queryByTestId('promotion-dialog')).not.toBeInTheDocument();
    expect(screen.getByTestId('square-a7')).toHaveFocus();
  });

  it('clears a pending promotion on restart without changing the supplied initial object', async () => {
    const state = qaPosition([...QA_KINGS, ['a7', 'light', 'medeq']]);
    const snapshot = JSON.stringify(state);
    renderGame(state);
    await clickMove('a7', 'a8');
    const user = userEvent.setup();
    await user.click(screen.getByTestId('senterej-restart'));
    expect(screen.queryByTestId('promotion-dialog')).not.toBeInTheDocument();
    expect(screen.getByTestId('square-a7')).toHaveAccessibleName(/Dark medeq/);
    expect(screen.getByTestId('square-a2')).toHaveAccessibleName(/Light medeq/);
    expect(screen.getByTestId('move-history')).toHaveTextContent(/No moves yet/i);
    expect(JSON.stringify(state)).toBe(snapshot);
  });

  it('claims a bare-negus draw and replays into a clean game', async () => {
    const state = qaPosition([
      ['e1', 'light', 'negus'], ['a1', 'light', 'der'], ['d8', 'dark', 'negus'], ['a7', 'dark', 'medeq'],
    ]);
    renderGame(state);
    expect(screen.getByTestId('claim-bare-dark')).toBeEnabled();
    expect(screen.getByTestId('claim-bare-light')).toBeDisabled();
    expect(screen.getByTestId('claim-seven-dark')).toBeDisabled();
    const user = userEvent.setup();
    await user.click(screen.getByTestId('claim-bare-dark'));
    expect(screen.getByTestId('result-panel')).toHaveTextContent('Draw · bare negus');
    expect(screen.getByTestId('result-panel')).toHaveTextContent(/claimed the draw/i);
    expect(screen.getByTestId('square-a1')).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Replay senterej' }));
    expect(screen.queryByTestId('result-panel')).not.toBeInTheDocument();
    expect(screen.getByTestId('senterej-game')).toHaveAttribute('data-phase', 'werera');
    expect(screen.getByTestId('square-e2')).toHaveAccessibleName(/Light medeq/);
    expect(screen.getByTestId('move-history')).toHaveTextContent(/No moves yet/i);
  });

  it('presents an unsupported-negus mating position as a draw', async () => {
    renderGame(qaPosition([
      ['c7', 'light', 'negus'], ['a8', 'dark', 'negus'], ['h1', 'light', 'der'],
    ]));
    await clickMove('h1', 'a1');
    expect(screen.getByTestId('result-panel')).toHaveTextContent('Draw · bare negus');
    expect(screen.getByTestId('result-panel')).toHaveTextContent(/unsupported negus cannot be mated/i);
    expect(screen.queryByText(/wins by checkmate/i)).not.toBeInTheDocument();
  });

  it('presents supported checkmate as a win and disables further board actions', async () => {
    renderGame(mateState());
    await clickMove('h1', 'a1');
    expect(screen.getByTestId('result-panel')).toHaveTextContent('Light wins by checkmate');
    expect(screen.getByTestId('result-panel')).toHaveTextContent(/1 moves recorded/i);
    expect(screen.getByTestId('square-a1')).toBeDisabled();
    expect(screen.getByTestId('claim-bare-dark')).toBeDisabled();
    expect(screen.getByTestId('claim-seven-light')).toBeDisabled();
  });

  it('presents an automatic seven-move draw after the seventh sole-support move', async () => {
    const base = qaPosition([
      ['e1', 'light', 'negus'], ['a1', 'light', 'der'], ['d8', 'dark', 'negus'], ['h8', 'dark', 'der'],
    ]);
    renderGame({
      ...base,
      sevenMove: { light: { pieceId: 'qa-light-der-a1', pieceKind: 'der', moves: 6 }, dark: null },
    });
    expect(screen.getByTestId('endgame-light')).toHaveTextContent('der count: 6 / 7');
    expect(screen.getByTestId('claim-seven-light')).toBeDisabled();
    await clickMove('a1', 'a2');
    expect(screen.getByTestId('result-panel')).toHaveTextContent('Draw · seven-move rule');
    expect(screen.getByTestId('result-panel')).toHaveTextContent(/completed 7 moves without mate/i);
    expect(screen.getByTestId('endgame-light')).toHaveTextContent('der count: 7 / 7');
  });

  it('labels unresolved stalemate without fabricating a result and restarts cleanly', async () => {
    const state = qaPosition([
      ['c7', 'light', 'negus'], ['b6', 'light', 'fers'], ['h6', 'light', 'der'],
      ['a8', 'dark', 'negus'], ['h7', 'dark', 'medeq'],
    ], 'dark');
    renderGame(state);
    expect(screen.getByTestId('stalemate-notice')).toHaveTextContent(/outcome unresolved in the evidence/i);
    expect(screen.getByTestId('stalemate-notice')).toHaveTextContent(/not declared a win or automatic draw/i);
    expect(screen.queryByTestId('result-panel')).not.toBeInTheDocument();
    expect(screen.getByTestId('status-bar')).toHaveTextContent(/sources consulted do not settle this outcome/i);
    const user = userEvent.setup();
    await user.click(screen.getByTestId('senterej-restart'));
    expect(screen.queryByTestId('stalemate-notice')).not.toBeInTheDocument();
    expect(screen.getByTestId('senterej-game')).toHaveAttribute('data-phase', 'werera');
  });
});
