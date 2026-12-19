import { GameSound } from '../../components/GameSound';
import { openingPath } from './pankhurst';
import { useContext, useLayoutEffect, useRef } from 'react';
import { nextPit } from './board';
import type { GameEvent } from './types';

export function SeedTrail({ events }: { readonly events: readonly GameEvent[] }) {
  const play = useContext(GameSound);
  const seed = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const bead = seed.current;
    const board = bead?.parentElement;
    if (!board || !bead?.animate || !events.length) return;
    const pit = (id: number) => board.querySelector<HTMLElement>(`[data-pit="${id}"]`);
    const path: number[] = [];
    const captures: number[] = [];
    for (const event of events) {
      if (event.pit === undefined) continue;
      if (event.kind === 'capture' || event.kind === 'weg' || event.kind === 'opening') {
        captures.push(event.pit);
      }
      if ((event.kind === 'sow' || event.kind === 'relay') && event.counters) {
        let cursor = event.pit;
        if (!path.length) path.push(cursor);
        for (let i = 0; i < event.counters; i++) {
          cursor = nextPit(cursor);
          path.push(cursor);
        }
      }
    }
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const animations: Animation[] = [];
    const duration = reduced ? 0 : Math.min(1750, (path.length - 1) * 130);
    if (captures.length) play('capture');
    else if (path.length) play('seed');
    const opening = events.find((event) => event.kind === 'opening');
    const bounds = board.getBoundingClientRect();
    const position = (id: number) => {
      const rect = pit(id)!.getBoundingClientRect();
      const x = (rect.x + rect.width / 2 - bounds.x) / bounds.width * 100;
      const y = (rect.y + rect.height / 2 - bounds.y) / bounds.height * 100;
      return { transform: `translate(${x}%, ${y}%)` };
    };
    if (opening?.player !== undefined && !reduced) {
      const order = openingPath(opening.player);
      // Transfer pairs in order, then place the counter held from the first pit.
      const frames = [...order.slice(1), order[0]!, order[0]!, order.at(-1)!].map((id, i) => ({
        ...position(id), easing: i % 2 ? 'step-end' : 'ease-out',
      }));
      animations.push(bead.animate(frames, 1350));
    }
    if (duration > 0) {
      const frames = path.map(position);
      animations.push(bead.animate(frames, duration));
      // One animation per pit, even on long relay turns.
      for (const id of new Set(path)) {
        const frames: Keyframe[] = path.map((step) => ({
          filter: step === id ? 'brightness(1.65)' : 'brightness(1)',
        }));
        animations.push(pit(id)!.animate(frames, duration));
      }
    }
    for (const id of new Set(captures)) {
      animations.push(pit(id)!.animate(
        [{ outline: '4px solid #ffe694' }, { outline: '4px solid #ffe69400' }],
        { delay: opening && !reduced ? 1350 : Math.max(0, duration), duration: 720 },
      ));
    }
    return () => animations.forEach((animation) => animation.cancel());
  }, [events, play]);
  return <span ref={seed} className="seed-trail" aria-hidden="true" />;
}
