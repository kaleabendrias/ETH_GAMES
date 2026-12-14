import type { ResearchEntry, ResearchPlayability } from '../data/researchEntries';
import { researchEntries } from '../data/researchEntries';
import type { EvidenceLevel } from '../types/game';

export type ResearchStatus = 'playable' | 'partial' | 'blocked' | 'non-game';

export interface ResearchFilters {
  readonly query?: string;
  readonly category?: string;
  readonly evidence?: EvidenceLevel;
  readonly status?: ResearchStatus;
}

function normalize(value: string): string {
  return value.toLocaleLowerCase().trim();
}

export function getResearchEntryById(id: string): ResearchEntry | undefined {
  return researchEntries.find((entry) => entry.id === id);
}

export function getResearchEntriesByPlayability(
  playability: ResearchPlayability,
): ResearchEntry[] {
  return researchEntries.filter((entry) => entry.playability === playability);
}

export function getResearchStatus(entry: ResearchEntry): ResearchStatus {
  if (entry.playability === 'playable') {
    return 'playable';
  }
  if (entry.statusDetail.startsWith('Partial')) {
    return 'partial';
  }
  if (entry.statusDetail.startsWith('Non-game')) {
    return 'non-game';
  }
  return 'blocked';
}

export function filterResearchEntries(
  entries: readonly ResearchEntry[],
  filters: ResearchFilters = {},
): ResearchEntry[] {
  const query = normalize(filters.query ?? '');
  const category = normalize(filters.category ?? '');

  return entries.filter((entry) => {
    if (category !== '' && normalize(entry.category) !== category) {
      return false;
    }
    if (filters.evidence !== undefined && entry.evidenceLevel !== filters.evidence) {
      return false;
    }
    if (filters.status !== undefined && getResearchStatus(entry) !== filters.status) {
      return false;
    }
    if (query === '') {
      return true;
    }

    return [
      entry.title,
      entry.category,
      entry.region,
      entry.summary,
      entry.statusDetail,
      ...entry.altNames,
    ].some((value) => normalize(value).includes(query));
  });
}

export function listResearchCategories(entries: readonly ResearchEntry[]): string[] {
  return [...new Set(entries.map((entry) => entry.category))].sort((a, b) =>
    a.localeCompare(b, 'en'),
  );
}

export function sortResearchEntriesByTitle(
  entries: readonly ResearchEntry[],
): ResearchEntry[] {
  return [...entries].sort((a, b) => a.title.localeCompare(b.title, 'en'));
}

export interface ResearchStats {
  readonly total: number;
  readonly playable: number;
  /** All entries held from play, including partial and non-game evidence cards. */
  readonly blocked: number;
  readonly partial: number;
  readonly nonGame: number;
  readonly strong: number;
  readonly moderate: number;
  readonly weak: number;
  readonly veryWeak: number;
}

export function getResearchStats(): ResearchStats {
  return {
    total: researchEntries.length,
    playable: researchEntries.filter((entry) => entry.playability === 'playable').length,
    blocked: researchEntries.filter((entry) => entry.playability === 'blocked').length,
    partial: researchEntries.filter((entry) => getResearchStatus(entry) === 'partial').length,
    nonGame: researchEntries.filter((entry) => getResearchStatus(entry) === 'non-game').length,
    strong: researchEntries.filter((entry) => entry.evidenceLevel === 'strong').length,
    moderate: researchEntries.filter((entry) => entry.evidenceLevel === 'moderate').length,
    weak: researchEntries.filter((entry) => entry.evidenceLevel === 'weak').length,
    veryWeak: researchEntries.filter((entry) => entry.evidenceLevel === 'very-weak').length,
  };
}
