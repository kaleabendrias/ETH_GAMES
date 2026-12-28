import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { appRoutes } from '../../src/App';

function renderRoute(initialEntry: string) {
  const router = createMemoryRouter(appRoutes, { initialEntries: [initialEntry] });
  render(<RouterProvider router={router} />);
  return router;
}

describe('foundation routing', () => {
  it('separates the playable modules from all 8 pending candidates', async () => {
    renderRoute('/');

    expect(await screen.findByTestId('home-page')).toBeInTheDocument();
    expect(screen.getByText('6 available')).toBeInTheDocument();
    expect(screen.getAllByTestId('pending-game-card')).toHaveLength(8);
    expect(screen.getAllByRole('link', { name: /play game/i }).map((link) => link.getAttribute('href'))).toEqual([
      '/games/gebeta',
      '/games/genna',
      '/games/lamlameta',
      '/games/leyla',
      '/games/senterej',
      '/games/tapata',
    ]);
    expect(screen.queryByTestId('game-root')).not.toBeInTheDocument();
    expect(document.title).toContain('Game catalog');
  });

  it('renders a complete research dossier with verified source links and metadata', async () => {
    renderRoute('/research/anywoli');

    expect(await screen.findByRole('heading', { level: 1, name: 'Anywoli' })).toBeInTheDocument();
    expect(screen.getByTestId('research-entry-page')).toHaveAttribute('data-entry-id', 'anywoli');
    expect(screen.getByRole('heading', { name: '5. Documented rules' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: '10. Acceptance criteria' })).toBeInTheDocument();
    expect(screen.getByText(/Anuak \(Dha Anywaa\)/)).toBeInTheDocument();

    const source = screen.getByRole('link', { name: /Wikipedia, “Anywoli”/ });
    expect(source).toHaveAttribute('href', 'https://en.wikipedia.org/wiki/Anywoli');
    expect(source).toHaveAttribute('target', '_blank');
    expect(source).toHaveAttribute('rel', expect.stringContaining('noopener'));
  });

  it('loads the completed Genna module instead of its former pending page', async () => {
    renderRoute('/games/genna');

    expect(await screen.findByTestId('game-root')).toHaveAttribute('data-game-id', 'genna');
    expect(await screen.findByTestId('genna-setup')).toBeInTheDocument();
    expect(screen.getByTestId('profile-traditional')).toBeChecked();
    expect(screen.getByTestId('profile-exhibition')).not.toBeChecked();
    expect(screen.queryByTestId('pending-game-page')).not.toBeInTheDocument();
  });

  it('loads the completed Lamlameta module instead of its former pending page', async () => {
    renderRoute('/games/lamlameta');

    expect(await screen.findByTestId('game-root')).toHaveAttribute('data-game-id', 'lamlameta');
    expect(await screen.findByTestId('lamlameta-game')).toBeInTheDocument();
    expect(screen.getByTestId('lamlameta-board').querySelectorAll('button')).toHaveLength(24);
    expect(screen.queryByTestId('pending-game-page')).not.toBeInTheDocument();
  });

  it('represents a researched candidate as pending rather than fake gameplay', async () => {
    renderRoute('/games/dabuda');

    expect(await screen.findByTestId('pending-game-page')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'No playable module has been released yet.' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Read rules & acceptance criteria' })).toHaveAttribute(
      'href',
      '/research/dabuda#full-dossier',
    );
    expect(screen.queryByTestId('game-root')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /restart game/i })).not.toBeInTheDocument();
  });

  it('keeps a blocked entry evidence-only and exposes its blocker', async () => {
    renderRoute('/games/donga');

    expect(await screen.findByTestId('blocked-game-page')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'This is not a playable game page.' })).toBeInTheDocument();
    expect(screen.getByText(/Team scoring and overall contest structure are undocumented/)).toBeInTheDocument();
    expect(screen.queryByTestId('game-root')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /restart game/i })).not.toBeInTheDocument();
  });

  it('handles unknown application and research routes with useful 404 actions', async () => {
    const first = renderRoute('/not-a-page');
    expect(await screen.findByTestId('not-found-page')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Browse research archive' })).toHaveAttribute('href', '/research');
    first.dispose();

    const second = renderRoute('/research/not-an-entry');
    expect(await screen.findByTestId('route-error-page')).toHaveAttribute('data-error-status', '404');
    expect(screen.getByRole('heading', { name: 'This page is not in the collection.' })).toBeInTheDocument();
    second.dispose();
  });

  it('supports the mobile menu, keyboard-accessible skip link and route navigation', async () => {
    const user = userEvent.setup();
    renderRoute('/');

    const toggle = await screen.findByTestId('nav-toggle');
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByRole('link', { name: 'Skip to main content' })).toHaveAttribute('href', '#main-content');

    await user.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await user.click(screen.getByRole('link', { name: 'Research' }));
    expect(await screen.findByTestId('research-page')).toBeInTheDocument();
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
  });
});
