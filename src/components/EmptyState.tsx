import { useId } from 'react';
import type { ReactNode } from 'react';

export interface EmptyStateProps {
  readonly title: string;
  readonly children: ReactNode;
  readonly actions?: ReactNode;
  readonly eyebrow?: string;
}

export function EmptyState({ title, children, actions, eyebrow }: EmptyStateProps) {
  const titleId = useId();

  return (
    <section className="empty-state" aria-labelledby={titleId} data-testid="empty-state">
      <div className="empty-state__mark" aria-hidden="true">
        <span />
        <span />
        <span />
        <span />
        <span />
        <span />
      </div>
      {eyebrow === undefined ? null : <p className="eyebrow">{eyebrow}</p>}
      <h3 id={titleId} className="empty-state__title">
        {title}
      </h3>
      <div className="empty-state__body">{children}</div>
      {actions === undefined ? null : <div className="button-row">{actions}</div>}
    </section>
  );
}
