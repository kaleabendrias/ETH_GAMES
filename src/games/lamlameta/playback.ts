import type {
  LamlametaState,
  MoveRecord,
  PathStep,
  Player,
  RelayStep,
} from './types';

const MIN_SOWING_MS = 180;
const MAX_SOWING_MS = 420;
const MAX_CAPTURE_SOWING_MS = 350;
const MAX_SWEEP_SOWING_MS = 300;
const DROP_HOLD_MS = 20;
const CAPTURE_TRAVEL_MS = 96;
const SWEEP_TRAVEL_MS = 80;
const OUTCOME_STAGGER_MS = 24;
const SETTLE_HOLD_MS = 24;
const RELAY_HOLD_WEIGHT = 0.18;
const RELAY_LIFT_WEIGHT = 0.27;

export interface DropTiming {
  readonly step: PathStep;
  readonly fromPit: number;
  readonly start: number;
  readonly end: number;
  readonly handBefore: number;
  readonly handAfter: number;
}

export interface RelayTiming {
  readonly relay: RelayStep;
  /** Path drop whose occupied landing caused this lift. */
  readonly afterSequence: number;
  /** The completed drop remains visible until this lift begins. */
  readonly start: number;
  readonly end: number;
}

export interface OutcomeFlight {
  readonly pit: number;
  readonly seeds: number;
  readonly start: number;
  readonly end: number;
}

export interface PlaybackPlan {
  readonly move: MoveRecord;
  readonly initialPits: readonly number[];
  readonly finalPits: readonly number[];
  readonly initialCaptured: readonly [number, number];
  readonly finalCaptured: readonly [number, number];
  readonly drops: readonly DropTiming[];
  readonly relayLifts: readonly RelayTiming[];
  readonly captureFlights: readonly OutcomeFlight[];
  readonly sweepFlights: readonly OutcomeFlight[];
  readonly sowingEnd: number;
  readonly captureStart: number | null;
  readonly captureEnd: number | null;
  readonly sweepStart: number | null;
  readonly sweepEnd: number | null;
  readonly duration: number;
}

export interface PlaybackFrame {
  readonly pits: readonly number[];
  readonly captured: readonly [number, number];
  readonly completedDrops: number;
  readonly arrivedPits: ReadonlySet<number>;
  readonly activePit: number;
  readonly relayPit: number | null;
  readonly captureStarted: boolean;
  readonly captureArrived: boolean;
  readonly sweepStarted: boolean;
  readonly sweepArrived: boolean;
  readonly stage: 'sowing' | 'capture' | 'sweep';
}

export interface SowingActorFrame {
  readonly fromPit: number;
  readonly toPit: number;
  readonly progress: number;
  readonly hand: number;
  readonly sequence: number;
  readonly relayLift: RelayStep | null;
}

export interface MovePlayback {
  readonly id: number;
  readonly plan: PlaybackPlan;
  readonly elapsed: number;
}

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function outcomeStagger(count: number): number {
  return count <= 1 ? 0 : Math.min(6, OUTCOME_STAGGER_MS / (count - 1));
}

function outcomeFlights(
  pits: readonly number[],
  indices: readonly number[],
  start: number,
  travel: number,
): { readonly flights: OutcomeFlight[]; readonly end: number } {
  const stagger = outcomeStagger(indices.length);
  const flights = indices.map((pit, index) => {
    const flightStart = start + index * stagger;
    return {
      pit,
      seeds: pits[pit] ?? 0,
      start: flightStart,
      end: flightStart + travel,
    };
  }).filter((flight) => flight.seeds > 0);
  return {
    flights,
    end: flights.reduce((latest, flight) => Math.max(latest, flight.end), start),
  };
}

/**
 * Translates an accepted, immutable MoveRecord into presentation timestamps.
 * No rule decision is made here: the before/after states remain authoritative.
 */
export function createPlaybackPlan(
  before: LamlametaState,
  after: LamlametaState,
): PlaybackPlan {
  const move = after.lastMove;
  if (move === null) throw new Error('An accepted Lamlameta move is required for playback.');

  const hasCapture = move.capture !== null;
  const hasSweep = move.sweep !== null;
  const sowingCap = hasSweep
    ? MAX_SWEEP_SOWING_MS
    : hasCapture
      ? MAX_CAPTURE_SOWING_MS
      : MAX_SOWING_MS;
  const sowingEnd = Math.min(
    sowingCap,
    Math.max(MIN_SOWING_MS, move.path.length * 16),
  );
  const relayWeight = RELAY_HOLD_WEIGHT + RELAY_LIFT_WEIGHT;
  const totalUnits = Math.max(1, move.path.length + move.relays.length * relayWeight);
  const unit = sowingEnd / totalUnits;
  const drops: DropTiming[] = [];
  const relayLifts: RelayTiming[] = [];
  const initialPits = [...before.pits];
  const postSowPits = [...initialPits];
  postSowPits[move.source] = 0;
  let clock = 0;
  let fromPit = move.source;
  let hand = before.pits[move.source] ?? 0;

  for (const step of move.path) {
    const start = clock;
    clock += unit;
    drops.push({
      step,
      fromPit,
      start,
      end: clock,
      handBefore: hand,
      handAfter: Math.max(0, hand - 1),
    });
    hand = Math.max(0, hand - 1);
    fromPit = step.pit;
    postSowPits[step.pit] = step.resultingCount;

    const nextStep = move.path[step.sequence + 1];
    if (nextStep !== undefined && nextStep.relay > step.relay) {
      const relay = move.relays[step.relay];
      if (relay !== undefined) {
        clock += unit * RELAY_HOLD_WEIGHT;
        const liftStart = clock;
        clock += unit * RELAY_LIFT_WEIGHT;
        relayLifts.push({ relay, afterSequence: step.sequence, start: liftStart, end: clock });
        postSowPits[relay.pit] = 0;
        hand = relay.seeds;
      }
    }
  }

  // postSowPits was built in path/relay order above. This matters when a relay
  // revisits a pit: an old lift must never erase a later accepted drop.
  const captureStart = hasCapture ? sowingEnd + DROP_HOLD_MS : null;
  const captureResult = captureStart === null || move.capture === null
    ? { flights: [] as OutcomeFlight[], end: sowingEnd }
    : outcomeFlights(postSowPits, move.capture.capturedPits, captureStart, CAPTURE_TRAVEL_MS);
  const captureEnd = captureStart === null ? null : captureResult.end;

  // This does not decide what is captured; it locates actors for the recorded sweep.
  const preSweepPits = [...postSowPits];
  if (move.capture !== null) {
    for (const pit of move.capture.capturedPits) preSweepPits[pit] = 0;
  }
  const sweepStart = hasSweep ? (captureEnd ?? sowingEnd) + DROP_HOLD_MS : null;
  const sweepIndices = hasSweep
    ? preSweepPits.flatMap((count, pit) => count > 0 ? [pit] : [])
    : [];
  const sweepResult = sweepStart === null
    ? { flights: [] as OutcomeFlight[], end: sowingEnd }
    : outcomeFlights(preSweepPits, sweepIndices, sweepStart, SWEEP_TRAVEL_MS);
  const sweepEnd = sweepStart === null ? null : sweepResult.end;
  const lastArrival = Math.max(sowingEnd, captureEnd ?? 0, sweepEnd ?? 0);

  return {
    move,
    initialPits,
    finalPits: [...after.pits],
    initialCaptured: [...before.captured],
    finalCaptured: [...after.captured],
    drops,
    relayLifts,
    captureFlights: captureResult.flights,
    sweepFlights: sweepResult.flights,
    sowingEnd,
    captureStart,
    captureEnd,
    sweepStart,
    sweepEnd,
    duration: lastArrival + SETTLE_HOLD_MS,
  };
}

/** Samples counts directly from timestamps, so slow frames never change the result. */
export function samplePlayback(plan: PlaybackPlan, elapsed: number): PlaybackFrame {
  if (elapsed >= plan.duration) {
    return {
      pits: plan.finalPits,
      captured: plan.finalCaptured,
      completedDrops: plan.drops.length,
      arrivedPits: new Set(plan.move.path.map((step) => step.pit)),
      activePit: plan.move.endPit,
      relayPit: null,
      captureStarted: plan.captureStart !== null,
      captureArrived: plan.captureEnd !== null,
      sweepStarted: plan.sweepStart !== null,
      sweepArrived: plan.sweepEnd !== null,
      stage: plan.sweepStart !== null ? 'sweep' : plan.captureStart !== null ? 'capture' : 'sowing',
    };
  }

  const pits = [...plan.initialPits];
  pits[plan.move.source] = 0;
  const captured: [number, number] = [...plan.initialCaptured];
  const arrivedPits = new Set<number>();
  let completedDrops = 0;
  let activePit = plan.move.source;
  let relayPit: number | null = null;
  let liftIndex = 0;

  // Drops and lifts are one ordered event stream. Applying all drops before all
  // lifts would corrupt a pit that is relayed and then receives a later seed.
  for (const drop of plan.drops) {
    if (elapsed < drop.end) break;
    pits[drop.step.pit] = drop.step.resultingCount;
    arrivedPits.add(drop.step.pit);
    activePit = drop.step.pit;
    completedDrops += 1;

    const lift = plan.relayLifts[liftIndex];
    if (lift?.afterSequence !== drop.step.sequence) continue;
    if (elapsed >= lift.start) {
      pits[lift.relay.pit] = 0;
      if (elapsed < lift.end) relayPit = lift.relay.pit;
      liftIndex += 1;
    }
  }

  const capturePlayer: Player = plan.move.player;
  for (const flight of plan.captureFlights) {
    if (elapsed >= flight.start) pits[flight.pit] = 0;
    if (elapsed >= flight.end) captured[capturePlayer] += flight.seeds;
  }
  if (plan.move.sweep !== null) {
    const recipient = plan.move.sweep.recipient;
    for (const flight of plan.sweepFlights) {
      if (elapsed >= flight.start) pits[flight.pit] = 0;
      if (elapsed >= flight.end) captured[recipient] += flight.seeds;
    }
  }

  const captureStarted = plan.captureStart !== null && elapsed >= plan.captureStart;
  const captureArrived = plan.captureEnd !== null && elapsed >= plan.captureEnd;
  const sweepStarted = plan.sweepStart !== null && elapsed >= plan.sweepStart;
  const sweepArrived = plan.sweepEnd !== null && elapsed >= plan.sweepEnd;
  const stage = sweepStarted ? 'sweep' : captureStarted ? 'capture' : 'sowing';

  return {
    pits,
    captured,
    completedDrops,
    arrivedPits,
    activePit,
    relayPit,
    captureStarted,
    captureArrived,
    sweepStarted,
    sweepArrived,
    stage,
  };
}

/** One persistent actor follows every accepted path segment and relay lift. */
export function sowingActorAt(plan: PlaybackPlan, elapsed: number): SowingActorFrame {
  const drops = plan.drops;
  const currentIndex = drops.findIndex((drop) => elapsed >= drop.start && elapsed < drop.end);
  if (currentIndex >= 0) {
    const drop = drops[currentIndex];
    if (drop !== undefined) {
      return {
        fromPit: drop.fromPit,
        toPit: drop.step.pit,
        progress: clamp01((elapsed - drop.start) / Math.max(1, drop.end - drop.start)),
        hand: drop.handBefore,
        sequence: drop.step.sequence,
        relayLift: null,
      };
    }
  }

  const relayLift = plan.relayLifts.find((lift) => elapsed >= lift.start && elapsed < lift.end);
  if (relayLift !== undefined) {
    return {
      fromPit: relayLift.relay.pit,
      toPit: relayLift.relay.pit,
      progress: clamp01((elapsed - relayLift.start) / Math.max(1, relayLift.end - relayLift.start)),
      hand: relayLift.relay.seeds,
      sequence: plan.move.path.findLastIndex((step) => step.relay === relayLift.relay.relay - 1),
      relayLift: relayLift.relay,
    };
  }

  const completed = drops.filter((drop) => elapsed >= drop.end).at(-1);
  if (completed !== undefined) {
    const next = drops[completed.step.sequence + 1];
    return {
      fromPit: completed.step.pit,
      toPit: next?.step.pit ?? completed.step.pit,
      progress: 0,
      hand: completed.handAfter,
      sequence: completed.step.sequence,
      relayLift: null,
    };
  }

  return {
    fromPit: plan.move.source,
    toPit: drops[0]?.step.pit ?? plan.move.source,
    progress: 0,
    hand: plan.initialPits[plan.move.source] ?? 0,
    sequence: 0,
    relayLift: null,
  };
}

export function playbackDescription(plan: PlaybackPlan, elapsed: number): string {
  const frame = samplePlayback(plan, elapsed);
  if (frame.stage === 'sweep') {
    const seeds = plan.move.sweep?.seeds ?? 0;
    return frame.sweepArrived
      ? `Sweep arrived · ${seeds} seeds to Player ${(plan.move.sweep?.recipient ?? 0) + 1}.`
      : `Sweep travel · ${seeds} seeds to Player ${(plan.move.sweep?.recipient ?? 0) + 1}.`;
  }
  if (frame.stage === 'capture') {
    const seeds = plan.move.capture?.seeds ?? 0;
    return frame.captureArrived
      ? `Capture arrived · ${seeds} seeds to Player ${plan.move.player + 1}.`
      : `Capture travel · ${seeds} seeds to Player ${plan.move.player + 1}.`;
  }
  if (frame.relayPit !== null) {
    const relay = plan.relayLifts.find((lift) => lift.relay.pit === frame.relayPit && elapsed < lift.end);
    return `Relay lift · ${relay?.relay.seeds ?? 0} seeds from pit ${frame.relayPit + 1}.`;
  }
  if (frame.completedDrops >= plan.move.path.length) {
    return `Final drop · pit ${plan.move.endPit + 1}.`;
  }
  return `Ordered sowing · drop ${frame.completedDrops}/${plan.move.path.length} · pit ${frame.activePit + 1}.`;
}
