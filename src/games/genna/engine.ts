import { findChaserIds, getAiIntent, nearestTeamPlayer } from './ai';
import {
  AI_KICKOFF_REACTION_SECONDS,
  AI_SPEED,
  BALL_DAMPING_PER_SECOND,
  CAPTAIN_RITUAL_SECONDS,
  CLOCK_RATES,
  EXTRA_TIME_SECONDS,
  FIRST_HALF_SECONDS,
  FIXED_STEP_SECONDS,
  GOAL_RESTART_SECONDS,
  HALFTIME_SECONDS,
  KICKOFF_OPPONENT_DISTANCE,
  MAX_BALL_SPEED,
  PASS_SPEED,
  PENALTY_SHOTS_PER_TEAM,
  PLAYER_SPEED,
  SECOND_HALF_SECONDS,
  SHIELD_SPEED,
  STICK_REACH,
  STRIKE_SPEED,
} from './constants';
import type {
  ClockRate,
  ExhibitionConfig,
  GennaState,
  MatchConfig,
  MatchEventKind,
  MatchResult,
  PenaltyAim,
  PlayerInput,
  PlayerState,
  Score,
  Team,
  TraditionalConfig,
  TransitionResult,
  Vector,
} from './types';

const PENALTY_AIMS: readonly PenaltyAim[] = ['left', 'centre', 'right'];
const EPSILON = 1e-8;

export interface TraditionalMatchOptions {
  teamSize?: number;
  ending?: 'target' | 'time';
  targetGoals?: number;
  durationSeconds?: number;
  seed?: number;
  clockRate?: ClockRate;
}

export interface ExhibitionMatchOptions {
  seed?: number;
  clockRate?: ClockRate;
}

export function traditionalConfig(options: TraditionalMatchOptions = {}): TraditionalConfig {
  return {
    profile: 'traditional',
    teamSize: options.teamSize ?? 7,
    fieldWidth: 72,
    fieldHeight: 36,
    goalWidth: 12,
    ending: options.ending ?? 'target',
    targetGoals: options.targetGoals ?? 3,
    durationSeconds: options.durationSeconds ?? 5 * 60,
    seed: options.seed ?? 0x6a11a,
  };
}

export function exhibitionConfig(options: ExhibitionMatchOptions = {}): ExhibitionConfig {
  return {
    profile: 'exhibition',
    teamSize: 10,
    fieldWidth: 90,
    fieldHeight: 45,
    goalWidth: 12,
    seed: options.seed ?? 0x6a11b,
  };
}

export function validateMatchConfig(config: MatchConfig): readonly string[] {
  const errors: string[] = [];
  if (!Number.isInteger(config.teamSize) || config.teamSize < 2) {
    errors.push('Each side needs at least two digital players.');
  }
  if (!Number.isFinite(config.seed)) {
    errors.push('The deterministic seed must be finite.');
  }
  if (config.profile === 'traditional') {
    if (config.fieldWidth !== 72 || config.fieldHeight !== 36) {
      errors.push('The digital traditional field uses 72 × 36 coordinates.');
    }
    if (!Number.isInteger(config.targetGoals) || config.targetGoals < 1) {
      errors.push('The agreed target must be a positive whole number of goals.');
    }
    if (!Number.isFinite(config.durationSeconds) || config.durationSeconds <= 0) {
      errors.push('The agreed duration must be positive.');
    }
  } else {
    if (config.teamSize !== 10 || config.fieldWidth !== 90 || config.fieldHeight !== 45) {
      errors.push('Modern exhibition requires 10 players per side and a 90 × 45 m field.');
    }
  }
  return errors;
}

function vector(x = 0, y = 0): Vector {
  return { x, y };
}

function cloneVector(value: Vector): Vector {
  return { x: value.x, y: value.y };
}

function length(value: Vector): number {
  return Math.hypot(value.x, value.y);
}

function normalise(value: Vector): Vector {
  const magnitude = length(value);
  if (magnitude <= EPSILON || !Number.isFinite(magnitude)) {
    return vector();
  }
  return { x: value.x / magnitude, y: value.y / magnitude };
}

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.max(minimum, Math.min(maximum, value));
}

function finiteNumber(value: number): number {
  return Number.isFinite(value) ? value : 0;
}

function playerId(team: Team, index: number): string {
  return `team-${team + 1}-player-${index + 1}`;
}

function formationPosition(config: MatchConfig, team: Team, index: number): Vector {
  const width = config.fieldWidth;
  const height = config.fieldHeight;
  const lastIndex = config.teamSize - 1;
  if (index === 0) {
    return vector(width / 2 + (team === 0 ? -1.35 : 1.35), height / 2);
  }
  if (index === lastIndex) {
    return vector(team === 0 ? 2.1 : width - 2.1, height / 2);
  }

  const slot = index - 1;
  const row = Math.floor(slot / 3);
  const column = slot % 3;
  const homeX = width * (0.16 + row * 0.115);
  return vector(
    team === 0 ? homeX : width - homeX,
    height * (0.18 + column * 0.32),
  );
}

function createPlayers(config: MatchConfig): PlayerState[] {
  const players: PlayerState[] = [];
  for (const team of [0, 1] as const) {
    for (let index = 0; index < config.teamSize; index += 1) {
      const position = formationPosition(config, team, index);
      players.push({
        id: playerId(team, index),
        team,
        index,
        position: cloneVector(position),
        formation: cloneVector(position),
        velocity: vector(),
        stickCooldown: 0,
      });
    }
  }
  return players;
}

function cloneState(state: GennaState): GennaState {
  return {
    ...state,
    players: state.players.map((player) => ({
      ...player,
      position: cloneVector(player.position),
      velocity: cloneVector(player.velocity),
      formation: cloneVector(player.formation),
    })),
    ball: {
      position: cloneVector(state.ball.position),
      velocity: cloneVector(state.ball.velocity),
      lastTouch: state.ball.lastTouch,
    },
    score: [state.score[0], state.score[1]],
    penalties: state.penalties === null ? null : {
      ...state.penalties,
      score: [state.penalties.score[0], state.penalties.score[1]],
      attempts: state.penalties.attempts.map((attempt) => ({ ...attempt })),
    },
    result: state.result === null ? null : {
      ...state.result,
      score: [state.result.score[0], state.result.score[1]],
      penaltyScore: state.result.penaltyScore === null ? null : [state.result.penaltyScore[0], state.result.penaltyScore[1]],
    },
    events: state.events.map((event) => ({ ...event })),
  };
}

function addEvent(state: GennaState, kind: MatchEventKind, message: string): void {
  state.events.push({ id: state.nextEventId, kind, message });
  state.nextEventId += 1;
  if (state.events.length > 12) {
    state.events.splice(0, state.events.length - 12);
  }
}

function resetCentre(state: GennaState, restartTeam: Team): void {
  const { config } = state;
  state.ball.position = vector(config.fieldWidth / 2, config.fieldHeight / 2);
  state.ball.velocity = vector();
  state.ball.lastTouch = null;
  state.restartTeam = restartTeam;
  for (const player of state.players) {
    player.position = cloneVector(player.formation);
    player.velocity = vector();
    player.stickCooldown = player.team === restartTeam && player.index === 0 ? 0 : 0.25;
    if (player.index === 0) {
      const startingDistance = player.team === restartTeam ? 1.35 : KICKOFF_OPPONENT_DISTANCE;
      player.position.x = config.fieldWidth / 2 + (player.team === 0 ? -startingDistance : startingDistance);
      player.position.y = config.fieldHeight / 2;
    }
  }
}

export function createMatch(config: MatchConfig, clockRate: ClockRate = 1): GennaState {
  const errors = validateMatchConfig(config);
  if (errors.length > 0) {
    throw new Error(errors.join(' '));
  }
  if (!CLOCK_RATES.includes(clockRate)) {
    throw new Error('Choose 1×, 12× or 60× for the digital match clock.');
  }

  const traditional = config.profile === 'traditional';
  const state: GennaState = {
    config: { ...config },
    phase: traditional ? 'captains' : 'playing',
    period: traditional ? 'traditional' : 'first-half',
    players: createPlayers(config),
    ball: {
      position: vector(config.fieldWidth / 2, config.fieldHeight / 2),
      velocity: vector(),
      lastTouch: null,
    },
    score: [0, 0],
    controlledPlayerId: playerId(0, 0),
    periodSeconds: 0,
    breakSeconds: 0,
    phaseSeconds: 0,
    simulationAccumulator: 0,
    clockRate,
    paused: false,
    restartTeam: 0,
    penalties: null,
    result: null,
    seed: (config.seed >>> 0) || 0x6a11a,
    events: [],
    nextEventId: 1,
    controlMessage: traditional
      ? 'Captains meet at the centre. The ball is ready for the documented stick-tap opening.'
      : 'Modern exhibition first half. Move into stick range and strike toward the right-hand goal.',
  };
  resetCentre(state, 0);
  addEvent(
    state,
    traditional ? 'ritual' : 'restart',
    traditional
      ? 'Traditional opening: the captains tap curved sticks at the centre ball.'
      : 'Modern exhibition: the first 30-minute half begins on the 90 × 45 m field.',
  );
  return state;
}

export function createTraditionalMatch(options: TraditionalMatchOptions = {}): GennaState {
  return createMatch(traditionalConfig(options), options.clockRate ?? 12);
}

export function createExhibitionMatch(options: ExhibitionMatchOptions = {}): GennaState {
  return createMatch(exhibitionConfig(options), options.clockRate ?? 60);
}

export function setPaused(state: GennaState, paused: boolean): GennaState {
  if (state.phase === 'finished' || state.paused === paused) {
    return state;
  }
  const next = cloneState(state);
  next.paused = paused;
  next.controlMessage = paused
    ? 'Match paused. Physics and every match-clock phase are stopped.'
    : 'Match resumed.';
  return next;
}

export function setClockRate(state: GennaState, clockRate: ClockRate): GennaState {
  if (!CLOCK_RATES.includes(clockRate)) {
    return state;
  }
  if (state.clockRate === clockRate) {
    return state;
  }
  const next = cloneState(state);
  next.clockRate = clockRate;
  next.controlMessage = `Digital clock set to ${clockRate}×. Player and ball physics keep their normal arcade speed.`;
  return next;
}

export function switchControlledPlayer(state: GennaState): GennaState {
  if (state.phase !== 'playing' || state.paused) {
    return state;
  }
  const nearest = nearestTeamPlayer(state, 0, state.controlledPlayerId);
  if (nearest === null) {
    return state;
  }
  const next = cloneState(state);
  next.controlledPlayerId = nearest.id;
  next.controlMessage = `Now controlling Team 1 player ${nearest.index + 1}, the nearest available teammate to the ball.`;
  return next;
}

function finishMatch(
  state: GennaState,
  reason: MatchResult['reason'],
  penaltyScore: Score | null = null,
): void {
  const comparisonScore = penaltyScore ?? state.score;
  const winner: Team | null = comparisonScore[0] === comparisonScore[1]
    ? null
    : comparisonScore[0] > comparisonScore[1] ? 0 : 1;
  const outcome = winner === null ? 'draw' : 'win';
  state.phase = 'finished';
  state.paused = false;
  state.ball.velocity = vector();
  state.result = {
    profile: state.config.profile,
    outcome,
    winner,
    reason: winner === null && reason === 'penalties' ? 'penalties-draw' : reason,
    score: [state.score[0], state.score[1]],
    penaltyScore: penaltyScore === null ? null : [penaltyScore[0], penaltyScore[1]],
  };
  const profileName = state.config.profile === 'traditional' ? 'Traditional open-field' : 'Modern exhibition';
  addEvent(
    state,
    'result',
    winner === null
      ? `${profileName} ends in a draw at ${state.score[0]}–${state.score[1]}${penaltyScore === null ? '' : ` after a ${penaltyScore[0]}–${penaltyScore[1]} penalty tie`}.`
      : `${profileName}: Team ${winner + 1} wins ${state.score[0]}–${state.score[1]}${penaltyScore === null ? '' : ` after penalties, ${penaltyScore[0]}–${penaltyScore[1]}`}.`,
  );
  state.controlMessage = state.events.at(-1)?.message ?? 'Match complete.';
}

function scoreGoal(state: GennaState, scoringTeam: Team): void {
  if (state.phase !== 'playing') {
    return;
  }
  state.score[scoringTeam] += 1;
  state.phase = 'goal';
  state.phaseSeconds = 0;
  state.ball.velocity = vector();
  state.restartTeam = scoringTeam === 0 ? 1 : 0;
  const message = `Goal for Team ${scoringTeam + 1}! One point: Team 1 ${state.score[0]}–${state.score[1]} Team 2.`;
  state.controlMessage = message;
  addEvent(state, 'goal', message);
}

function completeGoalRestart(state: GennaState): void {
  if (state.config.profile === 'traditional' && state.config.ending === 'target') {
    const target = state.config.targetGoals;
    if (state.score[0] >= target || state.score[1] >= target) {
      finishMatch(state, 'target');
      return;
    }
  }
  const restartTeam = state.restartTeam;
  resetCentre(state, restartTeam);
  state.phase = 'playing';
  state.phaseSeconds = 0;
  const message = `Teams return to their halves. Centre ball; Team ${restartTeam + 1} has the digital starting-hit position.`;
  state.controlMessage = message;
  addEvent(state, 'restart', message);
}

function startSecondHalf(state: GennaState): void {
  state.phase = 'playing';
  state.period = 'second-half';
  state.periodSeconds = 0;
  state.breakSeconds = 0;
  state.phaseSeconds = 0;
  resetCentre(state, 1);
  const message = 'The documented 10-minute half-time is complete. Second half: 30 minutes.';
  state.controlMessage = message;
  addEvent(state, 'second-half', message);
}

function completePeriod(state: GennaState): void {
  if (state.config.profile === 'traditional') {
    finishMatch(state, 'agreed-time');
    return;
  }

  if (state.period === 'first-half') {
    state.phase = 'halftime';
    state.breakSeconds = 0;
    state.phaseSeconds = 0;
    state.ball.velocity = vector();
    state.controlMessage = 'Half-time. The modern exhibition interval runs for 10 match minutes.';
    addEvent(state, 'halftime', 'Half-time at 30:00. The 10-minute modern exhibition interval begins.');
    return;
  }

  if (state.period === 'second-half') {
    if (state.score[0] !== state.score[1]) {
      finishMatch(state, 'regulation');
      return;
    }
    state.phase = 'extra-time-offer';
    state.phaseSeconds = 0;
    state.ball.velocity = vector();
    state.controlMessage = 'Scores are level after 60 minutes. Start the documented 20-minute extra-time period.';
    addEvent(state, 'extra-time', 'Regulation ends level. A 20-minute extra-time period is ready.');
    return;
  }

  if (state.period === 'extra-time') {
    if (state.score[0] !== state.score[1]) {
      finishMatch(state, 'extra-time');
      return;
    }
    state.phase = 'penalties';
    state.period = 'penalties';
    state.phaseSeconds = 0;
    state.penalties = { attempts: [], score: [0, 0], currentTeam: 0 };
    state.ball.position = vector(state.config.fieldWidth / 2, state.config.fieldHeight / 2);
    state.ball.velocity = vector();
    state.controlMessage = 'Still level after extra time. Team 1 takes the first of three penalty shots per side.';
    addEvent(state, 'penalties', 'Extra time ends level. Three penalty shots per side now decide the exhibition if possible.');
  }
}

function advancePeriodClock(state: GennaState, matchSeconds: number): void {
  let duration = Number.POSITIVE_INFINITY;
  if (state.config.profile === 'traditional' && state.config.ending === 'time') {
    duration = state.config.durationSeconds;
  } else if (state.period === 'first-half') {
    duration = FIRST_HALF_SECONDS;
  } else if (state.period === 'second-half') {
    duration = SECOND_HALF_SECONDS;
  } else if (state.period === 'extra-time') {
    duration = EXTRA_TIME_SECONDS;
  }

  state.periodSeconds = Math.min(duration, state.periodSeconds + matchSeconds);
  if (Number.isFinite(duration) && state.periodSeconds >= duration - EPSILON) {
    state.periodSeconds = duration;
    completePeriod(state);
  }
}

export function startExtraTime(state: GennaState): TransitionResult {
  if (state.config.profile !== 'exhibition') {
    return { ok: false, error: 'Extra time belongs only to the modern exhibition profile.' };
  }
  if (state.phase !== 'extra-time-offer' || state.period !== 'second-half') {
    return { ok: false, error: 'Extra time can start only after a tied 60-minute regulation match.' };
  }
  if (state.score[0] !== state.score[1]) {
    return { ok: false, error: 'Extra time is not used when regulation has a winner.' };
  }
  const next = cloneState(state);
  next.phase = 'playing';
  next.period = 'extra-time';
  next.periodSeconds = 0;
  next.phaseSeconds = 0;
  next.paused = false;
  resetCentre(next, 0);
  next.controlMessage = 'Extra time: one continuous digital 20-minute period, because no extra-time interval is documented.';
  addEvent(next, 'extra-time', 'The 20-minute modern exhibition extra-time period begins.');
  return { ok: true, state: next };
}

function nextRandom(state: GennaState): number {
  let value = state.seed >>> 0;
  value ^= value << 13;
  value ^= value >>> 17;
  value ^= value << 5;
  state.seed = value >>> 0;
  return state.seed / 0x1_0000_0000;
}

function randomAim(state: GennaState): PenaltyAim {
  return PENALTY_AIMS[Math.min(2, Math.floor(nextRandom(state) * 3))] ?? 'centre';
}

export function takePenalty(state: GennaState, requestedAim?: PenaltyAim): TransitionResult {
  if (state.config.profile !== 'exhibition' || state.phase !== 'penalties' || state.penalties === null) {
    return { ok: false, error: 'Penalty shots are available only after a tied modern exhibition extra-time period.' };
  }
  if (state.paused) {
    return { ok: false, error: 'Resume the exhibition before taking a penalty shot.' };
  }
  if (requestedAim !== undefined && !PENALTY_AIMS.includes(requestedAim)) {
    return { ok: false, error: 'Choose left, centre or right for the penalty shot.' };
  }
  const team = state.penalties.currentTeam;
  if (requestedAim === undefined && team === 0) {
    return { ok: false, error: 'Team 1 must choose left, centre or right.' };
  }
  const teamAttempts = state.penalties.attempts.filter((attempt) => attempt.team === team).length;
  if (teamAttempts >= PENALTY_SHOTS_PER_TEAM) {
    return { ok: false, error: `Team ${team + 1} has already taken all three penalty shots.` };
  }

  const next = cloneState(state);
  const penalties = next.penalties;
  if (penalties === null) {
    return { ok: false, error: 'The penalty state is unavailable.' };
  }
  const aim = requestedAim ?? randomAim(next);
  const keeperDive = randomAim(next);
  const scored = aim !== keeperDive;
  if (scored) {
    penalties.score[team] += 1;
  }
  penalties.attempts.push({
    team,
    number: teamAttempts + 1,
    aim,
    keeperDive,
    scored,
  });
  const resultText = scored ? 'scores' : 'is saved';
  next.controlMessage = `Team ${team + 1} shoots ${aim}; the keeper dives ${keeperDive} — ${resultText}. Penalties ${penalties.score[0]}–${penalties.score[1]}.`;

  if (penalties.attempts.length >= PENALTY_SHOTS_PER_TEAM * 2) {
    finishMatch(next, 'penalties', [penalties.score[0], penalties.score[1]]);
  } else {
    penalties.currentTeam = team === 0 ? 1 : 0;
    next.controlMessage += ` Team ${penalties.currentTeam + 1} shoots next.`;
  }
  return { ok: true, state: next };
}

function performStrike(state: GennaState, player: PlayerState, direction: Vector, controlled: boolean): boolean {
  if (player.stickCooldown > 0 || Math.hypot(player.position.x - state.ball.position.x, player.position.y - state.ball.position.y) > STICK_REACH) {
    if (controlled) {
      state.controlMessage = 'Move within curved-stick reach of the ball before striking.';
    }
    return false;
  }
  const aim = normalise(direction);
  const fallback = normalise(vector(
    player.team === 0 ? state.config.fieldWidth - state.ball.position.x : -state.ball.position.x,
    state.config.fieldHeight / 2 - state.ball.position.y,
  ));
  const appliedAim = length(aim) > 0 ? aim : fallback;
  state.ball.velocity = vector(appliedAim.x * STRIKE_SPEED, appliedAim.y * STRIKE_SPEED);
  state.ball.lastTouch = player.team;
  player.stickCooldown = 0.38;
  if (controlled) {
    state.controlMessage = `Team 1 player ${player.index + 1} strikes the rur with the curved stick.`;
  }
  return true;
}

function bestPassTarget(state: GennaState, player: PlayerState): PlayerState | null {
  const direction = player.team === 0 ? 1 : -1;
  let best: PlayerState | null = null;
  let bestValue = Number.NEGATIVE_INFINITY;
  for (const teammate of state.players) {
    if (teammate.team !== player.team || teammate.id === player.id) {
      continue;
    }
    const distance = Math.hypot(teammate.position.x - player.position.x, teammate.position.y - player.position.y);
    if (distance < 1 || distance > 32) {
      continue;
    }
    const forward = (teammate.position.x - player.position.x) * direction;
    const value = forward * 1.4 - distance * 0.2;
    if (value > bestValue) {
      best = teammate;
      bestValue = value;
    }
  }
  return best;
}

function performPass(state: GennaState, player: PlayerState, target: PlayerState | null, controlled: boolean): boolean {
  if (player.stickCooldown > 0 || Math.hypot(player.position.x - state.ball.position.x, player.position.y - state.ball.position.y) > STICK_REACH) {
    if (controlled) {
      state.controlMessage = 'Move within curved-stick reach of the ball before passing.';
    }
    return false;
  }
  const recipient = target ?? bestPassTarget(state, player);
  if (recipient === null) {
    if (controlled) {
      state.controlMessage = 'No teammate is in passing range. Strike toward goal or switch player.';
    }
    return false;
  }
  const direction = normalise(vector(
    recipient.position.x - state.ball.position.x + recipient.velocity.x * 0.18,
    recipient.position.y - state.ball.position.y + recipient.velocity.y * 0.18,
  ));
  state.ball.velocity = vector(direction.x * PASS_SPEED, direction.y * PASS_SPEED);
  state.ball.lastTouch = player.team;
  player.stickCooldown = 0.32;
  if (controlled) {
    state.controlMessage = `Pass to Team 1 player ${recipient.index + 1}. Switch toward the receiver to continue the move.`;
  }
  return true;
}

function movePlayer(player: PlayerState, target: Vector, speed: number, dt: number, config: MatchConfig): void {
  const delta = vector(target.x - player.position.x, target.y - player.position.y);
  const distance = length(delta);
  if (distance <= 0.04) {
    player.velocity = vector();
    return;
  }
  const direction = normalise(delta);
  const arrivalScale = Math.min(1, distance / 1.2);
  player.velocity = vector(direction.x * speed * arrivalScale, direction.y * speed * arrivalScale);
  player.position.x = clamp(player.position.x + player.velocity.x * dt, 0.65, config.fieldWidth - 0.65);
  player.position.y = clamp(player.position.y + player.velocity.y * dt, 0.65, config.fieldHeight - 0.65);
}

function moveControlledPlayer(state: GennaState, player: PlayerState, input: PlayerInput, dt: number): void {
  const requested = vector(finiteNumber(input.move.x), finiteNumber(input.move.y));
  const direction = normalise(requested);
  const speed = input.shield ? SHIELD_SPEED : PLAYER_SPEED;
  player.velocity = vector(direction.x * speed, direction.y * speed);
  player.position.x = clamp(player.position.x + player.velocity.x * dt, 0.65, state.config.fieldWidth - 0.65);
  player.position.y = clamp(player.position.y + player.velocity.y * dt, 0.65, state.config.fieldHeight - 0.65);
}

function applyShieldSeparation(state: GennaState, controlled: PlayerState, shield: boolean): void {
  if (!shield) {
    return;
  }
  for (const opponent of state.players) {
    if (opponent.team === controlled.team) {
      continue;
    }
    const dx = opponent.position.x - controlled.position.x;
    const dy = opponent.position.y - controlled.position.y;
    const distance = Math.hypot(dx, dy);
    if (distance > EPSILON && distance < 1.3) {
      const push = (1.3 - distance) * 0.45;
      opponent.position.x = clamp(
        opponent.position.x + dx / distance * push,
        0.65,
        state.config.fieldWidth - 0.65,
      );
      opponent.position.y = clamp(
        opponent.position.y + dy / distance * push,
        0.65,
        state.config.fieldHeight - 0.65,
      );
      opponent.velocity.x *= 0.6;
      opponent.velocity.y *= 0.6;
    }
  }
}

function crossingHeight(previous: Vector, current: Vector, lineX: number): number {
  const dx = current.x - previous.x;
  if (Math.abs(dx) <= EPSILON) {
    return current.y;
  }
  const ratio = (lineX - previous.x) / dx;
  return previous.y + (current.y - previous.y) * ratio;
}

function checkGoalCrossing(state: GennaState, previous: Vector, placeAtCrossing = true): boolean {
  const { fieldWidth: width, fieldHeight: height, goalWidth } = state.config;
  const ball = state.ball;
  if (previous.x < width && ball.position.x >= width) {
    const y = crossingHeight(previous, ball.position, width);
    if (Math.abs(y - height / 2) <= goalWidth / 2) {
      if (placeAtCrossing) {
        ball.position.x = width;
        ball.position.y = y;
      }
      scoreGoal(state, 0);
      return true;
    }
  }
  if (previous.x > 0 && ball.position.x <= 0) {
    const y = crossingHeight(previous, ball.position, 0);
    if (Math.abs(y - height / 2) <= goalWidth / 2) {
      if (placeAtCrossing) {
        ball.position.x = 0;
        ball.position.y = y;
      }
      scoreGoal(state, 1);
      return true;
    }
  }
  return false;
}

function checkGoalOrBoundary(state: GennaState, previous: Vector): boolean {
  if (checkGoalCrossing(state, previous)) {
    return true;
  }

  const { fieldWidth: width, fieldHeight: height } = state.config;
  const ball = state.ball;
  if (ball.position.x < 0 || ball.position.x > width) {
    ball.position.x = clamp(ball.position.x, 0.15, width - 0.15);
    ball.velocity.x *= -0.62;
  }
  if (ball.position.y < 0 || ball.position.y > height) {
    ball.position.y = clamp(ball.position.y, 0.15, height - 0.15);
    ball.velocity.y *= -0.62;
  }
  return false;
}

function applyBallPlayerInteractions(state: GennaState, controlledShield: boolean): boolean {
  const ball = state.ball;
  for (const player of state.players) {
    const dx = ball.position.x - player.position.x;
    const dy = ball.position.y - player.position.y;
    const distance = Math.hypot(dx, dy);
    const ballSpeed = length(ball.velocity);
    const controlled = player.id === state.controlledPlayerId;

    if (controlled && controlledShield && distance < 1.45 && ballSpeed < 9) {
      ball.velocity.x = ball.velocity.x * 0.72 + player.velocity.x * 0.28;
      ball.velocity.y = ball.velocity.y * 0.72 + player.velocity.y * 0.28;
      if (length(ball.velocity) > 4.5) {
        const slow = normalise(ball.velocity);
        ball.velocity = vector(slow.x * 4.5, slow.y * 4.5);
      }
      ball.lastTouch = player.team;
      continue;
    }

    if (distance < 0.82 && ballSpeed > 7) {
      const previous = cloneVector(ball.position);
      const normal = distance > EPSILON ? vector(dx / distance, dy / distance) : vector(player.team === 0 ? -1 : 1, 0);
      const along = ball.velocity.x * normal.x + ball.velocity.y * normal.y;
      if (along < 0) {
        ball.velocity.x = (ball.velocity.x - 1.65 * along * normal.x) * 0.58 + player.velocity.x * 0.22;
        ball.velocity.y = (ball.velocity.y - 1.65 * along * normal.y) * 0.58 + player.velocity.y * 0.22;
      } else {
        ball.velocity.x *= 0.65;
        ball.velocity.y *= 0.65;
      }
      ball.position.x = player.position.x + normal.x * 0.84;
      ball.position.y = player.position.y + normal.y * 0.84;
      ball.lastTouch = player.team;
      // Separation is a second displacement after ordinary ball integration.
      // Score its line crossing now, before a later boundary rebound can erase it.
      if (checkGoalCrossing(state, previous, false)) {
        return true;
      }
    } else if (distance < 1.05 && ballSpeed <= 7 && length(player.velocity) > 0.5) {
      ball.velocity.x = ball.velocity.x * 0.76 + player.velocity.x * 0.24;
      ball.velocity.y = ball.velocity.y * 0.76 + player.velocity.y * 0.24;
      ball.lastTouch = player.team;
    }
  }
  return false;
}

function simulatePlayingStep(state: GennaState, input: PlayerInput, dt: number): void {
  const chaserIds = findChaserIds(state);
  const aiIntents = new Map<string, ReturnType<typeof getAiIntent>>();
  const controlled = state.players.find((player) => player.id === state.controlledPlayerId) ?? state.players[0];
  if (controlled === undefined) {
    return;
  }

  // A centre restart should be readable and genuinely playable, rather than
  // letting the nearest AI captain steal an untouched ball on the first frame.
  // This brief reaction delay is an arcade convenience, not a sourced rule.
  const centreBallUntouched = state.ball.lastTouch === null && length(state.ball.velocity) <= EPSILON;
  const aiWaitingForStartingHit = state.phaseSeconds < AI_KICKOFF_REACTION_SECONDS - EPSILON && centreBallUntouched;
  state.phaseSeconds = Math.min(AI_KICKOFF_REACTION_SECONDS, state.phaseSeconds + dt);

  for (const player of state.players) {
    player.stickCooldown = Math.max(0, player.stickCooldown - dt);
    if (player.id === controlled.id) {
      moveControlledPlayer(state, player, input, dt);
      continue;
    }
    if (aiWaitingForStartingHit) {
      player.velocity = vector();
      continue;
    }
    const intent = getAiIntent(state, player, chaserIds);
    aiIntents.set(player.id, intent);
    movePlayer(player, intent.target, intent.speed || AI_SPEED, dt, state.config);
  }
  applyShieldSeparation(state, controlled, input.shield);

  // AI resolves first so a simultaneous human stick input wins an exact tie.
  if (!aiWaitingForStartingHit) {
    for (const player of state.players) {
      if (player.id === controlled.id) {
        continue;
      }
      // Movement and a new stick play use the same start-of-step intent, so
      // entering reach cannot preempt an already-overlapping ball contact.
      const intent = aiIntents.get(player.id);
      if (intent === undefined || !intent.wantsStrike) {
        continue;
      }
      const recipient = intent.passToId === null ? null : state.players.find((candidate) => candidate.id === intent.passToId) ?? null;
      if (recipient !== null) {
        performPass(state, player, recipient, false);
      } else {
        const targetY = state.config.fieldHeight / 2 + ((player.index % 3) - 1) * state.config.goalWidth * 0.22;
        performStrike(state, player, vector(
          (player.team === 0 ? state.config.fieldWidth : 0) - state.ball.position.x,
          targetY - state.ball.position.y,
        ), false);
      }
    }
  }

  if (input.pass) {
    performPass(state, controlled, null, true);
  } else if (input.strike) {
    const aimed = length(vector(input.move.x, input.move.y)) > 0.05
      ? vector(input.move.x, input.move.y)
      : vector(
          (controlled.team === 0 ? state.config.fieldWidth : 0) - state.ball.position.x,
          state.config.fieldHeight / 2 - state.ball.position.y,
        );
    performStrike(state, controlled, aimed, true);
  }

  const previous = cloneVector(state.ball.position);
  state.ball.position.x += state.ball.velocity.x * dt;
  state.ball.position.y += state.ball.velocity.y * dt;
  const speed = length(state.ball.velocity);
  if (speed > MAX_BALL_SPEED) {
    const direction = normalise(state.ball.velocity);
    state.ball.velocity = vector(direction.x * MAX_BALL_SPEED, direction.y * MAX_BALL_SPEED);
  }
  if (checkGoalOrBoundary(state, previous)) {
    return;
  }

  if (applyBallPlayerInteractions(state, input.shield)) {
    return;
  }
  const damping = Math.exp(-BALL_DAMPING_PER_SECOND * dt);
  state.ball.velocity.x *= damping;
  state.ball.velocity.y *= damping;
  if (length(state.ball.velocity) < 0.035) {
    state.ball.velocity = vector();
  }
}

function fixedStep(state: GennaState, input: PlayerInput, dt: number): void {
  if (state.paused || state.phase === 'finished' || state.phase === 'penalties' || state.phase === 'extra-time-offer') {
    return;
  }
  if (state.phase === 'captains') {
    state.phaseSeconds += dt;
    if (state.phaseSeconds >= CAPTAIN_RITUAL_SECONDS - EPSILON) {
      state.phase = 'playing';
      state.phaseSeconds = 0;
      resetCentre(state, 0);
      state.controlMessage = 'Stick tap complete. Team 1 has the starting hit at the centre ball.';
      addEvent(state, 'restart', 'The captains’ sticks tap; traditional open-field play begins from the centre.');
    }
    return;
  }
  if (state.phase === 'goal') {
    state.phaseSeconds += dt;
    if (state.phaseSeconds >= GOAL_RESTART_SECONDS - EPSILON) {
      completeGoalRestart(state);
    }
    return;
  }
  if (state.phase === 'halftime') {
    state.breakSeconds = Math.min(HALFTIME_SECONDS, state.breakSeconds + dt * state.clockRate);
    if (state.breakSeconds >= HALFTIME_SECONDS - EPSILON) {
      state.breakSeconds = HALFTIME_SECONDS;
      startSecondHalf(state);
    }
    return;
  }
  if (state.phase === 'playing') {
    simulatePlayingStep(state, input, dt);
    if (state.phase === 'playing') {
      advancePeriodClock(state, dt * state.clockRate);
    }
  }
}

/**
 * Advances the deterministic fixed-step arcade simulation without mutating the
 * input state. Variable render-frame durations share a stored accumulator.
 */
export function advanceMatch(state: GennaState, input: PlayerInput, elapsedSeconds: number): GennaState {
  if (!Number.isFinite(elapsedSeconds) || elapsedSeconds <= 0 || state.paused || state.phase === 'finished' || state.phase === 'penalties' || state.phase === 'extra-time-offer') {
    return state;
  }
  const next = cloneState(state);
  next.simulationAccumulator += elapsedSeconds;
  let firstStep = true;
  while (next.simulationAccumulator + EPSILON >= FIXED_STEP_SECONDS) {
    next.simulationAccumulator -= FIXED_STEP_SECONDS;
    if (next.simulationAccumulator < EPSILON) {
      next.simulationAccumulator = 0;
    }
    fixedStep(next, firstStep ? input : { ...input, strike: false, pass: false }, FIXED_STEP_SECONDS);
    firstStep = false;
  }
  return next;
}

export function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(Number.isFinite(totalSeconds) ? totalSeconds : 0));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export interface ClockView {
  label: string;
  value: string;
  detail: string;
}

export function getClockView(state: GennaState): ClockView {
  if (state.phase === 'captains') {
    return { label: 'Opening', value: '00:00', detail: 'Captains’ stick tap · clock stopped' };
  }
  if (state.phase === 'halftime') {
    return {
      label: 'Half-time',
      value: formatClock(HALFTIME_SECONDS - state.breakSeconds),
      detail: '10-minute interval remaining · digital speed applies',
    };
  }
  if (state.phase === 'penalties' || state.period === 'penalties') {
    return { label: 'Penalties', value: `${state.penalties?.attempts.length ?? 0} / 6`, detail: 'Three shots per side' };
  }
  if (state.config.profile === 'traditional') {
    if (state.config.ending === 'time') {
      return {
        label: 'Agreed time left',
        value: formatClock(state.config.durationSeconds - state.periodSeconds),
        detail: 'Digital duration chosen by the players · a level score may draw',
      };
    }
    return {
      label: 'Playing time',
      value: formatClock(state.periodSeconds),
      detail: `First to ${state.config.targetGoals} · digital elapsed clock`,
    };
  }
  if (state.period === 'first-half') {
    return { label: 'First half', value: formatClock(state.periodSeconds), detail: '30-minute half' };
  }
  if (state.period === 'second-half') {
    return { label: state.phase === 'extra-time-offer' ? 'Regulation complete' : 'Second half', value: formatClock(FIRST_HALF_SECONDS + state.periodSeconds), detail: '60-minute regulation' };
  }
  return { label: 'Extra time', value: formatClock(FIRST_HALF_SECONDS + SECOND_HALF_SECONDS + state.periodSeconds), detail: '20-minute tie-break period' };
}

export function getPhaseLabel(state: GennaState): string {
  if (state.paused) return 'Paused';
  switch (state.phase) {
    case 'captains': return 'Captains’ stick tap';
    case 'playing':
      if (state.period === 'first-half') return 'First half';
      if (state.period === 'second-half') return 'Second half';
      if (state.period === 'extra-time') return 'Extra time';
      return 'Open-field play';
    case 'goal': return 'Goal · centre restart';
    case 'halftime': return 'Half-time';
    case 'extra-time-offer': return 'Extra time offered';
    case 'penalties': return 'Penalty shots';
    case 'finished': return 'Match complete';
  }
}
