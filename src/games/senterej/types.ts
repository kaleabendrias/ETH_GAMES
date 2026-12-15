export const PLAYERS = ['light', 'dark'] as const;

export type Player = (typeof PLAYERS)[number];
export type PieceKind = 'negus' | 'fers' | 'fil' | 'feresenya' | 'der' | 'medeq';
export type Promotion = 'fers';
export type GamePhase = 'werera' | 'alternating' | 'finished';
export type SquareName = `${'a' | 'b' | 'c' | 'd' | 'e' | 'f' | 'g' | 'h'}${'1' | '2' | '3' | '4' | '5' | '6' | '7' | '8'}`;
export type SquareRef = number | SquareName | string;

/** Stable identity is retained when a piece moves or a medeq promotes. */
export interface Piece {
  readonly id: string;
  readonly kind: PieceKind;
  readonly player: Player;
}

export type Board = readonly (Piece | null)[];

export interface LegalMove {
  readonly from: number;
  readonly to: number;
  readonly promotion: Promotion | null;
}

export interface MoveRecord {
  readonly number: number;
  readonly player: Player;
  readonly pieceId: string;
  readonly pieceKind: PieceKind;
  readonly from: number;
  readonly to: number;
  readonly captured: Piece | null;
  readonly promotion: Promotion | null;
  readonly phase: Exclude<GamePhase, 'finished'>;
  readonly givesCheck: boolean;
  readonly notation: string;
  /** Counter state before this move, retained so a werera action can be rebuilt exactly. */
  readonly previousSevenMove: Readonly<Record<Player, SevenMoveTracker | null>>;
}

export interface FirstCapture {
  readonly by: Player;
  readonly piece: Piece;
  readonly at: number;
  readonly moveNumber: number;
}

/**
 * The sourced count belongs to the sole supporting piece, not to king or pawn
 * moves. A tracker is created only when that endgame condition first arises.
 */
export interface SevenMoveTracker {
  readonly pieceId: string;
  readonly pieceKind: Exclude<PieceKind, 'negus' | 'medeq'>;
  readonly moves: number;
}

export type GameResult =
  | {
      readonly outcome: 'win';
      readonly winner: Player;
      readonly reason: 'checkmate';
    }
  | {
      readonly outcome: 'draw';
      readonly reason: 'bare-king' | 'seven-move';
      readonly player: Player;
      readonly claimed: boolean;
    };

export interface SenterejState {
  readonly board: Board;
  readonly phase: GamePhase;
  /** Null during werera because neither side owns an exclusive turn. */
  readonly currentPlayer: Player | null;
  readonly firstCapture: FirstCapture | null;
  /** Pieces captured BY each side, in capture order. */
  readonly capturedBy: Readonly<Record<Player, readonly Piece[]>>;
  readonly sevenMove: Readonly<Record<Player, SevenMoveTracker | null>>;
  readonly history: readonly MoveRecord[];
  readonly lastMove: MoveRecord | null;
  readonly result: GameResult | null;
}

export type RuleErrorCode =
  | 'game-over'
  | 'invalid-square'
  | 'empty-square'
  | 'opponent-piece'
  | 'not-your-turn'
  | 'same-square'
  | 'own-piece'
  | 'king-capture'
  | 'no-castling'
  | 'no-en-passant'
  | 'illegal-move'
  | 'king-safety'
  | 'promotion-required'
  | 'invalid-promotion'
  | 'retraction-unavailable'
  | 'retraction-blocked'
  | 'draw-not-available';

export interface RuleFailure {
  readonly ok: false;
  readonly error: {
    readonly code: RuleErrorCode;
    readonly message: string;
  };
}

export interface MoveSuccess {
  readonly ok: true;
  readonly state: SenterejState;
  readonly move: MoveRecord;
}

export interface DrawSuccess {
  readonly ok: true;
  readonly state: SenterejState;
}

export interface RetractionSuccess {
  readonly ok: true;
  readonly state: SenterejState;
  readonly retracted: MoveRecord;
}

export type MoveResult = MoveSuccess | RuleFailure;
export type DrawResult = DrawSuccess | RuleFailure;
export type RetractionResult = RetractionSuccess | RuleFailure;
export type DrawReason = 'bare-king' | 'seven-move';

export type PositionStatus =
  | 'werera'
  | 'playing'
  | 'check'
  | 'checkmate'
  | 'stalemate-unresolved'
  | 'finished';
