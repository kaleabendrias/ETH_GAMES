import { useId } from 'react';
import type { ReactNode } from 'react';
import { Badge } from './Badge';
import { Button } from './Button';
import type { BadgeTone } from '../types/ui';

export type ResultStatus = 'win' | 'loss' | 'draw' | 'complete';

const statusPresentation: Record<ResultStatus, { readonly label: string; readonly tone: BadgeTone }> = {
  win: { label: 'Win', tone: 'positive' },
  loss: { label: 'Loss', tone: 'danger' },
  draw: { label: 'Draw', tone: 'neutral' },
  complete: { label: 'Complete', tone: 'info' },
};

export interface ResultPanelProps {
  readonly status: ResultStatus;
  readonly title: string;
  readonly children?: ReactNode;
  readonly onRestart?: () => void;
  readonly restartLabel?: string;
}

/**
 * Shared result surface for any game. A game owns its scoring rules; this
 * component only presents a settled outcome and an optional replay action.
 */
export function ResultPanel({
  status,
  title,
  children,
  onRestart,
  restartLabel = 'Play again',
}: ResultPanelProps) {
  const titleId = useId();
  const presentation = statusPresentation[status];

  return (
    <section
      className="result-panel"
      data-testid="result-panel"
      aria-live="polite"
      aria-labelledby={titleId}
      data-result-status={status}
    >
      <Badge tone={presentation.tone}>{presentation.label}</Badge>
      <h2 id={titleId}>{title}</h2>
      {children === undefined ? null : <div className="result-panel__body">{children}</div>}
      {onRestart === undefined ? null : (
        <Button variant="primary" onClick={onRestart}>
          {restartLabel}
        </Button>
      )}
    </section>
  );
}
