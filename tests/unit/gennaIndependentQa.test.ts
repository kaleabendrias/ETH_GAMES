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
  PASS_SPEED,
  PLAYER_SPEED,
  SECOND_HALF_SECONDS,
  SHIELD_SPEED,
  STRIKE_SPEED,
} from '../../src/games/genna/constants';
import type {
  GennaState,
  MatchPeriod,
  PlayerInput,
  Score,
  Team,
  TransitionResult,
} from '../../src/games/genna/types';

const IDLE: PlayerInput = {
  move: { x: 0, y: 0 },
  strike: false,
  pass: false,
  shield: false,
};

function commands(overrides: Partial<PlayerInput> = {}): PlayerInput {
  return { ...IDLE, ...overrides, move: overrides.move ?? { x: 0, y: 0 } };
}

function traditionalPlaying(options: TraditionalMatchOptions = {}): GennaState {
  const state = createTraditionalMatch({ clockRate: 1, targetGoals: 3, ...options });
  state.phase = 'playing';
  state.phaseSeconds = 0;
  state.players.forEach((player) => { player.stickCooldown = 0; });
  return state;
}

function exhibitionPlaying(seed = 0x6a11b): GennaState {
  const state = createExhibitionMatch({ clockRate: 1, seed });
  state.players.forEach((player) => { player.stickCooldown = 0; });
  return state;
}

function atExhibitionPeriod(
  period: Extract<MatchPeriod, 'first-half' | 'second-half' | 'extra-time'>,
  seconds: number,
  score: Score = [0, 0],
): GennaState {
  const state = exhibitionPlaying();
  state.period = period;
  state.periodSeconds = seconds;
  state.score = [...score];
  if (period !== 'first-half') state.breakSeconds = HALFTIME_SECONDS;
  return state;
}

function nearGoal(state: GennaState, scoringTeam: Team, goalOffset = 0): GennaState {
  state.ball.position = {
    x: scoringTeam === 0 ? state.config.fieldWidth - 0.2 : 0.2,
    y: state.config.fieldHeight / 2 + goalOffset,
  };
  state.ball.velocity = { x: scoringTeam === 0 ? 30 : -30, y: 0 };
  state.ball.lastTouch = scoringTeam;
  return state;
}

function selected(state: GennaState) {
  const player = state.players.find((candidate) => candidate.id === state.controlledPlayerId);
  if (player === undefined) throw new Error('Controlled player is absent');
  return player;
}

function succeeded(result: TransitionResult): GennaState {
  if (!result.ok) throw new Error(`Expected valid transition: ${result.error}`);
  return result.state;
}

function shoot(state: GennaState, aim?: 'left' | 'centre' | 'right'): GennaState {
  return succeeded(takePenalty(state, aim));
}

describe('Independent Genna QA: opening, controls and deterministic physics', () => {
  it('holds the traditional clock and controls for the full stick tap, then starts at the centre', () => {
    const initial = createTraditionalMatch({ clockRate: 60 });
    expect(initial.phase).toBe('captains');
    expect(initial.ball).toMatchObject({ position: { x: 36, y: 18 }, velocity: { x: 0, y: 0 } });
    expect(initial.players).toHaveLength(14);

    const almost = advanceMatch(initial, IDLE, CAPTAIN_RITUAL_SECONDS - FIXED_STEP_SECONDS);
    expect(almost.phase).toBe('captains');
    expect(almost.periodSeconds).toBe(0);
    const started = advanceMatch(almost, IDLE, FIXED_STEP_SECONDS);
    expect(started.phase).toBe('playing');
    expect(started.periodSeconds).toBe(0);
    expect(started.ball.position).toEqual({ x: 36, y: 18 });
    expect(started.events.filter((event) => event.kind === 'restart')).toHaveLength(1);
  });

  it('keeps exhibition setup at 10 v 10 on 90 × 45 with a centre ball and no traditional profile blending', () => {
    const state = createExhibitionMatch();
    expect(state.config).toMatchObject({ profile: 'exhibition', teamSize: 10, fieldWidth: 90, fieldHeight: 45 });
    expect(state.players).toHaveLength(20);
    expect(state.players.filter((player) => player.team === 0)).toHaveLength(10);
    expect(state.players.filter((player) => player.team === 1)).toHaveLength(10);
    expect(state.phase).toBe('playing');
    expect(state.period).toBe('first-half');
    expect(state.ball.position).toEqual({ x: 45, y: 22.5 });
    expect(state.events.some((event) => event.kind === 'ritual')).toBe(false);
  });

  it('normalizes held movement, distinguishes shield speed and clamps every field edge', () => {
    const initial = traditionalPlaying({ targetGoals: 999 });
    const normal = advanceMatch(initial, commands({ move: { x: 9, y: 0 } }), 0.5);
    const shielded = advanceMatch(initial, commands({ move: { x: 9, y: 0 }, shield: true }), 0.5);
    expect(selected(normal).position.x - selected(initial).position.x).toBeCloseTo(PLAYER_SPEED * 0.5, 6);
    expect(selected(shielded).position.x - selected(initial).position.x).toBeCloseTo(SHIELD_SPEED * 0.5, 6);

    const diagonal = advanceMatch(initial, commands({ move: { x: 9, y: -9 } }), 0.5);
    expect(selected(diagonal).position.x - selected(initial).position.x).toBeCloseTo(PLAYER_SPEED * 0.5 / Math.SQRT2, 6);
    expect(selected(diagonal).position.y - selected(initial).position.y).toBeCloseTo(-PLAYER_SPEED * 0.5 / Math.SQRT2, 6);

    // QA-T01: do not infer clamping from 15 seconds of unrestricted live play:
    // legitimate goals and centre resets reposition the controlled captain.
    // Isolate each held direction for one fixed step at its boundary instead.
    const width = initial.config.fieldWidth;
    const height = initial.config.fieldHeight;
    const edgeCases = [
      { start: { x: 0.7, y: height / 2 }, move: { x: -1, y: 0 }, expected: { x: 0.65, y: height / 2 } },
      { start: { x: width - 0.7, y: height / 2 }, move: { x: 1, y: 0 }, expected: { x: width - 0.65, y: height / 2 } },
      { start: { x: width / 2, y: 0.7 }, move: { x: 0, y: -1 }, expected: { x: width / 2, y: 0.65 } },
      { start: { x: width / 2, y: height - 0.7 }, move: { x: 0, y: 1 }, expected: { x: width / 2, y: height - 0.65 } },
      { start: { x: width - 0.7, y: 0.7 }, move: { x: 1, y: -1 }, expected: { x: width - 0.65, y: 0.65 } },
      { start: { x: 0.7, y: height - 0.7 }, move: { x: -1, y: 1 }, expected: { x: 0.65, y: height - 0.65 } },
    ];
    for (const edgeCase of edgeCases) {
      const boundedInitial = traditionalPlaying({ targetGoals: 999 });
      selected(boundedInitial).position = edgeCase.start;
      const bounded = advanceMatch(boundedInitial, commands({ move: edgeCase.move }), FIXED_STEP_SECONDS);
      expect(selected(bounded).position).toEqual(edgeCase.expected);
    }
  });

  it('performs distinct strikes and passes only in stick reach and gives pass priority to simultaneous actions', () => {
    const initial = traditionalPlaying();
    const struck = advanceMatch(initial, commands({ strike: true }), FIXED_STEP_SECONDS);
    expect(struck.ball.lastTouch).toBe(0);
    expect(Math.hypot(struck.ball.velocity.x, struck.ball.velocity.y)).toBeCloseTo(STRIKE_SPEED * Math.exp(-0.42 / 60), 6);

    const passed = advanceMatch(initial, commands({ pass: true }), FIXED_STEP_SECONDS);
    expect(passed.ball.lastTouch).toBe(0);
    expect(Math.hypot(passed.ball.velocity.x, passed.ball.velocity.y)).toBeCloseTo(PASS_SPEED * Math.exp(-0.42 / 60), 6);
    expect(passed.controlMessage).toMatch(/Pass to Team 1 player/);

    const both = advanceMatch(initial, commands({ pass: true, strike: true }), FIXED_STEP_SECONDS);
    expect(Math.hypot(both.ball.velocity.x, both.ball.velocity.y)).toBeCloseTo(PASS_SPEED * Math.exp(-0.42 / 60), 6);

    const distant = traditionalPlaying();
    selected(distant).position = { x: 2, y: 2 };
    const rejected = advanceMatch(distant, commands({ strike: true, pass: true }), FIXED_STEP_SECONDS);
    expect(rejected.ball.position).toEqual(distant.ball.position);
    expect(rejected.controlMessage).toMatch(/within curved-stick reach/);
  });

  it('applies a queued action only on the first fixed step of a large render frame', () => {
    const initial = traditionalPlaying();
    const next = advanceMatch(initial, commands({ strike: true }), 0.1);
    // The strike is applied after the first step's cooldown decrement; only the
    // remaining five steps may reduce it. Reapplying input would reset it.
    expect(selected(next).stickCooldown).toBeCloseTo(0.38 - 5 * FIXED_STEP_SECONDS, 6);
  });

  it('moves and strikes with the opposing AI after the disclosed centre reaction window', () => {
    const initial = exhibitionPlaying();
    initial.phaseSeconds = 2;
    initial.ball.position = { x: 48.8, y: 22.5 };
    initial.ball.velocity = { x: 0, y: 0 };
    const captain = initial.players.find((player) => player.team === 1 && player.index === 0);
    expect(captain).toBeDefined();
    const next = advanceMatch(initial, IDLE, FIXED_STEP_SECONDS);
    expect(next.ball.lastTouch).toBe(1);
    expect(next.ball.velocity.x).toBeLessThan(0);
    expect(next.ball.position.x).toBeLessThan(48.8);
  });

  it('is immutable and repeatable under identical seeded inputs', () => {
    const initial = traditionalPlaying({ seed: 91827 });
    const snapshot = structuredClone(initial);
    const input = commands({ move: { x: 0.8, y: -0.4 }, shield: true, strike: true });
    const first = advanceMatch(initial, input, 0.4);
    const second = advanceMatch(initial, input, 0.4);
    expect(first).toEqual(second);
    expect(initial).toEqual(snapshot);
    expect(first).not.toBe(initial);
  });

  it('produces the same fixed-step simulation for uneven render-frame partitions', () => {
    const initial = traditionalPlaying({ seed: 723 });
    const input = commands({ move: { x: 0.7, y: 0.3 } });
    const single = advanceMatch(initial, input, 0.47);
    let partitioned = initial;
    let remaining = 0.47;
    let index = 0;
    const sizes = [0.003, 0.021, 0.008, 0.034, 0.013];
    while (remaining > 1e-10) {
      const elapsed = Math.min(remaining, sizes[index % sizes.length] ?? remaining);
      partitioned = advanceMatch(partitioned, input, elapsed);
      remaining -= elapsed;
      index += 1;
    }
    expect(partitioned.players).toEqual(single.players);
    expect(partitioned.ball).toEqual(single.ball);
    expect(partitioned.periodSeconds).toBeCloseTo(single.periodSeconds, 10);
    expect(partitioned.simulationAccumulator).toBeCloseTo(single.simulationAccumulator, 10);
  });

  it('rejects malformed configurations and unsupported clocks without starting a match', () => {
    expect(() => createMatch(traditionalConfig({ teamSize: 1 }))).toThrow(/at least two/);
    expect(() => createMatch(traditionalConfig({ targetGoals: 0 }))).toThrow(/positive whole/);
    expect(() => createMatch(exhibitionConfig(), 2 as 1)).toThrow(/1×, 12× or 60×/);
    const malformed = exhibitionConfig();
    Reflect.set(malformed, 'fieldHeight', 50);
    expect(() => createMatch(malformed)).toThrow(/90 × 45/);
  });
});

describe('Independent Genna QA: goals, restarts and endings', () => {
  it.each([0, 1] as const)('awards Team %s exactly one goal and restores centre/team halves', (team) => {
    const initial = nearGoal(traditionalPlaying(), team);
    const scored = advanceMatch(initial, IDLE, FIXED_STEP_SECONDS);
    expect(scored.phase).toBe('goal');
    expect(scored.score[team]).toBe(1);
    expect(scored.score[team === 0 ? 1 : 0]).toBe(0);
    expect(scored.events.filter((event) => event.kind === 'goal')).toHaveLength(1);

    const restarted = advanceMatch(scored, commands({ strike: true, pass: true }), GOAL_RESTART_SECONDS);
    expect(restarted.phase).toBe('playing');
    expect(restarted.score).toEqual(scored.score);
    expect(restarted.events.filter((event) => event.kind === 'goal')).toHaveLength(1);
    expect(restarted.ball.position).toEqual({ x: 36, y: 18 });
    expect(restarted.restartTeam).toBe(team === 0 ? 1 : 0);
    expect(restarted.players.filter((player) => player.team === 0).every((player) => player.position.x < 36)).toBe(true);
    expect(restarted.players.filter((player) => player.team === 1).every((player) => player.position.x > 36)).toBe(true);
  });

  it('includes both marker edges and rejects crossings just outside them in both directions', () => {
    for (const team of [0, 1] as const) {
      for (const offset of [-6, 6]) {
        const scored = advanceMatch(nearGoal(traditionalPlaying(), team, offset), IDLE, FIXED_STEP_SECONDS);
        expect(scored.score[team]).toBe(1);
        expect(scored.phase).toBe('goal');
      }
      for (const offset of [-6.001, 6.001]) {
        const missed = advanceMatch(nearGoal(traditionalPlaying(), team, offset), IDLE, FIXED_STEP_SECONDS);
        expect(missed.score).toEqual([0, 0]);
        expect(missed.phase).toBe('playing');
        expect(Math.sign(missed.ball.velocity.x)).toBe(team === 0 ? -1 : 1);
      }
    }
  });

  it('uses the interpolated crossing height for a fast diagonal shot', () => {
    const initial = traditionalPlaying();
    initial.ball.position = { x: 71, y: 12.1 };
    initial.ball.velocity = { x: 120, y: 1200 };
    initial.ball.lastTouch = 0;
    const scored = advanceMatch(initial, IDLE, FIXED_STEP_SECONDS);
    expect(scored.phase).toBe('goal');
    expect(scored.score).toEqual([1, 0]);
    expect(scored.ball.position.x).toBe(72);
    expect(scored.ball.position.y).toBeCloseTo(22.1, 8);
  });

  it.each([0, 1] as const)('REGRESSION: collision-assisted goal-line crossing scores for Team %s instead of being lost', (team) => {
    const initial = traditionalPlaying();
    const right = team === 0;
    const width = initial.config.fieldWidth;
    const centreY = initial.config.fieldHeight / 2;
    selected(initial).position = { x: right ? width - 0.65 : 0.65, y: centreY };
    initial.ball.position = { x: right ? width - 0.2 : 0.2, y: centreY };
    initial.ball.velocity = { x: right ? 10 : -10, y: 0 };
    initial.ball.lastTouch = team;

    const collisionStep = advanceMatch(initial, IDLE, FIXED_STEP_SECONDS);
    expect(collisionStep.score[team]).toBe(1);
    expect(collisionStep.phase).toBe('goal');
    expect(collisionStep.events.filter((event) => event.kind === 'goal')).toHaveLength(1);
    const nextStep = advanceMatch(collisionStep, IDLE, FIXED_STEP_SECONDS);
    expect(nextStep.score[team]).toBe(1);
  });

  it.each([0, 1] as const)('ends a first-to-one traditional match for Team %s with the named result', (team) => {
    const scored = advanceMatch(nearGoal(traditionalPlaying({ targetGoals: 1 }), team), IDLE, FIXED_STEP_SECONDS);
    const finished = advanceMatch(scored, IDLE, GOAL_RESTART_SECONDS);
    expect(finished.phase).toBe('finished');
    expect(finished.result).toMatchObject({
      profile: 'traditional', winner: team, reason: 'target', penaltyScore: null,
    });
    expect(finished.result?.score[team]).toBe(1);
  });

  it('allows timed traditional draws and either winner without imposing a tie-break', () => {
    const cases: Array<{ score: Score; winner: Team | null; outcome: 'win' | 'draw' }> = [
      { score: [0, 0], winner: null, outcome: 'draw' },
      { score: [2, 1], winner: 0, outcome: 'win' },
      { score: [1, 2], winner: 1, outcome: 'win' },
    ];
    for (const testCase of cases) {
      const state = traditionalPlaying({ ending: 'time', durationSeconds: 1 });
      state.score = [...testCase.score];
      state.periodSeconds = 0.99;
      const finished = advanceMatch(state, IDLE, FIXED_STEP_SECONDS);
      expect(finished.result).toMatchObject({
        profile: 'traditional', reason: 'agreed-time', winner: testCase.winner, outcome: testCase.outcome,
      });
      expect(finished.penalties).toBeNull();
    }
  });

  it('counts a first-half boundary goal before entering the complete half-time interval', () => {
    const initial = nearGoal(atExhibitionPeriod('first-half', FIRST_HALF_SECONDS - 0.01), 0);
    initial.clockRate = 60;
    const scored = advanceMatch(initial, IDLE, FIXED_STEP_SECONDS);
    expect(scored.phase).toBe('goal');
    expect(scored.periodSeconds).toBe(FIRST_HALF_SECONDS - 0.01);
    const restarted = advanceMatch(scored, IDLE, GOAL_RESTART_SECONDS);
    const halftime = advanceMatch(restarted, IDLE, FIXED_STEP_SECONDS);
    expect(halftime.phase).toBe('halftime');
    expect(halftime.score).toEqual([1, 0]);
    expect(halftime.periodSeconds).toBe(FIRST_HALF_SECONDS);
  });

  it.each([0, 1] as const)('counts a regulation-boundary goal for Team %s before deciding regulation', (team) => {
    const initial = nearGoal(atExhibitionPeriod('second-half', SECOND_HALF_SECONDS - 0.01), team);
    initial.clockRate = 60;
    const scored = advanceMatch(initial, IDLE, FIXED_STEP_SECONDS);
    expect(scored.phase).toBe('goal');
    const restarted = advanceMatch(scored, IDLE, GOAL_RESTART_SECONDS);
    const finished = advanceMatch(restarted, IDLE, FIXED_STEP_SECONDS);
    expect(finished.phase).toBe('finished');
    expect(finished.result).toMatchObject({ profile: 'exhibition', reason: 'regulation', winner: team });
    expect(finished.result?.score[team]).toBe(1);
    expect(finished.penalties).toBeNull();
  });

  it('counts an extra-time boundary goal and finishes without opening penalties', () => {
    const initial = nearGoal(atExhibitionPeriod('extra-time', EXTRA_TIME_SECONDS - 0.01, [1, 1]), 1);
    initial.clockRate = 60;
    const scored = advanceMatch(initial, IDLE, FIXED_STEP_SECONDS);
    const restarted = advanceMatch(scored, IDLE, GOAL_RESTART_SECONDS);
    const finished = advanceMatch(restarted, IDLE, FIXED_STEP_SECONDS);
    expect(finished.result).toMatchObject({ reason: 'extra-time', winner: 1, score: [1, 2], penaltyScore: null });
    expect(finished.phase).toBe('finished');
  });
});

describe('Independent Genna QA: complete exhibition and invalid transitions', () => {
  it('runs 30 + 10 + 30 minutes, offers 20 tied extra minutes and finishes a six-shot shootout', () => {
    let state = createExhibitionMatch({ clockRate: 60 });
    state.periodSeconds = FIRST_HALF_SECONDS - 0.01;
    state = advanceMatch(state, IDLE, FIXED_STEP_SECONDS);
    expect(state.phase).toBe('halftime');
    expect(getClockView(state).value).toBe('10:00');

    state = advanceMatch(state, IDLE, HALFTIME_SECONDS / 60);
    expect(state.phase).toBe('playing');
    expect(state.period).toBe('second-half');
    expect(state.ball.position).toEqual({ x: 45, y: 22.5 });

    state.periodSeconds = SECOND_HALF_SECONDS - 0.01;
    state = advanceMatch(state, IDLE, FIXED_STEP_SECONDS);
    expect(state.phase).toBe('extra-time-offer');
    expect(getClockView(state).value).toBe('60:00');
    expect(advanceMatch(state, IDLE, 100)).toBe(state);

    state = succeeded(startExtraTime(state));
    expect(state.period).toBe('extra-time');
    expect(state.periodSeconds).toBe(0);
    state.periodSeconds = EXTRA_TIME_SECONDS - 0.01;
    state = advanceMatch(state, IDLE, FIXED_STEP_SECONDS);
    expect(state.phase).toBe('penalties');
    expect(state.penalties).toEqual({ attempts: [], score: [0, 0], currentTeam: 0 });

    for (let shotIndex = 0; shotIndex < 6; shotIndex += 1) {
      expect(state.penalties?.currentTeam).toBe(shotIndex % 2 === 0 ? 0 : 1);
      state = shoot(state, state.penalties?.currentTeam === 0 ? 'left' : undefined);
      expect(state.penalties?.attempts).toHaveLength(shotIndex + 1);
      if (shotIndex < 5) expect(state.phase).toBe('penalties');
    }
    expect(state.phase).toBe('finished');
    expect(state.penalties?.attempts.filter((attempt) => attempt.team === 0)).toHaveLength(3);
    expect(state.penalties?.attempts.filter((attempt) => attempt.team === 1)).toHaveLength(3);
    expect(state.result).toMatchObject({
      profile: 'exhibition', reason: 'penalties', winner: 1, score: [0, 0], penaltyScore: [1, 3],
    });
    expect(takePenalty(state, 'left')).toMatchObject({ ok: false });
  });

  it('honestly records a still-level six-shot outcome as a draw, not an invented sudden-death win', () => {
    let state = exhibitionPlaying();
    state.phase = 'penalties';
    state.period = 'penalties';
    state.periodSeconds = EXTRA_TIME_SECONDS;
    state.penalties = { attempts: [], score: [0, 0], currentTeam: 0 };
    for (let index = 0; index < 6; index += 1) {
      state = shoot(state, state.penalties?.currentTeam === 0 ? 'right' : undefined);
    }
    expect(state.penalties?.score).toEqual([3, 3]);
    expect(state.result).toMatchObject({
      profile: 'exhibition', outcome: 'draw', winner: null, reason: 'penalties-draw', penaltyScore: [3, 3],
    });
    expect(state.controlMessage).toMatch(/draw/i);
  });

  it('finishes non-tied regulation directly and rejects early, duplicate, wrong-profile and non-tied extra time', () => {
    const regulation = atExhibitionPeriod('second-half', SECOND_HALF_SECONDS - 0.01, [2, 1]);
    regulation.clockRate = 60;
    const finished = advanceMatch(regulation, IDLE, FIXED_STEP_SECONDS);
    expect(finished.result).toMatchObject({ reason: 'regulation', winner: 0 });
    expect(startExtraTime(finished)).toMatchObject({ ok: false });
    expect(startExtraTime(traditionalPlaying())).toMatchObject({ ok: false });
    expect(startExtraTime(atExhibitionPeriod('second-half', 100))).toMatchObject({ ok: false });

    const tied = atExhibitionPeriod('second-half', SECOND_HALF_SECONDS, [2, 2]);
    tied.phase = 'extra-time-offer';
    const extra = succeeded(startExtraTime(tied));
    expect(startExtraTime(extra)).toMatchObject({ ok: false });
    const nonTied = { ...tied, score: [2, 1] as Score };
    expect(startExtraTime(nonTied)).toMatchObject({ ok: false, error: expect.stringMatching(/winner/i) });
  });

  it('rejects malformed and out-of-phase penalty actions atomically', () => {
    const state = exhibitionPlaying();
    state.phase = 'penalties';
    state.period = 'penalties';
    state.penalties = { attempts: [], score: [0, 0], currentTeam: 0 };
    const snapshot = structuredClone(state);
    expect(takePenalty(state)).toMatchObject({ ok: false });
    expect(takePenalty(state, 'high' as 'left')).toMatchObject({ ok: false });
    expect(takePenalty(setPaused(state, true), 'left')).toMatchObject({ ok: false });
    expect(takePenalty(traditionalPlaying(), 'left')).toMatchObject({ ok: false });
    expect(state).toEqual(snapshot);
  });

  it('freezes physics and every timed phase while paused and leaves clock pace physics-neutral', () => {
    const initial = traditionalPlaying();
    const paused = setPaused(initial, true);
    expect(advanceMatch(paused, commands({ move: { x: 1, y: 0 }, strike: true }), 5)).toBe(paused);

    const real = advanceMatch(initial, commands({ move: { x: 1, y: 0 } }), FIXED_STEP_SECONDS);
    const fastInitial = setClockRate(initial, 60);
    const fast = advanceMatch(fastInitial, commands({ move: { x: 1, y: 0 } }), FIXED_STEP_SECONDS);
    expect(fast.periodSeconds).toBeCloseTo(1, 8);
    expect(real.periodSeconds).toBeCloseTo(FIXED_STEP_SECONDS, 8);
    expect(fast.ball.position).toEqual(real.ball.position);
    expect(selected(fast).position).toEqual(selected(real).position);
  });
});

describe('Independent Genna QA: randomized state invariants', () => {
  it('preserves finite coordinates, bounds, score monotonicity and event identity across seeded live play', () => {
    for (const seed of [1, 7, 41, 313, 9001, 0x6a11a]) {
      let random = seed >>> 0;
      const nextRandom = () => {
        random = (Math.imul(random, 1664525) + 1013904223) >>> 0;
        return random / 0x1_0000_0000;
      };
      const initial = traditionalPlaying({ seed, targetGoals: 999, teamSize: 5 + (seed % 3) * 2 });
      initial.phaseSeconds = 2;
      const snapshot = structuredClone(initial);
      let state = initial;
      let priorGoals = 0;
      let priorNextEventId = initial.nextEventId;
      for (let frame = 0; frame < 600; frame += 1) {
        state = advanceMatch(state, commands({
          move: { x: nextRandom() * 2 - 1, y: nextRandom() * 2 - 1 },
          strike: nextRandom() < 0.025,
          pass: nextRandom() < 0.02,
          shield: nextRandom() < 0.08,
        }), FIXED_STEP_SECONDS);
        const goals = state.score[0] + state.score[1];
        expect(goals - priorGoals).toBeGreaterThanOrEqual(0);
        expect(goals - priorGoals).toBeLessThanOrEqual(1);
        priorGoals = goals;
        expect(Number.isInteger(state.score[0]) && Number.isInteger(state.score[1])).toBe(true);
        expect(Number.isFinite(state.ball.position.x) && Number.isFinite(state.ball.position.y)).toBe(true);
        expect(state.ball.position.x).toBeGreaterThanOrEqual(-0.5);
        expect(state.ball.position.x).toBeLessThanOrEqual(state.config.fieldWidth + 0.5);
        expect(state.ball.position.y).toBeGreaterThanOrEqual(-0.5);
        expect(state.ball.position.y).toBeLessThanOrEqual(state.config.fieldHeight + 0.5);
        for (const player of state.players) {
          expect(Number.isFinite(player.position.x) && Number.isFinite(player.position.y)).toBe(true);
          expect(player.position.x).toBeGreaterThanOrEqual(0.65);
          expect(player.position.x).toBeLessThanOrEqual(state.config.fieldWidth - 0.65);
          expect(player.position.y).toBeGreaterThanOrEqual(0.65);
          expect(player.position.y).toBeLessThanOrEqual(state.config.fieldHeight - 0.65);
        }
        expect(state.nextEventId).toBeGreaterThanOrEqual(priorNextEventId);
        priorNextEventId = state.nextEventId;
        let priorRetainedEventId = 0;
        for (const event of state.events) {
          expect(event.id).toBeGreaterThan(priorRetainedEventId);
          expect(event.id).toBeLessThan(state.nextEventId);
          priorRetainedEventId = event.id;
        }
        expect(state.phase === 'finished' ? state.result !== null : state.result === null).toBe(true);
      }
      expect(initial).toEqual(snapshot);
    }
  });
});
