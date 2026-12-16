import type { Player, RuleFailure } from './types';

export const PITS_PER_ROW = 12;
export const PIT_COUNT = PITS_PER_ROW * 2;
export const INITIAL_SEEDS_PER_PIT = 2;
export const INITIAL_SEED_TOTAL = PIT_COUNT * INITIAL_SEEDS_PER_PIT;
export const MAX_RELAY_STEPS = 4096;
export const CUSTOMARY_OPENING_PITS = [10, 11] as const;

export const LAMLAMETA_SOURCE_URL = 'https://en.wikipedia.org/wiki/Lamlameta';
export const PANKHURST_1971_URL = 'https://www.africabib.org/rec.php?RID=P00045254';
export const PANKHURST_1982_URL = 'https://doi.org/10.1080/00672708209511298';

export function initialPits(): number[] {
  return Array<number>(PIT_COUNT).fill(INITIAL_SEEDS_PER_PIT);
}

export function otherPlayer(player: Player): Player {
  return player === 0 ? 1 : 0;
}

/** Adding one follows the single anticlockwise circuit around both rows. */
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

/**
 * The interface displays Player 2's row in reverse circuit order. Consequently
 * visually opposite pits always have indices that sum to 23.
 */
export function oppositePit(pit: number): number {
  return PIT_COUNT - 1 - pit;
}

export function isPit(pit: number): boolean {
  return Number.isInteger(pit) && pit >= 0 && pit < PIT_COUNT;
}

export function seedTotal(pits: readonly number[]): number {
  return pits.reduce((total, count) => total + count, 0);
}

export function rowSeedTotal(pits: readonly number[], player: Player): number {
  return playerRow(player).reduce((total, pit) => total + (pits[pit] ?? 0), 0);
}

export function capturedTuple(captured: readonly [number, number]): [number, number] {
  return [captured[0], captured[1]];
}

export function failure(code: RuleFailure['error']['code'], message: string): RuleFailure {
  return { ok: false, error: { code, message } };
}

export function uniquePits(pits: readonly number[]): number[] {
  return [...new Set(pits)].sort((a, b) => a - b);
}
