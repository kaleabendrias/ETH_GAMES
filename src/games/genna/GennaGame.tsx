import { GameSound } from '../../components/GameSound';
import { useContext, useCallback, useEffect, useRef, useState } from 'react';
import { Button } from '../../components/Button';
import { ResultPanel } from '../../components/ResultPanel';
import { StatusBar } from '../../components/StatusBar';
import type { GameComponentProps } from '../../types/game';
import { CLOCK_RATES, PENALTY_SHOTS_PER_TEAM, PROFILE_NAMES } from './constants';
import {
  advanceMatch,
  createMatch,
  getClockView,
  getPhaseLabel,
  setClockRate,
  setPaused,
  startExtraTime,
  switchControlledPlayer,
  takePenalty,
} from './engine';
import { GennaControls } from './GennaControls';
import { GennaField } from './GennaField';
import { GennaInstructions } from './GennaInstructions';
import { GennaSetup } from './GennaSetup';
import type {
  ClockRate,
  GennaState,
  PenaltyAim,
  PlayerInput,
  TransitionResult,
  Vector,
} from './types';
import './genna.css';

const KEY_DIRECTIONS: Readonly<Record<string, Vector>> = {
  ArrowUp: { x: 0, y: -1 },
  KeyW: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
  KeyS: { x: 0, y: 1 },
  ArrowLeft: { x: -1, y: 0 },
  KeyA: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  KeyD: { x: 1, y: 0 },
};

function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(() => typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
    : false);

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return undefined;
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduced(media.matches);
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);
  return reduced;
}

function isInteractiveTarget(target: EventTarget | null): boolean {
  return target instanceof HTMLElement && target.closest('button, a, input, select, textarea, [contenteditable="true"]') !== null;
}

function resultReason(state: GennaState): string {
  switch (state.result?.reason) {
    case 'target': return `The agreed target of ${state.config.profile === 'traditional' ? state.config.targetGoals : 0} goals was reached.`;
    case 'agreed-time': return 'The agreed digital duration expired; the higher goal score wins and a level score draws.';
    case 'regulation': return 'The modern exhibition’s two 30-minute halves are complete.';
    case 'extra-time': return 'The 20-minute modern exhibition extra-time period is complete.';
    case 'penalties': return 'All three penalty shots per side are complete; the higher penalty tally wins.';
    case 'penalties-draw': return 'All three penalty shots per side are complete and still level. The source does not specify sudden death, so the exhibition is recorded as a draw.';
    default: return 'The named match profile is complete.';
  }
}

export interface GennaGameProps extends GameComponentProps {
  /** Optional deterministic state for integration tests and replay embeds. */
  readonly initialState?: GennaState;
}

export default function GennaGame({ onAnnounce, initialState }: GennaGameProps) {
  const [state, setState] = useState<GennaState | null>(initialState ?? null);
  const stateRef = useRef<GennaState | null>(initialState ?? null);
  const [uiError, setUiError] = useState('');
  const [controlsRevision, setControlsRevision] = useState(0);
  const [touchShield, setTouchShield] = useState(false);
  const touchShieldRef = useRef(false);
  const keyboardShieldRef = useRef(false);
  const keyboardDirections = useRef(new Set<string>());
  const touchMoveRef = useRef<Vector>({ x: 0, y: 0 });
  const queuedStrike = useRef(false);
  const queuedPass = useRef(false);
  const announcedEvent = useRef(0);
  const reducedMotion = useReducedMotion();
  const matchActive = state !== null;
  const play = useContext(GameSound);
  const match = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (matchActive) {
      match.current?.scrollIntoView?.({ block: 'start', behavior: 'instant' });
      match.current?.querySelector<HTMLElement>('.genna-field-frame')?.focus({ preventScroll: true });
    }
  }, [matchActive, controlsRevision]);

  const clearHeldControls = useCallback(() => {
    keyboardDirections.current.clear();
    keyboardShieldRef.current = false;
    touchMoveRef.current = { x: 0, y: 0 };
    queuedStrike.current = false;
    queuedPass.current = false;
  }, []);

  const commit = useCallback((next: GennaState) => {
    stateRef.current = next;
    setState(next);
    setUiError('');
  }, []);

  const applyTransition = useCallback((result: TransitionResult) => {
    if (result.ok) commit(result.state);
    else setUiError(result.error);
  }, [commit]);

  const togglePause = useCallback(() => {
    const current = stateRef.current;
    if (current !== null) commit(setPaused(current, !current.paused));
  }, [commit]);

  const onTouchMove = useCallback((move: Vector) => {
    touchMoveRef.current = move;
  }, []);

  useEffect(() => {
    if (state === null) return;
    const latest = state.events.at(-1);
    if (latest !== undefined && latest.id > announcedEvent.current) {
      if (state.events.some((event) => event.id > announcedEvent.current && event.kind === 'goal')) {
        play('goal');
      } else if (latest.kind === 'ritual' || latest.kind === 'restart') {
        play('tap');
      }
      announcedEvent.current = latest.id;
      onAnnounce?.(latest.message);
    }
  }, [state, onAnnounce, play]);

  useEffect(() => {
    if (!matchActive) return undefined;
    let animationFrame = 0;
    let previous = performance.now();

    const frame = (now: number) => {
      const elapsed = Math.min(0.1, Math.max(0, (now - previous) / 1000));
      previous = now;
      const current = stateRef.current;
      if (current !== null && !current.paused) {
        let x = touchMoveRef.current.x;
        let y = touchMoveRef.current.y;
        for (const code of keyboardDirections.current) {
          const direction = KEY_DIRECTIONS[code];
          if (direction !== undefined) {
            x += direction.x;
            y += direction.y;
          }
        }
        const canAct = current.phase === 'playing';
        const input: PlayerInput = {
          move: { x, y },
          strike: canAct && queuedStrike.current,
          pass: canAct && queuedPass.current,
          shield: touchShieldRef.current || keyboardShieldRef.current,
        };
        if (canAct) {
          queuedStrike.current = false;
          queuedPass.current = false;
        }
        const next = advanceMatch(current, input, elapsed);
        if (next !== current) {
          stateRef.current = next;
          setState(next);
        }
      }
      animationFrame = requestAnimationFrame(frame);
    };
    animationFrame = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(animationFrame);
  }, [matchActive]);

  useEffect(() => {
    if (!matchActive) return undefined;
    const keyDown = (event: KeyboardEvent) => {
      if (isInteractiveTarget(event.target)) return;
      const current = stateRef.current;
      if (current === null) return;
      if (KEY_DIRECTIONS[event.code] !== undefined) {
        event.preventDefault();
        keyboardDirections.current.add(event.code);
        return;
      }
      if (event.code === 'Space' && current.phase === 'playing' && !current.paused) {
        event.preventDefault();
        if (!event.repeat) queuedStrike.current = true;
      } else if (event.code === 'KeyE' && current.phase === 'playing' && !current.paused) {
        event.preventDefault();
        if (!event.repeat) queuedPass.current = true;
      } else if (event.code === 'KeyQ' && current.phase === 'playing' && !current.paused) {
        event.preventDefault();
        if (!event.repeat) commit(switchControlledPlayer(current));
      } else if (event.code === 'ShiftLeft' || event.code === 'ShiftRight') {
        keyboardShieldRef.current = true;
      } else if (event.code === 'KeyP' && current.phase !== 'finished' && !event.repeat) {
        event.preventDefault();
        togglePause();
      }
    };
    const keyUp = (event: KeyboardEvent) => {
      keyboardDirections.current.delete(event.code);
      if (event.code === 'ShiftLeft' || event.code === 'ShiftRight') keyboardShieldRef.current = false;
    };
    const blur = () => clearHeldControls();
    window.addEventListener('keydown', keyDown);
    window.addEventListener('keyup', keyUp);
    window.addEventListener('blur', blur);
    return () => {
      window.removeEventListener('keydown', keyDown);
      window.removeEventListener('keyup', keyUp);
      window.removeEventListener('blur', blur);
      clearHeldControls();
    };
  }, [matchActive, clearHeldControls, commit, togglePause]);

  useEffect(() => {
    if (!matchActive) return undefined;
    const visibility = () => {
      const current = stateRef.current;
      if (document.hidden && current !== null && current.phase !== 'finished') {
        commit(setPaused(current, true));
        clearHeldControls();
      }
    };
    document.addEventListener('visibilitychange', visibility);
    return () => document.removeEventListener('visibilitychange', visibility);
  }, [matchActive, commit, clearHeldControls]);

  const penaltyTeam = state?.penalties?.currentTeam;
  const penaltyAttemptCount = state?.penalties?.attempts.length;
  const penaltyPhase = state?.phase;
  const paused = state?.paused ?? false;
  useEffect(() => {
    if (penaltyPhase !== 'penalties' || penaltyTeam !== 1 || paused) return undefined;
    const timer = window.setTimeout(() => {
      const current = stateRef.current;
      if (current?.phase === 'penalties' && current.penalties?.currentTeam === 1 && !current.paused) {
        applyTransition(takePenalty(current));
      }
    }, reducedMotion ? 0 : 650);
    return () => window.clearTimeout(timer);
  }, [penaltyPhase, penaltyTeam, penaltyAttemptCount, paused, reducedMotion, applyTransition]);

  const resetForNewMatch = (next: GennaState) => {
    clearHeldControls();
    touchShieldRef.current = false;
    setTouchShield(false);
    announcedEvent.current = 0;
    stateRef.current = next;
    setState(next);
    setControlsRevision((revision) => revision + 1);
    setUiError('');
  };

  if (state === null) {
    return (
      <div className="genna-game" data-testid="genna-game">
        <GennaSetup onStart={resetForNewMatch} />
      </div>
    );
  }

  const restart = () => resetForNewMatch(createMatch(state.config, state.clockRate));
  const changeProfile = () => {
    clearHeldControls();
    announcedEvent.current = 0;
    stateRef.current = null;
    setState(null);
    setControlsRevision((revision) => revision + 1);
    setTouchShield(false);
    touchShieldRef.current = false;
    setUiError('');
  };
  const clock = getClockView(state);
  const controlsDisabled = state.phase !== 'playing' || state.paused;
  const profileName = PROFILE_NAMES[state.config.profile];
  const latestEvents = [...state.events].slice(-4).reverse();

  return (
    <div
      ref={match}
      className="genna-game"
      data-testid="genna-game"
      data-profile={state.config.profile}
      data-phase={state.phase}
      data-reduced-motion={reducedMotion}
    >
      <header className="genna-play-header">
        <div>
          <p className="eyebrow">{state.config.profile === 'traditional' ? 'Documented festive customs · arcade adaptation' : 'Modern codification · not traditional village rules'}</p>
          <h2>{profileName}</h2>
          <p>{state.config.teamSize} v {state.config.teamSize} · {state.config.fieldWidth} × {state.config.fieldHeight} {state.config.profile === 'traditional' ? 'digital field units' : 'm'} · Team 1 attacks right</p>
        </div>
        <div className="genna-play-header__actions">
          <Button variant="secondary" size="sm" onClick={togglePause} disabled={state.phase === 'finished'} data-testid="pause-button">
            {state.paused ? 'Resume match' : 'Pause match'}
          </Button>
          <Button variant="ghost" size="sm" onClick={restart} data-testid="genna-restart">Restart match</Button>
          <Button variant="ghost" size="sm" onClick={changeProfile} data-testid="change-profile">Change profile</Button>
        </div>
      </header>

      <section className="genna-score-strip" aria-label={`${profileName} score and clock`}>
        <div className="genna-score-team genna-score-team--home">
          <span>Team 1 <small>YOU</small></span>
          <strong data-testid="score-home">{state.score[0]}</strong>
        </div>
        <div className="genna-clock-panel">
          <span data-testid="phase-indicator">{getPhaseLabel(state)}</span>
          <output data-testid="match-clock" aria-label={`${clock.label}: ${clock.value}`}>{clock.value}</output>
          <small>{clock.label} · {clock.detail}</small>
        </div>
        <div className="genna-score-team genna-score-team--away">
          <span>Team 2 <small>AI</small></span>
          <strong data-testid="score-away">{state.score[1]}</strong>
        </div>
      </section>

      <StatusBar label={state.phase === 'finished' ? 'Result' : getPhaseLabel(state)} tone={uiError !== '' ? 'warning' : state.phase === 'finished' ? 'success' : 'turn'}>
        <span>{uiError === '' ? state.controlMessage : uiError}</span>
        <span className="genna-status-detail">{state.paused ? 'Press P or Resume match to continue.' : `${state.clockRate}× digital clock · physics unchanged`}</span>
      </StatusBar>

      <div className="genna-arena">
        <GennaField state={state} reducedMotion={reducedMotion} />

        <div className="genna-clock-rates" role="group" aria-label="Digital clock speed; does not change physics">
          <span>Clock pace <small>digital only</small></span>
          {CLOCK_RATES.map((rate) => (
            <button
              type="button"
              key={rate}
              aria-pressed={state.clockRate === rate}
              onClick={() => commit(setClockRate(stateRef.current ?? state, rate as ClockRate))}
              disabled={state.phase === 'finished'}
              data-testid={`clock-${rate}`}
            >
              {rate}×
            </button>
          ))}
        </div>

        {state.phase === 'penalties' ? null : (
          <GennaControls
            key={controlsRevision}
            disabled={controlsDisabled}
            shield={touchShield}
            onTouchMove={onTouchMove}
            onStrike={() => {
              if (!controlsDisabled) queuedStrike.current = true;
            }}
            onPass={() => {
              if (!controlsDisabled) queuedPass.current = true;
            }}
            onShield={() => {
              const next = !touchShieldRef.current;
              touchShieldRef.current = next;
              setTouchShield(next);
            }}
            onSwitch={() => commit(switchControlledPlayer(stateRef.current ?? state))}
          />
        )}
      </div>

      {state.phase === 'extra-time-offer' ? (
        <section className="genna-tiebreak-panel" aria-labelledby="genna-extra-title" data-testid="extra-time-offer">
          <div>
            <p className="eyebrow">Regulation complete · {state.score[0]}–{state.score[1]}</p>
            <h3 id="genna-extra-title">20 minutes of extra time</h3>
            <p>The modern exhibition format offers extra time because the scores are level. If still level, three penalty shots per side follow.</p>
          </div>
          <Button size="lg" onClick={() => applyTransition(startExtraTime(stateRef.current ?? state))} data-testid="start-extra-time">Start extra time</Button>
        </section>
      ) : null}

      {state.phase === 'penalties' && state.penalties !== null ? (
        <section className="genna-penalties" aria-labelledby="genna-penalties-title" data-testid="penalty-panel">
          <header>
            <div>
              <p className="eyebrow">Modern exhibition · tied after extra time</p>
              <h3 id="genna-penalties-title">Three penalty shots per side</h3>
            </div>
            <output aria-label="Penalty score" data-testid="penalty-score">{state.penalties.score[0]}–{state.penalties.score[1]}</output>
          </header>
          <p>{state.paused ? 'Resume the match to continue the shootout.' : state.penalties.currentTeam === 0 ? `Team 1: choose a placement for shot ${state.penalties.attempts.filter((attempt) => attempt.team === 0).length + 1}.` : 'Team 2 is taking its deterministic digital shot…'}</p>
          <div className="genna-penalty-actions" role="group" aria-label="Team 1 penalty placement">
            {(['left', 'centre', 'right'] as const).map((aim: PenaltyAim) => (
              <Button
                key={aim}
                variant={aim === 'centre' ? 'primary' : 'secondary'}
                onClick={() => applyTransition(takePenalty(stateRef.current ?? state, aim))}
                disabled={state.penalties?.currentTeam !== 0 || state.paused}
                data-testid={`penalty-${aim}`}
              >
                Shoot {aim}
              </Button>
            ))}
          </div>
          <ol className="genna-penalty-attempts" aria-label="Penalty shot record">
            {state.penalties.attempts.map((attempt, index) => (
              <li key={`${attempt.team}-${attempt.number}`} data-scored={attempt.scored}>
                <span>{index + 1}. Team {attempt.team + 1} · shot {attempt.number} of {PENALTY_SHOTS_PER_TEAM}</span>
                <strong>{attempt.scored ? 'Goal' : 'Saved'}</strong>
                <small>{attempt.aim} / keeper {attempt.keeperDive}</small>
              </li>
            ))}
          </ol>
          <p className="genna-penalty-note">All six shots are taken even if one side leads early, matching the stated three per side. A level tally after six is a draw because no further procedure is documented.</p>
        </section>
      ) : null}

      {state.phase === 'finished' && state.result !== null ? (
        <ResultPanel
          status={state.result.winner === null ? 'draw' : state.result.winner === 0 ? 'win' : 'loss'}
          title={state.result.winner === null ? `Draw · ${profileName}` : `Team ${state.result.winner + 1} wins · ${profileName}`}
          onRestart={restart}
          restartLabel={`Replay ${state.config.profile === 'traditional' ? 'traditional match' : 'modern exhibition'}`}
        >
          <p><strong>Profile: {profileName}</strong></p>
          <p>Final goals: Team 1 {state.result.score[0]}–{state.result.score[1]} Team 2.{state.result.penaltyScore === null ? '' : ` Penalties: ${state.result.penaltyScore[0]}–${state.result.penaltyScore[1]}.`}</p>
          <p>{resultReason(state)}</p>
          <p>This result belongs to the selected named profile; the arcade physics and deterministic AI are disclosed digital adaptations.</p>
        </ResultPanel>
      ) : null}

      <section className="genna-event-log" aria-labelledby="genna-events-title">
        <h3 id="genna-events-title">Match events</h3>
        <ol>
          {latestEvents.map((event) => <li key={event.id} data-event-kind={event.kind}>{event.message}</li>)}
        </ol>
      </section>

      <GennaInstructions profile={state.config.profile} />
    </div>
  );
}
