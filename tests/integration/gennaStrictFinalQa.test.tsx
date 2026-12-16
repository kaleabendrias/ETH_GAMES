import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import GennaGame from '../../src/games/genna/GennaGame';
import { advanceMatch, createExhibitionMatch, createTraditionalMatch } from '../../src/games/genna/engine';
import {
  CAPTAIN_RITUAL_SECONDS,
  EXTRA_TIME_SECONDS,
  FIRST_HALF_SECONDS,
  FIXED_STEP_SECONDS,
  GOAL_RESTART_SECONDS,
} from '../../src/games/genna/constants';
import type { GennaState, PlayerInput, Score, Team } from '../../src/games/genna/types';

const IDLE: PlayerInput = { move: { x: 0, y: 0 }, strike: false, pass: false, shield: false };
let callbacks: Map<number, FrameRequestCallback>;
let nextFrame: number;
let now: number;

beforeEach(() => {
  callbacks = new Map();
  nextFrame = 0;
  now = performance.now();
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    nextFrame += 1;
    callbacks.set(nextFrame, callback);
    return nextFrame;
  });
  vi.stubGlobal('cancelAnimationFrame', (id: number) => { callbacks.delete(id); });
});

afterEach(() => { vi.unstubAllGlobals(); });

function frames(count: number) {
  now = Math.max(now, performance.now());
  for (let index = 0; index < count; index += 1) {
    now += FIXED_STEP_SECONDS * 1000;
    const pending = [...callbacks.values()];
    callbacks.clear();
    act(() => { pending.forEach((callback) => callback(now)); });
  }
}

function renderGame(initialState?: GennaState) {
  const announce = vi.fn();
  const view = render(<MemoryRouter><GennaGame {...(initialState === undefined ? {} : { initialState })} onAnnounce={announce} /></MemoryRouter>);
  return { ...view, announce };
}

function traditional(targetGoals = 3): GennaState {
  return advanceMatch(createTraditionalMatch({ clockRate: 1, targetGoals }), IDLE, CAPTAIN_RITUAL_SECONDS);
}

function nearGoal(team: Team, targetGoals = 3): GennaState {
  const state = traditional(targetGoals);
  state.ball.position = { x: team === 0 ? 71.8 : 0.2, y: 18 };
  state.ball.velocity = { x: team === 0 ? 30 : -30, y: 0 };
  state.ball.lastTouch = team;
  return state;
}

function exhibitionAtRegulation(score: Score = [1, 1]): GennaState {
  const state = createExhibitionMatch({ clockRate: 60 });
  state.period = 'second-half';
  state.periodSeconds = 1800;
  state.breakSeconds = 600;
  state.phase = 'extra-time-offer';
  state.score = [...score];
  return state;
}

function penalties(seed = 3): GennaState {
  const state = exhibitionAtRegulation([2, 2]);
  state.phase = 'penalties';
  state.period = 'penalties';
  state.periodSeconds = EXTRA_TIME_SECONDS;
  state.seed = seed;
  state.penalties = { attempts: [], score: [0, 0], currentTeam: 0 };
  return state;
}

describe('Strict final Genna React integration QA', () => {
  it('exposes labelled profiles, explicit traditional/digital boundaries and at least three safe source links', () => {
    const { container } = renderGame();
    expect(screen.getByRole('group', { name: 'Choose a named rules profile' })).toBeInTheDocument();
    expect(screen.getByTestId('profile-traditional')).toHaveAccessibleName(/Traditional open-field/);
    expect(screen.getByTestId('profile-exhibition')).toHaveAccessibleName(/Modern exhibition/);
    expect(screen.getByText(/No offside, cards, penalty areas or fixed foul code are presented as traditional/)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Disclosed digital adaptations' })).toBeInTheDocument();
    expect(screen.getByText(/digital accessibility\/pace controls, not traditional time compression/i)).toBeInTheDocument();

    const sources = [...container.querySelectorAll<HTMLAnchorElement>('.genna-source-links a')];
    expect(sources.length).toBeGreaterThanOrEqual(3);
    expect(new Set(sources.map((link) => link.href)).size).toBeGreaterThanOrEqual(3);
    sources.forEach((link) => {
      expect(link).toHaveAttribute('target', '_blank');
      expect(link).toHaveAttribute('rel', expect.stringContaining('noopener'));
      expect(link).toHaveAccessibleName(/opens in a new tab/i);
    });
    const ids = [...container.querySelectorAll('[id]')].map((element) => element.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('plays the opening through the production React loop and only then enables play', async () => {
    const user = userEvent.setup();
    const { container, announce } = renderGame();
    await user.selectOptions(screen.getByTestId('team-size-select'), '5');
    await user.selectOptions(screen.getByTestId('target-select'), '1');
    await user.click(screen.getByTestId('start-game'));

    expect(screen.getByTestId('genna-game')).toHaveAttribute('data-phase', 'captains');
    expect(container.querySelectorAll('.genna-captain')).toHaveLength(2);
    expect(container.querySelectorAll('[data-player-id]')).toHaveLength(10);
    expect(screen.getByTestId('strike-button')).toBeDisabled();
    expect(screen.getByTestId('genna-field')).toHaveAttribute('data-ball-x', '36.0000');
    frames(110);
    expect(screen.getByTestId('genna-game')).toHaveAttribute('data-phase', 'playing');
    expect(screen.getByTestId('strike-button')).toBeEnabled();
    expect(screen.getByTestId('match-clock')).toHaveTextContent('00:00');
    expect(announce).toHaveBeenCalledWith(expect.stringMatching(/captains.*sticks tap/i));
  });

  it('supports keyboard movement, strike, pass, switch and pause without stuck input', async () => {
    const user = userEvent.setup();
    renderGame(traditional());
    const player = () => screen.getByTestId('controlled-player');
    const initialId = player().getAttribute('data-player-id');
    const initialX = Number(player().getAttribute('data-x'));

    fireEvent.keyDown(window, { code: 'ArrowRight', key: 'ArrowRight' });
    frames(24);
    fireEvent.keyUp(window, { code: 'ArrowRight', key: 'ArrowRight' });
    expect(Number(player().getAttribute('data-x'))).toBeGreaterThan(initialX + 2);
    await user.click(screen.getByTestId('strike-button'));
    frames(1);
    expect(Number(screen.getByTestId('genna-field').getAttribute('data-ball-x'))).not.toBe(36);
    await user.click(screen.getByTestId('pass-button'));
    frames(1);
    await user.click(screen.getByTestId('switch-button'));
    expect(player().getAttribute('data-player-id')).not.toBe(initialId);

    await user.click(screen.getByTestId('pause-button'));
    const pausedX = player().getAttribute('data-x');
    const pausedBall = screen.getByTestId('genna-field').getAttribute('data-ball-x');
    frames(60);
    expect(player()).toHaveAttribute('data-x', pausedX ?? '');
    expect(screen.getByTestId('genna-field')).toHaveAttribute('data-ball-x', pausedBall ?? '');
    expect(screen.getByTestId('strike-button')).toBeDisabled();
    await user.click(screen.getByTestId('pause-button'));
    expect(screen.getByTestId('strike-button')).toBeEnabled();
  });

  it('handles multi-touch direction state and restart clears every held control', async () => {
    const user = userEvent.setup();
    renderGame(createExhibitionMatch({ clockRate: 60 }));
    const right = screen.getByTestId('move-right');
    const left = screen.getByTestId('move-left');
    fireEvent.pointerDown(right, { pointerId: 11, pointerType: 'touch' });
    fireEvent.pointerDown(left, { pointerId: 12, pointerType: 'touch' });
    expect(right).toHaveAttribute('aria-pressed', 'true');
    expect(left).toHaveAttribute('aria-pressed', 'true');
    fireEvent.pointerUp(right, { pointerId: 11, pointerType: 'touch' });
    expect(right).toHaveAttribute('aria-pressed', 'false');
    expect(left).toHaveAttribute('aria-pressed', 'true');

    await user.click(screen.getByTestId('shield-button'));
    expect(screen.getByTestId('shield-button')).toHaveAttribute('aria-pressed', 'true');
    await user.click(screen.getByTestId('genna-restart'));
    expect(screen.getByTestId('move-left')).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByTestId('shield-button')).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByTestId('controlled-player')).toHaveAttribute('data-x', '43.6500');
    expect(screen.getByTestId('match-clock')).toHaveTextContent('00:00');
    frames(20);
    expect(screen.getByTestId('controlled-player')).toHaveAttribute('data-x', '43.6500');
    expect(screen.getByTestId('score-home')).toHaveTextContent('0');
    expect(screen.getByTestId('match-clock')).not.toHaveTextContent('00:00');
  });

  it.each([0, 1] as const)('renders Team %s scoring once, a named result and a clean replay', async (team) => {
    const user = userEvent.setup();
    renderGame(nearGoal(team, 1));
    frames(1);
    expect(screen.getByTestId(team === 0 ? 'score-home' : 'score-away')).toHaveTextContent('1');
    expect(screen.getByTestId('genna-game')).toHaveAttribute('data-phase', 'goal');
    frames(90);
    expect(screen.getByTestId('score-home')).toHaveTextContent(team === 0 ? '1' : '0');
    expect(screen.getByTestId('score-away')).toHaveTextContent(team === 1 ? '1' : '0');
    expect(screen.getByRole('heading', { name: `Team ${team + 1} wins · Traditional open-field` })).toBeInTheDocument();
    expect(screen.getByText('Profile: Traditional open-field')).toBeInTheDocument();
    expect(screen.getByTestId('result-panel')).toHaveAttribute('data-result-status', team === 0 ? 'win' : 'loss');

    await user.click(screen.getByRole('button', { name: 'Replay traditional match' }));
    expect(screen.getByTestId('score-home')).toHaveTextContent('0');
    expect(screen.getByTestId('score-away')).toHaveTextContent('0');
    expect(screen.queryByTestId('result-panel')).not.toBeInTheDocument();
    expect(screen.getByTestId('genna-game')).toHaveAttribute('data-phase', 'captains');
  });

  it('returns to a centre/team-half restart after a non-winning goal', () => {
    const { container } = renderGame(nearGoal(0, 3));
    frames(1);
    frames(Math.ceil(GOAL_RESTART_SECONDS / FIXED_STEP_SECONDS) + 1);
    expect(screen.queryByTestId('result-panel')).not.toBeInTheDocument();
    expect(screen.getByTestId('genna-field')).toHaveAttribute('data-ball-x', '36.0000');
    expect(screen.getByTestId('genna-field')).toHaveAttribute('data-ball-y', '18.0000');
    const home = [...container.querySelectorAll('.genna-player--team-1')].map((player) => Number(player.getAttribute('data-x')));
    const away = [...container.querySelectorAll('.genna-player--team-2')].map((player) => Number(player.getAttribute('data-x')));
    expect(home.every((x) => x < 36)).toBe(true);
    expect(away.every((x) => x > 36)).toBe(true);
  });

  it('shows the entire ten-minute half-time before the second half', () => {
    const initial = createExhibitionMatch({ clockRate: 60 });
    initial.phase = 'halftime';
    initial.periodSeconds = FIRST_HALF_SECONDS;
    renderGame(initial);
    expect(screen.getByTestId('match-clock')).toHaveTextContent('10:00');
    expect(screen.getByTestId('strike-button')).toBeDisabled();
    frames(60);
    expect(screen.getByTestId('match-clock')).toHaveTextContent('09:00');
    expect(screen.getByTestId('genna-game')).toHaveAttribute('data-phase', 'halftime');
    frames(540);
    expect(screen.getByTestId('genna-field')).toHaveAttribute('data-period', 'second-half');
    expect(screen.getByTestId('match-clock')).toHaveTextContent('30:00');
    expect(screen.getByTestId('strike-button')).toBeEnabled();
  });

  it('uses a functional extra-time offer and centre restart', async () => {
    const user = userEvent.setup();
    renderGame(exhibitionAtRegulation([2, 2]));
    expect(screen.getByTestId('extra-time-offer')).toHaveTextContent(/20 minutes of extra time/);
    expect(screen.getByTestId('match-clock')).toHaveTextContent('60:00');
    await user.click(screen.getByTestId('start-extra-time'));
    expect(screen.queryByTestId('extra-time-offer')).not.toBeInTheDocument();
    expect(screen.getByTestId('genna-field')).toHaveAttribute('data-period', 'extra-time');
    expect(screen.getByTestId('genna-field')).toHaveAttribute('data-ball-x', '45.0000');
    expect(screen.getByTestId('strike-button')).toBeEnabled();
  });

  it('completes interactive home and automatic away penalties with the correct named draw result', async () => {
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: true,
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }));
    const user = userEvent.setup();
    const { container } = renderGame(penalties());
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
    expect(screen.getByText('Profile: Modern exhibition')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Replay modern exhibition' })).toBeEnabled();
  });

  it('survives rapid repeated actions and restart without stale result, score or profile state', async () => {
    const user = userEvent.setup();
    renderGame(nearGoal(0, 1));
    frames(1);
    frames(90);
    expect(screen.getByTestId('result-panel')).toBeInTheDocument();
    for (let index = 0; index < 5; index += 1) await user.click(screen.getByTestId('genna-restart'));
    expect(screen.getByTestId('score-home')).toHaveTextContent('0');
    expect(screen.getByTestId('score-away')).toHaveTextContent('0');
    expect(screen.queryByTestId('result-panel')).not.toBeInTheDocument();
    expect(screen.getByTestId('genna-game')).toHaveAttribute('data-phase', 'captains');
    await user.click(screen.getByTestId('change-profile'));
    expect(screen.getByTestId('genna-setup')).toBeInTheDocument();
    expect(screen.getByTestId('profile-traditional')).toBeChecked();
  });
});
