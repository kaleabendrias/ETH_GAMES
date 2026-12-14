import { Link, useLocation } from 'react-router-dom';
import { buttonClassName } from '../components/Button';
import { usePageTitle } from '../lib/usePageTitle';

export function NotFoundPage() {
  usePageTitle('Page not found');
  const location = useLocation();

  return (
    <div className="not-found-page" data-testid="not-found-page">
      <p className="eyebrow">404 — Not found</p>
      <h1>Page not found</h1>
      <p className="lede">
        No page matches <code>{location.pathname}</code>. It may have moved, or the link
        may be mistyped.
      </p>
      <div className="button-row">
        <Link className={buttonClassName('primary', 'md')} to="/">
          Back to game catalog
        </Link>
        <Link className={buttonClassName('secondary', 'md')} to="/research">
          Browse research archive
        </Link>
      </div>
    </div>
  );
}
