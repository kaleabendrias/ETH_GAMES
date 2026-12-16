import { describe, expect, it } from 'vitest';
import {
  advanceMatch,
  startExtraTime,
  takePenalty,
} from '../../src/games/genna/engine';
import {
  AI_KICKOFF_REACTION_SECONDS,
  EXTRA_TIME_SECONDS,
  FIRST_HALF_SECONDS,
  FIXED_STEP_SECONDS,
  GOAL_RESTART_SECONDS,
  HALFTIME_SECONDS,
  KICKOFF_OPPONENT_DISTANCE,
  PENALTY_SHOTS_PER_TEAM,
  SECOND_HALF_SECONDS,
} from '../../src/games/genna/constants';
import type { GennaState } from '../../src/games/genna/types';
import {
  exhibitionAtPeriod,
  input,
  neutralInput,
  placeBallAtGoal,
  playingExhibition,
} from '../helpers/gennaFixtures';

function captain(state: GennaState, team: 0 | 1) {
  const player = state.players.find((candidate) => candidate.team === team && candidate.index === 0);
  if (player === undefined) throw new Error(`Team ${team + 1} captain is missing.`);
  return player;
}

describe('Genna §10 gameplay acceptance regressions', () => {
  it('lets a real opening strike travel right without an immediate opponent deflection', () => {
    const initial = playingExhibition();
    const opponent = captain(initial, 1);
    expect(opponent.position.x).toBe(45 + KICKOFF_OPPONENT_DISTANCE);

    const waited = advanceMatch(initial, neutralInput, AI_KICKOFF_REACTION_SECONDS - 0.2);
    expect(waited.ball.position).toEqual({ x: 45, y: 22.5 });
    expect(captain(waited, 1).position).toEqual(opponent.position);

    // Reproduces a player making the advertised starting hit late in the
    // readable centre window, after the UI has finished its initial layout.
    const struck = advanceMatch(waited, input({ strike: true }), 0.08);
    expect(struck.controlMessage).toMatch(/Team 1 player 1 strikes/i);
    expect(struck.ball.lastTouch).toBe(0);
    expect(struck.ball.position.x).toBeGreaterThan(45);
    expect(struck.ball.velocity.x).toBeGreaterThan(0);
    expect(initial.ball.position).toEqual({ x: 45, y: 22.5 });
  });

  it('uses the same one-goal and centre/team-half restart rules in exhibition play', () => {
    const initial = placeBallAtGoal(playingExhibition(), 0);
    const scored = advanceMatch(initial, neutralInput, FIXED_STEP_SECONDS);
    expect(scored.score).toEqual([1, 0]);
    expect(scored.phase).toBe('goal');

    const restarted = advanceMatch(scored, neutralInput, GOAL_RESTART_SECONDS);
    expect(restarted.phase).toBe('playing');
    expect(restarted.period).toBe('first-half');
    expect(restarted.ball.position).toEqual({ x: 45, y: 22.5 });
    expect(restarted.ball.velocity).toEqual({ x: 0, y: 0 });
    expect(restarted.restartTeam).toBe(1);
    expect(restarted.players.filter((player) => player.team === 0).every((player) => player.position.x < 45)).toBe(true);
    expect(restarted.players.filter((player) => player.team === 1).every((player) => player.position.x > 45)).toBe(true);
    expect(captain(restarted, 0).position.x).toBe(45 - KICKOFF_OPPONENT_DISTANCE);
    expect(captain(restarted, 1).position.x).toBe(46.35);
  });

  it('counts a last-instant regulation goal before finishing instead of offering a tied extra period', () => {
    const initial = placeBallAtGoal(
      exhibitionAtPeriod('second-half', SECOND_HALF_SECONDS - 0.01, [0, 0]),
      0,
    );
    initial.clockRate = 60;

    const scored = advanceMatch(initial, neutralInput, FIXED_STEP_SECONDS);
    expect(scored.phase).toBe('goal');
    expect(scored.score).toEqual([1, 0]);
    expect(scored.periodSeconds).toBe(SECOND_HALF_SECONDS - 0.01);

    const restarted = advanceMatch(scored, neutralInput, GOAL_RESTART_SECONDS);
    const finished = advanceMatch(restarted, neutralInput, FIXED_STEP_SECONDS);
    expect(finished.phase).toBe('finished');
    expect(finished.result).toMatchObject({
      profile: 'exhibition',
      winner: 0,
      reason: 'regulation',
      score: [1, 0],
    });
    expect(finished.penalties).toBeNull();
  });

  it('carries one tied exhibition through half-time, extra time and exactly three penalties per side', () => {
    let state = exhibitionAtPeriod('first-half', FIRST_HALF_SECONDS - 0.01, [1, 1]);
    state.clockRate = 60;
    state = advanceMatch(state, neutralInput, FIXED_STEP_SECONDS);
    expect(state.phase).toBe('halftime');

    state = advanceMatch(state, neutralInput, HALFTIME_SECONDS / 60);
    expect(state.phase).toBe('playing');
    expect(state.period).toBe('second-half');
    expect(state.ball.position).toEqual({ x: 45, y: 22.5 });

    state.periodSeconds = SECOND_HALF_SECONDS - 0.01;
    state = advanceMatch(state, neutralInput, FIXED_STEP_SECONDS);
    expect(state.phase).toBe('extra-time-offer');
    const extra = startExtraTime(state);
    if (!extra.ok) throw new Error(extra.error);
    state = extra.state;
    expect(state.period).toBe('extra-time');
    expect(state.ball.position).toEqual({ x: 45, y: 22.5 });

    state.periodSeconds = EXTRA_TIME_SECONDS - 0.01;
    state = advanceMatch(state, neutralInput, FIXED_STEP_SECONDS);
    expect(state.phase).toBe('penalties');
    for (let shot = 0; shot < PENALTY_SHOTS_PER_TEAM * 2; shot += 1) {
      const transition = takePenalty(state, state.penalties?.currentTeam === 0 ? 'left' : undefined);
      if (!transition.ok) throw new Error(transition.error);
      state = transition.state;
    }

    expect(state.penalties?.attempts.filter((attempt) => attempt.team === 0)).toHaveLength(3);
    expect(state.penalties?.attempts.filter((attempt) => attempt.team === 1)).toHaveLength(3);
    expect(state.phase).toBe('finished');
    expect(state.result).toMatchObject({
      profile: 'exhibition',
      outcome: 'win',
      winner: 1,
      reason: 'penalties',
      score: [1, 1],
      penaltyScore: [1, 3],
    });
  });
});
