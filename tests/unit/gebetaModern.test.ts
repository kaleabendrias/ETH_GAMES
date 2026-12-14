import { describe, expect, it } from 'vitest';
import { counterTotal } from '../../src/games/gebeta/board';
import {
  createModernGame,
  modernLegalPits,
  sowModern,
} from '../../src/games/gebeta/modern';
import type { ModernState } from '../../src/games/gebeta/types';

function modernWith(pits: readonly number[], overrides: Partial<ModernState> = {}): ModernState {
  return { ...createModernGame(), ...overrides, pits: [...pits] };
}

function emptyPits(): number[] {
  return Array<number>(12).fill(0);
}

describe('modern Gebeta setup and action validation', () => {
  it('starts with twelve four-counter pits, 48 counters and six legal moves', () => {
    const state = createModernGame();
    expect(state.pits).toHaveLength(12);
    expect(state.pits.every((count) => count === 4)).toBe(true);
    expect(counterTotal(state.pits)).toBe(48);
    expect(modernLegalPits(state)).toEqual([0, 1, 2, 3, 4, 5]);
    expect(state.captured).toEqual([0, 0]);
  });

  it('rejects clockwise, opponent, empty and out-of-range actions without mutation', () => {
    const state = createModernGame();
    const empty = emptyPits();
    empty[0] = 1;
    const emptyState = modernWith(empty);

    expect(sowModern(state, 0, 'clockwise')).toMatchObject({ ok: false, error: { code: 'wrong-direction' } });
    expect(sowModern(state, 6)).toMatchObject({ ok: false, error: { code: 'opponent-pit' } });
    expect(sowModern(emptyState, 1)).toMatchObject({ ok: false, error: { code: 'empty-pit' } });
    expect(sowModern(state, 12)).toMatchObject({ ok: false, error: { code: 'invalid-pit' } });
    expect(state.pits).toEqual(Array(12).fill(4));
  });

  it('lifts the whole selected pit rather than allowing a partial sow', () => {
    const state = createModernGame();
    const result = sowModern(state, 0);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.state.pits[0]).not.toBe(4);
      expect(counterTotal(result.state.pits) + result.state.captured[0] + result.state.captured[1]).toBe(48);
      expect(result.events[0]).toMatchObject({ counters: 4 });
    }
    expect(state.pits).toEqual(Array(12).fill(4));
  });

  it('rejects sowing after the result is settled', () => {
    const state = modernWith(Array(12).fill(4), { phase: 'finished', result: 0 });
    expect(sowModern(state, 0)).toMatchObject({ ok: false, error: { code: 'wrong-phase' } });
  });
});

describe('modern relay sowing and capture-fours', () => {
  it('captures a last-counter four for the sower on their own row', () => {
    const pits = emptyPits();
    pits[0] = 1;
    pits[1] = 3;
    pits[2] = 1;
    pits[6] = 1;
    const result = sowModern(modernWith(pits), 0);

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.state.pits[1]).toBe(0);
      expect(result.state.captured).toEqual([4, 0]);
      expect(result.state.currentPlayer).toBe(1);
      expect(result.events.some((event) => event.kind === 'capture' && event.player === 0)).toBe(true);
    }
  });

  it('captures a last-counter four for the sower on the opponent row', () => {
    const pits = emptyPits();
    pits[0] = 1;
    pits[5] = 1;
    pits[6] = 3;
    pits[7] = 1;
    const result = sowModern(modernWith(pits), 5);

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.state.pits[6]).toBe(0);
      expect(result.state.captured).toEqual([4, 0]);
      expect(result.events.at(-1)?.message).toContain('last counter makes four');
    }
  });

  it('awards an intermediate relay four to the hole owner, not automatically to the sower', () => {
    const pits = emptyPits();
    pits[0] = 1;
    pits[5] = 2;
    pits[6] = 3;
    pits[8] = 1;
    const result = sowModern(modernWith(pits), 5);

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.state.pits[6]).toBe(0);
      expect(result.state.pits[7]).toBe(1);
      expect(result.state.captured).toEqual([0, 4]);
      expect(result.events.find((event) => event.kind === 'capture')?.message).toContain('its owner');
    }
  });

  it('relays all counters from an occupied final pit and stops on an empty pit', () => {
    const pits = emptyPits();
    pits[0] = 1;
    pits[1] = 2;
    pits[6] = 1;
    const result = sowModern(modernWith(pits), 0);

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.state.pits.slice(0, 6)).toEqual([0, 0, 1, 1, 1, 0]);
      expect(result.events.some((event) => event.kind === 'relay' && event.counters === 3)).toBe(true);
      expect(result.state.currentPlayer).toBe(1);
    }
  });

  it('does not capture a pit that reaches five instead of exactly four', () => {
    const pits = emptyPits();
    pits[0] = 1;
    pits[5] = 1;
    pits[6] = 4;
    const result = sowModern(modernWith(pits), 5);

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.state.captured).toEqual([0, 0]);
      expect(result.state.pits[6]).toBe(0); // Five were relayed onward.
      expect(result.state.pits.slice(7, 12)).toEqual([1, 1, 1, 1, 1]);
    }
  });

  it('includes the starting pit when a long sowing wraps around the circuit', () => {
    const pits = emptyPits();
    pits[5] = 12;
    const result = sowModern(modernWith(pits), 5);

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.state.pits[5]).toBe(1);
      expect(counterTotal(result.state.pits)).toBe(12);
    }
  });

  it('is deterministic and never mutates the input position', () => {
    const state = createModernGame();
    const snapshot = structuredClone(state);
    const first = sowModern(state, 2);
    const second = sowModern(state, 2);
    expect(first).toEqual(second);
    expect(state).toEqual(snapshot);
  });
});

describe('modern round exhaustion and scoring', () => {
  it('awards remaining board counters to the player who can still move', () => {
    const pits = emptyPits();
    pits[0] = 1;
    pits[1] = 3;
    pits[6] = 5;
    const result = sowModern(modernWith(pits, { captured: [2, 0] }), 0);

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.state.phase).toBe('finished');
      expect(result.state.captured).toEqual([6, 5]);
      expect(counterTotal(result.state.pits)).toBe(0);
      expect(result.state.result).toBe(0);
      expect(result.events.at(-1)?.message).toContain('modern capture-fours');
    }
  });

  it('uses the disclosed repeated-position safeguard without discarding board counters', () => {
    const pits = emptyPits();
    pits[0] = 1;
    pits[2] = 1;
    pits[6] = 1;
    const after = emptyPits();
    after[1] = 1;
    after[2] = 1;
    after[6] = 1;
    const state = modernWith(pits, { positionHistory: [`1:0:0:${after.join(',')}`] });
    const result = sowModern(state, 0);

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.state.phase).toBe('finished');
      expect(result.state.result).toBe('draw');
      expect(counterTotal(result.state.pits)).toBe(3);
      expect(result.events.at(-1)?.message).toContain('digital stalemate safeguard');
    }
  });

  it('supports a draw when final captured tallies are equal', () => {
    const pits = emptyPits();
    pits[0] = 1;
    pits[1] = 3;
    const result = sowModern(modernWith(pits, { captured: [20, 24] }), 0);

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.state.phase).toBe('finished');
      expect(result.state.captured).toEqual([24, 24]);
      expect(result.state.result).toBe('draw');
    }
  });
});
