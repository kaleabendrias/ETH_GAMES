import {
  appendEvents,
  capturedTuple,
  counterTotal,
  failure,
  initialPits,
  isPit,
  nextPit,
  otherPlayer,
  playerRow,
  rowOwner,
  MAX_RELAY_STEPS,
} from './board';
import type {
  CreateGameOptions,
  GameEvent,
  ModernState,
  Player,
  RuleResult,
  SowingDirection,
} from './types';

function positionKey(
  pits: readonly number[],
  currentPlayer: Player,
  captured: readonly [number, number],
): string {
  return `${currentPlayer}:${captured[0]}:${captured[1]}:${pits.join(',')}`;
}

export function createModernGame(options: CreateGameOptions = {}): ModernState {
  const currentPlayer = options.firstPlayer ?? 0;
  const pits = initialPits();
  return {
    profile: 'modern',
    phase: 'playing',
    pits,
    captured: [0, 0],
    currentPlayer,
    turn: 1,
    result: null,
    positionHistory: [positionKey(pits, currentPlayer, [0, 0])],
    events: [],
  };
}

export function modernLegalPits(state: ModernState, player: Player = state.currentPlayer): number[] {
  if (state.phase !== 'playing') {
    return [];
  }
  return playerRow(player).filter((pit) => (state.pits[pit] ?? 0) > 0);
}

function finishIfExhausted(
  state: ModernState,
  pits: readonly number[],
  captured: readonly [number, number],
  events: GameEvent[],
): ModernState {
  const hasCounters: [boolean, boolean] = [
    playerRow(0).some((pit) => (pits[pit] ?? 0) > 0),
    playerRow(1).some((pit) => (pits[pit] ?? 0) > 0),
  ];

  if (hasCounters[0] && hasCounters[1]) {
    return appendEvents(
      {
        ...state,
        pits,
        captured,
        currentPlayer: otherPlayer(state.currentPlayer),
        turn: state.turn + 1,
      },
      events,
    );
  }

  const finalPits = [...pits];
  const finalCaptured = capturedTuple(captured);
  const remaining = counterTotal(finalPits);
  const recipient: Player | null = hasCounters[0] ? 0 : hasCounters[1] ? 1 : null;
  if (recipient !== null && remaining > 0) {
    finalCaptured[recipient] += remaining;
    finalPits.fill(0);
    events.push({
      kind: 'capture',
      player: recipient,
      counters: remaining,
      message: `Player ${recipient + 1} takes the ${remaining} counters left on the board.`,
    });
  }

  const result = finalCaptured[0] === finalCaptured[1]
    ? 'draw'
    : finalCaptured[0] > finalCaptured[1]
      ? 0
      : 1;
  events.push({
    kind: 'finish',
    message: result === 'draw'
      ? `The modern capture-fours game is a draw at ${finalCaptured[0]} counters each.`
      : `Player ${result + 1} wins the modern capture-fours game, ${Math.max(...finalCaptured)}–${Math.min(...finalCaptured)}.`,
  });

  return appendEvents(
    { ...state, phase: 'finished', pits: finalPits, captured: finalCaptured, result },
    events,
  );
}

export function sowModern(
  state: ModernState,
  source: number,
  direction: SowingDirection = 'anticlockwise',
): RuleResult<ModernState> {
  if (direction !== 'anticlockwise') {
    return failure('wrong-direction', 'Gebeta sowing in this profile is anticlockwise; clockwise sowing is not allowed.');
  }
  if (state.phase !== 'playing') {
    return failure('wrong-phase', 'This game is complete. Start a replay before sowing again.');
  }
  if (!isPit(source)) {
    return failure('invalid-pit', 'Choose one of the twelve pits on the board.');
  }
  if (rowOwner(source) !== state.currentPlayer) {
    return failure('opponent-pit', `Player ${state.currentPlayer + 1} may sow only from their own row.`);
  }
  if ((state.pits[source] ?? 0) === 0) {
    return failure('empty-pit', 'That pit is empty. Choose an occupied pit and lift all of its counters.');
  }

  const player = state.currentPlayer;
  const pits = [...state.pits];
  const captured = capturedTuple(state.captured);
  const events: GameEvent[] = [];
  let hand = pits[source] ?? 0;
  let cursor = source;
  pits[source] = 0;
  events.push({
    kind: 'sow',
    player,
    pit: source,
    counters: hand,
    message: `Player ${player + 1} lifts all ${hand} counters from pit ${source + 1} and sows anticlockwise.`,
  });

  // An exact repeated relay configuration would otherwise lock the browser. The
  // source has no rule for this exceptional state, so it is rejected before any
  // state is committed and disclosed in the digital-interpretation note.
  const seen = new Set<string>();
  let steps = 0;
  let ended = false;

  while (!ended) {
    const signature = `${cursor}:${hand}:${pits.join(',')}`;
    if (seen.has(signature) || steps >= MAX_RELAY_STEPS) {
      return failure(
        'non-terminating-relay',
        'This relay repeats without reaching an empty pit or a capture. The disclosed digital safeguard leaves the board unchanged; choose another pit.',
      );
    }
    seen.add(signature);
    steps += 1;

    cursor = nextPit(cursor);
    hand -= 1;
    pits[cursor] = (pits[cursor] ?? 0) + 1;

    if (pits[cursor] === 4) {
      // The live Gebeta.net account assigns an intermediate four to the hole's
      // owner, but explicitly assigns a last-counter four to the sower.
      const recipient = hand === 0 ? player : rowOwner(cursor);
      pits[cursor] = 0;
      captured[recipient] += 4;
      events.push({
        kind: 'capture',
        player: recipient,
        pit: cursor,
        counters: 4,
        message: hand === 0
          ? `The last counter makes four in pit ${cursor + 1}; Player ${player + 1} captures all four and ends the turn.`
          : `Pit ${cursor + 1} reaches four during the relay; its owner, Player ${recipient + 1}, captures them.`,
      });
      if (hand === 0) {
        ended = true;
      }
      continue;
    }

    if (hand === 0) {
      if (pits[cursor] === 1) {
        events.push({
          kind: 'sow',
          player,
          pit: cursor,
          message: `The last counter lands in empty pit ${cursor + 1}; the turn ends.`,
        });
        ended = true;
      } else {
        hand = pits[cursor] ?? 0;
        pits[cursor] = 0;
        events.push({
          kind: 'relay',
          player,
          pit: cursor,
          counters: hand,
          message: `The last counter lands in occupied pit ${cursor + 1}; Player ${player + 1} lifts its ${hand} counters and relays onward.`,
        });
      }
    }
  }

  const completed = finishIfExhausted(state, pits, captured, events);
  if (completed.phase === 'finished') {
    return { ok: true, state: completed, events };
  }

  const key = positionKey(completed.pits, completed.currentPlayer, completed.captured);
  if (state.positionHistory.includes(key)) {
    const result = completed.captured[0] === completed.captured[1]
      ? 'draw'
      : completed.captured[0] > completed.captured[1]
        ? 0
        : 1;
    const finishEvent: GameEvent = {
      kind: 'finish',
      message: result === 'draw'
        ? 'A whole-turn position repeated; the disclosed digital stalemate safeguard ends the modern game as a draw.'
        : `A whole-turn position repeated; the disclosed digital stalemate safeguard ends the modern game and Player ${result + 1} wins on captured counters.`,
    };
    events.push(finishEvent);
    return {
      ok: true,
      state: appendEvents({ ...completed, phase: 'finished', result }, [finishEvent]),
      events,
    };
  }

  return {
    ok: true,
    state: { ...completed, positionHistory: [...state.positionHistory, key] },
    events,
  };
}
