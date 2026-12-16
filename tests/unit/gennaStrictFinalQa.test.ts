import { describe, expect, it } from 'vitest';
import {
  advanceMatch,
  createExhibitionMatch,
  createMatch,
  createTraditionalMatch,
  exhibitionConfig,
  getClockView,
  setClockRate,
  setPaused,
  startExtraTime,
  switchControlledPlayer,
  takePenalty,
  traditionalConfig,
  type TraditionalMatchOptions,
} from '../../src/games/genna/engine';
import {
  CAPTAIN_RITUAL_SECONDS,
  EXTRA_TIME_SECONDS,
  FIRST_HALF_SECONDS,
  FIXED_STEP_SECONDS,
  GOAL_RESTART_SECONDS,
  HALFTIME_SECONDS,
  SECOND_HALF_SECONDS,
} from '../../src/games/genna/constants';
import type {
  GennaState,
  MatchPeriod,
  PlayerInput,
  Score,
  Team,
  TransitionResult,
} from '../../src/games/genna/types';

const IDLE: PlayerInput = { move: { x: 0, y: 0 }, strike: false, pass: false, shield: false };
const command = (overrides: Partial<PlayerInput> = {}): PlayerInput => ({
  ...IDLE,
  ...overrides,
  move: overrides.move ?? { x: 0, y: 0 },
});

function traditional(options: TraditionalMatchOptions = {}): GennaState {
  const opening = createTraditionalMatch({ clockRate: 1, ...options });
  return advanceMatch(opening, IDLE, CAPTAIN_RITUAL_SECONDS);
}

function exhibition(period: Extract<MatchPeriod, 'first-half' | 'second-half' | 'extra-time'> = 'first-half', seconds = 0, score: Score = [0, 0]): GennaState {
  const state = createExhibitionMatch({ clockRate: 60 });
  state.period = period;
  state.periodSeconds = seconds;
  state.score = [...score];
  state.breakSeconds = period === 'first-half' ? 0 : HALFTIME_SECONDS;
  state.players.forEach((player) => { player.stickCooldown = 0; });
  return state;
}

function goalBound(state: GennaState, team: Team, offset = 0): GennaState {
  state.phase = 'playing';
  state.ball.position = {
    x: team === 0 ? state.config.fieldWidth - 0.2 : 0.2,
    y: state.config.fieldHeight / 2 + offset,
  };
  state.ball.velocity = { x: team === 0 ? 30 : -30, y: 0 };
  state.ball.lastTouch = team;
  return state;
}

function collisionBound(state: GennaState, team: Team, offset = 0): GennaState {
  state.phase = 'playing';
  const right = team === 0;
  selected(state).position = {
    x: right ? state.config.fieldWidth - 0.65 : 0.65,
    y: state.config.fieldHeight / 2 + offset,
  };
  state.ball.position = {
    x: right ? state.config.fieldWidth - 0.2 : 0.2,
    y: state.config.fieldHeight / 2 + offset,
  };
  state.ball.velocity = { x: right ? 10 : -10, y: 0 };
  state.ball.lastTouch = team;
  return state;
}

function shootout(score: Score = [0, 0], seed = 0x6a11b): GennaState {
  const state = exhibition('extra-time', EXTRA_TIME_SECONDS, score);
  state.phase = 'penalties';
  state.period = 'penalties';
  state.seed = seed;
  state.penalties = { attempts: [], score: [0, 0], currentTeam: 0 };
  return state;
}

function ok(result: TransitionResult): GennaState {
  if (!result.ok) throw new Error(result.error);
  return result.state;
}

function selected(state: GennaState) {
  const player = state.players.find((candidate) => candidate.id === state.controlledPlayerId);
  if (player === undefined) throw new Error('Controlled player missing');
  return player;
}

describe('Strict final Genna QA — documented play and scoring', () => {
  it('plays the complete traditional captain ritual before releasing a stationary centre ball', () => {
    const opening = createTraditionalMatch({ clockRate: 60 });
    expect(opening.phase).toBe('captains');
    expect(opening.ball.position).toEqual({ x: 36, y: 18 });
    expect(opening.players).toHaveLength(14);
    expect(opening.events[0]).toMatchObject({ kind: 'ritual' });

    const before = advanceMatch(opening, command({ move: { x: 1, y: 0 }, strike: true }), CAPTAIN_RITUAL_SECONDS - FIXED_STEP_SECONDS);
    expect(before.phase).toBe('captains');
    expect(before.periodSeconds).toBe(0);
    expect(before.ball.position).toEqual({ x: 36, y: 18 });
    expect(selected(before).position).toEqual(selected(opening).position);

    const started = advanceMatch(before, IDLE, FIXED_STEP_SECONDS);
    expect(started.phase).toBe('playing');
    expect(started.periodSeconds).toBe(0);
    expect(started.ball).toMatchObject({ position: { x: 36, y: 18 }, velocity: { x: 0, y: 0 } });
  });

  it('keeps exhibition setup at 10 v 10 and 90 × 45 without importing the traditional ceremony', () => {
    const state = createExhibitionMatch();
    expect(state.config).toMatchObject({ profile: 'exhibition', teamSize: 10, fieldWidth: 90, fieldHeight: 45 });
    expect(state.players.filter((player) => player.team === 0)).toHaveLength(10);
    expect(state.players.filter((player) => player.team === 1)).toHaveLength(10);
    expect(state.phase).toBe('playing');
    expect(state.period).toBe('first-half');
    expect(state.ball.position).toEqual({ x: 45, y: 22.5 });
    expect(state.events.some((event) => event.kind === 'ritual')).toBe(false);
  });

  it.each([0, 1] as const)('awards Team %s one goal and returns both teams to their halves at centre', (team) => {
    const scored = advanceMatch(goalBound(traditional({ targetGoals: 3 }), team), IDLE, FIXED_STEP_SECONDS);
    expect(scored.phase).toBe('goal');
    expect(scored.score[team]).toBe(1);
    expect(scored.score[team === 0 ? 1 : 0]).toBe(0);
    expect(scored.events.filter((event) => event.kind === 'goal')).toHaveLength(1);

    const restarted = advanceMatch(scored, command({ strike: true, pass: true }), GOAL_RESTART_SECONDS);
    expect(restarted.phase).toBe('playing');
    expect(restarted.score).toEqual(scored.score);
    expect(restarted.ball.position).toEqual({ x: 36, y: 18 });
    expect(restarted.ball.velocity).toEqual({ x: 0, y: 0 });
    expect(restarted.restartTeam).toBe(team === 0 ? 1 : 0);
    expect(restarted.players.filter((player) => player.team === 0).every((player) => player.position.x < 36)).toBe(true);
    expect(restarted.players.filter((player) => player.team === 1).every((player) => player.position.x > 36)).toBe(true);
    expect(restarted.events.filter((event) => event.kind === 'goal')).toHaveLength(1);
  });

  it('includes both goal-marker edges but rejects crossings immediately outside them', () => {
    for (const team of [0, 1] as const) {
      for (const offset of [-6, 6]) {
        expect(advanceMatch(goalBound(traditional(), team, offset), IDLE, FIXED_STEP_SECONDS).score[team]).toBe(1);
      }
      for (const offset of [-6.001, 6.001]) {
        const missed = advanceMatch(goalBound(traditional(), team, offset), IDLE, FIXED_STEP_SECONDS);
        expect(missed.score).toEqual([0, 0]);
        expect(missed.phase).toBe('playing');
        expect(Math.sign(missed.ball.velocity.x)).toBe(team === 0 ? -1 : 1);
      }
    }
  });

  it('uses the interpolated goal-line crossing rather than the post-step ball height', () => {
    const initial = traditional();
    initial.ball.position = { x: 71, y: 12.1 };
    initial.ball.velocity = { x: 120, y: 1200 };
    const scored = advanceMatch(initial, IDLE, FIXED_STEP_SECONDS);
    expect(scored.score).toEqual([1, 0]);
    expect(scored.ball.position.x).toBe(72);
    expect(scored.ball.position.y).toBeCloseTo(22.1, 8);
  });

  it.each([0, 1] as const)('REGRESSION: counts a collision-projected goal-line crossing for Team %s', (team) => {
    const initial = traditional({ targetGoals: 3 });
    const right = team === 0;
    selected(initial).position = {
      x: right ? initial.config.fieldWidth - 0.65 : 0.65,
      y: initial.config.fieldHeight / 2,
    };
    initial.ball.position = {
      x: right ? initial.config.fieldWidth - 0.2 : 0.2,
      y: initial.config.fieldHeight / 2,
    };
    initial.ball.velocity = { x: right ? 10 : -10, y: 0 };
    initial.ball.lastTouch = team;

    const collision = advanceMatch(initial, IDLE, FIXED_STEP_SECONDS);
    if (right) expect(collision.ball.position.x).toBeGreaterThan(collision.config.fieldWidth);
    else expect(collision.ball.position.x).toBeLessThan(0);
    const afterCrossing = advanceMatch(collision, IDLE, FIXED_STEP_SECONDS);
    expect(afterCrossing.score[team]).toBe(1);
    expect(afterCrossing.phase).toBe('goal');
  });

  it.each([0, 1] as const)('REGRESSION GEN-QA-01: scores collision-assisted marker edges exactly once before rebound for Team %s', (team) => {
    for (const offset of [-6, 6]) {
      const initial = collisionBound(traditional({ targetGoals: 3 }), team, offset);
      const scored = advanceMatch(initial, IDLE, FIXED_STEP_SECONDS);
      const expectedScore: Score = team === 0 ? [1, 0] : [0, 1];
      expect(scored.score).toEqual(expectedScore);
      expect(scored.phase).toBe('goal');
      expect(scored.events.filter((event) => event.kind === 'goal')).toHaveLength(1);
      if (team === 0) expect(scored.ball.position.x).toBeGreaterThan(scored.config.fieldWidth);
      else expect(scored.ball.position.x).toBeLessThan(0);
      // Goal entry intentionally stops play; the unclamped outside-line position
      // proves that collision scoring ran before the generic boundary rebound.
      expect(scored.ball.velocity).toEqual({ x: 0, y: 0 });

      const celebrated = advanceMatch(scored, command({ move: { x: 1, y: 1 }, strike: true, pass: true }), FIXED_STEP_SECONDS * 20);
      expect(celebrated.score).toEqual(expectedScore);
      expect(celebrated.events.filter((event) => event.kind === 'goal')).toHaveLength(1);
      const restarted = advanceMatch(celebrated, IDLE, GOAL_RESTART_SECONDS);
      expect(restarted.phase).toBe('playing');
      expect(restarted.score).toEqual(expectedScore);
      expect(restarted.ball.position).toEqual({ x: 36, y: 18 });
      expect(restarted.events.filter((event) => event.kind === 'goal')).toHaveLength(1);
    }
  });

  it('REGRESSION GEN-QA-01: rejects collision projections just outside both markers before the ordinary rebound', () => {
    for (const team of [0, 1] as const) {
      for (const offset of [-6.001, 6.001]) {
        const missed = advanceMatch(collisionBound(traditional({ targetGoals: 3 }), team, offset), IDLE, FIXED_STEP_SECONDS);
        expect(missed.score).toEqual([0, 0]);
        expect(missed.phase).toBe('playing');
        expect(Math.sign(missed.ball.velocity.x)).toBe(team === 0 ? 1 : -1);
        const rebounded = advanceMatch(missed, IDLE, FIXED_STEP_SECONDS);
        expect(rebounded.score).toEqual([0, 0]);
        expect(rebounded.phase).toBe('playing');
        expect(rebounded.ball.position.x).toBeGreaterThanOrEqual(0);
        expect(rebounded.ball.position.x).toBeLessThanOrEqual(rebounded.config.fieldWidth);
        expect(Math.sign(rebounded.ball.velocity.x)).toBe(team === 0 ? -1 : 1);
        expect(rebounded.events.filter((event) => event.kind === 'goal')).toHaveLength(0);
      }
    }
  });

  it.each([0, 1] as const)('REGRESSION GEN-QA-01: interpolates a diagonal collision crossing before its projected endpoint leaves the mouth for Team %s', (team) => {
    const initial = traditional({ targetGoals: 3 });
    const right = team === 0;
    const width = initial.config.fieldWidth;
    const lowerMarker = initial.config.fieldHeight / 2 - initial.config.goalWidth / 2;
    const preCollisionY = lowerMarker + 0.05;
    selected(initial).position = { x: right ? width - 0.65 : 0.65, y: lowerMarker + 0.25 };
    initial.ball.position = { x: right ? width - 0.2 : 0.2, y: preCollisionY - FIXED_STEP_SECONDS };
    initial.ball.velocity = { x: right ? 10 : -10, y: 1 };
    initial.ball.lastTouch = team;

    const scored = advanceMatch(initial, IDLE, FIXED_STEP_SECONDS);
    const preCollision = {
      x: right ? width - 0.2 + 10 * FIXED_STEP_SECONDS : 0.2 - 10 * FIXED_STEP_SECONDS,
      y: preCollisionY,
    };
    const lineX = right ? width : 0;
    const ratio = (lineX - preCollision.x) / (scored.ball.position.x - preCollision.x);
    const crossingY = preCollision.y + (scored.ball.position.y - preCollision.y) * ratio;
    expect(scored.ball.position.y).toBeLessThan(lowerMarker);
    expect(crossingY).toBeGreaterThan(lowerMarker);
    expect(crossingY).toBeLessThan(lowerMarker + initial.config.goalWidth);
    expect(scored.score).toEqual(team === 0 ? [1, 0] : [0, 1]);
    expect(scored.phase).toBe('goal');
    expect(scored.events.filter((event) => event.kind === 'goal')).toHaveLength(1);
    if (right) expect(scored.ball.position.x).toBeGreaterThan(width);
    else expect(scored.ball.position.x).toBeLessThan(0);
    expect(scored.ball.velocity).toEqual({ x: 0, y: 0 });
    expect(advanceMatch(scored, IDLE, FIXED_STEP_SECONDS).score).toEqual(scored.score);
  });

  it.each([0, 1] as const)('REGRESSION GEN-QA-01: counts a collision-assisted regulation-boundary goal for Team %s before deciding regulation', (team) => {
    const initial = collisionBound(exhibition('second-half', SECOND_HALF_SECONDS - 0.01), team);
    const scored = advanceMatch(initial, IDLE, FIXED_STEP_SECONDS);
    expect(scored.phase).toBe('goal');
    expect(scored.score).toEqual(team === 0 ? [1, 0] : [0, 1]);
    expect(scored.periodSeconds).toBe(SECOND_HALF_SECONDS - 0.01);
    expect(scored.events.filter((event) => event.kind === 'goal')).toHaveLength(1);
    const restarted = advanceMatch(scored, IDLE, GOAL_RESTART_SECONDS);
    const finished = advanceMatch(restarted, IDLE, FIXED_STEP_SECONDS);
    expect(finished.phase).toBe('finished');
    expect(finished.result).toMatchObject({ profile: 'exhibition', reason: 'regulation', winner: team });
    expect(finished.result?.score).toEqual(team === 0 ? [1, 0] : [0, 1]);
    expect(finished.penalties).toBeNull();
  });

  it.each([0, 1] as const)('REGRESSION GEN-QA-01: counts a collision-assisted extra-time-boundary goal for Team %s without penalties', (team) => {
    const initial = collisionBound(exhibition('extra-time', EXTRA_TIME_SECONDS - 0.01, [1, 1]), team);
    const scored = advanceMatch(initial, IDLE, FIXED_STEP_SECONDS);
    expect(scored.phase).toBe('goal');
    expect(scored.score).toEqual(team === 0 ? [2, 1] : [1, 2]);
    expect(scored.periodSeconds).toBe(EXTRA_TIME_SECONDS - 0.01);
    expect(scored.events.filter((event) => event.kind === 'goal')).toHaveLength(1);
    const restarted = advanceMatch(scored, IDLE, GOAL_RESTART_SECONDS);
    const finished = advanceMatch(restarted, IDLE, FIXED_STEP_SECONDS);
    expect(finished.phase).toBe('finished');
    expect(finished.result).toMatchObject({ profile: 'exhibition', reason: 'extra-time', winner: team, penaltyScore: null });
    expect(finished.result?.score).toEqual(team === 0 ? [2, 1] : [1, 2]);
    expect(finished.penalties).toBeNull();
  });

  it.each([0, 1] as const)('finishes a first-to-one traditional match for Team %s with the named profile', (team) => {
    const scored = advanceMatch(goalBound(traditional({ targetGoals: 1 }), team), IDLE, FIXED_STEP_SECONDS);
    const result = advanceMatch(scored, IDLE, GOAL_RESTART_SECONDS);
    expect(result.phase).toBe('finished');
    expect(result.result).toMatchObject({ profile: 'traditional', winner: team, reason: 'target' });
    expect(result.result?.score[team]).toBe(1);
    expect(result.penalties).toBeNull();
  });

  it('allows a level traditional timed match to draw and never imposes exhibition tie-breaks', () => {
    const initial = traditional({ ending: 'time', durationSeconds: 2 });
    initial.periodSeconds = 1.99;
    const finished = advanceMatch(initial, IDLE, FIXED_STEP_SECONDS);
    expect(finished.result).toMatchObject({ profile: 'traditional', outcome: 'draw', winner: null, reason: 'agreed-time', score: [0, 0] });
    expect(finished.penalties).toBeNull();
    expect(startExtraTime(finished)).toMatchObject({ ok: false });
  });

  it('counts a last-instant regulation goal before deciding the winner', () => {
    const initial = goalBound(exhibition('second-half', SECOND_HALF_SECONDS - 0.01), 0);
    const scored = advanceMatch(initial, IDLE, FIXED_STEP_SECONDS);
    expect(scored.phase).toBe('goal');
    expect(scored.score).toEqual([1, 0]);
    const restarted = advanceMatch(scored, IDLE, GOAL_RESTART_SECONDS);
    const finished = advanceMatch(restarted, IDLE, FIXED_STEP_SECONDS);
    expect(finished.result).toMatchObject({ profile: 'exhibition', winner: 0, reason: 'regulation', score: [1, 0] });
  });
});

describe('Strict final Genna QA — complete exhibition clock and penalties', () => {
  it('runs 30 + 10 + 30 tied minutes, offers and plays 20 extra minutes, then alternates exactly six penalties', () => {
    let state = exhibition('first-half', FIRST_HALF_SECONDS - 0.01, [1, 1]);
    state = advanceMatch(state, IDLE, FIXED_STEP_SECONDS);
    expect(state.phase).toBe('halftime');
    expect(state.periodSeconds).toBe(FIRST_HALF_SECONDS);
    expect(getClockView(state).value).toBe('10:00');

    state = advanceMatch(state, IDLE, HALFTIME_SECONDS / 60);
    expect(state.phase).toBe('playing');
    expect(state.period).toBe('second-half');
    expect(state.periodSeconds).toBe(0);
    expect(state.ball.position).toEqual({ x: 45, y: 22.5 });

    state.periodSeconds = SECOND_HALF_SECONDS - 0.01;
    state = advanceMatch(state, IDLE, FIXED_STEP_SECONDS);
    expect(state.phase).toBe('extra-time-offer');
    expect(getClockView(state).value).toBe('60:00');
    expect(advanceMatch(state, IDLE, 100)).toBe(state);

    state = ok(startExtraTime(state));
    expect(state.period).toBe('extra-time');
    expect(state.periodSeconds).toBe(0);
    state.periodSeconds = EXTRA_TIME_SECONDS - 0.01;
    state = advanceMatch(state, IDLE, FIXED_STEP_SECONDS);
    expect(state.phase).toBe('penalties');
    expect(state.penalties).toEqual({ attempts: [], score: [0, 0], currentTeam: 0 });

    for (let index = 0; index < 6; index += 1) {
      expect(state.penalties?.currentTeam).toBe(index % 2 === 0 ? 0 : 1);
      state = ok(takePenalty(state, state.penalties?.currentTeam === 0 ? 'left' : undefined));
      expect(state.penalties?.attempts).toHaveLength(index + 1);
    }
    expect(state.phase).toBe('finished');
    expect(state.penalties?.attempts.filter((attempt) => attempt.team === 0)).toHaveLength(3);
    expect(state.penalties?.attempts.filter((attempt) => attempt.team === 1)).toHaveLength(3);
    expect(state.result).toMatchObject({ profile: 'exhibition', reason: 'penalties', score: [1, 1] });
    expect(state.result?.penaltyScore).toEqual(state.penalties?.score);
    expect(takePenalty(state, 'left')).toMatchObject({ ok: false });
  });

  it('finishes a non-tied regulation without extra time and an extra-time lead without penalties', () => {
    const regulation = advanceMatch(exhibition('second-half', SECOND_HALF_SECONDS - 0.01, [2, 1]), IDLE, FIXED_STEP_SECONDS);
    expect(regulation.result).toMatchObject({ reason: 'regulation', winner: 0, penaltyScore: null });
    expect(regulation.phase).toBe('finished');

    const tied = exhibition('second-half', SECOND_HALF_SECONDS, [2, 2]);
    tied.phase = 'extra-time-offer';
    const extra = ok(startExtraTime(tied));
    extra.score = [2, 3];
    extra.periodSeconds = EXTRA_TIME_SECONDS - 0.01;
    const finished = advanceMatch(extra, IDLE, FIXED_STEP_SECONDS);
    expect(finished.result).toMatchObject({ reason: 'extra-time', winner: 1, score: [2, 3], penaltyScore: null });
    expect(finished.penalties).toBeNull();
  });

  it('records a genuinely level six-shot tally as a draw instead of inventing sudden death', () => {
    let state = shootout([2, 2], 3);
    for (let index = 0; index < 6; index += 1) {
      state = ok(takePenalty(state, state.penalties?.currentTeam === 0 ? 'left' : undefined));
    }
    expect(state.penalties?.score).toEqual([2, 2]);
    expect(state.result).toMatchObject({ profile: 'exhibition', outcome: 'draw', winner: null, reason: 'penalties-draw', score: [2, 2], penaltyScore: [2, 2] });
  });

  it('rejects early, duplicate, wrong-profile, non-tied, malformed and paused transitions atomically', () => {
    expect(startExtraTime(traditional())).toMatchObject({ ok: false });
    expect(startExtraTime(exhibition('second-half', 100))).toMatchObject({ ok: false });
    const nonTied = exhibition('second-half', SECOND_HALF_SECONDS, [1, 0]);
    nonTied.phase = 'extra-time-offer';
    expect(startExtraTime(nonTied)).toMatchObject({ ok: false });

    const initial = shootout();
    const snapshot = structuredClone(initial);
    expect(takePenalty(initial)).toMatchObject({ ok: false });
    expect(takePenalty(initial, 'high' as 'left')).toMatchObject({ ok: false });
    expect(takePenalty(setPaused(initial, true), 'left')).toMatchObject({ ok: false });
    expect(takePenalty(traditional(), 'left')).toMatchObject({ ok: false });
    expect(initial).toEqual(snapshot);

    const offered = exhibition('second-half', SECOND_HALF_SECONDS);
    offered.phase = 'extra-time-offer';
    const extra = ok(startExtraTime(offered));
    expect(startExtraTime(extra)).toMatchObject({ ok: false });
  });
});

describe('Strict final Genna QA — controls, invalid input, determinism and boundaries', () => {
  it('rejects out-of-reach strikes and passes, while making each legal action distinct', () => {
    const initial = traditional();
    const strike = advanceMatch(initial, command({ strike: true }), FIXED_STEP_SECONDS);
    const pass = advanceMatch(initial, command({ pass: true }), FIXED_STEP_SECONDS);
    expect(strike.ball.lastTouch).toBe(0);
    expect(pass.ball.lastTouch).toBe(0);
    expect(Math.hypot(strike.ball.velocity.x, strike.ball.velocity.y)).toBeGreaterThan(Math.hypot(pass.ball.velocity.x, pass.ball.velocity.y));
    expect(strike.controlMessage).toMatch(/strikes/i);
    expect(pass.controlMessage).toMatch(/Pass to/i);

    const distant = traditional();
    selected(distant).position = { x: 1, y: 1 };
    const before = structuredClone(distant.ball);
    const rejected = advanceMatch(distant, command({ strike: true, pass: true }), FIXED_STEP_SECONDS);
    expect(rejected.ball.position).toEqual(before.position);
    expect(rejected.controlMessage).toMatch(/within curved-stick reach/i);
  });

  it('normalizes movement, slows shielding, clamps edges and switches only to a teammate', () => {
    const initial = traditional({ targetGoals: 999 });
    const normal = advanceMatch(initial, command({ move: { x: 10, y: 0 } }), 0.5);
    const shielded = advanceMatch(initial, command({ move: { x: 10, y: 0 }, shield: true }), 0.5);
    expect(selected(normal).position.x - selected(initial).position.x).toBeCloseTo(4.1, 6);
    expect(selected(shielded).position.x - selected(initial).position.x).toBeCloseTo(2.3, 6);

    const boundedInitial = traditional({ targetGoals: 999 });
    selected(boundedInitial).position = { x: boundedInitial.config.fieldWidth - 0.7, y: 0.7 };
    const bounded = advanceMatch(boundedInitial, command({ move: { x: 1, y: -1 } }), FIXED_STEP_SECONDS);
    expect(selected(bounded).position).toEqual({ x: bounded.config.fieldWidth - 0.65, y: 0.65 });

    const switched = switchControlledPlayer(initial);
    expect(switched.controlledPlayerId).not.toBe(initial.controlledPlayerId);
    expect(selected(switched).team).toBe(0);
    expect(switchControlledPlayer({ ...initial, phase: 'captains' })).toMatchObject({ controlledPlayerId: initial.controlledPlayerId });
  });

  it('freezes playing and half-time clocks/physics while paused and keeps clock pace physics-neutral', () => {
    const initial = traditional();
    const paused = setPaused(initial, true);
    expect(advanceMatch(paused, command({ move: { x: 1, y: 0 }, strike: true }), 10)).toBe(paused);

    const half = exhibition('first-half', FIRST_HALF_SECONDS);
    half.phase = 'halftime';
    const pausedHalf = setPaused(half, true);
    expect(advanceMatch(pausedHalf, IDLE, 100)).toBe(pausedHalf);
    expect(pausedHalf.breakSeconds).toBe(0);

    const real = advanceMatch(initial, command({ move: { x: 1, y: 0 } }), FIXED_STEP_SECONDS);
    const fast = advanceMatch(setClockRate(initial, 60), command({ move: { x: 1, y: 0 } }), FIXED_STEP_SECONDS);
    expect(real.periodSeconds).toBeCloseTo(FIXED_STEP_SECONDS, 8);
    expect(fast.periodSeconds).toBeCloseTo(1, 8);
    expect(fast.players).toEqual(real.players);
    expect(fast.ball.position).toEqual(real.ball.position);
  });

  it('rejects malformed configurations and unsupported clock rates', () => {
    expect(() => createMatch(traditionalConfig({ teamSize: 1 }))).toThrow(/at least two/i);
    expect(() => createMatch(traditionalConfig({ targetGoals: 0 }))).toThrow(/positive whole/i);
    expect(() => createMatch(traditionalConfig({ durationSeconds: 0 }))).toThrow(/duration must be positive/i);
    expect(() => createMatch(exhibitionConfig(), 30 as 1)).toThrow(/1×, 12× or 60×/i);
    const wrong = exhibitionConfig();
    Reflect.set(wrong, 'fieldHeight', 50);
    expect(() => createMatch(wrong)).toThrow(/90 × 45/);
  });

  it('is immutable, deterministic and independent of render-frame partitioning', () => {
    const initial = traditional({ seed: 8128 });
    const snapshot = structuredClone(initial);
    const input = command({ move: { x: 0.7, y: -0.3 }, shield: true, strike: true });
    const one = advanceMatch(initial, input, 0.47);
    const two = advanceMatch(initial, input, 0.47);
    expect(one).toEqual(two);
    expect(initial).toEqual(snapshot);

    let chunked = initial;
    let remaining = 0.47;
    const pieces = [0.003, 0.021, 0.008, 0.034, 0.013];
    let index = 0;
    while (remaining > 1e-10) {
      const elapsed = Math.min(remaining, pieces[index % pieces.length] ?? remaining);
      chunked = advanceMatch(chunked, input, elapsed);
      remaining -= elapsed;
      index += 1;
    }
    expect(chunked.players).toEqual(one.players);
    expect(chunked.ball).toEqual(one.ball);
    expect(chunked.periodSeconds).toBeCloseTo(one.periodSeconds, 10);
  });

  it('preserves finite bounded state, monotonic integer scores and event identity across randomized play', () => {
    for (const seed of [1, 7, 41, 313, 9001, 0x6a11a]) {
      let random = seed >>> 0;
      const nextRandom = () => {
        random = (Math.imul(random, 1664525) + 1013904223) >>> 0;
        return random / 0x1_0000_0000;
      };
      const initial = traditional({ seed, targetGoals: 999, teamSize: 5 + (seed % 3) * 2 });
      initial.phaseSeconds = 2;
      let state = initial;
      let goals = 0;
      let nextEvent = state.nextEventId;
      for (let frame = 0; frame < 360; frame += 1) {
        state = advanceMatch(state, command({
          move: { x: nextRandom() * 2 - 1, y: nextRandom() * 2 - 1 },
          strike: nextRandom() < 0.025,
          pass: nextRandom() < 0.02,
          shield: nextRandom() < 0.08,
        }), FIXED_STEP_SECONDS);
        const currentGoals = state.score[0] + state.score[1];
        expect(currentGoals - goals).toBeGreaterThanOrEqual(0);
        expect(currentGoals - goals).toBeLessThanOrEqual(1);
        goals = currentGoals;
        expect(Number.isInteger(state.score[0]) && Number.isInteger(state.score[1])).toBe(true);
        expect(Number.isFinite(state.ball.position.x) && Number.isFinite(state.ball.position.y)).toBe(true);
        for (const player of state.players) {
          expect(Number.isFinite(player.position.x) && Number.isFinite(player.position.y)).toBe(true);
          expect(player.position.x).toBeGreaterThanOrEqual(0.65);
          expect(player.position.x).toBeLessThanOrEqual(state.config.fieldWidth - 0.65);
          expect(player.position.y).toBeGreaterThanOrEqual(0.65);
          expect(player.position.y).toBeLessThanOrEqual(state.config.fieldHeight - 0.65);
        }
        expect(state.nextEventId).toBeGreaterThanOrEqual(nextEvent);
        nextEvent = state.nextEventId;
        state.events.forEach((event, eventIndex) => {
          expect(event.id).toBeLessThan(state.nextEventId);
          if (eventIndex > 0) expect(event.id).toBeGreaterThan(state.events[eventIndex - 1]?.id ?? -1);
        });
      }
    }
  });
});
