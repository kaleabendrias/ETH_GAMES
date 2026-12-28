import { describe, expect, it } from 'vitest';
import { allocation, createGame, legalPits, planRefill, refillRound, sow } from '../../src/games/leyla/engine';
import type { LeylaState } from '../../src/games/leyla/engine';

// The board as seen by Player 1, traversed clockwise starting at bottom right.
const circuit = [5, 4, 3, 2, 1, 0, 11, 10, 9, 8, 7, 6];

function verifyTurn(state: LeylaState, id: number) {
  const p = state.currentPlayer;
  const enemy = p === 0 ? 1 : 0;
  const piles = [...state.pits];
  const owners = [...state.claims];
  const hand = [...state.bank];
  const route: number[] = [];
  let cursor = circuit.indexOf(id);
  let stop = id;
  let gain = 0;
  let pair = false;
  for (;;) {
    const count = piles[stop]!;
    piles[stop] = 0;
    for (let i = 0; i < count; i++) {
      cursor = (cursor + 1) % 12;
      stop = circuit[cursor]!;
      route.push(stop);
      piles[stop] = piles[stop]! + 1;
    }
    if (owners[stop] === enemy) {
      gain = piles[stop] === 1 ? 1 : 2;
      hand[p] = hand[p]! + gain;
      piles[stop] = piles[stop]! - gain;
    } else if (owners[stop] === null && piles[stop] === 4 && Math.floor(stop / 6) === enemy) {
      pair = true;
      owners[stop] = owners[11 - stop] = p;
    } else if (owners[stop] === null && piles[stop]! > 1) {
      if (route.length > 4096) throw Error('Unexpected relay cycle');
      continue;
    }
    break;
  }
  const actual = sow(state, id);
  if (!actual.ok) throw Error(actual.error);
  expect(actual.move.drops.map(d => d.to)).toEqual(route);
  expect(actual.move.finalPits).toEqual(piles);
  expect(actual.move.claimed).toBe(pair);
  expect(actual.move.taken).toBe(gain);
  expect(actual.state.claims).toEqual(owners);
  expect(actual.state.currentPlayer).toBe(enemy);
  const free = piles.map((n, i) => n > 0 && owners[i] === null);
  if (free.slice(0, 6).some(Boolean) && free.slice(6).some(Boolean)) {
    expect(actual.state.phase).toBe('playing');
    expect(actual.state.pits).toEqual(piles);
    expect(actual.state.bank).toEqual(hand);
  } else {
    piles.forEach((count, idx) => {
      const recipient = owners[idx] ?? Math.floor(idx / 6);
      hand[recipient] = hand[recipient]! + count;
    });
    expect(actual.state.refill?.gathered).toEqual(hand);
    expect(legalPits(actual.state)).toEqual([]);
  }
  return actual.state;
}

describe('Independent Leyla reconstruction QA', () => {
  it('checks clockwise paths, paired claims, rival takes and collection over seeded rounds', () => {
    let seed = 443;
    const pick = (n: number) => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed % n;
    };
    let state = createGame();
    for (let step = 0; step < 480; step++) {
      if (state.phase === 'finished') state = createGame();
      if (state.phase === 'refill') {
        state = refillRound(state, state.refill!.offer !== null && pick(2) === 1);
        expect(state.claims).toEqual(Array(12).fill(null));
      }
      const player = state.currentPlayer;
      const choices = state.pits.flatMap((n, i) =>
        n && state.claims[i] === null && Math.floor(i / 6) === player ? [i] : []);
      expect(legalPits(state)).toEqual(choices);
      const invalid = circuit.find(id => !choices.includes(id))!;
      const before = structuredClone(state);
      expect(sow(state, invalid).ok).toBe(false);
      const next = verifyTurn(state, choices[pick(choices.length)]!);
      expect(state).toEqual(before);
      expect([...next.bank, ...next.pits].reduce((a, b) => a + b)).toBe(48);
      state = next;
    }
  });

  it('balances every partition of 48 under each outstanding loan and refill choice', () => {
    for (let a = 0; a <= 48; a++) {
      for (const lender of [null, 0, 1] as const) {
        const plan = planRefill([a, 48 - a], lender);
        const payment = lender === 1 && a >= 6 ? -2 : lender === 0 && a <= 42 ? 2 : 0;
        const afterDebt = a + payment;
        const gift = afterDebt % 4 === 3 ? 1 : afterDebt % 4 === 1 ? -1 : 0;
        const first = afterDebt + gift;
        expect(plan.settled).toEqual([first, 48 - first]);
        const debt = payment ? null : lender;
        expect(plan.lender).toBe(debt);
        const loser = first < 4 ? 0 : first > 44 ? 1 : null;
        expect(plan.winner).toBe(loser === null ? null : 1 - loser);
        const offer = debt === null && loser === null && first % 4 === 2;
        expect(plan.offer).toBe(offer ? Number(first < 24) : null);
        if (loser !== null) continue;
        for (const accept of offer ? [true, false] : [false]) {
          const { width, reserve } = allocation(plan, accept);
          const total = first + (accept ? first < 24 ? 2 : -2 : 0);
          expect(width * 4 + reserve[0]).toBe(total);
          expect(width * 4 + reserve[1]).toBe(48 - total);
          expect(Math.min(...reserve)).toBeGreaterThanOrEqual(0);
          expect(Math.min(...reserve)).toBeLessThan(4);
        }
      }
    }
  });

  it('awards either player a match with two counters left to the losing side', () => {
    for (const [winner, sequence] of [
      [3, 9, 3, 10, 3, 11, 2, 10, 2],
      [1, 6, 5, 6, 4, 6, 4, 11, 2],
    ].entries()) {
      const end = sequence.reduce(verifyTurn, createGame());
      expect(end.phase).toBe('finished');
      expect(end.refill?.winner).toBe(winner);
      expect(end.bank[1 - winner]).toBe(2);
      expect(end.refill?.offer).toBeNull();
      expect(refillRound(end, false)).toBe(end);
    }
  });
});
