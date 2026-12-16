import { Link } from 'react-router-dom';
import {
  ADDIS_FORTUNE_URL,
  HABESHA_HISTORY_URL,
  HOCKEY_MUSEUM_URL,
  HORNIMAN_URL,
  KAS_URL,
} from './constants';
import type { ProfileId } from './types';

function SourceLink({ href, children }: { readonly href: string; readonly children: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {children}<span className="visually-hidden"> (opens in a new tab)</span>
    </a>
  );
}

export function GennaInstructions({ profile }: { readonly profile: ProfileId }) {
  return (
    <div className="genna-learning">
      <details className="genna-instructions" id={`genna-${profile}-instructions`} open>
        <summary>How to play · {profile === 'traditional' ? 'Traditional open-field' : 'Modern exhibition'}</summary>
        <div className="genna-instructions__body">
          {profile === 'traditional' ? (
            <>
              <p className="genna-evidence-note">
                <strong>Documented customs, not a universal written code.</strong> Village teams agree the available open ground, goal markers and ending. This profile keeps those customs separate from the modern exhibition format. <SourceLink href={HABESHA_HISTORY_URL}>Encyclopaedia Aethiopica / Gänna</SourceLink> <SourceLink href={ADDIS_FORTUNE_URL}>Contemporary account</SourceLink>
              </p>
              <ol>
                <li>The captains meet over the centre <strong>rur</strong> (ball) and tap their curved wooden sticks. The opening animation represents that documented ritual; the starting hit follows. <SourceLink href={HABESHA_HISTORY_URL}>Setup source</SourceLink></li>
                <li>Move a Team 1 player, carry the ball into stick range, then <strong>strike</strong> or <strong>pass</strong>. You can switch to the teammate nearest the ball. Shielding is a digital control for protecting the ball.</li>
                <li>A ball crossing the goal line between the markers scores <strong>one goal</strong>. After a non-winning goal, both teams return to their halves and play restarts from the centre. <SourceLink href={ADDIS_FORTUNE_URL}>Play and scoring source</SourceLink></li>
                <li>End at the selected agreed goal target or agreed duration. The higher score wins. A timed match may end as a <strong>draw</strong>; no undocumented traditional tie-break is imposed.</li>
              </ol>
              <p><strong>No offside, cards, penalty areas or fixed foul code are presented as traditional.</strong> The sources describe rough physical play but do not establish a standard disciplinary system, player count, field size or match length.</p>
            </>
          ) : (
            <>
              <p className="genna-evidence-note">
                <strong>Modern exhibition—not a recovered traditional code.</strong> This selectable profile follows the festival/display format reported by the Hockey Museum. <SourceLink href={HOCKEY_MUSEUM_URL}>Exhibition-format source</SourceLink>
              </p>
              <ol>
                <li>Play <strong>10 v 10</strong> on a <strong>90 × 45 m</strong> exhibition field. Move, pass, shield and strike with the same arcade controls; each goal is one point.</li>
                <li>Play two <strong>30-minute halves</strong>, separated by a <strong>10-minute half-time</strong>. The clock panel always names the current phase.</li>
                <li>If regulation ends level, start the offered <strong>20-minute extra-time</strong> period. A lead after extra time wins; there is no invented golden goal.</li>
                <li>If still level, take <strong>three penalty shots per side</strong>, alternating Team 1 then Team 2. Choose left, centre or right for Team 1; the deterministic digital opponent shoots for Team 2. The higher penalty tally wins after all six shots.</li>
              </ol>
              <p>If all three shots per side leave the penalty tally level, this implementation records a draw: the cited exhibition summary does not specify a further sudden-death procedure. One continuous 20-minute extra-time period and the left/centre/right shot interface are disclosed digital mappings, not additional sourced rules.</p>
            </>
          )}

          <section aria-labelledby={`genna-controls-${profile}`}>
            <h3 id={`genna-controls-${profile}`}>Keyboard &amp; touch controls</h3>
            <div className="genna-key-grid">
              <span><kbd>WASD</kbd> / <kbd>arrows</kbd><small>Move the selected Team 1 player</small></span>
              <span><kbd>Space</kbd><small>Strike toward your movement or goal</small></span>
              <span><kbd>E</kbd><small>Pass to a useful teammate</small></span>
              <span><kbd>Shift</kbd><small>Hold to shield; move more slowly</small></span>
              <span><kbd>Q</kbd><small>Switch to the teammate nearest the ball</small></span>
              <span><kbd>P</kbd><small>Pause or resume the whole simulation</small></span>
            </div>
            <p>On touch screens, hold the labelled direction buttons, tap Strike or Pass, toggle Shield, and use Switch player. The controls sit directly below the visible field. Keyboard focus on buttons keeps its normal activation behaviour.</p>
          </section>

          <section aria-labelledby={`genna-digital-${profile}`} className="genna-digital-note">
            <h3 id={`genna-digital-${profile}`}>Disclosed digital adaptations</h3>
            <p>The fixed-step ball physics, curved-stick reach, ball rebound, passing assistance, teammate/opponent AI and player speeds are arcade simplifications. Traditional defaults to <strong>7 v 7</strong> but offers 5, 7 or 9 per side because village numbers vary. Its 72 × 36 on-screen coordinate field and 12 m goal mouth are convenient digital geometry—not historical measurements.</p>
            <p>The 1×, 12× and 60× controls accelerate only match clocks and intervals, not player or ball physics. They are <strong>digital accessibility/pace controls, not traditional time compression</strong>. Goal and stick-tap presentation pauses the match clock. Reduced-motion preferences remove decorative ceremony and celebration animation while leaving essential gameplay movement operable.</p>
            <p>The exhibition’s 90 × 45 m size is used here; the dossier also records a 100 × 50 m secondary-account variant. Goal geometry, AI, exhibition-only goalkeeper positioning, deterministic penalty keeper dives, centre starting-hit spacing and the brief AI reaction delay on an untouched centre ball are digital choices. Traditional play assigns no special goalkeeper role. No hand-ball or opponent-striking control is offered; this arcade does not claim to reconstruct an undocumented complete foul/discipline code.</p>
          </section>

          <section aria-labelledby={`genna-sources-${profile}`}>
            <h3 id={`genna-sources-${profile}`}>Sources &amp; cultural context</h3>
            <ul className="genna-source-links">
              <li><SourceLink href={HABESHA_HISTORY_URL}>Encyclopaedia Aethiopica, “Gänna” (Habesha History)</SourceLink> — Christmas-season setting, equipment, team play and social context.</li>
              <li><SourceLink href={HOCKEY_MUSEUM_URL}>The Hockey Museum, “Genna Hockey – Ethiopia”</SourceLink> — the separately labelled modern exhibition dimensions and match/tie-break format.</li>
              <li><SourceLink href={ADDIS_FORTUNE_URL}>Addis Fortune, “Ethiopian Christmas Hockey”</SourceLink> — contemporary festive practice, naming and team organisation.</li>
              <li><SourceLink href={KAS_URL}>Konrad-Adenauer-Stiftung, “Ye Gena Chewata”</SourceLink> — the game’s Christmas role and cultural description.</li>
              <li><SourceLink href={HORNIMAN_URL}>Horniman Museum object record</SourceLink> — material evidence for a curved wooden genna stick.</li>
            </ul>
            <p><Link to="/research/genna">Read the complete Genna research dossier, variations and acceptance criteria</Link>. Oromo qarsa/qillee/kollee are related names/games whose exact relationship is not settled; this module does not merge their rules into Genna.</p>
          </section>
        </div>
      </details>
    </div>
  );
}
