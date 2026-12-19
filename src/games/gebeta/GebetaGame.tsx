import { useEffect, useRef, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../../components/Button';
import { ResultPanel } from '../../components/ResultPanel';
import { Scoreboard } from '../../components/Scoreboard';
import { StatusBar } from '../../components/StatusBar';
import type { GameComponentProps } from '../../types/game';
import {
  counterTotal,
  holeCount,
  LUDII_SOURCE_URL,
  MODERN_SOURCE_URL,
  PANKHURST_SOURCE_URL,
  rowOwner,
} from './board';
import {
  canPass,
  createGame,
  legalPits,
  opening,
  pass,
  resolveRound,
  sow,
} from './engine';
import type {
  GameEvent,
  GebetaState,
  PankhurstState,
  ProfileId,
  RefillPlan,
  RuleResult,
} from './types';
import { SeedTrail } from './SeedTrail';
import './gebeta.css';

const PROFILE_NAMES: Record<ProfileId, string> = {
  modern: 'Modern popular · capture-fours',
  pankhurst: 'Pankhurst Shoa/Adigrat · Mengas',
};

function SourceLink({ profile }: { readonly profile: ProfileId }) {
  return (
    <a
      href={profile === 'modern' ? MODERN_SOURCE_URL : PANKHURST_SOURCE_URL}
      target="_blank"
      rel="noopener noreferrer"
    >
      {profile === 'modern' ? 'Gebeta.net source' : 'Edgepedia / Pankhurst source'}
      <span className="visually-hidden"> (opens in a new tab)</span>
    </a>
  );
}

function LudiiTranscriptionLink() {
  return (
    <a href={LUDII_SOURCE_URL} target="_blank" rel="noopener noreferrer">
      Fuller Ludii / Pankhurst transcription
      <span className="visually-hidden"> (opens in a new tab)</span>
    </a>
  );
}

function CompetitionFormats() {
  return (
    <aside className="gebeta-formats" aria-labelledby="gebeta-formats-title">
      <h3 id="gebeta-formats-title">Competition formats · documented names only</h3>
      <p>
        1-kinchibosh, 2-kinchibosh, 3-kinchibosh and effisosh are named by the source,
        but their exact rules were not collected. They are <strong>not implemented</strong>{' '}
        and are not selectable modes.
      </p>
      <a href={MODERN_SOURCE_URL} target="_blank" rel="noopener noreferrer">
        Read the source’s competition note<span className="visually-hidden"> (opens in a new tab)</span>
      </a>
    </aside>
  );
}

function ProfileSetup({
  choice,
  onChoice,
  onStart,
}: {
  readonly choice: ProfileId;
  readonly onChoice: (profile: ProfileId) => void;
  readonly onStart: () => void;
}) {
  return (
    <div className="gebeta-setup" data-testid="gebeta-setup">
      <div className="gebeta-section-heading">
        <p className="eyebrow">Two traditions · kept separate</p>
        <h2>Choose a rules profile</h2>
        <p>Each new game starts with four counters in every one of the twelve pits: 48 in total.</p>
      </div>
      <fieldset className="gebeta-profile-picker">
        <legend className="visually-hidden">Gebeta rules profile</legend>
        <label className="gebeta-profile-card" data-selected={choice === 'modern'}>
          <input
            type="radio"
            name="gebeta-profile"
            value="modern"
            checked={choice === 'modern'}
            onChange={() => onChoice('modern')}
            data-testid="profile-modern"
          />
          <span>
            <strong>Modern popular · capture-fours</strong>
            <span>Relay sowing, captures during sowing, and a single-board captured-counter score.</span>
          </span>
        </label>
        <label className="gebeta-profile-card" data-selected={choice === 'pankhurst'}>
          <input
            type="radio"
            name="gebeta-profile"
            value="pankhurst"
            checked={choice === 'pankhurst'}
            onChange={() => onChoice('pankhurst')}
            data-testid="profile-pankhurst"
          />
          <span>
            <strong>Pankhurst Shoa/Adigrat · Mengas</strong>
            <span>A prescribed opening, wegs, passing and territorial rounds with refills.</span>
          </span>
        </label>
      </fieldset>
      <div className="gebeta-start-row">
        <Button size="lg" onClick={onStart} data-testid="start-game">
          Start {choice === 'modern' ? 'capture-fours' : 'Pankhurst'} game
        </Button>
        <a href={`#gebeta-${choice}-instructions`}>Review the selected instructions</a>
      </div>
      <ProfileInstructions profile={choice} />
      <CompetitionFormats />
    </div>
  );
}

function ProfileInstructions({ profile }: { readonly profile: ProfileId }) {
  return (
    <details className="gebeta-instructions" id={`gebeta-${profile}-instructions`} open>
      <summary>How to play · {PROFILE_NAMES[profile]}</summary>
      {profile === 'modern' ? (
        <>
          <ol>
            <li>Lift every counter from one occupied pit in your own row and sow one per following pit anticlockwise. <SourceLink profile="modern" /></li>
            <li>If the last counter lands in an occupied pit, lift that whole pit and continue. Landing in an empty pit ends the turn. <SourceLink profile="modern" /></li>
            <li>When any pit reaches exactly four during a relay, its row owner captures those four. If your last counter makes the four, you capture them instead and end the turn, on either row. <SourceLink profile="modern" /></li>
            <li>When one row is exhausted, the player who can still move takes the remaining board counters. The higher captured tally wins; equal tallies draw. <SourceLink profile="modern" /></li>
          </ol>
          <div className="gebeta-interpretation">
            <strong>Labelled digital scope and safeguards</strong>
            <p>The research dossier defines this profile as a single-board score game. Gebeta.net also describes a multi-round Gondar version; that different scope is not substituted here. For its variable exhaustion ending, this profile consistently uses the source’s “player who can still move takes the remaining counters” convention. <SourceLink profile="modern" /> <Link to="/research/gebeta">Read the dossier</Link>.</p>
            <p>A relay that exactly repeats without an empty-pit ending or capture is rejected before the board changes. A repeated whole-turn position ends the score game and compares captured tallies. The sources do not state cycle rules, so these are digital safeguards, not traditional rules. <SourceLink profile="modern" /></p>
          </div>
        </>
      ) : (
        <>
          <ol>
            <li>At every round’s start, use the prescribed-opening button. It creates the alternating 5/3 arrangement, restores the original pit to four, and makes a four-counter opponent pit your weg. <SourceLink profile="pankhurst" /></li>
            <li>Lift all counters from an owned, occupied hole that is not your own weg. Sow anticlockwise; relay from an occupied final pit and stop in an empty one. <SourceLink profile="pankhurst" /></li>
            <li>A final counter that brings an unmarked pit to four makes it your weg. You cannot sow from your own weg. <SourceLink profile="pankhurst" /></li>
            <li>For an opponent’s weg containing a counter, ending there captures the final counter plus one weg counter. <SourceLink profile="pankhurst" /> The fuller transcription supplies another sow after that ordinary capture. <LudiiTranscriptionLink /> Passing is required only when you have no legal move.</li>
            <li>When no moves remain, collect your wegs. Refill holes in fours. A 3/1 remainder cedes one counter to the player with three; 2/2 stocks the last hole jointly and draws lots. Zero owned holes loses the match. <SourceLink profile="pankhurst" /></li>
          </ol>
          <div className="gebeta-interpretation">
            <strong>Labelled digital mapping and safeguards</strong>
            <p>The prose opening has no numbered board diagram. Fixed mirrored seat paths make its documented 5/3 result and four-counter weg deterministic; those pit indices are a digital mapping, not an additional traditional rule. <SourceLink profile="pankhurst" /></p>
            <p><strong>Digital interpretation · empty opponent’s weg.</strong> The cited Pankhurst prose describes capturing the final counter plus one from the weg, and the fuller transcription describes another sow after that ordinary capture; neither specifies an empty opponent’s weg. In that boundary case only, this reconstruction captures the final counter, takes zero additional weg counters, and still grants the extra sow. The zero-available-counter capture and the decision to retain the extra sow are digital interpretations, not sourced tradition. <LudiiTranscriptionLink /> <SourceLink profile="pankhurst" /></p>
            <p>Physical lots are represented by a repeatable seeded digital lot. Where territorial refill does not name particular holes, existing holes are retained where possible and deterministic board order assigns transfers. Exact non-terminating relay cycles are rejected before state changes because the source gives no cycle rule. <SourceLink profile="pankhurst" /></p>
          </div>
        </>
      )}
    </details>
  );
}

function SeedMarkers({ count }: { readonly count: number }) {
  const visible = Math.min(count, 8);
  return (
    <span className="gebeta-seeds" aria-hidden="true">
      {Array.from({ length: visible }, (_, index) => <span key={index} />)}
      {count > visible ? <span className="gebeta-seeds__more">+{count - visible}</span> : null}
    </span>
  );
}

function Board({ state, events, onSow }: { readonly events: readonly GameEvent[]; readonly state: GebetaState; readonly onSow: (pit: number) => void }) {
  const legal = useMemo(() => new Set(legalPits(state)), [state]);
  const source = events.find((event) => event.kind === 'sow')?.pit;
  const landing = events.findLast((event) => event.pit !== undefined)?.pit;
  const renderPit = (pit: number) => {
    const count = state.pits[pit] ?? 0;
    const weg = (state.profile === 'pankhurst' ? state.wegOwners[pit] : null) ?? null;
    const territory = (state.profile === 'pankhurst' ? state.holeOwners[pit] : rowOwner(pit)) ?? rowOwner(pit);
    const isCurrentRow = rowOwner(pit) === state.currentPlayer;
    const ownsHole = territory === state.currentPlayer;
    const ownWeg = weg === state.currentPlayer && weg !== null;
    const disabled = state.phase !== 'playing' || count === 0 || !ownsHole ||
      (state.profile === 'modern' && !isCurrentRow);
    const description = [
      `Pit ${pit + 1}`,
      `${count} ${count === 1 ? 'counter' : 'counters'}`,
      `Player ${territory + 1} hole`,
      weg === null ? null : `Player ${weg + 1} weg`,
      legal.has(pit) ? 'legal move' : ownWeg && isCurrentRow ? 'your weg; activate for the restriction' : 'not a legal move',
    ].filter((part) => part !== null).join(', ');

    return (
      <button
        type="button"
        className="gebeta-pit"
        key={pit}
        data-testid={`pit-${pit}`}
        data-pit={pit}
        data-origin={source === pit}
        data-arrival={landing === pit}
        data-legal={legal.has(pit)}
        data-weg={weg === null ? undefined : weg + 1}
        aria-label={description}
        aria-disabled={disabled}
        disabled={disabled}
        onClick={() => onSow(pit)}
        title={ownWeg ? 'Your captured weg cannot be sown; activate to read the rule.' : undefined}
      >
        <span className="gebeta-pit__number">{pit + 1}</span>
        <SeedMarkers count={count} />
        <strong className="gebeta-pit__count">{count}</strong>
        {weg === null ? null : <span className="gebeta-pit__weg">Weg · P{weg + 1}</span>}
        {state.profile === 'pankhurst' ? <span className="gebeta-pit__owner">P{territory + 1} hole</span> : null}
      </button>
    );
  };

  return (
    <section className="gebeta-board-wrap" aria-labelledby="gebeta-board-title">
      <div className="gebeta-board-heading">
        <h3 id="gebeta-board-title">
          {state.phase === 'finished'
            ? `Two-row board · final recorded position · ${counterTotal(state.pits)} counters on board`
            : `Two-row board · ${counterTotal(state.pits)} counters in play`}
        </h3>
        <span aria-label="Sowing direction">↶ Anticlockwise</span>
      </div>
      <div className="gebeta-board" data-testid="gebeta-board">
        <div className="gebeta-row-label"><span>Player 2</span><span>Top row</span></div>
        <div className="gebeta-row gebeta-row--top">{[11, 10, 9, 8, 7, 6].map(renderPit)}</div>
        <div className="gebeta-board__direction" aria-hidden="true"><span>← opponent row</span><span>your row →</span></div>
        <div className="gebeta-row">{[0, 1, 2, 3, 4, 5].map(renderPit)}</div>
        <SeedTrail events={events} />
        <div className="gebeta-row-label"><span>Player 1</span><span>Bottom row</span></div>
      </div>
      <p className="gebeta-board-help">Buttons name each pit’s count, owner and weg status. Enabled owned pits are legal; activating your own weg explains why it is rejected.</p>
    </section>
  );
}

function remainderDescription(plan: RefillPlan): string {
  if (plan.resolution.kind === 'cede') {
    return `Player ${plan.resolution.recipient + 1} has three left; Player ${plan.resolution.donor + 1} cedes one. The recipient stocks one further hole.`;
  }
  if (plan.resolution.kind === 'lots') {
    return 'Both players have two left. Each contributes both to the last hole and a deterministic digital lot decides its owner.';
  }
  return 'No remainder adjustment is needed.';
}

function RoundSummary({ state, onResolve }: { readonly state: PankhurstState; readonly onResolve: () => void }) {
  if (state.refill === null) {
    return null;
  }
  const plan = state.refill;
  return (
    <section className="gebeta-round-summary" data-testid="round-summary" aria-labelledby="round-summary-title">
      <p className="eyebrow">Round {state.round} complete</p>
      <h3 id="round-summary-title">Collect wegs &amp; refill in fours</h3>
      <div className="gebeta-refill-grid">
        {[0, 1].map((player) => (
          <article key={player}>
            <h4>Player {player + 1}</h4>
            <dl>
              <div><dt>Captured counters</dt><dd>{plan.counters[player]}</dd></div>
              <div><dt>Full groups of four</dt><dd>{plan.baseHoles[player]}</dd></div>
              <div><dt>Remainder</dt><dd>{plan.remainders[player]}</dd></div>
            </dl>
          </article>
        ))}
      </div>
      <p>{remainderDescription(plan)} <SourceLink profile="pankhurst" /></p>
      <p>The player who moved second opens the next round. The match ends immediately if refill leaves a player with no holes.</p>
      <Button onClick={onResolve} data-testid="resolve-round-button">
        {plan.resolution.kind === 'lots' ? 'Draw lots, refill & continue' : 'Apply refill & continue'}
      </Button>
    </section>
  );
}

function currentStatus(state: GebetaState): string {
  if (state.phase === 'finished') {
    return `${PROFILE_NAMES[state.profile]} is complete.`;
  }
  if (state.phase === 'opening') {
    return `Round ${state.round}: Player ${state.openingPlayer + 1} must perform the prescribed opening.`;
  }
  if (state.phase === 'round-summary') {
    return `Round ${state.round} has no legal moves. Review captured counters and the refill.`;
  }
  if (state.profile === 'pankhurst' && canPass(state)) {
    return `Player ${state.currentPlayer + 1} has no legal move and must pass.`;
  }
  return `Player ${state.currentPlayer + 1} to move · choose an enabled owned pit.`;
}

export interface GebetaGameProps extends GameComponentProps {
  /** Optional deterministic position for integration tests and replay embeds. */
  readonly initialState?: GebetaState;
}

export default function GebetaGame({ onAnnounce, initialState }: GebetaGameProps) {
  const [choice, setChoice] = useState<ProfileId>(initialState?.profile ?? 'modern');
  const [state, setState] = useState<GebetaState | null>(initialState ?? null);
  const [feedback, setFeedback] = useState('Choose a profile to begin.');
  const [events, setEvents] = useState<readonly GameEvent[]>([]);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    onAnnounce?.(feedback);
  }, [feedback, onAnnounce]);

  const game = useRef<HTMLDivElement>(null);
  const playing = state !== null;
  useEffect(() => {
    if (playing) game.current?.scrollIntoView?.({ block: 'start', behavior: 'instant' });
  }, [playing]);

  const start = (profile: ProfileId) => {
    setEvents([]);
    setState(createGame(profile));
    setFailed(false);
    setFeedback(profile === 'modern'
      ? 'Modern capture-fours started with 48 counters. Player 1 moves first.'
      : 'Pankhurst Shoa/Adigrat started with 48 counters. Player 1 must perform the prescribed opening.');
  };

  const commit = (result: RuleResult<GebetaState>) => {
    if (!result.ok) {
      setFailed(true);
      setFeedback(result.error.message);
      return;
    }
    setEvents(result.events);
    setState(result.state);
    setFailed(false);
    setFeedback(result.events.at(-1)?.message ?? 'Move applied.');
  };

  if (state === null) {
    return (
      <div className="gebeta-game" data-testid="gebeta-game">
        <ProfileSetup choice={choice} onChoice={(profile) => { setChoice(profile); setFeedback(`${PROFILE_NAMES[profile]} selected.`); }} onStart={() => start(choice)} />
      </div>
    );
  }

  const restart = () => start(state.profile);
  const status = currentStatus(state);
  const players = state.profile === 'modern'
    ? ([0, 1] as const).map((player) => ({
        id: String(player),
        label: `Player ${player + 1}`,
        score: state.captured[player],
        detail: 'captured counters',
        active: state.phase === 'playing' && state.currentPlayer === player,
      }))
    : ([0, 1] as const).map((player) => ({
        id: String(player),
        label: `Player ${player + 1}`,
        score: holeCount(state.holeOwners, player),
        detail: `${state.captured[player]} counters held · owned holes`,
        active: (state.phase === 'playing' || state.phase === 'opening') && state.currentPlayer === player,
      }));

  return (
    <div ref={game} className="gebeta-game" data-testid="gebeta-game" data-profile={state.profile}>
      <header className="gebeta-play-header">
        <div>
          <p className="eyebrow">Selected ruleset</p>
          <h2>{PROFILE_NAMES[state.profile]}</h2>
          <p>{state.profile === 'modern' ? 'Single-board captured-counter score' : `Territorial match · round ${state.round}`}</p>
        </div>
        <div className="button-row">
          <Button variant="secondary" size="sm" onClick={restart}>Restart profile</Button>
          <Button variant="ghost" size="sm" onClick={() => { setState(null); setFeedback('Choose a profile to begin.'); }}>Change profile</Button>
        </div>
      </header>

      <StatusBar label={state.phase === 'finished' ? 'Result' : 'Turn'} tone={failed ? 'warning' : state.phase === 'finished' ? 'success' : 'turn'}>
        <span>{status}</span>
        <span className="gebeta-feedback">{feedback}</span>
      </StatusBar>

      <Scoreboard label={state.profile === 'modern' ? 'Captured counters' : 'Match territory and current-round stores'} players={players} />
      <Board events={events} state={state} onSow={(pit) => commit(sow(state, pit))} />

      <div className="gebeta-actions">
        {state.profile === 'pankhurst' && state.phase === 'opening' ? (
          <Button onClick={() => commit(opening(state))} data-testid="opening-button">Perform prescribed opening · Player {state.openingPlayer + 1}</Button>
        ) : null}
        {state.profile === 'pankhurst' && state.phase === 'playing' && canPass(state) ? (
          <Button variant="secondary" onClick={() => commit(pass(state))} data-testid="pass-button">Pass · no legal move</Button>
        ) : null}
      </div>

      {state.profile === 'pankhurst' && state.phase === 'round-summary' ? <RoundSummary state={state} onResolve={() => commit(resolveRound(state))} /> : null}

      {state.profile === 'pankhurst' && state.lastRefill !== null && state.phase !== 'round-summary' ? (
        <p className="gebeta-last-refill">Previous refill: {state.lastRefill.counters[0]}–{state.lastRefill.counters[1]} counters became {state.lastRefill.finalHoles[0]}–{state.lastRefill.finalHoles[1]} holes{state.lastRefill.lotWinner === null ? '' : `; Player ${state.lastRefill.lotWinner + 1} won the lot`}.</p>
      ) : null}

      {state.phase === 'finished' ? (
        <ResultPanel
          status={state.result === 'draw' ? 'draw' : 'win'}
          title={state.result === 'draw' ? 'Draw in modern capture-fours' : `Player ${(state.result ?? 0) + 1} wins`}
          onRestart={restart}
          restartLabel="Replay this ruleset"
        >
          <p><strong>{PROFILE_NAMES[state.profile]}</strong></p>
          {state.profile === 'modern' ? <p>Final captured-counter score: {state.captured[0]}–{state.captured[1]}.</p> : <p>Final owned holes: {holeCount(state.holeOwners, 0)}–{holeCount(state.holeOwners, 1)}. The opponent owns no holes.</p>}
          <p>This result belongs to the selected named ruleset, not to a universal traditional code.</p>
        </ResultPanel>
      ) : null}

      <section className="gebeta-log" aria-labelledby="gebeta-log-title">
        <h3 id="gebeta-log-title">Move feedback</h3>
        {state.events.length === 0 ? <p>No moves yet. The opening position has 48 counters.</p> : (
          <ol>
            {[...state.events].slice(-5).reverse().map((event, index) => <li key={`${state.turn}-${state.profile === 'pankhurst' ? state.round : 1}-${index}`}>{event.message}</li>)}
          </ol>
        )}
      </section>

      <ProfileInstructions profile={state.profile} />
      <CompetitionFormats />
    </div>
  );
}
