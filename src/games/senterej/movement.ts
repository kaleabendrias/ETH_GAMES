import { BOARD_SIZE } from './constants';
import { fileOf, indexFromFileRank, rankOf } from './board';
import type { Board, Piece, Player } from './types';

const KING_STEPS = [
  [-1, -1], [0, -1], [1, -1],
  [-1, 0],           [1, 0],
  [-1, 1],  [0, 1],  [1, 1],
] as const;
const FERS_STEPS = [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const;
const FIL_STEPS = [[-2, -2], [2, -2], [-2, 2], [2, 2]] as const;
const HORSE_STEPS = [
  [-2, -1], [-2, 1], [-1, -2], [-1, 2],
  [1, -2], [1, 2], [2, -1], [2, 1],
] as const;
const DER_DIRECTIONS = [[-1, 0], [1, 0], [0, -1], [0, 1]] as const;

function addStepAttacks(
  from: number,
  steps: readonly (readonly [number, number])[],
): number[] {
  const destinations: number[] = [];
  for (const [fileDelta, rankDelta] of steps) {
    const to = indexFromFileRank(fileOf(from) + fileDelta, rankOf(from) + rankDelta);
    if (to !== null) {
      destinations.push(to);
    }
  }
  return destinations;
}

function addStepMoves(
  board: Board,
  from: number,
  piece: Piece,
  steps: readonly (readonly [number, number])[],
): number[] {
  return addStepAttacks(from, steps).filter((to) => board[to]?.player !== piece.player);
}

function addDerMoves(board: Board, from: number, piece: Piece): number[] {
  const destinations: number[] = [];
  for (const [fileDelta, rankDelta] of DER_DIRECTIONS) {
    let file = fileOf(from) + fileDelta;
    let rank = rankOf(from) + rankDelta;
    while (file >= 0 && file < BOARD_SIZE && rank >= 0 && rank < BOARD_SIZE) {
      const to = indexFromFileRank(file, rank);
      if (to === null) {
        break;
      }
      const target = board[to] ?? null;
      if (target === null) {
        destinations.push(to);
      } else {
        if (target.player !== piece.player) {
          destinations.push(to);
        }
        break;
      }
      file += fileDelta;
      rank += rankDelta;
    }
  }
  return destinations;
}

function addDerAttacks(board: Board, from: number): number[] {
  const destinations: number[] = [];
  for (const [fileDelta, rankDelta] of DER_DIRECTIONS) {
    let file = fileOf(from) + fileDelta;
    let rank = rankOf(from) + rankDelta;
    while (file >= 0 && file < BOARD_SIZE && rank >= 0 && rank < BOARD_SIZE) {
      const to = indexFromFileRank(file, rank);
      if (to === null) {
        break;
      }
      destinations.push(to);
      if (board[to] !== null) {
        break;
      }
      file += fileDelta;
      rank += rankDelta;
    }
  }
  return destinations;
}

/** Medeq attack geometry is deliberately independent of movement legality. */
function addMedeqAttacks(from: number, piece: Piece): number[] {
  const direction = piece.player === 'light' ? 1 : -1;
  return addStepAttacks(from, [[-1, direction], [1, direction]] as const);
}

function addMedeqMoves(board: Board, from: number, piece: Piece): number[] {
  const destinations: number[] = [];
  const direction = piece.player === 'light' ? 1 : -1;
  const forward = indexFromFileRank(fileOf(from), rankOf(from) + direction);

  // There is deliberately no initial double-step in senterej.
  if (forward !== null && board[forward] === null) {
    destinations.push(forward);
  }

  for (const to of addMedeqAttacks(from, piece)) {
    const target = board[to] ?? null;
    if (target !== null && target.player !== piece.player) {
      destinations.push(to);
    }
  }

  return destinations;
}

/**
 * Geometric destinations, including an opposing negus. The engine removes
 * negus capture and moves that leave the mover's own negus attacked.
 */
export function getMovementDestinations(board: Board, from: number): number[] {
  const piece = board[from];
  if (piece === null || piece === undefined) {
    return [];
  }

  switch (piece.kind) {
    case 'negus':
      return addStepMoves(board, from, piece, KING_STEPS);
    case 'fers':
      return addStepMoves(board, from, piece, FERS_STEPS);
    case 'fil':
      return addStepMoves(board, from, piece, FIL_STEPS);
    case 'feresenya':
      return addStepMoves(board, from, piece, HORSE_STEPS);
    case 'der':
      return addDerMoves(board, from, piece);
    case 'medeq':
      return addMedeqMoves(board, from, piece);
  }
}

/** Geometric attacks, including occupied and empty squares, not legal moves. */
export function getAttackDestinations(board: Board, from: number): number[] {
  const piece = board[from];
  if (piece === null || piece === undefined) {
    return [];
  }

  switch (piece.kind) {
    case 'negus':
      return addStepAttacks(from, KING_STEPS);
    case 'fers':
      return addStepAttacks(from, FERS_STEPS);
    case 'fil':
      return addStepAttacks(from, FIL_STEPS);
    case 'feresenya':
      return addStepAttacks(from, HORSE_STEPS);
    case 'der':
      return addDerAttacks(board, from);
    case 'medeq':
      return addMedeqAttacks(from, piece);
  }
}

export function isSquareAttacked(board: Board, square: number, byPlayer: Player): boolean {
  for (let from = 0; from < board.length; from += 1) {
    const piece = board[from];
    if (piece?.player === byPlayer && getAttackDestinations(board, from).includes(square)) {
      return true;
    }
  }
  return false;
}
