import type { GameDefinition } from '../types/game';
import { gebetaMetadata } from './gebeta/metadata';
import { gennaMetadata } from './genna/metadata';
import { lamlametaMetadata } from './lamlameta/metadata';
import { leylaMetadata } from './leyla/metadata';
import { senterejMetadata } from './senterej/metadata';
import { tapataMetadata } from './tapata/metadata';

const GAME_ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/**
 * Validates ids at module load. A duplicate or malformed id is a programming
 * error, not a recoverable application state.
 */
export function assertUniqueGameIds<T extends { readonly id: string }>(
  games: readonly T[],
): readonly T[] {
  const seen = new Set<string>();

  for (const game of games) {
    if (!GAME_ID_PATTERN.test(game.id)) {
      throw new Error(
        `Invalid game id "${game.id}". Use lowercase letters, digits and single hyphens.`,
      );
    }

    if (seen.has(game.id)) {
      throw new Error(`Duplicate game id "${game.id}" in the game registry.`);
    }

    seen.add(game.id);
  }

  return games;
}

/**
 * Registers a complete implementation without registering its component in the
 * initial bundle. Cultural metadata is checked here so an incomplete game cannot
 * silently become playable.
 */
export function defineGame(definition: GameDefinition): GameDefinition {
  assertUniqueGameIds([definition]);

  if (definition.sources.length === 0) {
    throw new Error(`Game "${definition.id}" must cite at least one source.`);
  }

  if (definition.rulesProfiles.length === 0) {
    throw new Error(`Game "${definition.id}" must declare at least one rule profile.`);
  }

  if (definition.reconstructionNote.trim() === '') {
    throw new Error(`Game "${definition.id}" must include a reconstruction note.`);
  }

  for (const source of definition.sources) {
    let url: URL;
    try {
      url = new URL(source.url);
    } catch {
      throw new Error(`Game "${definition.id}" has an invalid source URL.`);
    }

    if (url.protocol !== 'https:' && url.protocol !== 'http:') {
      throw new Error(`Game "${definition.id}" sources must use HTTP(S) URLs.`);
    }
  }

  return definition;
}

export function getGameById(
  games: readonly GameDefinition[],
  id: string,
): GameDefinition | undefined {
  return games.find((game) => game.id === id);
}

/**
 * The production catalog. Add a completed module with `defineGame`, for example
 * using `load: () => import('./game-id')`. Test fixtures and pending research
 * candidates must never be registered here.
 */
export const gameRegistry: readonly GameDefinition[] = assertUniqueGameIds([
  defineGame({
    ...gebetaMetadata,
    load: () => import('./gebeta'),
  }),
  defineGame({
    ...senterejMetadata,
    load: () => import('./senterej'),
  }),
  defineGame({
    ...gennaMetadata,
    load: () => import('./genna'),
  }),
  defineGame({
    ...lamlametaMetadata,
    load: () => import('./lamlameta'),
  }),
  defineGame({
    ...tapataMetadata,
    load: () => import('./tapata'),
  }),
  defineGame({
    ...leylaMetadata,
    load: () => import('./leyla'),
  }),
]);
