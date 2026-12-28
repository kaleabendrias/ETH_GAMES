import { useRef, useState } from 'react';
import { Icon } from '../../components/Icon';
import { ResultPanel } from '../../components/ResultPanel';
import type { GameComponentProps } from '../../types/game';
import { createGame, legalPits, nextGame, onBoard, owner, row, sow } from './engine';
import type { Flight, Player, TapataState } from './engine';
import { useFlight } from './MoveMotion';
import { tapataMetadata } from './metadata';
import './tapata.css';

const far = row(1).reverse();
const near = row(0);
const number = (n: number) => String(n).padStart(2, '0');

function Seat({ state, player }: { state: TapataState; player: Player }) {
  const active = (state.winner ?? state.currentPlayer) === player;
  return (
    <section className="ta-seat" data-seat={player} aria-current={active}>
      <i className="ta-gem" aria-hidden="true" />
      <div>
        <strong>Player {player + 1}</strong>
        <small>{onBoard(state.pits, player)} on board · {state.captured[player]} taken</small>
      </div>
      <span className="ta-streak" aria-label={`${state.streak[player]} consecutive wins out of 5`}>
        {Array.from({ length: 5 }, (_, i) => <i key={i} data-filled={i < state.streak[player]} />)}
        <b>{state.streak[player]}/5</b>
      </span>
    </section>
  );
}

function describe(flights: readonly Flight[], choice: number | undefined) {
  const drops = flights.filter((f) => f.kind !== 'capture');
  const redirect = drops.find((f) => f.via !== null);
  const target = choice ?? drops.at(-1)?.to;
  const taken = flights.find((f) => f.kind === 'capture');
  if (target === undefined) return '';
  if (choice !== undefined) return `Relay choice at pit ${choice + 1}`;
  if (redirect && redirect.via !== null && !taken) return `Redirect from pit ${redirect.via + 1} to pit ${redirect.to + 1}`;
  return `${drops.length} ${drops.length === 1 ? 'drop' : 'drops'} → pit ${target + 1}${taken ? ' · Capture ' + taken.amount : ''}`;
}

export default function TapataGame({ onAnnounce }: GameComponentProps) {
  const [state, setState] = useState(() => createGame());
  const [before, setBefore] = useState(state);
  const [selected, setSelected] = useState<number | null>(null);
  const [previous, setPrevious] = useState<readonly Flight[]>([]);
  const [history, setHistory] = useState<string[]>([]);
  const { begin, current, layer } = useFlight();
  const moveButton = useRef<HTMLButtonElement>(null);
  const score = current ? before : state;
  const legal = legalPits(state);
  const active = !current && legal.length > 0;
  const chosen = selected !== null && legal.includes(selected) ? selected : legal[0];
  const preview = active && chosen !== undefined ? sow(state, chosen) : null;
  const player = state.currentPlayer;
  const opening = state.turn <= 2 && !state.choice;
  const shown = current?.pits ?? state.pits;

  function commit(id: number) {
    if (!active) return;
    const result = sow(state, id);
    if (!result.ok) { setSelected(id); return; }
    const { state: next, flights } = result;
    setHistory((items) => [`Player ${player + 1} · Pit ${id + 1} · ${describe(flights, next.choice?.landing)}`, ...items]);
    setSelected(null);
    setBefore(state);
    setState(next);
    setPrevious(flights);
    begin(flights);
    onAnnounce?.(next.winner === null ? `${next.message} Player ${next.currentPlayer + 1} to play.` : `Player ${next.winner + 1} wins.`);
  }
  function cycle(delta: number) {
    if (chosen === undefined || !active) return;
    setSelected(legal[(legal.indexOf(chosen) + delta + legal.length) % legal.length]!);
  }
  function renderRow(ids: number[]) {
    return <div className="ta-row">{ids.map((id) => {
      const count = shown[id]!;
      const enabled = active && legal.includes(id);
      const isSelected = enabled && chosen === id;
      const recent = !current && previous.some((f) => f.kind === 'capture' && f.from === id)
        ? 'capture' : !current && previous.at(-1)?.to === id
          ? 'end' : !current && previous[0]?.from === id ? 'start' : undefined;
      return (
        <button key={id} className="ta-pit" type="button" data-testid={`pit-${id}`}
          data-pit={id} data-count={count} data-seat={owner(id)} data-recent={recent}
          data-landing={current?.to === id || undefined} data-via={current?.via === id || undefined}
          data-relay={state.choice?.landing === id || undefined}
          aria-label={`Pit ${id + 1}, Player ${owner(id) + 1}, ${count} stones${enabled ? ', playable' : ''}`}
          aria-pressed={isSelected} disabled={!enabled}
          onFocus={() => setSelected(id)} onMouseEnter={() => { if (enabled) setSelected(id); }}
          onClick={() => { commit(id); moveButton.current?.focus({ preventScroll: true }); }}>
          <small>{number(id + 1)}</small>
          <span className="ta-well" aria-hidden="true">
            <span className="ta-stones" data-size={Math.min(count, 8)}>
              {Array.from({ length: Math.min(count, 8) }, (_, i) => <i className="ta-gem" key={i} />)}
            </span>
          </span>
          <b>{count}</b>
        </button>
      );
    })}</div>;
  }
  const phase = state.choice ? 'Relay choice' : opening ? 'Opening' : 'Sow';
  const previewLabel = preview?.ok ? describe(preview.flights, preview.state.choice?.landing) : preview?.error;
  const last = previous.find((f) => f.via !== null);
  const inMotion = current?.kind === 'capture' ? `Taking ${current.amount} from pit ${current.from + 1}`
    : current && (current.via !== null ? `Redirect · ${current.via + 1} → ${current.to + 1}` : `Sowing into pit ${current.to + 1}`);
  return (
    <div className="tapata-game" data-testid="tapata-game" data-phase={state.phase} data-busy={!!current}>
      <div className="ta-score" data-testid="scoreboard" aria-label="Match score">
        <Seat state={score} player={0} />
        <div className="ta-round"><small>Game {number(state.game)}</small><strong>Turn {number(score.turn)}</strong></div>
        <Seat state={score} player={1} />
      </div>
      <div className="ta-info" role="status" data-testid="status-bar">
        <strong>{current ? 'In play' : active ? `Player ${player + 1} · ${phase}` : 'Game over'}</strong>
        <span>{inMotion ?? (active && opening ? player === 0 ? 'Pick a glowing pit on your right.' : 'Choose from the glowing pits at top left.'  : state.message)}</span>
      </div>
      <div className="ta-board" data-testid="tapata-board" role="group" aria-label="Tapata, two rows of twelve pits">
        <div className="ta-rim"><span>Player 2</span><b>←</b><span>Far row</span></div>
        {renderRow(far)}
        <div className="ta-inlay"><i /><span>↶ Anticlockwise</span><i /></div>
        {renderRow(near)}
        <div className="ta-rim"><span>Player 1</span><b>→</b><span>Near row</span></div>
        {layer}
      </div>
      {(state.winner === null && state.phase !== 'blocked') || current ? (
        <div className="ta-controls" onKeyDown={(e) => {
          if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
            e.preventDefault(); cycle(e.key === 'ArrowRight' ? 1 : -1);
          }
        }}>
          <p data-testid="move-preview"><small>{current ? 'On the board' : 'Move preview'}</small>{inMotion ?? previewLabel}</p>
          <div className="ta-actions">
            <button type="button" onClick={() => cycle(-1)} disabled={!active} aria-label="Previous legal pit"><Icon name="left" /></button>
            <button type="button" ref={moveButton} data-testid="sow" aria-disabled={!active || !preview?.ok}
              onClick={() => { if (chosen !== undefined) commit(chosen); }}>
              {current ? 'Sowing…' : `${state.choice ? 'Relay' : 'Sow'} pit ${(chosen ?? 0) + 1}`}
            </button>
            <button type="button" onClick={() => cycle(1)} disabled={!active} aria-label="Next legal pit"><Icon name="right" /></button>
          </div>
        </div>
      ) : (
        <ResultPanel status={state.winner === null ? 'complete' : 'win'}
          title={state.winner === null ? 'No permitted move' : `Player ${state.winner + 1} wins the ${state.matchWinner === null ? 'game' : 'match'}`}
          onRestart={() => { setState(nextGame(state)); setHistory([]); setPrevious([]); setSelected(null); }}
          restartLabel={state.matchWinner === null ? 'Next game' : 'New match'}>
          {state.winner === null ? state.message : `${state.streak[state.winner]} of 5 consecutive wins. The opposing row is empty.`}
        </ResultPanel>
      )}
      {previous.length > 0 && !current && <p className="ta-recap" data-testid="last-move">
        {last && last.via !== null && <b>Redirect · {last.via + 1} → {last.to + 1} </b>}
        {opening ? state.message : describe(previous, undefined)}
      </p>}
      <div className="ta-foot">
        <label>
          <input type="checkbox" checked={state.restricted} data-testid="disputed-restriction"
            disabled={state.game !== 1 || state.turn !== 1 || !!state.choice || !!current}
            onChange={(e) => { setState(createGame(e.target.checked)); setSelected(null); }} />
          Disputed restriction · {state.restricted ? 'Ludii model' : 'Digital alternative'}
        </label>
        <span>Konso · First to five consecutive wins</span>
      </div>
      <details className="ta-help">
        <summary>How to play Tapata</summary>
        <p>Tapata, also called Tagéga, is a two-player game from Konso. This reconstruction follows accounts of Pankhurst’s 1971 survey, page 187. <a href="#rules-and-sources">View sources</a>.</p>
        <ol>
          <li>Open from the right half of your row. For Player 2 that is the left half on screen. On this first turn only, send a last stone heading for home into the first opposing pit.</li>
          <li>Click a glowing pit to sow all its stones anticlockwise. Or use the large arrows and Sow button. Tab to a legal pit to preview it, then press Enter or Space.</li>
          <li>On later turns, relay from an occupied landing by lifting the entire pile and continuing. An empty opposing pit ends your turn. An empty home pit also captures all stones opposite.</li>
          <li>Empty the other row to win. Taken stones track the board, not points. Five wins in a row win the match.</li>
        </ol>
        <p><strong>Choose before the first game. Disputed restriction on.</strong> {tapataMetadata.rulesProfiles[1].description}</p>
        <p><strong>With the disputed restriction off.</strong> {tapataMetadata.rulesProfiles[0].description}</p>
        <p>Player 1 starts each board here. Stone colours mark rows. Large piles show up to eight stones and the exact count. A repeating automatic relay is rejected. If no permitted lift remains with both rows occupied, start a fresh board without changing the streak. These are digital conventions.</p>
      </details>
      {history.length > 0 && <details className="ta-help">
        <summary>Move record · {history.length}</summary>
        <ol reversed>{history.map((move, i) => <li key={history.length - i}>{move}</li>)}</ol>
      </details>}
    </div>
  );
}
