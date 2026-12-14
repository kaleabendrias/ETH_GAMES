export const PLAYER_IDS = [0, 1] as const;

export type Player = (typeof PLAYER_IDS)[number];
export type ProfileId = 'modern' | 'pankhurst';
export type SowingDirection = 'anticlockwise' | 'clockwise';
export type GameResult = Player | 'draw' | null;

export interface GameEvent {
  readonly kind: 'opening' | 'sow' | 'relay' | 'capture' | 'weg' | 'pass' | 'refill' | 'lot' | 'finish';
  readonly message: string;
  readonly player?: Player;
  readonly pit?: number;
  readonly counters?: number;
}

export interface ModernState {
  readonly profile: 'modern';
  readonly phase: 'playing' | 'finished';
  readonly pits: readonly number[];
  readonly captured: readonly [number, number];
  readonly currentPlayer: Player;
  readonly turn: number;
  readonly result: GameResult;
  /** Whole-turn positions used only by the disclosed digital stalemate safeguard. */
  readonly positionHistory: readonly string[];
  readonly events: readonly GameEvent[];
}

export type RemainderResolution =
  | { readonly kind: 'none' }
  | { readonly kind: 'cede'; readonly recipient: Player; readonly donor: Player }
  | { readonly kind: 'lots' };

export interface RefillPlan {
  readonly counters: readonly [number, number];
  readonly baseHoles: readonly [number, number];
  readonly remainders: readonly [number, number];
  readonly resolution: RemainderResolution;
}

export interface ResolvedRefill extends RefillPlan {
  readonly round: number;
  readonly finalHoles: readonly [number, number];
  readonly lotWinner: Player | null;
  readonly lotSeed: number | null;
}

export interface PankhurstState {
  readonly profile: 'pankhurst';
  readonly phase: 'opening' | 'playing' | 'round-summary' | 'finished';
  readonly pits: readonly number[];
  /** Captured counters held off board during the current round. */
  readonly captured: readonly [number, number];
  readonly wegOwners: readonly (Player | null)[];
  readonly holeOwners: readonly Player[];
  readonly currentPlayer: Player;
  readonly openingPlayer: Player;
  readonly round: number;
  readonly turn: number;
  readonly result: Player | null;
  readonly refill: RefillPlan | null;
  readonly lastRefill: ResolvedRefill | null;
  readonly lotState: number;
  readonly events: readonly GameEvent[];
}

export type GebetaState = ModernState | PankhurstState;

export type RuleErrorCode =
  | 'wrong-direction'
  | 'wrong-phase'
  | 'invalid-pit'
  | 'opponent-pit'
  | 'unowned-hole'
  | 'empty-pit'
  | 'owned-weg'
  | 'pass-not-allowed'
  | 'non-terminating-relay';

export interface RuleFailure {
  readonly ok: false;
  readonly error: {
    readonly code: RuleErrorCode;
    readonly message: string;
  };
}

export interface RuleSuccess<S extends GebetaState> {
  readonly ok: true;
  readonly state: S;
  readonly events: readonly GameEvent[];
}

export type RuleResult<S extends GebetaState> = RuleSuccess<S> | RuleFailure;

export interface CreateGameOptions {
  readonly firstPlayer?: Player;
  /** Seed for deterministic digital lots when both players leave two counters. */
  readonly lotSeed?: number;
}
