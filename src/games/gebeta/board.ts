import type { Player, RuleFailure } from './types';

export const PIT_COUNT = 12;
export const PITS_PER_ROW = 6;
export const INITIAL_COUNTERS_PER_PIT = 4;
export const INITIAL_COUNTER_TOTAL = PIT_COUNT * INITIAL_COUNTERS_PER_PIT;
export const MAX_RELAY_STEPS = 4096;

export const MODERN_SOURCE_URL = 'https://gebeta.net/gebeta-ethiopian-board-game/';
export const PANKHURST_SOURCE_URL = 'https://www.edgepedia.org/gabata-shoa-and-adegrat';
export const LUDII_SOURCE_URL = 'https://ludii.games/details.php?keyword=Gabata+%28Shoa+and+Adegrat%29';

export function initialPits(): number[] {
  return Array<number>(PIT_COUNT).fill(INITIAL_COUNTERS_PER_PIT);
}

export function initialHoleOwners(): Player[] {
  return Array.from({ length: PIT_COUNT }, (_, pit) => rowOwner(pit));
}

export function emptyWegs(): (Player | null)[] {
  return Array<Player | null>(PIT_COUNT).fill(null);
}

export function otherPlayer(player: Player): Player {
  return player === 0 ? 1 : 0;
}

/** Pits 0–5 and 6–11 form the two seat rows; +1 follows the anticlockwise circuit. */
export function nextPit(pit: number): number {
  return (pit + 1) % PIT_COUNT;
}

export function rowOwner(pit: number): Player {
  return pit < PITS_PER_ROW ? 0 : 1;
}

export function playerRow(player: Player): number[] {
  const start = player * PITS_PER_ROW;
  return Array.from({ length: PITS_PER_ROW }, (_, offset) => start + offset);
}

export function isPit(pit: number): boolean {
  return Number.isInteger(pit) && pit >= 0 && pit < PIT_COUNT;
}

export function counterTotal(pits: readonly number[]): number {
  return pits.reduce((total, count) => total + count, 0);
}

export function capturedTuple(captured: readonly [number, number]): [number, number] {
  return [captured[0], captured[1]];
}

export function failure(code: RuleFailure['error']['code'], message: string): RuleFailure {
  return { ok: false, error: { code, message } };
}

export function holeCount(owners: readonly Player[], player: Player): number {
  return owners.filter((owner) => owner === player).length;
}

export function appendEvents<T extends { readonly events: readonly import('./types').GameEvent[] }>(
  state: T,
  events: readonly import('./types').GameEvent[],
): T {
  return { ...state, events: [...state.events, ...events].slice(-24) };
}
