import { useId } from 'react';
import { Link } from 'react-router-dom';
import type { GameMeta } from '../types/game';
import { EvidenceBadge } from './EvidenceBadge';
import { buttonClassName } from './Button';

export function GameCard({ game }: { readonly game: GameMeta }) {
  const titleId = useId();

  return (
    <article className="game-card" aria-labelledby={titleId} data-testid="game-card">
      <div className="game-card__top">
        <span className="game-card__category">{game.category}</span>
        <EvidenceBadge level={game.evidence} />
      </div>
      <h3 id={titleId} className="game-card__title">
        <Link to={`/games/${game.id}`}>{game.title}</Link>
      </h3>
      {game.altNames.length === 0 ? null : (
        <p className="game-card__alt">Also known as {game.altNames.join(' · ')}</p>
      )}
      <p className="game-card__summary">{game.summary}</p>
      <dl className="game-card__meta">
        <div>
          <dt>Region</dt>
          <dd>{game.region}</dd>
        </div>
        <div>
          <dt>Players</dt>
          <dd>{game.players}</dd>
        </div>
      </dl>
      <Link
        className={buttonClassName('secondary', 'md', 'game-card__action')}
        to={`/games/${game.id}`}
      >
        Play game
        <span aria-hidden="true"> →</span>
      </Link>
    </article>
  );
}
