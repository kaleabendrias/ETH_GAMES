import type { ReactNode } from 'react';
import { cx } from '../lib/cx';

export type StatusTone = 'neutral' | 'turn' | 'success' | 'warning';

export interface StatusBarProps {
  readonly children: ReactNode;
  readonly label?: string;
  readonly tone?: StatusTone;
  readonly className?: string;
}

/** Live, non-interactive game status line. */
export function StatusBar({ children, label, tone = 'neutral', className }: StatusBarProps) {
  return (
    <div
      className={cx('status-bar', `status-bar--${tone}`, className)}
      role="status"
      aria-live="polite"
      aria-atomic="true"
      data-testid="status-bar"
    >
      {label === undefined ? null : <span className="status-bar__label">{label}</span>}
      <div className="status-bar__message">{children}</div>
    </div>
  );
}
