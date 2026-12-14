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

describe('unified Gebeta engine', () => {
  it('keeps profile setup and legal-row selection separate', () => {
    const modern = createGame('modern');
    const pankhurst = createGame('pankhurst');
    expect(modern.profile).toBe('modern');
    expect(pankhurst.profile).toBe('pankhurst');
    expect(legalPits(modern)).toHaveLength(6);
    expect(legalPits(pankhurst)).toHaveLength(0);
    expect(counterTotal(modern.pits)).toBe(48);
    expect(counterTotal(pankhurst.pits)).toBe(48);
  });

  it('rejects clockwise input through the shared action boundary', () => {
    const result = sow(createGame('modern'), 0, 'clockwise');
    expect(result).toMatchObject({ ok: false, error: { code: 'wrong-direction' } });
  });
});

describe('deterministic complete playouts', () => {
  it('plays a modern game to a conserved scored result', () => {
    let state = createGame('modern');
    let actions = 0;
    while (state.phase === 'playing' && actions < 2000) {
      const legal = legalPits(state);
      expect(legal.length).toBeGreaterThan(0);
      const pit = legal[(actions * 5 + state.turn) % legal.length];
      expect(pit).toBeDefined();
      const result = sow(state, pit ?? 0);
      expect(result.ok).toBe(true);
      if (!result.ok) return;
      state = result.state;
      expect(counterTotal(state.pits) + state.captured[0] + state.captured[1]).toBe(48);
      actions += 1;
    }
    expect(actions).toBeLessThan(2000);
    expect(state.phase).toBe('finished');
    expect(state.captured[0] + state.captured[1]).toBeLessThanOrEqual(48);
    expect(counterTotal(state.pits) + state.captured[0] + state.captured[1]).toBe(48);
    expect(state.result).not.toBeNull();
  });

  it('plays Pankhurst openings, passes and refills without losing counters', () => {
    const state = createGame('pankhurst', { lotSeed: 42 });
    expect(state.profile).toBe('pankhurst');
    if (state.profile !== 'pankhurst') return;
    let pankhurst = state;
    let actions = 0;

    while (pankhurst.phase !== 'finished' && actions < 5000) {
      let result: ReturnType<typeof opening>;
      if (pankhurst.phase === 'opening') {
        result = opening(pankhurst);
      } else if (pankhurst.phase === 'round-summary') {
        result = resolveRound(pankhurst);
      } else if (canPass(pankhurst)) {
        result = pass(pankhurst);
      } else {
        const legal = legalPits(pankhurst);
        expect(legal.length).toBeGreaterThan(0);
        const pit = legal[(actions * 7 + pankhurst.turn) % legal.length];
        result = sow(pankhurst, pit ?? 0) as ReturnType<typeof opening>;
      }

      expect(result.ok).toBe(true);
      if (!result.ok) return;
      pankhurst = result.state;
      const total = counterTotal(pankhurst.pits) + pankhurst.captured[0] + pankhurst.captured[1];
      expect(total).toBe(48);
      actions += 1;
    }

    expect(actions).toBeLessThan(5000);
    expect(pankhurst.phase).toBe('finished');
    expect(pankhurst.result).not.toBeNull();
    expect(pankhurst.lastRefill).not.toBeNull();
  });
});
