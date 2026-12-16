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
  switchControlledPlayer,
  traditionalConfig,
  validateMatchConfig,
} from '../../src/games/genna/engine';
import {
  AI_KICKOFF_REACTION_SECONDS,
  CAPTAIN_RITUAL_SECONDS,
  FIXED_STEP_SECONDS,
  GOAL_RESTART_SECONDS,
  PASS_SPEED,
  PLAYER_SPEED,
  SHIELD_SPEED,
  STRIKE_SPEED,
} from '../../src/games/genna/constants';
import type { ClockRate } from '../../src/games/genna/types';
import { input, neutralInput, placeBallAtGoal, playingTraditional } from '../helpers/gennaFixtures';

function controlled(state: ReturnType<typeof playingTraditional>) {
  const player = state.players.find((candidate) => candidate.id === state.controlledPlayerId);
  if (player === undefined) throw new Error('Controlled player missing');
  return player;
}

describe('Genna deterministic arcade simulation', () => {
  it('starts traditional 7 v 7 with both captains, a ritual and a stationary centre ball', () => {
    const state = createTraditionalMatch();
    expect(state.config).toMatchObject({ profile: 'traditional', teamSize: 7, fieldWidth: 72, fieldHeight: 36 });
    expect(state.players).toHaveLength(14);
    expect(state.players.filter((player) => player.index === 0)).toHaveLength(2);
    expect(state.phase).toBe('captains');
    expect(state.ball.position).toEqual({ x: 36, y: 18 });
    expect(state.ball.velocity).toEqual({ x: 0, y: 0 });
    expect(state.events[0]).toMatchObject({ kind: 'ritual' });
    expect(state.controlMessage).toMatch(/stick-tap/i);
  });

  it('holds the match clock during the complete stick-tap, then permits the starting hit', () => {
    const initial = createTraditionalMatch({ clockRate: 60 });
    const during = advanceMatch(initial, neutralInput, CAPTAIN_RITUAL_SECONDS / 2);
    expect(during.phase).toBe('captains');
    expect(during.periodSeconds).toBe(0);
    expect(during.ball.position).toEqual({ x: 36, y: 18 });

    const started = advanceMatch(during, neutralInput, CAPTAIN_RITUAL_SECONDS / 2);
    expect(started.phase).toBe('playing');
    expect(started.periodSeconds).toBe(0);
    expect(started.ball.position).toEqual({ x: 36, y: 18 });
    expect(started.events.filter((event) => event.kind === 'restart')).toHaveLength(1);
    expect(started.controlMessage).toMatch(/starting hit/i);
  });

  it('keeps an untouched centre restart readable before releasing the digital AI', () => {
    const initial = playingTraditional();
    const snapshot = structuredClone(initial);
    const waiting = advanceMatch(initial, neutralInput, AI_KICKOFF_REACTION_SECONDS);

    expect(initial).toEqual(snapshot);
    expect(waiting.phase).toBe('playing');
    expect(waiting.ball.position).toEqual({ x: 36, y: 18 });
    expect(waiting.ball.lastTouch).toBeNull();
    for (const player of waiting.players) {
      expect(player.position).toEqual(snapshot.players.find((candidate) => candidate.id === player.id)?.position);
    }

    const released = advanceMatch(waiting, neutralInput, FIXED_STEP_SECONDS);
    expect(released.players.some((player, index) =>
      player.id !== waiting.controlledPlayerId &&
      Math.hypot(player.position.x - waiting.players[index]!.position.x, player.position.y - waiting.players[index]!.position.y) > 0
    )).toBe(true);
  });

  it('lets the human make the advertised starting hit during the AI reaction window', () => {
    const initial = playingTraditional();
    const opponent = initial.players.find((player) => player.team === 1 && player.index === 0);
    expect(opponent).toBeDefined();
    const opponentPosition = { ...opponent!.position };

    const struck = advanceMatch(initial, input({ strike: true }), FIXED_STEP_SECONDS);
    expect(struck.ball.lastTouch).toBe(0);
    expect(struck.ball.velocity.x).toBeGreaterThan(0);
    expect(struck.players.find((player) => player.id === opponent?.id)?.position).toEqual(opponentPosition);
    expect(struck.controlMessage).toMatch(/strikes the rur/i);
  });

  it('keeps exhibition setup distinct: 10 v 10, 90 × 45 m and no traditional ceremony', () => {
    const state = createExhibitionMatch();
    expect(state.config).toMatchObject({ profile: 'exhibition', teamSize: 10, fieldWidth: 90, fieldHeight: 45 });
    expect(state.players).toHaveLength(20);
    expect(state.phase).toBe('playing');
    expect(state.period).toBe('first-half');
    expect(state.events.some((event) => event.kind === 'ritual')).toBe(false);
    expect(state.ball.position).toEqual({ x: 45, y: 22.5 });
  });

  it('supports disclosed traditional team-size choices without fixing village numbers', () => {
    expect(createTraditionalMatch({ teamSize: 5 }).players).toHaveLength(10);
    expect(createTraditionalMatch({ teamSize: 7 }).players).toHaveLength(14);
    expect(createTraditionalMatch({ teamSize: 9 }).players).toHaveLength(18);
  });

  it('rejects malformed configurations and unsupported clock rates', () => {
    expect(validateMatchConfig(traditionalConfig({ teamSize: 1, targetGoals: 0 })).join(' ')).toMatch(/at least two|positive whole/);
    expect(() => createMatch(traditionalConfig({ targetGoals: 0 }))).toThrow(/positive whole number/i);
    expect(() => createMatch(exhibitionConfig(), 30 as ClockRate)).toThrow(/1×, 12× or 60×/i);
    const invalidExhibition = exhibitionConfig();
    Reflect.set(invalidExhibition, 'teamSize', 7);
    expect(validateMatchConfig(invalidExhibition)).toContain(
      'Modern exhibition requires 10 players per side and a 90 × 45 m field.',
    );
  });

  it('is immutable and repeatable for identical inputs', () => {
    const initial = playingTraditional({ seed: 42 });
    const snapshot = structuredClone(initial);
    const commands = input({ move: { x: 1, y: -0.25 }, strike: true, shield: true });
    const first = advanceMatch(initial, commands, 0.5);
    const second = advanceMatch(initial, commands, 0.5);
    expect(initial).toEqual(snapshot);
    expect(first).toEqual(second);
    expect(first).not.toBe(initial);
    expect(first.players[0]).not.toBe(initial.players[0]);
  });

  it('uses a fixed-step accumulator across different render-frame chunking', () => {
    const initial = playingTraditional({ seed: 99 });
    const commands = input({ move: { x: 0.7, y: 0.4 } });
    const single = advanceMatch(initial, commands, 0.5);
    let chunked = initial;
    for (let frame = 0; frame < 30; frame += 1) {
      chunked = advanceMatch(chunked, commands, FIXED_STEP_SECONDS);
    }
    expect(chunked).toEqual(single);
  });

  it('moves at a bounded normalized speed and clamps players to the field', () => {
    const initial = playingTraditional();
    const originalX = controlled(initial).position.x;
    const moved = advanceMatch(initial, input({ move: { x: 8, y: 0 } }), 0.5);
    expect(controlled(moved).position.x - originalX).toBeCloseTo(PLAYER_SPEED * 0.5, 5);

    let atBoundary = moved;
    for (let index = 0; index < 30; index += 1) {
      atBoundary = advanceMatch(atBoundary, input({ move: { x: 1, y: -1 } }), 0.5);
    }
    expect(controlled(atBoundary).position.x).toBeLessThanOrEqual(initial.config.fieldWidth - 0.65);
    expect(controlled(atBoundary).position.y).toBeGreaterThanOrEqual(0.65);
    expect(Number.isFinite(controlled(atBoundary).position.x)).toBe(true);
  });

  it('makes shielding functional by reducing movement speed', () => {
    const initial = playingTraditional();
    const normal = advanceMatch(initial, input({ move: { x: 1, y: 0 } }), 0.5);
    const shielded = advanceMatch(initial, input({ move: { x: 1, y: 0 }, shield: true }), 0.5);
    expect(controlled(normal).position.x - controlled(initial).position.x).toBeCloseTo(PLAYER_SPEED * 0.5, 5);
    expect(controlled(shielded).position.x - controlled(initial).position.x).toBeCloseTo(SHIELD_SPEED * 0.5, 5);
  });

  it('strikes and passes only from stick reach, with one action per queued input', () => {
    const initial = playingTraditional();
    const struck = advanceMatch(initial, input({ strike: true }), FIXED_STEP_SECONDS);
    expect(struck.ball.lastTouch).toBe(0);
    expect(Math.hypot(struck.ball.velocity.x, struck.ball.velocity.y)).toBeCloseTo(STRIKE_SPEED * Math.exp(-0.42 / 60), 5);
    expect(struck.controlMessage).toMatch(/strikes the rur/i);

    const passed = advanceMatch(initial, input({ pass: true }), FIXED_STEP_SECONDS);
    expect(Math.hypot(passed.ball.velocity.x, passed.ball.velocity.y)).toBeCloseTo(PASS_SPEED * Math.exp(-0.42 / 60), 5);
    expect(passed.controlMessage).toMatch(/Pass to Team 1 player/i);

    const distant = playingTraditional();
    controlled(distant).position = { x: 1, y: 1 };
    const rejected = advanceMatch(distant, input({ strike: true }), FIXED_STEP_SECONDS);
    expect(rejected.controlMessage).toMatch(/within curved-stick reach/i);
  });

  it('switches to a different nearby teammate and rejects switching outside active play', () => {
    const initial = playingTraditional();
    const original = initial.controlledPlayerId;
    const switched = switchControlledPlayer(initial);
    expect(switched.controlledPlayerId).not.toBe(original);
    expect(switched.players.find((player) => player.id === switched.controlledPlayerId)?.team).toBe(0);
    const captains = { ...initial, phase: 'captains' as const };
    expect(switchControlledPlayer(captains)).toBe(captains);
  });

  it('scores exactly one point for either goal direction and prevents duplicate goal transitions', () => {
    for (const team of [0, 1] as const) {
      const initial = placeBallAtGoal(playingTraditional({ targetGoals: 3 }), team);
      const scored = advanceMatch(initial, neutralInput, FIXED_STEP_SECONDS);
      expect(scored.phase).toBe('goal');
      expect(scored.score[team]).toBe(1);
      expect(scored.score[team === 0 ? 1 : 0]).toBe(0);
      expect(scored.events.filter((event) => event.kind === 'goal')).toHaveLength(1);
      const repeatedlyAdvanced = advanceMatch(scored, input({ strike: true, pass: true }), 0.5);
      expect(repeatedlyAdvanced.score).toEqual(scored.score);
      expect(repeatedlyAdvanced.events.filter((event) => event.kind === 'goal')).toHaveLength(1);
    }
  });

  it('returns both teams to their halves and restarts from the centre after a non-winning goal', () => {
    const initial = placeBallAtGoal(playingTraditional({ targetGoals: 3 }), 0);
    const scored = advanceMatch(initial, neutralInput, FIXED_STEP_SECONDS);
    const restarted = advanceMatch(scored, neutralInput, GOAL_RESTART_SECONDS);
    expect(restarted.phase).toBe('playing');
    expect(restarted.ball.position).toEqual({ x: 36, y: 18 });
    expect(restarted.ball.velocity).toEqual({ x: 0, y: 0 });
    expect(restarted.restartTeam).toBe(1);
    expect(restarted.players.filter((player) => player.team === 0).every((player) => player.position.x < 36)).toBe(true);
    expect(restarted.players.filter((player) => player.team === 1).every((player) => player.position.x > 36)).toBe(true);
    expect(restarted.events.filter((event) => event.kind === 'restart').at(-1)?.message).toMatch(/Teams return to their halves/i);
  });

  it('rebounds a goal-line crossing outside the markers instead of scoring', () => {
    const initial = placeBallAtGoal(playingTraditional(), 0, true);
    const next = advanceMatch(initial, neutralInput, FIXED_STEP_SECONDS);
    expect(next.phase).toBe('playing');
    expect(next.score).toEqual([0, 0]);
    expect(next.ball.velocity.x).toBeLessThan(0);
    expect(next.ball.position.x).toBeLessThan(next.config.fieldWidth);
  });

  it('finishes a first-to-target match with its named traditional result', () => {
    const initial = placeBallAtGoal(playingTraditional({ targetGoals: 1 }), 0);
    const scored = advanceMatch(initial, neutralInput, FIXED_STEP_SECONDS);
    const finished = advanceMatch(scored, neutralInput, GOAL_RESTART_SECONDS);
    expect(finished.phase).toBe('finished');
    expect(finished.result).toMatchObject({ profile: 'traditional', outcome: 'win', winner: 0, reason: 'target', score: [1, 0] });
    expect(finished.events.at(-1)?.message).toMatch(/Traditional open-field/);
  });

  it('allows a timed traditional draw and a higher-score win without a tie-break', () => {
    const drawState = playingTraditional({ ending: 'time', durationSeconds: 1 });
    drawState.periodSeconds = 0.99;
    const draw = advanceMatch(drawState, neutralInput, FIXED_STEP_SECONDS);
    expect(draw.result).toMatchObject({ outcome: 'draw', winner: null, reason: 'agreed-time', score: [0, 0] });

    const winState = playingTraditional({ ending: 'time', durationSeconds: 1 });
    winState.periodSeconds = 0.99;
    winState.score = [2, 1];
    const win = advanceMatch(winState, neutralInput, FIXED_STEP_SECONDS);
    expect(win.result).toMatchObject({ outcome: 'win', winner: 0, reason: 'agreed-time', score: [2, 1] });
  });

  it('pauses every phase and accelerates clocks without accelerating player physics', () => {
    const initial = playingTraditional();
    const paused = setPaused(initial, true);
    expect(advanceMatch(paused, input({ move: { x: 1, y: 0 }, strike: true }), 5)).toBe(paused);

    const realTime = advanceMatch(initial, input({ move: { x: 1, y: 0 } }), FIXED_STEP_SECONDS);
    const fast = advanceMatch(setClockRate(initial, 60), input({ move: { x: 1, y: 0 } }), FIXED_STEP_SECONDS);
    expect(realTime.periodSeconds).toBeCloseTo(FIXED_STEP_SECONDS, 8);
    expect(fast.periodSeconds).toBeCloseTo(1, 8);
    expect(controlled(fast).position).toEqual(controlled(realTime).position);
    expect(getClockView(fast).detail).toMatch(/digital elapsed clock/i);
  });

  it('sanitizes non-finite frame/input values rather than corrupting the simulation', () => {
    const initial = playingTraditional();
    expect(advanceMatch(initial, neutralInput, Number.NaN)).toBe(initial);
    expect(advanceMatch(initial, neutralInput, -1)).toBe(initial);
    const next = advanceMatch(initial, input({ move: { x: Number.NaN, y: Number.POSITIVE_INFINITY } }), FIXED_STEP_SECONDS);
    expect(Number.isFinite(controlled(next).position.x)).toBe(true);
    expect(Number.isFinite(controlled(next).position.y)).toBe(true);
  });
});
