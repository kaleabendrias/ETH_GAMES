import { describe, expect, it } from 'vitest';
import { counterTotal, initialHoleOwners } from '../../src/games/gebeta/board';
import {
  createPankhurstGame,
  createRefillPlan,
  drawLot,
  openingPath,
  ownedHoleSummary,
  pankhurstLegalPits,
  passPankhurst,
  performOpening,
  resolvePankhurstRound,
  sowPankhurst,
} from '../../src/games/gebeta/pankhurst';
import type { PankhurstState } from '../../src/games/gebeta/types';

function zeros(): number[] {
  return Array<number>(12).fill(0);
}

function noWegs(): (0 | 1 | null)[] {
  return Array<0 | 1 | null>(12).fill(null);
}

function pankhurstWith(overrides: Partial<PankhurstState> = {}): PankhurstState {
  return { ...createPankhurstGame(), phase: 'playing', ...overrides };
}

describe('Pankhurst setup and prescribed opening', () => {
  it('starts each round position with twelve four-counter pits and 48 counters', () => {
    const state = createPankhurstGame();
    expect(state.phase).toBe('opening');
    expect(state.pits).toEqual(Array(12).fill(4));
    expect(counterTotal(state.pits)).toBe(48);
    expect(ownedHoleSummary(state)).toEqual([6, 6]);
  });

  it.each([0, 1] as const)('performs the complete 5/3 opening for Player %i and creates the opponent weg', (player) => {
    const state = createPankhurstGame({ firstPlayer: player });
    const result = performOpening(state);
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    const path = openingPath(player);
    const original = path[0];
    const wegPit = path[11];
    expect(original).toBeDefined();
    expect(wegPit).toBeDefined();
    if (original === undefined || wegPit === undefined) return;

    expect(result.state.pits[original]).toBe(4);
    expect(result.state.pits[wegPit]).toBe(4);
    expect(result.state.wegOwners[wegPit]).toBe(player);
    expect(counterTotal(result.state.pits)).toBe(48);
    expect(result.state.currentPlayer).toBe(player === 0 ? 1 : 0);
    for (let index = 1; index < 10; index += 2) {
      const threePit = path[index];
      const fivePit = path[index + 1];
      if (threePit !== undefined && fivePit !== undefined) {
        expect(result.state.pits[threePit]).toBe(3);
        expect(result.state.pits[fivePit]).toBe(5);
      }
    }
  });

  it('does not allow the opening twice or during ordinary play', () => {
    const opened = performOpening(createPankhurstGame());
    expect(opened.ok).toBe(true);
    if (opened.ok) {
      expect(performOpening(opened.state)).toMatchObject({ ok: false, error: { code: 'wrong-phase' } });
      expect(opened.state.pits).toEqual([4, 3, 5, 3, 5, 3, 5, 3, 5, 3, 5, 4]);
    }
  });
});

describe('Pankhurst move validation, relay and wegs', () => {
  it('rejects clockwise, unowned, empty and owned-weg moves with explanations', () => {
    const state = pankhurstWith();
    expect(sowPankhurst(state, 0, 'clockwise')).toMatchObject({ ok: false, error: { code: 'wrong-direction' } });
    expect(sowPankhurst(state, 6)).toMatchObject({ ok: false, error: { code: 'unowned-hole' } });
    expect(sowPankhurst(pankhurstWith({ pits: zeros() }), 0)).toMatchObject({ ok: false, error: { code: 'empty-pit' } });

    const wegs = noWegs();
    wegs[0] = 0;
    const pits = zeros();
    pits[0] = 4;
    pits[1] = 1;
    const ownedWeg = pankhurstWith({ pits, wegOwners: wegs });
    const rejection = sowPankhurst(ownedWeg, 0);
    expect(rejection).toMatchObject({ ok: false, error: { code: 'owned-weg' } });
    if (!rejection.ok) expect(rejection.error.message).toMatch(/may not sow from a weg/i);
    expect(ownedWeg.pits).toEqual(pits);
  });

  it('creates a weg when the final counter makes exactly four', () => {
    const pits = zeros();
    pits[0] = 1;
    pits[1] = 3;
    pits[6] = 1;
    const result = sowPankhurst(pankhurstWith({ pits }), 0);

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.state.pits[1]).toBe(4);
      expect(result.state.wegOwners[1]).toBe(0);
      expect(result.state.currentPlayer).toBe(1);
      expect(result.events.some((event) => event.kind === 'weg')).toBe(true);
    }
  });

  it('relays an occupied final pit and ends only when the final counter enters an empty pit', () => {
    const pits = zeros();
    pits[0] = 1;
    pits[1] = 2;
    pits[6] = 1;
    const result = sowPankhurst(pankhurstWith({ pits }), 0);

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.state.pits.slice(0, 6)).toEqual([0, 0, 1, 1, 1, 0]);
      expect(result.events.some((event) => event.kind === 'relay' && event.counters === 3)).toBe(true);
      expect(result.state.currentPlayer).toBe(1);
    }
  });

  it('captures two from an opponent weg and grants another sow', () => {
    const pits = zeros();
    pits[0] = 1;
    pits[1] = 4;
    pits[2] = 1;
    pits[6] = 1;
    const wegs = noWegs();
    wegs[1] = 1;
    const result = sowPankhurst(pankhurstWith({ pits, wegOwners: wegs }), 0);

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.state.pits[1]).toBe(3);
      expect(result.state.captured).toEqual([2, 0]);
      expect(result.state.currentPlayer).toBe(0);
      expect(result.state.wegOwners[1]).toBe(1);
      expect(result.events.at(-1)?.message).toContain('may sow again');
    }
  });

  it('captures only the available final counter when an opponent weg is empty', () => {
    const pits = zeros();
    pits[0] = 1;
    pits[1] = 0;
    pits[2] = 1;
    pits[6] = 1;
    const wegs = noWegs();
    wegs[1] = 1;
    const result = sowPankhurst(pankhurstWith({ pits, wegOwners: wegs }), 0);

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.state.captured).toEqual([1, 0]);
      expect(result.state.pits[1]).toBe(0);
    }
  });

  it('leaves a final counter in the sower’s own weg and ends the turn without capture', () => {
    const pits = zeros();
    pits[0] = 1;
    pits[1] = 4;
    pits[6] = 1;
    const wegs = noWegs();
    wegs[1] = 0;
    const result = sowPankhurst(pankhurstWith({ pits, wegOwners: wegs }), 0);

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.state.pits[1]).toBe(5);
      expect(result.state.captured).toEqual([0, 0]);
      expect(result.state.currentPlayer).toBe(1);
    }
  });
});

describe('Pankhurst passing', () => {
  it('rejects a pass while any legal owned hole can be sown', () => {
    const pits = zeros();
    pits[0] = 1;
    expect(passPankhurst(pankhurstWith({ pits }))).toMatchObject({ ok: false, error: { code: 'pass-not-allowed' } });
  });

  it('passes only a blocked player and permits later re-entry', () => {
    const pits = zeros();
    pits[6] = 1;
    const blocked = pankhurstWith({ pits });
    expect(pankhurstLegalPits(blocked)).toEqual([]);
    const passed = passPankhurst(blocked);
    expect(passed.ok).toBe(true);
    if (passed.ok) expect(passed.state.currentPlayer).toBe(1);

    const returnState = pankhurstWith({ ...blocked, currentPlayer: 1, pits: [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] });
    const returned = passPankhurst(returnState);
    expect(returned.ok).toBe(true);
    if (returned.ok) expect(returned.state.currentPlayer).toBe(0);
  });
});

describe('Pankhurst round collection and remainder planning', () => {
  it('collects wegs when no moves remain and opens the refill summary', () => {
    const pits = zeros();
    pits[0] = 1;
    pits[1] = 1;
    pits[6] = 4;
    const wegs = noWegs();
    wegs[1] = 1;
    wegs[6] = 1;
    const result = sowPankhurst(pankhurstWith({ pits, wegOwners: wegs, captured: [2, 40] }), 0);

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.state.phase).toBe('round-summary');
      expect(result.state.captured).toEqual([4, 44]);
      expect(result.state.refill).toEqual(createRefillPlan([4, 44]));
      expect(counterTotal(result.state.pits)).toBe(0);
    }
  });

  it.each([
    { counters: [28, 20] as const, holes: [7, 5], resolution: 'none' },
    { counters: [27, 21] as const, holes: [6, 5], resolution: 'cede' },
    { counters: [21, 27] as const, holes: [5, 6], resolution: 'cede' },
    { counters: [26, 22] as const, holes: [6, 5], resolution: 'lots' },
    { counters: [25, 23] as const, holes: [6, 5], resolution: 'cede' },
    { counters: [48, 0] as const, holes: [12, 0], resolution: 'none' },
  ])('plans $counters without dropping counters or remainder cases', ({ counters, holes, resolution }) => {
    const plan = createRefillPlan(counters);
    expect(plan.baseHoles).toEqual(holes);
    expect(plan.resolution.kind).toBe(resolution);
    expect(plan.baseHoles[0] * 4 + plan.remainders[0]).toBe(counters[0]);
    expect(plan.baseHoles[1] * 4 + plan.remainders[1]).toBe(counters[1]);
  });
});

describe('Pankhurst refill, lots and territorial victory', () => {
  function summary(counters: readonly [number, number], seed = 123456): PankhurstState {
    return pankhurstWith({
      phase: 'round-summary',
      captured: counters,
      refill: createRefillPlan(counters),
      lotState: seed,
      openingPlayer: 0,
    });
  }

  it('stocks every hole with four, transfers ownership and alternates the opener', () => {
    const before = summary([28, 20]);
    const result = resolvePankhurstRound(before);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.state.phase).toBe('opening');
      expect(result.state.pits).toEqual(Array(12).fill(4));
      expect(result.state.captured).toEqual([0, 0]);
      expect(ownedHoleSummary(result.state)).toEqual([7, 5]);
      expect(result.state.openingPlayer).toBe(1);
      expect(result.state.round).toBe(2);
      expect(result.state.lastRefill?.finalHoles).toEqual([7, 5]);
    }
    expect(before.holeOwners).toEqual(initialHoleOwners());
  });

  it('cedes one counter to a three-counter remainder, whichever player holds it', () => {
    const first = resolvePankhurstRound(summary([27, 21]));
    const second = resolvePankhurstRound(summary([25, 23]));
    expect(first.ok && first.state.lastRefill?.finalHoles).toEqual([7, 5]);
    expect(second.ok && second.state.lastRefill?.finalHoles).toEqual([6, 6]);
    if (second.ok) expect(second.state.lastRefill?.resolution).toEqual({ kind: 'cede', recipient: 1, donor: 0 });
  });

  it('draws a deterministic lot for 2/2 and advances the lot state', () => {
    const seed = 987654321;
    const expected = drawLot(seed);
    const first = resolvePankhurstRound(summary([26, 22], seed));
    const replay = resolvePankhurstRound(summary([26, 22], seed));
    expect(first).toEqual(replay);
    expect(first.ok).toBe(true);
    if (first.ok) {
      expect(first.state.lastRefill?.lotWinner).toBe(expected.winner);
      expect(first.state.lastRefill?.lotSeed).toBe(seed);
      expect(first.state.lotState).toBe(expected.nextSeed);
      const holes = expected.winner === 0 ? [7, 5] : [6, 6];
      expect(first.state.lastRefill?.finalHoles).toEqual(holes);
      expect(first.events.some((event) => event.kind === 'lot')).toBe(true);
    }
  });

  it.each([
    { counters: [48, 0] as const, winner: 0, holes: [12, 0] },
    { counters: [0, 48] as const, winner: 1, holes: [0, 12] },
  ])('ends the match when refill leaves the opponent with no holes', ({ counters, winner, holes }) => {
    const result = resolvePankhurstRound(summary(counters));
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.state.phase).toBe('finished');
      expect(result.state.result).toBe(winner);
      expect(ownedHoleSummary(result.state)).toEqual(holes);
      expect(result.events.at(-1)?.message).toContain('Pankhurst Shoa/Adigrat');
    }
  });
});
