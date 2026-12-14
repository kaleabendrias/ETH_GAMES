import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import GebetaGame from '../../src/games/gebeta/GebetaGame';
import { MODERN_SOURCE_URL, PANKHURST_SOURCE_URL } from '../../src/games/gebeta/board';
import { createModernGame } from '../../src/games/gebeta/modern';
import { createPankhurstGame, createRefillPlan } from '../../src/games/gebeta/pankhurst';
import type { PankhurstState } from '../../src/games/gebeta/types';

function renderGame(initialState?: Parameters<typeof GebetaGame>[0]['initialState'], onAnnounce?: (message: string) => void) {
  const props: Parameters<typeof GebetaGame>[0] = {
    ...(initialState === undefined ? {} : { initialState }),
    ...(onAnnounce === undefined ? {} : { onAnnounce }),
  };
  return render(
    <MemoryRouter>
      <GebetaGame {...props} />
    </MemoryRouter>,
  );
}

async function startProfile(profile: 'modern' | 'pankhurst') {
  const user = userEvent.setup();
  renderGame();
  if (profile === 'pankhurst') {
    await user.click(screen.getByTestId('profile-pankhurst'));
  }
  await user.click(screen.getByTestId('start-game'));
  return user;
}

describe('Gebeta profile selection and sourced instructions', () => {
  it('offers only the two documented profiles and labels competition formats unimplemented', async () => {
    const user = userEvent.setup();
    renderGame();

    expect(screen.getByRole('radio', { name: /Modern popular/ })).toBeChecked();
    expect(screen.getByRole('radio', { name: /Pankhurst Shoa\/Adigrat/ })).not.toBeChecked();
    expect(screen.getByRole('radio', { name: /Modern popular/ })).toHaveAttribute('value', 'modern');
    expect(screen.getByText(/1-kinchibosh, 2-kinchibosh, 3-kinchibosh and effisosh/)).toBeInTheDocument();
    expect(screen.queryByRole('radio', { name: /kinchibosh|effisosh/i })).not.toBeInTheDocument();
    expect(screen.getByText('not implemented')).toBeInTheDocument();

    await user.click(screen.getByTestId('profile-pankhurst'));
    expect(screen.getByRole('radio', { name: /Pankhurst Shoa\/Adigrat/ })).toBeChecked();
    const sourceLinks = screen.getAllByRole('link', { name: /Edgepedia \/ Pankhurst source/ });
    expect(sourceLinks.length).toBeGreaterThanOrEqual(5);
    for (const link of sourceLinks) expect(link).toHaveAttribute('href', PANKHURST_SOURCE_URL);
  });

  it('cites the modern source for each modern rule and discloses digital interpretations', async () => {
    await startProfile('modern');
    const sourceLinks = screen.getAllByRole('link', { name: /Gebeta.net source/ });
    expect(sourceLinks.length).toBeGreaterThanOrEqual(6);
    for (const link of sourceLinks) expect(link).toHaveAttribute('href', MODERN_SOURCE_URL);
    expect(screen.getByText(/single-board score game/)).toBeInTheDocument();
    expect(screen.getByText(/not traditional rules/)).toBeInTheDocument();
  });
});

describe('modern Gebeta UI', () => {
  it('shows the 48-counter setup, applies a full-pit move and restarts cleanly', async () => {
    const announce = vi.fn();
    const user = userEvent.setup();
    render(
      <MemoryRouter><GebetaGame onAnnounce={announce} /></MemoryRouter>,
    );
    await user.click(screen.getByTestId('start-game'));

    const board = screen.getByTestId('gebeta-board');
    expect(within(board).getAllByRole('button')).toHaveLength(12);
    expect(screen.getByTestId('pit-0')).toHaveAccessibleName(/4 counters/);
    expect(screen.getByTestId('pit-6')).toBeDisabled();
    expect(screen.getByRole('heading', { name: /48 counters in play/ })).toBeInTheDocument();

    await user.click(screen.getByTestId('pit-0'));
    expect(screen.getByTestId('pit-0')).not.toHaveAccessibleName(/4 counters/);
    expect(screen.getByTestId('status-bar')).toHaveTextContent(/The last counter lands in empty pit/);
    expect(announce).toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Restart profile' }));
    expect(screen.getByTestId('pit-0')).toHaveAccessibleName(/4 counters/);
    expect(screen.getByRole('heading', { name: /48 counters in play/ })).toBeInTheDocument();
  });

  it('changes profiles and names the selected modern ruleset on its result and replay', async () => {
    const user = userEvent.setup();
    const finished = {
      ...createModernGame(),
      phase: 'finished' as const,
      pits: Array(12).fill(0),
      captured: [24, 20] as const,
      result: 0 as const,
    };
    renderGame(finished);

    expect(screen.getByTestId('result-panel')).toHaveTextContent('Player 1 wins');
    expect(screen.getByTestId('result-panel')).toHaveTextContent('Modern popular · capture-fours');
    expect(screen.getByTestId('result-panel')).toHaveTextContent('24–20');
    await user.click(screen.getByRole('button', { name: 'Replay this ruleset' }));
    expect(screen.getByTestId('gebeta-game')).toHaveAttribute('data-profile', 'modern');
    expect(screen.getByRole('heading', { name: /48 counters in play/ })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Change profile' }));
    expect(screen.getByTestId('gebeta-setup')).toBeInTheDocument();
  });
});

describe('Pankhurst Gebeta UI', () => {
  it('performs the prescribed opening, exposes its 5/3 pattern and identifies weg ownership', async () => {
    const user = await startProfile('pankhurst');
    expect(screen.getByRole('heading', { name: /48 counters in play/ })).toBeInTheDocument();
    await user.click(screen.getByTestId('opening-button'));

    const expected = [4, 3, 5, 3, 5, 3, 5, 3, 5, 3, 5, 4];
    expected.forEach((count, pit) => {
      expect(screen.getByTestId(`pit-${pit}`)).toHaveAccessibleName(new RegExp(`${count} counters`));
    });
    expect(screen.getByTestId('pit-11')).toHaveAttribute('data-weg', '1');
    expect(screen.getByTestId('status-bar')).toHaveTextContent(/completes the prescribed 5\/3 opening/);
  });

  it('prevents an owned weg move and presents its explanatory rejection', async () => {
    const user = userEvent.setup();
    const pits = Array(12).fill(0);
    pits[0] = 4;
    pits[1] = 1;
    pits[6] = 1;
    const wegOwners = Array<0 | 1 | null>(12).fill(null);
    wegOwners[0] = 0;
    const state: PankhurstState = { ...createPankhurstGame(), phase: 'playing', pits, wegOwners };
    renderGame(state);

    const ownedWeg = screen.getByTestId('pit-0');
    expect(ownedWeg).toBeEnabled();
    expect(ownedWeg).toHaveAttribute('data-legal', 'false');
    await user.click(ownedWeg);
    expect(screen.getByText(/You may not sow from a weg you captured/)).toBeInTheDocument();
    expect(ownedWeg).toHaveAccessibleName(/4 counters/);
  });

  it('shows a mandatory pass only when the current player is blocked', async () => {
    const user = userEvent.setup();
    const pits = Array(12).fill(0);
    pits[6] = 1;
    const state: PankhurstState = { ...createPankhurstGame(), phase: 'playing', pits };
    renderGame(state);

    expect(screen.getByTestId('pass-button')).toBeInTheDocument();
    await user.click(screen.getByTestId('pass-button'));
    expect(screen.queryByTestId('pass-button')).not.toBeInTheDocument();
    expect(screen.getByText(/Player 2 to move/)).toBeInTheDocument();
  });

  it('shows 2/2 remainder details and resolves a deterministic lot before the next opening', async () => {
    const user = userEvent.setup();
    const counters = [26, 22] as const;
    const state: PankhurstState = {
      ...createPankhurstGame({ lotSeed: 987654321 }),
      phase: 'round-summary',
      pits: Array(12).fill(0),
      captured: counters,
      refill: createRefillPlan(counters),
    };
    renderGame(state);

    const summary = screen.getByTestId('round-summary');
    expect(summary).toHaveTextContent('Both players have two left');
    expect(summary).toHaveTextContent('26');
    expect(summary).toHaveTextContent('22');
    await user.click(screen.getByTestId('resolve-round-button'));

    expect(screen.queryByTestId('round-summary')).not.toBeInTheDocument();
    expect(screen.getByTestId('opening-button')).toBeInTheDocument();
    expect(screen.getByText(/Previous refill:/)).toHaveTextContent(/won the lot/);
    expect(screen.getAllByText('4', { selector: '.gebeta-pit__count' })).toHaveLength(12);
  });

  it('names the Pankhurst ruleset and territorial condition in the final result', () => {
    const state: PankhurstState = {
      ...createPankhurstGame(),
      phase: 'finished',
      result: 0,
      holeOwners: Array<0>(12).fill(0),
    };
    renderGame(state);

    expect(screen.getByTestId('result-panel')).toHaveTextContent('Pankhurst Shoa/Adigrat · Mengas');
    expect(screen.getByTestId('result-panel')).toHaveTextContent('Final owned holes: 12–0');
    expect(screen.getByTestId('result-panel')).toHaveTextContent('not to a universal traditional code');
  });
});
