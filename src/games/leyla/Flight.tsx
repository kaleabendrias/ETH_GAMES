import { useContext, useLayoutEffect, useRef, useState } from 'react';
import { GameSound } from '../../components/GameSound';
import { holes, opposite, rowOf } from './engine';
import type { LeylaState, Move } from './engine';

interface Transit {
  readonly before: LeylaState;
  readonly move: Move;
  readonly collecting: boolean;
}
interface Actor {
  from: number;
  to: number;
  bank: boolean;
  count?: number;
}

function Token({ actor, t }: { actor: Actor; t: number }) {
  const token = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const node = token.current;
    const area = node?.closest('.leyla-game');
    if (!area || !node) return;
    const origin = area.getBoundingClientRect();
    const rect = (selector: string) => area.querySelector(selector)!.getBoundingClientRect();
    const from = rect(`[data-pit="${actor.from}"] .ly-bowl`);
    const to = rect(actor.bank ? `[data-bank="${actor.to}"]` : `[data-pit="${actor.to}"] .ly-bowl`);
    const u = t * t * (3 - 2 * t);
    const lift = Math.sin(Math.PI * t);
    const x = from.x + from.width / 2;
    const y = from.y + from.height / 2;
    const left = x + (to.x + to.width / 2 - x) * u - origin.x;
    const top = y + (to.y + to.height / 2 - y) * u - origin.y - lift * (actor.bank ? 45 : 14);
    node.style.transform = `translate3d(${left}px,${top}px,0) translate(-50%,-50%) scale(${1 + lift * .32})`;
  }, [actor, t]);
  return <span className="ly-flight" ref={token} data-from={actor.from} data-to={actor.to}
    data-kind={actor.bank ? 'take' : 'sow'}>{actor.count && <b>+{actor.count}</b>}</span>;
}

/** Render only the animating layer on the frame clock. The board receives one
 * update per drop, while the engine commits the whole turn synchronously. */
export function Flight({ transit, onStep, onEnd }: {
  transit: Transit;
  onStep: (step: number) => void;
  onEnd: () => void;
}) {
  const play = useContext(GameSound);
  const [elapsed, setElapsed] = useState(0);
  const { move, before, collecting } = transit;
  const step = Math.min(190, 1560 / move.drops.length);
  const landing = step * move.drops.length;
  const gather = landing + (move.taken ? 390 : 0);
  const duration = gather + (collecting ? 460 : 0);
  useLayoutEffect(() => {
    const media = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const start = performance.now();
    let raf = 0;
    let last = -1;
    let soundTime = -100;
    const tick = (now: number) => {
      const ms = Math.max(0, now - start);
      const index = ms < landing ? Math.floor(ms / step) : move.drops.length;
      if (index !== last) {
        if (index === move.drops.length && (move.claimed || move.taken || collecting)) play('capture');
        else if (ms - soundTime > 75) { play('seed'); soundTime = ms; }
        last = index;
        onStep(index);
      }
      if (ms >= duration || media?.matches) { onEnd(); return; }
      setElapsed(ms);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    media?.addEventListener('change', onEnd);
    return () => {
      cancelAnimationFrame(raf);
      media?.removeEventListener('change', onEnd);
    };
  }, [collecting, duration, landing, move, onEnd, onStep, play, step]);
  const index = Math.floor(elapsed / step);
  const drop = move.drops[index];
  const actors: Actor[] = [];
  let t = 0;
  if (drop) {
    t = elapsed / step - index;
    actors.push({ from: drop.from, to: drop.to, bank: false });
  } else if (elapsed < gather) {
    t = (elapsed - landing) / 390;
    actors.push({ from: move.target, to: move.player, bank: true, count: move.taken });
  } else if (collecting) {
    t = (elapsed - gather) / 460;
    for (const id of holes) {
      const count = move.finalPits[id]!;
      if (count === 0) continue;
      const to = move.claimed && (id === move.target || id === opposite(move.target))
        ? move.player : before.claims[id] ?? rowOf(id);
      actors.push({ from: id, to, bank: true });
    }
  }
  return <div aria-hidden="true" className="ly-motion" data-testid="leyla-motion">
    {actors.map((actor) => <Token key={actor.from} actor={actor} t={t} />)}
  </div>;
}
export type { Transit };
