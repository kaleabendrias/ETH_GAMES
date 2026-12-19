import { describe, expect, it } from 'vitest';
import {
  MAX_RELAY_STEPS,
  PIT_COUNT,
  nextPit,
  oppositePit,
  playerRow,
  rowOwner,
  seedTotal,
} from '../../src/games/lamlameta/board';
import { createGame, legalPits, sow } from '../../src/games/lamlameta/engine';
import type {
  LamlametaState,
  Player,
  RuleResult,
  RuleSuccess,
} from '../../src/games/lamlameta/types';
import {
  completedMove,
  oracleSow,
  qaRandom,
} from '../helpers/lamlametaIndependentOracle';

function blankBoard(): number[] {
  return Array<number>(24).fill(0);
}

function fixture(
  pits: readonly number[],
  overrides: Partial<LamlametaState> = {},
): LamlametaState {
  return { ...createGame(), turn: 2, pits: [...pits], ...overrides };
}

function success(result: RuleResult): RuleSuccess {
  if (!result.ok) throw new Error(`Expected success, received ${result.error.code}.`);
  return result;
}

function deepFreeze<T>(value: T): T {
  if (value !== null && typeof value === 'object' && !Object.isFrozen(value)) {
    for (const child of Object.values(value)) deepFreeze(child);
    Object.freeze(value);
  }
  return value;
}

function accounted(state: LamlametaState): number {
  return seedTotal(state.pits) + state.captured[0] + state.captured[1];
}

function expectAgainstOracle(state: LamlametaState, source: number): void {
  const expected = oracleSow(state, source);
  const actual = sow(state, source);

  if (expected.kind === 'relay-safeguard') {
    expect(actual).toMatchObject({ ok: false, error: { code: 'non-terminating-relay' } });
    return;
  }

  expect(actual.ok).toBe(true);
  if (!actual.ok) return;
  expect(actual.state.pits).toEqual(expected.pits);
  expect(actual.state.captured).toEqual(expected.captured);
  expect(actual.state.currentPlayer).toBe(expected.currentPlayer);
  expect(actual.state.turn).toBe(expected.turn);
  expect(actual.state.phase).toBe(expected.phase);
  expect(actual.state.result).toBe(expected.result);
  expect(actual.state.lastMove?.source).toBe(expected.source);
  expect(actual.state.lastMove?.opening).toBe(expected.opening);
  expect(actual.state.lastMove?.path.map((step) => step.pit)).toEqual(expected.path);
  expect(actual.state.lastMove?.path.map((step) => step.resultingCount)).toEqual(expected.pathCounts);
  expect(actual.state.lastMove?.skipped.map((step) => step.pit)).toEqual(expected.skipped);
  expect(actual.state.lastMove?.relays.map(({ pit, seeds }) => ({ pit, seeds }))).toEqual(expected.relays);
  expect(actual.state.lastMove?.endPit).toBe(expected.endPit);
  expect(actual.state.lastMove?.capture).toEqual(expected.capture);
  expect(actual.state.lastMove?.sweep).toEqual(expected.sweep);
}

describe('independent Lamlameta QA: equipment, circuit and legal sources', () => {
  it('creates exactly two rows of twelve with two seeds per pit and zero scores', () => {
    const initial = createGame();
    expect(initial.pits).toHaveLength(24);
    expect(initial.pits.slice(0, 12)).toEqual(Array(12).fill(2));
    expect(initial.pits.slice(12)).toEqual(Array(12).fill(2));
    expect(seedTotal(initial.pits)).toBe(48);
    expect(initial.captured).toEqual([0, 0]);
    expect(initial.currentPlayer).toBe(0);
    expect(initial.turn).toBe(1);
    expect(initial.phase).toBe('playing');
    expect(initial.result).toBeNull();
    expect(legalPits(initial)).toEqual(Array.from({ length: 12 }, (_, index) => index));
  });

  it('uses one 24-pit anticlockwise circuit and opposing rows at both wrap boundaries', () => {
    expect(playerRow(0)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
    expect(playerRow(1)).toEqual([12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23]);
    expect(nextPit(11)).toBe(12);
    expect(nextPit(23)).toBe(0);
    for (let pit = 0; pit < 24; pit += 1) {
      expect(nextPit(pit)).toBe((pit + 1) % 24);
      expect(rowOwner(pit)).toBe(pit < 12 ? 0 : 1);
      expect(oppositePit(pit)).toBe(23 - pit);
      expect(rowOwner(oppositePit(pit))).not.toBe(rowOwner(pit));
      expect(oppositePit(oppositePit(pit))).toBe(pit);
    }
  });

  it.each([-1, 24, 25, 1.5, Number.NaN, Number.POSITIVE_INFINITY])(
    'rejects invalid source %s without changing any state',
    (source) => {
      const initial = deepFreeze(createGame());
      const snapshot = structuredClone(initial);
      expect(sow(initial, source)).toMatchObject({ ok: false, error: { code: 'invalid-pit' } });
      expect(initial).toEqual(snapshot);
    },
  );

  it('rejects opponent and empty sources and never advances the turn', () => {
    const pits = blankBoard();
    pits[0] = 1;
    pits[2] = 0;
    pits[12] = 1;
    const initial = deepFreeze(fixture(pits, { captured: [3, 4], turn: 9 }));
    const snapshot = structuredClone(initial);
    expect(sow(initial, 12)).toMatchObject({ ok: false, error: { code: 'opponent-pit' } });
    expect(sow(initial, 2)).toMatchObject({ ok: false, error: { code: 'empty-pit' } });
    expect(initial).toEqual(snapshot);
  });

  it('rejects every source after the finished phase and exposes no legal moves', () => {
    const initial = deepFreeze(fixture(createGame().pits, {
      phase: 'finished',
      result: 'draw',
      captured: [24, 24],
    }));
    const snapshot = structuredClone(initial);
    expect(legalPits(initial)).toEqual([]);
    expect(sow(initial, 0)).toMatchObject({ ok: false, error: { code: 'wrong-phase' } });
    expect(initial).toEqual(snapshot);
  });

  it('allows any occupied own pit, including non-customary opening pits', () => {
    expect(legalPits(createGame())).toHaveLength(12);
    for (let source = 0; source < 12; source += 1) {
      const result = success(sow(createGame(), source));
      expect(result.state.lastMove?.source).toBe(source);
      expect(result.state.lastMove?.opening).toBe(true);
    }
  });
});

describe('independent Lamlameta QA: full-pit relay and path skipping', () => {
  it('lifts the entire occupied landing pit, including the just-dropped seed', () => {
    const pits = blankBoard();
    pits[0] = 1;
    pits[1] = 1;
    pits[12] = 1;
    const result = success(sow(fixture(pits), 0));
    expect(result.state.lastMove?.path.map((step) => [step.pit, step.resultingCount])).toEqual([
      [1, 2],
      [2, 1],
      [3, 1],
    ]);
    expect(result.state.lastMove?.relays).toEqual([{ pit: 1, seeds: 2, relay: 1 }]);
    expect(result.state.pits[0]).toBe(0);
    expect(result.state.pits[1]).toBe(0);
    expect(result.state.pits[2]).toBe(1);
    expect(result.state.pits[3]).toBe(1);
    expectAgainstOracle(fixture(pits), 0);
  });

  it('lifts all seeds from a multi-seed source and ends only on an empty landing', () => {
    const pits = blankBoard();
    pits[0] = 5;
    pits[2] = 2;
    pits[12] = 1;
    const initial = fixture(pits);
    const result = success(sow(initial, 0));
    expect(result.events[0]).toMatchObject({ kind: 'lift', seeds: 5 });
    expect(result.state.lastMove?.path.map((step) => step.pit)).toEqual([1, 2, 3, 4, 5]);
    expect(result.state.pits[0]).toBe(0);
    expect(result.state.pits[2]).toBe(3);
    expect(result.state.currentPlayer).toBe(1);
    expect(result.state.turn).toBe(3);
    expectAgainstOracle(initial, 0);
  });

  it('does not skip opposing two-seed pits on the first player’s opening turn', () => {
    const pits = blankBoard();
    pits[0] = 1;
    pits[11] = 4;
    pits[12] = 2;
    pits[13] = 2;
    const initial = fixture(pits, { turn: 1 });
    const result = success(sow(initial, 11));
    expect(result.state.lastMove?.opening).toBe(true);
    expect(result.state.lastMove?.path.map((step) => step.pit)).toEqual([12, 13, 14, 15]);
    expect(result.state.lastMove?.skipped).toEqual([]);
    expect(result.state.pits[12]).toBe(3);
    expect(result.state.pits[13]).toBe(3);
    expectAgainstOracle(initial, 11);
  });

  it('skips those same pits after the opening and leaves both unchanged', () => {
    const pits = blankBoard();
    pits[0] = 1;
    pits[11] = 4;
    pits[12] = 2;
    pits[13] = 2;
    const initial = fixture(pits, { turn: 2 });
    const result = success(sow(initial, 11));
    expect(result.state.lastMove?.opening).toBe(false);
    expect(result.state.lastMove?.path.map((step) => step.pit)).toEqual([14, 15, 16, 17]);
    expect(result.state.lastMove?.skipped.map((step) => step.pit)).toEqual([12, 13]);
    expect(result.state.pits[12]).toBe(2);
    expect(result.state.pits[13]).toBe(2);
    expectAgainstOracle(initial, 11);
  });

  it('does not extend the opening exemption to player two’s first turn', () => {
    const pits = blankBoard();
    pits[0] = 2;
    pits[1] = 2;
    pits[12] = 1;
    pits[23] = 4;
    const initial = fixture(pits, { currentPlayer: 1, turn: 2 });
    const result = success(sow(initial, 23));
    expect(result.state.lastMove?.opening).toBe(false);
    expect(result.state.lastMove?.skipped.map((step) => step.pit)).toEqual([0, 1]);
    expect(result.state.lastMove?.path.map((step) => step.pit)).toEqual([2, 3, 4, 5]);
    expectAgainstOracle(initial, 23);
  });

  it.each([0, 1, 3, 4, 7])('does not skip an opposing pit containing %s seeds', (count) => {
    const pits = blankBoard();
    pits[0] = 1;
    pits[11] = 1;
    pits[12] = count;
    pits[14] = 1;
    const initial = fixture(pits);
    const result = success(sow(initial, 11));
    expect(result.state.lastMove?.path[0]?.pit).toBe(12);
    expect(result.state.lastMove?.skipped).toEqual([]);
    expectAgainstOracle(initial, 11);
  });

  it('never skips the mover’s own exactly-two pits', () => {
    const pits = blankBoard();
    pits[0] = 2;
    pits[1] = 2;
    pits[12] = 1;
    const initial = fixture(pits);
    const result = success(sow(initial, 0));
    expect(result.state.lastMove?.path.map((step) => step.pit)).toEqual([1, 2]);
    expect(result.state.lastMove?.skipped).toEqual([]);
    expect(result.state.pits[1]).toBe(3);
    expectAgainstOracle(initial, 0);
  });

  it('re-evaluates opposing counts along the path: a pit sown to two is skipped on a later circuit', () => {
    const pits = Array<number>(24).fill(1);
    pits[0] = 25;
    const initial = fixture(pits);
    const expected = completedMove(oracleSow(initial, 0));
    expect(pits[12]).toBe(1);
    expect(expected.path).toContain(12);
    expect(expected.skipped).toContain(12);

    const result = success(sow(initial, 0));
    expect(result.state.lastMove?.path.some((step) => step.pit === 12)).toBe(true);
    expect(result.state.lastMove?.skipped.some((step) => step.pit === 12)).toBe(true);
    expect(result.state.lastMove?.capture?.capturedPits).toContain(12);
    expectAgainstOracle(initial, 0);
  });

  it('plays the standard opening as 26 ordered drops and eight full-pit relays without skips', () => {
    const initial = createGame();
    const result = success(sow(initial, 0));
    expect(result.state.lastMove?.path).toHaveLength(26);
    expect(result.state.lastMove?.relays.map(({ pit }) => pit)).toEqual([2, 5, 8, 11, 14, 17, 20, 23]);
    expect(result.state.lastMove?.endPit).toBe(2);
    expect(result.state.lastMove?.skipped).toEqual([]);
    expect(result.state.lastMove?.path.some((step) => step.pit >= 12)).toBe(true);
    expect(seedTotal(result.state.pits)).toBe(48);
    expectAgainstOracle(initial, 0);
  });
});

describe('independent Lamlameta QA: distinctive capture and every non-capture branch', () => {
  function captureFixture(oppositeCount = 2): LamlametaState {
    const pits = blankBoard();
    pits[0] = 1;
    pits[11] = 1;
    pits[12] = 2;
    pits[15] = 2;
    pits[16] = 3;
    pits[22] = oppositeCount;
    return fixture(pits, { captured: [4, 1] });
  }

  it('uses own-empty plus opposite-two as a trigger to empty every opposing two', () => {
    const initial = captureFixture();
    const before = accounted(initial);
    const result = success(sow(initial, 0));
    expect(result.state.lastMove?.endPit).toBe(1);
    expect(result.state.lastMove?.capture).toEqual({
      landingPit: 1,
      oppositePit: 22,
      capturedPits: [12, 15, 22],
      seeds: 6,
    });
    expect(result.state.pits[12]).toBe(0);
    expect(result.state.pits[15]).toBe(0);
    expect(result.state.pits[22]).toBe(0);
    expect(result.state.pits[16]).toBe(3);
    expect(result.state.captured).toEqual([10, 1]);
    expect(result.state.phase).toBe('playing');
    expect(accounted(result.state)).toBe(before);
    expectAgainstOracle(initial, 0);
  });

  it('still applies capture on the opening turn; only skipping is exempt', () => {
    const initial = fixture(captureFixture().pits, { turn: 1 });
    const result = success(sow(initial, 0));
    expect(result.state.lastMove?.opening).toBe(true);
    expect(result.state.lastMove?.capture?.capturedPits).toEqual([12, 15, 22]);
    expectAgainstOracle(initial, 0);
  });

  it.each([0, 1, 3, 4, 6])('captures nothing when the opposite pit contains %s seeds', (count) => {
    const initial = captureFixture(count);
    const result = success(sow(initial, 0));
    expect(result.state.lastMove?.endPit).toBe(1);
    expect(result.state.lastMove?.capture).toBeNull();
    expect(result.state.captured).toEqual([4, 1]);
    expect(result.state.pits[12]).toBe(2);
    expect(result.state.pits[15]).toBe(2);
    expect(result.state.pits[22]).toBe(count);
    expect(result.events.some((event) => event.kind === 'capture')).toBe(false);
    expectAgainstOracle(initial, 0);
  });

  it('does not capture after ending in an opposing empty pit', () => {
    const pits = blankBoard();
    pits[0] = 1;
    pits[11] = 1;
    pits[13] = 2;
    const initial = fixture(pits);
    const result = success(sow(initial, 11));
    expect(result.state.lastMove?.endPit).toBe(12);
    expect(rowOwner(result.state.lastMove?.endPit ?? 0)).toBe(1);
    expect(result.state.lastMove?.capture).toBeNull();
    expect(result.state.pits[13]).toBe(2);
    expect(result.state.captured).toEqual([0, 0]);
    expectAgainstOracle(initial, 11);
  });

  it('does not capture opposite an occupied relay landing before the eventual empty endpoint', () => {
    const pits = blankBoard();
    pits[0] = 1;
    pits[1] = 1;
    pits[11] = 1;
    pits[22] = 2;
    const initial = fixture(pits);
    const result = success(sow(initial, 0));
    expect(result.state.lastMove?.relays.map(({ pit }) => pit)).toEqual([1]);
    expect(result.state.lastMove?.endPit).toBe(3);
    expect(result.state.lastMove?.capture).toBeNull();
    expect(result.state.pits[22]).toBe(2);
    expectAgainstOracle(initial, 0);
  });
});

describe('independent Lamlameta QA: exhaustion, sweep, scoring and turn management', () => {
  it('sweeps every board seed to player two when player one is exhausted', () => {
    const pits = blankBoard();
    pits[11] = 1;
    pits[13] = 3;
    const initial = fixture(pits, { captured: [2, 5] });
    const before = accounted(initial);
    const result = success(sow(initial, 11));
    expect(result.state.lastMove?.sweep).toEqual({ exhaustedPlayer: 0, recipient: 1, seeds: 4 });
    expect(result.state.pits).toEqual(blankBoard());
    expect(result.state.captured).toEqual([2, 9]);
    expect(result.state.result).toBe(1);
    expect(result.state.phase).toBe('finished');
    expect(result.state.currentPlayer).toBe(1);
    expect(result.state.turn).toBe(3);
    expect(accounted(result.state)).toBe(before);
    expect(legalPits(result.state)).toEqual([]);
    expectAgainstOracle(initial, 11);
  });

  it('resolves an all-opposing-twos capture before player one sweeps the remaining board', () => {
    const pits = blankBoard();
    pits[0] = 1;
    pits[11] = 1;
    pits[22] = 2;
    const initial = fixture(pits, { captured: [2, 1] });
    const result = success(sow(initial, 0));
    expect(result.events.map((event) => event.kind)).toEqual(['lift', 'end', 'capture', 'sweep', 'finish']);
    expect(result.state.lastMove?.capture).toMatchObject({ capturedPits: [22], seeds: 2 });
    expect(result.state.lastMove?.sweep).toEqual({ exhaustedPlayer: 1, recipient: 0, seeds: 2 });
    expect(result.state.captured).toEqual([6, 1]);
    expect(result.state.result).toBe(0);
    expect(result.state.phase).toBe('finished');
    expect(seedTotal(result.state.pits)).toBe(0);
    expectAgainstOracle(initial, 0);
  });

  it('declares a draw from equal final captured totals, not equal row counts', () => {
    const pits = blankBoard();
    pits[11] = 1;
    pits[13] = 1;
    const initial = fixture(pits, { captured: [3, 1] });
    const result = success(sow(initial, 11));
    expect(result.state.captured).toEqual([3, 3]);
    expect(result.state.result).toBe('draw');
    expect(result.state.lastMove?.sweep?.seeds).toBe(2);
    expect(result.state.phase).toBe('finished');
    expectAgainstOracle(initial, 11);
  });

  it('alternates only after a successful move and preserves determinism', () => {
    const initial = createGame();
    const snapshot = structuredClone(initial);
    const first = success(sow(initial, 0));
    const second = success(sow(initial, 0));
    expect(first).toEqual(second);
    expect(initial).toEqual(snapshot);
    expect(first.state.currentPlayer).toBe(1);
    expect(first.state.turn).toBe(2);
    expect(first.state.pits).not.toBe(initial.pits);
    expect(first.state.captured).not.toBe(initial.captured);
    expect(first.state.events).not.toBe(initial.events);
  });
});

describe('independent Lamlameta QA: immutability, cycle safeguards and randomized states', () => {
  it('atomically rejects a repeating relay without changing board, score, turn or log', () => {
    const pits = [1, 2, 0, 1, 2, 3, 1, 0, 6, 3, 4, 2, 1, 2, 3, 2, 1, 2, 2, 2, 2, 2, 2, 2];
    const initial = deepFreeze(fixture(pits, {
      captured: [3, 4],
      turn: 17,
      events: [{ kind: 'end', message: 'prior event' }],
    }));
    const snapshot = structuredClone(initial);
    const originalPits = initial.pits;
    const originalEvents = initial.events;
    expect(oracleSow(initial, 1).kind).toBe('relay-safeguard');
    const result = sow(initial, 1);
    expect(result).toMatchObject({ ok: false, error: { code: 'non-terminating-relay' } });
    expect(initial).toEqual(snapshot);
    expect(initial.pits).toBe(originalPits);
    expect(initial.events).toBe(originalEvents);
    expect(initial.events).toEqual([{ kind: 'end', message: 'prior event' }]);
  });

  it('atomically applies the disclosed placement cap to an over-limit finite relay', () => {
    const pits = blankBoard();
    pits[0] = MAX_RELAY_STEPS + 1;
    pits[12] = 1;
    const initial = deepFreeze(fixture(pits));
    const snapshot = structuredClone(initial);
    expect(oracleSow(initial, 0).kind).toBe('relay-safeguard');
    expect(sow(initial, 0)).toMatchObject({ ok: false, error: { code: 'non-terminating-relay' } });
    expect(initial).toEqual(snapshot);
  });

  it('matches the independent oracle for every occupied own source in 48 randomized positions', () => {
    const random = qaRandom(0x1a11a);
    let comparisons = 0;
    for (let sample = 0; sample < 48; sample += 1) {
      const pits = Array.from({ length: PIT_COUNT }, () => Math.floor(random() * 8));
      const currentPlayer = (random() < 0.5 ? 0 : 1) as Player;
      const start = currentPlayer * 12;
      pits[start + Math.floor(random() * 12)] = 1 + Math.floor(random() * 7);
      const initial = deepFreeze(fixture(pits, {
        currentPlayer,
        turn: 1 + Math.floor(random() * 9),
        captured: [Math.floor(random() * 20), Math.floor(random() * 20)],
      }));
      const snapshot = structuredClone(initial);
      for (const source of legalPits(initial)) {
        expectAgainstOracle(initial, source);
        expect(initial).toEqual(snapshot);
        comparisons += 1;
      }
    }
    expect(comparisons).toBeGreaterThan(200);
  });

  it('conserves every seed and matches the oracle through 16 seeded pseudo-random playouts', () => {
    let completedMoves = 0;
    let terminalGames = 0;
    for (let gameIndex = 0; gameIndex < 16; gameIndex += 1) {
      const random = qaRandom(0xc001 + gameIndex * 97);
      let state = createGame();
      for (let turn = 0; turn < 90 && state.phase === 'playing'; turn += 1) {
        const sources = legalPits(state);
        expect(sources.length).toBeGreaterThan(0);
        const source = sources[Math.floor(random() * sources.length)];
        expect(source).toBeDefined();
        if (source === undefined) break;
        const expected = oracleSow(state, source);
        const result = sow(state, source);
        if (expected.kind === 'relay-safeguard') {
          expect(result.ok).toBe(false);
          continue;
        }
        expect(result.ok).toBe(true);
        if (!result.ok) break;
        expect(result.state.pits).toEqual(expected.pits);
        expect(result.state.captured).toEqual(expected.captured);
        expect(result.state.result).toBe(expected.result);
        expect(accounted(result.state)).toBe(48);
        expect(result.state.currentPlayer).toBe(state.currentPlayer === 0 ? 1 : 0);
        state = result.state;
        completedMoves += 1;
      }
      if (state.phase === 'finished') {
        terminalGames += 1;
        expect(seedTotal(state.pits)).toBe(0);
        expect(state.captured[0] + state.captured[1]).toBe(48);
      }
    }
    expect(completedMoves).toBeGreaterThan(100);
    expect(terminalGames).toBeGreaterThan(0);
  });

  it('never shares mutable result records between repeated calls', () => {
    const initial = createGame();
    const first = completedMove(oracleSow(initial, 0));
    const actualA = success(sow(initial, 0));
    const actualB = success(sow(initial, 0));
    expect(actualA.state.lastMove).not.toBe(actualB.state.lastMove);
    expect(actualA.state.lastMove?.path).not.toBe(actualB.state.lastMove?.path);
    expect(actualA.state.lastMove?.path.map((step) => step.pit)).toEqual(first.path);
    const mutablePath = actualA.state.lastMove?.path as { resultingCount: number }[] | undefined;
    if (mutablePath?.[0] !== undefined) mutablePath[0].resultingCount = 999;
    expect(actualB.state.lastMove?.path[0]?.resultingCount).not.toBe(999);
    expect(initial.lastMove).toBeNull();
  });
});
