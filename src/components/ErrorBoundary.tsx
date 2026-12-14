import { Component } from 'react';
import type { ErrorInfo, ReactNode } from 'react';
import { BrandMark } from './BrandMark';

export interface ErrorBoundaryProps {
  readonly children: ReactNode;
  readonly fallback?: ReactNode;
}

interface ErrorBoundaryState {
  readonly hasError: boolean;
}

/**
 * Last-resort boundary for errors outside the router's own errorElement.
 * Route-level errors are handled by RouteErrorPage.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  override state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Unhandled application error', error, info.componentStack);
  }

  private readonly reset = (): void => {
    this.setState({ hasError: false });
  };

  override render(): ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    if (this.props.fallback !== undefined) {
      return this.props.fallback;
    }

    return (
      <main className="error-page" id="main-content" tabIndex={-1} role="alert">
        <div className="error-page__card">
          <BrandMark />
          <p className="eyebrow">Something went wrong</p>
          <h1>The collection could not be displayed</h1>
          <p>
            An unexpected error stopped the application. No game state has been saved.
            You can try again or reload the page.
          </p>
          <div className="button-row">
            <button type="button" className="button button--primary" onClick={this.reset}>
              Try again
            </button>
            <button
              type="button"
              className="button button--secondary"
              onClick={() => window.location.reload()}
            >
              Reload page
            </button>
          </div>
        </div>
      </main>
    );
  }
}
