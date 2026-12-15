import { describe, expect, it } from 'vitest';
import {
  getPieceAt,
  squareName,
  toSquareIndex,
} from '../../src/games/senterej/board';
import {
  canClaimBareKing,
  canClaimSevenMove,
  claimDraw,
  createGame,
  createPosition,
  getLegalMoves,
  getPositionStatus,
  inspectSquare,
  isCheckmate,
  isInCheck,
  makeMove,
} from '../../src/games/senterej/engine';
import { getMovementDestinations, isSquareAttacked } from '../../src/games/senterej/movement';
import { gameRegistry } from '../../src/games/registry';
import type { Player, SenterejState } from '../../src/games/senterej/types';
import {
  QA_KINGS,
  oracleAttacked,
  oracleLegalMoves,
  qaBoard,
  qaIndex,
  qaPosition,
  qaRandom,
  qaSortedMoves,
} from '../helpers/senterejQaIndependent';

function move(state: SenterejState, player: Player, from: string, to: string, promotion?: string) {
  const result = makeMove(state, player, from, to, promotion);
  if (!result.ok) throw new Error(`QA expected ${from}-${to}: ${result.error.code}`);
  return result;
}

function destinations(state: SenterejState, player: Player, from: string): string[] {
  return getLegalMoves(state, player, from).map((item) => squareName(item.to)).sort();
}

function withSeven(
  state: SenterejState,
  player: Player,
  pieceId: string,
  pieceKind: 'fers' | 'fil' | 'feresenya' | 'der',
  moves: number,
): SenterejState {
  return {
    ...state,
    sevenMove: { ...state.sevenMove, [player]: { pieceId, pieceKind, moves } },
  };
}

describe('independent QA: sourced setup and square boundaries', () => {
  it('matches the senterej.com/Wikipedia mirrored arrangement on all four home ranks', () => {
    const state = createGame();
    expect(state.board).toHaveLength(64);
    expect(state.phase).toBe('werera');
    expect(state.currentPlayer).toBeNull();
    expect(state.result).toBeNull();
    expect(state.history).toEqual([]);
    expect(state.board.filter((piece) => piece?.player === 'light')).toHaveLength(16);
    expect(state.board.filter((piece) => piece?.player === 'dark')).toHaveLength(16);
    expect(new Set(state.board.filter((piece) => piece !== null).map((piece) => piece.id)).size).toBe(32);
    expect(state.board.slice(0, 8).map((piece) => piece?.kind)).toEqual([
      'der', 'feresenya', 'fil', 'fers', 'negus', 'fil', 'feresenya', 'der',
    ]);
    expect(state.board.slice(8, 16).every((piece) => piece?.kind === 'medeq' && piece.player === 'light')).toBe(true);
    expect(state.board.slice(16, 48).every((piece) => piece === null)).toBe(true);
    expect(state.board.slice(48, 56).every((piece) => piece?.kind === 'medeq' && piece.player === 'dark')).toBe(true);
    expect(state.board.slice(56, 64).map((piece) => piece?.kind)).toEqual([
      'der', 'feresenya', 'fil', 'negus', 'fers', 'fil', 'feresenya', 'der',
    ]);
    expect(getPieceAt(state.board, 'e1')?.kind).toBe('negus');
    expect(getPieceAt(state.board, 'd1')?.kind).toBe('fers');
    expect(getPieceAt(state.board, 'd8')?.kind).toBe('negus');
    expect(getPieceAt(state.board, 'e8')?.kind).toBe('fers');
  });

  it('parses only actual board squares and handles every outer coordinate', () => {
    expect(toSquareIndex('a1')).toBe(0);
    expect(toSquareIndex('h1')).toBe(7);
    expect(toSquareIndex('a8')).toBe(56);
    expect(toSquareIndex(' H8 ')).toBe(63);
    for (const invalid of ['', 'a0', 'a9', 'i1', 'z9', 'a10', '1a', 'e 2', '-1']) {
      expect(toSquareIndex(invalid), invalid).toBeNull();
    }
    for (const invalid of [-1, 64, 1.5, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(toSquareIndex(invalid), String(invalid)).toBeNull();
    }
    expect(squareName(0)).toBe('a1');
    expect(squareName(63)).toBe('h8');
    expect(squareName(-1)).toBe('invalid square');
    expect(squareName(64)).toBe('invalid square');
  });

  it('registers Senterej once with a source-linked historical reconstruction profile', async () => {
    const definitions = gameRegistry.filter((game) => game.id === 'senterej');
    expect(definitions).toHaveLength(1);
    const definition = definitions[0];
    expect(definition?.rulesProfiles).toHaveLength(1);
    expect(definition?.rulesProfiles[0]?.reconstruction).toBe(true);
    expect(definition?.reconstructionNote).toMatch(/stalemate/i);
    expect(definition?.reconstructionNote).toMatch(/serialises/i);
    expect(definition?.sources.map((source) => source.url)).toEqual(expect.arrayContaining([
      'https://senterej.com/rules/',
      'https://senterej.com/pieces/',
      'https://en.wikipedia.org/wiki/Senterej',
      'https://www.habeshahistory.com/games/senterej',
    ]));
    const loaded = await definition?.load();
    expect(loaded?.default).toBeTypeOf('function');
  });
});

describe('independent QA: all six sourced piece powers', () => {
  it('moves negus one square in all eight directions and clips corners without wrapping', () => {
    const centre = qaPosition([['d4', 'light', 'negus'], ['h8', 'dark', 'negus']]);
    expect(destinations(centre, 'light', 'd4')).toEqual(['c3', 'c4', 'c5', 'd3', 'd5', 'e3', 'e4', 'e5']);
    const corner = qaPosition([['a1', 'light', 'negus'], ['h8', 'dark', 'negus']]);
    expect(destinations(corner, 'light', 'a1')).toEqual(['a2', 'b1', 'b2']);
  });

  it('moves fers exactly one diagonal, including capture, but never like a queen', () => {
    const state = qaPosition([
      ...QA_KINGS,
      ['d4', 'light', 'fers'],
      ['c3', 'light', 'medeq'],
      ['e5', 'dark', 'medeq'],
    ]);
    expect(destinations(state, 'light', 'd4')).toEqual(['c5', 'e3', 'e5']);
    expect(makeMove(state, 'light', 'd4', 'd5')).toMatchObject({ ok: false, error: { code: 'illegal-move' } });
    expect(makeMove(state, 'light', 'd4', 'f6')).toMatchObject({ ok: false, error: { code: 'illegal-move' } });
  });

  it('makes fil leap exactly two diagonally over occupied intervening squares', () => {
    const state = qaPosition([
      ['g1', 'light', 'negus'], ['h8', 'dark', 'negus'], ['c3', 'light', 'fil'],
      ['b2', 'light', 'medeq'], ['d2', 'dark', 'medeq'],
      ['b4', 'dark', 'medeq'], ['d4', 'light', 'medeq'],
      ['a1', 'light', 'der'], ['e5', 'dark', 'der'],
    ]);
    expect(getMovementDestinations(state.board, qaIndex('c3')).map(squareName).sort()).toEqual(['a5', 'e1', 'e5']);
    expect(makeMove(state, 'light', 'c3', 'b2')).toMatchObject({ ok: false });
    expect(makeMove(state, 'light', 'c3', 'd5')).toMatchObject({ ok: false });
  });

  it('moves feresenya in all eight L-shapes and over intervening pieces', () => {
    const state = qaPosition([
      ...QA_KINGS, ['d4', 'light', 'feresenya'],
      ['c4', 'light', 'medeq'], ['e4', 'dark', 'medeq'],
      ['d3', 'light', 'medeq'], ['d5', 'dark', 'medeq'],
    ]);
    expect(destinations(state, 'light', 'd4')).toEqual(['b3', 'b5', 'c2', 'c6', 'e2', 'e6', 'f3', 'f5']);
    const corner = qaPosition([...QA_KINGS, ['a1', 'light', 'feresenya']]);
    expect(destinations(corner, 'light', 'a1')).toEqual(['b3', 'c2']);
  });

  it('moves der along complete open orthogonal lines and stops at the first blocker', () => {
    const open = qaPosition([['g1', 'light', 'negus'], ['h8', 'dark', 'negus'], ['d4', 'light', 'der']]);
    expect(destinations(open, 'light', 'd4')).toEqual([
      'a4', 'b4', 'c4', 'd1', 'd2', 'd3', 'd5', 'd6', 'd7', 'd8', 'e4', 'f4', 'g4', 'h4',
    ]);
    const blocked = qaPosition([
      ...QA_KINGS, ['d4', 'light', 'der'], ['d2', 'light', 'medeq'], ['d6', 'dark', 'medeq'],
      ['b4', 'light', 'medeq'], ['f4', 'dark', 'medeq'],
    ]);
    expect(destinations(blocked, 'light', 'd4')).toEqual(['c4', 'd3', 'd5', 'd6', 'e4', 'f4']);
    expect(makeMove(blocked, 'light', 'd4', 'd7')).toMatchObject({ ok: false, error: { code: 'illegal-move' } });
    expect(makeMove(blocked, 'light', 'd4', 'a4')).toMatchObject({ ok: false, error: { code: 'illegal-move' } });
  });

  it('moves light and dark medeq only one empty square forward with diagonal occupied captures', () => {
    const light = qaPosition([...QA_KINGS, ['e2', 'light', 'medeq']]);
    const dark = qaPosition([...QA_KINGS, ['e7', 'dark', 'medeq']], 'dark');
    expect(destinations(light, 'light', 'e2')).toEqual(['e3']);
    expect(destinations(dark, 'dark', 'e7')).toEqual(['e6']);
    expect(makeMove(light, 'light', 'e2', 'e4')).toMatchObject({ ok: false, error: { code: 'illegal-move' } });

    const capture = qaPosition([
      ...QA_KINGS, ['e4', 'light', 'medeq'], ['d5', 'dark', 'medeq'],
      ['e5', 'dark', 'medeq'], ['c5', 'light', 'medeq'],
    ]);
    expect(destinations(capture, 'light', 'e4')).toEqual(['d5']);
    expect(makeMove(capture, 'light', 'e4', 'e5')).toMatchObject({ ok: false });
    expect(makeMove(capture, 'light', 'e4', 'f5')).toMatchObject({ ok: false });
    const edge = qaPosition([...QA_KINGS, ['a4', 'light', 'medeq']]);
    expect(destinations(edge, 'light', 'a4')).toEqual(['a5']);
  });

  it.each(['d4', 'f4'] as const)('detects a medeq attack on empty diagonal %s', (square) => {
    const board = qaBoard([...QA_KINGS, ['e5', 'dark', 'medeq']]);
    expect(oracleAttacked(board, qaIndex(square), 'dark')).toBe(true);
    expect(isSquareAttacked(board, qaIndex(square), 'dark')).toBe(true);
  });

  it('never treats a medeq non-capturing forward square as attacked', () => {
    const board = qaBoard([...QA_KINGS, ['e5', 'dark', 'medeq']]);
    expect(oracleAttacked(board, qaIndex('e4'), 'dark')).toBe(false);
    expect(isSquareAttacked(board, qaIndex('e4'), 'dark')).toBe(false);
  });
});

describe('independent QA: legal actions, king safety and invalid boundaries', () => {
  it('rejects malformed, empty, same-square, opponent and own-piece actions without mutation', () => {
    const initial = createGame();
    const snapshot = JSON.stringify(initial);
    const cases = [
      ['z9', 'e2', 'invalid-square'],
      ['e2', '-1', 'invalid-square'],
      ['e2', 'e2', 'same-square'],
      ['e4', 'e5', 'empty-square'],
      ['e7', 'e6', 'opponent-piece'],
      ['e2', 'd2', 'own-piece'],
      ['e2', 'e5', 'illegal-move'],
    ] as const;
    for (const [from, to, code] of cases) {
      expect(makeMove(initial, 'light', from, to)).toMatchObject({ ok: false, error: { code } });
    }
    expect(JSON.stringify(initial)).toBe(snapshot);
    expect(getLegalMoves(initial, 'light', 'not-a-square')).toEqual([]);
  });

  it('enforces alternating ownership only after werera ends', () => {
    const alternating = qaPosition([...QA_KINGS, ['e7', 'dark', 'medeq'], ['e2', 'light', 'medeq']]);
    expect(getLegalMoves(alternating, 'dark')).toEqual([]);
    expect(makeMove(alternating, 'dark', 'e7', 'e6')).toMatchObject({ ok: false, error: { code: 'not-your-turn' } });
    const werera = qaPosition([...QA_KINGS, ['e7', 'dark', 'medeq'], ['e2', 'light', 'medeq']], 'light', 'werera');
    expect(getLegalMoves(werera, 'dark').length).toBeGreaterThan(0);
    expect(move(werera, 'dark', 'e7', 'e6').state.currentPlayer).toBeNull();
  });

  it('rejects both castling directions with an explicit no-castling explanation', () => {
    const state = qaPosition([
      ['e1', 'light', 'negus'], ['d8', 'dark', 'negus'], ['a1', 'light', 'der'], ['h1', 'light', 'der'],
    ]);
    for (const target of ['c1', 'g1']) {
      const result = makeMove(state, 'light', 'e1', target);
      expect(result).toMatchObject({ ok: false, error: { code: 'no-castling' } });
      if (!result.ok) expect(result.error.message).toMatch(/no castling/i);
    }
  });

  it('rejects en passant and every initial or subsequent medeq double-step', () => {
    const enPassant = qaPosition([...QA_KINGS, ['e5', 'light', 'medeq'], ['d5', 'dark', 'medeq']]);
    const result = makeMove(enPassant, 'light', 'e5', 'd6');
    expect(result).toMatchObject({ ok: false, error: { code: 'no-en-passant' } });
    if (!result.ok) expect(result.error.message).toMatch(/no en passant/i);
    expect(inspectSquare(enPassant, 'd5')?.kind).toBe('medeq');
    expect(makeMove(enPassant, 'light', 'e5', 'e7')).toMatchObject({ ok: false, error: { code: 'illegal-move' } });
  });

  it('prevents king capture and entry into an attacked or king-adjacent square', () => {
    const attacked = qaPosition([
      ['e4', 'light', 'negus'], ['a8', 'dark', 'negus'], ['f8', 'dark', 'der'],
    ]);
    expect(destinations(attacked, 'light', 'e4')).not.toContain('f4');
    expect(makeMove(attacked, 'light', 'e4', 'f4')).toMatchObject({ ok: false, error: { code: 'king-safety' } });
    const adjacent = qaPosition([['e4', 'light', 'negus'], ['e5', 'dark', 'negus']]);
    expect(makeMove(adjacent, 'light', 'e4', 'e5')).toMatchObject({ ok: false, error: { code: 'king-capture' } });
    const near = qaPosition([['e4', 'light', 'negus'], ['f6', 'dark', 'negus']]);
    expect(destinations(near, 'light', 'e4')).not.toContain('f5');
  });

  it('forbids a pinned piece exposing its negus while preserving captures and blocks along the checking line', () => {
    const pinnedHorse = qaPosition([
      ['e1', 'light', 'negus'], ['d8', 'dark', 'negus'], ['e8', 'dark', 'der'], ['e4', 'light', 'feresenya'],
    ]);
    expect(getLegalMoves(pinnedHorse, 'light', 'e4')).toEqual([]);
    expect(makeMove(pinnedHorse, 'light', 'e4', 'c5')).toMatchObject({ ok: false, error: { code: 'king-safety' } });
    const pinnedDer = qaPosition([
      ['e1', 'light', 'negus'], ['d8', 'dark', 'negus'], ['e8', 'dark', 'der'], ['e4', 'light', 'der'],
    ]);
    expect(destinations(pinnedDer, 'light', 'e4')).toEqual(['e2', 'e3', 'e5', 'e6', 'e7', 'e8']);
    expect(makeMove(pinnedDer, 'light', 'e4', 'd4')).toMatchObject({ ok: false, error: { code: 'king-safety' } });
    for (const legal of getLegalMoves(pinnedDer, 'light')) {
      const next = move(pinnedDer, 'light', squareName(legal.from), squareName(legal.to)).state;
      expect(isInCheck(next, 'light')).toBe(false);
    }
  });

  it('recognises check by each distinct attack geometry without confusing check and mate', () => {
    const fers = qaPosition([['e1', 'light', 'negus'], ['d8', 'dark', 'negus'], ['c7', 'light', 'fers']]);
    const fil = qaPosition([
      ['e1', 'light', 'negus'], ['d8', 'dark', 'negus'], ['b6', 'light', 'fil'], ['c7', 'light', 'medeq'],
    ]);
    const horse = qaPosition([['e1', 'light', 'negus'], ['d8', 'dark', 'negus'], ['c6', 'light', 'feresenya']]);
    const pawn = qaPosition([['e1', 'light', 'negus'], ['d8', 'dark', 'negus'], ['c7', 'light', 'medeq']]);
    expect(isInCheck(fers, 'dark')).toBe(true);
    expect(isInCheck(fil, 'dark')).toBe(true);
    expect(isInCheck(horse, 'dark')).toBe(true);
    expect(isInCheck(pawn, 'dark')).toBe(true);
    expect(isCheckmate(fers, 'dark')).toBe(false);
  });
});

describe('independent QA: werera and exact transition', () => {
  it('allows either side and the same side repeatedly without quotas or ordinary turns', () => {
    const initial = createGame();
    const one = move(initial, 'light', 'e2', 'e3').state;
    const two = move(one, 'light', 'e3', 'e4').state;
    const three = move(two, 'dark', 'd7', 'd6').state;
    const four = move(three, 'dark', 'd6', 'd5').state;
    expect(four.phase).toBe('werera');
    expect(four.currentPlayer).toBeNull();
    expect(four.history.map((entry) => entry.player)).toEqual(['light', 'light', 'dark', 'dark']);
    expect(four.history.every((entry) => entry.phase === 'werera')).toBe(true);
    expect(getLegalMoves(four, 'light').length).toBeGreaterThan(0);
    expect(getLegalMoves(four, 'dark').length).toBeGreaterThan(0);
  });

  it('ends immediately on Light’s first capture and gives Dark exactly one next turn', () => {
    const state = qaPosition([
      ...QA_KINGS, ['e4', 'light', 'medeq'], ['d5', 'dark', 'der'],
      ['a2', 'light', 'medeq'], ['a7', 'dark', 'medeq'],
    ], 'light', 'werera');
    const captured = move(state, 'light', 'e4', 'd5');
    expect(captured.state).toMatchObject({ phase: 'alternating', currentPlayer: 'dark', result: null });
    expect(captured.state.firstCapture).toMatchObject({ by: 'light', at: qaIndex('d5'), moveNumber: 1 });
    expect(captured.state.firstCapture?.piece).toMatchObject({ player: 'dark', kind: 'der' });
    expect(captured.state.capturedBy.light.map((piece) => piece.kind)).toEqual(['der']);
    expect(captured.move.phase).toBe('werera');
    expect(makeMove(captured.state, 'light', 'a2', 'a3')).toMatchObject({ ok: false, error: { code: 'not-your-turn' } });
    const response = move(captured.state, 'dark', 'a7', 'a6');
    expect(response.state.currentPlayer).toBe('light');
    expect(response.move.phase).toBe('alternating');
    expect(response.state.firstCapture?.moveNumber).toBe(1);
  });

  it('is symmetric when Dark makes the first capture', () => {
    const state = qaPosition([
      ...QA_KINGS, ['d5', 'dark', 'medeq'], ['e4', 'light', 'der'],
      ['a2', 'light', 'medeq'], ['a7', 'dark', 'medeq'],
    ], 'dark', 'werera');
    const captured = move(state, 'dark', 'd5', 'e4');
    expect(captured.state.currentPlayer).toBe('light');
    expect(captured.state.firstCapture?.by).toBe('dark');
    expect(makeMove(captured.state, 'dark', 'a7', 'a6')).toMatchObject({ ok: false, error: { code: 'not-your-turn' } });
    expect(move(captured.state, 'light', 'a2', 'a3').state.currentPlayer).toBe('dark');
  });

  it('does not end werera on non-captures and applies king safety throughout mobilisation', () => {
    const state = qaPosition([
      ['e1', 'light', 'negus'], ['d8', 'dark', 'negus'], ['e8', 'dark', 'der'], ['e4', 'light', 'feresenya'],
    ], 'light', 'werera');
    expect(makeMove(state, 'light', 'e4', 'c5')).toMatchObject({ ok: false, error: { code: 'king-safety' } });
    expect(state.firstCapture).toBeNull();
    expect(state.phase).toBe('werera');
  });
});

describe('independent QA: fers-only promotion', () => {
  it('requires fers on Light’s last rank and retains stable identity and history', () => {
    const state = qaPosition([...QA_KINGS, ['a7', 'light', 'medeq']]);
    expect(getLegalMoves(state, 'light', 'a7')).toEqual([{ from: qaIndex('a7'), to: qaIndex('a8'), promotion: 'fers' }]);
    expect(makeMove(state, 'light', 'a7', 'a8')).toMatchObject({ ok: false, error: { code: 'promotion-required' } });
    const promoted = move(state, 'light', 'a7', 'a8', 'fers');
    expect(inspectSquare(promoted.state, 'a8')).toMatchObject({
      id: 'qa-light-medeq-a7', kind: 'fers', player: 'light',
    });
    expect(inspectSquare(promoted.state, 'a7')).toBeNull();
    expect(promoted.move).toMatchObject({ pieceKind: 'medeq', promotion: 'fers' });
    expect(promoted.move.notation).toContain('= fers');
    expect(inspectSquare(state, 'a7')?.kind).toBe('medeq');
  });

  it('promotes Dark on rank one and supports capture-promotion ending werera', () => {
    const dark = qaPosition([...QA_KINGS, ['h2', 'dark', 'medeq']], 'dark');
    expect(move(dark, 'dark', 'h2', 'h1', 'fers').state.board[qaIndex('h1')]).toMatchObject({ kind: 'fers', player: 'dark' });
    const capture = qaPosition([
      ...QA_KINGS, ['a7', 'light', 'medeq'], ['b8', 'dark', 'der'],
    ], 'light', 'werera');
    const promoted = move(capture, 'light', 'a7', 'b8', 'fers');
    expect(promoted.state).toMatchObject({ phase: 'alternating', currentPlayer: 'dark' });
    expect(promoted.state.capturedBy.light[0]?.kind).toBe('der');
    expect(inspectSquare(promoted.state, 'b8')?.kind).toBe('fers');
  });

  it.each(['queen', 'rook', 'der', 'feresenya', 'fil', 'negus', 'medeq', ''])(
    'rejects non-fers promotion value %s',
    (promotion) => {
      const state = qaPosition([...QA_KINGS, ['a7', 'light', 'medeq']]);
      expect(makeMove(state, 'light', 'a7', 'a8', promotion)).toMatchObject({ ok: false, error: { code: 'invalid-promotion' } });
      expect(inspectSquare(state, 'a7')?.kind).toBe('medeq');
    },
  );

  it('rejects promotion away from the farthest rank', () => {
    const state = qaPosition([...QA_KINGS, ['a2', 'light', 'medeq']]);
    expect(makeMove(state, 'light', 'a2', 'a3', 'fers')).toMatchObject({ ok: false, error: { code: 'invalid-promotion' } });
  });
});

describe('independent QA: terminal results and special draws', () => {
  const matingEntries = [
    ['c7', 'light', 'negus'], ['a8', 'dark', 'negus'], ['h8', 'dark', 'der'], ['h1', 'light', 'der'],
  ] as const;

  it('awards checkmate only with checked supported negus and no legal response', () => {
    const result = move(qaPosition(matingEntries), 'light', 'h1', 'a1');
    expect(isInCheck(result.state, 'dark')).toBe(true);
    expect(isCheckmate(result.state, 'dark')).toBe(true);
    expect(result.state).toMatchObject({
      phase: 'finished',
      result: { outcome: 'win', winner: 'light', reason: 'checkmate' },
    });
    expect(result.move.notation).toContain('#');
    expect(getLegalMoves(result.state, 'dark')).toEqual([]);
    expect(makeMove(result.state, 'dark', 'a8', 'b8')).toMatchObject({ ok: false, error: { code: 'game-over' } });
    expect(claimDraw(result.state, 'dark', 'bare-king')).toMatchObject({ ok: false, error: { code: 'game-over' } });
  });

  it('does not award mate while a safe negus escape remains', () => {
    const state = qaPosition([
      ['e1', 'light', 'negus'], ['a8', 'dark', 'negus'], ['h8', 'dark', 'der'], ['a1', 'light', 'der'],
    ], 'dark');
    expect(isInCheck(state, 'dark')).toBe(true);
    expect(isCheckmate(state, 'dark')).toBe(false);
    expect(getLegalMoves(state, 'dark').length).toBeGreaterThan(0);
    expect(state.result).toBeNull();
  });

  it('allows only the reduced player to claim bare-negus draw, treating medeq as no support', () => {
    const state = qaPosition([
      ['e1', 'light', 'negus'], ['a1', 'light', 'der'], ['d8', 'dark', 'negus'], ['a7', 'dark', 'medeq'],
    ]);
    expect(canClaimBareKing(state, 'dark')).toBe(true);
    expect(canClaimBareKing(state, 'light')).toBe(false);
    expect(claimDraw(state, 'light', 'bare-king')).toMatchObject({ ok: false, error: { code: 'draw-not-available' } });
    const drawn = claimDraw(state, 'dark', 'bare-king');
    expect(drawn.ok).toBe(true);
    if (drawn.ok) {
      expect(drawn.state.phase).toBe('finished');
      expect(drawn.state.result).toEqual({ outcome: 'draw', reason: 'bare-king', player: 'dark', claimed: true });
      expect(drawn.state.history).toBe(state.history);
    }
  });

  it('permits a bare-negus claim after the final supporting piece is captured', () => {
    const state = qaPosition([
      ['e1', 'light', 'negus'], ['c6', 'light', 'medeq'], ['d8', 'dark', 'negus'],
      ['d7', 'dark', 'feresenya'], ['a7', 'dark', 'medeq'],
    ]);
    const captured = move(state, 'light', 'c6', 'd7').state;
    expect(captured.capturedBy.light[0]?.kind).toBe('feresenya');
    expect(captured.result).toBeNull();
    expect(canClaimBareKing(captured, 'dark')).toBe(true);
    expect(claimDraw(captured, 'dark', 'bare-king').ok).toBe(true);
  });

  it('records an unsupported-negus mating position as a draw, never as a win', () => {
    const state = qaPosition([
      ['c7', 'light', 'negus'], ['a8', 'dark', 'negus'], ['h1', 'light', 'der'],
    ]);
    const result = move(state, 'light', 'h1', 'a1');
    expect(isCheckmate(result.state, 'dark')).toBe(false);
    expect(result.state.result).toEqual({ outcome: 'draw', reason: 'bare-king', player: 'dark', claimed: false });
    expect(result.state.phase).toBe('finished');
  });

  it('counts only moves of the sole support, not negus or medeq moves', () => {
    const base = qaPosition([
      ['e1', 'light', 'negus'], ['a1', 'light', 'der'], ['e2', 'light', 'medeq'],
      ['d8', 'dark', 'negus'], ['h8', 'dark', 'der'],
    ]);
    const state = withSeven(base, 'light', 'qa-light-der-a1', 'der', 3);
    expect(move(state, 'light', 'e1', 'f1').state.sevenMove.light?.moves).toBe(3);
    expect(move(state, 'light', 'e2', 'e3').state.sevenMove.light?.moves).toBe(3);
    expect(move(state, 'light', 'a1', 'a2').state.sevenMove.light?.moves).toBe(4);
  });

  it('does not draw at six, automatically draws immediately at seven, and rejects premature claims', () => {
    const base = qaPosition([
      ['e1', 'light', 'negus'], ['a1', 'light', 'der'], ['d8', 'dark', 'negus'], ['h8', 'dark', 'der'],
    ]);
    const six = withSeven(base, 'light', 'qa-light-der-a1', 'der', 6);
    expect(canClaimSevenMove(six, 'light')).toBe(false);
    expect(claimDraw(six, 'light', 'seven-move')).toMatchObject({ ok: false, error: { code: 'draw-not-available' } });
    const seventh = move(six, 'light', 'a1', 'a2');
    expect(seventh.state.sevenMove.light?.moves).toBe(7);
    expect(seventh.state.result).toEqual({ outcome: 'draw', reason: 'seven-move', player: 'light', claimed: false });
    expect(seventh.state.phase).toBe('finished');
    const completed = withSeven(base, 'light', 'qa-light-der-a1', 'der', 7);
    expect(canClaimSevenMove(completed, 'light')).toBe(true);
    expect(claimDraw(completed, 'light', 'seven-move')).toMatchObject({
      ok: true,
      state: { result: { outcome: 'draw', reason: 'seven-move', claimed: true } },
    });
  });

  it('gives checkmate precedence when the seventh support move itself mates', () => {
    const state = withSeven(qaPosition(matingEntries), 'light', 'qa-light-der-h1', 'der', 6);
    const result = move(state, 'light', 'h1', 'a1');
    expect(result.state.sevenMove.light?.moves).toBe(7);
    expect(result.state.result).toEqual({ outcome: 'win', winner: 'light', reason: 'checkmate' });
  });

  it('starts and resets a tracker from the actual sole-support identity', () => {
    const promoted = qaPosition([
      ['e1', 'light', 'negus'], ['a7', 'light', 'medeq'], ['d8', 'dark', 'negus'], ['h8', 'dark', 'der'],
    ]);
    const first = move(promoted, 'light', 'a7', 'a8', 'fers').state;
    expect(first.sevenMove.light).toEqual({ pieceId: 'qa-light-medeq-a7', pieceKind: 'fers', moves: 0 });
    const twoSupports = qaPosition([
      ['e1', 'light', 'negus'], ['a1', 'light', 'der'], ['b1', 'light', 'fers'],
      ['d8', 'dark', 'negus'], ['h8', 'dark', 'der'],
    ]);
    expect(move(twoSupports, 'light', 'b1', 'c2').state.sevenMove.light).toBeNull();
  });

  it('labels stalemate unresolved without inventing a win or automatic draw', () => {
    const state = qaPosition([
      ['c7', 'light', 'negus'], ['b6', 'light', 'fers'], ['h6', 'light', 'der'],
      ['a8', 'dark', 'negus'], ['h7', 'dark', 'medeq'],
    ], 'dark');
    expect(isInCheck(state, 'dark')).toBe(false);
    expect(getLegalMoves(state, 'dark')).toEqual([]);
    expect(getPositionStatus(state)).toBe('stalemate-unresolved');
    expect(state.phase).toBe('alternating');
    expect(state.result).toBeNull();
    expect(makeMove(state, 'dark', 'a8', 'a7')).toMatchObject({ ok: false });
  });
});

describe('independent QA: immutable history, captures and randomized state', () => {
  it('does not mutate input state or input board on success, failure, promotion or claims', () => {
    const board = qaBoard([...QA_KINGS, ['a7', 'light', 'medeq'], ['b8', 'dark', 'der']]);
    const state = createPosition(board, { phase: 'werera' });
    const boardSnapshot = JSON.stringify(board);
    const stateSnapshot = JSON.stringify(state);
    expect(makeMove(state, 'light', 'a7', 'a7').ok).toBe(false);
    const result = move(state, 'light', 'a7', 'b8', 'fers');
    expect(JSON.stringify(board)).toBe(boardSnapshot);
    expect(JSON.stringify(state)).toBe(stateSnapshot);
    expect(result.state.board).not.toBe(state.board);
    expect(result.state.history).not.toBe(state.history);
    expect(result.state.capturedBy).not.toBe(state.capturedBy);
    expect(result.state.capturedBy.dark).toBe(state.capturedBy.dark);
    expect(result.state.lastMove).toBe(result.move);
  });

  it('records sequential move history, capture order, phase and stable piece identity', () => {
    const initial = createGame();
    const one = move(initial, 'light', 'e2', 'e3').state;
    const two = move(one, 'light', 'e3', 'e4').state;
    const three = move(two, 'dark', 'd7', 'd6').state;
    const four = move(three, 'dark', 'd6', 'd5').state;
    const five = move(four, 'light', 'e4', 'd5').state;
    expect(five.history.map((entry) => entry.number)).toEqual([1, 2, 3, 4, 5]);
    expect(five.history.map((entry) => entry.phase)).toEqual([
      'werera', 'werera', 'werera', 'werera', 'werera',
    ]);
    expect(five.lastMove).toMatchObject({ player: 'light', pieceId: 'light-medeq-4', captured: { kind: 'medeq' } });
    expect(five.capturedBy.light).toHaveLength(1);
    expect(five.capturedBy.dark).toHaveLength(0);
    expect(five.board.filter((piece) => piece !== null)).toHaveLength(31);
  });

  it('compares generated legal moves with an independent oracle on randomized synthetic positions', () => {
    const random = qaRandom(0x5e17e2e9);
    const kinds = ['fers', 'fil', 'feresenya', 'der', 'medeq'] as const;
    for (let sample = 0; sample < 35; sample += 1) {
      const board: (ReturnType<typeof qaBoard>[number])[] = Array(64).fill(null);
      const used = new Set<number>();
      const place = (player: Player, kind: 'negus' | (typeof kinds)[number], id: string) => {
        let square = Math.floor(random() * 64);
        while (used.has(square)) square = Math.floor(random() * 64);
        used.add(square);
        board[square] = { id, player, kind };
      };
      place('light', 'negus', `lk-${sample}`);
      place('dark', 'negus', `dk-${sample}`);
      for (let index = 0; index < 14; index += 1) {
        const player: Player = random() < 0.5 ? 'light' : 'dark';
        const kind = kinds[Math.floor(random() * kinds.length)] ?? 'der';
        place(player, kind, `${sample}-${index}`);
      }
      for (const player of ['light', 'dark'] as const) {
        expect(
          qaSortedMoves(getLegalMoves(createPosition(board, { phase: 'werera' }), player)),
          `sample ${sample}, ${player}`,
        ).toEqual(qaSortedMoves(oracleLegalMoves(board, player)));
      }
    }
  });

  it('preserves rules, turn, kings, counts and immutability across deterministic random playouts', () => {
    const random = qaRandom(0x20261214);
    for (let game = 0; game < 12; game += 1) {
      let state = createGame();
      for (let ply = 0; ply < 60 && state.result === null; ply += 1) {
        const player: Player = state.phase === 'werera'
          ? (random() < 0.5 ? 'light' : 'dark')
          : (state.currentPlayer ?? 'light');
        const legal = getLegalMoves(state, player);
        expect(qaSortedMoves(legal)).toEqual(qaSortedMoves(oracleLegalMoves(state.board, player)));
        if (legal.length === 0) break;
        const chosen = legal[Math.floor(random() * legal.length)];
        expect(chosen).toBeDefined();
        if (chosen === undefined) break;
        const before = JSON.stringify(state);
        const result = makeMove(state, player, chosen.from, chosen.to, chosen.promotion);
        expect(result.ok).toBe(true);
        if (!result.ok) break;
        expect(JSON.stringify(state)).toBe(before);
        const previousLength = state.history.length;
        state = result.state;
        expect(state.history).toHaveLength(previousLength + 1);
        expect(state.history.at(-1)?.number).toBe(previousLength + 1);
        expect(state.board.filter((piece) => piece?.kind === 'negus' && piece.player === 'light')).toHaveLength(1);
        expect(state.board.filter((piece) => piece?.kind === 'negus' && piece.player === 'dark')).toHaveLength(1);
        expect(
          state.board.filter((piece) => piece !== null).length +
          state.capturedBy.light.length + state.capturedBy.dark.length,
        ).toBe(32);
        if (state.phase === 'alternating') expect(state.currentPlayer).not.toBe(player);
        if (state.result?.outcome === 'win') expect(getLegalMoves(state, state.result.winner === 'light' ? 'dark' : 'light')).toEqual([]);
      }
    }
  });
});
