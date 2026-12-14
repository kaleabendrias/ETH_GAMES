import { Link, useSearchParams } from 'react-router-dom';
import { Badge } from '../components/Badge';
import { buttonClassName } from '../components/Button';
import { EmptyState } from '../components/EmptyState';
import { ResearchEntryCard } from '../components/ResearchEntryCard';
import { researchEntries } from '../data/researchEntries';
import { evidencePresentation } from '../lib/evidence';
import {
  filterResearchEntries,
  getResearchStats,
  listResearchCategories,
  sortResearchEntriesByTitle,
} from '../lib/research';
import type { ResearchStatus } from '../lib/research';
import { usePageTitle } from '../lib/usePageTitle';
import { EVIDENCE_LEVELS } from '../types/game';
import type { EvidenceLevel } from '../types/game';

const statusOptions: readonly { readonly value: ResearchStatus; readonly label: string }[] = [
  { value: 'playable', label: 'Playable candidates' },
  { value: 'partial', label: 'Partial / held' },
  { value: 'blocked', label: 'Blocked evidence cards' },
  { value: 'non-game', label: 'Non-game records' },
];

function isResearchStatus(value: string): value is ResearchStatus {
  return statusOptions.some((option) => option.value === value);
}

function isEvidenceLevel(value: string): value is EvidenceLevel {
  return EVIDENCE_LEVELS.some((level) => level === value);
}

export function ResearchPage() {
  usePageTitle('Research archive');
  const [searchParams, setSearchParams] = useSearchParams();
  const stats = getResearchStats();
  const entries = sortResearchEntriesByTitle(researchEntries);
  const categories = listResearchCategories(entries);

  const query = searchParams.get('q') ?? '';
  const category = searchParams.get('category') ?? '';
  const statusParam = searchParams.get('status') ?? '';
  const evidenceParam = searchParams.get('evidence') ?? '';
  const status = isResearchStatus(statusParam) ? statusParam : undefined;
  const evidence = isEvidenceLevel(evidenceParam) ? evidenceParam : undefined;

  const filteredEntries = filterResearchEntries(entries, {
    ...(query.trim() === '' ? {} : { query }),
    ...(category === '' ? {} : { category }),
    ...(status === undefined ? {} : { status }),
    ...(evidence === undefined ? {} : { evidence }),
  });

  const hasFilters = query !== '' || category !== '' || status !== undefined || evidence !== undefined;

  const updateFilter = (key: string, value: string): void => {
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current);
        if (value === '') {
          next.delete(key);
        } else {
          next.set(key, value);
        }
        return next;
      },
      { replace: true },
    );
  };

  const clearFilters = (): void => setSearchParams({}, { replace: true });

  return (
    <div className="research-page" data-testid="research-page">
      <header className="archive-hero">
        <div>
          <p className="eyebrow">Open evidence archive</p>
          <h1>Research before rules.</h1>
          <p className="lede">
            Browse every documented entry, including games that cannot yet be reconstructed.
            Sources, regional context, disputed details and missing evidence stay visible.
          </p>
        </div>
        <div className="archive-hero__actions">
          <Badge tone="positive">Research complete</Badge>
          <Link className="text-link" to="/research/summary">
            Read methodology &amp; scope <span aria-hidden="true">→</span>
          </Link>
        </div>
      </header>

      <dl className="archive-stats" aria-label="Research collection summary">
        <div>
          <dt>Total entries</dt>
          <dd>{stats.total}</dd>
        </div>
        <div>
          <dt>Playable candidates</dt>
          <dd>{stats.playable}</dd>
        </div>
        <div>
          <dt>Partial / held</dt>
          <dd>{stats.partial}</dd>
        </div>
        <div>
          <dt>Blocked &amp; non-game</dt>
          <dd>{stats.blocked - stats.partial}</dd>
        </div>
      </dl>

      <section className="archive-section" aria-labelledby="archive-title">
        <div className="section-heading section-heading--row">
          <div>
            <p className="eyebrow">28 dossiers · 11 sections each</p>
            <h2 id="archive-title">Evidence catalog</h2>
          </div>
          <p className="section-heading__note">Nothing here is hidden behind a play button.</p>
        </div>

        <div className="catalog-tools catalog-tools--research" role="search" aria-label="Filter research entries">
          <div className="field field--search">
            <label htmlFor="research-query">Search the archive</label>
            <input
              id="research-query"
              type="search"
              value={query}
              placeholder="Name, region, category or alternate name"
              onChange={(event) => updateFilter('q', event.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="research-status">Research status</label>
            <select
              id="research-status"
              value={status ?? ''}
              onChange={(event) => updateFilter('status', event.target.value)}
            >
              <option value="">All statuses</option>
              {statusOptions.map((option) => (
                <option value={option.value} key={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="research-category">Category</label>
            <select
              id="research-category"
              value={category}
              onChange={(event) => updateFilter('category', event.target.value)}
            >
              <option value="">All categories</option>
              {categories.map((item) => (
                <option value={item} key={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="research-evidence">Evidence</label>
            <select
              id="research-evidence"
              value={evidence ?? ''}
              onChange={(event) => updateFilter('evidence', event.target.value)}
            >
              <option value="">All evidence levels</option>
              {EVIDENCE_LEVELS.map((level) => (
                <option value={level} key={level}>
                  {evidencePresentation[level].label}
                </option>
              ))}
            </select>
          </div>
          <button
            type="button"
            className={buttonClassName('ghost', 'md', 'catalog-tools__reset')}
            onClick={clearFilters}
            disabled={!hasFilters}
          >
            Clear filters
          </button>
        </div>

        <p className="catalog-count" aria-live="polite" aria-atomic="true">
          Showing {filteredEntries.length} of {entries.length} research entries.
        </p>

        {filteredEntries.length === 0 ? (
          <EmptyState
            eyebrow="No matches"
            title="No research entries match these filters"
            actions={
              <button type="button" className={buttonClassName('primary', 'md')} onClick={clearFilters}>
                Clear all filters
              </button>
            }
          >
            <p>Try another name, a broader region, or a different evidence status.</p>
          </EmptyState>
        ) : (
          <ul className="research-grid">
            {filteredEntries.map((entry) => (
              <li key={entry.id}>
                <ResearchEntryCard entry={entry} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
