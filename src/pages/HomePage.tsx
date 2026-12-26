import { useState } from 'react';
import { Link } from 'react-router-dom';
import { buttonClassName } from '../components/Button';
import { EmptyState } from '../components/EmptyState';
import { Showcase } from '../components/Showcase';
import { Icon } from '../components/Icon';
import { GameCard } from '../components/GameCard';
import { PendingGameCard } from '../components/PendingGameCard';
import { gameRegistry, getGameById } from '../games/registry';
import { filterGames, listGameCategories, sortGamesByTitle } from '../lib/catalog';
import { evidencePresentation } from '../lib/evidence';
import { getResearchEntriesByPlayability, getResearchStats } from '../lib/research';
import { usePageTitle } from '../lib/usePageTitle';
import { EVIDENCE_LEVELS } from '../types/game';
import type { EvidenceLevel } from '../types/game';

export function HomePage() {
  usePageTitle('Game catalog');

  const [savedOnly, setSavedOnly] = useState(false);
  const [saved, setSaved] = useState<string[]>(() => {
    try {
      const value: unknown = JSON.parse(localStorage.getItem('saved-games') ?? '[]');
      return Array.isArray(value) ? value.filter((item) => typeof item === 'string') : [];
    } catch {
      return [];
    }
  });
  function toggleSaved(id: string) {
    const next = saved.includes(id) ? saved.filter((key) => key !== id) : [...saved, id];
    setSaved(next);
    try {
      localStorage.setItem('saved-games', JSON.stringify(next));
    } catch {
      // Keep bookmarks available in memory when storage is disabled.
    }
  }
  const [showFilters, setShowFilters] = useState(false);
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

  const filteredGames = filterGames(savedOnly ? games.filter((game) => saved.includes(game.id)) : games, {
    ...(query.trim() === '' ? {} : { query }),
    ...(category === '' ? {} : { category }),
    ...(evidence === '' ? {} : { evidence }),
  });

  const hasFilters = savedOnly || query.trim() !== '' || category !== '' || evidence !== '';

  const clearFilters = (): void => {
    setSavedOnly(false);
    setQuery('');
    setCategory('');
    setEvidence('');
  };

  return (
    <div className="home-page" data-testid="home-page">
      <Showcase games={games} />

      <section className="section" id="catalog" aria-labelledby="catalog-title">
        <div className="collection-heading">
          <h2 id="catalog-title">Game library</h2>
          <span className="collection-count">{games.length} available</span>
          <button type="button" className="saved-filter" aria-pressed={savedOnly} onClick={() => setSavedOnly(!savedOnly)}>
            <Icon name="bookmark" size={17} filled={savedOnly} /> Saved{saved.length ? ` (${saved.length})` : ''}
          </button>
          <div className="collection-search" role="search" aria-label="Filter games">
            <label htmlFor="catalog-query">
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
                <circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>
              </svg>
              <span className="visually-hidden">Search games</span>
            </label>
            <input id="catalog-query" type="search" value={query} placeholder="Search games"
              onChange={(event) => setQuery(event.target.value)} />
            <button type="button" aria-expanded={showFilters} aria-controls="game-filters"
              aria-label="Filter games" onClick={() => setShowFilters(!showFilters)}>
              <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                <path d="M2 7H7M12 7H22M2 17H13M18 17H22"/><circle cx="9.5" cy="7" r="2.5"/><circle cx="15.5" cy="17" r="2.5"/>
              </svg>
            </button>
          </div>
        </div>
        <div id="game-filters" hidden={!showFilters}>
          <div className="catalog-tools">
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
        </div>
        <div aria-live="polite">
          {hasFilters && <div className="filter-status">
            <span>Showing {filteredGames.length} of {games.length} games</span>
            <button type="button" onClick={clearFilters}>Reset</button>
          </div>}
        </div>
        {hasGames ? (
          <>
            {filteredGames.length === 0 ? (
              <EmptyState
                eyebrow="No matches"
                title={savedOnly && !saved.length ? 'No saved games yet' : 'No games match these filters'}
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
                <p>{savedOnly && !saved.length ? 'Use the bookmark on a game to save it here.' : 'Try a broader search, another category or a different evidence level.'}</p>
              </EmptyState>
            ) : (
              <ul className="game-grid">
                {filteredGames.map((game) => (
                  <li key={game.id}>
                    <GameCard game={game} saved={saved.includes(game.id)} onSave={() => toggleSaved(game.id)} />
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
          <div className="section-heading">
            <p className="eyebrow">From the archive</p>
            <h2 id="pending-title">More games to discover</h2>
            <p className="section-heading__lead">
              Explore the origins and rules of {pendingGames.length} games that are not yet playable here.
            </p>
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
          <p className="eyebrow">Research archive</p>
          <h2 id="bridge-title">One game, many ways to play</h2>
          <p>How do the rules of Gebeta change from place to place? Follow the sources across {stats.total} entries, from the highlands to the Konso terraces.</p>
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
