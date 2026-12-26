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
        <linearGradient id="genna-grass" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={profile === 'traditional' ? '#254536' : '#15453d'} />
          <stop offset="0.52" stopColor={profile === 'traditional' ? '#889740' : '#37835b'} />
          <stop offset="1" stopColor={profile === 'traditional' ? '#36583b' : '#28503f'} />
        </linearGradient>
        <pattern id="genna-field-grain" width="38" height="38" patternUnits="userSpaceOnUse">
          <path d="M 0 37 L 38 37" stroke="rgba(255,255,255,.025)" strokeWidth="2" />
          <circle cx="8" cy="11" r="1.2" fill="rgba(255,255,255,.08)" />
          <circle cx="29" cy="24" r="1" fill="rgba(20,40,20,.1)" />
        </pattern>
        <linearGradient id="wake">
          <stop stopColor="#fff6a5" stopOpacity="0" />
          <stop offset="1" stopColor="#fffbe2" stopOpacity=".86" />
        </linearGradient>
        <pattern id="turf" width="107" height="83" patternUnits="userSpaceOnUse">
          {Array.from({ length: 55 }, (_, index) =>
            <path key={index} transform={`translate(${index * 97 % 107} ${index ** 2 * 17 % 83})`}
              d="M0 0l-1-4 2 3 2-2-1 3z" fill={index % 2 ? '#fff6a018' : '#102f231f'} />)}
        </pattern>
        <filter id="genna-ball-shadow" x="-100%" y="-100%" width="300%" height="300%">
          <feDropShadow dx="2" dy="4" stdDeviation="3" floodColor="#102b20" floodOpacity=".45" />
        </filter>
      </defs>

      <rect className="genna-field__backdrop" x="0" y="0" width={VIEW_WIDTH} height={VIEW_HEIGHT} rx="20" fill="url(#genna-grass)" />
      <rect x="0" y="0" width={VIEW_WIDTH} height={VIEW_HEIGHT} rx="20" fill="url(#genna-field-grain)" aria-hidden="true" />
      {profile === 'exhibition' ?
        <path stroke="#ffffff0d" strokeWidth="90" d="M45 0v450M225 0v450M405 0v450M585 0v450M765 0v450" /> :
        <g fill="#b6864138">
          <ellipse cx="450" cy="225" rx="72" ry="65" />
          <ellipse cx="12" cy="225" rx="87" ry="115" />
          <ellipse cx="888" cy="225" rx="87" ry="115" />
        </g>}
      <rect width="900" height="450" rx="20" fill="url(#turf)" />
      <path stroke="#10272b99" strokeWidth="20" d="M0 10H900M0 440H900" />
      <g className="genna-crowd" aria-hidden="true">
        {Array.from({ length: 86 }, (_, index) => (
          <g key={index} transform={`translate(${15 + index * 10.2} ${index % 2 === 0 ? 10 : 440})`}>
            <circle r="6" fill={index % 3 === 0 ? '#e7b74f' : index % 3 === 1 ? '#f2e5c4' : '#9e4539'} />
            <circle r="3.5" fill="#321e1b" />
            <path d="M -5 6 L 5 6" stroke="rgba(20,35,25,.65)" strokeWidth="3" strokeLinecap="round" />
          </g>
        ))}
      </g>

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
      {controlled ? <circle className="genna-player__focus-ring" r="17" /> : null}
      {swinging && <g transform={`scale(${direction} 1)`}>
        <path className="genna-contact" d="M17 -22 Q36 -7 23 12 Q29 -6 17 -22" fill="#fff6bd" />
      </g>}
      <ellipse className="genna-player__shadow" cx="2" cy="8" rx="12" ry="5" />
      <g stroke="#281d22" strokeWidth="4" strokeLinecap="round">
        <path d={`M-5 5l-2 ${7 + stride}M5 5l2 ${7 - stride}`} />
        <path d="M-10-4l-4 6M10-4l4 6" stroke="#743f27" />
      </g>
      <path className="genna-player__body" d="M-8-9Q0-13 8-9L15-4 11 2 9 1 9 9Q0 13-9 9L-9 1-11 2-15-4Z" />
      <path d="M-9 7Q0 10 9 7" stroke="#100e2044" strokeWidth="3" fill="none" />
      <circle cy="-10" r="6" fill="#874627" />
      <circle cy="-12" r="5.6" fill="#24191d" />
      <path d="M-4-14Q-1-18 3-15" stroke="#ffffff44" fill="none" />
      <path
        className="genna-player__stick"
        d={`M ${direction * 5} -5 Q ${direction * 18} -17 ${direction * 22} 0 Q ${direction * 22} 9 ${direction * 14} 8`}
      />
      <text className="genna-player__number" textAnchor="middle" dominantBaseline="central">{player.index + 1}</text>
      {controlled ? <path className="genna-player__marker" d="M -7 -30 L 0 -20 L 7 -30 Z" /> : null}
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

        {state.players.map((player) => <PlayerMark key={player.id} player={player} state={state} reducedMotion={reducedMotion} />)}

        <g
          className={`genna-ball${state.phase === 'captains' ? ' genna-ball--ceremony' : ''}`}
          transform={`translate(${ballX.toFixed(2)} ${ballY.toFixed(2)})`}
          aria-hidden="true"
        >
          {!reducedMotion && speed > 4 && !state.paused && state.phase === 'playing' ?
            <path transform={`rotate(${heading})`} d={`M0 -6L${-Math.min(69, speed * 3)} 0 0 6Z`} fill="url(#wake)" /> : null}
          <circle r="9" fill="rgba(15,30,20,.22)" transform="translate(2 4)" />
          <circle className="genna-ball__body" r="7" filter="url(#genna-ball-shadow)" />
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
