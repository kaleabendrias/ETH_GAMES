import { useId } from 'react';
import type { GameMeta } from '../types/game';
import { Badge } from './Badge';
import { EvidenceBadge } from './EvidenceBadge';
import { evidencePresentation } from '../lib/evidence';
import { SourceList } from './SourceList';

export function RulesSourcesPanel({ game }: { readonly game: GameMeta }) {
  const headingId = useId();

  return (
    <section
      className="rules-sources"
      id="rules-and-sources"
      data-testid="sources-panel"
      aria-labelledby={headingId}
      tabIndex={-1}
    >
      <div className="rules-sources__intro">
        <p className="eyebrow">Game information</p>
        <h2 id={headingId}>Rules &amp; sources</h2>
        <div className="rules-sources__evidence">
          <EvidenceBadge level={game.evidence} />
          <p>{evidencePresentation[game.evidence].description}</p>
        </div>
        <p className="rules-sources__evidence-note">{game.evidenceNote}</p>
      </div>

      <div className="rules-sources__columns">
        <div>
          <h3>Rule profiles</h3>
          {game.rulesProfiles.length === 0 ? (
            <p className="muted">
              No named rule profile is registered for this game yet.
            </p>
          ) : (
            <ul className="rules-list">
              {game.rulesProfiles.map((profile) => (
                <li key={profile.id} className="rules-list__item">
                  <div className="rules-list__heading">
                    <h4>{profile.name}</h4>
                    <Badge tone={profile.reconstruction ? 'caution' : 'positive'}>
                      {profile.reconstruction ? 'Reconstruction' : 'Documented profile'}
                    </Badge>
                  </div>
                  <p>{profile.description}</p>
                </li>
              ))}
            </ul>
          )}

          <div className="note-box">
            <h3>Reconstruction &amp; disclaimer</h3>
            <p>{game.reconstructionNote}</p>
          </div>
        </div>

        <div>
          <h3>Sources</h3>
          <SourceList sources={game.sources} />
        </div>
      </div>
    </section>
  );
}
