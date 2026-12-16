import { useState } from 'react';
import { Button } from '../../components/Button';
import {
  CLOCK_RATES,
  TRADITIONAL_DURATIONS_MINUTES,
  TRADITIONAL_TARGETS,
  TRADITIONAL_TEAM_SIZES,
} from './constants';
import { createExhibitionMatch, createTraditionalMatch } from './engine';
import { GennaInstructions } from './GennaInstructions';
import type { ClockRate, GennaState, ProfileId } from './types';

export function GennaSetup({ onStart }: { readonly onStart: (state: GennaState) => void }) {
  const [profile, setProfile] = useState<ProfileId>('traditional');
  const [teamSize, setTeamSize] = useState<number>(7);
  const [ending, setEnding] = useState<'target' | 'time'>('target');
  const [targetGoals, setTargetGoals] = useState(3);
  const [durationMinutes, setDurationMinutes] = useState(5);
  const [clockRate, setClockRate] = useState<ClockRate>(12);

  const start = () => {
    onStart(profile === 'traditional'
      ? createTraditionalMatch({ teamSize, ending, targetGoals, durationSeconds: durationMinutes * 60, clockRate })
      : createExhibitionMatch({ clockRate }));
  };

  return (
    <div className="genna-setup" data-testid="genna-setup">
      <header className="genna-setup__intro">
        <p className="eyebrow">Yägena chäwata · የገና ጨዋታ</p>
        <h2>Take the field for Genna</h2>
        <p>Lead Team 1 in a complete arcade stick-and-ball match. Choose documented village customs or the separately labelled modern exhibition format.</p>
      </header>

      <fieldset className="genna-profile-picker">
        <legend>Choose a named rules profile</legend>
        <label className="genna-profile-card" data-selected={profile === 'traditional'}>
          <input
            type="radio"
            name="genna-profile"
            value="traditional"
            checked={profile === 'traditional'}
            onChange={() => setProfile('traditional')}
            data-testid="profile-traditional"
          />
          <span className="genna-profile-card__mark" aria-hidden="true">ገ</span>
          <span>
            <strong>Traditional open-field</strong>
            <small>Captains’ stick tap · variable team size · agreed target or time · draws allowed</small>
            <em>Documented customs + disclosed arcade simplifications</em>
          </span>
        </label>
        <label className="genna-profile-card" data-selected={profile === 'exhibition'}>
          <input
            type="radio"
            name="genna-profile"
            value="exhibition"
            checked={profile === 'exhibition'}
            onChange={() => {
              setProfile('exhibition');
              setClockRate(60);
            }}
            data-testid="profile-exhibition"
          />
          <span className="genna-profile-card__mark" aria-hidden="true">90</span>
          <span>
            <strong>Modern exhibition</strong>
            <small>10 v 10 · 90 × 45 m · 30-minute halves · half-time · extra time · penalties</small>
            <em>Modern festival/display codification—not a village rule code</em>
          </span>
        </label>
      </fieldset>

      <section className="genna-setup-options" aria-labelledby="genna-options-title">
        <div>
          <p className="eyebrow">Match setup</p>
          <h3 id="genna-options-title">{profile === 'traditional' ? 'Agree the digital match ending' : 'Exhibition match sheet'}</h3>
        </div>
        {profile === 'traditional' ? (
          <>
            <div className="field">
              <label htmlFor="genna-team-size">Players per side · digital choice</label>
              <select id="genna-team-size" value={teamSize} onChange={(event) => setTeamSize(Number(event.target.value))} data-testid="team-size-select">
                {TRADITIONAL_TEAM_SIZES.map((size) => <option key={size} value={size}>{size} v {size}{size === 7 ? ' · default' : ''}</option>)}
              </select>
            </div>
            <fieldset className="genna-ending-picker">
              <legend>Agreed ending</legend>
              <label><input type="radio" name="genna-ending" checked={ending === 'target'} onChange={() => setEnding('target')} data-testid="ending-target" /> First to a goal target</label>
              <label><input type="radio" name="genna-ending" checked={ending === 'time'} onChange={() => setEnding('time')} data-testid="ending-time" /> Higher score at an agreed time; ties draw</label>
            </fieldset>
            {ending === 'target' ? (
              <div className="field">
                <label htmlFor="genna-target">Goal target</label>
                <select id="genna-target" value={targetGoals} onChange={(event) => setTargetGoals(Number(event.target.value))} data-testid="target-select">
                  {TRADITIONAL_TARGETS.map((target) => <option key={target} value={target}>First to {target}</option>)}
                </select>
              </div>
            ) : (
              <div className="field">
                <label htmlFor="genna-duration">Agreed duration · digital choices</label>
                <select id="genna-duration" value={durationMinutes} onChange={(event) => setDurationMinutes(Number(event.target.value))} data-testid="duration-select">
                  {TRADITIONAL_DURATIONS_MINUTES.map((minutes) => <option key={minutes} value={minutes}>{minutes} match minutes</option>)}
                </select>
              </div>
            )}
          </>
        ) : (
          <dl className="genna-match-sheet">
            <div><dt>Teams</dt><dd>10 players per side</dd></div>
            <div><dt>Field</dt><dd>90 × 45 metres</dd></div>
            <div><dt>Regulation</dt><dd>2 × 30 minutes</dd></div>
            <div><dt>Interval</dt><dd>10-minute half-time</dd></div>
            <div><dt>If level</dt><dd>20 minutes extra time → 3 penalties per side</dd></div>
          </dl>
        )}
        <div className="field genna-clock-choice">
          <label htmlFor="genna-clock-rate">Digital match-clock rate</label>
          <select
            id="genna-clock-rate"
            value={clockRate}
            onChange={(event) => setClockRate(Number(event.target.value) as ClockRate)}
            data-testid="clock-rate-select"
          >
            {CLOCK_RATES.map((rate) => <option key={rate} value={rate}>{rate}×{rate === 1 ? ' · real match time' : rate === 60 ? ' · quickest' : ' · quick'}</option>)}
          </select>
          <p>Accelerates clocks and intervals only, never physics. This is a digital pace control, not traditional time compression.</p>
        </div>
      </section>

      <div className="genna-start-panel">
        <div>
          <strong>{profile === 'traditional' ? `${teamSize} v ${teamSize} · ${ending === 'target' ? `first to ${targetGoals}` : `${durationMinutes}-minute agreed match`}` : '10 v 10 · full exhibition tie-break flow'}</strong>
          <span>You control Team 1. Deterministic digital AI controls Team 2 and unselected teammates.</span>
        </div>
        <Button size="lg" onClick={start} data-testid="start-game">
          Start {profile === 'traditional' ? 'traditional match' : 'modern exhibition'}
        </Button>
      </div>

      <GennaInstructions profile={profile} />
    </div>
  );
}
