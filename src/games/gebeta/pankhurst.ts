import {
  appendEvents,
  capturedTuple,
  emptyWegs,
  failure,
  holeCount,
  initialHoleOwners,
  initialPits,
  isPit,
  nextPit,
  otherPlayer,
  rowOwner,
  MAX_RELAY_STEPS,
  PIT_COUNT,
} from './board';
import type {
  CreateGameOptions,
  GameEvent,
  PankhurstState,
  Player,
  RefillPlan,
  ResolvedRefill,
  RuleResult,
  SowingDirection,
} from './types';

const DEFAULT_LOT_SEED = 0x6d2b79f5;

function normalizeSeed(seed: number): number {
  const normalized = seed >>> 0;
  return normalized === 0 ? DEFAULT_LOT_SEED : normalized;
}

/** Deterministic xorshift32 draw: replaying the same seed produces the same lot. */
export function drawLot(seed: number): { readonly winner: Player; readonly nextSeed: number } {
  let value = normalizeSeed(seed);
  value ^= value << 13;
  value ^= value >>> 17;
  value ^= value << 5;
  const nextSeed = normalizeSeed(value);
  return { winner: (nextSeed & 1) as Player, nextSeed };
}

export function createPankhurstGame(options: CreateGameOptions = {}): PankhurstState {
  const firstPlayer = options.firstPlayer ?? 0;
  return {
    profile: 'pankhurst',
    phase: 'opening',
    pits: initialPits(),
    captured: [0, 0],
    wegOwners: emptyWegs(),
    holeOwners: initialHoleOwners(),
    currentPlayer: firstPlayer,
    openingPlayer: firstPlayer,
    round: 1,
    turn: 1,
    result: null,
    refill: null,
    lastRefill: null,
    lotState: normalizeSeed(options.lotSeed ?? DEFAULT_LOT_SEED),
    events: [],
  };
}

export function pankhurstLegalPits(
  state: PankhurstState,
  player: Player = state.currentPlayer,
): number[] {
  if (state.phase !== 'playing') {
    return [];
  }
  return Array.from({ length: PIT_COUNT }, (_, pit) => pit).filter(
    (pit) =>
      state.holeOwners[pit] === player &&
      (state.pits[pit] ?? 0) > 0 &&
      state.wegOwners[pit] !== player,
  );
}

/**
 * Seat-relative opening paths. The prose source has no numbered board diagram,
 * so these fixed paths make its 5/3 rearrangement explicit without pretending
 * that an index assignment is traditional.
 */
export function openingPath(player: Player): number[] {
  return player === 0
    ? Array.from({ length: PIT_COUNT }, (_, pit) => pit)
    : Array.from({ length: PIT_COUNT }, (_, offset) => PIT_COUNT - 1 - offset);
}

export function performOpening(state: PankhurstState): RuleResult<PankhurstState> {
  if (state.phase !== 'opening') {
    return failure('wrong-phase', 'The prescribed opening is available only at the start of a round.');
  }
  const player = state.openingPlayer;
  const path = openingPath(player);
  const first = path[0];
  const wegPit = path[PIT_COUNT - 1];
  if (first === undefined || wegPit === undefined || path.some((pit) => (state.pits[pit] ?? 0) < 4)) {
    return failure('wrong-phase', 'The prescribed opening requires four counters in every pit after the refill.');
  }

  const pits = [...state.pits];
  const wegOwners = emptyWegs();
  pits[first] = (pits[first] ?? 0) - 1; // The counter held throughout the opening.

  // Move one counter from every other pit into the following pit. The final
  // transfer returns one to the original pit; the held counter completes weg.
  for (let index = 1; index < PIT_COUNT; index += 2) {
    const from = path[index];
    const to = path[(index + 1) % PIT_COUNT];
    if (from === undefined || to === undefined) {
      return failure('invalid-pit', 'The opening path is invalid.');
    }
    pits[from] = (pits[from] ?? 0) - 1;
    pits[to] = (pits[to] ?? 0) + 1;
  }
  pits[wegPit] = (pits[wegPit] ?? 0) + 1;
  wegOwners[wegPit] = player;

  const secondPlayer = otherPlayer(player);
  const events: GameEvent[] = [{
    kind: 'opening',
    player,
    pit: wegPit,
    message: `Player ${player + 1} completes the prescribed 5/3 opening and captures pit ${wegPit + 1} as a four-counter weg. Player ${secondPlayer + 1} moves second.`,
  }];

  return {
    ok: true,
    state: appendEvents(
      {
        ...state,
        phase: 'playing',
        pits,
        wegOwners,
        currentPlayer: secondPlayer,
        turn: state.turn + 1,
      },
      events,
    ),
    events,
  };
}

export function createRefillPlan(counters: readonly [number, number]): RefillPlan {
  const baseHoles: [number, number] = [Math.floor(counters[0] / 4), Math.floor(counters[1] / 4)];
  const remainders: [number, number] = [counters[0] % 4, counters[1] % 4];
  let resolution: RefillPlan['resolution'] = { kind: 'none' };

  if (remainders[0] === 3 && remainders[1] === 1) {
    resolution = { kind: 'cede', recipient: 0, donor: 1 };
  } else if (remainders[1] === 3 && remainders[0] === 1) {
    resolution = { kind: 'cede', recipient: 1, donor: 0 };
  } else if (remainders[0] === 2 && remainders[1] === 2) {
    resolution = { kind: 'lots' };
  }

  return { counters: [counters[0], counters[1]], baseHoles, remainders, resolution };
}

function assignHoleOwners(previous: readonly Player[], playerZeroHoles: number): Player[] {
  const indices = Array.from({ length: PIT_COUNT }, (_, pit) => pit);
  const preferredByZero = [
    ...indices.filter((pit) => previous[pit] === 0),
    ...indices.filter((pit) => previous[pit] === 1),
  ];
  const ownedByZero = new Set(preferredByZero.slice(0, playerZeroHoles));
  return indices.map((pit) => (ownedByZero.has(pit) ? 0 : 1));
}

function concludeRound(
  state: PankhurstState,
  pits: readonly number[],
  capturedInput: readonly [number, number],
  wegOwners: readonly (Player | null)[],
  events: GameEvent[],
): PankhurstState {
  const captured = capturedTuple(capturedInput);
  const finalPits = [...pits];

  for (let pit = 0; pit < PIT_COUNT; pit += 1) {
    const owner = wegOwners[pit];
    const count = finalPits[pit] ?? 0;
    if (owner !== null && owner !== undefined && count > 0) {
      captured[owner] += count;
      finalPits[pit] = 0;
      events.push({
        kind: 'capture',
        player: owner,
        pit,
        counters: count,
        message: `Player ${owner + 1} collects ${count} counters from their weg at pit ${pit + 1}.`,
      });
    }
  }

  const refill = createRefillPlan(captured);
  events.push({
    kind: 'refill',
    message: `Round ${state.round} is blocked. Captured stores are ${captured[0]}–${captured[1]}; review the four-per-hole refill before continuing.`,
  });

  return appendEvents(
    {
      ...state,
      phase: 'round-summary',
      pits: finalPits,
      captured,
      wegOwners: emptyWegs(),
      refill,
    },
    events,
  );
}

export function sowPankhurst(
  state: PankhurstState,
  source: number,
  direction: SowingDirection = 'anticlockwise',
): RuleResult<PankhurstState> {
  if (direction !== 'anticlockwise') {
    return failure('wrong-direction', 'This Pankhurst profile sows anticlockwise; clockwise sowing is not allowed.');
  }
  if (state.phase !== 'playing') {
    return failure('wrong-phase', 'Complete the opening or round refill before sowing.');
  }
  if (!isPit(source)) {
    return failure('invalid-pit', 'Choose one of the twelve pits on the board.');
  }
  if (state.holeOwners[source] !== state.currentPlayer) {
    return failure('unowned-hole', `Player ${state.currentPlayer + 1} does not own that hole in this round.`);
  }
  if (state.wegOwners[source] === state.currentPlayer) {
    return failure('owned-weg', 'You may not sow from a weg you captured. Choose one of your unmarked owned holes.');
  }
  if ((state.pits[source] ?? 0) === 0) {
    return failure('empty-pit', 'That hole is empty. Choose an owned hole containing counters.');
  }

  const player = state.currentPlayer;
  const pits = [...state.pits];
  const captured = capturedTuple(state.captured);
  const wegOwners = [...state.wegOwners];
  const events: GameEvent[] = [];
  let hand = pits[source] ?? 0;
  let cursor = source;
  let extraMove = false;
  let ended = false;
  let steps = 0;
  pits[source] = 0;
  events.push({
    kind: 'sow',
    player,
    pit: source,
    counters: hand,
    message: `Player ${player + 1} lifts all ${hand} counters from owned pit ${source + 1}.`,
  });

  const seen = new Set<string>();
  while (!ended) {
    const signature = `${cursor}:${hand}:${pits.join(',')}:${wegOwners.join(',')}`;
    if (seen.has(signature) || steps >= MAX_RELAY_STEPS) {
      return failure(
        'non-terminating-relay',
        'This relay repeats without ending. The disclosed digital safeguard leaves the board unchanged; choose another hole.',
      );
    }
    seen.add(signature);
    steps += 1;

    cursor = nextPit(cursor);
    hand -= 1;
    pits[cursor] = (pits[cursor] ?? 0) + 1;

    if (hand > 0) {
      continue;
    }

    const wegOwner = wegOwners[cursor];
    if (wegOwner === otherPlayer(player)) {
      const amount = Math.min(2, pits[cursor] ?? 0);
      pits[cursor] = (pits[cursor] ?? 0) - amount;
      captured[player] += amount;
      extraMove = true;
      ended = true;
      events.push({
        kind: 'capture',
        player,
        pit: cursor,
        counters: amount,
        message: amount === 2
          ? `Player ${player + 1} ends in an opponent’s weg and captures the final counter plus one weg counter; they may sow again.`
          : `Player ${player + 1} ends in an opponent’s weg and captures only the final counter because no additional weg counter was available; under the disclosed digital empty-weg interpretation, they may sow again.`,
      });
    } else if (wegOwner === player) {
      ended = true;
      events.push({
        kind: 'sow',
        player,
        pit: cursor,
        message: `The final counter enters Player ${player + 1}’s own weg; it stays there and the turn ends.`,
      });
    } else if (pits[cursor] === 4) {
      wegOwners[cursor] = player;
      ended = true;
      events.push({
        kind: 'weg',
        player,
        pit: cursor,
        message: `The final counter makes four in pit ${cursor + 1}. It becomes Player ${player + 1}’s weg and the turn ends.`,
      });
    } else if (pits[cursor] === 1) {
      ended = true;
      events.push({
        kind: 'sow',
        player,
        pit: cursor,
        message: `The final counter lands in empty pit ${cursor + 1}; the turn ends.`,
      });
    } else {
      hand = pits[cursor] ?? 0;
      pits[cursor] = 0;
      events.push({
        kind: 'relay',
        player,
        pit: cursor,
        counters: hand,
        message: `Occupied pit ${cursor + 1} is lifted; Player ${player + 1} relays its ${hand} counters anticlockwise.`,
      });
    }
  }

  const noMoves = pankhurstLegalPits({ ...state, phase: 'playing', pits, wegOwners }, 0).length === 0 &&
    pankhurstLegalPits({ ...state, phase: 'playing', pits, wegOwners }, 1).length === 0;

  if (noMoves) {
    return {
      ok: true,
      state: concludeRound(state, pits, captured, wegOwners, events),
      events,
    };
  }

  return {
    ok: true,
    state: appendEvents(
      {
        ...state,
        pits,
        captured,
        wegOwners,
        currentPlayer: extraMove ? player : otherPlayer(player),
        turn: state.turn + 1,
      },
      events,
    ),
    events,
  };
}

export function passPankhurst(state: PankhurstState): RuleResult<PankhurstState> {
  if (state.phase !== 'playing') {
    return failure('wrong-phase', 'Passing is available only during the sowing phase.');
  }
  if (pankhurstLegalPits(state).length > 0) {
    return failure('pass-not-allowed', 'You still have a legal move. Passing is allowed only when none of your owned holes can be sown.');
  }

  const opponent = otherPlayer(state.currentPlayer);
  if (pankhurstLegalPits(state, opponent).length === 0) {
    const events: GameEvent[] = [{
      kind: 'pass',
      player: state.currentPlayer,
      message: `Player ${state.currentPlayer + 1} passes; neither player has a move, so the round ends.`,
    }];
    return {
      ok: true,
      state: concludeRound(state, state.pits, state.captured, state.wegOwners, events),
      events,
    };
  }

  const events: GameEvent[] = [{
    kind: 'pass',
    player: state.currentPlayer,
    message: `Player ${state.currentPlayer + 1} has no legal move and passes. They may play again when a move becomes available.`,
  }];
  return {
    ok: true,
    state: appendEvents(
      { ...state, currentPlayer: opponent, turn: state.turn + 1 },
      events,
    ),
    events,
  };
}

export function resolvePankhurstRound(state: PankhurstState): RuleResult<PankhurstState> {
  if (state.phase !== 'round-summary' || state.refill === null) {
    return failure('wrong-phase', 'There is no completed round waiting for refill.');
  }

  const plan = state.refill;
  const finalHoles: [number, number] = [plan.baseHoles[0], plan.baseHoles[1]];
  let lotWinner: Player | null = null;
  let lotSeed: number | null = null;
  let lotState = state.lotState;
  const events: GameEvent[] = [];

  if (plan.resolution.kind === 'cede') {
    finalHoles[plan.resolution.recipient] += 1;
    events.push({
      kind: 'refill',
      player: plan.resolution.recipient,
      message: `Player ${plan.resolution.recipient + 1} has three counters left; Player ${plan.resolution.donor + 1} cedes one to stock the remaining hole.`,
    });
  } else if (plan.resolution.kind === 'lots') {
    const lot = drawLot(lotState);
    lotWinner = lot.winner;
    lotSeed = lotState;
    lotState = lot.nextSeed;
    finalHoles[lotWinner] += 1;
    events.push({
      kind: 'lot',
      player: lotWinner,
      message: `Both players contribute their remaining two counters. The deterministic digital lot awards the remaining hole to Player ${lotWinner + 1}.`,
    });
  }

  const holeOwners = assignHoleOwners(state.holeOwners, finalHoles[0]);
  const result = finalHoles[0] === 0 ? 1 : finalHoles[1] === 0 ? 0 : null;
  const openingPlayer = otherPlayer(state.openingPlayer);
  const lastRefill: ResolvedRefill = {
    ...plan,
    round: state.round,
    finalHoles,
    lotWinner,
    lotSeed,
  };

  events.push({
    kind: result === null ? 'refill' : 'finish',
    message: result === null
      ? `Round ${state.round + 1} starts with ${finalHoles[0]}–${finalHoles[1]} holes. Player ${openingPlayer + 1}, second in the previous round, performs the opening.`
      : `Player ${result + 1} wins the Pankhurst Shoa/Adigrat game: Player ${otherPlayer(result) + 1} owns no holes.`,
  });

  return {
    ok: true,
    state: appendEvents(
      {
        ...state,
        phase: result === null ? 'opening' : 'finished',
        // A terminal refill determines the result; it must not fabricate a new
        // active round. Retain the collected board and stores for final review.
        pits: result === null ? initialPits() : [...state.pits],
        captured: result === null ? [0, 0] : capturedTuple(state.captured),
        wegOwners: emptyWegs(),
        holeOwners,
        currentPlayer: result === null ? openingPlayer : state.currentPlayer,
        openingPlayer: result === null ? openingPlayer : state.openingPlayer,
        round: result === null ? state.round + 1 : state.round,
        turn: result === null ? 1 : state.turn,
        result,
        refill: null,
        lastRefill,
        lotState,
      },
      events,
    ),
    events,
  };
}

export function ownedHoleSummary(state: PankhurstState): readonly [number, number] {
  return [holeCount(state.holeOwners, 0), holeCount(state.holeOwners, 1)];
}

export function isRowHole(state: PankhurstState, pit: number, player: Player): boolean {
  return rowOwner(pit) === player && state.holeOwners[pit] === player;
}
