import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import SenterejGame from '../../src/games/senterej/SenterejGame';
import type { SenterejState } from '../../src/games/senterej/types';
import { qaPosition } from '../helpers/senterejQaIndependent';

function renderGame(initialState?: SenterejState) {
  return render(
    <MemoryRouter>
      <SenterejGame {...(initialState === undefined ? {} : { initialState })} />
    </MemoryRouter>,
  );
}

async function move(from: string, to: string) {
  const user = userEvent.setup();
  await user.click(screen.getByTestId(`square-${from}`));
  await user.click(screen.getByTestId(`square-${to}`));
}

describe('independent retraction UI QA: both seats, focus and rapid restart', () => {
  it('retracts and substitutes through real controls for both seats without crossing histories', async () => {
    renderGame();
    const user = userEvent.setup();
    const retract = screen.getByTestId('retract-werera');
    expect(retract).toBeDisabled();

    await move('e2', 'e3');
    await user.click(screen.getByTestId('seat-dark'));
    await move('d7', 'd6');
    await user.click(screen.getByTestId('seat-light'));
    await user.click(retract);

    expect(screen.getByTestId('square-e2')).toHaveAccessibleName(/Light medeq/);
    expect(screen.getByTestId('square-e3')).toHaveAccessibleName(/empty/);
    expect(screen.getByTestId('square-d6')).toHaveAccessibleName(/Dark medeq/);
    expect(screen.getByTestId('square-e2')).toHaveFocus();
    expect(screen.getByTestId('square-e2')).toHaveAttribute('tabindex', '0');
    expect(screen.getByTestId('move-history')).toHaveTextContent('1 move');
    expect(screen.getByTestId('move-history')).toHaveTextContent(/Dark medeq d7 – d6/);
    expect(screen.getByTestId('move-history')).not.toHaveTextContent(/Light medeq e2 – e3/);

    await move('g1', 'f3');
    await user.click(screen.getByTestId('seat-dark'));
    await user.click(retract);
    expect(screen.getByTestId('square-d7')).toHaveAccessibleName(/Dark medeq/);
    expect(screen.getByTestId('square-d6')).toHaveAccessibleName(/empty/);
    expect(screen.getByTestId('square-f3')).toHaveAccessibleName(/Light feresenya/);
    await move('g8', 'f6');

    expect(screen.getByTestId('square-f6')).toHaveAccessibleName(/Dark feresenya/);
    expect(screen.getByTestId('move-history')).toHaveTextContent('2 moves');
    expect(screen.getByTestId('move-history')).toHaveTextContent(/Light feresenya g1 – f3/);
    expect(screen.getByTestId('move-history')).toHaveTextContent(/Dark feresenya g8 – f6/);
    expect(screen.getByTestId('senterej-game')).toHaveAttribute('data-phase', 'werera');
  });

  it('makes repeated retraction idempotent at the boundary and fully resets rapid input', () => {
    renderGame();
    fireEvent.click(screen.getByTestId('square-e2'));
    fireEvent.click(screen.getByTestId('square-e3'));
    fireEvent.click(screen.getByTestId('seat-dark'));
    fireEvent.click(screen.getByTestId('square-d7'));
    fireEvent.click(screen.getByTestId('square-d6'));
    fireEvent.click(screen.getByTestId('seat-light'));

    const retract = screen.getByTestId('retract-werera');
    fireEvent.click(retract);
    fireEvent.click(retract);
    fireEvent.click(retract);
    expect(screen.getByTestId('square-e2')).toHaveAccessibleName(/Light medeq/);
    expect(screen.getByTestId('square-e3')).toHaveAccessibleName(/empty/);
    expect(screen.getByTestId('square-d6')).toHaveAccessibleName(/Dark medeq/);
    expect(screen.getByTestId('move-history')).toHaveTextContent('1 move');
    expect(retract).toBeDisabled();

    fireEvent.click(screen.getByTestId('square-g1'));
    fireEvent.click(screen.getByTestId('square-f3'));
    fireEvent.click(screen.getByTestId('senterej-restart'));
    fireEvent.click(screen.getByTestId('senterej-restart'));
    fireEvent.click(retract);
    expect(screen.getByTestId('square-e2')).toHaveAccessibleName(/Light medeq/);
    expect(screen.getByTestId('square-g1')).toHaveAccessibleName(/Light feresenya/);
    expect(screen.getByTestId('square-d7')).toHaveAccessibleName(/Dark medeq/);
    expect(screen.getByTestId('square-f3')).toHaveAccessibleName(/empty/);
    expect(screen.getByTestId('move-history')).toHaveTextContent(/No moves yet/);
    expect(screen.getByTestId('seat-light')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('senterej-game')).toHaveAttribute('data-phase', 'werera');
  });

  it('handles pending promotion, post-promotion retraction and restart without stale dialog state', async () => {
    renderGame(qaPosition([
      ['e1', 'light', 'negus'], ['d8', 'dark', 'negus'], ['a7', 'light', 'medeq'],
    ], 'light', 'werera'));
    const user = userEvent.setup();
    await move('a7', 'a8');
    expect(screen.getByTestId('promotion-dialog')).toBeVisible();
    expect(screen.getByTestId('retract-werera')).toBeDisabled();
    expect(screen.getByTestId('move-history')).toHaveTextContent(/No moves yet/);

    await user.click(screen.getByTestId('promote-fers'));
    expect(screen.getByTestId('square-a8')).toHaveAccessibleName(/Light fers/);
    expect(screen.getByTestId('square-a8')).toHaveFocus();
    await user.click(screen.getByTestId('retract-werera'));
    expect(screen.queryByTestId('promotion-dialog')).not.toBeInTheDocument();
    expect(screen.getByTestId('square-a7')).toHaveAccessibleName(/Light medeq/);
    expect(screen.getByTestId('square-a8')).toHaveAccessibleName(/empty/);
    expect(screen.getByTestId('square-a7')).toHaveFocus();
    expect(screen.getByTestId('move-history')).toHaveTextContent(/No moves yet/);

    await move('a7', 'a8');
    await user.click(screen.getByTestId('senterej-restart'));
    expect(screen.queryByTestId('promotion-dialog')).not.toBeInTheDocument();
    expect(screen.getByTestId('square-a7')).toHaveAccessibleName(/Dark medeq/);
    expect(screen.getByTestId('square-a2')).toHaveAccessibleName(/Light medeq/);
    expect(screen.getByTestId('retract-werera')).toBeDisabled();
  });

  it('shows non-capturer-first as a visible local convention, not sourced fact', async () => {
    const user = userEvent.setup();
    renderGame();
    const convention = screen.getByText(/Local deterministic choice—not settled sourced fact/i).closest('li');
    expect(convention).not.toBeNull();
    expect(convention).toBeVisible();
    expect(convention).toHaveTextContent(/non-capturer takes the first ordinary alternating turn/i);
    expect(convention).toHaveTextContent(/sources establish that alternation starts after first capture, but do not settle which player moves first/i);

    await user.click(screen.getByText('Digital mapping and unresolved evidence', { exact: true }));
    const details = screen.getByText('Digital mapping and unresolved evidence', { exact: true }).closest('details');
    expect(details).toBeVisible();
    expect(details).toHaveTextContent(/First alternating player: non-capturer-first is a local deterministic digital convention, not a settled sourced rule/i);
  });
});

describe('independent retraction UI QA: replay dependencies remain atomic', () => {
  it('does not let retraction convert a later displayed non-capture into first capture', async () => {
    renderGame(qaPosition([
      ['e4', 'light', 'negus'], ['d8', 'dark', 'negus'],
      ['a1', 'light', 'der'], ['h1', 'dark', 'der'],
    ], 'light', 'werera'));
    const user = userEvent.setup();
    await move('a1', 'a2');
    await user.click(screen.getByTestId('seat-dark'));
    await move('h1', 'a1');
    expect(screen.getByTestId('move-history')).toHaveTextContent('2 moves');
    expect(screen.getByTestId('move-history')).not.toHaveTextContent(/first capture/i);
    expect(screen.getByTestId('square-a2')).toHaveAccessibleName(/Light der/);
    expect(screen.getByTestId('square-a1')).toHaveAccessibleName(/Dark der/);

    await user.click(screen.getByTestId('seat-light'));
    await user.click(screen.getByTestId('retract-werera'));

    // Retraction must reject the changed capture dependency atomically. It may
    // not erase Light's a1-a2 action by capturing the restored der in replay.
    expect(screen.getByTestId('status-bar')).toHaveTextContent(/makes the later Dark action h1–a1 illegal|retract.*first|retraction.*blocked/i);
    expect(screen.getByTestId('senterej-game')).toHaveAttribute('data-phase', 'werera');
    expect(screen.getByTestId('square-a2')).toHaveAccessibleName(/Light der/);
    expect(screen.getByTestId('square-a1')).toHaveAccessibleName(/Dark der/);
    expect(screen.getByTestId('move-history')).toHaveTextContent('2 moves');
    expect(screen.getByTestId('move-history')).not.toHaveTextContent(/first capture/i);
  });
});
