import {
  createExhibitionMatch,
  createTraditionalMatch,
} from '../../src/games/genna/engine';
import { FIRST_HALF_SECONDS } from '../../src/games/genna/constants';
import type {
  GennaState,
  MatchPeriod,
  PlayerInput,
  Score,
  Team,
  TraditionalMatchOptions,
} from '../../src/games/genna';

export const neutralInput: PlayerInput = {
  move: { x: 0, y: 0 },
  strike: false,
  pass: false,
  shield: false,
};

export function input(overrides: Partial<PlayerInput> = {}): PlayerInput {
  return {
    ...neutralInput,
    ...overrides,
    move: overrides.move ?? { x: 0, y: 0 },
  };
}

/** A centre-ball state with the presentation-only ritual already completed. */
export function playingTraditional(options: TraditionalMatchOptions = {}): GennaState {
  const state = createTraditionalMatch({ clockRate: 1, ...options });
  state.phase = 'playing';
  state.phaseSeconds = 0;
  state.players.forEach((player) => { player.stickCooldown = 0; });
  return state;
}

export function playingExhibition(seed = 0x6a11b): GennaState {
  const state = createExhibitionMatch({ seed, clockRate: 1 });
  state.players.forEach((player) => { player.stickCooldown = 0; });
  return state;
}

export function placeBallAtGoal(state: GennaState, scoringTeam: Team, outsideMarkers = false): GennaState {
  const direction = scoringTeam === 0 ? 1 : -1;
  state.phase = 'playing';
  state.ball.position = {
    x: scoringTeam === 0 ? state.config.fieldWidth - 0.2 : 0.2,
    y: outsideMarkers ? 1 : state.config.fieldHeight / 2,
  };
  state.ball.velocity = { x: direction * 30, y: 0 };
  state.ball.lastTouch = scoringTeam;
  return state;
}

export function exhibitionAtPeriod(
  period: Extract<MatchPeriod, 'first-half' | 'second-half' | 'extra-time'>,
  seconds: number,
  score: Score = [0, 0],
): GennaState {
  const state = playingExhibition();
  state.period = period;
  state.periodSeconds = seconds;
  state.score = [...score];
  if (period === 'second-half') state.breakSeconds = 600;
  return state;
}

export function tiedExtraTimeOffer(score: Score = [1, 1]): GennaState {
  const state = exhibitionAtPeriod('second-half', FIRST_HALF_SECONDS, score);
  state.phase = 'extra-time-offer';
  state.ball.velocity = { x: 0, y: 0 };
  return state;
}

export function penaltyMatch(seed = 0x6a11b): GennaState {
  const state = playingExhibition(seed);
  state.phase = 'penalties';
  state.period = 'penalties';
  state.periodSeconds = 1200;
  state.penalties = { attempts: [], score: [0, 0], currentTeam: 0 };
  return state;
}
