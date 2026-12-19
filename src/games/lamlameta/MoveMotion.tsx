import { useLayoutEffect, useRef } from 'react';
import { sowingActorAt } from './playback';
import type { OutcomeFlight, PlaybackPlan } from './playback';

interface FlightActorProps {
  readonly className: string;
  readonly kind: 'sowing' | 'capture' | 'sweep';
  readonly fromPit: number;
  readonly toPit: number | null;
  readonly fromElement: HTMLElement | null;
  readonly toElement: HTMLElement | null;
  readonly progress: number;
  readonly label: string;
  readonly sequence?: number;
  readonly relay?: boolean;
}

function center(element: HTMLElement): { readonly x: number; readonly y: number } {
  const box = element.getBoundingClientRect();
  return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
}

function FlightActor({
  className,
  kind,
  fromPit,
  toPit,
  fromElement,
  toElement,
  progress,
  label,
  sequence,
  relay = false,
}: FlightActorProps) {
  const actorRef = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const actor = actorRef.current;
    if (actor === null) return;
    if (fromElement === null || toElement === null) {
      actor.style.opacity = '0';
      return;
    }
    const from = center(fromElement);
    const to = center(toElement);
    const eased = progress * progress * (3 - 2 * progress);
    const distance = Math.hypot(to.x - from.x, to.y - from.y);
    const arc = Math.sin(Math.PI * progress) * Math.min(18, 7 + distance * 0.04);
    const relayLift = relay ? Math.sin(Math.PI * progress) * 8 : 0;
    const x = from.x + (to.x - from.x) * eased;
    const y = from.y + (to.y - from.y) * eased - arc - relayLift;
    actor.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`;
    actor.style.opacity = String(kind === 'sowing' ? 1 : 1 - progress * 0.35);
  }, [fromElement, toElement, kind, progress, relay]);

  return (
    <span
      ref={actorRef}
      className={className}
      data-seed-flight={kind}
      data-sowing-motion={kind === 'sowing' ? 'true' : undefined}
      data-capture-flight={kind === 'capture' ? 'true' : undefined}
      data-sweep-flight={kind === 'sweep' ? 'true' : undefined}
      data-from-pit={fromPit + 1}
      data-to-pit={toPit === null ? undefined : toPit + 1}
      data-path-sequence={sequence === undefined ? undefined : sequence + 1}
      data-relay-lift={relay || undefined}
      data-flight-progress={progress.toFixed(3)}
    >
      <span className="lamlameta-seed-flight__pebbles">
        <i />
        <i />
        {kind === 'sowing' ? <i /> : null}
      </span>
      <strong>{label}</strong>
    </span>
  );
}

function scoreTarget(player: number): HTMLElement | null {
  return document.querySelector<HTMLElement>(
    `[data-testid="scoreboard"] tbody tr:nth-child(${player + 1}) td`,
  );
}

function OutcomeActors({
  flights,
  elapsed,
  kind,
  player,
  pitElements,
}: {
  readonly flights: readonly OutcomeFlight[];
  readonly elapsed: number;
  readonly kind: 'capture' | 'sweep';
  readonly player: number;
  readonly pitElements: readonly (HTMLButtonElement | null)[];
}) {
  return flights.map((flight) => {
    if (elapsed < flight.start) return null;
    const progress = Math.max(0, Math.min(1,
      (elapsed - flight.start) / Math.max(1, flight.end - flight.start),
    ));
    return (
      <FlightActor
        key={`${kind}-${flight.pit}`}
        className={`lamlameta-seed-flight lamlameta-seed-flight--${kind}`}
        kind={kind}
        fromPit={flight.pit}
        toPit={null}
        fromElement={pitElements[flight.pit] ?? null}
        toElement={scoreTarget(player)}
        progress={progress}
        label={`${kind === 'capture' ? 'Capture' : 'Sweep'} +${flight.seeds}`}
      />
    );
  });
}

export function MoveMotion({
  plan,
  elapsed,
  pitElements,
}: {
  readonly plan: PlaybackPlan;
  readonly elapsed: number;
  readonly pitElements: readonly (HTMLButtonElement | null)[];
}) {
  const sowing = sowingActorAt(plan, elapsed);
  const capture = plan.move.capture;
  const sweep = plan.move.sweep;

  return (
    <div
      className="lamlameta-motion-layer"
      aria-hidden="true"
      data-testid="lamlameta-motion-layer"
      data-move-turn={plan.move.turn}
      data-path-length={plan.move.path.length}
    >
      <FlightActor
        key="sowing-hand"
        className={`lamlameta-seed-flight lamlameta-seed-flight--sowing${sowing.relayLift === null ? '' : ' is-relaying'}`}
        kind="sowing"
        fromPit={sowing.fromPit}
        toPit={sowing.toPit}
        fromElement={pitElements[sowing.fromPit] ?? null}
        toElement={pitElements[sowing.toPit] ?? null}
        progress={sowing.progress}
        sequence={sowing.sequence}
        relay={sowing.relayLift !== null}
        label={sowing.relayLift !== null
          ? `Relay ${sowing.relayLift.seeds}`
          : sowing.hand > 0
            ? `${sowing.hand} in hand`
            : 'Last seed'}
      />
      {capture === null ? null : (
        <OutcomeActors
          flights={plan.captureFlights}
          elapsed={elapsed}
          kind="capture"
          player={plan.move.player}
          pitElements={pitElements}
        />
      )}
      {sweep === null ? null : (
        <OutcomeActors
          flights={plan.sweepFlights}
          elapsed={elapsed}
          kind="sweep"
          player={sweep.recipient}
          pitElements={pitElements}
        />
      )}
    </div>
  );
}
