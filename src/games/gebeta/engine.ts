import { otherPlayer } from './board';
import { createModernGame, modernLegalPits, sowModern } from './modern';
import {
  createPankhurstGame,
  pankhurstLegalPits,
  passPankhurst,
  performOpening,
  resolvePankhurstRound,
  sowPankhurst,
} from './pankhurst';
import type {
  CreateGameOptions,
  GebetaState,
  ModernState,
  PankhurstState,
  Player,
  ProfileId,
  RuleFailure,
  RuleResult,
  SowingDirection,
} from './types';

export function createGame(profile: ProfileId, options: CreateGameOptions = {}): GebetaState {
  return profile === 'modern' ? createModernGame(options) : createPankhurstGame(options);
}

export function legalPits(state: GebetaState, player: Player = state.currentPlayer): number[] {
  return state.profile === 'modern' ? modernLegalPits(state, player) : pankhurstLegalPits(state, player);
}

export function sow(
  state: GebetaState,
  pit: number,
  direction: SowingDirection = 'anticlockwise',
): RuleResult<GebetaState> {
  return state.profile === 'modern'
    ? sowModern(state, pit, direction)
    : sowPankhurst(state, pit, direction);
}

export function pass(state: PankhurstState): RuleResult<PankhurstState> {
  return passPankhurst(state);
}

export function opening(state: PankhurstState): RuleResult<PankhurstState> {
  return performOpening(state);
}

export function resolveRound(state: PankhurstState): RuleResult<PankhurstState> {
  return resolvePankhurstRound(state);
}

export function canPass(state: PankhurstState): boolean {
  return state.phase === 'playing' && pankhurstLegalPits(state).length === 0 &&
    pankhurstLegalPits(state, otherPlayer(state.currentPlayer)).length > 0;
}

export function isModern(state: GebetaState): state is ModernState {
  return state.profile === 'modern';
}

export function isPankhurst(state: GebetaState): state is PankhurstState {
  return state.profile === 'pankhurst';
}

export function asFailure(result: RuleResult<GebetaState>): RuleFailure | null {
  return result.ok ? null : result;
}

export { createModernGame, modernLegalPits, sowModern } from './modern';
export {
  createPankhurstGame,
  pankhurstLegalPits,
  sowPankhurst,
  passPankhurst,
  performOpening,
  resolvePankhurstRound,
  createRefillPlan,
  drawLot,
  openingPath,
  ownedHoleSummary,
} from './pankhurst';
