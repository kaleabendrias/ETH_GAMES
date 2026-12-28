import { describe, expect, it } from 'vitest';
import { createGame, legalPits, nextGame, sow } from '../../src/games/tapata/engine';
import type { TapataState } from '../../src/games/tapata/engine';

function accepted(state: TapataState, pit: number) {
  const result = sow(state, pit);
  if (!result.ok) throw Error(result.error);
  return result;
}

describe('Tapata · Konso reconstruction', () => {
  it('sets up two opposite rows of 24 and redirects each player’s opening', () => {
    const start = createGame();
    expect(start.pits).toEqual(Array(8).fill([0, 3, 3]).flat());
    expect(legalPits(start)).toEqual([7, 8, 10, 11]);
    for (const id of [-1, 1, 6, 15, 24, Number.NaN]) expect(sow(start, id).ok).toBe(false);
    const first = accepted(start, 7);
    expect(first.flights.map((f) => f.to)).toEqual([8, 9, 12]);
    expect(first.flights[2]).toMatchObject({ via: 10, kind: 'redirect' });
    expect(first.state.captured).toEqual([0, 0]);
    expect(first.state.pits[12]).toBe(1);
    expect(legalPits(first.state)).toEqual([19, 20, 22, 23]);
    expect(accepted(first.state, 19).flights.map((f) => f.to)).toEqual([20, 21, 0]);
    expect(start.pits[7]).toBe(3);
  });

  it('limits a Ludii opening to one handful even on occupied landing', () => {
    const move = accepted(createGame(), 10);
    expect(move.flights).toHaveLength(3);
    expect(move.state.pits[13]).toBe(4);
    expect(move.state.currentPlayer).toBe(1);
    expect(move.state.choice).toBeNull();
  });

  it('offers an explicit optional continuation when playing the digital alternative', () => {
    const move = accepted(createGame(false), 10);
    expect(move.state.choice?.landing).toBe(13);
    expect(move.state.pits.reduce((sum, n) => sum + n)).toBe(47);
    expect(accepted(move.state, 13).flights[0]?.kind).toBe('relay');
    expect(accepted(move.state, 2).flights[0]).toMatchObject({ kind: 'redirect', from: 12, to: 2, via: 13 });
    expect(sow(move.state, 14).ok).toBe(false);
  });

  it('restricts the initial lift only and relays through previously occupied pits', () => {
    const s = { ...createGame(), turn: 3 };
    expect(sow(s, 1).ok).toBe(false);
    expect(sow({ ...s, restricted: false }, 1).ok).toBe(true);
    const move = accepted(s, 10);
    expect(move.flights.slice(0, 7).map((f) => f.to)).toEqual([11, 12, 13, 14, 15, 16, 17]);
    expect(move.flights[3]?.pits[13]).toBe(0);
  });

  it('captures only opposite an empty home landing and records a territorial win', () => {
    const pits = Array<number>(24).fill(0);
    pits[1] = 1; pits[21] = 3;
    const s = { ...createGame(), pits, turn: 3, captured: [22, 22] as const, streak: [0, 4] as const };
    const move = accepted(s, 1);
    expect(move.flights.at(-1)).toMatchObject({ kind: 'capture', amount: 3, from: 21 });
    expect(move.state.captured).toEqual([25, 22]);
    expect(move.state.streak).toEqual([1, 0]);
    expect(move.state.matchWinner).toBeNull();
    expect(sow(move.state, 2).ok).toBe(false);
  });

  it('plays five natural games to a match win and clears the streak on replay', () => {
    const moves = [7,23,2,14,8,22,11,18,9,13,10,23,6,22,7,23,3,20,8,23,9,12,6,22,9,23,4,21,0];
    let s = createGame();
    for (let n = 1; n <= 5; n++) {
      for (const pit of moves) {
        s = accepted(s, pit).state;
        expect([...s.pits, ...s.captured].reduce((sum, k) => sum + k)).toBe(48);
      }
      expect(s.winner).toBe(0);
      expect(s.streak).toEqual([n, 0]);
      expect(s.matchWinner).toBe(n === 5 ? 0 : null);
      s = nextGame(s);
    }
    expect(s).toEqual(createGame());
  });
});
