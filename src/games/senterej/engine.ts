import {
  createInitialBoard,
  fileOf,
  findKing,
  getPieceAt,
  otherPlayer,
  rankOf,
  squareName,
  supportingPieces,
  toSquareIndex,
} from './board';
import {
  PIECE_NAMES,
  SEVEN_MOVE_LIMIT,
  SHORT_PLAYER_NAMES,
} from './constants';
import { getMovementDestinations, isSquareAttacked } from './movement';
import type {
  Board,
  DrawReason,
  DrawResult,
  FirstCapture,
  GameResult,
  LegalMove,
  MoveRecord,
  MoveResult,
  Piece,
  Player,
  PositionStatus,
  Promotion,
  RetractionResult,
  RuleErrorCode,
  RuleFailure,
  SenterejState,
  SevenMoveTracker,
  SquareRef,
} from './types';

export interface CreatePositionOptions {
  readonly phase?: 'werera' | 'alternating';
  readonly currentPlayer?: Player | null;
  readonly capturedBy?: Readonly<Record<Player, readonly Piece[]>>;
  readonly sevenMove?: Readonly<Record<Player, SevenMoveTracker | null>>;
}

interface AppliedBoardMove {
  readonly board: Board;
  readonly captured: Piece | null;
  readonly movedPiece: Piece;
}

function failure(code: RuleErrorCode, message: string): RuleFailure {
  return { ok: false, error: { code, message } };
}

function isPromotionRank(player: Player, square: number): boolean {
  return player === 'light' ? rankOf(square) === 7 : rankOf(square) === 0;
}

function applyBoardMove(board: Board, move: LegalMove): AppliedBoardMove {
  const piece = board[move.from];
  if (piece === null || piece === undefined) {
    throw new Error('Cannot apply a board move from an empty square.');
  }
  const captured = board[move.to] ?? null;
  const movedPiece: Piece = move.promotion === 'fers'
    ? { ...piece, kind: 'fers' }
    : piece;
  const nextBoard = [...board];
  nextBoard[move.from] = null;
  nextBoard[move.to] = movedPiece;
  return { board: nextBoard, captured, movedPiece };
}

/** Legal movement on a board, independent of phase or turn ownership. */
function generateLegalMoves(board: Board, player: Player, onlyFrom?: number): LegalMove[] {
  if (findKing(board, player) === null) {
    return [];
  }

  const legal: LegalMove[] = [];
  for (let from = 0; from < board.length; from += 1) {
    if (onlyFrom !== undefined && from !== onlyFrom) {
      continue;
    }
    const piece = board[from];
    if (piece?.player !== player) {
      continue;
    }

    for (const to of getMovementDestinations(board, from)) {
      const target = board[to];
      // The reconstruction ends at checkmate; the negus is never captured.
      if (target?.kind === 'negus') {
        continue;
      }
      const promotion: Promotion | null =
        piece.kind === 'medeq' && isPromotionRank(player, to) ? 'fers' : null;
      const candidate: LegalMove = { from, to, promotion };
      const simulated = applyBoardMove(board, candidate).board;
      const king = findKing(simulated, player);
      if (king !== null && !isSquareAttacked(simulated, king, otherPlayer(player))) {
        legal.push(candidate);
      }
    }
  }
  return legal;
}

export function createGame(): SenterejState {
  return {
    board: createInitialBoard(),
    phase: 'werera',
    currentPlayer: null,
    firstCapture: null,
    capturedBy: { light: [], dark: [] },
    sevenMove: { light: null, dark: null },
    history: [],
    lastMove: null,
    result: null,
  };
}

/** Deterministic custom positions for analysis, replay embeds and rule tests. */
export function createPosition(
  board: Board,
  options: CreatePositionOptions = {},
): SenterejState {
  const phase = options.phase ?? 'alternating';
  return {
    ...createGame(),
    board: [...board],
    phase,
    currentPlayer: phase === 'werera' ? null : options.currentPlayer ?? 'light',
    ...(options.capturedBy === undefined ? {} : { capturedBy: options.capturedBy }),
    ...(options.sevenMove === undefined ? {} : { sevenMove: options.sevenMove }),
  };
}

export const createSenterejGame = createGame;

export function getLegalMoves(
  state: SenterejState,
  player: Player = state.currentPlayer ?? 'light',
  from?: SquareRef,
): LegalMove[] {
  if (state.phase === 'finished' || state.result !== null) {
    return [];
  }
  if (state.phase === 'alternating' && state.currentPlayer !== player) {
    return [];
  }
  const parsedFrom = from === undefined ? undefined : toSquareIndex(from);
  if (from !== undefined && parsedFrom === null) {
    return [];
  }
  return generateLegalMoves(state.board, player, parsedFrom ?? undefined);
}

export const legalMoves = getLegalMoves;

export function getLegalDestinations(
  state: SenterejState,
  player: Player,
  from: SquareRef,
): number[] {
  return getLegalMoves(state, player, from).map((move) => move.to);
}

export function isInCheck(
  state: Pick<SenterejState, 'board'>,
  player: Player,
): boolean {
  const king = findKing(state.board, player);
  return king !== null && isSquareAttacked(state.board, king, otherPlayer(player));
}

export function isCheckmate(
  state: Pick<SenterejState, 'board'>,
  player: Player,
): boolean {
  // A negus without non-pawn support cannot be mated under this reconstruction.
  if (supportingPieces(state.board, player).length === 0) {
    return false;
  }
  return isInCheck(state, player) && generateLegalMoves(state.board, player).length === 0;
}

export function isStalemateUnresolved(
  state: Pick<SenterejState, 'board'>,
  player: Player,
): boolean {
  return !isInCheck(state, player) && generateLegalMoves(state.board, player).length === 0;
}

export function canClaimBareKing(state: SenterejState, player: Player): boolean {
  return state.phase !== 'finished' && state.result === null &&
    findKing(state.board, player) !== null && supportingPieces(state.board, player).length === 0;
}

export function canClaimSevenMove(state: SenterejState, player: Player): boolean {
  const tracker = state.sevenMove[player];
  return state.phase !== 'finished' && state.result === null && tracker !== null &&
    tracker.moves >= SEVEN_MOVE_LIMIT;
}

export function getPositionStatus(state: SenterejState): PositionStatus {
  if (state.phase === 'finished' || state.result !== null) {
    return 'finished';
  }
  if (state.phase === 'werera') {
    return 'werera';
  }
  const player = state.currentPlayer ?? 'light';
  if (isCheckmate(state, player)) {
    return 'checkmate';
  }
  if (isStalemateUnresolved(state, player)) {
    return 'stalemate-unresolved';
  }
  return isInCheck(state, player) ? 'check' : 'playing';
}

function nextSevenMoveTrackers(
  state: SenterejState,
  board: Board,
  movedPiece: Piece,
): Readonly<Record<Player, SevenMoveTracker | null>> {
  const next: Record<Player, SevenMoveTracker | null> = { light: null, dark: null };

  for (const player of ['light', 'dark'] as const) {
    const support = supportingPieces(board, player);
    const solePiece = support.length === 1 ? support[0] : undefined;
    if (solePiece === undefined || solePiece.kind === 'negus' || solePiece.kind === 'medeq') {
      continue;
    }

    const previous = state.sevenMove[player];
    if (previous?.pieceId !== solePiece.id) {
      next[player] = { pieceId: solePiece.id, pieceKind: solePiece.kind, moves: 0 };
      continue;
    }

    const movedSolePiece = movedPiece.player === player && movedPiece.id === solePiece.id;
    next[player] = {
      ...previous,
      pieceKind: solePiece.kind,
      moves: previous.moves + (movedSolePiece ? 1 : 0),
    };
  }

  return next;
}

function isEnPassantAttempt(
  board: Board,
  piece: Piece,
  from: number,
  to: number,
): boolean {
  if (piece.kind !== 'medeq' || board[to] !== null) {
    return false;
  }
  const rankDelta = rankOf(to) - rankOf(from);
  const expectedDirection = piece.player === 'light' ? 1 : -1;
  if (rankDelta !== expectedDirection || Math.abs(fileOf(to) - fileOf(from)) !== 1) {
    return false;
  }
  const adjacent = board[from + (fileOf(to) - fileOf(from))];
  return adjacent?.kind === 'medeq' && adjacent.player !== piece.player;
}

function promotionError(
  piece: Piece,
  to: number,
  promotion: string | null | undefined,
): RuleFailure | null {
  if (promotion !== undefined && promotion !== null && promotion !== 'fers') {
    return failure(
      'invalid-promotion',
      'Senterej medeq promote only to a fers; rook, horse, fil and other promotions are not allowed.',
    );
  }
  const reachingLastRank = piece.kind === 'medeq' && isPromotionRank(piece.player, to);
  if (reachingLastRank && promotion !== 'fers') {
    return failure(
      'promotion-required',
      'This medeq reaches the last rank. Choose its only legal promotion: fers.',
    );
  }
  if (!reachingLastRank && promotion === 'fers') {
    return failure(
      'invalid-promotion',
      'Only a medeq reaching the farthest rank can promote, and then only to a fers.',
    );
  }
  return null;
}

function moveNotation(
  player: Player,
  piece: Piece,
  from: number,
  to: number,
  captured: Piece | null,
  promotion: Promotion | null,
  givesCheck: boolean,
  checkmate: boolean,
): string {
  const captureMark = captured === null ? '–' : '×';
  const promotionMark = promotion === null ? '' : ' = fers';
  const checkMark = checkmate ? ' #' : givesCheck ? ' +' : '';
  return `${SHORT_PLAYER_NAMES[player]} ${PIECE_NAMES[piece.kind]} ${squareName(from)} ${captureMark} ${squareName(to)}${promotionMark}${checkMark}`;
}

export function makeMove(
  state: SenterejState,
  player: Player,
  fromReference: SquareRef,
  toReference: SquareRef,
  promotion?: string | null,
): MoveResult {
  if (state.phase === 'finished' || state.result !== null) {
    return failure('game-over', 'This game is complete. Restart or replay to begin another game.');
  }

  const from = toSquareIndex(fromReference);
  const to = toSquareIndex(toReference);
  if (from === null || to === null) {
    return failure('invalid-square', 'Choose a square from a1 to h8.');
  }
  if (from === to) {
    return failure('same-square', 'The origin and destination must be different squares.');
  }
  if (state.phase === 'alternating' && state.currentPlayer !== player) {
    return failure(
      'not-your-turn',
      `Werera has ended. It is ${SHORT_PLAYER_NAMES[state.currentPlayer ?? 'light']}’s alternating turn.`,
    );
  }

  const piece = state.board[from];
  if (piece === null || piece === undefined) {
    return failure('empty-square', `There is no piece on ${squareName(from)}.`);
  }
  if (piece.player !== player) {
    return failure(
      'opponent-piece',
      `That piece belongs to ${SHORT_PLAYER_NAMES[piece.player]}. Move only your own pieces.`,
    );
  }

  // Give these documented exclusions specific explanations before generic geometry.
  if (piece.kind === 'negus' && rankOf(from) === rankOf(to) &&
      Math.abs(fileOf(to) - fileOf(from)) === 2) {
    return failure('no-castling', 'Senterej has no castling. Move the negus only one square at a time.');
  }
  if (isEnPassantAttempt(state.board, piece, from, to)) {
    return failure(
      'no-en-passant',
      'Senterej has no en passant. A medeq captures diagonally only onto an occupied square.',
    );
  }

  const target = state.board[to];
  if (target?.player === player) {
    return failure('own-piece', `${squareName(to)} is already occupied by your own ${PIECE_NAMES[target.kind]}.`);
  }
  if (!getMovementDestinations(state.board, from).includes(to)) {
    return failure(
      'illegal-move',
      `A ${PIECE_NAMES[piece.kind]} cannot move from ${squareName(from)} to ${squareName(to)} under the senterej movement rules.`,
    );
  }
  if (target?.kind === 'negus') {
    return failure('king-capture', 'The negus is checkmated, not captured. Choose a legal non-royal destination.');
  }

  const promotionFailure = promotionError(piece, to, promotion);
  if (promotionFailure !== null) {
    return promotionFailure;
  }

  const candidate = generateLegalMoves(state.board, player, from).find((move) => move.to === to);
  if (candidate === undefined) {
    return failure(
      'king-safety',
      'That move would leave your own negus attacked. Resolve the check or choose a safe move.',
    );
  }

  const applied = applyBoardMove(state.board, candidate);
  const captured = applied.captured;
  const opponent = otherPlayer(player);
  const phaseAfterCapture = captured !== null && state.phase === 'werera' ? 'alternating' : state.phase;
  const firstCapture: FirstCapture | null = captured !== null && state.firstCapture === null
    ? { by: player, piece: captured, at: to, moveNumber: state.history.length + 1 }
    : state.firstCapture;
  const capturedBy = captured === null
    ? state.capturedBy
    : {
        ...state.capturedBy,
        [player]: [...state.capturedBy[player], captured],
      };
  const sevenMove = nextSevenMoveTrackers(state, applied.board, applied.movedPiece);
  const opponentInCheck = isSquareAttacked(
    applied.board,
    findKing(applied.board, opponent) ?? -1,
    player,
  );
  const opponentHasNoMoves = generateLegalMoves(applied.board, opponent).length === 0;
  const opponentSupport = supportingPieces(applied.board, opponent).length;
  const checkmate = opponentInCheck && opponentHasNoMoves && opponentSupport > 0;
  const bareKingMate = opponentInCheck && opponentHasNoMoves && opponentSupport === 0;

  let result: GameResult | null = null;
  if (checkmate) {
    result = { outcome: 'win', winner: player, reason: 'checkmate' };
  } else if (bareKingMate) {
    result = { outcome: 'draw', reason: 'bare-king', player: opponent, claimed: false };
  } else {
    const tracker = sevenMove[player];
    if (tracker !== null && tracker.moves >= SEVEN_MOVE_LIMIT) {
      result = { outcome: 'draw', reason: 'seven-move', player, claimed: false };
    }
  }

  const move: MoveRecord = {
    number: state.history.length + 1,
    player,
    pieceId: piece.id,
    pieceKind: piece.kind,
    from,
    to,
    captured,
    promotion: candidate.promotion,
    phase: state.phase === 'werera' ? 'werera' : 'alternating',
    givesCheck: opponentInCheck,
    notation: moveNotation(
      player,
      piece,
      from,
      to,
      captured,
      candidate.promotion,
      opponentInCheck,
      checkmate,
    ),
    previousSevenMove: state.sevenMove,
  };

  return {
    ok: true,
    move,
    state: {
      board: applied.board,
      phase: result === null ? phaseAfterCapture : 'finished',
      currentPlayer: phaseAfterCapture === 'alternating' ? opponent : null,
      firstCapture,
      capturedBy,
      sevenMove,
      history: [...state.history, move],
      lastMove: move,
      result,
    },
  };
}

export const applyMove = makeMove;

function samePiece(
  first: Piece | null | undefined,
  second: Piece | null | undefined,
): boolean {
  if (first === null || first === undefined || second === null || second === undefined) {
    return first === second;
  }
  return first.id === second.id && first.kind === second.kind && first.player === second.player;
}

function sameCapturedPieceState(
  first: SenterejState['capturedBy'],
  second: SenterejState['capturedBy'],
): boolean {
  for (const player of ['light', 'dark'] as const) {
    const firstPieces = first[player];
    const secondPieces = second[player];
    if (firstPieces.length !== secondPieces.length ||
        !firstPieces.every((piece, index) => samePiece(piece, secondPieces[index]))) {
      return false;
    }
  }
  return true;
}

function hasSameMoveSemantics(original: MoveRecord, replayed: MoveRecord): boolean {
  return original.player === replayed.player &&
    original.pieceId === replayed.pieceId &&
    original.pieceKind === replayed.pieceKind &&
    original.from === replayed.from &&
    original.to === replayed.to &&
    original.promotion === replayed.promotion &&
    original.phase === replayed.phase &&
    samePiece(original.captured, replayed.captured);
}

function retractionDependencyFailure(target: MoveRecord, record: MoveRecord): RuleFailure {
  return failure(
    'retraction-blocked',
    `Retracting ${squareName(target.from)}–${squareName(target.to)} makes the later ${SHORT_PLAYER_NAMES[record.player]} action ${squareName(record.from)}–${squareName(record.to)} illegal. Retract that seat’s later move first; no state was changed.`,
  );
}

function latestOwnWereraMoveIndex(state: SenterejState, player: Player): number {
  if (state.phase !== 'werera' || state.result !== null || state.firstCapture !== null) {
    return -1;
  }

  for (let index = state.history.length - 1; index >= 0; index -= 1) {
    const move = state.history[index];
    if (move?.player === player && move.phase === 'werera' && move.captured === null) {
      return index;
    }
  }
  return -1;
}

/** Each seat may retract only its own latest active mobilisation action. */
export function canRetractWereraMove(state: SenterejState, player: Player): boolean {
  return latestOwnWereraMoveIndex(state, player) >= 0;
}

/**
 * Retract one own werera move while retaining later independent-seat actions.
 * The affected suffix is rebuilt through the ordinary rule engine, so a later
 * action that depends on the retracted position is never silently made illegal.
 */
export function retractWereraMove(state: SenterejState, player: Player): RetractionResult {
  const targetIndex = latestOwnWereraMoveIndex(state, player);
  if (targetIndex < 0) {
    return failure(
      'retraction-unavailable',
      state.phase === 'werera' && state.firstCapture === null
        ? `${SHORT_PLAYER_NAMES[player]} has no unretracted werera move. Make an own mobilisation move first.`
        : 'Werera retraction is unavailable after the first capture or during alternating play.',
    );
  }

  const target = state.history[targetIndex];
  if (target === undefined) {
    return failure('retraction-unavailable', 'The selected werera move is no longer available to retract.');
  }

  // Reverse the affected suffix on a copied board to recover the exact position
  // before the target. No capture can occur in a still-active werera history.
  const boardBeforeTarget = [...state.board];
  for (let index = state.history.length - 1; index >= targetIndex; index -= 1) {
    const record = state.history[index];
    if (record === undefined || record.phase !== 'werera' || record.captured !== null) {
      return failure('retraction-blocked', 'This history contains an action outside active werera and cannot be retracted.');
    }
    const movedPiece = boardBeforeTarget[record.to];
    if (movedPiece?.id !== record.pieceId || movedPiece.player !== record.player ||
        boardBeforeTarget[record.from] !== null) {
      return failure('retraction-blocked', 'The recorded werera position is inconsistent; restart to begin a clean game.');
    }
    boardBeforeTarget[record.to] = null;
    boardBeforeTarget[record.from] = movedPiece.kind === record.pieceKind
      ? movedPiece
      : { ...movedPiece, kind: record.pieceKind };
  }

  let rebuilt: SenterejState = {
    ...state,
    board: boardBeforeTarget,
    phase: 'werera',
    currentPlayer: null,
    firstCapture: null,
    sevenMove: target.previousSevenMove,
    history: state.history.slice(0, targetIndex),
    lastMove: state.history[targetIndex - 1] ?? null,
    result: null,
  };

  // Preserve later moves by the other seat, but recompute their numbering,
  // check notation, promotions and endgame counters against the rebuilt board.
  for (let index = targetIndex + 1; index < state.history.length; index += 1) {
    const record = state.history[index];
    if (record === undefined) {
      continue;
    }
    const capturedByBeforeReplay = rebuilt.capturedBy;
    const replayed = makeMove(rebuilt, record.player, record.from, record.to, record.promotion);
    if (!replayed.ok) {
      return retractionDependencyFailure(target, record);
    }

    // Legality alone is insufficient: restoring the retracted piece must not
    // change what a retained action did or allow it to end active werera.
    if (!hasSameMoveSemantics(record, replayed.move) ||
        replayed.move.captured !== null ||
        replayed.state.phase !== 'werera' ||
        replayed.state.currentPlayer !== null ||
        replayed.state.firstCapture !== null ||
        replayed.state.result !== null ||
        !sameCapturedPieceState(capturedByBeforeReplay, replayed.state.capturedBy)) {
      return retractionDependencyFailure(target, record);
    }
    rebuilt = replayed.state;
  }

  return { ok: true, state: rebuilt, retracted: target };
}

export const retractMove = retractWereraMove;

export function claimDraw(
  state: SenterejState,
  player: Player,
  reason: DrawReason,
): DrawResult {
  if (state.phase === 'finished' || state.result !== null) {
    return failure('game-over', 'This game already has a result. Replay to start a new position.');
  }

  const available = reason === 'bare-king'
    ? canClaimBareKing(state, player)
    : canClaimSevenMove(state, player);
  if (!available) {
    return failure(
      'draw-not-available',
      reason === 'bare-king'
        ? 'A bare-king draw requires a negus with no fers, fil, feresenya or der support; medeq do not count as support.'
        : `The sole supporting piece must complete ${SEVEN_MOVE_LIMIT} moves without mate before this draw can be claimed.`,
    );
  }

  return {
    ok: true,
    state: {
      ...state,
      phase: 'finished',
      result: { outcome: 'draw', reason, player, claimed: true },
    },
  };
}

export function getCapturedPieces(state: SenterejState, player: Player): readonly Piece[] {
  return state.capturedBy[player];
}

export function inspectSquare(
  state: Pick<SenterejState, 'board'>,
  reference: SquareRef,
): Piece | null {
  return getPieceAt(state.board, reference);
}
