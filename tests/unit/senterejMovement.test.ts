import { describe, expect, it } from 'vitest';
import {
  getLegalDestinations,
  getLegalMoves,
  inspectSquare,
  makeMove,
} from '../../src/games/senterej/engine';
import { createInitialBoard, squareName } from '../../src/games/senterej/board';
import { PIECE_NAMES } from '../../src/games/senterej/constants';
import { BASE_KINGS, fixturePosition, successfulMove } from '../helpers/senterejFixtures';

function destinations(
  entries: Parameters<typeof fixturePosition>[0],
  from: string,
  player: 'light' | 'dark' = 'light',
): string[] {
  return getLegalDestinations(fixturePosition(entries, { currentPlayer: player }), player, from)
    .map(squareName)
    .sort();
}

describe('senterej initial arrangement and vocabulary', () => {
  it('sets sixteen pieces per side with mirrored negus/fers pairs and no chess queen or bishop', () => {
    const board = createInitialBoard();
    expect(board.filter((piece) => piece?.player === 'light')).toHaveLength(16);
    expect(board.filter((piece) => piece?.player === 'dark')).toHaveLength(16);
    expect(inspectSquare({ board }, 'e1')?.kind).toBe('negus');
    expect(inspectSquare({ board }, 'd1')?.kind).toBe('fers');
    expect(inspectSquare({ board }, 'd8')?.kind).toBe('negus');
    expect(inspectSquare({ board }, 'e8')?.kind).toBe('fers');

    const expectedBackRank = ['der', 'feresenya', 'fil', 'fers', 'negus', 'fil', 'feresenya', 'der'];
    expect(board.slice(0, 8).map((piece) => piece?.kind)).toEqual(expectedBackRank);
    expect(board.slice(56, 64).map((piece) => piece?.kind)).toEqual([
      'der', 'feresenya', 'fil', 'negus', 'fers', 'fil', 'feresenya', 'der',
    ]);
    expect(Object.values(PIECE_NAMES)).toEqual(['negus', 'fers', 'fil', 'feresenya', 'der', 'medeq']);
  });
});

describe('shatranj-derived movement rather than international chess powers', () => {
  it('moves fers exactly one diagonal square and never along queen lines', () => {
    const state = fixturePosition([...BASE_KINGS, ['d4', 'light', 'fers']]);
    expect(destinations([...BASE_KINGS, ['d4', 'light', 'fers']], 'd4')).toEqual(['c3', 'c5', 'e3', 'e5']);
    expect(getLegalMoves(state, 'light', 'd4')).toHaveLength(4);
    expect(makeMove(state, 'light', 'd4', 'd5').ok).toBe(false);
    expect(makeMove(state, 'light', 'd4', 'f6').ok).toBe(false);
  });

  it('leaps fil exactly two diagonally over intervening pieces, without sliding', () => {
    const entries = [
      ['g1', 'light', 'negus'],
      ['d8', 'dark', 'negus'],
      ['c3', 'light', 'fil'],
      ['b2', 'light', 'medeq'],
      ['b4', 'dark', 'medeq'],
      ['d2', 'light', 'medeq'],
      ['d4', 'dark', 'medeq'],
    ] as const;
    expect(destinations(entries, 'c3')).toEqual(['a1', 'a5', 'e1', 'e5']);
    expect(makeMove(fixturePosition(entries), 'light', 'c3', 'd5').ok).toBe(false);
  });

  it('moves feresenya in an L and allows it to jump occupied squares', () => {
    const entries = [
      ...BASE_KINGS,
      ['d4', 'light', 'feresenya'],
      ['c4', 'light', 'medeq'],
      ['e4', 'dark', 'medeq'],
      ['d3', 'light', 'medeq'],
      ['d5', 'dark', 'medeq'],
    ] as const;
    expect(destinations(entries, 'd4')).toEqual(['b3', 'b5', 'c2', 'c6', 'e2', 'e6', 'f3', 'f5']);
  });

  it('slides der orthogonally only until a blocker and permits the first enemy capture', () => {
    const entries = [
      ...BASE_KINGS,
      ['d4', 'light', 'der'],
      ['d2', 'light', 'medeq'],
      ['d6', 'dark', 'medeq'],
      ['b4', 'light', 'medeq'],
      ['f4', 'dark', 'medeq'],
    ] as const;
    expect(destinations(entries, 'd4')).toEqual(['c4', 'd3', 'd5', 'd6', 'e4', 'f4']);
    expect(makeMove(fixturePosition(entries), 'light', 'd4', 'd7').ok).toBe(false);
    expect(makeMove(fixturePosition(entries), 'light', 'd4', 'g4').ok).toBe(false);
  });

  it('moves the negus one square and rejects castling with the documented explanation', () => {
    const state = fixturePosition([
      ['e1', 'light', 'negus'],
      ['d8', 'dark', 'negus'],
      ['a1', 'light', 'der'],
      ['h1', 'light', 'der'],
    ]);
    expect(destinations([
      ['e4', 'light', 'negus'],
      ['d8', 'dark', 'negus'],
    ], 'e4')).toEqual(['d3', 'd4', 'd5', 'e3', 'e5', 'f3', 'f4', 'f5']);

    const kingSide = makeMove(state, 'light', 'e1', 'g1');
    expect(kingSide).toMatchObject({ ok: false, error: { code: 'no-castling' } });
    if (!kingSide.ok) expect(kingSide.error.message).toMatch(/no castling/i);
    expect(makeMove(state, 'light', 'e1', 'c1')).toMatchObject({ ok: false, error: { code: 'no-castling' } });
  });
});

describe('medeq boundaries, captures and king safety', () => {
  it('advances Light and Dark medeq one square only, with no initial double-step', () => {
    expect(destinations([...BASE_KINGS, ['e2', 'light', 'medeq']], 'e2')).toEqual(['e3']);
    expect(destinations([...BASE_KINGS, ['e7', 'dark', 'medeq']], 'e7', 'dark')).toEqual(['e6']);
    expect(makeMove(fixturePosition([...BASE_KINGS, ['e2', 'light', 'medeq']]), 'light', 'e2', 'e4')).toMatchObject({
      ok: false,
      error: { code: 'illegal-move' },
    });
  });

  it('captures diagonally onto an enemy but never forwards or onto an empty diagonal', () => {
    const entries = [
      ...BASE_KINGS,
      ['e4', 'light', 'medeq'],
      ['d5', 'dark', 'medeq'],
      ['e5', 'dark', 'medeq'],
      ['c5', 'light', 'medeq'],
    ] as const;
    expect(destinations(entries, 'e4')).toEqual(['d5']);
    expect(makeMove(fixturePosition(entries), 'light', 'e4', 'e5')).toMatchObject({
      ok: false,
      error: { code: 'illegal-move' },
    });
    expect(makeMove(fixturePosition(entries), 'light', 'e4', 'f5')).toMatchObject({
      ok: false,
      error: { code: 'illegal-move' },
    });
  });

  it('rejects en passant explicitly even when an opposing medeq is adjacent', () => {
    const state = fixturePosition([
      ...BASE_KINGS,
      ['e5', 'light', 'medeq'],
      ['d5', 'dark', 'medeq'],
    ]);
    const result = makeMove(state, 'light', 'e5', 'd6');
    expect(result).toMatchObject({ ok: false, error: { code: 'no-en-passant' } });
    if (!result.ok) expect(result.error.message).toMatch(/no en passant/i);
    expect(inspectSquare(state, 'd5')?.kind).toBe('medeq');
  });

  it('keeps a pinned piece from exposing its negus but allows blocking and capturing the attacker', () => {
    const entries = [
      ['e1', 'light', 'negus'],
      ['e8', 'dark', 'der'],
      ['d8', 'dark', 'negus'],
      ['e4', 'light', 'feresenya'],
    ] as const;
    expect(getLegalMoves(fixturePosition(entries), 'light', 'e4')).toEqual([]);

    const derEntries = [
      ['e1', 'light', 'negus'],
      ['e8', 'dark', 'der'],
      ['d8', 'dark', 'negus'],
      ['e4', 'light', 'der'],
    ] as const;
    expect(destinations(derEntries, 'e4')).toEqual(['e2', 'e3', 'e5', 'e6', 'e7', 'e8']);
    expect(makeMove(fixturePosition(derEntries), 'light', 'e4', 'd4')).toMatchObject({
      ok: false,
      error: { code: 'king-safety' },
    });
  });

  it('prevents a negus entering attack and prevents capturing the opposing negus', () => {
    const state = fixturePosition([
      ['e4', 'light', 'negus'],
      ['a8', 'dark', 'negus'],
      ['f8', 'dark', 'der'],
    ]);
    expect(destinations([
      ['e4', 'light', 'negus'],
      ['a8', 'dark', 'negus'],
      ['f8', 'dark', 'der'],
    ], 'e4')).not.toContain('f4');
    expect(makeMove(state, 'light', 'e4', 'f4')).toMatchObject({
      ok: false,
      error: { code: 'king-safety' },
    });

    const adjacent = fixturePosition([
      ['e4', 'light', 'negus'],
      ['e5', 'dark', 'negus'],
    ]);
    expect(makeMove(adjacent, 'light', 'e4', 'e5')).toMatchObject({
      ok: false,
      error: { code: 'king-capture' },
    });
  });

  it('never generates off-board destinations at the corners', () => {
    for (const kind of ['negus', 'fers', 'fil', 'feresenya', 'der', 'medeq'] as const) {
      const state = fixturePosition([['a1', 'light', kind], ['d8', 'dark', 'negus']]);
      const moves = getLegalMoves(state, 'light', 'a1');
      expect(moves.every((move) => move.to >= 0 && move.to < 64)).toBe(true);
      expect(new Set(moves.map((move) => move.to)).size).toBe(moves.length);
    }
  });

  it('applies movement immutably', () => {
    const state = fixturePosition([...BASE_KINGS, ['e2', 'light', 'medeq']]);
    const originalBoard = state.board;
    const next = successfulMove(state, 'light', 'e2', 'e3');
    expect(next.board).not.toBe(originalBoard);
    expect(inspectSquare(state, 'e2')?.kind).toBe('medeq');
    expect(inspectSquare(state, 'e3')).toBeNull();
    expect(inspectSquare(next, 'e2')).toBeNull();
    expect(inspectSquare(next, 'e3')?.id).toBe('light-medeq-e2');
  });
});
