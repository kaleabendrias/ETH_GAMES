import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import GebetaGame from '../../src/games/gebeta/GebetaGame';
import {
  LUDII_SOURCE_URL,
  MODERN_SOURCE_URL,
  PANKHURST_SOURCE_URL,
} from '../../src/games/gebeta/board';
import { createModernGame, sowModern } from '../../src/games/gebeta/modern';
import {
  createPankhurstGame,
  createRefillPlan,
  resolvePankhurstRound,
} from '../../src/games/gebeta/pankhurst';
import { gameRegistry } from '../../src/games/registry';
import type { GebetaState, PankhurstState, Player } from '../../src/games/gebeta/types';

function renderGame(initialState?: GebetaState, onAnnounce?: (message: string) => void) {
  const props: Parameters<typeof GebetaGame>[0] = {
    ...(initialState === undefined ? {} : { initialState }),
    ...(onAnnounce === undefined ? {} : { onAnnounce }),
  };
  return render(<MemoryRouter><GebetaGame {...props} /></MemoryRouter>);
}

async function startProfile(profile: 'modern' | 'pankhurst') {
  const user = userEvent.setup();
  renderGame();
  if (profile === 'pankhurst') await user.click(screen.getByTestId('profile-pankhurst'));
  await user.click(screen.getByTestId('start-game'));
  return user;
}

function pankhurstSummary(counters: readonly [number, number]): PankhurstState {
  return {
    ...createPankhurstGame({ lotSeed: 987654321 }),
    phase: 'round-summary',
    pits: Array(12).fill(0),
    captured: counters,
    refill: createRefillPlan(counters),
  };
}

describe('QA integration: registry, sourced scope and disclosures', () => {
  it('keeps the playable Gebeta module and two distinct sourced profiles in the expanded registry', async () => {
    expect(gameRegistry.map((game) => game.id)).toEqual(['gebeta', 'senterej', 'genna', 'lamlameta', 'tapata', 'leyla']);
    const definition = gameRegistry[0];
    expect(definition).toMatchObject({ id: 'gebeta', evidence: 'strong' });
    expect(definition?.rulesProfiles.map((profile) => profile.id)).toEqual([
      'modern-capture-fours',
      'pankhurst-shoa-adigrat',
    ]);
    expect(definition?.sources.map((source) => source.url)).toEqual([
      MODERN_SOURCE_URL,
      PANKHURST_SOURCE_URL,
      LUDII_SOURCE_URL,
    ]);
    expect(definition?.reconstructionNote).toContain('not a universal traditional rule');
    const module = await definition?.load();
    expect(module?.default).toBe(GebetaGame);
  });

  it('links every modern instruction and keeps undocumented competition formats non-selectable', async () => {
    await startProfile('modern');
    const instructions = document.querySelector('.gebeta-instructions');
    expect(instructions).not.toBeNull();
    const rules = instructions?.querySelectorAll('ol > li') ?? [];
    expect(rules).toHaveLength(4);
    for (const rule of rules) {
      const links = rule.querySelectorAll('a');
      expect(links.length).toBeGreaterThan(0);
      expect(links[0]).toHaveAttribute('href', MODERN_SOURCE_URL);
    }
    expect(screen.getByText(/1-kinchibosh, 2-kinchibosh, 3-kinchibosh and effisosh/)).toBeInTheDocument();
    expect(screen.getByText('not implemented')).toBeInTheDocument();
    expect(screen.queryByRole('radio', { name: /kinchibosh|effisosh/i })).not.toBeInTheDocument();
    expect(screen.getByText(/not traditional rules/)).toBeInTheDocument();
  });

  it('links each Pankhurst rule and explicitly labels the empty-opponent-weg boundary as a digital interpretation', async () => {
    await startProfile('pankhurst');
    const instructions = document.querySelector('.gebeta-instructions');
    const rules = instructions?.querySelectorAll('ol > li') ?? [];
    expect(rules).toHaveLength(5);
    for (const rule of rules) {
      expect(rule.querySelector('a')).toHaveAttribute('href', PANKHURST_SOURCE_URL);
    }

    // Pankhurst's quoted rule assumes a counter is available in the opponent's
    // weg. The engine also defines what happens when that weg is empty. That
    // extra boundary decision must be disclosed with the other digital choices.
    const digitalNotes = instructions?.querySelector('.gebeta-interpretation');
    expect(digitalNotes?.textContent).toMatch(/empty opponent(?:’s|'s)? weg/i);
  });
});

describe('QA integration: modern UI, results and repeated interaction', () => {
  it('starts at 48, applies a whole-pit move, updates turn/score and restarts cleanly', async () => {
    const announce = vi.fn();
    const user = userEvent.setup();
    render(<MemoryRouter><GebetaGame onAnnounce={announce} /></MemoryRouter>);
    await user.click(screen.getByTestId('start-game'));
    expect(within(screen.getByTestId('gebeta-board')).getAllByRole('button')).toHaveLength(12);
    expect(screen.getByRole('heading', { name: /48 counters in play/ })).toBeInTheDocument();
    expect(screen.getByTestId('pit-6')).toBeDisabled();

    await user.click(screen.getByTestId('pit-0'));
    expect(screen.getByTestId('status-bar')).toHaveTextContent(/Player 2 to move/);
    expect(screen.getByTestId('scoreboard')).toHaveTextContent('captured counters');
    expect(announce).toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Restart profile' }));
    expect(screen.getByRole('heading', { name: /48 counters in play/ })).toBeInTheDocument();
    expect(screen.getByTestId('pit-0')).toHaveAccessibleName(/4 counters/);
    expect(screen.queryByTestId('result-panel')).not.toBeInTheDocument();
  });

  it('does not apply a move twice under a rapid double click', async () => {
    const user = await startProfile('modern');
    const expected = sowModern(createModernGame(), 0);
    expect(expected.ok).toBe(true);
    if (!expected.ok) return;

    await user.dblClick(screen.getByTestId('pit-0'));
    for (let pit = 0; pit < 12; pit += 1) {
      expect(screen.getByTestId(`pit-${pit}`)).toHaveAccessibleName(
        new RegExp(`${expected.state.pits[pit]} counters?`),
      );
    }
    expect(screen.getByTestId('status-bar')).toHaveTextContent(/Player 2 to move/);
  });

  it('shows a modern draw with the selected profile and supports replay', async () => {
    const user = userEvent.setup();
    const state = {
      ...createModernGame(),
      phase: 'finished' as const,
      pits: Array(12).fill(0),
      captured: [24, 24] as const,
      result: 'draw' as const,
    };
    renderGame(state);
    expect(screen.getByTestId('result-panel')).toHaveAttribute('data-result-status', 'draw');
    expect(screen.getByTestId('result-panel')).toHaveTextContent('Draw in modern capture-fours');
    expect(screen.getByTestId('result-panel')).toHaveTextContent('24–24');
    expect(screen.getByTestId('result-panel')).toHaveTextContent('not to a universal traditional code');
    await user.click(screen.getByRole('button', { name: 'Replay this ruleset' }));
    expect(screen.getByTestId('gebeta-game')).toHaveAttribute('data-profile', 'modern');
    expect(screen.queryByTestId('result-panel')).not.toBeInTheDocument();
  });

  it('supports keyboard activation and announces move feedback in a live status', async () => {
    const user = await startProfile('modern');
    const pit = screen.getByTestId('pit-0');
    pit.focus();
    expect(pit).toHaveFocus();
    await user.keyboard(' ');
    expect(screen.getByRole('status', { name: '' })).toBeInTheDocument();
    expect(screen.getByTestId('status-bar')).toHaveAttribute('aria-live', 'polite');
    expect(screen.getByTestId('status-bar')).toHaveTextContent(/Player 2 to move/);
  });
});

describe('QA integration: Pankhurst restrictions, refill and terminal UI', () => {
  it('rejects an owned weg with an explanation and leaves all counters unchanged', async () => {
    const user = userEvent.setup();
    const pits = Array(12).fill(0);
    pits[0] = 4;
    pits[1] = 1;
    pits[6] = 1;
    const wegOwners = Array<Player | null>(12).fill(null);
    wegOwners[0] = 0;
    renderGame({ ...createPankhurstGame(), phase: 'playing', pits, wegOwners });
    const weg = screen.getByTestId('pit-0');
    expect(weg).toBeEnabled();
    expect(weg).toHaveAttribute('data-legal', 'false');
    await user.click(weg);
    expect(screen.getByTestId('status-bar')).toHaveTextContent(/may not sow from a weg you captured/);
    expect(weg).toHaveAccessibleName(/4 counters/);
    expect(screen.getByTestId('status-bar')).toHaveAttribute('class', expect.stringContaining('warning'));
  });

  it('shows and applies a mandatory pass only while the opponent can move', async () => {
    const user = userEvent.setup();
    const pits = Array(12).fill(0);
    pits[6] = 1;
    renderGame({ ...createPankhurstGame(), phase: 'playing', pits });
    expect(screen.getByTestId('pass-button')).toBeVisible();
    await user.click(screen.getByTestId('pass-button'));
    expect(screen.queryByTestId('pass-button')).not.toBeInTheDocument();
    expect(screen.getByTestId('status-bar')).toHaveTextContent(/Player 2 to move/);
    expect(screen.getByTestId('status-bar')).toHaveTextContent(/may play again/);
  });

  it('shows a 3/1 cede, transfers the extra hole and alternates the next opener', async () => {
    const user = userEvent.setup();
    renderGame(pankhurstSummary([27, 21]));
    const summary = screen.getByTestId('round-summary');
    expect(summary).toHaveTextContent('Player 1 has three left; Player 2 cedes one');
    expect(summary).toHaveTextContent('27');
    expect(summary).toHaveTextContent('21');
    await user.click(screen.getByTestId('resolve-round-button'));
    expect(screen.queryByTestId('round-summary')).not.toBeInTheDocument();
    expect(screen.getByTestId('opening-button')).toHaveTextContent('Player 2');
    expect(screen.getByText(/Previous refill:/)).toHaveTextContent('27–21 counters became 7–5 holes');
    expect(screen.getAllByText('4', { selector: '.gebeta-pit__count' })).toHaveLength(12);
  });

  it('shows the jointly stocked 2/2 hole and records the deterministic lot winner', async () => {
    const user = userEvent.setup();
    renderGame(pankhurstSummary([26, 22]));
    expect(screen.getByTestId('round-summary')).toHaveTextContent('Each contributes both to the last hole');
    await user.click(screen.getByTestId('resolve-round-button'));
    expect(screen.getByText(/Previous refill:/)).toHaveTextContent(/26–22 counters became (7–5|6–6) holes; Player [12] won the lot/);
    expect(screen.getByTestId('opening-button')).toHaveTextContent('Player 2');
  });

  it('names the territorial result and does not describe counters as in play after the match', async () => {
    const resolved = resolvePankhurstRound(pankhurstSummary([48, 0]));
    expect(resolved.ok).toBe(true);
    if (!resolved.ok) return;
    expect(resolved.state.phase).toBe('finished');
    renderGame(resolved.state);

    expect(screen.getByTestId('result-panel')).toHaveTextContent('Pankhurst Shoa/Adigrat · Mengas');
    expect(screen.getByTestId('result-panel')).toHaveTextContent('Final owned holes: 12–0');
    expect(screen.getByTestId('result-panel')).toHaveTextContent('The opponent owns no holes');
    expect(screen.queryByRole('heading', { name: /counters in play/ })).not.toBeInTheDocument();
    expect(screen.queryByTestId('opening-button')).not.toBeInTheDocument();
  });
});
