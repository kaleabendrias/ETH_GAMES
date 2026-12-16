import { getPhaseLabel } from './engine';
import type { GennaState, PlayerState } from './types';

const VIEW_WIDTH = 900;
const VIEW_HEIGHT = 450;

function PlayerMark({
  player,
  state,
}: {
  readonly player: PlayerState;
  readonly state: GennaState;
}) {
  const x = player.position.x / state.config.fieldWidth * VIEW_WIDTH;
  const y = player.position.y / state.config.fieldHeight * VIEW_HEIGHT;
  const controlled = player.id === state.controlledPlayerId;
  const captain = player.index === 0 && state.phase === 'captains';
  const direction = player.team === 0 ? 1 : -1;
  return (
    <g
      transform={`translate(${x.toFixed(2)} ${y.toFixed(2)})`}
      className={`genna-player genna-player--team-${player.team + 1}${controlled ? ' genna-player--controlled' : ''}${captain ? ` genna-captain genna-captain--${player.team + 1}` : ''}`}
      data-player-id={player.id}
      data-testid={controlled ? 'controlled-player' : undefined}
      data-x={player.position.x.toFixed(4)}
      data-y={player.position.y.toFixed(4)}
      aria-hidden="true"
    >
      {controlled ? <circle className="genna-player__focus-ring" r="17" /> : null}
      <ellipse className="genna-player__shadow" cx="2" cy="8" rx="12" ry="5" />
      <circle className="genna-player__body" r="11" />
      <path
        className="genna-player__stick"
        d={`M ${direction * 5} -5 Q ${direction * 18} -17 ${direction * 22} 0 Q ${direction * 22} 9 ${direction * 14} 8`}
      />
      <text className="genna-player__number" textAnchor="middle" dominantBaseline="central">{player.index + 1}</text>
      {controlled ? <path className="genna-player__marker" d="M -5 -24 L 0 -18 L 5 -24 Z" /> : null}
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
        <defs>
          <linearGradient id="genna-grass" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={state.config.profile === 'traditional' ? '#65704a' : '#315f49'} />
            <stop offset="0.52" stopColor={state.config.profile === 'traditional' ? '#778052' : '#3b7053'} />
            <stop offset="1" stopColor={state.config.profile === 'traditional' ? '#5e6845' : '#28503f'} />
          </linearGradient>
          <pattern id="genna-field-grain" width="38" height="38" patternUnits="userSpaceOnUse">
            <path d="M 0 37 L 38 37" stroke="rgba(255,255,255,.025)" strokeWidth="2" />
            <circle cx="8" cy="11" r="1.2" fill="rgba(255,255,255,.08)" />
            <circle cx="29" cy="24" r="1" fill="rgba(20,40,20,.1)" />
          </pattern>
          <filter id="genna-ball-shadow" x="-100%" y="-100%" width="300%" height="300%">
            <feDropShadow dx="2" dy="4" stdDeviation="3" floodColor="#102b20" floodOpacity=".45" />
          </filter>
        </defs>

        <rect className="genna-field__backdrop" x="0" y="0" width={VIEW_WIDTH} height={VIEW_HEIGHT} rx="20" fill="url(#genna-grass)" />
        <rect x="0" y="0" width={VIEW_WIDTH} height={VIEW_HEIGHT} rx="20" fill="url(#genna-field-grain)" aria-hidden="true" />
        <g className="genna-crowd" aria-hidden="true">
          {Array.from({ length: 24 }, (_, index) => (
            <g key={index} transform={`translate(${28 + index * 37} ${index % 2 === 0 ? 12 : 438})`}>
              <circle r="4" fill={index % 3 === 0 ? '#e7b74f' : index % 3 === 1 ? '#f2e5c4' : '#9e4539'} />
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

        <g className={`genna-goals genna-goals--${state.config.profile}`} aria-hidden="true">
          <line x1="18" y1={centreY - goalHalf} x2="18" y2={centreY + goalHalf} />
          <line x1="882" y1={centreY - goalHalf} x2="882" y2={centreY + goalHalf} />
          {[18, 882].flatMap((x) => [centreY - goalHalf, centreY + goalHalf].map((y) => (
            <g key={`${x}-${y}`} transform={`translate(${x} ${y})`}>
              {state.config.profile === 'traditional' ? (
                <path d="M -8 5 L -6 -4 L 0 -8 L 8 -3 L 7 6 L 0 9 Z" />
              ) : (
                <rect x="-4" y="-8" width="8" height="16" rx="2" />
              )}
            </g>
          )))}
        </g>

        <text className="genna-field__team-label" x="52" y="52" aria-hidden="true">TEAM 1 · ATTACK →</text>
        <text className="genna-field__team-label" x="848" y="52" textAnchor="end" aria-hidden="true">← ATTACK · TEAM 2</text>

        {state.players.map((player) => <PlayerMark key={player.id} player={player} state={state} />)}

        <g
          className={`genna-ball${state.phase === 'captains' ? ' genna-ball--ceremony' : ''}`}
          transform={`translate(${ballX.toFixed(2)} ${ballY.toFixed(2)})`}
          aria-hidden="true"
        >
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
