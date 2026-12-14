import { useId } from 'react';
import { Link } from 'react-router-dom';
import type { ResearchEntry } from '../data/researchEntries';
import { cx } from '../lib/cx';
import { Badge } from './Badge';
import { EvidenceBadge } from './EvidenceBadge';
import { getResearchStatus } from '../lib/research';

export function ResearchEntryCard({ entry }: { readonly entry: ResearchEntry }) {
  const titleId = useId();
  const blocked = entry.playability === 'blocked';
  const status = getResearchStatus(entry);
  const statusLabel =
    status === 'playable'
      ? 'Playable candidate'
      : status === 'partial'
        ? 'Partial evidence'
        : status === 'non-game'
          ? 'Non-game record'
          : 'Evidence only';

  return (
    <article
      className={cx('research-card', blocked && 'research-card--blocked')}
      aria-labelledby={titleId}
      data-testid="research-entry"
      data-entry-id={entry.id}
      data-playability={entry.playability}
      data-research-status={status}
    >
      <div className="research-card__badges">
        <Badge tone={blocked ? 'neutral' : 'positive'}>{statusLabel}</Badge>
        <EvidenceBadge level={entry.evidenceLevel} />
      </div>

      <h3 id={titleId} className="research-card__title">
        <Link to={`/research/${entry.id}`}>{entry.title}</Link>
      </h3>
      {entry.altNames.length === 0 ? null : (
        <p className="research-card__alt">Also known as {entry.altNames.join(' · ')}</p>
      )}

      <p className="research-card__status">{entry.statusDetail}</p>

      <dl className="research-card__meta">
        <div>
          <dt>Category</dt>
          <dd>{entry.category}</dd>
        </div>
        <div>
          <dt>Region</dt>
          <dd>{entry.region}</dd>
        </div>
        <div>
          <dt>Evidence note</dt>
          <dd>{entry.evidenceNote}</dd>
        </div>
      </dl>

      <p className="research-card__summary">{entry.summary}</p>

      {blocked && entry.blockedReason !== null ? (
        <div className="research-card__blocked">
          <h4>Why it is not playable</h4>
          <p>{entry.blockedReason}</p>
        </div>
      ) : null}

      <div className="research-card__footer">
        <code>{entry.dossierPath}</code>
        <Link
          to={`/research/${entry.id}`}
          aria-label={`Read the research dossier for ${entry.title}`}
        >
          Read the dossier
          <span aria-hidden="true"> →</span>
        </Link>
      </div>
    </article>
  );
}
