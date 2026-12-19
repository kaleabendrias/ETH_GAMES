export type QaPlayer = 0 | 1;

export interface QaPosition {
  readonly pits: readonly number[];
  readonly captured: readonly [number, number];
  readonly currentPlayer: QaPlayer;
  readonly turn: number;
}

export interface QaCapture {
  readonly landingPit: number;
  readonly oppositePit: number;
  readonly capturedPits: readonly number[];
  readonly seeds: number;
}

export interface QaSweep {
  readonly exhaustedPlayer: QaPlayer;
  readonly recipient: QaPlayer;
  readonly seeds: number;
}

export interface QaCompletedMove {
  readonly kind: 'completed';
  readonly pits: readonly number[];
  readonly captured: readonly [number, number];
  readonly currentPlayer: QaPlayer;
  readonly turn: number;
  readonly phase: 'playing' | 'finished';
  readonly result: QaPlayer | 'draw' | null;
  readonly source: number;
  readonly opening: boolean;
  readonly path: readonly number[];
  readonly pathCounts: readonly number[];
  readonly relays: readonly { readonly pit: number; readonly seeds: number }[];
  readonly skipped: readonly number[];
  readonly endPit: number;
  readonly capture: QaCapture | null;
  readonly sweep: QaSweep | null;
}

export interface QaRejectedRelay {
  readonly kind: 'relay-safeguard';
}

export type QaMove = QaCompletedMove | QaRejectedRelay;

const QA_PIT_COUNT = 24;
const QA_ROW_SIZE = 12;
const QA_PLACEMENT_LIMIT = 4096;

function owner(pit: number): QaPlayer {
  return pit < QA_ROW_SIZE ? 0 : 1;
}

function rowTotal(pits: readonly number[], player: QaPlayer): number {
  let total = 0;
  const start = player * QA_ROW_SIZE;
  for (let index = start; index < start + QA_ROW_SIZE; index += 1) {
    total += pits[index] ?? 0;
  }
  return total;
}

/**
 * Independent test oracle transcribed from research/lamlameta.md §5. It shares
 * no implementation code with src/games/lamlameta. Invalid-source validation is
 * tested separately; this function expects an occupied pit owned by the player.
 */
export function oracleSow(position: QaPosition, source: number): QaMove {
  const player = position.currentPlayer;
  const opponent: QaPlayer = player === 0 ? 1 : 0;
  const board = [...position.pits];
  const score: [number, number] = [position.captured[0], position.captured[1]];
  const path: number[] = [];
  const pathCounts: number[] = [];
  const relays: { pit: number; seeds: number }[] = [];
  const skipped: number[] = [];
  const repeatingConfigurations = new Set<string>();
  const opening = position.turn === 1;

  let hand = board[source] ?? 0;
  let cursor = source;
  let endPit: number;
  let placements = 0;
  board[source] = 0;

  while (true) {
    const configuration = `${cursor}/${hand}/${board.join(',')}`;
    if (repeatingConfigurations.has(configuration) || placements >= QA_PLACEMENT_LIMIT) {
      return { kind: 'relay-safeguard' };
    }
    repeatingConfigurations.add(configuration);

    while (true) {
      cursor = (cursor + 1) % QA_PIT_COUNT;
      if (!opening && owner(cursor) === opponent && board[cursor] === 2) {
        skipped.push(cursor);
        continue;
      }
      break;
    }

    board[cursor] = (board[cursor] ?? 0) + 1;
    hand -= 1;
    placements += 1;
    path.push(cursor);
    pathCounts.push(board[cursor] ?? 0);

    if (hand > 0) continue;

    if (board[cursor] === 1) {
      endPit = cursor;
      break;
    }

    hand = board[cursor] ?? 0;
    board[cursor] = 0;
    relays.push({ pit: cursor, seeds: hand });
  }

  let capture: QaCapture | null = null;
  const oppositePit = QA_PIT_COUNT - 1 - endPit;
  if (owner(endPit) === player && board[oppositePit] === 2) {
    const capturedPits: number[] = [];
    for (let pit = opponent * QA_ROW_SIZE; pit < (opponent + 1) * QA_ROW_SIZE; pit += 1) {
      if (board[pit] === 2) capturedPits.push(pit);
    }
    for (const pit of capturedPits) board[pit] = 0;
    const seeds = capturedPits.length * 2;
    score[player] += seeds;
    capture = { landingPit: endPit, oppositePit, capturedPits, seeds };
  }

  const rowTotals: [number, number] = [rowTotal(board, 0), rowTotal(board, 1)];
  const finished = rowTotals[0] === 0 || rowTotals[1] === 0;
  let sweep: QaSweep | null = null;
  if (finished) {
    const recipient: QaPlayer | null = rowTotals[0] > 0 ? 0 : rowTotals[1] > 0 ? 1 : null;
    const remaining = board.reduce((sum, count) => sum + count, 0);
    if (recipient !== null && remaining > 0) {
      const exhaustedPlayer: QaPlayer = recipient === 0 ? 1 : 0;
      score[recipient] += remaining;
      board.fill(0);
      sweep = { exhaustedPlayer, recipient, seeds: remaining };
    }
  }

  const result = !finished
    ? null
    : score[0] === score[1]
      ? 'draw'
      : score[0] > score[1]
        ? 0
        : 1;

  return {
    kind: 'completed',
    pits: board,
    captured: score,
    currentPlayer: opponent,
    turn: position.turn + 1,
    phase: finished ? 'finished' : 'playing',
    result,
    source,
    opening,
    path,
    pathCounts,
    relays,
    skipped,
    endPit,
    capture,
    sweep,
  };
}

export function completedMove(move: QaMove): QaCompletedMove {
  if (move.kind !== 'completed') throw new Error('Independent oracle expected a terminating move.');
  return move;
}

export function qaPositionFromGame(position: QaPosition): QaPosition {
  return {
    pits: [...position.pits],
    captured: [position.captured[0], position.captured[1]],
    currentPlayer: position.currentPlayer,
    turn: position.turn,
  };
}

/** Deterministic PRNG for reproducible state generation and playouts. */
export function qaRandom(seed: number): () => number {
  let value = seed >>> 0;
  return () => {
    value = (Math.imul(value, 1664525) + 1013904223) >>> 0;
    return value / 0x100000000;
  };
}
