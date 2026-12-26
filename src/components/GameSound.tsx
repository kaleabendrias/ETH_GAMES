import { createContext, useCallback, useEffect, useRef, useState } from 'react';
import { Icon } from './Icon';
import { Button } from './Button';

type Cue = 'seed' | 'piece' | 'capture' | 'tap' | 'goal';
type Play = (cue: Cue, delay?: number) => void;
export const GameSound = createContext<Play>(() => undefined);

// Short, synthesized impacts. Each game owns its audio lifetime.
const notes: Record<Cue, readonly number[]> = {
  seed: [740], piece: [235, 380], capture: [392, 587], tap: [170, 260], goal: [392, 494, 587, 784],
};

export function useGameSound() {
  const audio = useRef<AudioContext | null>(null);
  const [enabled, setEnabled] = useState(false);
  const play = useCallback<Play>((cue, delay = 0) => {
    const context = audio.current;
    if (!context || context.state !== 'running') return;
    notes[cue].forEach((pitch, index) => {
      const musical = cue === 'goal' || cue === 'capture';
      const start = context.currentTime + delay + index * (musical ? .085 : .02);
      const end = start + (musical ? .34 : .095);
      const tone = context.createOscillator();
      const gain = context.createGain();
      tone.type = musical ? 'sine' : 'triangle';
      tone.frequency.setValueAtTime(pitch, start);
      if (!musical) tone.frequency.exponentialRampToValueAtTime(pitch / 2, end);
      gain.gain.setValueAtTime(.0001, start);
      gain.gain.exponentialRampToValueAtTime(.08, start + .004);
      gain.gain.exponentialRampToValueAtTime(.0001, end);
      tone.connect(gain).connect(context.destination);
      tone.start(start);
      tone.stop(end);
    });
  }, []);
  useEffect(() => () => { void audio.current?.close(); }, []);
  const toggle = async () => {
    if (audio.current) {
      void audio.current.close();
      audio.current = null;
      setEnabled(false);
      return;
    }
    try {
      const context = new AudioContext();
      audio.current = context;
      await context.resume();
      if (audio.current === context) {
        setEnabled(true);
        play('piece');
      }
    } catch {
      void audio.current?.close();
      audio.current = null;
    }
  };
  const control = typeof AudioContext === 'undefined' ? null :
    <Button variant="secondary" onClick={toggle} aria-pressed={enabled}
      title={enabled ? 'Mute sound' : 'Enable sound'} aria-label={enabled ? 'Sound on' : 'Sound off'}>
      <Icon name={enabled ? 'volume' : 'mute'} />
    </Button>;
  return { control, play };
}
