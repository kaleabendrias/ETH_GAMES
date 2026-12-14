import { BOARD_SIZE, SQUARE_COUNT } from './constants';
import type { Board, Piece, PieceKind, Player, SquareRef } from './types';

const FILES = 'abcdefgh';
const LIGHT_BACK_RANK: readonly PieceKind[] = [
  'der',
  'feresenya',
  'fil',
  'fers',
  'negus',
  'fil',
  'feresenya',
  'der',
];
const DARK_BACK_RANK: readonly PieceKind[] = [
  'der',
  'feresenya',
  'fil',
  'negus',
  'fers',
  'fil',
  'feresenya',
  'der',
];

export function otherPlayer(player: Player): Player {
  return player === 'light' ? 'dark' : 'light';
}

export function isSquareIndex(value: number): boolean {
  return Number.isInteger(value) && value >= 0 && value < SQUARE_COUNT;
}

export function toSquareIndex(reference: SquareRef): number | null {
  if (typeof reference === 'number') {
    return isSquareIndex(reference) ? reference : null;
  }

  const match = /^([a-h])([1-8])$/i.exec(reference.trim());
  if (match === null) {
    return null;
  }

  const file = FILES.indexOf((match[1] ?? '').toLowerCase());
  const rank = Number(match[2]) - 1;
  return rank * BOARD_SIZE + file;
}

export function squareName(index: number): string {
  if (!isSquareIndex(index)) {
    return 'invalid square';
  }
  return `${FILES[index % BOARD_SIZE] ?? ''}${Math.floor(index / BOARD_SIZE) + 1}`;
}

export function fileOf(index: number): number {
  return index % BOARD_SIZE;
}

export function rankOf(index: number): number {
  return Math.floor(index / BOARD_SIZE);
}

export function indexFromFileRank(file: number, rank: number): number | null {
  return file >= 0 && file < BOARD_SIZE && rank >= 0 && rank < BOARD_SIZE
    ? rank * BOARD_SIZE + file
    : null;
}

export function getPieceAt(board: Board, reference: SquareRef): Piece | null {
  const index = toSquareIndex(reference);
  return index === null ? null : board[index] ?? null;
}

export function findKing(board: Board, player: Player): number | null {
  const index = board.findIndex((piece) => piece?.player === player && piece.kind === 'negus');
  return index < 0 ? null : index;
}

export function supportingPieces(board: Board, player: Player): Piece[] {
  return board.filter(
    (piece): piece is Piece =>
      piece !== null && piece.player === player && piece.kind !== 'negus' && piece.kind !== 'medeq',
  );
}

export function createInitialBoard(): Board {
  const board: (Piece | null)[] = Array<Piece | null>(SQUARE_COUNT).fill(null);

  for (let file = 0; file < BOARD_SIZE; file += 1) {
    const lightKind = LIGHT_BACK_RANK[file];
    const darkKind = DARK_BACK_RANK[file];
    if (lightKind === undefined || darkKind === undefined) {
      throw new Error('Incomplete senterej back-rank definition.');
    }

    board[file] = { id: `light-${lightKind}-${file}`, kind: lightKind, player: 'light' };
    board[BOARD_SIZE + file] = {
      id: `light-medeq-${file}`,
      kind: 'medeq',
      player: 'light',
    };
    board[6 * BOARD_SIZE + file] = {
      id: `dark-medeq-${file}`,
      kind: 'medeq',
      player: 'dark',
    };
    board[7 * BOARD_SIZE + file] = {
      id: `dark-${darkKind}-${file}`,
      kind: darkKind,
      player: 'dark',
    };
  }

  return board;
}
