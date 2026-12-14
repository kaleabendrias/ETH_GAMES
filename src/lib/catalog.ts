import type { EvidenceLevel, GameMeta } from '../types/game';

export interface GameCatalogFilters {
  readonly query?: string;
  readonly category?: string;
  readonly evidence?: EvidenceLevel;
}

function normalize(value: string): string {
  return value.toLocaleLowerCase().trim();
}

/**
 * Pure catalog filter used by the home page and unit tests. It never mutates
 * the registry and returns a new array.
 */
export function filterGames(
  games: readonly GameMeta[],
  filters: GameCatalogFilters = {},
): GameMeta[] {
  const query = filters.query === undefined ? '' : normalize(filters.query);
  const category = filters.category === undefined ? '' : normalize(filters.category);

  return games.filter((game) => {
    if (category.length > 0 && normalize(game.category) !== category) {
      return false;
    }

    if (filters.evidence !== undefined && game.evidence !== filters.evidence) {
      return false;
    }

    if (query.length === 0) {
      return true;
    }

    return [game.title, game.category, game.region, ...game.altNames].some((value) =>
      normalize(value).includes(query),
    );
  });
}

export function listGameCategories(games: readonly GameMeta[]): string[] {
  return [...new Set(games.map((game) => game.category))].sort((a, b) =>
    a.localeCompare(b, 'en'),
  );
}

export function sortGamesByTitle(games: readonly GameMeta[]): GameMeta[] {
  return [...games].sort((a, b) => a.title.localeCompare(b.title, 'en'));
}
