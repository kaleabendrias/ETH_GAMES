import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { appRoutes } from '../../src/App';

function renderArchive(initialEntry = '/research') {
  const router = createMemoryRouter(appRoutes, { initialEntries: [initialEntry] });
  render(<RouterProvider router={router} />);
  return router;
}

describe('research archive browsing', () => {
  it('lists all 28 entries and narrows results using shareable search parameters', async () => {
    const user = userEvent.setup();
    const router = renderArchive();

    expect(await screen.findAllByTestId('research-entry')).toHaveLength(28);
    await user.type(screen.getByRole('searchbox', { name: 'Search the archive' }), 'Anywoli');

    await waitFor(() => expect(screen.getAllByTestId('research-entry')).toHaveLength(1));
    const card = screen.getByTestId('research-entry');
    expect(within(card).getByRole('heading', { name: 'Anywoli' })).toBeInTheDocument();
    expect(screen.getByText('Showing 1 of 28 research entries.')).toBeInTheDocument();
    expect(router.state.location.search).toBe('?q=Anywoli');

    await user.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(await screen.findAllByTestId('research-entry')).toHaveLength(28);
  });

  it('filters partial, blocked and evidence-level records without confusing them with playable games', async () => {
    const user = userEvent.setup();
    renderArchive('/research?status=partial');

    expect(await screen.findAllByTestId('research-entry')).toHaveLength(4);
    expect(screen.getByTestId('research-page').querySelectorAll('[data-research-status="partial"]')).toHaveLength(4);

    await user.selectOptions(screen.getByLabelText('Research status'), 'blocked');
    await waitFor(() => expect(screen.getAllByTestId('research-entry')).toHaveLength(9));
    expect(screen.queryByText('Playable candidate')).not.toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText('Research status'), '');
    await user.selectOptions(screen.getByLabelText('Evidence'), 'very-weak');
    await waitFor(() => expect(screen.getAllByTestId('research-entry')).toHaveLength(1));
    expect(screen.getByTestId('research-entry')).toHaveAttribute('data-entry-id', 'arenguade');
  });

  it('offers an accessible empty state and restores the complete archive', async () => {
    const user = userEvent.setup();
    renderArchive('/research?q=no-such-traditional-game');

    expect(await screen.findByTestId('empty-state')).toBeInTheDocument();
    expect(screen.queryByTestId('research-entry')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Clear all filters' }));
    expect(await screen.findAllByTestId('research-entry')).toHaveLength(28);
  });
});
