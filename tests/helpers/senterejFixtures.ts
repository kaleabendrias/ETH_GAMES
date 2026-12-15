import { createPosition } from '../../src/games/senterej/engine';
import { toSquareIndex } from '../../src/games/senterej/board';
import type {
  Board,
  Piece,
  PieceKind,
  Player,
  SenterejState,
  SevenMoveTracker,
  SquareName,
} from '../../src/games/senterej/types';

export type FixturePiece = readonly [square: SquareName, player: Player, kind: PieceKind];

export function fixtureBoard(entries: readonly FixturePiece[]): Board {
  const board: (Piece | null)[] = Array<Piece | null>(64).fill(null);
  for (const [square, player, kind] of entries) {
    const index = toSquareIndex(square);
    if (index === null) {
      throw new Error(`Invalid fixture square: ${square}`);
    }
    board[index] = { id: `${player}-${kind}-${square}`, kind, player };
  }
  return board;
}

export function fixturePosition(
  entries: readonly FixturePiece[],
  options: {
    readonly phase?: 'werera' | 'alternating';
    readonly currentPlayer?: Player;
    readonly sevenMove?: Readonly<Record<Player, SevenMoveTracker | null>>;
  } = {},
): SenterejState {
  return createPosition(fixtureBoard(entries), {
    phase: options.phase ?? 'alternating',
    currentPlayer: options.currentPlayer ?? 'light',
    ...(options.sevenMove === undefined ? {} : { sevenMove: options.sevenMove }),
  });
}

export const BASE_KINGS: readonly FixturePiece[] = [
  ['e1', 'light', 'negus'],
  ['d8', 'dark', 'negus'],
];

export function successfulMove(
  state: SenterejState,
  player: Player,
  from: string,
  to: string,
  promotion?: string,
) {
  const result = requireSuccessfulMove(state, player, from, to, promotion);
  return result.state;
}

export function requireSuccessfulMove(
  state: SenterejState,
  player: Player,
  from: string,
  to: string,
  promotion?: string,
) {
  const result = makeMoveForFixture(state, player, from, to, promotion);
  if (!result.ok) {
    throw new Error(`Expected ${from}–${to} to succeed: ${result.error.code} ${result.error.message}`);
  }
  return result;
}

// Kept behind the fixture helpers so every successful test asserts rather than
// narrowing a discriminated union with a cast.
import { makeMove as makeMoveForFixture } from '../../src/games/senterej/engine';
