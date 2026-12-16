import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import GennaGame from '../../src/games/genna/GennaGame';
import { FIRST_HALF_SECONDS, FIXED_STEP_SECONDS, GOAL_RESTART_SECONDS } from '../../src/games/genna/constants';
import type { GennaState } from '../../src/games/genna/types';
import {
  exhibitionAtPeriod,
  penaltyMatch,
  placeBallAtGoal,
  playingExhibition,
  playingTraditional,
  tiedExtraTimeOffer,
} from '../helpers/gennaFixtures';

let frameCallbacks: Map<number, FrameRequestCallback>;
let frameId: number;
let frameTime: number;

beforeEach(() => {
  frameCallbacks = new Map();
  frameId = 0;
  frameTime = performance.now();
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    frameId += 1;
    frameCallbacks.set(frameId, callback);
    return frameId;
  });
  vi.stubGlobal('cancelAnimationFrame', (id: number) => {
    frameCallbacks.delete(id);
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function runFrames(count: number, seconds = FIXED_STEP_SECONDS) {
  frameTime = Math.max(frameTime, performance.now());
  for (let index = 0; index < count; index += 1) {
    frameTime += seconds * 1000;
    const callbacks = [...frameCallbacks.values()];
    frameCallbacks.clear();
    act(() => {
      callbacks.forEach((callback) => callback(frameTime));
    });
  }
}

function renderGame(initialState?: GennaState) {
  const announce = vi.fn();
  const view = render(
    <MemoryRouter>
      <GennaGame {...(initialState === undefined ? {} : { initialState })} onAnnounce={announce} />
    </MemoryRouter>,
  );
  return { ...view, announce };
}

describe('Genna React gameplay integration', () => {
  it('plays the captains’ ritual at the centre before enabling controls and announces the opening', async () => {
    const user = userEvent.setup();
    const { container, announce } = renderGame();
    expect(screen.getByTestId('team-size-select')).toHaveValue('7');
    await user.click(screen.getByTestId('start-game'));

    expect(screen.getByTestId('genna-game')).toHaveAttribute('data-phase', 'captains');
    expect(screen.getByTestId('genna-field')).toHaveAttribute('data-ball-x', '36.0000');
    expect(screen.getByTestId('genna-field')).toHaveAttribute('data-ball-y', '18.0000');
    expect(container.querySelectorAll('.genna-captain')).toHaveLength(2);
    expect(screen.getByTestId('strike-button')).toBeDisabled();
    expect(screen.getByTestId('match-clock')).toHaveTextContent('00:00');

    runFrames(110);
    expect(screen.getByTestId('genna-game')).toHaveAttribute('data-phase', 'playing');
    expect(screen.getByTestId('strike-button')).toBeEnabled();
    expect(screen.getByText(/Stick tap complete/i)).toBeInTheDocument();
    expect(announce).toHaveBeenCalledWith(expect.stringMatching(/captains.*sticks tap/i));
  });

  it('starts the modern exhibition directly with 20 players and its correct metadata', async () => {
    const user = userEvent.setup();
    const { container } = renderGame();
    await user.click(screen.getByTestId('profile-exhibition'));
    expect(screen.getByText('90 × 45 metres')).toBeInTheDocument();
    expect(screen.getByTestId('clock-rate-select')).toHaveValue('60');
    await user.click(screen.getByTestId('start-game'));

    expect(screen.getByTestId('genna-game')).toHaveAttribute('data-profile', 'exhibition');
    expect(screen.getByTestId('genna-game')).toHaveAttribute('data-phase', 'playing');
    expect(container.querySelectorAll('[data-player-id]')).toHaveLength(20);
    expect(screen.getByRole('heading', { level: 2, name: 'Modern exhibition' })).toBeInTheDocument();
    expect(screen.getByText(/10 v 10 · 90 × 45 m/)).toBeInTheDocument();
    expect(container.querySelectorAll('.genna-captain')).toHaveLength(0);
  });

  it('supports real keyboard movement, strike/pass queues, shield, switching and pause', async () => {
    const user = userEvent.setup();
    const initial = playingTraditional();
    renderGame(initial);
    const player = () => screen.getByTestId('controlled-player');
    const originalX = Number(player().getAttribute('data-x'));

    fireEvent.keyDown(window, { code: 'ArrowRight', key: 'ArrowRight' });
    runFrames(30);
    fireEvent.keyUp(window, { code: 'ArrowRight', key: 'ArrowRight' });
    expect(Number(player().getAttribute('data-x'))).toBeGreaterThan(originalX + 3);

    await user.click(screen.getByTestId('strike-button'));
    runFrames(1);
    expect(Number(screen.getByTestId('genna-field').getAttribute('data-ball-x'))).not.toBe(36);
    await user.click(screen.getByTestId('pass-button'));
    runFrames(1);

    await user.click(screen.getByTestId('shield-button'));
    expect(screen.getByTestId('shield-button')).toHaveAttribute('aria-pressed', 'true');
    await user.click(screen.getByTestId('switch-button'));
    expect(player().getAttribute('data-player-id')).not.toBe(initial.controlledPlayerId);

    await user.click(screen.getByTestId('pause-button'));
    expect(screen.getByTestId('phase-indicator')).toHaveTextContent('Paused');
    const pausedX = player().getAttribute('data-x');
    const pausedBallX = screen.getByTestId('genna-field').getAttribute('data-ball-x');
    runFrames(60);
    expect(player()).toHaveAttribute('data-x', pausedX ?? '');
    expect(screen.getByTestId('genna-field')).toHaveAttribute('data-ball-x', pausedBallX ?? '');
    await user.click(screen.getByTestId('pause-button'));
    expect(screen.getByTestId('phase-indicator')).not.toHaveTextContent('Paused');
  });

  it('handles held touch direction input and releases it without stuck movement', async () => {
    const initial = playingTraditional();
    renderGame(initial);
    const right = screen.getByTestId('move-right');
    fireEvent.pointerDown(right, { pointerId: 7 });
    expect(right).toHaveAttribute('aria-pressed', 'true');
    const before = Number(screen.getByTestId('controlled-player').getAttribute('data-x'));
    runFrames(20);
    expect(Number(screen.getByTestId('controlled-player').getAttribute('data-x'))).toBeGreaterThan(before);
    fireEvent.pointerUp(right, { pointerId: 7 });
    expect(right).toHaveAttribute('aria-pressed', 'false');
  });

  it('renders a real goal, prevents rapid duplicate scoring and replays a clean named-profile result', async () => {
    const initial = placeBallAtGoal(playingTraditional({ targetGoals: 1 }), 0);
    const user = userEvent.setup();
    renderGame(initial);
    runFrames(1);
    expect(screen.getByTestId('score-home')).toHaveTextContent('1');
    expect(screen.getByTestId('score-away')).toHaveTextContent('0');
    expect(screen.getByTestId('genna-game')).toHaveAttribute('data-phase', 'goal');
    expect(screen.getByTestId('strike-button')).toBeDisabled();

    runFrames(Math.ceil(GOAL_RESTART_SECONDS / FIXED_STEP_SECONDS) + 5);
    expect(screen.getByTestId('score-home')).toHaveTextContent('1');
    expect(screen.getByTestId('result-panel')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Team 1 wins · Traditional open-field' })).toBeInTheDocument();
    expect(screen.getByText('Profile: Traditional open-field')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Replay traditional match' }));
    expect(screen.getByTestId('score-home')).toHaveTextContent('0');
    expect(screen.getByTestId('score-away')).toHaveTextContent('0');
    expect(screen.getByTestId('genna-game')).toHaveAttribute('data-phase', 'captains');
    expect(screen.queryByTestId('result-panel')).not.toBeInTheDocument();
  });

  it('restarts an in-progress match without stale score, clock or held controls', async () => {
    const user = userEvent.setup();
    renderGame(playingTraditional({ targetGoals: 3 }));
    fireEvent.keyDown(window, { code: 'ArrowRight', key: 'ArrowRight' });
    runFrames(65);
    fireEvent.keyUp(window, { code: 'ArrowRight', key: 'ArrowRight' });
    expect(screen.getByTestId('match-clock')).toHaveTextContent('00:01');

    await user.click(screen.getByTestId('genna-restart'));
    expect(screen.getByTestId('score-home')).toHaveTextContent('0');
    expect(screen.getByTestId('match-clock')).toHaveTextContent('00:00');
    expect(screen.getByTestId('genna-field')).toHaveAttribute('data-ball-x', '36.0000');
    expect(screen.getByTestId('genna-game')).toHaveAttribute('data-phase', 'captains');
  });

  it('runs the complete visible half-time interval before starting the second half', () => {
    const initial = exhibitionAtPeriod('first-half', FIRST_HALF_SECONDS, [1, 1]);
    initial.phase = 'halftime';
    initial.clockRate = 60;
    renderGame(initial);
    expect(screen.getByTestId('phase-indicator')).toHaveTextContent('Half-time');
    expect(screen.getByTestId('match-clock')).toHaveTextContent('10:00');
    expect(screen.getByTestId('strike-button')).toBeDisabled();

    runFrames(60);
    expect(screen.getByTestId('match-clock')).toHaveTextContent('09:00');
    expect(screen.getByTestId('genna-game')).toHaveAttribute('data-phase', 'halftime');
    runFrames(540);
    expect(screen.getByTestId('genna-game')).toHaveAttribute('data-phase', 'playing');
    expect(screen.getByTestId('genna-field')).toHaveAttribute('data-period', 'second-half');
    expect(screen.getByTestId('match-clock')).toHaveTextContent('30:00');
    expect(screen.getByTestId('status-bar')).toHaveTextContent(/The documented 10-minute half-time is complete/);
  });

  it('offers and starts extra time through a functional transition button', async () => {
    const user = userEvent.setup();
    renderGame(tiedExtraTimeOffer([2, 2]));
    expect(screen.getByTestId('extra-time-offer')).toBeInTheDocument();
    expect(screen.getByTestId('match-clock')).toHaveTextContent('60:00');
    await user.click(screen.getByTestId('start-extra-time'));
    expect(screen.queryByTestId('extra-time-offer')).not.toBeInTheDocument();
    expect(screen.getByTestId('genna-field')).toHaveAttribute('data-period', 'extra-time');
    expect(screen.getByTestId('phase-indicator')).toHaveTextContent('Extra time');
    expect(screen.getByTestId('genna-field')).toHaveAttribute('data-ball-x', '45.0000');
  });

  it('completes three interactive home penalties plus three AI penalties and returns the correct result', async () => {
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: true,
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }));
    const user = userEvent.setup();
    const { container } = renderGame(penaltyMatch(3));

    for (let round = 1; round <= 3; round += 1) {
      await user.click(screen.getByTestId('penalty-left'));
      if (round < 3) {
        await waitFor(() => expect(container.querySelectorAll('.genna-penalty-attempts li')).toHaveLength(round * 2));
        expect(screen.getByTestId('penalty-left')).toBeEnabled();
      }
    }

    await waitFor(() => expect(screen.getByTestId('result-panel')).toBeInTheDocument());
    expect(screen.getByRole('heading', { name: 'Draw · Modern exhibition' })).toBeInTheDocument();
    expect(screen.getByText(/Penalties: 2–2/)).toBeInTheDocument();
    expect(screen.getByText(/All three penalty shots per side are complete and still level/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Replay modern exhibition' })).toBeEnabled();
  });

  it('clears a held touch direction when an active exhibition is restarted', async () => {
    const user = userEvent.setup();
    renderGame(playingExhibition());
    const right = screen.getByTestId('move-right');
    fireEvent.pointerDown(right, { pointerId: 17 });
    expect(right).toHaveAttribute('aria-pressed', 'true');

    await user.click(screen.getByTestId('genna-restart'));
    expect(screen.getByTestId('genna-game')).toHaveAttribute('data-profile', 'exhibition');
    expect(screen.getByTestId('genna-game')).toHaveAttribute('data-phase', 'playing');
    expect(screen.getByTestId('move-right')).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByTestId('controlled-player')).toHaveAttribute('data-x', '43.6500');

    runFrames(20);
    expect(screen.getByTestId('controlled-player')).toHaveAttribute('data-x', '43.6500');
    expect(screen.getByTestId('genna-field')).toHaveAttribute('data-ball-x', '45.0000');
    expect(screen.getByTestId('score-home')).toHaveTextContent('0');
  });

  it('resets live announcements and labels traditional dimensions as digital units when changing profiles', async () => {
    const user = userEvent.setup();
    const initial = playingTraditional();
    initial.nextEventId = 100;
    initial.events = [{ id: 99, kind: 'restart', message: 'Prior match event with a high identifier.' }];
    const { announce } = renderGame(initial);
    await waitFor(() => expect(announce).toHaveBeenCalledWith('Prior match event with a high identifier.'));
    expect(screen.getByText(/72 × 36 digital field units/)).toBeInTheDocument();

    await user.click(screen.getByTestId('change-profile'));
    expect(screen.getByTestId('genna-setup')).toBeInTheDocument();
    await user.click(screen.getByTestId('start-game'));
    await waitFor(() => expect(announce).toHaveBeenCalledWith(expect.stringMatching(/Traditional opening: the captains tap/i)));
    expect(screen.getByTestId('genna-game')).toHaveAttribute('data-phase', 'captains');
  });

  it('keeps instructions accessible, source-linked and explicit about traditional rule boundaries', () => {
    const { container } = renderGame();
    expect(screen.getByRole('group', { name: 'Choose a named rules profile' })).toBeInTheDocument();
    expect(screen.getByTestId('profile-traditional')).toHaveAccessibleName(/Traditional open-field/);
    expect(screen.getByTestId('profile-exhibition')).toHaveAccessibleName(/Modern exhibition/);
    expect(screen.getByText(/No offside, cards, penalty areas or fixed foul code are presented as traditional/)).toBeInTheDocument();
    expect(screen.getByText(/digital accessibility\/pace controls, not traditional time compression/i)).toBeInTheDocument();

    const links = [...container.querySelectorAll<HTMLAnchorElement>('.genna-source-links a')];
    expect(links.length).toBeGreaterThanOrEqual(3);
    expect(new Set(links.map((link) => link.href)).size).toBeGreaterThanOrEqual(3);
    for (const link of links) {
      expect(link).toHaveAttribute('target', '_blank');
      expect(link).toHaveAttribute('rel', expect.stringContaining('noopener'));
      expect(link).toHaveAccessibleName(/opens in a new tab/);
    }
  });
});
