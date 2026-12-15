import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import SenterejGame from '../../src/games/senterej/SenterejGame';
import type { Player, SquareName } from '../../src/games/senterej/types';
import { qaPosition, type QaFixturePiece } from '../helpers/senterejQaIndependent';

interface UiReplayScenario {
  readonly label: string;
  readonly entries: readonly QaFixturePiece[];
  readonly retracting: Player;
  readonly targetFrom: SquareName;
  readonly targetTo: SquareName;
  readonly replayPlayer: Player;
  readonly replayFrom: SquareName;
  readonly replayTo: SquareName;
}

const DER_UI_SCENARIOS: readonly UiReplayScenario[] = [
  {
    label: 'exact Light der scenario',
    entries: [
      ['e4', 'light', 'negus'], ['d8', 'dark', 'negus'],
      ['a1', 'light', 'der'], ['h1', 'dark', 'der'],
    ],
    retracting: 'light', targetFrom: 'a1', targetTo: 'a2',
    replayPlayer: 'dark', replayFrom: 'h1', replayTo: 'a1',
  },
  {
    label: 'symmetric Dark der scenario',
    entries: [
      ['d5', 'dark', 'negus'], ['e1', 'light', 'negus'],
      ['h8', 'dark', 'der'], ['a8', 'light', 'der'],
    ],
    retracting: 'dark', targetFrom: 'h8', targetTo: 'h7',
    replayPlayer: 'light', replayFrom: 'a8', replayTo: 'h8',
  },
] as const;

const TERMINAL_UI_SCENARIOS: readonly UiReplayScenario[] = [
  {
    label: 'Light terminal capture-replay hazard',
    entries: [
      ['c7', 'light', 'negus'], ['a8', 'dark', 'negus'],
      ['h8', 'dark', 'der'], ['a1', 'dark', 'der'], ['h1', 'light', 'der'],
    ],
    retracting: 'dark', targetFrom: 'a1', targetTo: 'a2',
    replayPlayer: 'light', replayFrom: 'h1', replayTo: 'a1',
  },
  {
    label: 'symmetric Dark terminal capture-replay hazard',
    entries: [
      ['f2', 'dark', 'negus'], ['h1', 'light', 'negus'],
      ['a1', 'light', 'der'], ['h8', 'light', 'der'], ['a8', 'dark', 'der'],
    ],
    retracting: 'light', targetFrom: 'h8', targetTo: 'h7',
    replayPlayer: 'dark', replayFrom: 'a8', replayTo: 'h8',
  },
] as const;

function boardLabels(): Array<string | null> {
  return [...screen.getByTestId('senterej-board').querySelectorAll('button')]
    .map((button) => button.getAttribute('aria-label'));
}

async function move(user: ReturnType<typeof userEvent.setup>, from: SquareName, to: SquareName): Promise<void> {
  await user.click(screen.getByTestId(`square-${from}`));
  await user.click(screen.getByTestId(`square-${to}`));
}

async function exerciseAtomicUiRejection(scenario: UiReplayScenario): Promise<void> {
  const announce = vi.fn();
  const { container } = render(
    <MemoryRouter>
      <SenterejGame
        initialState={qaPosition(scenario.entries, scenario.retracting, 'werera')}
        onAnnounce={announce}
      />
    </MemoryRouter>,
  );
  const user = userEvent.setup();
  // Every werera position starts the shared board with Light selected; choose
  // the fixture's retracting seat explicitly before attempting its first move.
  await user.click(screen.getByTestId(`seat-${scenario.retracting}`));
  await move(user, scenario.targetFrom, scenario.targetTo);
  await user.click(screen.getByTestId(`seat-${scenario.replayPlayer}`));
  await move(user, scenario.replayFrom, scenario.replayTo);
  await user.click(screen.getByTestId(`seat-${scenario.retracting}`));

  const history = screen.getByTestId('move-history');
  const captured = container.querySelector('.senterej-captured');
  expect(captured).not.toBeNull();
  const boardBefore = boardLabels();
  const historyBefore = history.textContent;
  const capturedBefore = captured?.textContent;
  expect(history).toHaveTextContent('2 moves');
  expect(history).not.toHaveTextContent(/first capture/i);
  expect(screen.queryByTestId('result-panel')).not.toBeInTheDocument();

  const retract = screen.getByTestId('retract-werera');
  await user.click(retract);
  // Repeated activation cannot chip away at a rejected rebuild or leak a later
  // success message from a stale state/ref update.
  fireEvent.click(retract);
  fireEvent.click(retract);
  fireEvent.click(retract);

  expect(boardLabels()).toEqual(boardBefore);
  expect(history.textContent).toBe(historyBefore);
  expect(captured?.textContent).toBe(capturedBefore);
  expect(history).toHaveTextContent('2 moves');
  expect(history).not.toHaveTextContent(/first capture|captured/i);
  expect(captured).toHaveTextContent('Light captured 0');
  expect(captured).toHaveTextContent('Dark captured 0');
  expect(screen.getByTestId('senterej-game')).toHaveAttribute('data-phase', 'werera');
  expect(screen.getByTestId('phase-indicator')).toHaveTextContent('Both seats free');
  expect(screen.getByTestId('werera-controls')).toBeVisible();
  expect(screen.queryByTestId('result-panel')).not.toBeInTheDocument();

  const status = screen.getByTestId('status-bar');
  expect(status).toHaveTextContent(/Werera mobilisation: both sides may move/i);
  expect(status).toHaveTextContent(new RegExp(
    `later ${scenario.replayPlayer} action ${scenario.replayFrom}–${scenario.replayTo} illegal`,
    'i',
  ));
  expect(status).toHaveTextContent(/no state was changed/i);
  expect(status).not.toHaveTextContent(/Werera continues; choose a substitute move/i);
  expect(status).not.toHaveTextContent(/Werera ended at the first capture/i);
  expect(status).not.toHaveTextContent(/First capture: .* captured/i);
  expect(announce).toHaveBeenLastCalledWith(expect.stringMatching(/no state was changed/i));
  expect(announce).not.toHaveBeenCalledWith(expect.stringMatching(/Werera continues; choose a substitute move/i));
}

describe('independent UI QA cycle 3: D5 atomic and symmetric closure', () => {
  it.each(DER_UI_SCENARIOS)('$label preserves every displayed record and captured panel', async (scenario) => {
    await exerciseAtomicUiRejection(scenario);
  });

  it.each(TERMINAL_UI_SCENARIOS)('$label cannot expose a result or contradictory status', async (scenario) => {
    await exerciseAtomicUiRejection(scenario);
  });
});
