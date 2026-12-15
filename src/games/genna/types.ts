export type Team = 0 | 1;
export type Score = [number, number];
export type ProfileId = 'traditional' | 'exhibition';
export type ClockRate = 1 | 12 | 60;
export type PenaltyAim = 'left' | 'centre' | 'right';

export interface Vector {
  x: number;
  y: number;
}

export interface TraditionalConfig {
  profile: 'traditional';
  /** A selectable digital default, not a fixed historical team size. */
  teamSize: number;
  fieldWidth: 72;
  fieldHeight: 36;
  goalWidth: 12;
  ending: 'target' | 'time';
  targetGoals: number;
  durationSeconds: number;
  seed: number;
}

export interface ExhibitionConfig {
  profile: 'exhibition';
  teamSize: 10;
  fieldWidth: 90;
  fieldHeight: 45;
  goalWidth: 12;
  seed: number;
}

export type MatchConfig = TraditionalConfig | ExhibitionConfig;

export interface PlayerState {
  id: string;
  team: Team;
  index: number;
  position: Vector;
  velocity: Vector;
  formation: Vector;
  stickCooldown: number;
}

export interface BallState {
  position: Vector;
  velocity: Vector;
  lastTouch: Team | null;
}

export type MatchPhase =
  | 'captains'
  | 'playing'
  | 'goal'
  | 'halftime'
  | 'extra-time-offer'
  | 'penalties'
  | 'finished';

export type MatchPeriod =
  | 'traditional'
  | 'first-half'
  | 'second-half'
  | 'extra-time'
  | 'penalties';

export type MatchEventKind =
  | 'ritual'
  | 'restart'
  | 'goal'
  | 'halftime'
  | 'second-half'
  | 'extra-time'
  | 'penalties'
  | 'result';

export interface MatchEvent {
  id: number;
  kind: MatchEventKind;
  message: string;
}

export interface PenaltyAttempt {
  team: Team;
  number: number;
  aim: PenaltyAim;
  keeperDive: PenaltyAim;
  scored: boolean;
}

export interface PenaltyState {
  attempts: PenaltyAttempt[];
  score: Score;
  currentTeam: Team;
}

export type ResultReason =
  | 'target'
  | 'agreed-time'
  | 'regulation'
  | 'extra-time'
  | 'penalties'
  | 'penalties-draw';

export interface MatchResult {
  profile: ProfileId;
  outcome: 'win' | 'draw';
  winner: Team | null;
  reason: ResultReason;
  score: Score;
  penaltyScore: Score | null;
}

export interface GennaState {
  config: MatchConfig;
  phase: MatchPhase;
  period: MatchPeriod;
  players: PlayerState[];
  ball: BallState;
  score: Score;
  controlledPlayerId: string;
  periodSeconds: number;
  breakSeconds: number;
  phaseSeconds: number;
  simulationAccumulator: number;
  clockRate: ClockRate;
  paused: boolean;
  restartTeam: Team;
  penalties: PenaltyState | null;
  result: MatchResult | null;
  seed: number;
  events: MatchEvent[];
  nextEventId: number;
  controlMessage: string;
}

export interface PlayerInput {
  move: Vector;
  strike: boolean;
  pass: boolean;
  shield: boolean;
}

export const EMPTY_INPUT: PlayerInput = {
  move: { x: 0, y: 0 },
  strike: false,
  pass: false,
  shield: false,
};

export interface TransitionSuccess {
  ok: true;
  state: GennaState;
}

export interface TransitionFailure {
  ok: false;
  error: string;
}

export type TransitionResult = TransitionSuccess | TransitionFailure;
