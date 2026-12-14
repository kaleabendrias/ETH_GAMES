import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Badge } from '../components/Badge';
import { buttonClassName } from '../components/Button';
import { EmptyState } from '../components/EmptyState';
import { GameCard } from '../components/GameCard';
import { PendingGameCard } from '../components/PendingGameCard';
import { gameRegistry, getGameById } from '../games/registry';
import { filterGames, listGameCategories, sortGamesByTitle } from '../lib/catalog';
import { evidencePresentation } from '../lib/evidence';
import { getResearchEntriesByPlayability, getResearchStats } from '../lib/research';
import { usePageTitle } from '../lib/usePageTitle';
import { EVIDENCE_LEVELS } from '../types/game';
import type { EvidenceLevel } from '../types/game';

const PIT_COUNT = 12;

export function HomePage() {
  usePageTitle('Game catalog');

  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const [evidence, setEvidence] = useState<EvidenceLevel | ''>('');
  const stats = getResearchStats();
  const games = sortGamesByTitle(gameRegistry);
  const categories = listGameCategories(games);
  const hasGames = games.length > 0;
  const pendingGames = getResearchEntriesByPlayability('playable').filter(
    (entry) => getGameById(gameRegistry, entry.id) === undefined,
  );

  const filteredGames = filterGames(games, {
    ...(query.trim() === '' ? {} : { query }),
    ...(category === '' ? {} : { category }),
    ...(evidence === '' ? {} : { evidence }),
  });

  const hasFilters = query.trim() !== '' || category !== '' || evidence !== '';

  const clearFilters = (): void => {
    setQuery('');
    setCategory('');
    setEvidence('');
  };

  return (
    <div className="home-page" data-testid="home-page">
      <section className="hero" aria-labelledby="home-title">
        <div className="hero__copy">
          <p className="eyebrow">Research-led digital collection</p>
          <h1 id="home-title">
            Ethiopian traditional games, <span className="hero__accent">researched first.</span>
          </h1>
          <p className="lede">
            A growing collection built from documented rules, named regional profiles and
            visible evidence. No invented rules under traditional names, and no placeholder
            game used to fill the catalog.
          </p>
          <div className="button-row">
            <Link className={buttonClassName('primary', 'lg')} to="/research">
              Explore the research archive
            </Link>
            <Link className={buttonClassName('secondary', 'lg')} to="/about">
              Read the accuracy policy
            </Link>
          </div>
          <p className="hero__note">
            {stats.total} documented entries · {stats.playable} documented as playable ·{' '}
            {stats.blocked} held by evidence review
          </p>
        </div>

        <aside className="hero-status" aria-label="Collection status">
          <div className="hero-status__top">
            <p className="eyebrow">Foundation status</p>
            <Badge tone="info">Research complete</Badge>
          </div>
          <p className="hero-status__count">
            <span>{games.length}</span>
            <span>playable {games.length === 1 ? 'game' : 'games'} in this build</span>
          </p>

          <div className="hero-board" aria-hidden="true">
            {Array.from({ length: PIT_COUNT }, (_, index) => (
              <span className="hero-board__pit" key={index}>
                <span />
                <span />
                <span />
              </span>
            ))}
          </div>

          <dl className="hero-status__stats">
            <div>
              <dt>Research entries</dt>
              <dd>{stats.total}</dd>
            </div>
            <div>
              <dt>Playable candidates</dt>
              <dd>{stats.playable}</dd>
            </div>
            <div>
              <dt>Held or blocked</dt>
              <dd>{stats.blocked}</dd>
            </div>
          </dl>
          <p className="hero-status__note">
            Games are added one by one only after their rules, sources and acceptance tests
            are complete.
          </p>
        </aside>
      </section>

      <section className="principles" aria-labelledby="principles-title">
        <div className="section-heading">
          <p className="eyebrow">How this collection works</p>
          <h2 id="principles-title">Research, not filler.</h2>
        </div>
        <div className="principle-grid">
          <article className="principle-card">
            <span className="principle-card__number" aria-hidden="true">
              01
            </span>
            <h3>Documented before playable</h3>
            <p>
              A game enters the catalog only when the core loop, scoring and ending can be
              implemented without inventing them.
            </p>
          </article>
          <article className="principle-card">
            <span className="principle-card__number" aria-hidden="true">
              02
            </span>
            <h3>Profiles stay separate</h3>
            <p>
              Regional variations and modern exhibition formats are selectable, labelled
              profiles. They are never blended into a single “traditional” rule set.
            </p>
          </article>
          <article className="principle-card">
            <span className="principle-card__number" aria-hidden="true">
              03
            </span>
            <h3>Evidence stays visible</h3>
            <p>
              Every game page carries its sources, evidence rating, reconstruction notes and
              regional scope next to the play area.
            </p>
          </article>
        </div>
      </section>

      <section className="section" id="catalog" aria-labelledby="catalog-title">
        <div className="section-heading section-heading--row">
          <div>
            <p className="eyebrow">Playable collection</p>
            <h2 id="catalog-title">Games</h2>
            <p className="section-heading__lead">
              {hasGames
                ? `${games.length} ${games.length === 1 ? 'game is' : 'games are'} ready to play. Each one has a rules and sources panel.`
                : 'This build contains the shared platform. Playable modules are added only when they meet the research contract.'}
            </p>
          </div>
          <Badge tone={hasGames ? 'positive' : 'neutral'}>
            {hasGames ? `${games.length} available` : '0 available'}
          </Badge>
        </div>

        {hasGames ? (
          <>
            <div className="catalog-tools" role="search" aria-label="Filter games">
              <div className="field">
                <label htmlFor="catalog-query">Search games</label>
                <input
                  id="catalog-query"
                  type="search"
                  value={query}
                  placeholder="Title, region or alternate name"
                  onChange={(event) => setQuery(event.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="catalog-category">Category</label>
                <select
                  id="catalog-category"
                  value={category}
                  onChange={(event) => setCategory(event.target.value)}
                >
                  <option value="">All categories</option>
                  {categories.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="catalog-evidence">Evidence</label>
                <select
                  id="catalog-evidence"
                  value={evidence}
                  onChange={(event) =>
                    setEvidence(event.target.value as EvidenceLevel | '')
                  }
                >
                  <option value="">All evidence levels</option>
                  {EVIDENCE_LEVELS.map((level) => (
                    <option key={level} value={level}>
                      {evidencePresentation[level].label}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                className={buttonClassName('ghost', 'md', 'catalog-tools__reset')}
                onClick={clearFilters}
                disabled={!hasFilters}
              >
                Clear filters
              </button>
            </div>

            <p className="catalog-count" aria-live="polite">
              Showing {filteredGames.length} of {games.length}{' '}
              {games.length === 1 ? 'game' : 'games'}.
            </p>

            {filteredGames.length === 0 ? (
              <EmptyState
                eyebrow="No matches"
                title="No games match these filters"
                actions={
                  <button
                    type="button"
                    className={buttonClassName('primary', 'md')}
                    onClick={clearFilters}
                  >
                    Clear all filters
                  </button>
                }
              >
                <p>Try a broader search, another category or a different evidence level.</p>
              </EmptyState>
            ) : (
              <ul className="game-grid">
                {filteredGames.map((game) => (
                  <li key={game.id}>
                    <GameCard game={game} />
                  </li>
                ))}
              </ul>
            )}
          </>
        ) : (
          <EmptyState
            eyebrow="Foundation build"
            title="No playable games yet"
            actions={
              <>
                <Link className={buttonClassName('primary', 'md')} to="/research">
                  Browse all 28 research entries
                </Link>
                <Link className={buttonClassName('secondary', 'md')} to="/about">
                  How games are accepted
                </Link>
              </>
            }
          >
            <p>
              The research archive documents {stats.total} entries, including{' '}
              {stats.playable} with enough evidence for a careful digital reconstruction.
              All {stats.playable} playable candidates are waiting for their modules, rule
              engines and tests; the remaining {stats.blocked} are held from play because
              evidence, scoring or cultural-safety requirements are not met.
            </p>
            <p>
              Showing a game before that work is finished would misrepresent the tradition,
              so this catalog stays honest and empty until the first module is ready.
            </p>
          </EmptyState>
        )}
      </section>

      {pendingGames.length === 0 ? null : (
        <section className="section pending-section" aria-labelledby="pending-title">
          <div className="section-heading section-heading--row">
            <div>
              <p className="eyebrow">Researched candidates · not yet playable</p>
              <h2 id="pending-title">Implementation queue</h2>
              <p className="section-heading__lead">
                These {pendingGames.length} entries have documented implementation paths. They remain
                pending until their real rule engines, interfaces and acceptance tests are complete.
              </p>
            </div>
            <Badge tone="info">{pendingGames.length} pending</Badge>
          </div>
          <ul className="pending-grid">
            {pendingGames.map((entry) => (
              <li key={entry.id}>
                <PendingGameCard entry={entry} />
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="research-bridge" aria-labelledby="bridge-title">
        <div>
          <p className="eyebrow">The evidence behind the games</p>
          <h2 id="bridge-title">Every entry keeps its dossier.</h2>
          <p>
            The archive distinguishes playable reconstructions from partial, blocked and
            non-game entries. It records what each source supports and what is still missing.
          </p>
        </div>
        <div className="button-row">
          <Link className={buttonClassName('secondary', 'md')} to="/research">
            Open the research archive
          </Link>
          <Link className={buttonClassName('ghost', 'md')} to="/about">
            Read the policy
          </Link>
        </div>
      </section>
    </div>
  );
}
