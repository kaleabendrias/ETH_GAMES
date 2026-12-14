import { useId } from 'react';
import { Link } from 'react-router-dom';
import type { ResearchEntry } from '../data/researchEntries';
import { Badge } from './Badge';
import { EvidenceBadge } from './EvidenceBadge';

export function PendingGameCard({ entry }: { readonly entry: ResearchEntry }) {
  const titleId = useId();

  return (
    <article
      className="pending-card"
      aria-labelledby={titleId}
      data-testid="pending-game-card"
      data-entry-id={entry.id}
    >
      <div className="pending-card__badges">
        <Badge tone="info">Implementation pending</Badge>
        <EvidenceBadge level={entry.evidenceLevel} />
      </div>
      <h3 id={titleId}>
        <Link to={`/games/${entry.id}`}>{entry.title}</Link>
      </h3>
      <p className="pending-card__category">{entry.category}</p>
      <p className="pending-card__summary">{entry.summary}</p>
      <dl className="pending-card__meta">
        <div>
          <dt>Region</dt>
          <dd>{entry.region}</dd>
        </div>
        <div>
          <dt>Research status</dt>
          <dd>{entry.statusDetail}</dd>
        </div>
      </dl>
      <Link
        className="text-link pending-card__link"
        to={`/games/${entry.id}`}
        aria-label={`View implementation status and evidence for ${entry.title}`}
      >
        View status &amp; evidence <span aria-hidden="true">→</span>
      </Link>
    </article>
  );
}
