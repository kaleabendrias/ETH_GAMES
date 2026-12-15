import { describe, expect, it } from 'vitest';
import { getPieceAt, squareName, toSquareIndex } from '../../src/games/senterej/board';
import {
  canRetractWereraMove,
  createGame,
  createPosition,
  retractWereraMove,
} from '../../src/games/senterej/engine';
import { getAttackDestinations, isSquareAttacked } from '../../src/games/senterej/movement';
import type { Player, SenterejState, SquareName } from '../../src/games/senterej/types';
import {
  BASE_KINGS,
  fixtureBoard,
  fixturePosition,
  successfulMove,
} from '../helpers/senterejFixtures';

function requireRetraction(state: SenterejState, player: Player) {
  const result = retractWereraMove(state, player);
  if (!result.ok) {
    throw new Error(`Expected ${player} retraction to succeed: ${result.error.code} ${result.error.message}`);
  }
  return result;
}

function attacked(board: ReturnType<typeof fixtureBoard>, square: string, player: Player): boolean {
  const index = toSquareIndex(square);
  if (index === null) {
    throw new Error(`Invalid test square: ${square}`);
  }
  return isSquareAttacked(board, index, player);
}

describe('senterej werera retraction', () => {
  it('is unavailable before an own move and throughout ordinary alternating play', () => {
    const initial = createGame();
    expect(canRetractWereraMove(initial, 'light')).toBe(false);
    expect(retractWereraMove(initial, 'light')).toMatchObject({
      ok: false,
      error: { code: 'retraction-unavailable' },
    });

    const alternating = createPosition(initial.board, { phase: 'alternating', currentPlayer: 'light' });
    expect(canRetractWereraMove(alternating, 'light')).toBe(false);
    expect(retractWereraMove(alternating, 'light')).toMatchObject({
      ok: false,
      error: { code: 'retraction-unavailable' },
    });
  });

  it('retracts only the selected seat’s latest move and preserves later opposing history immutably', () => {
    const initial = createGame();
    const afterLight = successfulMove(initial, 'light', 'e2', 'e3');
    const afterDark = successfulMove(afterLight, 'dark', 'd7', 'd6');
    const snapshot = JSON.stringify(afterDark);

    const result = requireRetraction(afterDark, 'light');
    expect(result.retracted).toMatchObject({ player: 'light', pieceKind: 'medeq' });
    expect(getPieceAt(result.state.board, 'e2')).toMatchObject({ id: 'light-medeq-4', kind: 'medeq' });
    expect(getPieceAt(result.state.board, 'e3')).toBeNull();
    expect(getPieceAt(result.state.board, 'd6')).toMatchObject({ player: 'dark', kind: 'medeq' });
    expect(result.state.history).toHaveLength(1);
    expect(result.state.history[0]).toMatchObject({ number: 1, player: 'dark' });
    expect(result.state.lastMove).toBe(result.state.history[0]);
    expect(result.state.phase).toBe('werera');
    expect(result.state.currentPlayer).toBeNull();
    expect(canRetractWereraMove(result.state, 'light')).toBe(false);
    expect(canRetractWereraMove(result.state, 'dark')).toBe(true);

    expect(JSON.stringify(afterDark)).toBe(snapshot);
    expect(getPieceAt(afterDark.board, 'e3')).toMatchObject({ player: 'light', kind: 'medeq' });
    expect(afterDark.history.map((move) => move.number)).toEqual([1, 2]);

    const darkResult = requireRetraction(result.state, 'dark');
    expect(getPieceAt(darkResult.state.board, 'd7')).toMatchObject({ id: 'dark-medeq-3', kind: 'medeq' });
    expect(getPieceAt(darkResult.state.board, 'd6')).toBeNull();
    expect(darkResult.state.history).toEqual([]);
    expect(darkResult.state.lastMove).toBeNull();
  });

  it('walks back successive own-latest moves without treating another seat’s action as its own', () => {
    const initial = createGame();
    const first = successfulMove(initial, 'light', 'e2', 'e3');
    const second = successfulMove(first, 'light', 'g1', 'f3');
    const third = successfulMove(second, 'dark', 'd7', 'd6');

    const undoHorse = requireRetraction(third, 'light').state;
    expect(getPieceAt(undoHorse.board, 'g1')).toMatchObject({ kind: 'feresenya' });
    expect(getPieceAt(undoHorse.board, 'f3')).toBeNull();
    expect(getPieceAt(undoHorse.board, 'e3')).toMatchObject({ player: 'light', kind: 'medeq' });
    expect(undoHorse.history.map((move) => [move.number, move.player])).toEqual([[1, 'light'], [2, 'dark']]);

    const undoMedeq = requireRetraction(undoHorse, 'light').state;
    expect(getPieceAt(undoMedeq.board, 'e2')).toMatchObject({ player: 'light', kind: 'medeq' });
    expect(getPieceAt(undoMedeq.board, 'e3')).toBeNull();
    expect(undoMedeq.history.map((move) => [move.number, move.player])).toEqual([[1, 'dark']]);
    expect(getPieceAt(undoMedeq.board, 'd6')).toMatchObject({ player: 'dark', kind: 'medeq' });
  });

  it('is strictly locked by the first capture for both seats', () => {
    const initial = fixturePosition([
      ...BASE_KINGS,
      ['e4', 'light', 'medeq'],
      ['d5', 'dark', 'medeq'],
    ], { phase: 'werera' });
    const captured = successfulMove(initial, 'light', 'e4', 'd5');
    const snapshot = JSON.stringify(captured);

    expect(captured.phase).toBe('alternating');
    expect(captured.firstCapture).not.toBeNull();
    for (const player of ['light', 'dark'] as const) {
      expect(canRetractWereraMove(captured, player)).toBe(false);
      expect(retractWereraMove(captured, player)).toMatchObject({
        ok: false,
        error: { code: 'retraction-unavailable' },
      });
    }
    expect(JSON.stringify(captured)).toBe(snapshot);
  });

  it.each([
    { player: 'light', from: 'a7', to: 'a8' },
    { player: 'dark', from: 'a2', to: 'a1' },
  ] as const)('restores a $player promoted medeq and its pre-promotion counters', ({ player, from, to }) => {
    const supportSquare: SquareName = player === 'light' ? 'h1' : 'h8';
    const supportId = `${player}-der-${supportSquare}`;
    const tracker = { pieceId: supportId, pieceKind: 'der' as const, moves: 2 };
    const initial = fixturePosition([
      ...BASE_KINGS,
      [from, player, 'medeq'],
      [supportSquare, player, 'der'],
    ], {
      phase: 'werera',
      sevenMove: {
        light: player === 'light' ? tracker : null,
        dark: player === 'dark' ? tracker : null,
      },
    });
    const medeqId = getPieceAt(initial.board, from)?.id;
    const promoted = successfulMove(initial, player, from, to, 'fers');
    const snapshot = JSON.stringify(promoted);

    expect(getPieceAt(promoted.board, to)).toMatchObject({ id: medeqId, kind: 'fers' });
    expect(promoted.sevenMove[player]).toBeNull();
    const result = requireRetraction(promoted, player);
    expect(getPieceAt(result.state.board, from)).toMatchObject({ id: medeqId, kind: 'medeq' });
    expect(getPieceAt(result.state.board, to)).toBeNull();
    expect(result.state.sevenMove[player]).toEqual(tracker);
    expect(result.state.history).toEqual([]);
    expect(result.state.lastMove).toBeNull();
    expect(JSON.stringify(promoted)).toBe(snapshot);
  });

  it('restores a sole-support count and recomputes a later opposing promotion', () => {
    const counted = fixturePosition([
      ...BASE_KINGS,
      ['h1', 'light', 'der'],
    ], {
      phase: 'werera',
      sevenMove: {
        light: { pieceId: 'light-der-h1', pieceKind: 'der', moves: 3 },
        dark: null,
      },
    });
    const moved = successfulMove(counted, 'light', 'h1', 'h2');
    expect(moved.sevenMove.light?.moves).toBe(4);
    const restored = requireRetraction(moved, 'light').state;
    expect(restored.sevenMove.light).toEqual({ pieceId: 'light-der-h1', pieceKind: 'der', moves: 3 });
    expect(getPieceAt(restored.board, 'h1')).toMatchObject({ kind: 'der' });

    const beforePromotion = fixturePosition([
      ...BASE_KINGS,
      ['e2', 'light', 'medeq'],
      ['a2', 'dark', 'medeq'],
    ], { phase: 'werera' });
    const lightMove = successfulMove(beforePromotion, 'light', 'e2', 'e3');
    const darkPromotion = successfulMove(lightMove, 'dark', 'a2', 'a1', 'fers');
    const rebuilt = requireRetraction(darkPromotion, 'light').state;
    expect(getPieceAt(rebuilt.board, 'e2')).toMatchObject({ player: 'light', kind: 'medeq' });
    expect(getPieceAt(rebuilt.board, 'a1')).toMatchObject({ player: 'dark', kind: 'fers' });
    expect(rebuilt.sevenMove.dark).toEqual({
      pieceId: 'dark-medeq-a2',
      pieceKind: 'fers',
      moves: 0,
    });
    expect(rebuilt.history).toHaveLength(1);
    expect(rebuilt.history[0]).toMatchObject({ number: 1, player: 'dark', promotion: 'fers' });
  });

  it('rejects a rebuild that would make a later opposing action illegal without changing state', () => {
    const initial = fixturePosition([
      ['e1', 'light', 'negus'],
      ['d8', 'dark', 'negus'],
      ['e8', 'dark', 'der'],
    ], { phase: 'werera' });
    const lightMove = successfulMove(initial, 'light', 'e1', 'f1');
    const darkMove = successfulMove(lightMove, 'dark', 'e8', 'e1');
    const snapshot = JSON.stringify(darkMove);

    const result = retractWereraMove(darkMove, 'light');
    expect(result).toMatchObject({ ok: false, error: { code: 'retraction-blocked' } });
    if (!result.ok) {
      expect(result.error.message).toMatch(/later Dark action e8–e1/i);
      expect(result.error.message).toMatch(/no state was changed/i);
    }
    expect(JSON.stringify(darkMove)).toBe(snapshot);

    const darkUndone = requireRetraction(darkMove, 'dark').state;
    const lightUndone = requireRetraction(darkUndone, 'light').state;
    expect(lightUndone.board).toEqual(initial.board);
    expect(lightUndone.history).toEqual([]);
  });
});

describe('senterej medeq attack geometry', () => {
  it.each([
    { player: 'light', square: 'e4', diagonals: ['d5', 'f5'], forward: 'e5' },
    { player: 'dark', square: 'e5', diagonals: ['d4', 'f4'], forward: 'e4' },
  ] as const)('attacks both $player forward diagonals but never straight ahead', ({ player, square, diagonals, forward }) => {
    const board = fixtureBoard([...BASE_KINGS, [square, player, 'medeq']]);
    for (const diagonal of diagonals) {
      expect(attacked(board, diagonal, player)).toBe(true);
    }
    expect(attacked(board, forward, player)).toBe(false);
  });

  it('attacks diagonals regardless of occupancy and respects both board edges', () => {
    const occupied = fixtureBoard([
      ...BASE_KINGS,
      ['e4', 'light', 'medeq'],
      ['d5', 'light', 'fil'],
      ['f5', 'dark', 'medeq'],
      ['e5', 'dark', 'medeq'],
    ]);
    expect(attacked(occupied, 'd5', 'light')).toBe(true);
    expect(attacked(occupied, 'f5', 'light')).toBe(true);
    expect(attacked(occupied, 'e5', 'light')).toBe(false);

    const lightEdge = fixtureBoard([...BASE_KINGS, ['a1', 'light', 'medeq']]);
    const darkEdge = fixtureBoard([...BASE_KINGS, ['h8', 'dark', 'medeq']]);
    expect(getAttackDestinations(lightEdge, toSquareIndex('a1') ?? -1).map(squareName)).toEqual(['b2']);
    expect(getAttackDestinations(darkEdge, toSquareIndex('h8') ?? -1).map(squareName)).toEqual(['g7']);
    expect(attacked(lightEdge, 'a2', 'light')).toBe(false);
    expect(attacked(darkEdge, 'h7', 'dark')).toBe(false);
  });
});
