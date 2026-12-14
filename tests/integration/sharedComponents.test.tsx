import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { GameShell } from '../../src/components/GameShell';
import { MarkdownContent } from '../../src/components/MarkdownContent';
import { ResultPanel } from '../../src/components/ResultPanel';
import { Scoreboard } from '../../src/components/Scoreboard';
import { StatusBar } from '../../src/components/StatusBar';
import { makeGameMeta } from '../helpers/gameFixtures';

function StatefulProbe() {
  const [count, setCount] = useState(0);
  return (
    <button type="button" onClick={() => setCount((value) => value + 1)}>
      Probe count: {count}
    </button>
  );
}

function GameShellHarness() {
  const [restartToken, setRestartToken] = useState(0);
  return (
    <MemoryRouter>
      <output data-testid="restart-token">{restartToken}</output>
      <GameShell
        game={makeGameMeta()}
        restartToken={restartToken}
        onRestart={() => setRestartToken((value) => value + 1)}
      >
        <StatefulProbe />
      </GameShell>
    </MemoryRouter>
  );
}

describe('shared game components', () => {
  it('remounts the play area on restart and keeps rules and sources accessible', async () => {
    const user = userEvent.setup();
    render(<GameShellHarness />);

    await user.click(screen.getByRole('button', { name: 'Probe count: 0' }));
    expect(screen.getByRole('button', { name: 'Probe count: 1' })).toBeInTheDocument();
    await user.click(screen.getByTestId('restart-button'));
    expect(screen.getByTestId('restart-token')).toHaveTextContent('1');
    expect(screen.getByRole('button', { name: 'Probe count: 0' })).toBeInTheDocument();

    expect(screen.getByTestId('rules-button')).toHaveAttribute('href', '#rules-and-sources');
    expect(screen.getByRole('heading', { name: 'Documented profile' })).toBeInTheDocument();
    const source = screen.getByRole('link', { name: /Fixture source/ });
    expect(source).toHaveAttribute('rel', expect.stringContaining('noreferrer'));
  });

  it('provides semantic score, status and result surfaces with working replay', async () => {
    const user = userEvent.setup();
    const onRestart = vi.fn();
    render(
      <>
        <StatusBar label="Turn" tone="turn">Player one to move</StatusBar>
        <Scoreboard
          label="Current score"
          players={[
            { id: 'one', label: 'Player one', score: 4, active: true },
            { id: 'two', label: 'Player two', score: 2, detail: '2 captures' },
          ]}
        />
        <ResultPanel status="win" title="Player one wins" onRestart={onRestart}>
          Final score: 4–2.
        </ResultPanel>
      </>,
    );

    expect(screen.getByRole('status')).toHaveTextContent('Player one to move');
    expect(screen.getByRole('table', { name: 'Current score' })).toBeInTheDocument();
    expect(screen.getByRole('rowheader', { name: /Player one/ })).toHaveTextContent('Current turn');
    await user.click(screen.getByRole('button', { name: 'Play again' }));
    expect(onRestart).toHaveBeenCalledOnce();
  });

  it('renders safe research markup with source links, tables and non-interactive criteria', () => {
    render(
      <MemoryRouter>
        <MarkdownContent
          source={`# Fixture

## Sources

| URL | Support |
|---|---|
| https://example.com/rules | **Documented** rules |

- [ ] Given a rule, when tested, then it passes.

<script>window.bad = true</script>`}
        />
      </MemoryRouter>,
    );

    expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: /https:\/\/example.com\/rules/ })).toHaveAttribute(
      'href',
      'https://example.com/rules',
    );
    expect(screen.getByRole('table')).toBeInTheDocument();
    expect(screen.getByText('Not completed:')).toHaveClass('visually-hidden');
    expect(document.querySelector('script')).toBeNull();
    expect(screen.getByText(/window.bad = true/)).toBeInTheDocument();
  });
});
