import { describe, expect, it } from 'vitest';
import {
  canClaimBareKing,
  canClaimSevenMove,
  claimDraw,
  getLegalMoves,
  getPositionStatus,
  inspectSquare,
  isCheckmate,
  isInCheck,
  makeMove,
} from '../../src/games/senterej/engine';
import { fixturePosition, requireSuccessfulMove, successfulMove } from '../helpers/senterejFixtures';
import type { Player } from '../../src/games/senterej/types';

const NO_TRACKERS = { light: null, dark: null } as const;

describe('check and checkmate', () => {
  it('recognises checks from the distinct fers and fil powers', () => {
    const fers = fixturePosition([
      ['e1', 'light', 'negus'],
      ['d8', 'dark', 'negus'],
      ['c7', 'light', 'fers'],
    ]);
    expect(isInCheck(fers, 'dark')).toBe(true);

    const fil = fixturePosition([
      ['e1', 'light', 'negus'],
      ['d8', 'dark', 'negus'],
      ['b6', 'light', 'fil'],
      ['c7', 'light', 'medeq'], // Fil leaps over this intervening piece.
    ]);
    expect(isInCheck(fil, 'dark')).toBe(true);
  });

  it('awards checkmate only when the checked negus has non-pawn support and no safe legal move', () => {
    const state = fixturePosition([
      ['c7', 'light', 'negus'],
      ['a8', 'dark', 'negus'],
      ['h8', 'dark', 'der'],
      ['h1', 'light', 'der'],
    ]);
    const result = requireSuccessfulMove(state, 'light', 'h1', 'a1');

    expect(isInCheck(result.state, 'dark')).toBe(true);
    expect(isCheckmate(result.state, 'dark')).toBe(true);
    expect(result.state.phase).toBe('finished');
    expect(result.state.result).toEqual({ outcome: 'win', winner: 'light', reason: 'checkmate' });
    expect(result.move.notation).toContain('#');
    expect(getLegalMoves(result.state, 'dark')).toEqual([]);
    expect(makeMove(result.state, 'dark', 'a8', 'b8')).toMatchObject({
      ok: false,
      error: { code: 'game-over' },
    });
  });

  it('does not confuse check with mate when the negus has a safe escape', () => {
    const state = fixturePosition([
      ['e1', 'light', 'negus'],
      ['a8', 'dark', 'negus'],
      ['h8', 'dark', 'der'],
      ['a1', 'light', 'der'],
    ], { currentPlayer: 'dark' });
    expect(isInCheck(state, 'dark')).toBe(true);
    expect(isCheckmate(state, 'dark')).toBe(false);
    expect(getLegalMoves(state, 'dark').length).toBeGreaterThan(0);
  });
});

describe('bare-negus draw', () => {
  it('allows the reduced player to claim when only medeq remain alongside the negus', () => {
    const state = fixturePosition([
      ['e1', 'light', 'negus'],
      ['a1', 'light', 'der'],
      ['d8', 'dark', 'negus'],
      ['a7', 'dark', 'medeq'],
    ]);
    expect(canClaimBareKing(state, 'dark')).toBe(true);
    expect(canClaimBareKing(state, 'light')).toBe(false);
    expect(claimDraw(state, 'light', 'bare-king')).toMatchObject({
      ok: false,
      error: { code: 'draw-not-available' },
    });

    const result = claimDraw(state, 'dark', 'bare-king');
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.state.phase).toBe('finished');
    expect(result.state.result).toEqual({
      outcome: 'draw',
      reason: 'bare-king',
      player: 'dark',
      claimed: true,
    });
    expect(result.state.history).toEqual(state.history);
  });

  it('records the final supporting capture, then permits the bare-negus claim', () => {
    const state = fixturePosition([
      ['e1', 'light', 'negus'],
      ['a1', 'light', 'der'],
      ['c6', 'light', 'medeq'],
      ['d8', 'dark', 'negus'],
      ['d7', 'dark', 'feresenya'],
      ['a7', 'dark', 'medeq'],
    ]);
    const captured = requireSuccessfulMove(state, 'light', 'c6', 'd7');
    expect(captured.state.capturedBy.light[0]?.kind).toBe('feresenya');
    expect(captured.state.result).toBeNull();
    expect(canClaimBareKing(captured.state, 'dark')).toBe(true);

    const drawn = claimDraw(captured.state, 'dark', 'bare-king');
    expect(drawn.ok).toBe(true);
    if (drawn.ok) expect(drawn.state.result?.outcome).toBe('draw');
  });

  it('records a draw instead of an impermissible mate against an unsupported negus', () => {
    const state = fixturePosition([
      ['c7', 'light', 'negus'],
      ['a8', 'dark', 'negus'],
      ['h1', 'light', 'der'],
    ]);
    const result = requireSuccessfulMove(state, 'light', 'h1', 'a1');
    expect(isCheckmate(result.state, 'dark')).toBe(false);
    expect(result.state.result).toEqual({
      outcome: 'draw',
      reason: 'bare-king',
      player: 'dark',
      claimed: false,
    });
  });
});

describe('sole-support seven-move rule', () => {
  function countedPosition(moves: number) {
    return fixturePosition([
      ['e1', 'light', 'negus'],
      ['a1', 'light', 'der'],
      ['e2', 'light', 'medeq'],
      ['d8', 'dark', 'negus'],
      ['h8', 'dark', 'der'],
    ], {
      sevenMove: {
        light: { pieceId: 'light-der-a1', pieceKind: 'der', moves },
        dark: null,
      },
    });
  }

  it('counts only the sole supporting piece, not negus or medeq moves', () => {
    const kingMove = successfulMove(countedPosition(3), 'light', 'e1', 'f1');
    expect(kingMove.sevenMove.light?.moves).toBe(3);
    expect(kingMove.result).toBeNull();

    const pawnMove = successfulMove(countedPosition(3), 'light', 'e2', 'e3');
    expect(pawnMove.sevenMove.light?.moves).toBe(3);
    expect(pawnMove.result).toBeNull();

    const supportMove = successfulMove(countedPosition(3), 'light', 'a1', 'a2');
    expect(supportMove.sevenMove.light?.moves).toBe(4);
    expect(supportMove.result).toBeNull();
  });

  it('starts a new count when a sole support is first created and resets if support increases', () => {
    const initial = fixturePosition([
      ['e1', 'light', 'negus'],
      ['a1', 'light', 'der'],
      ['b1', 'light', 'fers'],
      ['d8', 'dark', 'negus'],
      ['h8', 'dark', 'der'],
    ], { sevenMove: NO_TRACKERS });
    expect(initial.sevenMove.light).toBeNull();

    const afterFersMove = successfulMove(initial, 'light', 'b1', 'c2');
    expect(afterFersMove.sevenMove.light).toBeNull();

    const promoted = fixturePosition([
      ['e1', 'light', 'negus'],
      ['a7', 'light', 'medeq'],
      ['d8', 'dark', 'negus'],
      ['h8', 'dark', 'der'],
    ], { sevenMove: NO_TRACKERS });
    const afterPromotion = successfulMove(promoted, 'light', 'a7', 'a8', 'fers');
    expect(afterPromotion.sevenMove.light).toEqual({
      pieceId: 'light-medeq-a7',
      pieceKind: 'fers',
      moves: 0,
    });
  });

  it('ends automatically in a draw immediately after seven non-mating support moves', () => {
    const state = countedPosition(6);
    expect(canClaimSevenMove(state, 'light')).toBe(false);
    const result = requireSuccessfulMove(state, 'light', 'a1', 'a2');
    expect(result.state.sevenMove.light?.moves).toBe(7);
    expect(result.state.phase).toBe('finished');
    expect(result.state.result).toEqual({
      outcome: 'draw',
      reason: 'seven-move',
      player: 'light',
      claimed: false,
    });
  });

  it('gives mate precedence when the seventh support move itself checkmates', () => {
    const state = fixturePosition([
      ['c7', 'light', 'negus'],
      ['a8', 'dark', 'negus'],
      ['h8', 'dark', 'der'],
      ['h1', 'light', 'der'],
    ], {
      sevenMove: {
        light: { pieceId: 'light-der-h1', pieceKind: 'der', moves: 6 },
        dark: null,
      },
    });
    const result = requireSuccessfulMove(state, 'light', 'h1', 'a1');
    expect(result.state.sevenMove.light?.moves).toBe(7);
    expect(result.state.result).toEqual({ outcome: 'win', winner: 'light', reason: 'checkmate' });
  });

  it('also supports an explicit claim for an already completed count', () => {
    const state = countedPosition(7);
    expect(canClaimSevenMove(state, 'light')).toBe(true);
    const result = claimDraw(state, 'light', 'seven-move');
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.state.result).toMatchObject({ reason: 'seven-move', claimed: true });
  });

  it.each(['light', 'dark'] as const)('rejects an unavailable seven-move claim for %s', (player: Player) => {
    const state = countedPosition(2);
    expect(claimDraw(state, player, 'seven-move')).toMatchObject({
      ok: false,
      error: { code: 'draw-not-available' },
    });
  });
});

describe('undocumented stalemate remains unresolved', () => {
  it('identifies no legal move without check without awarding an invented win or draw', () => {
    const state = fixturePosition([
      ['c7', 'light', 'negus'],
      ['b6', 'light', 'fers'],
      ['h6', 'light', 'der'],
      ['a8', 'dark', 'negus'],
      ['h7', 'dark', 'medeq'],
    ], { currentPlayer: 'dark' });

    expect(isInCheck(state, 'dark')).toBe(false);
    expect(getLegalMoves(state, 'dark')).toEqual([]);
    expect(getPositionStatus(state)).toBe('stalemate-unresolved');
    expect(state.phase).toBe('alternating');
    expect(state.result).toBeNull();
    expect(inspectSquare(state, 'a8')?.kind).toBe('negus');
  });
});
