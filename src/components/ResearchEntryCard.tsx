import { useId } from 'react';
import { Link } from 'react-router-dom';
import type { ResearchEntry } from '../data/researchEntries';
import { cx } from '../lib/cx';
import { Badge } from './Badge';
import { EvidenceBadge } from './EvidenceBadge';
import { gameRegistry, getGameById } from '../games/registry';
import { getResearchStatus } from '../lib/research';

export function ResearchEntryCard({ entry }: { readonly entry: ResearchEntry }) {
  const titleId = useId();
  const blocked = entry.playability === 'blocked';
  const playable = getGameById(gameRegistry, entry.id) !== undefined;
  const status = getResearchStatus(entry);
  const statusLabel =
    status === 'playable'
      ? playable ? 'Playable now' : 'Playable candidate'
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
      <p className="research-card__alt">{entry.category}</p>
      <p className="research-card__summary">{entry.summary}</p>
      <p className="research-card__region">{entry.region}</p>
      {blocked && entry.blockedReason !== null ? (
        <details className="research-card__blocked">
          <summary>Why it is not playable</summary>
          <p>{entry.blockedReason}</p>
        </details>
      ) : null}
      <div className="research-card__footer">
        {playable && <Link to={`/games/${entry.id}`}>Play {entry.title.split(' (')[0]}</Link>}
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
