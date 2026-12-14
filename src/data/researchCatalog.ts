import passOneCatalog from '../../research/_catalog-pass1.json';
import passTwoCatalog from '../../research/_catalog-pass2.json';
import type { GameSource } from '../types/game';

/** Structural view of the researcher's version-controlled catalog records. */
export interface ResearchCatalogRecord {
  readonly proposedId: string;
  readonly name: string;
  readonly altNames: readonly string[];
  readonly regions: readonly string[];
  readonly languages: readonly string[];
  readonly communities: readonly string[];
  readonly category: string;
  readonly summary: string;
  readonly sources: readonly GameSource[];
  readonly evidenceStrength: string;
  readonly digitalAdaptation: string;
  readonly possibleDuplicateOf: string | null;
}

interface VerificationChange {
  readonly field: string;
  readonly newValue: unknown;
}

interface VerificationUpdate {
  readonly proposedId: string;
  readonly changes: readonly VerificationChange[];
}

const records = [
  ...(passOneCatalog as ResearchCatalogRecord[]),
  ...(passTwoCatalog.newCandidates as ResearchCatalogRecord[]),
] as const;

const verificationUpdates = passTwoCatalog.verificationUpdates as unknown as readonly VerificationUpdate[];

const recordById = new Map(records.map((record) => [record.proposedId, record]));

export function getResearchCatalogRecord(id: string): ResearchCatalogRecord | undefined {
  return recordById.get(id);
}

function isGameSource(value: unknown): value is GameSource {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.title === 'string' &&
    typeof candidate.url === 'string' &&
    typeof candidate.supports === 'string'
  );
}

/**
 * Sources added by pass-two verification supplement, rather than overwrite, the
 * original bibliography. Duplicate URLs are removed while retaining first-seen order.
 */
export function getResearchSources(id: string): readonly GameSource[] {
  const record = getResearchCatalogRecord(id);
  if (record === undefined) {
    return [];
  }

  const verifiedAdditions = verificationUpdates
    .filter((update) => update.proposedId === id)
    .flatMap((update) =>
      update.changes.flatMap((change) => {
        if (change.field !== 'sources' || !Array.isArray(change.newValue)) {
          return [];
        }
        return change.newValue.filter(isGameSource);
      }),
    );

  const sourceByUrl = new Map<string, GameSource>();
  for (const source of [...record.sources, ...verifiedAdditions]) {
    if (!sourceByUrl.has(source.url)) {
      sourceByUrl.set(source.url, source);
    }
  }

  return [...sourceByUrl.values()];
}
