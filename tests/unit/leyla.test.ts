import { describe, expect, it } from 'vitest';
import { allocation, createGame, legalPits, planRefill, refillRound, sow } from '../../src/games/leyla/engine';
import type { LeylaState } from '../../src/games/leyla/engine';

function play(state: LeylaState, ...pits: number[]) {
  for (const id of pits) {
    const result = sow(state, id);
    if (!result.ok) throw new Error(result.error);
    state = result.state;
    expect([...state.pits, ...state.bank].reduce((a, b) => a + b)).toBe(48);
  }
  return state;
}

describe('Leyla · clockwise relay and hole ownership', () => {
  it('starts four per hole, allowing only occupied holes in the near row', () => {
    const start = createGame();
    expect(start.pits).toEqual(Array(12).fill(4));
    expect(legalPits(start)).toEqual([0, 1, 2, 3, 4, 5]);
    for (const id of [-1, 0.5, 6, 11, 12]) expect(sow(start, id).ok).toBe(false);
    expect(refillRound(start, false)).toBe(start);
  });

  it('travels clockwise and picks up a fresh hand on the fourth drop', () => {
    const start = createGame();
    const r = sow(start, 5);
    if (!r.ok) throw new Error(r.error);
    const { drops, target } = r.move;
    expect(drops.slice(0, 7).map(d => d.to)).toEqual([4, 3, 2, 1, 0, 11, 10]);
    expect(drops.slice(0, 7).map(d => d.hand)).toEqual([4, 3, 2, 1, 5, 4, 3]);
    expect(drops).toHaveLength(26);
    expect(target).toBe(3);
    expect(r.state.pits[target]).toBe(1);
    expect(r.state.currentPlayer).toBe(1);
    expect(start).toEqual(createGame());
  });

  it('marks the two opposing holes and keeps their contents out of immediate play', () => {
    const state = play(createGame(), 3, 10);
    expect(state.claims).toEqual([null, 1, null, null, null, null, null, null, null, null, 1, null]);
    expect(state.pits[1]).toBe(4);
    expect(state.bank).toEqual([0, 0]);
    expect(sow(state, 1).ok).toBe(false);
    expect(legalPits(state, 1)).not.toContain(10);
    const next = play(state, 2);
    expect(next.bank).toEqual([2, 0]);
    // The thirteen drops visit this hole twice before the pair is taken.
    expect(next.pits[1]).toBe(4);
    expect(next.claims).toEqual(state.claims);
    expect(next.currentPlayer).toBe(1);
  });

  it('ends on an own claim without a capture', () => {
    const state = play(createGame(), 5, 10, 2);
    expect(state.claims[6]).toBe(1);
    const next = play(state, 7);
    expect(next.pits[6]).toBe(state.pits[6]! + 1);
    expect(next.bank).toEqual([0, 0]);
    expect(next.currentPlayer).toBe(0);
    expect(sow({ ...next, currentPlayer: 1 }, 7).ok).toBe(false);
  });
});

describe('Leyla · round collection and settlement', () => {
  const collected = play(createGame(), 3, 10, 2, 9, 0, 6);

  it('gathers the counters, clears the board and offers the richer player a choice', () => {
    expect(collected.phase).toBe('refill');
    expect(collected.bank).toEqual([30, 18]);
    expect(collected.pits).toEqual(Array(12).fill(0));
    expect(collected.refill?.offer).toBe(0);
    expect(legalPits(collected)).toEqual([]);
    const declined = refillRound(collected, false);
    expect(declined.lender).toBeNull();
    expect(declined.pits).toEqual([4, 4, 4, 4, 0, 0, 4, 4, 4, 4, 0, 0]);
    expect(declined.bank).toEqual([14, 2]);
    expect(declined.claims).toEqual(Array(12).fill(null));
  });

  it('preserves surplus, tracks a two-counter loan, repays and surrenders the single remainder', () => {
    const lent = refillRound(collected, true);
    expect(lent.round).toBe(2);
    expect(lent.lender).toBe(0);
    expect(lent.pits).toEqual([4, 4, 4, 4, 4, 0, 4, 4, 4, 4, 4, 0]);
    expect(lent.bank).toEqual([8, 0]);
    const next = play(lent, 4, 9, 5, 10, 5, 11, 5);
    expect(next.refill).toMatchObject({
      gathered: [15, 33], paid: 1, surrendered: 0, lender: null, settled: [16, 32],
    });
    expect(next.log.join(' ')).toMatch(/repaid two.*surrendered one.*lent two/);
    expect(refillRound(next, true)).toBe(next);
    expect(refillRound(next, false).bank).toEqual([0, 16]);
  });

  it('does not consume the last four to pay debt and settles single remainders before exhaustion', () => {
    expect(planRefill([4, 44], 1)).toMatchObject({ paid: null, lender: 1 });
    expect(planRefill([3, 45], null)).toMatchObject({ surrendered: 1, settled: [4, 44], winner: null });
    expect(planRefill([2, 46], null)).toMatchObject({ offer: null, winner: 1 });
    expect(allocation(planRefill([22, 26], null), true)).toEqual({ lender: 1, reserve: [0, 0], width: 6 });
  });

  it('ends a full match on exhaustion and rejects further moves or refills', () => {
    const end = play(createGame(), 5, 10, 2, 7, 0, 9, 4, 10, 1, 8, 3, 8, 1);
    expect(end.phase).toBe('finished');
    expect(end.bank).toEqual([0, 48]);
    expect(end.refill?.winner).toBe(1);
    expect(sow(end, 6).ok).toBe(false);
    expect(refillRound(end, false)).toBe(end);
  });
});
