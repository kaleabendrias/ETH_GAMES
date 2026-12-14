import { isRouteErrorResponse, Link, useRouteError } from 'react-router-dom';
import { BrandMark } from './BrandMark';
import { buttonClassName } from './Button';
import { usePageTitle } from '../lib/usePageTitle';

export function RouteErrorPage() {
  const error = useRouteError();
  const routeResponse = isRouteErrorResponse(error) ? error : null;
  const notFound = routeResponse?.status === 404;
  usePageTitle(notFound ? 'Page not found' : 'Something went wrong');

  return (
    <main
      className="error-page"
      id="main-content"
      tabIndex={-1}
      data-testid="route-error-page"
      data-error-status={routeResponse?.status}
    >
      <div className="error-page__card" role={notFound ? undefined : 'alert'}>
        <BrandMark />
        <p className="eyebrow">{notFound ? '404 — Not found' : 'Unexpected error'}</p>
        <h1>{notFound ? 'This page is not in the collection.' : 'Something went wrong'}</h1>
        <p>
          {notFound
            ? 'The requested research entry or page does not exist. Return to the catalog or browse the complete evidence archive.'
            : 'A page or game module could not be loaded. No game state has been saved. You can reload or return to the catalog.'}
        </p>
        {routeResponse === null ? null : (
          <p className="error-page__status">
            Router status: {routeResponse.status} {routeResponse.statusText}
          </p>
        )}
        <div className="button-row">
          <Link className={buttonClassName('primary', 'md')} to="/">
            Back to game catalog
          </Link>
          <Link className={buttonClassName('secondary', 'md')} to="/research">
            Browse research archive
          </Link>
          {notFound ? null : (
            <button
              type="button"
              className={buttonClassName('ghost', 'md')}
              onClick={() => window.location.reload()}
            >
              Reload page
            </button>
          )}
        </div>
      </div>
    </main>
  );
}
