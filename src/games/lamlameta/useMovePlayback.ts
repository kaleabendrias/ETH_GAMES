import { useCallback, useEffect, useRef, useState } from 'react';
import { createPlaybackPlan } from './playback';
import type { MovePlayback } from './playback';
import type { LamlametaState } from './types';

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

function supportsVisiblePlayback(): boolean {
  return typeof window !== 'undefined'
    && typeof window.matchMedia === 'function'
    && typeof window.requestAnimationFrame === 'function'
    && typeof document.getAnimations === 'function';
}

function prefersImmediateSettlement(): boolean {
  return !supportsVisiblePlayback() || window.matchMedia(REDUCED_MOTION_QUERY).matches;
}

/**
 * Owns only visual playback. The accepted game state is committed by the caller
 * before this hook starts, and completion never calculates or advances a turn.
 */
export function useMovePlayback() {
  const [playback, setPlayback] = useState<MovePlayback | null>(null);
  const playbackRef = useRef<MovePlayback | null>(null);
  const frameRef = useRef<number | null>(null);
  const generationRef = useRef(0);
  const immediateRef = useRef(prefersImmediateSettlement());

  const cancel = useCallback(() => {
    generationRef.current += 1;
    if (frameRef.current !== null && typeof window.cancelAnimationFrame === 'function') {
      window.cancelAnimationFrame(frameRef.current);
    }
    frameRef.current = null;
    playbackRef.current = null;
    setPlayback(null);
  }, []);

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return undefined;
    const media = window.matchMedia(REDUCED_MOTION_QUERY);
    const update = () => {
      immediateRef.current = media.matches || !supportsVisiblePlayback();
      if (media.matches) cancel();
    };
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, [cancel]);

  useEffect(() => () => {
    generationRef.current += 1;
    if (frameRef.current !== null && typeof window.cancelAnimationFrame === 'function') {
      window.cancelAnimationFrame(frameRef.current);
    }
    frameRef.current = null;
    playbackRef.current = null;
  }, []);

  const start = useCallback((before: LamlametaState, after: LamlametaState) => {
    if (immediateRef.current || playbackRef.current !== null) return;

    if (frameRef.current !== null) window.cancelAnimationFrame(frameRef.current);
    const id = generationRef.current + 1;
    generationRef.current = id;
    const initial: MovePlayback = {
      id,
      plan: createPlaybackPlan(before, after),
      elapsed: 0,
    };
    playbackRef.current = initial;
    setPlayback(initial);
    const startedAt = performance.now();

    const tick = (now: number) => {
      if (generationRef.current !== id || playbackRef.current?.id !== id) return;
      const elapsed = Math.max(0, now - startedAt);
      if (elapsed >= initial.plan.duration) {
        frameRef.current = null;
        playbackRef.current = null;
        setPlayback(null);
        return;
      }
      const next: MovePlayback = { ...initial, elapsed };
      playbackRef.current = next;
      setPlayback(next);
      frameRef.current = window.requestAnimationFrame(tick);
    };

    frameRef.current = window.requestAnimationFrame(tick);
  }, []);

  const canAcceptMove = useCallback(() => playbackRef.current === null, []);

  return { playback, cancel, start, canAcceptMove };
}
