import { useId } from 'react';
import { Link } from 'react-router-dom';
import type { ReactNode } from 'react';
import type { GameMeta } from '../types/game';
import { GameSound, useGameSound } from './GameSound';
import { Badge } from './Badge';
import { Button, buttonClassName } from './Button';
import { EvidenceBadge } from './EvidenceBadge';
import { RulesSourcesPanel } from './RulesSourcesPanel';

export interface GameShellProps {
  readonly game: GameMeta;
  readonly restartToken: number;
  readonly onRestart: () => void;
  readonly children: ReactNode;
  readonly announcement?: string;
}

export function GameShell({
  game,
  restartToken,
  onRestart,
  children,
  announcement,
}: GameShellProps) {
  const titleId = useId();
  const sound = useGameSound();

  return (
    <article data-game={game.id} className="game-page" data-testid="game-page" aria-labelledby={titleId}>
      <Link className="back-link" to="/">
        <span aria-hidden="true">←</span> Back to game catalog
      </Link>

      <header className="game-page__header">
        <p className="eyebrow">{game.category}</p>
        <h1 id={titleId}>{game.title}</h1>
      </header>

      <div className="game-toolbar" role="group" aria-label="Game controls" data-testid="game-toolbar">
        {game.id === 'lamlameta' ? null : sound.control}
        <a
          className={buttonClassName('secondary', 'md')}
          href="#rules-and-sources"
          data-testid="rules-button"
        >
          Rules &amp; sources
        </a>
        <Button
          variant="primary"
          onClick={onRestart}
          data-testid="restart-button"
          aria-describedby="restart-help"
        >
          Restart game
        </Button>
        <span className="game-toolbar__help" id="restart-help">
          Restarts the current game immediately.
        </span>
      </div>

      <div
        className="game-stage"
        data-testid="game-root"
        data-game-id={game.id}
        aria-label={`${game.title} play area`}
        key={`${game.id}-${restartToken}`}
      >
        <GameSound.Provider value={sound.play}>{children}</GameSound.Provider>
      </div>

      <p className="visually-hidden" role="status" aria-live="polite">
        {announcement ?? ''}
      </p>

      <section className="game-background" aria-label="Game background">
        {game.altNames.length === 0 ? null : (
          <p className="game-page__alt">Also known as {game.altNames.join(' · ')}</p>
        )}
        <p className="game-page__summary">{game.summary}</p>
        <div className="badge-row">
          <EvidenceBadge level={game.evidence} />
          <Badge tone="info">{game.players}</Badge>
        </div>
        <dl className="game-facts">
          <div>
            <dt>Region</dt>
            <dd>{game.region}</dd>
          </div>
          <div>
            <dt>Players</dt>
            <dd>{game.players}</dd>
          </div>
          <div>
            <dt>Evidence note</dt>
            <dd>{game.evidenceNote}</dd>
          </div>
        </dl>
      </section>
      <RulesSourcesPanel game={game} />
    </article>
  );
}
