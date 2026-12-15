import { describe, expect, it } from 'vitest';
import {
  createGame,
  getLegalMoves,
  inspectSquare,
  makeMove,
} from '../../src/games/senterej/engine';
import { BASE_KINGS, fixturePosition, requireSuccessfulMove, successfulMove } from '../helpers/senterejFixtures';

describe('werera free mobilisation and deterministic transition', () => {
  it('starts without an exclusive current player and lets both sides move without waiting', () => {
    const initial = createGame();
    expect(initial.phase).toBe('werera');
    expect(initial.currentPlayer).toBeNull();
    expect(getLegalMoves(initial, 'light').length).toBeGreaterThan(0);
    expect(getLegalMoves(initial, 'dark').length).toBeGreaterThan(0);

    const afterLight = successfulMove(initial, 'light', 'e2', 'e3');
    expect(afterLight.phase).toBe('werera');
    expect(afterLight.currentPlayer).toBeNull();
    expect(afterLight.lastMove?.player).toBe('light');

    const afterDark = successfulMove(afterLight, 'dark', 'e7', 'e6');
    expect(afterDark.phase).toBe('werera');
    expect(afterDark.currentPlayer).toBeNull();
    expect(afterDark.history.map((move) => move.player)).toEqual(['light', 'dark']);
  });

  it('does not force alternation or limit the same side to one werera move', () => {
    const initial = createGame();
    const first = successfulMove(initial, 'light', 'e2', 'e3');
    const second = successfulMove(first, 'light', 'e3', 'e4');
    const third = successfulMove(second, 'light', 'g1', 'f3');

    expect(third.history.map((move) => move.player)).toEqual(['light', 'light', 'light']);
    expect(third.history.every((move) => move.phase === 'werera')).toBe(true);
    expect(inspectSquare(third, 'e4')?.kind).toBe('medeq');
    expect(inspectSquare(third, 'f3')?.kind).toBe('feresenya');
    expect(third.phase).toBe('werera');
  });

  it('ends werera immediately on a non-pawn first capture and gives the opponent the next turn', () => {
    const state = fixturePosition([
      ...BASE_KINGS,
      ['e4', 'light', 'medeq'],
      ['d5', 'dark', 'der'],
      ['a7', 'dark', 'medeq'],
      ['a2', 'light', 'medeq'],
    ], { phase: 'werera' });

    const result = requireSuccessfulMove(state, 'light', 'e4', 'd5');
    expect(result.state.phase).toBe('alternating');
    expect(result.state.currentPlayer).toBe('dark');
    expect(result.state.firstCapture).toMatchObject({
      by: 'light',
      at: 35,
      moveNumber: 1,
      piece: { kind: 'der', player: 'dark' },
    });
    expect(result.state.capturedBy.light.map((piece) => piece.kind)).toEqual(['der']);
    expect(result.state.capturedBy.dark).toEqual([]);
    expect(result.state.history).toHaveLength(1);
    expect(result.move.captured?.kind).toBe('der');

    const secondSimultaneous = makeMove(result.state, 'light', 'a2', 'a3');
    expect(secondSimultaneous).toMatchObject({ ok: false, error: { code: 'not-your-turn' } });
    expect(inspectSquare(result.state, 'a2')?.kind).toBe('medeq');

    const darkResponse = requireSuccessfulMove(result.state, 'dark', 'a7', 'a6');
    expect(darkResponse.state.currentPlayer).toBe('light');
    expect(darkResponse.state.phase).toBe('alternating');
    expect(darkResponse.state.firstCapture?.moveNumber).toBe(1);
    expect(darkResponse.move.phase).toBe('alternating');
  });

  it('applies the same king-safety restrictions during werera', () => {
    const state = fixturePosition([
      ['e1', 'light', 'negus'],
      ['d8', 'dark', 'negus'],
      ['e8', 'dark', 'der'],
      ['e4', 'light', 'feresenya'],
    ], { phase: 'werera' });
    expect(getLegalMoves(state, 'light', 'e4')).toEqual([]);
    expect(makeMove(state, 'light', 'e4', 'c5')).toMatchObject({
      ok: false,
      error: { code: 'king-safety' },
    });
    expect(state.phase).toBe('werera');
  });

  it('rejects empty squares, opposing pieces and out-of-turn play without changing state', () => {
    const initial = createGame();
    expect(makeMove(initial, 'light', 'e7', 'e6')).toMatchObject({
      ok: false,
      error: { code: 'opponent-piece' },
    });
    expect(makeMove(initial, 'light', 'e4', 'e5')).toMatchObject({
      ok: false,
      error: { code: 'empty-square' },
    });
    expect(makeMove(initial, 'light', 'e2', 'e2')).toMatchObject({
      ok: false,
      error: { code: 'same-square' },
    });
    expect(makeMove(initial, 'light', 'z9', 'e2')).toMatchObject({
      ok: false,
      error: { code: 'invalid-square' },
    });
    expect(initial.history).toEqual([]);
  });
});

describe('fers-only medeq promotion', () => {
  const lightPosition = () => fixturePosition([
    ...BASE_KINGS,
    ['a7', 'light', 'medeq'],
  ]);

  it('offers only fers in generated legal moves and requires that choice', () => {
    const state = lightPosition();
    const legal = getLegalMoves(state, 'light', 'a7');
    expect(legal).toEqual([{ from: 48, to: 56, promotion: 'fers' }]);

    const omitted = makeMove(state, 'light', 'a7', 'a8');
    expect(omitted).toMatchObject({ ok: false, error: { code: 'promotion-required' } });
    expect(inspectSquare(state, 'a7')?.kind).toBe('medeq');
    expect(inspectSquare(state, 'a8')).toBeNull();
  });

  it.each(['queen', 'der', 'feresenya', 'fil', 'negus', 'medeq'])('rejects promotion to %s', (promotion) => {
    const result = makeMove(lightPosition(), 'light', 'a7', 'a8', promotion);
    expect(result).toMatchObject({ ok: false, error: { code: 'invalid-promotion' } });
    if (!result.ok) expect(result.error.message).toMatch(/only to a fers/i);
  });

  it('promotes a Light medeq to fers while retaining stable piece identity', () => {
    const state = lightPosition();
    const result = requireSuccessfulMove(state, 'light', 'a7', 'a8', 'fers');
    expect(inspectSquare(result.state, 'a7')).toBeNull();
    expect(inspectSquare(result.state, 'a8')).toMatchObject({
      id: 'light-medeq-a7',
      kind: 'fers',
      player: 'light',
    });
    expect(result.move.promotion).toBe('fers');
    expect(result.move.pieceKind).toBe('medeq');
    expect(result.move.notation).toContain('= fers');
  });

  it('promotes Dark on rank one and combines capture-promotion with the werera transition', () => {
    const dark = fixturePosition([
      ...BASE_KINGS,
      ['h2', 'dark', 'medeq'],
    ], { currentPlayer: 'dark' });
    const darkResult = requireSuccessfulMove(dark, 'dark', 'h2', 'h1', 'fers');
    expect(inspectSquare(darkResult.state, 'h1')).toMatchObject({ kind: 'fers', player: 'dark' });

    const capture = fixturePosition([
      ...BASE_KINGS,
      ['a7', 'light', 'medeq'],
      ['b8', 'dark', 'der'],
      ['a2', 'light', 'medeq'],
    ], { phase: 'werera' });
    const result = requireSuccessfulMove(capture, 'light', 'a7', 'b8', 'fers');
    expect(inspectSquare(result.state, 'b8')?.kind).toBe('fers');
    expect(result.state.capturedBy.light[0]?.kind).toBe('der');
    expect(result.state.phase).toBe('alternating');
    expect(result.state.currentPlayer).toBe('dark');
  });

  it('rejects a promotion request away from the last rank', () => {
    const state = fixturePosition([...BASE_KINGS, ['a2', 'light', 'medeq']]);
    expect(makeMove(state, 'light', 'a2', 'a3', 'fers')).toMatchObject({
      ok: false,
      error: { code: 'invalid-promotion' },
    });
  });
});
