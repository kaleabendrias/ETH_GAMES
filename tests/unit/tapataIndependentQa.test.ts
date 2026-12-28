import { describe, expect, it } from 'vitest';
import { createGame, legalPits, nextGame, sow } from '../../src/games/tapata/engine';
import type { TapataState } from '../../src/games/tapata/engine';

// Independent reading of the Ludii profile in research/tapata.md §9.
function play(pits: number[], player: number, opening: boolean, source: number) {
  const own = (pit: number) => Math.floor(pit / 12) === player;
  const board = pits.slice();
  let cursor = source;
  let hand = board[cursor]!;
  board[cursor] = 0;
  const path: number[] = [];
  while (hand) {
    cursor = (cursor + 1) % 24;
    if (hand === 1 && opening && own(cursor)) cursor = player ? 0 : 12;
    board[cursor] = board[cursor]! + 1;
    path.push(cursor);
    hand--;
    if (!opening && !hand && board[cursor]! > 1) {
      hand = board[cursor]!;
      board[cursor] = 0;
    }
    if (path.length > 4096) throw Error('Non-terminating QA path');
  }
  const taken = own(cursor) ? board[23 - cursor]! : 0;
  if (taken) board[23 - cursor] = 0;
  return { board, path, taken };
}

function advance(state: TapataState, source: number) {
  const result = sow(state, source);
  if (!result.ok) throw Error(result.error);
  return result;
}

describe('Independent Tapata reconstruction QA', () => {
  it('checks every possible pair of opening choices against the two seats and orientation', () => {
    const start = createGame();
    const board = Array.from({ length: 24 }, (_, i) => i % 3 ? 3 : 0);
    expect(start.pits).toEqual(board);
    for (let source = 0; source < 24; source++) {
      const first = sow(start, source);
      expect(first.ok).toBe([7,8,10,11].includes(source));
      if (!first.ok) continue;
      const expected = play(board, 0, true, source);
      expect(first.state.pits).toEqual(expected.board);
      expect(first.flights.map((f) => f.to)).toEqual(expected.path);
      for (let second = 0; second < 24; second++) {
        const response = sow(first.state, second);
        expect(response.ok).toBe([19,20,22,23].includes(second));
        if (!response.ok) continue;
        const reply = play(expected.board, 1, true, second);
        expect(response.state.pits).toEqual(reply.board);
        expect(response.flights.map((f) => f.to)).toEqual(reply.path);
        expect(response.state.captured).toEqual([0,0]);
      }
    }
  });

  it('matches a full independent path, capture and conservation oracle in seeded playouts', () => {
    let seed = 229;
    let moves = 0;
    for (let trial = 0; trial < 12; trial++) {
      let s = createGame();
      for (let t = 0; t < 75 && s.phase === 'playing'; t++) {
        const player = t % 2;
        const valid: number[] = [];
        s.pits.forEach((count, i) => {
          if (!count || Math.floor(i / 12) !== player) return;
          const target = (i + count) % 24;
          if (t < 2 ? i % 12 >= 6 : Math.floor(target / 12) !== player || !s.pits[target]) valid.push(i);
        });
        expect(legalPits(s)).toEqual(valid);
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        const source = valid[seed % valid.length]!;
        const oracle = play([...s.pits], player, t < 2, source);
        const captured = [...s.captured];
        captured[player] = captured[player]! + oracle.taken;
        const actual = advance(s, source);
        expect(actual.flights.filter(f => f.kind !== 'capture').map(f => f.to)).toEqual(oracle.path);
        expect(actual.state.pits).toEqual(oracle.board);
        expect(actual.state.captured).toEqual(captured);
        expect([...actual.state.pits, ...captured].reduce((a,b) => a+b)).toBe(48);
        s = actual.state;
        moves++;
      }
    }
    expect(moves).toBeGreaterThan(200);
  });

  it('counts territorial wins and breaks streaks after an opposing win', () => {
    // This sequence empties the far row by sowing its last stone into an empty near pit.
    const win = [7,19,10,16,11,21,2,12,9,15,5,16,3,17,0,23,10,18,3,22,2,23];
    const loss = [7,19,10,16,8,21,2,23,7,13,10,16,8,18,11,17,3,12,1,13,2,19,6,15,5,16,4,17];
    let state = createGame();
    for (const [index, path] of [win,loss,win,win,win,win,win].entries()) {
      for (const source of path) state = advance(state, source).state;
      expect(state.winner).toBe(index === 1 ? 1 : 0);
      expect(state.streak).toEqual(index === 1 ? [0,1] : [Math.max(1,index-1),0]);
      expect(state.matchWinner).toBe(index === 6 ? 0 : null);
      expect(legalPits(state)).toEqual([]);
      state = nextGame(state);
    }
    expect(state).toEqual(createGame());
  });
});
