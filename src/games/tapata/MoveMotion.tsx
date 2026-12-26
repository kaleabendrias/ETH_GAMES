import { useContext, useEffect, useRef, useState } from 'react';
import { GameSound } from '../../components/GameSound';
import type { Flight } from './engine';

interface Playback {
  readonly flights: readonly Flight[];
  readonly index: number;
  readonly step: number;
}

/** The engine has already accepted the whole move. Only presentation is timed. */
export function useFlight() {
  const [playback, setPlayback] = useState<Playback | null>(null);
  const play = useContext(GameSound);
  const actor = useRef<HTMLSpanElement>(null);
  const current = playback?.flights[playback.index];
  const begin = (flights: readonly Flight[]) => {
    if (!flights.length || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      play(flights.some((f) => f.kind === 'capture') ? 'capture' : 'seed');
      return;
    }
    setPlayback({ flights, index: 0, step: Math.max(60, Math.min(200, 1750 / flights.length)) });
  };

  useEffect(() => {
    const node = actor.current;
    const board = node?.parentElement;
    if (!playback || !current || !node || !board) return;
    const { index, flights, step } = playback;
    const { from, to, via, kind } = current;
    const duration = kind === 'capture' ? 420 : via !== null ? 470 : step;
    const media = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const stop = () => setPlayback(null);
    if (media?.matches) { stop(); return; }
    media?.addEventListener('change', stop);
    let handle = 0;
    const start = performance.now();
    const frame = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - start) / duration));
      const origin = board.getBoundingClientRect();
      const point = (id: number) => {
        const target = board.querySelector<HTMLElement>(`[data-pit="${id}"] .ta-well`)!.getBoundingClientRect();
        return [target.x + target.width / 2 - origin.x, target.y + target.height / 2 - origin.y] as const;
      };
      const [x1, y1] = point(via !== null && t >= .38 ? via : from);
      const [x2, y2] = point(via !== null && t < .38 ? via : to);
      const phase = via === null ? t : t < .38 ? t / .38 : (t - .38) / .62;
      const progress = phase * phase * (3 - 2 * phase);
      const lift = Math.sin(Math.PI * phase);
      const x = x1 + (x2 - x1) * progress;
      const y = y1 + (y2 - y1) * progress - lift * (via !== null ? 32 : 14);
      node.style.transform = `translate3d(${x}px,${y}px,0) translate(-50%,-50%) scale(${1 + lift * .4})`;
      if (t < 1) {
        handle = requestAnimationFrame(frame);
      } else {
        play(kind === 'capture' ? 'capture' : 'seed');
        setPlayback(index + 1 < flights.length ? { ...playback, index: index + 1 } : null);
      }
    };
    frame(start);
    return () => {
      cancelAnimationFrame(handle);
      media?.removeEventListener('change', stop);
    };
  }, [current, playback, play]);

  const layer = current && <span ref={actor} className="ta-flight" aria-hidden="true"
    data-testid="tapata-flight" data-kind={current.kind} data-from={current.from}
    data-to={current.to} data-via={current.via ?? undefined}>
    {current.kind === 'capture' && <b>+{current.amount}</b>}
  </span>;
  return { begin, current, layer };
}
