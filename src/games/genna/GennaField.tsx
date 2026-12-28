import { memo } from 'react';
import { getPhaseLabel } from './engine';
import type { GennaState, PlayerState, ProfileId } from './types';

const VIEW_WIDTH = 900;
const VIEW_HEIGHT = 450;

// Keep the turf and spectators out of the live player and ball updates.
const FieldSurface = memo(function FieldSurface({ profile, centreY, goalHalf }: {
  readonly profile: ProfileId;
  readonly centreY: number;
  readonly goalHalf: number;
}) {
  return (
    <>
      <defs>
        <linearGradient id="wake">
          <stop stopColor="#fff6a5" stopOpacity="0" />
          <stop offset="1" stopColor="#fffbe2" stopOpacity=".9" />
        </linearGradient>
        <linearGradient id="genna-ochre" x2=".83" y2="1">
          <stop stopColor="#fff5ac" />
          <stop offset=".5" stopColor="#ffc122" />
          <stop offset="1" stopColor="#bd530b" />
        </linearGradient>
        <linearGradient id="genna-indigo" x2=".83" y2="1">
          <stop stopColor="#4684cd" />
          <stop offset=".5" stopColor="#143777" />
          <stop offset="1" stopColor="#091933" />
        </linearGradient>
        <radialGradient id="genna-rur" cx=".32" cy=".25" r=".78">
          <stop stopColor="white" />
          <stop offset=".58" stopColor="#fff9e3" />
          <stop offset="1" stopColor="#d19d5d" />
        </radialGradient>
      </defs>
      <image className="genna-field__backdrop" href="/art/genna-field.webp" width={VIEW_WIDTH} height={VIEW_HEIGHT} />
      {profile === 'exhibition' && (
        <g aria-hidden="true">
          <rect width={VIEW_WIDTH} height={VIEW_HEIGHT} fill="#006c4f6e" />
          <path stroke="#e5ffd81a" strokeWidth="90" d="M45 25v400M225 25v400M405 25v400M585 25v400M765 25v400" />
        </g>
      )}

      <g className="genna-field__lines" aria-hidden="true">
        <rect x="18" y="25" width="864" height="400" rx="7" />
        <line x1="450" y1="25" x2="450" y2="425" />
        <circle cx="450" cy="225" r="55" />
        <circle className="genna-field__centre-dot" cx="450" cy="225" r="4" />
      </g>

      <g className={`genna-goals genna-goals--${profile}`} aria-hidden="true">
        <line x1="18" y1={centreY - goalHalf} x2="18" y2={centreY + goalHalf} />
        <line x1="882" y1={centreY - goalHalf} x2="882" y2={centreY + goalHalf} />
        {[18, 882].flatMap((x) => [centreY - goalHalf, centreY + goalHalf].map((y) => (
          <g key={`${x}-${y}`} transform={`translate(${x} ${y})`}>
            {profile === 'traditional' ? (
              <path d="M -8 5 L -6 -4 L 0 -8 L 8 -3 L 7 6 L 0 9 Z" />
            ) : (
              <rect x="-4" y="-8" width="8" height="16" rx="2" />
            )}
          </g>
        )))}
      </g>

      <text className="genna-field__team-label" x="52" y="52" aria-hidden="true">TEAM 1 · ATTACK →</text>
      <text className="genna-field__team-label" x="848" y="52" textAnchor="end" aria-hidden="true">← ATTACK · TEAM 2</text>
    </>
  );
});

function PlayerMark({
  player,
  state,
  reducedMotion,
}: {
  readonly player: PlayerState;
  readonly reducedMotion: boolean;
  readonly state: GennaState;
}) {
  const x = player.position.x / state.config.fieldWidth * VIEW_WIDTH;
  const y = player.position.y / state.config.fieldHeight * VIEW_HEIGHT;
  const controlled = player.id === state.controlledPlayerId;
  const captain = player.index === 0 && state.phase === 'captains';
  const stride = !reducedMotion && state.phase === 'playing' && !state.paused
    ? Math.sin((x + y) * .32) * Math.min(3, Math.hypot(player.velocity.x, player.velocity.y))
    : 0;
  const direction = player.team === 0 ? 1 : -1;
  const swinging = !reducedMotion && state.phase === 'playing' && player.stickCooldown > .25;
  return (
    <g
      transform={`translate(${x.toFixed(2)} ${y.toFixed(2)})`}
      className={`genna-player genna-player--team-${player.team + 1}${controlled ? ' genna-player--controlled' : ''}${captain ? ` genna-captain genna-captain--${player.team + 1}` : ''}`}
      data-player-id={player.id}
      data-swing={swinging || undefined}
      data-testid={controlled ? 'controlled-player' : undefined}
      data-x={player.position.x.toFixed(4)}
      data-y={player.position.y.toFixed(4)}
      aria-hidden="true"
    >
      <g className="genna-player__figure">
        <path className="genna-player__shadow" d="M-7 7L4 5 12 8 27 17 24 20Q36 26 31 30T20 27L14 31Z" />
        {controlled && <>
          <circle stroke="#221e17" strokeWidth="5" fill="none" r="21" />
          <circle className="genna-player__focus-ring" r="21" />
        </>}
        {swinging && <g transform={`scale(${direction} 1)`}>
          <path className="genna-contact" d="M17 -22 Q36 -7 23 12 Q29 -6 17 -22" fill="#fff6bd" />
        </g>}
        <ellipse className="genna-player__shadow" cx="2" cy="8" rx="12" ry="5" />
        <g stroke="#281d22" strokeWidth="4" strokeLinecap="round">
          <path d={`M-5 5l-2 ${7 + stride}M5 5l2 ${7 - stride}`} />
          <path d="M-10-4l-4 6M10-4l4 6" stroke="#743f27" />
        </g>
        <path className="genna-player__body" d="M-8-9Q0-13 8-9L15-4 11 2 9 1 9 9Q0 13-9 9L-9 1-11 2-15-4Z" />
        <path d="M-12-5L-8-1M12-5L8-1M-8 7Q0 9 8 7" stroke="#fffada9a" strokeWidth="1.45" fill="none" />
        <path d="M-8 10Q0 12 8 10" stroke="#100e2077" strokeWidth="2.5" fill="none" />
        <circle cy="-10" r="6.4" fill="#874627" stroke="#422015" />
        <circle cy="-12" r="5.6" fill="#24191d" />
        <path d="M-4-14Q-1-18 3-15" stroke="#ffffff44" fill="none" />
        <g transform={`scale(${direction} 1)`}>
          <g className="genna-player__stick">
            <path d="M7 -5Q19 -17 22 0Q23 10 14 8" />
            <path d="M8 -6Q19 -18 22 0Q23 9 14 7" stroke="#e4aa62" strokeWidth="1.5" />
          </g>
        </g>
        <text className="genna-player__number" textAnchor="middle" dominantBaseline="central">{player.index + 1}</text>
        {controlled ? <path className="genna-player__marker" d="M -7 -30 L 0 -20 L 7 -30 Z" /> : null}
      </g>
    </g>
  );
}

export function GennaField({
  state,
  reducedMotion,
}: {
  readonly state: GennaState;
  readonly reducedMotion: boolean;
}) {
  const ballX = state.ball.position.x / state.config.fieldWidth * VIEW_WIDTH;
  const ballY = state.ball.position.y / state.config.fieldHeight * VIEW_HEIGHT;
  const centreY = VIEW_HEIGHT / 2;
  const goalHalf = state.config.goalWidth / state.config.fieldHeight * VIEW_HEIGHT / 2;
  const controlled = state.players.find((player) => player.id === state.controlledPlayerId);
  const speed = Math.hypot(state.ball.velocity.x, state.ball.velocity.y);
  const heading = Math.atan2(state.ball.velocity.y, state.ball.velocity.x) * 180 / Math.PI;
  const description = `${getPhaseLabel(state)}. Team 1 ${state.score[0]}, Team 2 ${state.score[1]}. Ball at ${state.ball.position.x.toFixed(1)} by ${state.ball.position.y.toFixed(1)} metres. ${controlled === undefined ? '' : `Controlled Team 1 player ${controlled.index + 1} at ${controlled.position.x.toFixed(1)} by ${controlled.position.y.toFixed(1)} metres.`} Team 1 attacks right; Team 2 attacks left.`;

  return (
    <div
      className="genna-field-frame"
      data-testid="field-focus"
      tabIndex={0}
      role="group"
      aria-label="Genna field controls. Focus here, then use WASD or arrows to move, Space to strike, E to pass, Shift to shield, Q to switch and P to pause."
      data-reduced-motion={reducedMotion}
    >
      <svg
        className="genna-field"
        data-testid="genna-field"
        data-phase={state.phase}
        data-period={state.period}
        data-ball-x={state.ball.position.x.toFixed(4)}
        data-ball-y={state.ball.position.y.toFixed(4)}
        viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`}
        role="img"
        aria-labelledby="genna-field-title genna-field-description"
      >
        <title id="genna-field-title">Live Genna field · {getPhaseLabel(state)}</title>
        <desc id="genna-field-description">{description}</desc>
        <FieldSurface profile={state.config.profile} centreY={centreY} goalHalf={goalHalf} />

        {/* Draw the controlled player above close challenges and keep the ball on top. */}
        {state.players.map((player) => player === controlled ? null :
          <PlayerMark key={player.id} player={player} state={state} reducedMotion={reducedMotion} />)}
        {controlled && <PlayerMark player={controlled} state={state} reducedMotion={reducedMotion} />}

        <g
          className={`genna-ball${state.phase === 'captains' ? ' genna-ball--ceremony' : ''}`}
          transform={`translate(${ballX.toFixed(2)} ${ballY.toFixed(2)})`}
          aria-hidden="true"
        >
          {!reducedMotion && speed > 4 && !state.paused && state.phase === 'playing' ?
            <path transform={`rotate(${heading})`} d={`M0 -6L${-Math.min(69, speed * 3)} 0 0 6Z`} fill="url(#wake)" /> : null}
          <ellipse rx="10" ry="7" fill="#1d180a66" transform="translate(4 6)" />
          <circle className="genna-ball__body" r="8.5" />
          <path d="M -3 -2 Q 0 -5 4 -2 M -4 2 Q 0 5 4 1" fill="none" stroke="#9c7950" strokeWidth="1.2" strokeLinecap="round" />
        </g>

        {state.phase === 'captains' ? (
          <g className="genna-field-overlay genna-field-overlay--ritual" aria-hidden="true">
            <rect x="286" y="72" width="328" height="58" rx="18" />
            <text x="450" y="98" textAnchor="middle">CAPTAINS’ STICK TAP</text>
            <text className="genna-field-overlay__small" x="450" y="117" textAnchor="middle">ገና · centre ball · then the starting hit</text>
          </g>
        ) : null}
        {state.phase === 'goal' ? (
          <g className="genna-field-overlay genna-field-overlay--goal" aria-hidden="true">
            {!reducedMotion && <g transform="translate(450 108)">
              {Array.from({ length: 24 }, (_, i) =>
                <g key={i} transform={`rotate(${i * 15})`}>
                  <path className="genna-celebration" d="M0 0h14l-6 4H0Z"
                    fill={i % 2 ? '#ffe27a' : '#fffef6'} style={{ animationDelay: (i % 4) * 36 + 'ms' }} />
                </g>)}
            </g>}
            <rect x="340" y="76" width="220" height="64" rx="22" />
            <text x="450" y="116" textAnchor="middle">GOAL! · ጎል</text>
          </g>
        ) : null}
        {state.paused ? (
          <g className="genna-field-overlay genna-field-overlay--paused" aria-hidden="true">
            <rect x="0" y="0" width="900" height="450" rx="20" />
            <text x="450" y="220" textAnchor="middle">PAUSED</text>
            <text className="genna-field-overlay__small" x="450" y="247" textAnchor="middle">Physics and match clocks are stopped</text>
          </g>
        ) : null}
        {state.phase === 'halftime' || state.phase === 'extra-time-offer' ? (
          <g className="genna-field-overlay genna-field-overlay--interval" aria-hidden="true">
            <rect x="290" y="165" width="320" height="102" rx="20" />
            <text x="450" y="207" textAnchor="middle">{state.phase === 'halftime' ? 'HALF-TIME' : '60 MINUTES · LEVEL'}</text>
            <text className="genna-field-overlay__small" x="450" y="235" textAnchor="middle">{state.phase === 'halftime' ? '10 match minutes · second half follows' : '20 minutes of extra time are ready'}</text>
          </g>
        ) : null}
      </svg>
      <div className="genna-field-caption">
        <span><i className="genna-team-dot genna-team-dot--one" />You · Team 1 →</span>
        <span><i className="genna-team-dot genna-team-dot--two" />← Team 2 · deterministic AI</span>
        <span>{state.config.fieldWidth} × {state.config.fieldHeight} m{state.config.profile === 'traditional' ? ' · digital coordinates' : ''}</span>
      </div>
    </div>
  );
}
