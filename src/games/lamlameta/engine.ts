import {
  capturedTuple,
  failure,
  initialPits,
  isPit,
  MAX_RELAY_STEPS,
  nextPit,
  oppositePit,
  otherPlayer,
  playerRow,
  rowOwner,
  rowSeedTotal,
  seedTotal,
} from './board';
import type {
  CaptureRecord,
  GameEvent,
  GameResult,
  LamlametaState,
  MoveRecord,
  PathStep,
  Player,
  RelayStep,
  RuleResult,
  SkippedPit,
  SweepRecord,
} from './types';

const EVENT_LIMIT = 80;

function appendEvents(state: LamlametaState, events: readonly GameEvent[]): LamlametaState {
  return { ...state, events: [...state.events, ...events].slice(-EVENT_LIMIT) };
}

function resultFor(captured: readonly [number, number]): Exclude<GameResult, null> {
  if (captured[0] === captured[1]) {
    return 'draw';
  }
  return captured[0] > captured[1] ? 0 : 1;
}

export function createGame(): LamlametaState {
  return {
    phase: 'playing',
    pits: initialPits(),
    captured: [0, 0],
    currentPlayer: 0,
    turn: 1,
    result: null,
    lastMove: null,
    events: [],
  };
}

/** Traditional legality: any occupied pit in the current player's own row. */
export function legalPits(
  state: LamlametaState,
  player: Player = state.currentPlayer,
): number[] {
  if (state.phase !== 'playing') {
    return [];
  }
  return playerRow(player).filter((pit) => (state.pits[pit] ?? 0) > 0);
}

/**
 * Applies one complete Lamlameta turn. All changes are made to local copies and
 * returned only after an empty-pit ending; a repeated relay is rejected with
 * the input state completely untouched.
 */
export function sow(state: LamlametaState, source: number): RuleResult {
  if (state.phase !== 'playing') {
    return failure('wrong-phase', 'This Lamlameta game is complete. Restart or replay before sowing again.');
  }
  if (!isPit(source)) {
    return failure('invalid-pit', 'Choose one of the 24 pits on the Lamlameta board.');
  }
  if (rowOwner(source) !== state.currentPlayer) {
    return failure(
      'opponent-pit',
      `Player ${state.currentPlayer + 1} may lift seeds only from their own row.`,
    );
  }
  if ((state.pits[source] ?? 0) <= 0) {
    return failure('empty-pit', 'That pit is empty. Choose an occupied pit in your own row.');
  }

  const player = state.currentPlayer;
  const opponent = otherPlayer(player);
  const opening = state.turn === 1;
  const pits = [...state.pits];
  const captured = capturedTuple(state.captured);
  const path: PathStep[] = [];
  const skipped: SkippedPit[] = [];
  const relays: RelayStep[] = [];
  const events: GameEvent[] = [];

  let hand = pits[source] ?? 0;
  let cursor = source;
  let relay = 0;
  let ended = false;
  let endPit = source;
  pits[source] = 0;

  events.push({
    kind: 'lift',
    player,
    pit: source,
    seeds: hand,
    message: opening
      ? `Player ${player + 1} opens by lifting all ${hand} seeds from pit ${source + 1}. The opening exemption allows sowing into opponent two-seed pits.`
      : `Player ${player + 1} lifts all ${hand} seeds from pit ${source + 1} and sows anticlockwise.`,
  });

  // A signature describes everything that can affect the next seed placement.
  // Repetition therefore proves that no empty-pit ending can be reached by the
  // continuing relay. The fixed cap is a second deterministic browser safeguard.
  const seen = new Set<string>();
  let placements = 0;

  while (!ended) {
    const signature = `${cursor}:${hand}:${pits.join(',')}`;
    if (seen.has(signature) || placements >= MAX_RELAY_STEPS) {
      return failure(
        'non-terminating-relay',
        `This relay repeats or exceeds ${MAX_RELAY_STEPS} seed placements without reaching an empty pit. The disclosed digital safeguard leaves the board and scores unchanged; choose another pit.`,
      );
    }
    seen.add(signature);

    cursor = nextPit(cursor);
    while (!opening && rowOwner(cursor) === opponent && (pits[cursor] ?? 0) === 2) {
      skipped.push({ pit: cursor, relay });
      events.push({
        kind: 'skip',
        player,
        pit: cursor,
        seeds: 2,
        message: `Pit ${cursor + 1} belongs to Player ${opponent + 1} and holds exactly two seeds, so the sowing path skips it.`,
      });
      cursor = nextPit(cursor);
    }

    hand -= 1;
    placements += 1;
    pits[cursor] = (pits[cursor] ?? 0) + 1;
    path.push({
      sequence: path.length,
      relay,
      pit: cursor,
      resultingCount: pits[cursor] ?? 0,
      seedsRemaining: hand,
    });

    if (hand > 0) {
      continue;
    }

    if (pits[cursor] === 1) {
      endPit = cursor;
      ended = true;
      events.push({
        kind: 'end',
        player,
        pit: cursor,
        message: `The last seed lands in empty pit ${cursor + 1}; the relay ends.`,
      });
      continue;
    }

    hand = pits[cursor] ?? 0;
    pits[cursor] = 0;
    relay += 1;
    relays.push({ pit: cursor, seeds: hand, relay });
    events.push({
      kind: 'relay',
      player,
      pit: cursor,
      seeds: hand,
      message: `The last seed lands in occupied pit ${cursor + 1}; Player ${player + 1} lifts its full ${hand} seeds and relays onward.`,
    });
  }

  let capture: CaptureRecord | null = null;
  const opposite = oppositePit(endPit);
  if (rowOwner(endPit) === player && (pits[opposite] ?? 0) === 2) {
    const capturedPits = playerRow(opponent).filter((pit) => pits[pit] === 2);
    const capturedSeeds = capturedPits.length * 2;
    for (const pit of capturedPits) {
      pits[pit] = 0;
    }
    captured[player] += capturedSeeds;
    capture = {
      landingPit: endPit,
      oppositePit: opposite,
      capturedPits,
      seeds: capturedSeeds,
    };
    events.push({
      kind: 'capture',
      player,
      pit: endPit,
      pits: capturedPits,
      seeds: capturedSeeds,
      message: `Pit ${endPit + 1} is opposite two-seed pit ${opposite + 1}. Player ${player + 1} empties every opponent two-seed pit (${capturedPits.map((pit) => pit + 1).join(', ')}), capturing ${capturedSeeds} seeds.`,
    });
  }

  const hasSeeds: [boolean, boolean] = [
    rowSeedTotal(pits, 0) > 0,
    rowSeedTotal(pits, 1) > 0,
  ];
  const exhausted = !hasSeeds[0] || !hasSeeds[1];
  const finalPits = [...pits];
  const finalCaptured = capturedTuple(captured);
  let sweep: SweepRecord | null = null;
  let result: GameResult = null;

  if (exhausted) {
    const recipient: Player | null = hasSeeds[0] ? 0 : hasSeeds[1] ? 1 : null;
    const remaining = seedTotal(finalPits);
    if (recipient !== null && remaining > 0) {
      const exhaustedPlayer = otherPlayer(recipient);
      finalCaptured[recipient] += remaining;
      finalPits.fill(0);
      sweep = { exhaustedPlayer, recipient, seeds: remaining };
      events.push({
        kind: 'sweep',
        player: recipient,
        seeds: remaining,
        message: `Player ${exhaustedPlayer + 1} has no seeds left. Player ${recipient + 1} sweeps all ${remaining} seeds remaining on the board.`,
      });
    }

    result = resultFor(finalCaptured);
    events.push({
      kind: 'finish',
      seeds: remaining,
      message: result === 'draw'
        ? `Lamlameta ends in a draw at ${finalCaptured[0]} captured seeds each.`
        : `Player ${result + 1} wins Lamlameta, ${finalCaptured[result]}–${finalCaptured[otherPlayer(result)]} captured seeds.`,
    });
  }

  const move: MoveRecord = {
    turn: state.turn,
    player,
    source,
    opening,
    path,
    skipped,
    relays,
    endPit,
    capture,
    sweep,
  };
  const completed: LamlametaState = {
    ...state,
    phase: exhausted ? 'finished' : 'playing',
    pits: finalPits,
    captured: finalCaptured,
    currentPlayer: opponent,
    turn: state.turn + 1,
    result,
    lastMove: move,
  };

  return {
    ok: true,
    state: appendEvents(completed, events),
    events,
  };
}
