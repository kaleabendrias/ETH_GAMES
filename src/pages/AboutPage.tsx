import { Link } from 'react-router-dom';
import { buttonClassName } from '../components/Button';
import { gameRegistry } from '../games/registry';
import { getResearchStats } from '../lib/research';
import { usePageTitle } from '../lib/usePageTitle';

export function AboutPage() {
  usePageTitle('About & accuracy policy');
  const stats = getResearchStats();

  return (
    <div className="about-page">
      <header className="simple-page-header">
        <p className="eyebrow">About the collection</p>
        <h1>Cultural accuracy is a feature, not a footnote.</h1>
        <p className="lede">
          Ethiopian Traditional Games is a research-led digital collection. It distinguishes documented
          tradition, historical reconstruction and modern adaptation instead of presenting them as one
          universal rule set.
        </p>
        <div className="button-row">
          <Link className={buttonClassName('primary', 'md')} to="/research">
            Browse the evidence
          </Link>
          <Link className={buttonClassName('secondary', 'md')} to="/research/summary">
            Read research methodology
          </Link>
        </div>
      </header>

      <dl className="archive-stats about-stats" aria-label="Current platform status">
        <div>
          <dt>Research entries</dt>
          <dd>{stats.total}</dd>
        </div>
        <div>
          <dt>Playable modules now</dt>
          <dd>{gameRegistry.length}</dd>
        </div>
        <div>
          <dt>Candidates pending</dt>
          <dd>{stats.playable - gameRegistry.length}</dd>
        </div>
        <div>
          <dt>Held evidence cards</dt>
          <dd>{stats.blocked}</dd>
        </div>
      </dl>

      <div className="policy-grid">
        <section className="policy-card" aria-labelledby="policy-sources">
          <span className="policy-card__number" aria-hidden="true">01</span>
          <h2 id="policy-sources">Sources stay attached</h2>
          <p>
            Each entry links to its bibliography and explains what each source supports. Evidence ratings
            distinguish strong corroboration, moderate accounts, weak descriptions and very weak mentions.
          </p>
        </section>
        <section className="policy-card" aria-labelledby="policy-regions">
          <span className="policy-card__number" aria-hidden="true">02</span>
          <h2 id="policy-regions">Regional profiles stay separate</h2>
          <p>
            A local tournament, a historical reconstruction and a modern exhibition format are not blended
            into an invented national standard. Alternative names and possible duplicates retain their
            documented cautions.
          </p>
        </section>
        <section className="policy-card" aria-labelledby="policy-blocked">
          <span className="policy-card__number" aria-hidden="true">03</span>
          <h2 id="policy-blocked">Missing rules remain missing</h2>
          <p>
            Partial, blocked and non-game entries are evidence cards, not opportunities to insert generic
            mechanics. Cultural-safety concerns and missing scoring or ending rules are stated plainly.
          </p>
        </section>
        <section className="policy-card" aria-labelledby="policy-release">
          <span className="policy-card__number" aria-hidden="true">04</span>
          <h2 id="policy-release">Playable means complete</h2>
          <p>
            A ready module needs a real rule engine, valid-move prevention, correct outcomes, instructions,
            restart and replay, accessible controls, responsive layouts and developer tests before
            independent quality review.
          </p>
        </section>
      </div>

      <section className="method-note" aria-labelledby="method-title">
        <div>
          <p className="eyebrow">Research limits</p>
          <h2 id="method-title">An exhausted web search is not an exhausted culture.</h2>
        </div>
        <div>
          <p>
            The completed two-pass research covers 28 deduplicated entries. Its accessible-source discovery
            scope is exhausted, but important gaps require field interviews, community review, offline
            archives and original publications. Those limits are recorded rather than hidden.
          </p>
          <p>
            No backend account or uploaded personal data is needed to browse this foundation. Game modules
            are loaded independently, while all research shown here comes from version-controlled local
            dossiers.
          </p>
          <Link className="text-link" to="/research/summary">
            Review access limits and unresolved questions <span aria-hidden="true">→</span>
          </Link>
        </div>
      </section>

      <section className="accessibility-note" aria-labelledby="accessibility-title">
        <p className="eyebrow">Shared interface commitments</p>
        <h2 id="accessibility-title">Built for keyboards, small screens and careful reading.</h2>
        <ul>
          <li>Semantic landmarks, labelled controls, visible focus states and a skip-to-content link.</li>
          <li>Mobile-first layouts, 44-pixel minimum control targets and horizontally scrollable data tables.</li>
          <li>Status text and evidence labels that do not rely on colour alone.</li>
          <li>External-source links identify new-tab behaviour to assistive technology.</li>
        </ul>
      </section>
    </div>
  );
}
