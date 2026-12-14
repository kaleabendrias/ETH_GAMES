import { describe, expect, it } from 'vitest';
import { counterTotal } from '../../src/games/gebeta/board';
import {
  canPass,
  createGame,
  legalPits,
  opening,
  pass,
  resolveRound,
  sow,
} from '../../src/games/gebeta/engine';
import { createModernGame, modernLegalPits, sowModern } from '../../src/games/gebeta/modern';
import {
  createPankhurstGame,
  createRefillPlan,
  drawLot,
  ownedHoleSummary,
  pankhurstLegalPits,
  passPankhurst,
  performOpening,
  resolvePankhurstRound,
  sowPankhurst,
} from '../../src/games/gebeta/pankhurst';
import type {
  ModernState,
  PankhurstState,
  Player,
  RuleResult,
} from '../../src/games/gebeta/types';

function zeros(): number[] {
  return Array<number>(12).fill(0);
}

function noWegs(): (Player | null)[] {
  return Array<Player | null>(12).fill(null);
}

function modernWith(pits: readonly number[], overrides: Partial<ModernState> = {}): ModernState {
  return { ...createModernGame(), ...overrides, pits: [...pits] };
}

function pankhurstWith(overrides: Partial<PankhurstState> = {}): PankhurstState {
  return { ...createPankhurstGame(), phase: 'playing', ...overrides };
}

function successful<S extends ModernState | PankhurstState>(result: RuleResult<S>): S {
  expect(result.ok).toBe(true);
  if (!result.ok) throw new Error(`Expected legal move: ${result.error.code}`);
  return result.state;
}

function randomGenerator(seed: number): () => number {
  let value = seed >>> 0 || 1;
  return () => {
    value ^= value << 13;
    value ^= value >>> 17;
    value ^= value << 5;
    return (value >>> 0) / 0x1_0000_0000;
  };
}

describe('QA: source-derived modern setup, relay and capture-fours', () => {
  it('starts both named profiles with twelve groups of four and no score', () => {
    for (const profile of ['modern', 'pankhurst'] as const) {
      const state = createGame(profile);
      expect(state.pits).toEqual(Array(12).fill(4));
      expect(counterTotal(state.pits)).toBe(48);
      expect(state.captured).toEqual([0, 0]);
      expect(state.result).toBeNull();
    }
    expect(modernLegalPits(createModernGame())).toEqual([0, 1, 2, 3, 4, 5]);
    expect(pankhurstLegalPits(createPankhurstGame())).toEqual([]);
  });

  it('gives a last-counter four to the sower on either row and removes exactly four', () => {
    const ownRow = zeros();
    ownRow[0] = 1;
    ownRow[1] = 3;
    ownRow[2] = 1;
    ownRow[6] = 1;
    const ownResult = successful(sowModern(modernWith(ownRow), 0));
    expect(ownResult.pits[1]).toBe(0);
    expect(ownResult.captured).toEqual([4, 0]);
    expect(ownResult.currentPlayer).toBe(1);

    const opponentRow = zeros();
    opponentRow[5] = 1;
    opponentRow[6] = 3;
    opponentRow[7] = 1;
    opponentRow[0] = 1;
    const opponentResult = successful(sowModern(modernWith(opponentRow), 5));
    expect(opponentResult.pits[6]).toBe(0);
    expect(opponentResult.captured).toEqual([4, 0]);
    expect(opponentResult.currentPlayer).toBe(1);
  });

  it('gives an intermediate four to the row owner, even when that is not the sower', () => {
    const pits = zeros();
    pits[5] = 2;
    pits[6] = 3;
    pits[8] = 1;
    pits[0] = 1;
    const result = successful(sowModern(modernWith(pits), 5));

    // P1 drops at 6, making P2's hole four; P2 owns that intermediate capture.
    // P1's remaining counter then ends in empty hole 7.
    expect(result.pits[6]).toBe(0);
    expect(result.pits[7]).toBe(1);
    expect(result.captured).toEqual([0, 4]);
    expect(result.currentPlayer).toBe(1);
  });

  it('relays the entire occupied destination instead of treating modern play as single-sow', () => {
    const pits = zeros();
    pits[0] = 1;
    pits[1] = 2;
    pits[6] = 1;
    const state = modernWith(pits);
    const result = sowModern(state, 0);
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.state.pits).toEqual([0, 0, 1, 1, 1, 0, 1, 0, 0, 0, 0, 0]);
    expect(result.events.map((event) => event.kind)).toEqual(['sow', 'relay', 'sow']);
    expect(result.events[1]).toMatchObject({ kind: 'relay', counters: 3 });
    expect(counterTotal(result.state.pits)).toBe(4);
    expect(state.pits).toEqual(pits);
  });

  it('captures only exact fours, includes the origin on a wrap, and conserves counters', () => {
    const five = zeros();
    five[0] = 1; // Keep the sower's row occupied so exhaustion cannot sweep the relay result.
    five[5] = 1;
    five[6] = 4;
    const fiveResult = successful(sowModern(modernWith(five), 5));
    expect(fiveResult.captured).toEqual([0, 0]);
    expect(fiveResult.pits.slice(7, 12)).toEqual([1, 1, 1, 1, 1]);
    expect(counterTotal(fiveResult.pits)).toBe(6);

    const wrap = zeros();
    wrap[5] = 12;
    const wrapResult = successful(sowModern(modernWith(wrap), 5));
    expect(wrapResult.pits[5]).toBe(1);
    expect(counterTotal(wrapResult.pits)).toBe(12);
  });

  it('rejects clockwise, opponent, empty, non-integer, non-finite and out-of-range moves atomically', () => {
    const initial = createModernGame();
    const snapshot = structuredClone(initial);
    for (const pit of [-1, 12, 1.5, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(sowModern(initial, pit)).toMatchObject({ ok: false, error: { code: 'invalid-pit' } });
    }
    expect(sowModern(initial, 0, 'clockwise')).toMatchObject({ ok: false, error: { code: 'wrong-direction' } });
    expect(sowModern(initial, 6)).toMatchObject({ ok: false, error: { code: 'opponent-pit' } });
    const empty = zeros();
    empty[0] = 1;
    expect(sowModern(modernWith(empty), 1)).toMatchObject({ ok: false, error: { code: 'empty-pit' } });
    expect(initial).toEqual(snapshot);
  });

  it('alternates ordinary turns, honours a configured opener, and locks a finished game', () => {
    const initial = createModernGame({ firstPlayer: 1 });
    expect(modernLegalPits(initial)).toEqual([6, 7, 8, 9, 10, 11]);
    const after = successful(sowModern(initial, 6));
    expect(after.currentPlayer).toBe(0);
    expect(after.turn).toBe(2);
    const finished = modernWith(zeros(), { phase: 'finished', result: 0 });
    expect(sowModern(finished, 0)).toMatchObject({ ok: false, error: { code: 'wrong-phase' } });
    expect(modernLegalPits(finished)).toEqual([]);
  });

  it('awards remaining counters to the side still able to move and computes the winner', () => {
    const pits = zeros();
    pits[0] = 1;
    pits[1] = 3;
    pits[6] = 5;
    const result = successful(sowModern(modernWith(pits, { captured: [2, 0] }), 0));
    expect(result.phase).toBe('finished');
    expect(result.captured).toEqual([6, 5]);
    expect(result.pits).toEqual(zeros());
    expect(result.result).toBe(0);
    expect(result.captured[0] + result.captured[1]).toBe(11);
  });

  it('supports an equal-capture draw rather than inventing a territorial winner', () => {
    const pits = zeros();
    pits[0] = 1;
    pits[1] = 3;
    const result = successful(sowModern(modernWith(pits, { captured: [20, 24] }), 0));
    expect(result.phase).toBe('finished');
    expect(result.captured).toEqual([24, 24]);
    expect(result.result).toBe('draw');
  });

  it('applies the disclosed repeated-position safeguard without silently capturing the remainder', () => {
    const pits = zeros();
    pits[0] = 1;
    pits[2] = 1;
    pits[6] = 1;
    const repeated = zeros();
    repeated[1] = 1;
    repeated[2] = 1;
    repeated[6] = 1;
    const result = successful(sowModern(modernWith(pits, {
      positionHistory: [`1:0:0:${repeated.join(',')}`],
    }), 0));
    expect(result.phase).toBe('finished');
    expect(result.result).toBe('draw');
    expect(counterTotal(result.pits)).toBe(3);
    expect(result.events.at(-1)?.message).toContain('digital stalemate safeguard');
  });

  it('rejects an exact non-terminating modern relay atomically in a 48-counter position', () => {
    const pits = [4, 3, 3, 8, 4, 8, 0, 3, 6, 4, 2, 3];
    expect(counterTotal(pits)).toBe(48);
    const state = modernWith(pits);
    const snapshot = structuredClone(state);
    const result = sowModern(state, 4);
    expect(result).toMatchObject({ ok: false, error: { code: 'non-terminating-relay' } });
    expect(state).toEqual(snapshot);
  });

  it('is deterministic and does not mutate a prior modern position', () => {
    const state = createModernGame();
    const snapshot = structuredClone(state);
    const first = sowModern(state, 2);
    const second = sowModern(state, 2);
    expect(first).toEqual(second);
    expect(state).toEqual(snapshot);
  });
});

describe('QA: Pankhurst opening, sowing, wegs and passing', () => {
  it.each([
    {
      player: 0 as const,
      pits: [4, 3, 5, 3, 5, 3, 5, 3, 5, 3, 5, 4],
      weg: 11,
      second: 1 as const,
    },
    {
      player: 1 as const,
      pits: [4, 5, 3, 5, 3, 5, 3, 5, 3, 5, 3, 4],
      weg: 0,
      second: 0 as const,
    },
  ])('performs the mirrored documented opening for Player $player', ({ player, pits, weg, second }) => {
    const state = createPankhurstGame({ firstPlayer: player });
    const result = successful(performOpening(state));
    expect(result.pits).toEqual(pits);
    expect(result.wegOwners[weg]).toBe(player);
    expect(result.wegOwners.filter((owner) => owner !== null)).toHaveLength(1);
    expect(result.currentPlayer).toBe(second);
    expect(result.phase).toBe('playing');
    expect(counterTotal(result.pits)).toBe(48);
    expect(performOpening(result)).toMatchObject({ ok: false, error: { code: 'wrong-phase' } });
  });

  it('requires the prescribed opening before ordinary play and a complete four-per-pit refill', () => {
    const initial = createPankhurstGame();
    expect(sowPankhurst(initial, 0)).toMatchObject({ ok: false, error: { code: 'wrong-phase' } });
    const incomplete = { ...initial, pits: Array(12).fill(3) };
    expect(performOpening(incomplete)).toMatchObject({ ok: false, error: { code: 'wrong-phase' } });
    expect(initial.pits).toEqual(Array(12).fill(4));
  });

  it('creates a weg at a final four without applying modern capture-fours scoring', () => {
    const pits = zeros();
    pits[0] = 1;
    pits[1] = 3;
    pits[6] = 1;
    const result = successful(sowPankhurst(pankhurstWith({ pits }), 0));
    expect(result.pits[1]).toBe(4);
    expect(result.wegOwners[1]).toBe(0);
    expect(result.captured).toEqual([0, 0]);
    expect(result.currentPlayer).toBe(1);
  });

  it('relays occupied final holes and stops only at an empty unmarked hole', () => {
    const pits = zeros();
    pits[0] = 1;
    pits[1] = 2;
    pits[6] = 1;
    const result = successful(sowPankhurst(pankhurstWith({ pits }), 0));
    expect(result.pits).toEqual([0, 0, 1, 1, 1, 0, 1, 0, 0, 0, 0, 0]);
    expect(result.captured).toEqual([0, 0]);
    expect(result.wegOwners).toEqual(noWegs());
  });

  it('rejects an exact non-terminating relay atomically in a 48-counter position', () => {
    const pits = [2, 1, 5, 7, 6, 7, 5, 2, 6, 0, 4, 3];
    expect(counterTotal(pits)).toBe(48);
    const state = pankhurstWith({ pits });
    const snapshot = structuredClone(state);
    const result = sowPankhurst(state, 5);
    expect(result).toMatchObject({ ok: false, error: { code: 'non-terminating-relay' } });
    expect(state).toEqual(snapshot);
  });

  it('captures the final counter plus one from an opponent weg and keeps the sowing turn', () => {
    const pits = zeros();
    pits[0] = 1;
    pits[1] = 4;
    pits[2] = 1;
    pits[6] = 1;
    const wegOwners = noWegs();
    wegOwners[1] = 1;
    const result = successful(sowPankhurst(pankhurstWith({ pits, wegOwners }), 0));
    expect(result.pits[1]).toBe(3);
    expect(result.captured).toEqual([2, 0]);
    expect(result.wegOwners[1]).toBe(1);
    expect(result.currentPlayer).toBe(0);
    expect(result.turn).toBe(2);
  });

  it('does not claim a two-counter capture when an opponent weg was empty', () => {
    const pits = zeros();
    pits[0] = 1;
    pits[1] = 0;
    pits[2] = 1;
    pits[6] = 1;
    const wegOwners = noWegs();
    wegOwners[1] = 1;
    const result = sowPankhurst(pankhurstWith({ pits, wegOwners }), 0);
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.state.captured).toEqual([1, 0]);
    const capture = result.events.find((event) => event.kind === 'capture');
    expect(capture).toMatchObject({ counters: 1 });
    // The source does not supply an extra weg counter in this boundary case.
    // Feedback must not say "final counter plus" another counter when only one moved.
    expect(capture?.message).not.toContain('plus');
  });

  it('leaves a last counter in the sower’s own weg and does not capture it', () => {
    const pits = zeros();
    pits[0] = 1;
    pits[1] = 4;
    pits[6] = 1;
    const wegOwners = noWegs();
    wegOwners[1] = 0;
    const result = successful(sowPankhurst(pankhurstWith({ pits, wegOwners }), 0));
    expect(result.pits[1]).toBe(5);
    expect(result.captured).toEqual([0, 0]);
    expect(result.currentPlayer).toBe(1);
  });

  it('enforces direction, phase, hole ownership, occupied holes and owned-weg restrictions', () => {
    const initial = pankhurstWith();
    expect(sowPankhurst(initial, 0, 'clockwise')).toMatchObject({ ok: false, error: { code: 'wrong-direction' } });
    expect(sowPankhurst(initial, 6)).toMatchObject({ ok: false, error: { code: 'unowned-hole' } });
    for (const pit of [-1, 12, 2.2, Number.NaN]) {
      expect(sowPankhurst(initial, pit)).toMatchObject({ ok: false, error: { code: 'invalid-pit' } });
    }
    const pits = zeros();
    pits[0] = 4;
    const wegOwners = noWegs();
    wegOwners[0] = 0;
    const blocked = pankhurstWith({ pits, wegOwners });
    expect(sowPankhurst(blocked, 0)).toMatchObject({ ok: false, error: { code: 'owned-weg' } });
    expect(pankhurstLegalPits(blocked)).toEqual([]);
    expect(sowPankhurst(pankhurstWith({ pits: zeros() }), 0)).toMatchObject({ ok: false, error: { code: 'empty-pit' } });
  });

  it('makes passing mandatory only for a blocked player and permits later re-entry', () => {
    const movable = pankhurstWith();
    expect(canPass(movable)).toBe(false);
    expect(passPankhurst(movable)).toMatchObject({ ok: false, error: { code: 'pass-not-allowed' } });

    const pits = zeros();
    pits[6] = 1;
    const blocked = pankhurstWith({ pits });
    expect(canPass(blocked)).toBe(true);
    const passed = successful(passPankhurst(blocked));
    expect(passed.currentPlayer).toBe(1);
    expect(passed.turn).toBe(2);

    const reentry = pankhurstWith({ currentPlayer: 1, pits: [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] });
    expect(canPass(reentry)).toBe(true);
    expect(successful(passPankhurst(reentry)).currentPlayer).toBe(0);
  });

  it('collects wegs and enters refill only when neither side has a legal move', () => {
    const pits = zeros();
    pits[0] = 1;
    pits[1] = 1;
    pits[6] = 4;
    const wegOwners = noWegs();
    wegOwners[1] = 1;
    wegOwners[6] = 1;
    const result = successful(sowPankhurst(pankhurstWith({
      pits,
      wegOwners,
      captured: [2, 40],
    }), 0));
    expect(result.phase).toBe('round-summary');
    expect(result.captured).toEqual([4, 44]);
    expect(counterTotal(result.pits)).toBe(0);
    expect(result.refill?.counters).toEqual([4, 44]);

    const bothBlocked = pankhurstWith({ pits: zeros(), captured: [24, 24] });
    expect(canPass(bothBlocked)).toBe(false);
    const summary = successful(passPankhurst(bothBlocked));
    expect(summary.phase).toBe('round-summary');
    expect(summary.refill?.counters).toEqual([24, 24]);
  });
});

describe('QA: Pankhurst refill accounting, territory and match outcomes', () => {
  it('handles every integer 48-counter split without losing a counter or remainder case', () => {
    for (let first = 0; first <= 48; first += 1) {
      const counters = [first, 48 - first] as const;
      const plan = createRefillPlan(counters);
      expect(plan.baseHoles[0] * 4 + plan.remainders[0]).toBe(first);
      expect(plan.baseHoles[1] * 4 + plan.remainders[1]).toBe(48 - first);
      expect(plan.remainders[0] + plan.remainders[1]).toBeLessThanOrEqual(4);
      const pair = plan.remainders.join('/');
      if (pair === '3/1') expect(plan.resolution).toEqual({ kind: 'cede', recipient: 0, donor: 1 });
      else if (pair === '1/3') expect(plan.resolution).toEqual({ kind: 'cede', recipient: 1, donor: 0 });
      else if (pair === '2/2') expect(plan.resolution.kind).toBe('lots');
      else {
        expect(pair).toBe('0/0');
        expect(plan.resolution.kind).toBe('none');
      }
    }
  });

  function summary(counters: readonly [number, number], openingPlayer: Player = 0): PankhurstState {
    return pankhurstWith({
      phase: 'round-summary',
      pits: zeros(),
      captured: counters,
      refill: createRefillPlan(counters),
      openingPlayer,
      currentPlayer: openingPlayer,
      lotState: 987654321,
    });
  }

  it.each([
    { counters: [27, 21] as const, holes: [7, 5] as const, recipient: 0, donor: 1 },
    { counters: [21, 27] as const, holes: [5, 7] as const, recipient: 1, donor: 0 },
    { counters: [25, 23] as const, holes: [6, 6] as const, recipient: 1, donor: 0 },
    { counters: [23, 25] as const, holes: [6, 6] as const, recipient: 0, donor: 1 },
  ])('cedes exactly one for $counters and stocks all twelve holes', ({ counters, holes, recipient, donor }) => {
    const result = successful(resolvePankhurstRound(summary(counters)));
    expect(result.lastRefill?.resolution).toEqual({ kind: 'cede', recipient, donor });
    expect(result.lastRefill?.finalHoles).toEqual(holes);
    expect(ownedHoleSummary(result)).toEqual(holes);
    expect(holes[0] + holes[1]).toBe(12);
    expect(result.pits).toEqual(Array(12).fill(4));
    expect(result.captured).toEqual([0, 0]);
  });

  it('uses both 2-counter remainders for one jointly stocked hole and a repeatable digital lot', () => {
    const before = summary([26, 22]);
    const expected = drawLot(before.lotState);
    const first = successful(resolvePankhurstRound(before));
    const replay = successful(resolvePankhurstRound(before));
    expect(first).toEqual(replay);
    expect(first.lastRefill?.lotWinner).toBe(expected.winner);
    expect(first.lastRefill?.lotSeed).toBe(before.lotState);
    expect(first.lotState).toBe(expected.nextSeed);
    const holes: readonly [number, number] = expected.winner === 0 ? [7, 5] : [6, 6];
    expect(first.lastRefill?.finalHoles).toEqual(holes);
    expect(ownedHoleSummary(first)).toEqual(holes);
    expect(holes[0] + holes[1]).toBe(12);
  });

  it('transfers territory while retaining existing holes where possible', () => {
    const customOwners: Player[] = [0, 1, 0, 1, 0, 1, 1, 1, 0, 0, 0, 0];
    expect(customOwners.filter((owner) => owner === 0)).toHaveLength(7);
    const gain = successful(resolvePankhurstRound({ ...summary([32, 16]), holeOwners: customOwners }));
    expect(ownedHoleSummary(gain)).toEqual([8, 4]);
    for (const pit of [0, 2, 4, 8, 9, 10, 11]) expect(gain.holeOwners[pit]).toBe(0);

    const loss = successful(resolvePankhurstRound({ ...summary([16, 32]), holeOwners: customOwners }));
    expect(ownedHoleSummary(loss)).toEqual([4, 8]);
    expect(loss.holeOwners.filter((owner) => owner === 0)).toHaveLength(4);
  });

  it('alternates the prescribed opener and gives the first ordinary move to the other player', () => {
    const secondRound = successful(resolvePankhurstRound(summary([28, 20], 0)));
    expect(secondRound.openingPlayer).toBe(1);
    expect(secondRound.currentPlayer).toBe(1);
    const openedBySecond = successful(performOpening(secondRound));
    expect(openedBySecond.currentPlayer).toBe(0);

    const thirdSummary: PankhurstState = {
      ...secondRound,
      phase: 'round-summary',
      pits: zeros(),
      captured: [20, 28],
      refill: createRefillPlan([20, 28]),
    };
    const thirdRound = successful(resolvePankhurstRound(thirdSummary));
    expect(thirdRound.openingPlayer).toBe(0);
    expect(successful(performOpening(thirdRound)).currentPlayer).toBe(1);
  });

  it.each([
    { counters: [48, 0] as const, winner: 0 as const, holes: [12, 0] },
    { counters: [0, 48] as const, winner: 1 as const, holes: [0, 12] },
  ])('ends the territorial match for $counters', ({ counters, winner, holes }) => {
    const result = successful(resolvePankhurstRound(summary(counters)));
    expect(result.phase).toBe('finished');
    expect(result.result).toBe(winner);
    expect(ownedHoleSummary(result)).toEqual(holes);
    expect(resolvePankhurstRound(result)).toMatchObject({ ok: false, error: { code: 'wrong-phase' } });
    expect(performOpening(result)).toMatchObject({ ok: false, error: { code: 'wrong-phase' } });
  });

  it('rejects refill outside round summary without changing the position', () => {
    const state = createPankhurstGame();
    expect(resolvePankhurstRound(state)).toMatchObject({ ok: false, error: { code: 'wrong-phase' } });
    expect(state.pits).toEqual(Array(12).fill(4));
  });
});

describe('QA: seeded integration playouts and regression properties', () => {
  it('plays 25 modern games to a conserved win or draw within the move bound', () => {
    for (let seed = 1; seed <= 25; seed += 1) {
      let state = createModernGame();
      const random = randomGenerator(seed);
      let moves = 0;
      while (state.phase === 'playing' && moves < 2000) {
        const legal = modernLegalPits(state);
        expect(legal.length).toBeGreaterThan(0);
        const pit = legal[Math.floor(random() * legal.length)];
        expect(pit).toBeDefined();
        const before = structuredClone(state);
        const result = sowModern(state, pit ?? 0);
        expect(result.ok).toBe(true);
        if (!result.ok) break;
        expect(state).toEqual(before);
        state = result.state;
        expect(counterTotal(state.pits) + state.captured[0] + state.captured[1]).toBe(48);
        moves += 1;
      }
      expect(moves, `modern seed ${seed}`).toBeLessThan(2000);
      expect(state.phase, `modern seed ${seed}`).toBe('finished');
      expect(state.result).not.toBeNull();
    }
  });

  it('plays 20 seeded Pankhurst matches through openings, passes and refills without counter loss', () => {
    let observedWholePositionRepetition = false;
    for (let seed = 1; seed <= 20; seed += 1) {
      let state = createPankhurstGame({ lotSeed: seed });
      const random = randomGenerator(seed);
      const seen = new Set<string>();
      let actions = 0;
      while (state.phase !== 'finished' && actions < 5000) {
        const positionKey = [state.phase, state.currentPlayer, state.pits.join(','), state.captured.join(','), state.wegOwners.join(',')].join(':');
        if (seen.has(positionKey)) {
          observedWholePositionRepetition = true;
          // Pankhurst gives no traditional whole-position repetition outcome.
          // Repeating a position must not itself fabricate a traditional winner.
          expect(state.result).toBeNull();
        }
        seen.add(positionKey);
        let result: ReturnType<typeof opening>;
        if (state.phase === 'opening') result = opening(state);
        else if (state.phase === 'round-summary') result = resolveRound(state);
        else if (canPass(state)) result = pass(state);
        else {
          const legal = legalPits(state);
          expect(legal.length, `seed ${seed}, action ${actions}`).toBeGreaterThan(0);
          const pit = legal[Math.floor(random() * legal.length)];
          result = sow(state, pit ?? 0) as ReturnType<typeof opening>;
        }
        expect(result.ok).toBe(true);
        if (!result.ok) break;
        state = result.state;
        expect(counterTotal(state.pits) + state.captured[0] + state.captured[1]).toBe(48);
        actions += 1;
      }
      expect(actions, `Pankhurst seed ${seed}`).toBeLessThan(5000);
      expect(state.phase, `Pankhurst seed ${seed}`).toBe('finished');
      expect(state.result).not.toBeNull();
      expect(ownedHoleSummary(state)).toContain(0);
      expect(state.lastRefill).not.toBeNull();
    }
    expect(observedWholePositionRepetition).toBe(true);
  });
});
