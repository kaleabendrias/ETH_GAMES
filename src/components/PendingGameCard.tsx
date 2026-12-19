import { useId } from 'react';
import { Link } from 'react-router-dom';
import type { ResearchEntry } from '../data/researchEntries';

export function PendingGameCard({ entry }: { readonly entry: ResearchEntry }) {
  const titleId = useId();
  return (
    <article className="pending-card" aria-labelledby={titleId}
      data-testid="pending-game-card" data-entry-id={entry.id}>
      <h3 id={titleId}><Link to={`/games/${entry.id}`}>{entry.title}</Link></h3>
      <p>{entry.category}</p>
      <span aria-hidden="true">↗</span>
    </article>
  );
}
