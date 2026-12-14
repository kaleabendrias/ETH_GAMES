import { useEffect } from 'react';

const APP_NAME = 'Ethiopian Traditional Games';

export function usePageTitle(title?: string): void {
  useEffect(() => {
    document.title = title === undefined ? APP_NAME : `${title} — ${APP_NAME}`;
  }, [title]);
}
