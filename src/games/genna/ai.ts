import { AI_CHASE_SPEED, AI_SPEED } from './constants';
import type { GennaState, PlayerState, Team, Vector } from './types';

export interface AiIntent {
  target: Vector;
  speed: number;
  wantsStrike: boolean;
  passToId: string | null;
}

export function distance(a: Vector, b: Vector): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.max(minimum, Math.min(maximum, value));
}

export function findChaserIds(state: GennaState): ReadonlySet<string> {
  const ids = new Set<string>();
  for (const team of [0, 1] as const) {
    const candidates = state.players.filter((player) =>
      player.team === team &&
      player.id !== state.controlledPlayerId &&
      (state.config.profile !== 'exhibition' || player.index !== state.config.teamSize - 1)
    );
    let nearest: PlayerState | undefined;
    for (const player of candidates) {
      if (nearest === undefined || distance(player.position, state.ball.position) < distance(nearest.position, state.ball.position) - 1e-9) {
        nearest = player;
      }
    }
    if (nearest !== undefined) {
      ids.add(nearest.id);
    }
  }
  return ids;
}

function passesLaneOpponentGoal(state: GennaState, player: PlayerState): PlayerState | null {
  const direction = player.team === 0 ? 1 : -1;
  const candidates = state.players
    .filter((teammate) =>
      teammate.team === player.team &&
      teammate.id !== player.id &&
      (teammate.position.x - player.position.x) * direction > 2 &&
      distance(teammate.position, player.position) < 22
    )
    .sort((a, b) => {
      const progressA = (a.position.x - state.config.fieldWidth / 2) * direction;
      const progressB = (b.position.x - state.config.fieldWidth / 2) * direction;
      return progressB - progressA || a.id.localeCompare(b.id);
    });

  // This deterministic decision is digital AI, not a traditional tactic rule.
  const decisionBeat = Math.floor(state.periodSeconds * 2) + player.index * 3;
  return decisionBeat % 7 === 0 ? (candidates[0] ?? null) : null;
}

/** Pure deterministic team movement and stick intent for every non-controlled player. */
export function getAiIntent(
  state: GennaState,
  player: PlayerState,
  chaserIds: ReadonlySet<string>,
): AiIntent {
  const { fieldWidth, fieldHeight, goalWidth, teamSize } = state.config;
  // A dedicated digital keeper is used only for exhibition. The dossier does
  // not document a traditional goalkeeper role, so every traditional player
  // remains eligible to chase and defend.
  const isKeeper = state.config.profile === 'exhibition' && player.index === teamSize - 1;
  const chasing = chaserIds.has(player.id);
  let target: Vector;

  if (isKeeper) {
    target = {
      x: player.team === 0 ? 2.1 : fieldWidth - 2.1,
      y: clamp(state.ball.position.y, fieldHeight / 2 - goalWidth * 0.4, fieldHeight / 2 + goalWidth * 0.4),
    };
  } else if (chasing) {
    target = { ...state.ball.position };
  } else {
    const ballShift = (state.ball.position.x - fieldWidth / 2) * 0.16;
    const ownHalfLimit = player.team === 0 ? fieldWidth * 0.47 : fieldWidth * 0.53;
    target = {
      x: player.team === 0
        ? clamp(player.formation.x + ballShift, 3, ownHalfLimit)
        : clamp(player.formation.x + ballShift, ownHalfLimit, fieldWidth - 3),
      y: clamp(player.formation.y + (state.ball.position.y - fieldHeight / 2) * 0.22, 2, fieldHeight - 2),
    };
  }

  const ballDistance = distance(player.position, state.ball.position);
  const ballSpeed = Math.hypot(state.ball.velocity.x, state.ball.velocity.y);
  // AI has a human-like reaction limit: it may play a controlled/slow ball but
  // cannot perfectly reverse a full-power shot on the frame it enters reach.
  // Only the active chaser (or exhibition keeper) makes an automatic stick play.
  const canMakeStickPlay = (chasing || isKeeper) && ballDistance <= 1.8 && ballSpeed <= 14 && player.stickCooldown <= 0;
  return {
    target,
    speed: chasing ? AI_CHASE_SPEED : AI_SPEED,
    wantsStrike: canMakeStickPlay,
    passToId: canMakeStickPlay ? passesLaneOpponentGoal(state, player)?.id ?? null : null,
  };
}

export function nearestTeamPlayer(state: GennaState, team: Team, excludedId?: string): PlayerState | null {
  const candidates = state.players.filter((player) => player.team === team && player.id !== excludedId);
  let nearest: PlayerState | null = null;
  for (const player of candidates) {
    if (nearest === null || distance(player.position, state.ball.position) < distance(nearest.position, state.ball.position) - 1e-9) {
      nearest = player;
    }
  }
  return nearest;
}
