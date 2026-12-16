import { useEffect, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import { Button } from '../../components/Button';
import type { Vector } from './types';

type Direction = 'up' | 'down' | 'left' | 'right';

const DIRECTION_VECTOR: Record<Direction, Vector> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

export function GennaControls({
  disabled,
  shield,
  onTouchMove,
  onStrike,
  onPass,
  onShield,
  onSwitch,
}: {
  readonly disabled: boolean;
  readonly shield: boolean;
  readonly onTouchMove: (move: Vector) => void;
  readonly onStrike: () => void;
  readonly onPass: () => void;
  readonly onShield: () => void;
  readonly onSwitch: () => void;
}) {
  const pointers = useRef(new Map<number, Direction>());
  const activeRef = useRef<ReadonlySet<Direction>>(new Set());
  const [active, setActive] = useState<ReadonlySet<Direction>>(new Set());

  const commitActive = (next: ReadonlySet<Direction>) => {
    activeRef.current = next;
    setActive(next);
    publish(next);
  };

  const publish = (directions: ReadonlySet<Direction>) => {
    let x = 0;
    let y = 0;
    for (const direction of directions) {
      x += DIRECTION_VECTOR[direction].x;
      y += DIRECTION_VECTOR[direction].y;
    }
    onTouchMove({ x, y });
  };

  useEffect(() => {
    if (disabled) {
      pointers.current.clear();
      activeRef.current = new Set();
      setActive(new Set());
      onTouchMove({ x: 0, y: 0 });
    }
  }, [disabled, onTouchMove]);

  const updateDirection = (direction: Direction, pressed: boolean) => {
    const next = new Set(activeRef.current);
    if (pressed) next.add(direction);
    else next.delete(direction);
    commitActive(next);
  };

  const pointerDown = (event: ReactPointerEvent<HTMLButtonElement>, direction: Direction) => {
    if (disabled) return;
    event.preventDefault();
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Pointer capture is an enhancement; release/cancel handlers still clear input.
    }
    pointers.current.set(event.pointerId, direction);
    const next = new Set(activeRef.current);
    next.add(direction);
    commitActive(next);
  };

  const pointerUp = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const direction = pointers.current.get(event.pointerId);
    pointers.current.delete(event.pointerId);
    if (direction === undefined) return;
    const next = new Set(activeRef.current);
    const stillHeld = [...pointers.current.values()].includes(direction);
    if (!stillHeld) next.delete(direction);
    commitActive(next);
  };

  const directionButton = (direction: Direction, glyph: string, className: string) => (
    <button
      type="button"
      className={`genna-direction ${className}`}
      aria-label={`Move ${direction}`}
      aria-pressed={active.has(direction)}
      disabled={disabled}
      onPointerDown={(event) => pointerDown(event, direction)}
      onPointerUp={pointerUp}
      onPointerCancel={pointerUp}
      onLostPointerCapture={pointerUp}
      onKeyDown={(event) => {
        if ((event.key === ' ' || event.key === 'Enter') && !event.repeat) {
          event.preventDefault();
          updateDirection(direction, true);
        }
      }}
      onKeyUp={(event) => {
        if (event.key === ' ' || event.key === 'Enter') {
          event.preventDefault();
          updateDirection(direction, false);
        }
      }}
      data-testid={`move-${direction}`}
    >
      <span aria-hidden="true">{glyph}</span>
      <span className="visually-hidden">{direction}</span>
    </button>
  );

  return (
    <section className="genna-controls" aria-label="Arcade match controls" data-testid="touch-controls">
      <div className="genna-dpad" role="group" aria-label="Hold a direction to move">
        {directionButton('up', '↑', 'genna-direction--up')}
        {directionButton('left', '←', 'genna-direction--left')}
        <span className="genna-dpad__centre" aria-hidden="true">MOVE</span>
        {directionButton('right', '→', 'genna-direction--right')}
        {directionButton('down', '↓', 'genna-direction--down')}
      </div>
      <div className="genna-action-pad">
        <Button className="genna-action genna-action--strike" onClick={onStrike} disabled={disabled} data-testid="strike-button">
          <span>Strike</span><kbd>Space</kbd>
        </Button>
        <Button className="genna-action" variant="secondary" onClick={onPass} disabled={disabled} data-testid="pass-button">
          <span>Pass</span><kbd>E</kbd>
        </Button>
        <Button
          className="genna-action genna-action--small"
          variant={shield ? 'primary' : 'secondary'}
          onClick={onShield}
          disabled={disabled}
          aria-pressed={shield}
          data-testid="shield-button"
        >
          Shield {shield ? 'on' : 'off'}<kbd>Shift</kbd>
        </Button>
        <Button className="genna-action genna-action--small" variant="ghost" onClick={onSwitch} disabled={disabled} data-testid="switch-button">
          Switch player<kbd>Q</kbd>
        </Button>
      </div>
    </section>
  );
}
