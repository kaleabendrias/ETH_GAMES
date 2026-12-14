import { describe, expect, it } from 'vitest';
import { loadResearchDossier } from '../../src/data/dossiers';
import { getResearchCatalogRecord, getResearchSources } from '../../src/data/researchCatalog';
import { researchEntries } from '../../src/data/researchEntries';
import {
  filterResearchEntries,
  getResearchEntryById,
  getResearchStats,
  getResearchStatus,
  listResearchCategories,
  sortResearchEntriesByTitle,
} from '../../src/lib/research';

describe('research catalog integrity', () => {
  it('contains exactly 28 unique, navigable dossier entries', () => {
    expect(researchEntries).toHaveLength(28);
    expect(new Set(researchEntries.map((entry) => entry.id)).size).toBe(28);

    for (const entry of researchEntries) {
      expect(entry.id).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
      expect(entry.title.trim()).not.toBe('');
      expect(entry.summary.trim()).not.toBe('');
      expect(entry.dossierPath).toBe(`research/${entry.id}.md`);
      expect(loadResearchDossier(entry.id)).toBeDefined();
      expect(getResearchEntryById(entry.id)).toBe(entry);
    }
  });

  it('preserves the 14 playable candidates and 14 held evidence cards', () => {
    expect(getResearchStats()).toEqual({
      total: 28,
      playable: 14,
      blocked: 14,
      partial: 4,
      nonGame: 1,
      strong: 5,
      moderate: 13,
      weak: 9,
      veryWeak: 1,
    });

    for (const entry of researchEntries) {
      if (entry.playability === 'playable') {
        expect(entry.blockedReason).toBeNull();
      } else {
        expect(entry.blockedReason?.trim().length).toBeGreaterThan(20);
      }
    }

    expect(getResearchStatus(getResearchEntryById('gugs')!)).toBe('partial');
    expect(getResearchStatus(getResearchEntryById('awers')!)).toBe('non-game');
    expect(getResearchStatus(getResearchEntryById('korbo')!)).toBe('blocked');
    expect(getResearchStatus(getResearchEntryById('gebeta')!)).toBe('playable');
  });

  it('joins every entry to source, regional, language and community metadata', () => {
    for (const entry of researchEntries) {
      const record = getResearchCatalogRecord(entry.id);
      expect(record, entry.id).toBeDefined();
      expect(record?.regions.length, entry.id).toBeGreaterThan(0);
      expect(record?.communities.length, entry.id).toBeGreaterThan(0);

      const sources = getResearchSources(entry.id);
      expect(sources.length, entry.id).toBeGreaterThan(0);
      expect(new Set(sources.map((source) => source.url)).size).toBe(sources.length);
      for (const source of sources) {
        expect(source.title.trim()).not.toBe('');
        expect(source.supports.trim()).not.toBe('');
        expect(['http:', 'https:']).toContain(new URL(source.url).protocol);
      }
    }
  });

  it('retains pass-two corrections and verification-added sources', () => {
    expect(getResearchEntryById('sagno-maksegno')?.title).toContain('ሰኞ ማክሰኞ');
    expect(getResearchEntryById('shax')?.summary).toContain('twelve pieces');
    expect(getResearchEntryById('shax')?.altNames.join(' ')).not.toContain("nine men's morris");
    expect(getResearchEntryById('qarsa')?.altNames).not.toContain('Kollee');
    expect(getResearchEntryById('korbo')?.evidenceLevel).toBe('weak');
    expect(getResearchSources('shax').map((source) => source.url)).toEqual(
      expect.arrayContaining([
        'https://mogadishuimages.files.wordpress.com/2016/05/an-introduction-to-shax-a-somali-game2.pdf',
        'https://games.porg.es/games/shax/',
      ]),
    );
    expect(getResearchSources('tigel').map((source) => source.url)).toEqual(
      expect.arrayContaining([
        'https://web.archive.org/web/20121221203742/http://wrestlingroots.org/shaking-hands-mark-wrestles-tigel-in-ethiopia/',
      ]),
    );
  });
});

describe('research browsing helpers', () => {
  it('filters across names, evidence and the more precise research status', () => {
    expect(filterResearchEntries(researchEntries, { query: 'Anuak' }).map((entry) => entry.id)).toEqual([
      'anywoli',
    ]);
    expect(filterResearchEntries(researchEntries, { status: 'partial' })).toHaveLength(4);
    expect(filterResearchEntries(researchEntries, { status: 'non-game' })).toHaveLength(1);
    expect(filterResearchEntries(researchEntries, { evidence: 'very-weak' })).toHaveLength(1);
    expect(
      filterResearchEntries(researchEntries, { category: 'mancala / count-and-sow' }),
    ).toHaveLength(6);
  });

  it('sorts and lists categories without mutating source data', () => {
    const originalFirst = researchEntries[0]?.id;
    const sorted = sortResearchEntriesByTitle(researchEntries);
    expect(sorted[0]?.id).toBe('akukulu');
    expect(listResearchCategories(researchEntries)).toContain('singing game');
    expect(researchEntries[0]?.id).toBe(originalFirst);
  });
});
