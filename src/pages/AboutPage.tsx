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
        <h1>How tradition shapes play</h1>
        <p className="lede">
          In one version of Gebeta, players collect groups of four seeds. In another, they compete for control of the pits. We keep those differences alive by letting you choose the rules before you play.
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
          <dt>Games to play</dt>
          <dd>{gameRegistry.length}</dd>
        </div>
        <div>
          <dt>Awaiting development</dt>
          <dd>{stats.playable - gameRegistry.length}</dd>
        </div>
        <div>
          <dt>Other records</dt>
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
          <h2 id="policy-release">From research to play</h2>
          <p>
            We check moves, scoring and endings against the documented rules. The digital versions include keyboard and touch controls, instructions and a way to start again.
          </p>
        </section>
      </div>

      <section className="method-note" aria-labelledby="method-title">
        <div>
          <p className="eyebrow">Research limits</p>
          <h2 id="method-title">What the archive cannot tell us</h2>
        </div>
        <div>
          <p>
            Published accounts can miss how a game changes between families and communities.
            Some questions still need conversations with players, community review and access to original publications.
          </p>
          <p>
            The illustrations are original digital interpretations. The interlaced ornament takes inspiration from
            Ethiopian manuscript borders known as <a href="https://www.metmuseum.org/art/collection/search/307602">haräg</a>.
            The six dots in the collection mark echo the pits in a Gebeta board.
          </p>
          <Link className="text-link" to="/research/summary">
            Review access limits and unresolved questions <span aria-hidden="true">→</span>
          </Link>
        </div>
      </section>

      <section className="accessibility-note" aria-labelledby="accessibility-title">
        <p className="eyebrow">Accessibility</p>
        <h2 id="accessibility-title">Playing and reading on your device</h2>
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
