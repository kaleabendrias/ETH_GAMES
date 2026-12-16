import { describe, expect, it } from 'vitest';
import {
  INITIAL_SEED_TOTAL,
  MAX_RELAY_STEPS,
  PIT_COUNT,
  initialPits,
  isPit,
  nextPit,
  oppositePit,
  playerRow,
  rowOwner,
  rowSeedTotal,
  seedTotal,
} from '../../src/games/lamlameta/board';
import {
  createGame,
  legalPits,
  sow,
} from '../../src/games/lamlameta/engine';
import type {
  LamlametaState,
  RuleResult,
  RuleSuccess,
} from '../../src/games/lamlameta/types';

function emptyPits(): number[] {
  return Array<number>(PIT_COUNT).fill(0);
}

function stateWith(
  pits: readonly number[],
  overrides: Partial<LamlametaState> = {},
): LamlametaState {
  return { ...createGame(), turn: 2, pits, ...overrides };
}

function successful(result: RuleResult): RuleSuccess {
  if (!result.ok) {
    throw new Error(`Expected a legal move, received ${result.error.code}: ${result.error.message}`);
  }
  return result;
}

function accountedTotal(state: LamlametaState): number {
  return seedTotal(state.pits) + state.captured[0] + state.captured[1];
}

describe('Lamlameta board and initial position', () => {
  it('starts with two seeds in each of 24 pits and 48 seeds altogether', () => {
    const state = createGame();
    expect(state.pits).toHaveLength(24);
    expect(state.pits.every((count) => count === 2)).toBe(true);
    expect(seedTotal(state.pits)).toBe(48);
    expect(INITIAL_SEED_TOTAL).toBe(48);
    expect(state.captured).toEqual([0, 0]);
    expect(state.currentPlayer).toBe(0);
    expect(state.turn).toBe(1);
    expect(state.phase).toBe('playing');
    expect(state.result).toBeNull();
    expect(state.lastMove).toBeNull();
    expect(initialPits()).not.toBe(state.pits);
  });

  it('maps the anticlockwise circuit, both rows and visually opposite pits at every boundary', () => {
    expect(playerRow(0)).toEqual(Array.from({ length: 12 }, (_, pit) => pit));
    expect(playerRow(1)).toEqual(Array.from({ length: 12 }, (_, pit) => pit + 12));
    expect(rowOwner(0)).toBe(0);
    expect(rowOwner(11)).toBe(0);
    expect(rowOwner(12)).toBe(1);
    expect(rowOwner(23)).toBe(1);
    expect(nextPit(0)).toBe(1);
    expect(nextPit(11)).toBe(12);
    expect(nextPit(23)).toBe(0);
    for (let pit = 0; pit < PIT_COUNT; pit += 1) {
      expect(oppositePit(pit)).toBe(23 - pit);
      expect(oppositePit(oppositePit(pit))).toBe(pit);
      expect(rowOwner(oppositePit(pit))).not.toBe(rowOwner(pit));
    }
    expect([-1, 24, 1.5, Number.NaN, Number.POSITIVE_INFINITY].every((pit) => !isPit(pit))).toBe(true);
    expect([0, 11, 12, 23].every(isPit)).toBe(true);
  });

  it('offers every occupied own pit, not only the customary rightmost opening pair', () => {
    const state = createGame();
    expect(legalPits(state)).toEqual(playerRow(0));
    expect(legalPits(state, 1)).toEqual(playerRow(1));
    expect(successful(sow(state, 0)).state.lastMove).toMatchObject({ source: 0, opening: true });

    const pits = emptyPits();
    pits[3] = 1;
    pits[12] = 1;
    const custom = stateWith(pits);
    expect(legalPits(custom)).toEqual([3]);
    expect(legalPits(stateWith(pits, { phase: 'finished' }))).toEqual([]);
  });
});

describe('move validation and turn structure', () => {
  it.each([
    { source: -1, code: 'invalid-pit' },
    { source: 24, code: 'invalid-pit' },
    { source: 1.5, code: 'invalid-pit' },
    { source: Number.NaN, code: 'invalid-pit' },
    { source: 12, code: 'opponent-pit' },
  ])('rejects source $source with $code without changing state', ({ source, code }) => {
    const state = createGame();
    const snapshot = structuredClone(state);
    expect(sow(state, source)).toMatchObject({ ok: false, error: { code } });
    expect(state).toEqual(snapshot);
  });

  it('rejects empty pits and moves after the result', () => {
    const pits = emptyPits();
    pits[1] = 1;
    pits[12] = 1;
    expect(sow(stateWith(pits), 0)).toMatchObject({ ok: false, error: { code: 'empty-pit' } });
    expect(sow(stateWith(createGame().pits, { phase: 'finished' }), 0)).toMatchObject({
      ok: false,
      error: { code: 'wrong-phase' },
    });
  });

  it('alternates players and advances the turn only after a complete legal move', () => {
    const pits = emptyPits();
    pits[0] = 1;
    pits[11] = 1;
    pits[12] = 1;
    const state = stateWith(pits);
    const result = successful(sow(state, 0));
    expect(result.state.currentPlayer).toBe(1);
    expect(result.state.turn).toBe(3);
    expect(result.state.phase).toBe('playing');
    expect(result.state.result).toBeNull();
    expect(sow(state, 0)).toEqual(result);
  });
});

describe('opening exemption and path-level skipping', () => {
  function openingComparisonPits(): number[] {
    const pits = emptyPits();
    pits[0] = 1;
    pits[11] = 4;
    pits[12] = 2;
    pits[13] = 2;
    return pits;
  }

  it('does not skip opponent two-seed pits on the very first turn', () => {
    const result = successful(sow(stateWith(openingComparisonPits(), { turn: 1 }), 11));
    expect(result.state.lastMove).toMatchObject({
      opening: true,
      source: 11,
      endPit: 15,
      skipped: [],
      capture: null,
    });
    expect(result.state.lastMove?.path.map((step) => step.pit)).toEqual([12, 13, 14, 15]);
    expect(result.state.pits[12]).toBe(3);
    expect(result.state.pits[13]).toBe(3);
    expect(result.events[0]?.message).toContain('opening exemption');
  });

  it('skips every reached opponent exactly-two pit after the opening and leaves it unchanged', () => {
    const result = successful(sow(stateWith(openingComparisonPits(), { turn: 2 }), 11));
    expect(result.state.lastMove).toMatchObject({
      opening: false,
      source: 11,
      endPit: 17,
      capture: null,
    });
    expect(result.state.lastMove?.path.map((step) => step.pit)).toEqual([14, 15, 16, 17]);
    expect(result.state.lastMove?.skipped).toEqual([
      { pit: 12, relay: 0 },
      { pit: 13, relay: 0 },
    ]);
    expect(result.state.pits[12]).toBe(2);
    expect(result.state.pits[13]).toBe(2);
    expect(result.events.filter((event) => event.kind === 'skip')).toHaveLength(2);
  });

  it('does not restore the exemption on a later Player 1 turn', () => {
    const result = successful(sow(stateWith(openingComparisonPits(), { turn: 5, currentPlayer: 0 }), 11));
    expect(result.state.lastMove?.opening).toBe(false);
    expect(result.state.lastMove?.skipped.map((entry) => entry.pit)).toEqual([12, 13]);
  });

  it('evaluates two-seed status when the path arrives, not as a post-hoc filter', () => {
    const pits = emptyPits();
    pits[0] = 1;
    pits[11] = 2;
    pits[12] = 2;
    pits[13] = 1;
    const result = successful(sow(stateWith(pits), 11));

    expect(result.state.lastMove?.path.map((step) => step.pit)).toEqual([13, 14]);
    expect(result.state.lastMove?.skipped.map((entry) => entry.pit)).toEqual([12]);
    expect(result.state.pits[13]).toBe(2);
    expect(result.state.pits[12]).toBe(2);
  });

  it.each([0, 1, 3, 5])('does not skip an opponent pit holding $count seeds', (count) => {
    const pits = emptyPits();
    pits[0] = 1;
    pits[11] = 2;
    pits[12] = count;
    const result = successful(sow(stateWith(pits), 11));
    expect(result.state.lastMove?.skipped).toEqual([]);
    expect(result.state.lastMove?.path[0]?.pit).toBe(12);
  });

  it('never skips the current player’s own exactly-two pit', () => {
    const pits = emptyPits();
    pits[0] = 2;
    pits[1] = 2;
    pits[12] = 1;
    const result = successful(sow(stateWith(pits), 0));
    expect(result.state.lastMove?.path.map((step) => step.pit)).toEqual([1, 2]);
    expect(result.state.lastMove?.skipped).toEqual([]);
    expect(result.state.pits[1]).toBe(3);
  });

  it('plays the full standard opening relay without skipping any opposing pair', () => {
    const result = successful(sow(createGame(), 0));
    const move = result.state.lastMove;
    expect(move).toMatchObject({ opening: true, endPit: 2, skipped: [], capture: null });
    expect(move?.path).toHaveLength(26);
    expect(move?.relays.map((relay) => relay.pit)).toEqual([2, 5, 8, 11, 14, 17, 20, 23]);
    expect(move?.path.some((step) => step.pit === 12)).toBe(true);
    expect(result.state.pits[0]).toBe(1);
    expect(result.state.pits[1]).toBe(4);
    expect(result.state.pits[2]).toBe(1);
    expect(result.state.pits[12]).toBe(3);
    expect(seedTotal(result.state.pits)).toBe(48);
    expect(result.state.captured).toEqual([0, 0]);
  });
});

describe('full-pit relay sowing', () => {
  it('lifts the entire occupied landing pit, including the final dropped seed, and continues', () => {
    const pits = emptyPits();
    pits[0] = 1;
    pits[1] = 1;
    pits[12] = 1;
    const result = successful(sow(stateWith(pits), 0));
    const move = result.state.lastMove;

    expect(move?.path.map((step) => [step.pit, step.resultingCount])).toEqual([
      [1, 2],
      [2, 1],
      [3, 1],
    ]);
    expect(move?.relays).toEqual([{ pit: 1, seeds: 2, relay: 1 }]);
    expect(result.state.pits[0]).toBe(0);
    expect(result.state.pits[1]).toBe(0);
    expect(result.state.pits[2]).toBe(1);
    expect(result.state.pits[3]).toBe(1);
    expect(move?.path.every((step) => step.seedsRemaining >= 0)).toBe(true);
  });

  it('lifts every seed from a multi-seed source rather than sowing only one', () => {
    const pits = emptyPits();
    pits[0] = 3;
    pits[1] = 2;
    pits[12] = 1;
    const result = successful(sow(stateWith(pits), 0));
    expect(result.events[0]).toMatchObject({ kind: 'lift', seeds: 3 });
    expect(result.state.lastMove?.path.map((step) => step.pit)).toEqual([1, 2, 3]);
    expect(result.state.pits[0]).toBe(0);
    expect(result.state.pits[1]).toBe(3);
  });
});

describe('own-empty opposite-two capture', () => {
  it('empties every opponent exactly-two pit, not only the opposite pit', () => {
    const pits = emptyPits();
    pits[0] = 1;
    pits[11] = 1;
    pits[12] = 2;
    pits[15] = 2;
    pits[16] = 3;
    pits[17] = 1;
    pits[22] = 2;
    const initial = stateWith(pits, { captured: [4, 1] });
    const before = accountedTotal(initial);
    const result = successful(sow(initial, 0));
    const capture = result.state.lastMove?.capture;

    expect(capture).toEqual({
      landingPit: 1,
      oppositePit: 22,
      capturedPits: [12, 15, 22],
      seeds: 6,
    });
    expect(result.state.pits[1]).toBe(1);
    expect(result.state.pits[12]).toBe(0);
    expect(result.state.pits[15]).toBe(0);
    expect(result.state.pits[22]).toBe(0);
    expect(result.state.pits[16]).toBe(3);
    expect(result.state.pits[17]).toBe(1);
    expect(result.state.captured).toEqual([10, 1]);
    expect(result.state.phase).toBe('playing');
    expect(accountedTotal(result.state)).toBe(before);
    expect(result.events.find((event) => event.kind === 'capture')?.message).toContain('every opponent two-seed pit');
  });

  it.each([0, 1, 3, 5])('captures nothing when the opposite pit has $count seeds', (count) => {
    const pits = emptyPits();
    pits[0] = 1;
    pits[11] = 1;
    pits[12] = 2;
    pits[22] = count;
    const result = successful(sow(stateWith(pits), 0));
    expect(result.state.lastMove?.capture).toBeNull();
    expect(result.state.captured).toEqual([0, 0]);
    expect(result.state.pits[12]).toBe(2);
    expect(result.state.pits[22]).toBe(count);
    expect(result.events.some((event) => event.kind === 'capture')).toBe(false);
  });

  it('does not capture after ending in an opponent empty pit', () => {
    const pits = emptyPits();
    pits[0] = 1;
    pits[11] = 1;
    pits[13] = 2;
    const result = successful(sow(stateWith(pits), 11));
    expect(result.state.lastMove?.endPit).toBe(12);
    expect(rowOwner(result.state.lastMove?.endPit ?? 0)).toBe(1);
    expect(result.state.lastMove?.capture).toBeNull();
    expect(result.state.pits[13]).toBe(2);
    expect(result.state.captured).toEqual([0, 0]);
  });

  it('does not capture opposite an occupied relay pit', () => {
    const pits = emptyPits();
    pits[0] = 1;
    pits[1] = 1;
    pits[12] = 1;
    pits[22] = 2;
    const result = successful(sow(stateWith(pits), 0));
    expect(result.state.lastMove?.relays.map((relay) => relay.pit)).toEqual([1]);
    expect(result.state.lastMove?.endPit).toBe(3);
    expect(result.state.lastMove?.capture).toBeNull();
    expect(result.state.pits[22]).toBe(2);
  });
});

describe('exhaustion, final sweep and seed-count result', () => {
  it('gives the opponent every remaining seed when the sower’s row is exhausted', () => {
    const pits = emptyPits();
    pits[11] = 1;
    pits[13] = 3;
    const initial = stateWith(pits, { captured: [2, 5] });
    const before = accountedTotal(initial);
    const result = successful(sow(initial, 11));

    expect(result.state.lastMove?.sweep).toEqual({ exhaustedPlayer: 0, recipient: 1, seeds: 4 });
    expect(result.state.phase).toBe('finished');
    expect(result.state.pits).toEqual(emptyPits());
    expect(result.state.captured).toEqual([2, 9]);
    expect(result.state.result).toBe(1);
    expect(accountedTotal(result.state)).toBe(before);
    expect(rowSeedTotal(result.state.pits, 0)).toBe(0);
    expect(rowSeedTotal(result.state.pits, 1)).toBe(0);
  });

  it('resolves an all-twos capture before sweeping the moving player’s remaining board seeds', () => {
    const pits = emptyPits();
    pits[0] = 1;
    pits[11] = 1;
    pits[22] = 2;
    const result = successful(sow(stateWith(pits, { captured: [2, 1] }), 0));

    expect(result.state.lastMove?.capture).toMatchObject({ capturedPits: [22], seeds: 2 });
    expect(result.state.lastMove?.sweep).toEqual({ exhaustedPlayer: 1, recipient: 0, seeds: 2 });
    expect(result.state.captured).toEqual([6, 1]);
    expect(result.state.result).toBe(0);
    expect(result.state.phase).toBe('finished');
    expect(seedTotal(result.state.pits)).toBe(0);
    expect(result.events.map((event) => event.kind)).toEqual(['lift', 'end', 'capture', 'sweep', 'finish']);
  });

  it('supports a draw when final captured totals are equal', () => {
    const pits = emptyPits();
    pits[11] = 1;
    pits[13] = 1;
    const result = successful(sow(stateWith(pits, { captured: [3, 1] }), 11));

    expect(result.state.lastMove?.sweep).toEqual({ exhaustedPlayer: 0, recipient: 1, seeds: 2 });
    expect(result.state.captured).toEqual([3, 3]);
    expect(result.state.result).toBe('draw');
    expect(result.state.phase).toBe('finished');
    expect(result.events.at(-1)?.message).toContain('draw');
  });
});

describe('determinism, immutability and relay-cycle safeguard', () => {
  it('returns deterministic results without mutating the prior position or its nested records', () => {
    const initial = createGame();
    const snapshot = structuredClone(initial);
    const first = successful(sow(initial, 0));
    const second = successful(sow(initial, 0));

    expect(first).toEqual(second);
    expect(initial).toEqual(snapshot);
    expect(first.state.pits).not.toBe(initial.pits);
    expect(first.state.captured).not.toBe(initial.captured);
    expect(first.state.events).not.toBe(initial.events);
    expect(first.state.lastMove).not.toBe(second.state.lastMove);
  });

  it('atomically rejects an exact repeating 48-seed relay instead of hanging or inventing a result', () => {
    const pits = [1, 2, 0, 1, 2, 3, 1, 0, 6, 3, 4, 2, 1, 2, 3, 2, 1, 2, 2, 2, 2, 2, 2, 2];
    expect(seedTotal(pits)).toBe(48);
    const initial = stateWith(pits);
    const snapshot = structuredClone(initial);
    const result = sow(initial, 1);

    expect(result).toMatchObject({ ok: false, error: { code: 'non-terminating-relay' } });
    if (!result.ok) {
      expect(result.error.message).toContain(`${MAX_RELAY_STEPS}`);
      expect(result.error.message).toContain('unchanged');
    }
    expect(initial).toEqual(snapshot);
    expect(initial.turn).toBe(2);
    expect(initial.result).toBeNull();
    expect(initial.events).toEqual([]);
  });
});
