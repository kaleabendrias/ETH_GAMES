import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { RulesSourcesPanel } from '../../src/components/RulesSourcesPanel';
import GebetaGame from '../../src/games/gebeta/GebetaGame';
import { LUDII_SOURCE_URL, PANKHURST_SOURCE_URL } from '../../src/games/gebeta/board';
import { createPankhurstGame } from '../../src/games/gebeta/pankhurst';
import { gameRegistry } from '../../src/games/registry';
import type { Player } from '../../src/games/gebeta/types';

function requiredParent(element: Element | null, selector: string): HTMLElement {
  const parent = element?.closest(selector);
  if (!(parent instanceof HTMLElement)) throw new Error(`Missing required parent: ${selector}`);
  return parent;
}

describe('QA cycle 2 closure: precise rendered disclosure and registry metadata', () => {
  it('visibly labels both empty-weg decisions as digital interpretation and links directly to Ludii and Pankhurst', () => {
    render(<MemoryRouter><GebetaGame initialState={createPankhurstGame()} /></MemoryRouter>);
    const label = screen.getByText('Digital interpretation · empty opponent’s weg.');
    const note = requiredParent(label, 'p');
    expect(note).toBeVisible();
    expect(note).toHaveTextContent('neither specifies an empty opponent’s weg');
    expect(note).toHaveTextContent('captures the final counter, takes zero additional weg counters, and still grants the extra sow');
    expect(note).toHaveTextContent('The zero-available-counter capture and the decision to retain the extra sow are digital interpretations, not sourced tradition.');

    const ludii = within(note).getByRole('link', { name: /Fuller Ludii \/ Pankhurst transcription/ });
    expect(ludii).toHaveAttribute('href', LUDII_SOURCE_URL);
    expect(ludii).toHaveAttribute('target', '_blank');
    expect(ludii).toHaveAttribute('rel', 'noopener noreferrer');
    expect(within(note).getByRole('link', { name: /Edgepedia \/ Pankhurst source/ })).toHaveAttribute('href', PANKHURST_SOURCE_URL);
  });

  it('renders the same precise boundary disclosure in registry metadata with its direct Ludii source and scope', () => {
    const definition = gameRegistry.find((game) => game.id === 'gebeta');
    if (!definition) throw new Error('Gebeta is not registered');
    render(<RulesSourcesPanel game={definition} />);

    const profile = requiredParent(
      screen.getByRole('heading', { level: 4, name: 'Pankhurst Shoa/Adigrat · Mengas' }),
      'li',
    );
    expect(profile).toHaveTextContent('The empty-opponent-weg capture and extra-sow boundary is a disclosed digital interpretation, not sourced tradition.');

    const reconstruction = requiredParent(
      screen.getByRole('heading', { name: 'Reconstruction & disclaimer' }),
      '.note-box',
    );
    expect(reconstruction).toHaveTextContent('captures only the final counter (zero additional weg counters) and retains the extra sow');
    expect(reconstruction).toHaveTextContent('neither the zero-available-counter outcome nor the extra-sow decision at an empty weg is presented as sourced tradition');

    const ludii = screen.getByRole('link', { name: /Ludii Portal — Pankhurst rule transcription/ });
    expect(ludii).toHaveAttribute('href', LUDII_SOURCE_URL);
    expect(ludii).toHaveAttribute('target', '_blank');
    expect(ludii).toHaveAttribute('rel', 'noopener noreferrer');
    const source = requiredParent(ludii, 'li');
    expect(source).toHaveTextContent('including another sow after an ordinary capture from an opponent’s weg');
    expect(source).toHaveTextContent('it does not document the empty-weg boundary, which is disclosed as a digital interpretation');
  });

  it('shows truthful one-counter feedback, one captured counter and the retained turn after clicking into an empty opponent weg', async () => {
    const user = userEvent.setup();
    const pits = Array<number>(12).fill(0);
    pits[0] = 1;
    pits[2] = 1;
    pits[6] = 1;
    const wegOwners = Array<Player | null>(12).fill(null);
    wegOwners[1] = 1;
    render(<MemoryRouter><GebetaGame initialState={{
      ...createPankhurstGame(),
      phase: 'playing',
      pits,
      wegOwners,
    }} /></MemoryRouter>);

    await user.click(screen.getByTestId('pit-0'));
    const feedback = document.querySelector('.gebeta-feedback');
    expect(feedback).toBeVisible();
    expect(feedback).toHaveTextContent('Player 1 ends in an opponent’s weg and captures only the final counter because no additional weg counter was available; under the disclosed digital empty-weg interpretation, they may sow again.');
    expect(feedback).not.toHaveTextContent('plus');
    expect(screen.getByTestId('status-bar')).toHaveTextContent('Player 1 to move');
    expect(screen.getByTestId('pit-1')).toHaveAccessibleName(/0 counters/);
    expect(screen.getByText('1 counters held · owned holes')).toBeVisible();
  });
});
