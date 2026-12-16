import type { ClockRate, ProfileId } from './types';

export const HABESHA_HISTORY_URL = 'https://www.habeshahistory.com/encyclopedia/ganna-p0723-a-y0978-v2';
export const HOCKEY_MUSEUM_URL = 'https://hockeymuseum.org/genna-hockey-ethiopia/';
export const ADDIS_FORTUNE_URL = 'https://addisfortune.news/ethiopian-christmas-hockey-yegena-chewata-still-alive';
export const KAS_URL = 'https://www.kas.de/de/web/aethiopien/statische-inhalte-detail/-/content/ye-gena-chewata-1';
export const HORNIMAN_URL = 'https://www.horniman.ac.uk/object/23.2.65/37/';
export const SEWASEW_URL = 'https://en.sewasew.com/p/games-(ጨዋታዎች)';

export const PROFILE_NAMES: Record<ProfileId, string> = {
  traditional: 'Traditional open-field',
  exhibition: 'Modern exhibition',
};

export const FIXED_STEP_SECONDS = 1 / 60;
export const CAPTAIN_RITUAL_SECONDS = 1.8;
export const GOAL_RESTART_SECONDS = 1.15;
/** A readable, player-cancellable centre window before digital opponents react. */
export const AI_KICKOFF_REACTION_SECONDS = 2;
/** Keeps the non-restarting captain clear of an untouched opening ball. */
export const KICKOFF_OPPONENT_DISTANCE = 4.5;
export const FIRST_HALF_SECONDS = 30 * 60;
export const SECOND_HALF_SECONDS = 30 * 60;
export const HALFTIME_SECONDS = 10 * 60;
export const EXTRA_TIME_SECONDS = 20 * 60;
export const PENALTY_SHOTS_PER_TEAM = 3;
export const CLOCK_RATES: readonly ClockRate[] = [1, 12, 60];

export const PLAYER_SPEED = 8.2;
export const SHIELD_SPEED = 4.6;
export const AI_SPEED = 6.5;
export const AI_CHASE_SPEED = 7.25;
export const STRIKE_SPEED = 32;
export const PASS_SPEED = 17;
export const STICK_REACH = 1.85;
export const BALL_DAMPING_PER_SECOND = 0.42;
export const MAX_BALL_SPEED = 36;

export const TRADITIONAL_TEAM_SIZES = [5, 7, 9] as const;
export const TRADITIONAL_TARGETS = [1, 3, 5] as const;
export const TRADITIONAL_DURATIONS_MINUTES = [3, 5, 10] as const;
