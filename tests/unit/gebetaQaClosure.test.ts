import { describe, expect, it } from 'vitest';
import { counterTotal } from '../../src/games/gebeta/board';
import {
  createPankhurstGame,
  createRefillPlan,
  ownedHoleSummary,
  pankhurstLegalPits,
  resolvePankhurstRound,
  sowPankhurst,
} from '../../src/games/gebeta/pankhurst';
import type { PankhurstState, Player } from '../../src/games/gebeta/types';

function emptyOpponentWegState(): PankhurstState {
  const pits = Array<number>(12).fill(0);
  pits[0] = 1;
  pits[2] = 1;
  pits[6] = 1;
  const wegOwners = Array<Player | null>(12).fill(null);
  wegOwners[1] = 1;
  return { ...createPankhurstGame(), phase: 'playing', pits, wegOwners };
}

describe('QA cycle 2 closure: empty opponent weg and terminal refill', () => {
  it('reports exactly one captured counter and labels the retained extra sow as the digital empty-weg interpretation', () => {
    const before = emptyOpponentWegState();
    const snapshot = structuredClone(before);
    expect(before.pits[1]).toBe(0);
    expect(before.wegOwners[1]).toBe(1);

    const result = sowPankhurst(before, 0);
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    const capture = result.events.find((event) => event.kind === 'capture');
    expect(result.state.captured).toEqual([1, 0]);
    expect(result.state.pits[1]).toBe(0);
    expect(result.state.wegOwners[1]).toBe(1);
    expect(result.state.currentPlayer).toBe(0);
    expect(capture).toMatchObject({ player: 0, pit: 1, counters: 1 });
    expect(capture?.message).toContain('captures only the final counter because no additional weg counter was available');
    expect(capture?.message).toContain('under the disclosed digital empty-weg interpretation, they may sow again');
    expect(capture?.message).not.toContain('plus');
    expect(counterTotal(result.state.pits) + result.state.captured[0] + result.state.captured[1]).toBe(3);
    expect(before).toEqual(snapshot);
  });

  it('keeps the collected terminal position, stores and refill details instead of creating an active 48-counter round', () => {
    const before: PankhurstState = {
      ...createPankhurstGame(),
      phase: 'round-summary',
      pits: Array(12).fill(0),
      captured: [48, 0],
      refill: createRefillPlan([48, 0]),
      round: 4,
      turn: 87,
      openingPlayer: 1,
      currentPlayer: 0,
    };
    const snapshot = structuredClone(before);
    const result = resolvePankhurstRound(before);
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.state.phase).toBe('finished');
    expect(result.state.result).toBe(0);
    expect(result.state.pits).toEqual(before.pits);
    expect(counterTotal(result.state.pits)).toBe(0);
    expect(result.state.pits).not.toEqual(Array(12).fill(4));
    expect(result.state.captured).toEqual([48, 0]);
    expect(result.state.refill).toBeNull();
    expect(result.state.lastRefill).toMatchObject({
      round: 4,
      counters: [48, 0],
      baseHoles: [12, 0],
      remainders: [0, 0],
      finalHoles: [12, 0],
      resolution: { kind: 'none' },
    });
    expect(ownedHoleSummary(result.state)).toEqual([12, 0]);
    expect(result.state.round).toBe(4);
    expect(result.state.turn).toBe(87);
    expect(result.state.openingPlayer).toBe(1);
    expect(pankhurstLegalPits(result.state)).toEqual([]);
    expect(counterTotal(result.state.pits) + result.state.captured[0] + result.state.captured[1]).toBe(48);
    expect(before).toEqual(snapshot);
  });
});
