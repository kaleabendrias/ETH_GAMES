import type { GameSource } from '../types/game';

export interface SourceListProps {
  readonly sources: readonly GameSource[];
  readonly className?: string;
}

/** Shared, labelled bibliography with explicit link purpose and source scope. */
export function SourceList({ sources, className = 'source-list' }: SourceListProps) {
  if (sources.length === 0) {
    return (
      <p className="muted">
        No sources are registered. An entry without documented sources must not become playable.
      </p>
    );
  }

  return (
    <ol className={className}>
      {sources.map((source) => (
        <li key={source.url}>
          <a
            className="source-list__link"
            href={source.url}
            target="_blank"
            rel="noopener noreferrer"
          >
            {source.title}
            <span className="visually-hidden"> (opens in a new tab)</span>
          </a>
          <p>{source.supports}</p>
          <span className="source-list__url">{source.url}</span>
        </li>
      ))}
    </ol>
  );
}
