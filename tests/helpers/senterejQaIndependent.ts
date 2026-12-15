import { createPosition } from '../../src/games/senterej/engine';
import type {
  Board,
  LegalMove,
  Piece,
  PieceKind,
  Player,
  SenterejState,
  SquareName,
} from '../../src/games/senterej/types';

/** QA-owned fixtures: no production or developer test-helper dependencies. */
export type QaFixturePiece = readonly [square: SquareName, player: Player, kind: PieceKind];

export function qaIndex(square: SquareName): number {
  const file = 'abcdefgh'.indexOf(square[0] ?? '');
  const rank = Number(square[1]) - 1;
  if (file < 0 || rank < 0 || rank > 7) throw new Error(`Bad QA square: ${square}`);
  return rank * 8 + file;
}

export function qaBoard(entries: readonly QaFixturePiece[]): Board {
  const board: (Piece | null)[] = Array<Piece | null>(64).fill(null);
  for (const [square, player, kind] of entries) {
    const index = qaIndex(square);
    if (board[index] !== null) throw new Error(`Duplicate QA piece on ${square}`);
    board[index] = { id: `qa-${player}-${kind}-${square}`, player, kind };
  }
  return board;
}

export function qaPosition(
  entries: readonly QaFixturePiece[],
  currentPlayer: Player = 'light',
  phase: 'werera' | 'alternating' = 'alternating',
): SenterejState {
  return createPosition(qaBoard(entries), { currentPlayer, phase });
}

export const QA_KINGS = [
  ['e1', 'light', 'negus'],
  ['d8', 'dark', 'negus'],
] as const satisfies readonly QaFixturePiece[];

function location(index: number): readonly [file: number, rank: number] {
  return [index % 8, Math.floor(index / 8)];
}

function indexAt(file: number, rank: number): number | null {
  return Number.isInteger(file) && Number.isInteger(rank) &&
    file >= 0 && file < 8 && rank >= 0 && rank < 8 ? rank * 8 + file : null;
}

const STEP_SETS: Readonly<Partial<Record<PieceKind, readonly (readonly [number, number])[]>>> = {
  negus: [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]],
  fers: [[-1, -1], [1, -1], [-1, 1], [1, 1]],
  fil: [[-2, -2], [2, -2], [-2, 2], [2, 2]],
  feresenya: [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]],
};

/**
 * Independent geometric oracle. Attack generation deliberately differs from
 * movement generation for medeq: a pawn attacks diagonals even when empty, and
 * never attacks its straight-ahead square.
 */
export function oracleGeometry(board: Board, from: number, attackOnly = false): number[] {
  const piece = board[from];
  if (piece == null) return [];
  const [file, rank] = location(from);
  const result: number[] = [];
  const steps = STEP_SETS[piece.kind];
  if (steps !== undefined) {
    for (const [df, dr] of steps) {
      const to = indexAt(file + df, rank + dr);
      if (to !== null && board[to]?.player !== piece.player) result.push(to);
    }
    return result;
  }

  if (piece.kind === 'der') {
    for (const [df, dr] of [[-1, 0], [1, 0], [0, -1], [0, 1]] as const) {
      let f = file + df;
      let r = rank + dr;
      while (indexAt(f, r) !== null) {
        const to = indexAt(f, r);
        if (to === null) break;
        const occupant = board[to];
        if (occupant == null) {
          result.push(to);
        } else {
          if (occupant.player !== piece.player) result.push(to);
          break;
        }
        f += df;
        r += dr;
      }
    }
    return result;
  }

  const direction = piece.player === 'light' ? 1 : -1;
  for (const df of [-1, 1]) {
    const to = indexAt(file + df, rank + direction);
    if (to !== null && (attackOnly || (board[to] != null && board[to]?.player !== piece.player))) {
      if (board[to]?.player !== piece.player) result.push(to);
    }
  }
  if (!attackOnly) {
    const forward = indexAt(file, rank + direction);
    if (forward !== null && board[forward] == null) result.push(forward);
  }
  return result;
}

export function oracleAttacked(board: Board, square: number, attacker: Player): boolean {
  for (let from = 0; from < 64; from += 1) {
    if (board[from]?.player === attacker && oracleGeometry(board, from, true).includes(square)) {
      return true;
    }
  }
  return false;
}

function oracleKing(board: Board, player: Player): number | null {
  for (let index = 0; index < 64; index += 1) {
    const piece = board[index];
    if (piece?.player === player && piece.kind === 'negus') return index;
  }
  return null;
}

export function oracleLegalMoves(board: Board, player: Player, onlyFrom?: number): LegalMove[] {
  if (oracleKing(board, player) === null) return [];
  const legal: LegalMove[] = [];
  for (let from = 0; from < 64; from += 1) {
    const piece = board[from];
    if (piece?.player !== player || (onlyFrom !== undefined && onlyFrom !== from)) continue;
    for (const to of oracleGeometry(board, from)) {
      if (board[to]?.kind === 'negus') continue;
      const next = [...board];
      next[from] = null;
      next[to] = piece;
      const king = oracleKing(next, player);
      if (king === null || oracleAttacked(next, king, player === 'light' ? 'dark' : 'light')) continue;
      const [, rank] = location(to);
      const promotes = piece.kind === 'medeq' && rank === (player === 'light' ? 7 : 0);
      legal.push({ from, to, promotion: promotes ? 'fers' : null });
    }
  }
  return legal;
}

export function qaSortedMoves(moves: readonly LegalMove[]): string[] {
  return moves.map((move) => `${move.from}-${move.to}-${move.promotion ?? ''}`).sort();
}

/** Deterministic PRNG so any randomized failure can be replayed exactly. */
export function qaRandom(seed: number): () => number {
  let value = seed >>> 0;
  return () => {
    value = (value * 1664525 + 1013904223) >>> 0;
    return value / 0x100000000;
  };
}
