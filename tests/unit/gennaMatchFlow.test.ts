import { describe, expect, it } from 'vitest';
import {
  advanceMatch,
  formatClock,
  getClockView,
  getPhaseLabel,
  setPaused,
  startExtraTime,
  takePenalty,
} from '../../src/games/genna/engine';
import {
  EXTRA_TIME_SECONDS,
  FIRST_HALF_SECONDS,
  FIXED_STEP_SECONDS,
  HALFTIME_SECONDS,
  PENALTY_SHOTS_PER_TEAM,
  SECOND_HALF_SECONDS,
} from '../../src/games/genna/constants';
import type { PenaltyAim } from '../../src/games/genna/types';
import {
  exhibitionAtPeriod,
  neutralInput,
  penaltyMatch,
  playingTraditional,
  tiedExtraTimeOffer,
} from '../helpers/gennaFixtures';

function expectSuccess(result: ReturnType<typeof startExtraTime>) {
  if (!result.ok) throw new Error(`Expected transition to succeed: ${result.error}`);
  return result.state;
}

function takeExpectedPenalty(state: ReturnType<typeof penaltyMatch>, aim?: PenaltyAim) {
  const result = takePenalty(state, aim);
  if (!result.ok) throw new Error(`Expected penalty to succeed: ${result.error}`);
  return result.state;
}

describe('Genna exhibition clock and tie-break flow', () => {
  it('ends the first 30-minute half at exactly 30:00 and starts a 10-minute half-time', () => {
    const initial = exhibitionAtPeriod('first-half', FIRST_HALF_SECONDS - 0.01, [1, 0]);
    initial.clockRate = 60;
    const halftime = advanceMatch(initial, neutralInput, FIXED_STEP_SECONDS);
    expect(halftime.phase).toBe('halftime');
    expect(halftime.period).toBe('first-half');
    expect(halftime.periodSeconds).toBe(FIRST_HALF_SECONDS);
    expect(halftime.breakSeconds).toBe(0);
    expect(halftime.ball.velocity).toEqual({ x: 0, y: 0 });
    expect(getClockView(halftime)).toMatchObject({ label: 'Half-time', value: '10:00' });
    expect(halftime.events.at(-1)).toMatchObject({ kind: 'halftime' });
  });

  it('runs the complete interval before the second 30-minute half', () => {
    const initial = exhibitionAtPeriod('first-half', FIRST_HALF_SECONDS);
    initial.phase = 'halftime';
    initial.clockRate = 60;
    const midway = advanceMatch(initial, neutralInput, 5);
    expect(midway.phase).toBe('halftime');
    expect(midway.breakSeconds).toBe(HALFTIME_SECONDS / 2);
    expect(getClockView(midway).value).toBe('05:00');

    const secondHalf = advanceMatch(midway, neutralInput, 5);
    expect(secondHalf.phase).toBe('playing');
    expect(secondHalf.period).toBe('second-half');
    expect(secondHalf.periodSeconds).toBe(0);
    expect(secondHalf.breakSeconds).toBe(0);
    expect(secondHalf.ball.position).toEqual({ x: 45, y: 22.5 });
    expect(getClockView(secondHalf)).toMatchObject({ label: 'Second half', value: '30:00' });
    expect(secondHalf.events.at(-1)).toMatchObject({ kind: 'second-half' });
  });

  it('freezes half-time when paused', () => {
    const initial = exhibitionAtPeriod('first-half', FIRST_HALF_SECONDS);
    initial.phase = 'halftime';
    const paused = setPaused(initial, true);
    expect(advanceMatch(paused, neutralInput, 100)).toBe(paused);
    expect(paused.breakSeconds).toBe(0);
  });

  it('offers 20 minutes of extra time only after a tied 60-minute regulation', () => {
    const initial = exhibitionAtPeriod('second-half', SECOND_HALF_SECONDS - 0.01, [2, 2]);
    initial.clockRate = 60;
    const offered = advanceMatch(initial, neutralInput, FIXED_STEP_SECONDS);
    expect(offered.phase).toBe('extra-time-offer');
    expect(offered.periodSeconds).toBe(SECOND_HALF_SECONDS);
    expect(getClockView(offered)).toMatchObject({ label: 'Regulation complete', value: '60:00' });
    expect(offered.controlMessage).toMatch(/20-minute extra-time/i);
    expect(advanceMatch(offered, neutralInput, 100)).toBe(offered);

    const extra = expectSuccess(startExtraTime(offered));
    expect(extra.phase).toBe('playing');
    expect(extra.period).toBe('extra-time');
    expect(extra.periodSeconds).toBe(0);
    expect(extra.ball.position).toEqual({ x: 45, y: 22.5 });
    expect(getClockView(extra)).toMatchObject({ label: 'Extra time', value: '60:00' });
    expect(getPhaseLabel(extra)).toBe('Extra time');
  });

  it('finishes a non-tied regulation match without offering extra time', () => {
    const initial = exhibitionAtPeriod('second-half', SECOND_HALF_SECONDS - 0.01, [2, 1]);
    initial.clockRate = 60;
    const finished = advanceMatch(initial, neutralInput, FIXED_STEP_SECONDS);
    expect(finished.phase).toBe('finished');
    expect(finished.result).toMatchObject({ profile: 'exhibition', winner: 0, outcome: 'win', reason: 'regulation', score: [2, 1] });
    expect(finished.events.at(-1)?.message).toMatch(/Modern exhibition/);
    expect(startExtraTime(finished)).toMatchObject({ ok: false });
    expect(advanceMatch(finished, neutralInput, 10)).toBe(finished);
  });

  it('rejects early, traditional, non-tied and duplicate extra-time transitions', () => {
    expect(startExtraTime(playingTraditional())).toMatchObject({ ok: false, error: expect.stringMatching(/only to the modern exhibition/i) });
    expect(startExtraTime(exhibitionAtPeriod('second-half', 100))).toMatchObject({ ok: false });
    expect(startExtraTime(tiedExtraTimeOffer([2, 1]))).toMatchObject({ ok: false, error: expect.stringMatching(/has a winner/i) });

    const offered = tiedExtraTimeOffer();
    const started = expectSuccess(startExtraTime(offered));
    expect(offered.period).toBe('second-half');
    expect(startExtraTime(started)).toMatchObject({ ok: false });
    expect(started.events.filter((event) => event.kind === 'extra-time')).toHaveLength(1);
  });

  it('uses the full 20 extra minutes and then starts penalties when still tied', () => {
    const extra = expectSuccess(startExtraTime(tiedExtraTimeOffer([0, 0])));
    extra.periodSeconds = EXTRA_TIME_SECONDS - 0.01;
    extra.clockRate = 60;
    const penalties = advanceMatch(extra, neutralInput, FIXED_STEP_SECONDS);
    expect(penalties.phase).toBe('penalties');
    expect(penalties.period).toBe('penalties');
    expect(penalties.periodSeconds).toBe(EXTRA_TIME_SECONDS);
    expect(penalties.penalties).toEqual({ attempts: [], score: [0, 0], currentTeam: 0 });
    expect(getClockView(penalties)).toMatchObject({ label: 'Penalties', value: '0 / 6' });
    expect(advanceMatch(penalties, neutralInput, 100)).toBe(penalties);
  });

  it('settles a lead after extra time without penalty shots', () => {
    const extra = expectSuccess(startExtraTime(tiedExtraTimeOffer([1, 1])));
    extra.score = [2, 1];
    extra.periodSeconds = EXTRA_TIME_SECONDS - 0.01;
    extra.clockRate = 60;
    const finished = advanceMatch(extra, neutralInput, FIXED_STEP_SECONDS);
    expect(finished.phase).toBe('finished');
    expect(finished.result).toMatchObject({ winner: 0, reason: 'extra-time', score: [2, 1], penaltyScore: null });
    expect(finished.penalties).toBeNull();
  });

  it('rejects penalties outside the exact tied-exhibition phase and while paused', () => {
    expect(takePenalty(playingTraditional(), 'left')).toMatchObject({ ok: false });
    expect(takePenalty(exhibitionAtPeriod('second-half', SECOND_HALF_SECONDS), 'left')).toMatchObject({ ok: false });

    const initial = penaltyMatch();
    expect(takePenalty(initial)).toMatchObject({ ok: false, error: expect.stringMatching(/must choose/i) });
    expect(takePenalty(initial, 'high' as PenaltyAim)).toMatchObject({ ok: false, error: expect.stringMatching(/left, centre or right/i) });
    expect(takePenalty(setPaused(initial, true), 'left')).toMatchObject({ ok: false, error: expect.stringMatching(/Resume/i) });
    expect(initial.penalties?.attempts).toHaveLength(0);
  });

  it('alternates exactly three shots per side and computes the correct exhibition winner', () => {
    let state = penaltyMatch();
    for (let shot = 0; shot < PENALTY_SHOTS_PER_TEAM * 2; shot += 1) {
      const currentTeam = state.penalties?.currentTeam;
      expect(currentTeam).toBe(shot % 2 === 0 ? 0 : 1);
      state = takeExpectedPenalty(state, currentTeam === 0 ? 'left' : undefined);
      expect(state.penalties?.attempts).toHaveLength(shot + 1);
    }

    expect(state.phase).toBe('finished');
    expect(state.penalties?.attempts.filter((attempt) => attempt.team === 0)).toHaveLength(3);
    expect(state.penalties?.attempts.filter((attempt) => attempt.team === 1)).toHaveLength(3);
    expect(state.penalties?.score).toEqual([1, 3]);
    expect(state.score).toEqual([0, 0]);
    expect(state.result).toMatchObject({
      profile: 'exhibition',
      outcome: 'win',
      winner: 1,
      reason: 'penalties',
      score: [0, 0],
      penaltyScore: [1, 3],
    });
    expect(state.events.at(-1)?.message).toMatch(/Modern exhibition.*Team 2 wins/);
    expect(takePenalty(state, 'left')).toMatchObject({ ok: false });
  });

  it('records a draw when all three shots per side remain level instead of inventing sudden death', () => {
    let state = penaltyMatch(3);
    for (let shot = 0; shot < 6; shot += 1) {
      state = takeExpectedPenalty(state, state.penalties?.currentTeam === 0 ? 'left' : undefined);
    }
    expect(state.penalties?.score).toEqual([2, 2]);
    expect(state.result).toMatchObject({ outcome: 'draw', winner: null, reason: 'penalties-draw', penaltyScore: [2, 2] });
    expect(state.controlMessage).toMatch(/draw/i);
  });

  it('repeats penalty keeper decisions exactly from the same seed and choices', () => {
    const play = () => {
      let state = penaltyMatch(12345);
      for (let shot = 0; shot < 6; shot += 1) {
        state = takeExpectedPenalty(state, state.penalties?.currentTeam === 0 ? 'centre' : undefined);
      }
      return state;
    };
    const first = play();
    const second = play();
    expect(first.penalties).toEqual(second.penalties);
    expect(first.result).toEqual(second.result);
    expect(first.seed).toBe(second.seed);
  });

  it('formats regulation, extra-time and invalid clocks safely', () => {
    expect(formatClock(0)).toBe('00:00');
    expect(formatClock(3599.9)).toBe('59:59');
    expect(formatClock(4800)).toBe('80:00');
    expect(formatClock(-5)).toBe('00:00');
    expect(formatClock(Number.NaN)).toBe('00:00');
  });
});
