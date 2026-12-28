import { useId } from 'react';
import { Icon } from './Icon';
import { Link } from 'react-router-dom';
import type { GameMeta } from '../types/game';

const genres: Record<string, string> = {
  gebeta: 'Count & sow',
  genna: 'Field hockey',
  lamlameta: 'Konso mancala',
  senterej: 'Ethiopian chess',
  tapata: 'Konso relay',
  leyla: 'Hole capture',
};

export function GameCard({ game, saved, onSave }: { game: GameMeta; saved: boolean; onSave: () => void }) {
  const titleId = useId();
  const [name, script] = game.title.split(' (');
  return (
    <article className="game-card" aria-labelledby={titleId} data-testid="game-card">
      <img src={`/art/${game.id}.webp`} alt="" width="762" height="506" />
      <button type="button" className="bookmark" aria-label={`Save ${name}`} aria-pressed={saved} onClick={onSave}>
        <Icon name="bookmark" filled={saved} />
      </button>
      <div className="game-card__copy">
        <div className="game-card__type">
          {genres[game.id] ?? game.category}
          {script && <span lang="am">{script.replace(')', '')}</span>}
        </div>
        <h3 id={titleId} className="game-card__title">
          <Link to={`/games/${game.id}`}>{name}</Link>
        </h3>
        <p><Icon name={game.id === 'genna' ? 'user' : 'users'} size={16} />
          {game.id === 'genna' ? '1 player · vs computer' : '2 players · local'}
        </p>
        <Link className="game-card__action" aria-label={`Play game · ${name}`} to={`/games/${game.id}`}>
          <span className="visually-hidden">Play game</span>
          <svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true">
            <path fill="currentColor" d="M5 3.3Q5 2 6.5 2.8l11 6.5q1 .7 0 1.4l-11 6.5Q5 18 5 16.7Z"/>
          </svg>
        </Link>
      </div>
    </article>
  );
}
