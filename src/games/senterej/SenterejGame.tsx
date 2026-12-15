import { useEffect, useRef, useState } from 'react';
import { Button } from '../../components/Button';
import { ResultPanel } from '../../components/ResultPanel';
import { StatusBar } from '../../components/StatusBar';
import type { GameComponentProps } from '../../types/game';
import { supportingPieces, squareName } from './board';
import {
  PIECE_NAMES,
  SEVEN_MOVE_LIMIT,
  SHORT_PLAYER_NAMES,
} from './constants';
import {
  canClaimBareKing,
  canClaimSevenMove,
  canRetractWereraMove,
  claimDraw,
  createGame,
  getLegalMoves,
  getPositionStatus,
  isInCheck,
  makeMove,
  retractWereraMove,
} from './engine';
import { SenterejBoard, PieceMark } from './SenterejBoard';
import type { SenterejBoardHandle } from './SenterejBoard';
import { SenterejInstructions } from './SenterejInstructions';
import type {
  DrawReason,
  GameResult,
  LegalMove,
  Player,
  SenterejState,
} from './types';
import './senterej.css';

function resultMessage(result: GameResult): string {
  if (result.outcome === 'win') {
    return `${SHORT_PLAYER_NAMES[result.winner]} wins by checkmate.`;
  }
  if (result.reason === 'bare-king') {
    return `Draw: ${SHORT_PLAYER_NAMES[result.player]} has a negus without non-pawn support${result.claimed ? ' and claimed the draw' : '; an unsupported negus cannot be mated'}.`;
  }
  return `Draw: ${SHORT_PLAYER_NAMES[result.player]}’s sole supporting piece completed ${SEVEN_MOVE_LIMIT} moves without mate.`;
}

function currentStatus(state: SenterejState): string {
  if (state.result !== null) {
    return resultMessage(state.result);
  }
  if (state.phase === 'werera') {
    const checks = (['light', 'dark'] as const).filter((player) => isInCheck(state, player));
    return `Werera mobilisation: both sides may move without ordinary alternation.${checks.length > 0 ? ` ${checks.map((player) => SHORT_PLAYER_NAMES[player]).join(' and ')} negus in check.` : ''}`;
  }
  const player = state.currentPlayer ?? 'light';
  const status = getPositionStatus(state);
  if (status === 'stalemate-unresolved') {
    return `${SHORT_PLAYER_NAMES[player]} has no legal move without check. The sources consulted do not settle this outcome; no result is awarded.`;
  }
  return `${SHORT_PLAYER_NAMES[player]} to move${status === 'check' ? ' · negus in check' : ''}. Werera ended at the first capture; ordinary alternation now applies.`;
}

function SeatControls({
  active,
  canRetract,
  onSelect,
  onRetract,
}: {
  readonly active: Player;
  readonly canRetract: boolean;
  readonly onSelect: (player: Player) => void;
  readonly onRetract: () => void;
}) {
  return (
    <fieldset className="senterej-seats" data-testid="werera-controls">
      <legend>Werera seat controls · either side may act</legend>
      {(['light', 'dark'] as const).map((player) => (
        <button
          type="button"
          key={player}
          data-testid={`seat-${player}`}
          className="senterej-seat"
          data-active={active === player}
          aria-pressed={active === player}
          onClick={() => onSelect(player)}
        >
          <span>{SHORT_PLAYER_NAMES[player]}</span>
          <small>{active === player ? 'Moving this side' : 'Switch to this side'}</small>
        </button>
      ))}
      <Button
        className="senterej-retract"
        variant="ghost"
        size="sm"
        disabled={!canRetract}
        onClick={onRetract}
        data-testid="retract-werera"
      >
        Retract {SHORT_PLAYER_NAMES[active]}’s latest werera move
      </Button>
      <p>No turn lock or move quota applies until the first capture. Retraction is limited to the selected seat’s own latest move.</p>
    </fieldset>
  );
}

function CapturedPanel({ state }: { readonly state: SenterejState }) {
  return (
    <section className="senterej-captured" aria-labelledby="senterej-captured-title">
      <h3 id="senterej-captured-title">Captured pieces</h3>
      <div>
        {(['light', 'dark'] as const).map((player) => (
          <article key={player}>
            <h4>{SHORT_PLAYER_NAMES[player]} captured <span>{state.capturedBy[player].length}</span></h4>
            {state.capturedBy[player].length === 0 ? <p>None yet.</p> : (
              <ul aria-label={`Pieces captured by ${SHORT_PLAYER_NAMES[player]}`}>
                {state.capturedBy[player].map((piece) => (
                  <li key={piece.id} title={`${SHORT_PLAYER_NAMES[piece.player]} ${PIECE_NAMES[piece.kind]}`}>
                    <PieceMark piece={piece} />
                    <span className="visually-hidden">{SHORT_PLAYER_NAMES[piece.player]} {PIECE_NAMES[piece.kind]}</span>
                  </li>
                ))}
              </ul>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}

function EndgamePanel({
  state,
  onClaim,
}: {
  readonly state: SenterejState;
  readonly onClaim: (player: Player, reason: DrawReason) => void;
}) {
  return (
    <section className="senterej-endgame" aria-labelledby="senterej-endgame-title">
      <div>
        <p className="eyebrow">Documented special draws</p>
        <h3 id="senterej-endgame-title">Endgame claims &amp; counts</h3>
        <p>Medeq are excluded from support. Seven-move counts advance only when the identified sole support moves.</p>
      </div>
      <div className="senterej-endgame__players">
        {(['light', 'dark'] as const).map((player) => {
          const support = supportingPieces(state.board, player);
          const tracker = state.sevenMove[player];
          return (
            <article key={player} data-testid={`endgame-${player}`}>
              <h4>{SHORT_PLAYER_NAMES[player]}</h4>
              <p>{support.length === 0 ? 'No non-pawn support · bare-negus draw available to claim.' : `${support.length} non-pawn ${support.length === 1 ? 'support' : 'supports'}.`}</p>
              <p>{tracker === null ? `Seven-move rule inactive.${support.length === 1 ? ' It begins after this position is reached by a legal move.' : ''}` : `${PIECE_NAMES[tracker.pieceKind]} count: ${tracker.moves} / ${SEVEN_MOVE_LIMIT}.`}</p>
              <div className="button-row">
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={!canClaimBareKing(state, player)}
                  onClick={() => onClaim(player, 'bare-king')}
                  data-testid={`claim-bare-${player}`}
                >
                  Claim bare-negus draw
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={!canClaimSevenMove(state, player)}
                  onClick={() => onClaim(player, 'seven-move')}
                  data-testid={`claim-seven-${player}`}
                >
                  Claim seven-move draw
                </Button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

function MoveHistory({ state }: { readonly state: SenterejState }) {
  return (
    <section className="senterej-history" aria-labelledby="senterej-history-title" data-testid="move-history">
      <div className="senterej-history__heading">
        <h3 id="senterej-history-title">Move history</h3>
        <span>{state.history.length} {state.history.length === 1 ? 'move' : 'moves'}</span>
      </div>
      {state.history.length === 0 ? (
        <p>No moves yet. Werera begins with both seats free to mobilise.</p>
      ) : (
        <ol>
          {state.history.map((move) => (
            <li key={move.number} value={move.number} data-phase={move.phase}>
              <span className="senterej-history__number">{move.number}.</span>
              <div>
                <span>{move.notation}</span>
                <small>{move.phase === 'werera' ? 'Werera' : 'Alternating'}{state.firstCapture?.moveNumber === move.number ? ' · first capture: werera ends' : ''}{move.captured !== null ? ` · ${PIECE_NAMES[move.captured.kind]} captured` : ''}</small>
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

export interface SenterejGameProps extends GameComponentProps {
  /** Optional deterministic position for integration tests and replay embeds. */
  readonly initialState?: SenterejState;
}

export default function SenterejGame({ onAnnounce, initialState }: SenterejGameProps) {
  const [state, setState] = useState<SenterejState>(() => initialState ?? createGame());
  const stateRef = useRef(state);
  const boardRef = useRef<SenterejBoardHandle>(null);
  const [activePlayer, setActivePlayer] = useState<Player>(initialState?.currentPlayer ?? 'light');
  const [selected, setSelected] = useState<number | null>(null);
  const [pendingPromotion, setPendingPromotion] = useState<LegalMove | null>(null);
  const [feedback, setFeedback] = useState('Werera begins. Choose Light or Dark and move without waiting for the other side.');
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    onAnnounce?.(feedback);
  }, [feedback, onAnnounce]);

  const restart = () => {
    const fresh = createGame();
    stateRef.current = fresh;
    setState(fresh);
    setActivePlayer('light');
    setSelected(null);
    setPendingPromotion(null);
    setFailed(false);
    setFeedback('New game. Werera begins with both sides free to mobilise until the first capture.');
  };

  const selectedMoves = selected === null ? [] : getLegalMoves(state, activePlayer, selected);

  const commitMove = (player: Player, move: LegalMove, promotion?: 'fers') => {
    const result = makeMove(stateRef.current, player, move.from, move.to, promotion);
    if (!result.ok) {
      setFailed(true);
      setFeedback(result.error.message);
      return;
    }

    stateRef.current = result.state;
    setState(result.state);
    setSelected(null);
    setPendingPromotion(null);
    if (promotion === 'fers') {
      boardRef.current?.focusSquare(move.to);
    }
    setFailed(false);
    if (result.state.currentPlayer !== null) {
      setActivePlayer(result.state.currentPlayer);
    }

    const transitioned = result.move.phase === 'werera' && result.move.captured !== null;
    const transitionMessage = transitioned
      ? ` First capture: ${SHORT_PLAYER_NAMES[result.move.player]} captured ${PIECE_NAMES[result.move.captured?.kind ?? 'medeq']}; werera is over and ${SHORT_PLAYER_NAMES[result.state.currentPlayer ?? 'light']} moves first in alternating play under the local non-capturer-first convention.`
      : '';
    setFeedback(result.state.result === null
      ? `${result.move.notation}.${transitionMessage}`
      : `${result.move.notation}. ${resultMessage(result.state.result)}`);
  };

  const selectPiece = (player: Player, square: number) => {
    const piece = stateRef.current.board[square];
    if (piece === null || piece === undefined) {
      return;
    }
    setSelected(square);
    setPendingPromotion(null);
    setFailed(false);
    const count = getLegalMoves(stateRef.current, player, square).length;
    setFeedback(`${SHORT_PLAYER_NAMES[player]} ${PIECE_NAMES[piece.kind]} selected on ${squareName(square)}: ${count} legal ${count === 1 ? 'destination' : 'destinations'}.`);
  };

  const onSquare = (square: number) => {
    if (pendingPromotion !== null) {
      setFailed(true);
      setFeedback('Finish or cancel the pending fers promotion before choosing another square.');
      return;
    }
    if (selected === square) {
      setSelected(null);
      setFailed(false);
      setFeedback(`${squareName(square)} deselected.`);
      return;
    }

    if (selected !== null) {
      const legal = getLegalMoves(stateRef.current, activePlayer, selected)
        .find((move) => move.to === square);
      if (legal !== undefined) {
        if (legal.promotion === 'fers') {
          setPendingPromotion(legal);
          setFailed(false);
          setFeedback(`Medeq reaches ${squareName(square)}. Confirm its only legal promotion: fers.`);
        } else {
          commitMove(activePlayer, legal);
        }
        return;
      }
    }

    const piece = stateRef.current.board[square];
    if (piece?.player === activePlayer) {
      selectPiece(activePlayer, square);
      return;
    }
    if (selected !== null) {
      const result = makeMove(stateRef.current, activePlayer, selected, square);
      setFailed(true);
      setFeedback(result.ok ? 'That move is not available.' : result.error.message);
      return;
    }

    setFailed(true);
    setFeedback(piece === null || piece === undefined
      ? `Select a ${SHORT_PLAYER_NAMES[activePlayer]} piece before choosing a destination.`
      : `That ${PIECE_NAMES[piece.kind]} belongs to ${SHORT_PLAYER_NAMES[piece.player]}. Switch seats during werera or wait for your alternating turn.`);
  };

  const onRetract = () => {
    const result = retractWereraMove(stateRef.current, activePlayer);
    if (!result.ok) {
      setFailed(true);
      setFeedback(result.error.message);
      return;
    }

    stateRef.current = result.state;
    setState(result.state);
    setSelected(null);
    setPendingPromotion(null);
    setFailed(false);
    boardRef.current?.focusSquare(result.retracted.from);
    setFeedback(`${SHORT_PLAYER_NAMES[activePlayer]} retracted ${PIECE_NAMES[result.retracted.pieceKind]} ${squareName(result.retracted.from)}–${squareName(result.retracted.to)}. Werera continues; choose a substitute move.`);
  };

  const onClaim = (player: Player, reason: DrawReason) => {
    const result = claimDraw(stateRef.current, player, reason);
    if (!result.ok) {
      setFailed(true);
      setFeedback(result.error.message);
      return;
    }
    stateRef.current = result.state;
    setState(result.state);
    setSelected(null);
    setPendingPromotion(null);
    setFailed(false);
    setFeedback(result.state.result === null ? 'Draw claimed.' : resultMessage(result.state.result));
  };

  const status = getPositionStatus(state);

  return (
    <div className="senterej-game" data-testid="senterej-game" data-phase={state.phase}>
      <header className="senterej-play-header">
        <div>
          <p className="eyebrow">Senterej.com rules · historical reconstruction</p>
          <h2>{state.phase === 'werera' ? 'Werera · mobilisation' : state.phase === 'alternating' ? 'Alternating play' : 'Game complete'}</h2>
          <p>Two local players · no material score · checkmate or documented draw</p>
        </div>
        <div className="senterej-play-header__actions">
          <span className="senterej-phase-badge" data-testid="phase-indicator">{state.phase === 'werera' ? 'Both seats free' : state.phase === 'alternating' ? `${SHORT_PLAYER_NAMES[state.currentPlayer ?? 'light']} turn` : 'Result recorded'}</span>
          <Button variant="secondary" size="sm" onClick={restart} data-testid="senterej-restart">Restart senterej</Button>
        </div>
      </header>

      <StatusBar label={state.phase === 'finished' ? 'Result' : state.phase === 'werera' ? 'Werera' : 'Turn'} tone={failed ? 'warning' : state.phase === 'finished' ? 'success' : 'turn'}>
        <span>{currentStatus(state)}</span>
        <span className="senterej-feedback">{feedback}</span>
      </StatusBar>

      {state.phase === 'werera' ? (
        <SeatControls
          active={activePlayer}
          canRetract={canRetractWereraMove(state, activePlayer)}
          onRetract={onRetract}
          onSelect={(player) => {
            setActivePlayer(player);
            setSelected(null);
            setPendingPromotion(null);
            setFailed(false);
            setFeedback(`${SHORT_PLAYER_NAMES[player]} seat selected. Werera does not require waiting for the opponent.`);
          }}
        />
      ) : null}

      <div className="senterej-play-layout">
        <div className="senterej-board-column">
          <SenterejBoard
            ref={boardRef}
            state={state}
            activePlayer={activePlayer}
            selected={selected}
            legalMoves={selectedMoves}
            onSquare={onSquare}
          />
          {pendingPromotion === null ? null : (
            <section className="senterej-promotion" role="dialog" aria-labelledby="senterej-promotion-title" data-testid="promotion-dialog">
              <div>
                <p className="eyebrow">Last-rank promotion</p>
                <h3 id="senterej-promotion-title">Promote medeq on {squareName(pendingPromotion.to)}</h3>
                <p>Fers is the only choice in this reconstruction. No rook, horse, fil or other promotion is legal.</p>
              </div>
              <div className="button-row">
                <Button autoFocus onClick={() => commitMove(activePlayer, pendingPromotion, 'fers')} data-testid="promote-fers">Promote to fers</Button>
                <Button variant="ghost" onClick={() => {
                  const invokingSquare = pendingPromotion.from;
                  setPendingPromotion(null);
                  setSelected(null);
                  setFailed(false);
                  boardRef.current?.focusSquare(invokingSquare);
                  setFeedback('Promotion cancelled. The medeq has not moved and is deselected.');
                }}>Cancel</Button>
              </div>
            </section>
          )}
          {status === 'stalemate-unresolved' ? (
            <aside className="senterej-unresolved" data-testid="stalemate-notice">
              <h3>No legal move · outcome unresolved in the evidence</h3>
              <p>This is not declared a win or automatic draw. Review the reconstruction note or restart; a documented draw claim remains available if eligible.</p>
            </aside>
          ) : null}
        </div>
        <aside className="senterej-side-panel" aria-label="Game record and endgame status">
          <CapturedPanel state={state} />
          <EndgamePanel state={state} onClaim={onClaim} />
          <MoveHistory state={state} />
        </aside>
      </div>

      {state.result === null ? null : (
        <ResultPanel
          status={state.result.outcome === 'draw' ? 'draw' : 'win'}
          title={state.result.outcome === 'win' ? `${SHORT_PLAYER_NAMES[state.result.winner]} wins by checkmate` : state.result.reason === 'bare-king' ? 'Draw · bare negus' : 'Draw · seven-move rule'}
          onRestart={restart}
          restartLabel="Replay senterej"
        >
          <p>{resultMessage(state.result)}</p>
          <p>{state.history.length} moves recorded · {state.capturedBy.light.length} pieces captured by Light · {state.capturedBy.dark.length} by Dark.</p>
          <p>This result follows the named historical reconstruction, not a universal traditional code.</p>
        </ResultPanel>
      )}

      <SenterejInstructions />
    </div>
  );
}
