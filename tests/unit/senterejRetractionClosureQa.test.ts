import { describe, expect, it } from 'vitest';
import {
  makeMove,
  retractWereraMove,
} from '../../src/games/senterej/engine';
import type {
  Player,
  SenterejState,
  SquareName,
} from '../../src/games/senterej/types';
import {
  qaPosition,
  type QaFixturePiece,
} from '../helpers/senterejQaIndependent';

interface ReplayScenario {
  readonly label: string;
  readonly entries: readonly QaFixturePiece[];
  readonly retracting: Player;
  readonly targetFrom: SquareName;
  readonly targetTo: SquareName;
  readonly replayPlayer: Player;
  readonly replayFrom: SquareName;
  readonly replayTo: SquareName;
  readonly expectedWinner?: Player;
}

const DER_SCENARIOS: readonly ReplayScenario[] = [
  {
    label: 'exact cycle-2 Light der retraction',
    entries: [
      ['e4', 'light', 'negus'],
      ['d8', 'dark', 'negus'],
      ['a1', 'light', 'der'],
      ['h1', 'dark', 'der'],
    ],
    retracting: 'light',
    targetFrom: 'a1',
    targetTo: 'a2',
    replayPlayer: 'dark',
    replayFrom: 'h1',
    replayTo: 'a1',
  },
  {
    label: '180-degree symmetric Dark der retraction',
    entries: [
      ['d5', 'dark', 'negus'],
      ['e1', 'light', 'negus'],
      ['h8', 'dark', 'der'],
      ['a8', 'light', 'der'],
    ],
    retracting: 'dark',
    targetFrom: 'h8',
    targetTo: 'h7',
    replayPlayer: 'light',
    replayFrom: 'a8',
    replayTo: 'h8',
  },
] as const;

const TERMINAL_SCENARIOS: readonly ReplayScenario[] = [
  {
    label: 'Light capture-replay would checkmate Dark',
    entries: [
      ['c7', 'light', 'negus'],
      ['a8', 'dark', 'negus'],
      ['h8', 'dark', 'der'],
      ['a1', 'dark', 'der'],
      ['h1', 'light', 'der'],
    ],
    retracting: 'dark',
    targetFrom: 'a1',
    targetTo: 'a2',
    replayPlayer: 'light',
    replayFrom: 'h1',
    replayTo: 'a1',
    expectedWinner: 'light',
  },
  {
    label: '180-degree symmetric Dark capture-replay would checkmate Light',
    entries: [
      ['f2', 'dark', 'negus'],
      ['h1', 'light', 'negus'],
      ['a1', 'light', 'der'],
      ['h8', 'light', 'der'],
      ['a8', 'dark', 'der'],
    ],
    retracting: 'light',
    targetFrom: 'h8',
    targetTo: 'h7',
    replayPlayer: 'dark',
    replayFrom: 'a8',
    replayTo: 'h8',
    expectedWinner: 'dark',
  },
] as const;

function successfulMove(
  state: SenterejState,
  player: Player,
  from: SquareName,
  to: SquareName,
): SenterejState {
  const result = makeMove(state, player, from, to);
  if (!result.ok) {
    throw new Error(`Closure fixture ${player} ${from}-${to} failed: ${result.error.code} ${result.error.message}`);
  }
  return result.state;
}

function deepFreeze<T>(value: T): T {
  if (value !== null && typeof value === 'object' && !Object.isFrozen(value)) {
    for (const child of Object.values(value)) deepFreeze(child);
    Object.freeze(value);
  }
  return value;
}

function expectAtomicRejection(state: SenterejState, scenario: ReplayScenario): void {
  const byteSnapshot = JSON.stringify(state);
  const semanticSnapshot = structuredClone(state);
  const boardReference = state.board;
  const historyReference = state.history;
  const recordReferences = [...state.history];
  const capturedByReference = state.capturedBy;
  const lightCapturedReference = state.capturedBy.light;
  const darkCapturedReference = state.capturedBy.dark;
  const lastMoveReference = state.lastMove;

  // A failed rebuild must not even temporarily write into caller-owned data.
  deepFreeze(state);
  const result = retractWereraMove(state, scenario.retracting);

  expect(result).toMatchObject({
    ok: false,
    error: {
      code: 'retraction-blocked',
      message: expect.stringMatching(/no state was changed/i),
    },
  });
  expect(result).not.toHaveProperty('state');
  expect(result).not.toHaveProperty('retracted');

  // JSON bytes and every parsed state/history field must be exactly unchanged.
  expect(Buffer.from(JSON.stringify(state)).equals(Buffer.from(byteSnapshot))).toBe(true);
  expect(state).toEqual(semanticSnapshot);
  expect(state.board).toBe(boardReference);
  expect(state.history).toBe(historyReference);
  expect(state.history).toHaveLength(recordReferences.length);
  state.history.forEach((record, index) => expect(record).toBe(recordReferences[index]));
  expect(state.capturedBy).toBe(capturedByReference);
  expect(state.capturedBy.light).toBe(lightCapturedReference);
  expect(state.capturedBy.dark).toBe(darkCapturedReference);
  expect(state.lastMove).toBe(lastMoveReference);
  expect(state.phase).toBe('werera');
  expect(state.currentPlayer).toBeNull();
  expect(state.firstCapture).toBeNull();
  expect(state.result).toBeNull();
  expect(state.capturedBy).toEqual({ light: [], dark: [] });
  expect(state.history.every((record) => record.captured === null && record.phase === 'werera')).toBe(true);
}

function buildRecordedNonCaptures(scenario: ReplayScenario): {
  readonly initial: SenterejState;
  readonly dependent: SenterejState;
} {
  const initial = qaPosition(scenario.entries, scenario.retracting, 'werera');
  const cleared = successfulMove(
    initial,
    scenario.retracting,
    scenario.targetFrom,
    scenario.targetTo,
  );
  const dependent = successfulMove(
    cleared,
    scenario.replayPlayer,
    scenario.replayFrom,
    scenario.replayTo,
  );
  expect(dependent.history).toHaveLength(2);
  expect(dependent.history.every((record) => record.captured === null && record.phase === 'werera')).toBe(true);
  expect(dependent).toMatchObject({
    phase: 'werera',
    currentPlayer: null,
    firstCapture: null,
    result: null,
    capturedBy: { light: [], dark: [] },
  });
  return { initial, dependent };
}

describe('independent QA cycle 3: D5 changed-capture replay closure', () => {
  it.each(DER_SCENARIOS)('$label is blocked with byte-equivalent state and history', (scenario) => {
    const { initial, dependent } = buildRecordedNonCaptures(scenario);

    // Independent counterfactual: with the retracted der restored, the exact
    // suffix really would change meaning and invent the first capture.
    const unsafeReplay = makeMove(
      initial,
      scenario.replayPlayer,
      scenario.replayFrom,
      scenario.replayTo,
    );
    expect(unsafeReplay).toMatchObject({
      ok: true,
      move: { captured: { kind: 'der' }, phase: 'werera' },
      state: {
        phase: 'alternating',
        currentPlayer: scenario.retracting,
        firstCapture: { by: scenario.replayPlayer },
        result: null,
      },
    });

    expectAtomicRejection(dependent, scenario);
  });

  it.each(TERMINAL_SCENARIOS)('$label cannot fabricate a terminal result', (scenario) => {
    const { initial, dependent } = buildRecordedNonCaptures(scenario);

    // The original suffix is non-terminal because the moved der blocks the
    // mating line. Retracting it removes that blocker and restores a victim at
    // the suffix destination; this direct replay proves the terminal hazard.
    const unsafeReplay = makeMove(
      initial,
      scenario.replayPlayer,
      scenario.replayFrom,
      scenario.replayTo,
    );
    expect(unsafeReplay).toMatchObject({
      ok: true,
      move: { captured: { kind: 'der' } },
      state: {
        phase: 'finished',
        firstCapture: { by: scenario.replayPlayer },
        result: {
          outcome: 'win',
          winner: scenario.expectedWinner,
          reason: 'checkmate',
        },
      },
    });
    if (unsafeReplay.ok) {
      expect(unsafeReplay.state.capturedBy[scenario.replayPlayer]).toHaveLength(1);
      expect(unsafeReplay.move.notation).toMatch(/#/);
    }

    expectAtomicRejection(dependent, scenario);
  });
});
