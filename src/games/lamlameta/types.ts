export const PLAYER_IDS = [0, 1] as const;

export type Player = (typeof PLAYER_IDS)[number];
export type GameResult = Player | 'draw' | null;

export interface PathStep {
  /** Zero-based position in the complete sequence of seeds dropped this turn. */
  readonly sequence: number;
  /** Zero for the lifted hand; increments after each occupied-pit relay. */
  readonly relay: number;
  readonly pit: number;
  readonly resultingCount: number;
  readonly seedsRemaining: number;
}

export interface SkippedPit {
  readonly pit: number;
  readonly relay: number;
}

export interface RelayStep {
  readonly pit: number;
  readonly seeds: number;
  readonly relay: number;
}

export interface CaptureRecord {
  readonly landingPit: number;
  readonly oppositePit: number;
  readonly capturedPits: readonly number[];
  readonly seeds: number;
}

export interface SweepRecord {
  readonly exhaustedPlayer: Player;
  readonly recipient: Player;
  readonly seeds: number;
}

export interface MoveRecord {
  readonly turn: number;
  readonly player: Player;
  readonly source: number;
  readonly opening: boolean;
  readonly path: readonly PathStep[];
  readonly skipped: readonly SkippedPit[];
  readonly relays: readonly RelayStep[];
  readonly endPit: number;
  readonly capture: CaptureRecord | null;
  readonly sweep: SweepRecord | null;
}

export type GameEventKind =
  | 'lift'
  | 'skip'
  | 'relay'
  | 'end'
  | 'capture'
  | 'sweep'
  | 'finish';

export interface GameEvent {
  readonly kind: GameEventKind;
  readonly message: string;
  readonly player?: Player;
  readonly pit?: number;
  readonly pits?: readonly number[];
  readonly seeds?: number;
}

export interface LamlametaState {
  readonly phase: 'playing' | 'finished';
  /** Player 1 owns pits 0–11; Player 2 owns pits 12–23. */
  readonly pits: readonly number[];
  readonly captured: readonly [number, number];
  readonly currentPlayer: Player;
  /** One-based number of the turn currently being played. */
  readonly turn: number;
  readonly result: GameResult;
  readonly lastMove: MoveRecord | null;
  readonly events: readonly GameEvent[];
}

export type RuleErrorCode =
  | 'wrong-phase'
  | 'invalid-pit'
  | 'opponent-pit'
  | 'empty-pit'
  | 'non-terminating-relay';

export interface RuleFailure {
  readonly ok: false;
  readonly error: {
    readonly code: RuleErrorCode;
    readonly message: string;
  };
}

export interface RuleSuccess {
  readonly ok: true;
  readonly state: LamlametaState;
  readonly events: readonly GameEvent[];
}

export type RuleResult = RuleSuccess | RuleFailure;
