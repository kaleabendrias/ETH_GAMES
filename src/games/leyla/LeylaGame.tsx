import { useCallback, useContext, useEffect, useRef, useState } from 'react';
import { GameSound } from '../../components/GameSound';
import { ResultPanel } from '../../components/ResultPanel';
import type { GameComponentProps } from '../../types/game';
import { allocation, createGame, holes, legalPits, opposite, refillRound, rival, rowOf, sow } from './engine';
import type { LeylaState, Move, Player } from './engine';
import { Flight } from './Flight';
import type { Transit } from './Flight';
import './leyla.css';

const players = [0, 1] as const;
const near = holes.slice(0, 6);
const far = holes.slice(6).reverse();
const name = (p: Player) => `Player ${p + 1}`;
const pad = (n: number) => String(n).padStart(2, '0');

function Settlement({ state, onContinue, onReplay }: {
  state: LeylaState; onContinue: (loan: boolean) => void; onReplay: () => void;
}) {
  const plan = state.refill!;
  const { settled, gathered, offer, winner, paid, surrendered, lender } = plan;
  const plain = allocation(plan, false);
  const loan = allocation(plan, true);
  const summary = useRef<HTMLElement>(null);
  useEffect(() => {
    summary.current?.scrollIntoView?.({ block: 'nearest' });
  }, []);
  return <section ref={summary} className="ly-settlement" data-testid="round-summary">
    <div>
      <span className="ly-tag">Round {pad(state.round)} · Collection</span>
      <h3>{winner === null ? 'Refill in fours' : 'Final collection'}</h3>
      <p>Free holes return to their row. Claimed holes go to their owner. Both include any counters kept in reserve.</p>
      {paid !== null && <p>{name(paid)} repaid two counters.</p>}
      {surrendered !== null && <p>{name(surrendered)} surrendered one extra counter to {name(rival(surrendered))}.</p>}
      {lender !== null && <p>{name(rival(lender))} still owes two to {name(lender)}.</p>}
      <div className="ly-balance">
        {players.map((p) => <p key={p}><strong>{name(p)}</strong><br />{gathered[p]} collected · {settled[p]} settled</p>)}
      </div>
    </div>
    {winner !== null ? <ResultPanel title={name(winner) + ' wins Leyla'} status="win"
      onRestart={onReplay} restartLabel="Play again">
      {name(rival(winner))} cannot refill a hole with four counters.
    </ResultPanel> : <div>
      <p>Fill {plain.width} holes each. Keep {plain.reserve.join(' / ')} in reserve for Players 1 and 2.</p>
      {offer !== null && <p>{name(offer)} may lend two to {name(rival(offer))}. That fills {loan.width} holes each and leaves {loan.reserve.join(' / ')} in reserve. Repay two when possible.</p>}
      <div className="ly-refill-actions">
        {offer !== null && <button type="button" data-testid="lend-two" onClick={() => onContinue(true)}>Lend two &amp; refill</button>}
        <button type="button" data-testid="refill" onClick={() => onContinue(false)}>
          {offer === null ? 'Start next round' : 'Refill without loan'}
        </button>
      </div>
      <p>One spare counter is surrendered. Two spares can be lent. The richer player retains the remaining surplus.</p>
    </div>}
  </section>;
}

export default function LeylaGame({ onAnnounce }: GameComponentProps) {
  const [state, setState] = useState(createGame);
  const [last, setLast] = useState<Move | null>(null);
  const [transit, setTransit] = useState<Transit | null>(null);
  const [step, setStep] = useState(0);
  const [error, setError] = useState('');
  const board = useRef<HTMLDivElement>(null);
  const play = useContext(GameSound);
  const finish = useCallback(() => setTransit(null), []);
  const visible = transit?.before ?? state;
  const drop = transit?.move.drops[step];
  const pits = drop?.before ?? transit?.move.finalPits ?? state.pits;
  const legal = legalPits(visible);
  const active = visible.currentPlayer;
  const winner = visible.refill?.winner;
  const status = visible.phase === 'playing' ? `${name(active)} to sow` :
    winner != null ? `${name(winner)} wins` : 'Round complete';
  const detail = error || (drop ? `Hole ${drop.to + 1} · ${drop.hand} in hand` :
    transit ? 'Collecting counters' : last ? last.summary : 'Choose a lit hole. Make four across the board to claim a pair.');

  function choose(id: number) {
    if (transit) return;
    const result = sow(state, id);
    if (!result.ok) { setError(result.error); return; }
    const { state: next, move } = result;
    setError('');
    setState(next);
    setLast(move);
    if (!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setStep(0);
      setTransit({ before: state, move, collecting: next.phase !== 'playing' });
    } else play(move.claimed || move.taken ? 'capture' : 'seed');
    board.current?.focus({ preventScroll: true });
    onAnnounce?.(`${move.summary}. ${next.phase === 'playing' ? name(next.currentPlayer) + ' to sow' : 'Round complete'}.`);
  }
  function start(next: LeylaState) {
    setLast(null);
    setState(next);
    setError('');
    board.current?.focus({ preventScroll: true });
    board.current?.closest('.leyla-game')?.scrollIntoView?.({ block: 'start' });
    onAnnounce?.(`Round ${next.round}. ${name(next.currentPlayer)} to sow.`);
  }

  function renderHoles(ids: number[]) {
    return <div className="ly-row">{ids.map((id) => {
      const count = pits[id]!;
      const claim = visible.claims[id]!;
      const enabled = legal.includes(id);
      const arrival = !transit && id === last?.target;
      const paired = !transit && last?.claimed && opposite(last.target) === id;
      return <button type="button" key={id} data-testid={`pit-${id}`} data-pit={id}
        data-count={count} className="ly-hole" data-claim={claim ?? undefined}
        data-lit={enabled} data-landing={drop?.to === id || undefined}
        data-recent={arrival ? 'end' : paired ? 'pair' : !transit && last?.source === id ? 'start' : undefined}
        aria-label={`Hole ${id + 1}, ${name(rowOf(id))}, ${count} counters, ${claim !== null ? 'claimed by ' + name(claim) : enabled ? 'playable' : 'unavailable'}`}
        disabled={!enabled} aria-disabled={!!transit || !enabled} onClick={() => choose(id)}>
        <small>{pad(id + 1)}</small>
        <span className="ly-bowl" aria-hidden="true">
          <span className="ly-counters" data-size={Math.min(8, count)}>
            {Array.from({ length: Math.min(count, 8) }, (_, i) => <i key={i} />)}
          </span>
        </span>
        <b>{count}</b>
        {claim !== null && <span className="ly-owner">{pad(id + 1)} · P{claim + 1}</span>}
      </button>;
    })}</div>;
  }

  return <div className="leyla-game" data-testid="leyla-game" data-phase={visible.phase} data-busy={!!transit}>
    <section className="ly-banner" data-testid="status-bar" role="status">
      <div className="ly-tag">Wegi · Jigjiga · Round {pad(visible.round)}</div>
      <h2>{status}</h2>
      <p aria-hidden={!!transit}>{detail}</p>
    </section>
    <div className="ly-seats" data-testid="scoreboard" aria-label="Round standings">
      {players.map((p) => <section className="ly-seat" key={p} data-owner={p} aria-current={visible.phase === 'playing' && p === active}>
        <span className="ly-sigil" aria-hidden="true"><i /></span>
        <div><strong>{name(p)}</strong><small>{visible.claims.filter((v) => v === p).length} holes claimed</small></div>
        <div className="ly-bank"><b data-bank={p}>{visible.bank[p]}</b><small>Held</small></div>
      </section>)}
    </div>
    <div className="ly-board" data-testid="leyla-board" role="group" tabIndex={-1}
      aria-label="Leyla, two rows of six. Tab to a lit hole and press Enter to sow." ref={board}>
      <div className="ly-edge"><span>Player 2</span><b>→</b><span>Far row</span></div>
      {renderHoles(far)}
      <div className="ly-stripe"><i /><span>↻ Clockwise</span><i /></div>
      {renderHoles(near)}
      <div className="ly-edge"><span>Player 1</span><b>←</b><span>Near row</span></div>
    </div>
    {visible.refill && <Settlement state={visible} onContinue={(loan) => start(refillRound(state, loan))} onReplay={() => start(createGame())} />}
    <div className="ly-meta">
      <span>Turn {pad(visible.turn)} · {visible.lender === null ? 'No outstanding loan' : name(rival(visible.lender)) + ' owes two to ' + name(visible.lender)}</span>
      <a href="#rules-and-sources">Rules &amp; sources ↗</a>
    </div>
    <details className="ly-details">
      <summary>How to play Leyla</summary>
      <ol>
        <li>Choose a lit hole in your own row. Sow its counters clockwise, one in each successive hole. On a final drop into an occupied free hole, pick up the pile and keep going. An empty free hole ends the turn.</li>
        <li>Make exactly four with your final drop in a free hole on the other side to claim it and its opposite. Leave the counters there. The turn ends. Claimed holes receive drops but cannot be lifted.</li>
        <li>Finish in a rival claim to take your drop plus one already there, if present. A last drop into your own claim stays there. Either ends your turn.</li>
        <li>When either player has no lift, collect free holes by row and claims by owner. Add all held counters. Refill equal numbers of holes with four each, retaining surplus. A player unable to fill one hole loses.</li>
      </ol>
      <h3>How this reconstruction settles rounds</h3>
      <p>Repay an earlier loan of two first if four would remain. Surrender a remainder of one. Check for fewer than four before any new loan. If both have two spare and no loan remains, the richer player can lend two. Refill from each player’s left and clear all claims. Unfilled holes remain on the circuit. The next player opens.</p>
      <p>These timing and placement choices are digital conventions. Held counters include reserve and captured counters. Hole numbers and colours are guides. Up to eight counters are drawn, with the full count below. A repeating relay or one reaching the safety limit is rejected without changing the board.</p>
      <h3>Rules provenance · Jigjiga</h3>
      <p>Also called Wegi, Leyla is recorded near Jigjiga in eastern Ethiopia’s Somali Region. This version follows summaries of Pankhurst’s 1971 survey, page 182. We welcome corrections from Jigjiga players, especially about loans and refills. <a href="#rules-and-sources">See the sources</a>.</p>
    </details>
    <details className="ly-details"><summary>Match ledger · {visible.log.length} entries</summary>
      {visible.log.length ? <ol reversed>{visible.log.map((entry, i) => <li key={visible.log.length - i}>{entry}</li>)}</ol> : <p>No moves yet.</p>}
    </details>
    {transit && <Flight transit={transit} onStep={setStep} onEnd={finish} />}
  </div>;
}
