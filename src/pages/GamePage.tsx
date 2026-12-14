import { lazy, Suspense, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Badge } from '../components/Badge';
import { buttonClassName } from '../components/Button';
import { EvidenceBadge } from '../components/EvidenceBadge';
import { GameShell } from '../components/GameShell';
import { SourceList } from '../components/SourceList';
import { StatusBar } from '../components/StatusBar';
import type { ResearchEntry } from '../data/researchEntries';
import { getResearchSources } from '../data/researchCatalog';
import { gameRegistry, getGameById } from '../games/registry';
import { getResearchEntryById } from '../lib/research';
import { usePageTitle } from '../lib/usePageTitle';
import type { GameDefinition } from '../types/game';
import { NotFoundPage } from './NotFoundPage';

function LoadedGamePage({ definition }: { readonly definition: GameDefinition }) {
  usePageTitle(definition.title);
  const [restartToken, setRestartToken] = useState(0);
  const [announcement, setAnnouncement] = useState('');
  const GameComponent = useMemo(() => lazy(definition.load), [definition]);

  return (
    <GameShell
      game={definition}
      restartToken={restartToken}
      onRestart={() => {
        setRestartToken((token) => token + 1);
        setAnnouncement(`${definition.title} restarted.`);
      }}
      announcement={announcement}
    >
      <Suspense
        fallback={
          <StatusBar label="Loading" tone="neutral">
            Preparing the game module…
          </StatusBar>
        }
      >
        <GameComponent onAnnounce={setAnnouncement} />
      </Suspense>
    </GameShell>
  );
}

function GameAvailabilityPage({ entry }: { readonly entry: ResearchEntry }) {
  const pending = entry.playability === 'playable';
  usePageTitle(`${entry.title} — ${pending ? 'implementation pending' : 'evidence only'}`);
  const sources = getResearchSources(entry.id);

  return (
    <article
      className="availability-page"
      data-testid={pending ? 'pending-game-page' : 'blocked-game-page'}
      data-entry-id={entry.id}
    >
      <Link className="back-link" to="/">
        <span aria-hidden="true">←</span> Back to game catalog
      </Link>
      <header className="availability-hero">
        <p className="eyebrow">{entry.category}</p>
        <h1>{entry.title}</h1>
        <p className="lede">{entry.summary}</p>
        <div className="badge-row">
          <Badge tone={pending ? 'info' : 'neutral'}>
            {pending ? 'Implementation pending' : 'Evidence only · not playable'}
          </Badge>
          <EvidenceBadge level={entry.evidenceLevel} />
        </div>
      </header>

      <section className={pending ? 'availability-panel availability-panel--pending' : 'availability-panel'}>
        <p className="eyebrow">{pending ? 'Development status' : 'Research boundary'}</p>
        <h2>{pending ? 'No playable module has been released yet.' : 'This is not a playable game page.'}</h2>
        {pending ? (
          <>
            <p>
              Research supports a careful implementation, but the independent rule engine, accessible
              interface, replay flow and acceptance tests still need to be completed and independently
              checked. This route deliberately does not substitute a demo or generic game.
            </p>
            <p>
              <strong>Research assessment:</strong> {entry.statusDetail}.
            </p>
          </>
        ) : (
          <>
            <p>{entry.blockedReason}</p>
            <p>
              The evidence remains available for reading and future review. Missing rules, scoring,
              identity or cultural-safety requirements will not be filled with invented mechanics.
            </p>
          </>
        )}
        <div className="button-row">
          <Link className={buttonClassName('primary', 'md')} to={`/research/${entry.id}#full-dossier`}>
            {pending ? 'Read rules & acceptance criteria' : 'Read the evidence dossier'}
          </Link>
          <Link className={buttonClassName('secondary', 'md')} to="/research">
            Browse all research
          </Link>
        </div>
      </section>

      <dl className="availability-facts">
        <div>
          <dt>Region</dt>
          <dd>{entry.region}</dd>
        </div>
        <div>
          <dt>Evidence assessment</dt>
          <dd>{entry.evidenceNote}</dd>
        </div>
        <div>
          <dt>Research document</dt>
          <dd>
            <code>{entry.dossierPath}</code>
          </dd>
        </div>
      </dl>

      <section className="entry-sources" aria-labelledby="availability-sources-title">
        <div className="section-heading">
          <p className="eyebrow">Evidence before implementation</p>
          <h2 id="availability-sources-title">Sources &amp; research scope</h2>
        </div>
        <SourceList sources={sources} />
      </section>
    </article>
  );
}

export function GamePage() {
  const id = useParams().gameId ?? '';
  const definition = getGameById(gameRegistry, id);
  if (definition !== undefined) {
    return <LoadedGamePage key={definition.id} definition={definition} />;
  }

  const researchEntry = getResearchEntryById(id);
  return researchEntry === undefined ? <NotFoundPage /> : <GameAvailabilityPage entry={researchEntry} />;
}
