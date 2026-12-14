import { Link, useLoaderData } from 'react-router-dom';
import type { LoaderFunctionArgs } from 'react-router-dom';
import { Badge } from '../components/Badge';
import { buttonClassName } from '../components/Button';
import { EvidenceBadge } from '../components/EvidenceBadge';
import { MarkdownContent } from '../components/MarkdownContent';
import { SourceList } from '../components/SourceList';
import { loadResearchDossier } from '../data/dossiers';
import { getResearchCatalogRecord, getResearchSources } from '../data/researchCatalog';
import type { ResearchEntry } from '../data/researchEntries';
import { gameRegistry, getGameById } from '../games/registry';
import { evidencePresentation } from '../lib/evidence';
import { getResearchEntryById, getResearchStatus } from '../lib/research';
import { usePageTitle } from '../lib/usePageTitle';

export interface ResearchEntryLoaderData {
  readonly entry: ResearchEntry;
  readonly dossier: string;
}

export async function researchEntryLoader({
  params,
}: LoaderFunctionArgs): Promise<ResearchEntryLoaderData> {
  const id = params.entryId ?? '';
  const entry = getResearchEntryById(id);
  if (entry === undefined) {
    throw new Response('Research entry not found', { status: 404, statusText: 'Not found' });
  }

  const loadDossier = loadResearchDossier(id);
  if (loadDossier === undefined) {
    throw new Response('Research dossier not found', { status: 404, statusText: 'Not found' });
  }

  return { entry, dossier: await loadDossier };
}

export function ResearchEntryPage() {
  const { entry, dossier } = useLoaderData() as ResearchEntryLoaderData;
  usePageTitle(entry.title);

  const sources = getResearchSources(entry.id);
  const catalogRecord = getResearchCatalogRecord(entry.id);
  const status = getResearchStatus(entry);
  const readyGame = getGameById(gameRegistry, entry.id);
  const statusLabel =
    status === 'playable'
      ? readyGame === undefined
        ? 'Implementation pending'
        : 'Playable now'
      : status === 'partial'
        ? 'Partial · evidence only'
        : status === 'non-game'
          ? 'Non-game record'
          : 'Blocked · evidence only';

  return (
    <article className="research-entry-page" data-testid="research-entry-page" data-entry-id={entry.id}>
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <Link to="/research">Research archive</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">{entry.title}</span>
      </nav>

      <header className="evidence-hero">
        <div className="evidence-hero__copy">
          <p className="eyebrow">{entry.category}</p>
          <h1>{entry.title}</h1>
          {entry.altNames.length === 0 ? null : (
            <p className="evidence-hero__alt">Also known as {entry.altNames.join(' · ')}</p>
          )}
          <p className="lede">{entry.summary}</p>
          <div className="badge-row">
            <Badge tone={entry.playability === 'playable' ? 'positive' : 'neutral'}>{statusLabel}</Badge>
            <EvidenceBadge level={entry.evidenceLevel} />
          </div>
          <div className="button-row">
            {readyGame !== undefined ? (
              <Link className={buttonClassName('primary', 'md')} to={`/games/${entry.id}`}>
                Play {entry.title}
              </Link>
            ) : entry.playability === 'playable' ? (
              <Link className={buttonClassName('secondary', 'md')} to={`/games/${entry.id}`}>
                View implementation status
              </Link>
            ) : null}
            <a className={buttonClassName('ghost', 'md')} href="#full-dossier">
              Read full dossier
            </a>
          </div>
        </div>

        <aside className="evidence-summary" aria-label="Evidence summary">
          <h2>Evidence at a glance</h2>
          <dl className="fact-list">
            <div>
              <dt>Research status</dt>
              <dd>{entry.statusDetail}</dd>
            </div>
            <div>
              <dt>Region</dt>
              <dd>{entry.region}</dd>
            </div>
            <div>
              <dt>Evidence assessment</dt>
              <dd>{entry.evidenceNote}</dd>
            </div>
            <div>
              <dt>What this rating means</dt>
              <dd>{evidencePresentation[entry.evidenceLevel].description}</dd>
            </div>
            <div>
              <dt>Dossier</dt>
              <dd>
                <code>{entry.dossierPath}</code>
              </dd>
            </div>
          </dl>
        </aside>
      </header>

      {entry.blockedReason === null ? null : (
        <section className="blocker-panel" aria-labelledby="blocker-title">
          <p className="eyebrow">Implementation boundary</p>
          <h2 id="blocker-title">Why this entry is not playable</h2>
          <p>{entry.blockedReason}</p>
          <p className="blocker-panel__note">
            The archive preserves the documented evidence; it does not fill gaps with generic game rules.
          </p>
        </section>
      )}

      {catalogRecord === undefined ? null : (
        <section className="metadata-panel" aria-labelledby="metadata-title">
          <div className="section-heading">
            <p className="eyebrow">Catalog metadata</p>
            <h2 id="metadata-title">People, places &amp; languages</h2>
          </div>
          <dl className="metadata-grid">
            <div>
              <dt>Recorded regions</dt>
              <dd>{catalogRecord.regions.join(' · ') || 'Not documented'}</dd>
            </div>
            <div>
              <dt>Languages</dt>
              <dd>{catalogRecord.languages.join(' · ') || 'Not documented'}</dd>
            </div>
            <div>
              <dt>Communities / players</dt>
              <dd>{catalogRecord.communities.join(' · ') || 'Not documented'}</dd>
            </div>
          </dl>
          {catalogRecord.possibleDuplicateOf === null ? null : (
            <p className="metadata-panel__caution">
              <strong>Deduplication caution:</strong> kept distinct from{' '}
              <Link to={`/research/${catalogRecord.possibleDuplicateOf}`}>
                {catalogRecord.possibleDuplicateOf}
              </Link>
              ; the relationship is not silently treated as a proven synonym.
            </p>
          )}
        </section>
      )}

      <section className="entry-sources" aria-labelledby="entry-sources-title">
        <div className="section-heading">
          <p className="eyebrow">Verified bibliography</p>
          <h2 id="entry-sources-title">Sources &amp; what each supports</h2>
          <p>
            Links open the original external material. Verification additions from the second research
            pass are included alongside the first-pass bibliography.
          </p>
        </div>
        <SourceList sources={sources} />
      </section>

      <section className="dossier-section" id="full-dossier" aria-label="Full research dossier" tabIndex={-1}>
        <div className="dossier-section__header">
          <p className="eyebrow">Source document · 11 required sections</p>
          <p>
            This is the complete repository dossier. Design proposals and acceptance criteria are labelled
            separately from documented traditional rules.
          </p>
        </div>
        <MarkdownContent source={dossier} />
      </section>
    </article>
  );
}
