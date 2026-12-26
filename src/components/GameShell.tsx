import { useGameFullscreen } from './useGameFullscreen';
import { Icon } from './Icon';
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
  const [name, script] = game.title.split(' (');
  const sound = useGameSound();
  const screen = useGameFullscreen();
  function restart() {
    screen.page.current?.querySelector('#play-area')?.scrollIntoView?.({ block: 'start' });
    onRestart();
  }
  const action = screen.mode ? 'Exit fullscreen' : 'Enter fullscreen';

  return (
    <article ref={screen.page} data-screen={screen.mode ?? undefined} data-game={game.id}
      className="game-page" data-testid="game-page" aria-labelledby={titleId}>
      <header className="game-bar">
        <Link className="game-back" to="/" aria-label="Back to game catalog" title="Back to game catalog">
          <Icon name="back" />
        </Link>
        <h1 id={titleId}>{name}{script && <span lang="am"> ({script}</span>}</h1>
        <div className="game-toolbar" role="group" aria-label="Game controls" data-testid="game-toolbar">
          {sound.control}
          <a className={buttonClassName('secondary', 'md')} href="#rules-and-sources"
            aria-label="Rules &amp; sources" title="Rules &amp; sources" data-testid="rules-button">
            <Icon name="book" /><span>Rules</span>
          </a>
          <Button variant="secondary" onClick={restart} data-testid="restart-button"
            aria-label="Restart game" title="Restart game">
            <Icon name="restart" /><span>Restart</span>
          </Button>
          <button className="screen-button" type="button" ref={screen.button} data-testid="fullscreen"
            aria-label={action} title={action} onClick={screen.toggle}>
            <Icon name={screen.mode ? 'shrink' : 'expand'} size={23} />
          </button>
        </div>
      </header>

      <div
        className="game-stage" id="play-area" tabIndex={-1}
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
      <a className="back-to-board" href="#play-area">Back to play ↑</a>
    </article>
  );
}
