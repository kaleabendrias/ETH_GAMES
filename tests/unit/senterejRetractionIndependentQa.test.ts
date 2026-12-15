import { describe, expect, it } from 'vitest';
import { getPieceAt } from '../../src/games/senterej/board';
import {
  canRetractWereraMove,
  createGame,
  getLegalMoves,
  makeMove,
  retractWereraMove,
} from '../../src/games/senterej/engine';
import { getAttackDestinations, isSquareAttacked } from '../../src/games/senterej/movement';
import type { MoveRecord, Player, SenterejState, SquareName } from '../../src/games/senterej/types';
import { QA_KINGS, qaIndex, qaPosition, qaRandom } from '../helpers/senterejQaIndependent';

function moved(state: SenterejState, player: Player, from: SquareName, to: SquareName, promotion?: 'fers'): SenterejState {
  const result = makeMove(state, player, from, to, promotion);
  if (!result.ok) throw new Error(`QA fixture move ${player} ${from}-${to} failed: ${result.error.code}`);
  return result.state;
}

function retracted(state: SenterejState, player: Player) {
  const result = retractWereraMove(state, player);
  if (!result.ok) throw new Error(`QA expected ${player} retraction: ${result.error.code} ${result.error.message}`);
  return result;
}

function historyShape(history: readonly MoveRecord[]) {
  return history.map((move) => ({
    player: move.player,
    pieceId: move.pieceId,
    pieceKind: move.pieceKind,
    from: move.from,
    to: move.to,
    captured: move.captured,
    promotion: move.promotion,
    phase: move.phase,
  }));
}

describe('independent retraction QA: own action, substitution and immutable replay', () => {
  it.each([
    { player: 'light' as const, from: 'e2' as const, to: 'e3' as const, substituteFrom: 'g1' as const, substituteTo: 'f3' as const, kind: 'feresenya' },
    { player: 'dark' as const, from: 'd7' as const, to: 'd6' as const, substituteFrom: 'g8' as const, substituteTo: 'f6' as const, kind: 'feresenya' },
  ])('retracts and substitutes only the $player seat’s own werera action', ({ player, from, to, substituteFrom, substituteTo, kind }) => {
    const initial = createGame();
    const opponent: Player = player === 'light' ? 'dark' : 'light';
    const afterMove = moved(initial, player, from, to);
    const beforeSnapshot = JSON.stringify(afterMove);

    expect(canRetractWereraMove(afterMove, player)).toBe(true);
    expect(canRetractWereraMove(afterMove, opponent)).toBe(false);
    expect(retractWereraMove(afterMove, opponent)).toMatchObject({ ok: false, error: { code: 'retraction-unavailable' } });
    expect(JSON.stringify(afterMove)).toBe(beforeSnapshot);

    const result = retracted(afterMove, player);
    expect(result.retracted.player).toBe(player);
    expect(getPieceAt(result.state.board, from)).toMatchObject({ player, kind: 'medeq' });
    expect(getPieceAt(result.state.board, to)).toBeNull();
    expect(result.state.history).toEqual([]);
    expect(result.state.phase).toBe('werera');
    expect(result.state.currentPlayer).toBeNull();
    expect(JSON.stringify(afterMove)).toBe(beforeSnapshot);

    const retractedSnapshot = JSON.stringify(result.state);
    const substituted = moved(result.state, player, substituteFrom, substituteTo);
    expect(JSON.stringify(result.state)).toBe(retractedSnapshot);
    expect(getPieceAt(substituted.board, substituteTo)).toMatchObject({ player, kind });
    expect(getPieceAt(substituted.board, from)).toMatchObject({ player, kind: 'medeq' });
    expect(substituted.history).toHaveLength(1);
    expect(substituted.history[0]).toMatchObject({ number: 1, player, from: qaIndex(substituteFrom), to: qaIndex(substituteTo) });
  });

  it('rebuilds later opposing history without mutating old records or changing their meaning', () => {
    let state = createGame();
    state = moved(state, 'dark', 'a7', 'a6'); // retained prefix
    state = moved(state, 'light', 'e2', 'e3'); // retracted action
    state = moved(state, 'dark', 'd7', 'd6'); // replayed suffix
    state = moved(state, 'dark', 'd6', 'd5'); // replayed suffix
    const originalSnapshot = JSON.stringify(state);
    const originalPrefix = state.history[0];
    const originalReplayOne = state.history[2];
    const originalReplayTwo = state.history[3];
    const originalReplaySnapshots = [JSON.stringify(originalReplayOne), JSON.stringify(originalReplayTwo)];

    const result = retracted(state, 'light');
    expect(historyShape(result.state.history)).toEqual(historyShape([
      state.history[0]!, state.history[2]!, state.history[3]!,
    ]));
    expect(result.state.history.map((move) => move.number)).toEqual([1, 2, 3]);
    expect(result.state.history[0]).toBe(originalPrefix);
    expect(result.state.history[1]).not.toBe(originalReplayOne);
    expect(result.state.history[2]).not.toBe(originalReplayTwo);
    expect(result.state.lastMove).toBe(result.state.history[2]);
    expect(getPieceAt(result.state.board, 'e2')).toMatchObject({ player: 'light', kind: 'medeq' });
    expect(getPieceAt(result.state.board, 'd5')).toMatchObject({ player: 'dark', kind: 'medeq' });
    expect(result.state.history.every((move) => move.phase === 'werera' && move.captured === null)).toBe(true);

    expect(JSON.stringify(state)).toBe(originalSnapshot);
    expect(JSON.stringify(originalReplayOne)).toBe(originalReplaySnapshots[0]);
    expect(JSON.stringify(originalReplayTwo)).toBe(originalReplaySnapshots[1]);
    expect(state.history.map((move) => move.number)).toEqual([1, 2, 3, 4]);
  });

  it('retracts successive own-latest actions without crossing the other seat boundary', () => {
    let state = createGame();
    state = moved(state, 'light', 'e2', 'e3');
    state = moved(state, 'light', 'g1', 'f3');
    state = moved(state, 'dark', 'd7', 'd6');

    const withoutHorse = retracted(state, 'light').state;
    expect(getPieceAt(withoutHorse.board, 'g1')).toMatchObject({ player: 'light', kind: 'feresenya' });
    expect(getPieceAt(withoutHorse.board, 'f3')).toBeNull();
    expect(getPieceAt(withoutHorse.board, 'e3')).toMatchObject({ player: 'light', kind: 'medeq' });
    expect(getPieceAt(withoutHorse.board, 'd6')).toMatchObject({ player: 'dark', kind: 'medeq' });

    const withoutMedeq = retracted(withoutHorse, 'light').state;
    expect(getPieceAt(withoutMedeq.board, 'e2')).toMatchObject({ player: 'light', kind: 'medeq' });
    expect(getPieceAt(withoutMedeq.board, 'e3')).toBeNull();
    expect(historyShape(withoutMedeq.history)).toEqual(historyShape([withoutHorse.history[1]!]));
    expect(canRetractWereraMove(withoutMedeq, 'light')).toBe(false);
    expect(canRetractWereraMove(withoutMedeq, 'dark')).toBe(true);
  });

  it.each([
    { player: 'light' as const, from: 'a7' as const, to: 'a8' as const },
    { player: 'dark' as const, from: 'h2' as const, to: 'h1' as const },
  ])('restores a $player promoted medeq at the rank boundary with stable identity', ({ player, from, to }) => {
    const initial = qaPosition([...QA_KINGS, [from, player, 'medeq']], player, 'werera');
    const promoted = moved(initial, player, from, to, 'fers');
    const promotedSnapshot = JSON.stringify(promoted);
    const id = getPieceAt(initial.board, from)?.id;

    const result = retracted(promoted, player);
    expect(getPieceAt(result.state.board, from)).toMatchObject({ id, player, kind: 'medeq' });
    expect(getPieceAt(result.state.board, to)).toBeNull();
    expect(result.state.history).toEqual([]);
    expect(result.state.lastMove).toBeNull();
    expect(result.state.sevenMove).toEqual(promoted.history[0]?.previousSevenMove);
    expect(JSON.stringify(promoted)).toBe(promotedSnapshot);
  });
});

describe('independent retraction QA: dependency rejection and strict capture cutoff', () => {
  it('atomically rejects a later opposing move that becomes illegal after retraction', () => {
    const initial = qaPosition([
      ['e1', 'light', 'negus'], ['d8', 'dark', 'negus'], ['e8', 'dark', 'der'],
    ], 'light', 'werera');
    const escaped = moved(initial, 'light', 'e1', 'f1');
    const dependent = moved(escaped, 'dark', 'e8', 'e1');
    const snapshot = JSON.stringify(dependent);

    const rejected = retractWereraMove(dependent, 'light');
    expect(rejected).toMatchObject({ ok: false, error: { code: 'retraction-blocked' } });
    if (!rejected.ok) expect(rejected.error.message).toMatch(/later Dark action e8–e1/i);
    expect(JSON.stringify(dependent)).toBe(snapshot);
    expect(getPieceAt(dependent.board, 'f1')).toMatchObject({ player: 'light', kind: 'negus' });
    expect(getPieceAt(dependent.board, 'e1')).toMatchObject({ player: 'dark', kind: 'der' });

    const darkFirst = retracted(dependent, 'dark').state;
    const lightSecond = retracted(darkFirst, 'light').state;
    expect(lightSecond.board).toEqual(initial.board);
    expect(lightSecond.history).toEqual([]);
  });

  it('rejects a dependency when replay would turn a recorded non-capture into a capture', () => {
    const initial = qaPosition([
      ['e4', 'light', 'negus'],
      ['d8', 'dark', 'negus'],
      ['a1', 'light', 'der'],
      ['h1', 'dark', 'der'],
    ], 'light', 'werera');
    const cleared = moved(initial, 'light', 'a1', 'a2');
    const dependent = moved(cleared, 'dark', 'h1', 'a1');
    const snapshot = JSON.stringify(dependent);
    expect(dependent.history[1]).toMatchObject({ captured: null, phase: 'werera' });
    expect(dependent.firstCapture).toBeNull();

    // Restoring Light's der to a1 makes Dark's later h1-a1 action a capture,
    // not the independent non-capturing action present in the immutable record.
    // It must be blocked just like an illegal replay; replay must not invent
    // the first capture or silently transition the rebuilt game to alternation.
    const result = retractWereraMove(dependent, 'light');
    expect(result).toMatchObject({ ok: false, error: { code: 'retraction-blocked' } });
    expect(JSON.stringify(dependent)).toBe(snapshot);
  });

  it.each(['light', 'dark'] as const)('locks every earlier move immediately after $player makes the first capture', (capturer) => {
    let state = createGame();
    if (capturer === 'light') {
      state = moved(state, 'light', 'e2', 'e3');
      state = moved(state, 'light', 'e3', 'e4');
      state = moved(state, 'dark', 'd7', 'd6');
      state = moved(state, 'dark', 'd6', 'd5');
      state = moved(state, 'light', 'e4', 'd5');
    } else {
      state = moved(state, 'light', 'a2', 'a3');
      state = moved(state, 'light', 'a3', 'a4');
      state = moved(state, 'light', 'a4', 'a5');
      state = moved(state, 'dark', 'b7', 'b6');
      state = moved(state, 'dark', 'b6', 'a5');
    }
    const snapshot = JSON.stringify(state);
    expect(state.phase).toBe('alternating');
    expect(state.firstCapture?.by).toBe(capturer);
    expect(state.currentPlayer).toBe(capturer === 'light' ? 'dark' : 'light');
    for (const player of ['light', 'dark'] as const) {
      expect(canRetractWereraMove(state, player)).toBe(false);
      expect(retractWereraMove(state, player)).toMatchObject({ ok: false, error: { code: 'retraction-unavailable' } });
    }
    expect(JSON.stringify(state)).toBe(snapshot);
  });

  it('rejects empty and ordinary-alternating retraction without changing state', () => {
    const initial = createGame();
    const alternating = qaPosition([...QA_KINGS, ['e2', 'light', 'medeq']]);
    for (const state of [initial, alternating]) {
      const snapshot = JSON.stringify(state);
      for (const player of ['light', 'dark'] as const) {
        expect(canRetractWereraMove(state, player)).toBe(false);
        expect(retractWereraMove(state, player)).toMatchObject({ ok: false, error: { code: 'retraction-unavailable' } });
      }
      expect(JSON.stringify(state)).toBe(snapshot);
    }
  });
});

describe('independent retraction QA: medeq attack regression and deterministic stress', () => {
  it.each([
    { player: 'light' as const, from: 'e4' as const, diagonals: ['d5', 'f5'] as const, straight: 'e5' as const },
    { player: 'dark' as const, from: 'e5' as const, diagonals: ['d4', 'f4'] as const, straight: 'e4' as const },
  ])('attacks $player diagonals regardless of occupancy and never attacks straight ahead', ({ player, from, diagonals, straight }) => {
    for (const occupancy of ['empty', 'own', 'opponent'] as const) {
      const occupants = occupancy === 'empty' ? [] : diagonals.map((square, index) => [
        square,
        occupancy === 'own' ? player : (player === 'light' ? 'dark' : 'light'),
        index === 0 ? 'fil' : 'medeq',
      ] as const);
      const board = qaPosition([
        ...QA_KINGS,
        [from, player, 'medeq'],
        ...occupants,
        [straight, player === 'light' ? 'dark' : 'light', 'medeq'],
      ], player, 'werera').board;
      for (const diagonal of diagonals) {
        expect(isSquareAttacked(board, qaIndex(diagonal), player), `${occupancy} ${diagonal}`).toBe(true);
      }
      expect(isSquareAttacked(board, qaIndex(straight), player), `${occupancy} straight`).toBe(false);
    }
  });

  it('clips medeq attacks at all four edges without file wrapping or straight attacks', () => {
    const cases = [
      { player: 'light' as const, from: 'a1' as const, attacks: ['b2'], nonAttack: 'a2' },
      { player: 'light' as const, from: 'h1' as const, attacks: ['g2'], nonAttack: 'h2' },
      { player: 'dark' as const, from: 'a8' as const, attacks: ['b7'], nonAttack: 'a7' },
      { player: 'dark' as const, from: 'h8' as const, attacks: ['g7'], nonAttack: 'h7' },
    ] as const;
    for (const item of cases) {
      const board = qaPosition([...QA_KINGS, [item.from, item.player, 'medeq']], item.player, 'werera').board;
      expect(getAttackDestinations(board, qaIndex(item.from)).map((index) => index)).toEqual([qaIndex(item.attacks[0])]);
      expect(isSquareAttacked(board, qaIndex(item.nonAttack), item.player)).toBe(false);
    }
  });

  it('preserves immutable history and werera invariants through seeded move/retraction sequences', () => {
    const random = qaRandom(0x7e7ac7);
    for (let session = 0; session < 8; session += 1) {
      let state = createGame();
      for (let step = 0; step < 30 && state.phase === 'werera'; step += 1) {
        const player: Player = random() < 0.5 ? 'light' : 'dark';
        const snapshot = JSON.stringify(state);
        if (random() < 0.3 && canRetractWereraMove(state, player)) {
          const targetIndex = state.history.map((move) => move.player).lastIndexOf(player);
          const expectedHistory = state.history.filter((_, index) => index !== targetIndex);
          const result = retractWereraMove(state, player);
          expect(JSON.stringify(state)).toBe(snapshot);
          if (result.ok) {
            expect(result.state.phase).toBe('werera');
            expect(result.state.currentPlayer).toBeNull();
            expect(result.state.firstCapture).toBeNull();
            expect(historyShape(result.state.history)).toEqual(historyShape(expectedHistory));
            state = result.state;
          } else {
            expect(result.error.code).toBe('retraction-blocked');
          }
          continue;
        }

        const legal = getLegalMoves(state, player).filter((move) => state.board[move.to] === null && move.promotion === null);
        if (legal.length === 0) continue;
        const choice = legal[Math.floor(random() * legal.length)]!;
        const result = makeMove(state, player, choice.from, choice.to, choice.promotion);
        expect(result.ok).toBe(true);
        expect(JSON.stringify(state)).toBe(snapshot);
        if (result.ok) state = result.state;
        expect(state.history).toHaveLength(JSON.parse(snapshot).history.length + 1);
      }
    }
  });
});
