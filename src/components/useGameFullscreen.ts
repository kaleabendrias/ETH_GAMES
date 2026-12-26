import { useEffect, useRef, useState } from 'react';

export function useGameFullscreen() {
  const page = useRef<HTMLElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const [mode, setMode] = useState<'native' | 'window' | null>(null);

  useEffect(() => {
    const sync = () => {
      if (document.fullscreenElement === page.current) setMode('native');
      else setMode((current) => current === 'native' ? null : current);
    };
    document.addEventListener('fullscreenchange', sync);
    return () => document.removeEventListener('fullscreenchange', sync);
  }, []);

  useEffect(() => {
    const view = page.current;
    if (!mode || !view) return;
    const trigger = button.current;
    view.querySelector<HTMLElement>('#play-area')?.focus({ preventScroll: true });
    view.scrollTop = 0;
    // Keep keyboard users inside the game even in browsers without the native API.
    const outside = document.querySelectorAll<HTMLElement>('.site > :not(main)');
    outside.forEach((node) => { node.inert = true; });
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && mode === 'window') setMode(null);
    };
    document.addEventListener('keydown', escape);
    return () => {
      outside.forEach((node) => { node.inert = false; });
      document.removeEventListener('keydown', escape);
      trigger?.focus({ preventScroll: true });
    };
  }, [mode]);

  async function toggle() {
    const view = page.current;
    if (!view) return;
    if (mode === 'window') {
      setMode(null);
    } else if (document.fullscreenElement === view) {
      await document.exitFullscreen().catch(() => {
        if (!document.fullscreenElement) setMode(null);
      });
    } else {
      try {
        await view.requestFullscreen({ navigationUI: 'hide' });
      } catch {
        // iPhone and some embedded browsers only support fullscreen video.
        if (view.isConnected) setMode('window');
      }
    }
  }

  return { page, button, mode, toggle };
}
