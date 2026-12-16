import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../../components/Button';
import { ResultPanel } from '../../components/ResultPanel';
import { Scoreboard } from '../../components/Scoreboard';
import { StatusBar } from '../../components/StatusBar';
import type { GameComponentProps } from '../../types/game';
import {
  CUSTOMARY_OPENING_PITS,
  LAMLAMETA_SOURCE_URL,
  PANKHURST_1971_URL,
  MAX_RELAY_STEPS,
  PIT_COUNT,
  oppositePit,
  playerRow,
  rowOwner,
  rowSeedTotal,
  seedTotal,
  uniquePits,
} from './board';
import { createGame, legalPits, sow } from './engine';
import type {
  LamlametaState,
  MoveRecord,
  Player,
  RuleResult,
} from './types';
import './lamlameta.css';

const TOP_ROW = [...playerRow(1)].reverse();
const BOTTOM_ROW = playerRow(0);

function RuleSourceLink() {
  return (
    <a href={LAMLAMETA_SOURCE_URL} target="_blank" rel="noopener noreferrer">
      Pankhurst-linked rules summary
      <span className="visually-hidden"> (opens in a new tab)</span>
    </a>
  );
}

function SeedMarkers({ count }: { readonly count: number }) {
  const visible = Math.min(count, 8);
  return (
    <span className="lamlameta-seeds" aria-hidden="true">
      {Array.from({ length: visible }, (_, index) => <span key={index} />)}
      {count > visible ? <span className="lamlameta-seeds__more">+{count - visible}</span> : null}
    </span>
  );
}

function formatPits(pits: readonly number[]): string {
  return pits.length === 0 ? 'none' : pits.map((pit) => pit + 1).join(', ');
}

function MoveDetails({
  move,
  preview = false,
}: {
  readonly move: MoveRecord;
  readonly preview?: boolean;
}) {
  const skipped = uniquePits(move.skipped.map((entry) => entry.pit));
  return (
    <section
      className="lamlameta-move-details"
      data-testid={preview ? 'move-preview' : 'last-move'}
      aria-labelledby={preview ? 'lamlameta-preview-title' : 'lamlameta-last-move-title'}
    >
      <div className="lamlameta-move-details__heading">
        <div>
          <p className="eyebrow">{preview ? 'Legal-move preview' : `Turn ${move.turn} record`}</p>
          <h3 id={preview ? 'lamlameta-preview-title' : 'lamlameta-last-move-title'}>
            Player {move.player + 1} · pit {move.source + 1} → pit {move.endPit + 1}
          </h3>
        </div>
        {move.opening ? <span className="lamlameta-move-chip">Opening · no skips</span> : null}
      </div>
      <dl className="lamlameta-move-stats">
        <div><dt>Seeds dropped</dt><dd>{move.path.length}</dd></div>
        <div><dt>Full-pit relays</dt><dd>{move.relays.length}</dd></div>
        <div><dt>Skipped pits</dt><dd>{skipped.length}</dd></div>
        <div><dt>Seeds captured</dt><dd>{move.capture?.seeds ?? 0}</dd></div>
      </dl>
      <p>
        <strong>{skipped.length > 0 ? 'Path skips:' : 'Path skips:'}</strong>{' '}
        {skipped.length > 0
          ? `pits ${formatPits(skipped)} held exactly two opposing seeds and received nothing.`
          : 'none on this move.'}
      </p>
      {move.capture === null ? (
        <p>No capture: the own-empty opposite-two trigger was not met.</p>
      ) : (
        <p className="lamlameta-capture-note">
          Capture: empty own pit {move.capture.landingPit + 1} is opposite two-seed pit{' '}
          {move.capture.oppositePit + 1}. Every opposing two-seed pit—{formatPits(move.capture.capturedPits)}—was
          emptied for <strong>{move.capture.seeds} seeds</strong>.
        </p>
      )}
      {move.sweep === null ? null : (
        <p className="lamlameta-sweep-note">
          Player {move.sweep.exhaustedPlayer + 1} is exhausted; Player {move.sweep.recipient + 1} sweeps{' '}
          {move.sweep.seeds} remaining seeds.
        </p>
      )}
      <details className="lamlameta-path-details">
        <summary>Review relay path</summary>
        <p>
          Sown pits in order: {move.path.slice(0, 36).map((step) => step.pit + 1).join(' → ')}
          {move.path.length > 36 ? ` → … (${move.path.length - 36} further drops)` : ''}.
        </p>
        {move.relays.length === 0 ? null : (
          <p>
            Full-pit lifts: {move.relays.map((relay) => `pit ${relay.pit + 1} (${relay.seeds} seeds)`).join('; ')}.
          </p>
        )}
      </details>
    </section>
  );
}

interface BoardProps {
  readonly state: LamlametaState;
  readonly displayedMove: MoveRecord | null;
  readonly previewing: boolean;
  readonly onSow: (pit: number) => void;
  readonly onPreview: (pit: number | null) => void;
}

function Board({ state, displayedMove, previewing, onSow, onPreview }: BoardProps) {
  const legal = useMemo(() => new Set(legalPits(state)), [state]);
  const skipped = useMemo(
    () => new Set(displayedMove?.skipped.map((entry) => entry.pit) ?? []),
    [displayedMove],
  );
  const captured = useMemo(
    () => new Set(displayedMove?.capture?.capturedPits ?? []),
    [displayedMove],
  );
  const path = useMemo(
    () => new Set(displayedMove?.path.map((entry) => entry.pit) ?? []),
    [displayedMove],
  );

  const renderPit = (pit: number) => {
    const count = state.pits[pit] ?? 0;
    const isLegal = legal.has(pit);
    const isOpeningChoice = state.turn === 1 && CUSTOMARY_OPENING_PITS.some((choice) => choice === pit);
    const isSkipped = skipped.has(pit);
    const isCaptured = captured.has(pit);
    const isEndpoint = displayedMove?.endPit === pit;
    const owner = rowOwner(pit);
    const description = [
      `Pit ${pit + 1}`,
      `${count} ${count === 1 ? 'seed' : 'seeds'}`,
      `Player ${owner + 1} row`,
      `opposite pit ${oppositePit(pit) + 1}`,
      isLegal ? `legal move for Player ${state.currentPlayer + 1}` : 'not a legal move',
      !isLegal && count === 0 ? 'empty' : null,
      !isLegal && owner !== state.currentPlayer ? 'opponent pit' : null,
      state.turn > 1 && owner !== state.currentPlayer && count === 2 ? 'exactly two; skipped if reached' : null,
      isOpeningChoice ? 'customary opening choice, not required' : null,
      isSkipped ? `${previewing ? 'preview' : 'last move'} skipped this pit` : null,
      isCaptured ? `${previewing ? 'preview' : 'last move'} captured this pit` : null,
      isEndpoint ? `${previewing ? 'preview' : 'last move'} ends here` : null,
    ].filter((part) => part !== null).join(', ');

    return (
      <button
        type="button"
        className="lamlameta-pit"
        key={pit}
        data-testid={`pit-${pit}`}
        data-count={count}
        data-legal={isLegal}
        data-path={path.has(pit) || undefined}
        data-skipped={isSkipped || undefined}
        data-captured={isCaptured || undefined}
        data-endpoint={isEndpoint || undefined}
        data-opening-choice={isOpeningChoice || undefined}
        aria-label={description}
        disabled={!isLegal}
        onClick={() => onSow(pit)}
        onMouseEnter={() => onPreview(pit)}
        onMouseLeave={() => onPreview(null)}
        onFocus={() => onPreview(pit)}
        onBlur={() => onPreview(null)}
      >
        <span className="lamlameta-pit__number">{pit + 1}</span>
        {isOpeningChoice ? <span className="lamlameta-pit__custom">customary</span> : null}
        <SeedMarkers count={count} />
        <strong className="lamlameta-pit__count">{count}</strong>
        <span className="lamlameta-pit__owner">P{owner + 1}</span>
        {isSkipped ? <span className="lamlameta-pit__marker">skip</span> : null}
        {isCaptured ? <span className="lamlameta-pit__marker lamlameta-pit__marker--capture">capture</span> : null}
      </button>
    );
  };

  return (
    <section className="lamlameta-board-wrap" aria-labelledby="lamlameta-board-title">
      <div className="lamlameta-board-heading">
        <h3 id="lamlameta-board-title">
          Toma tagéga · {seedTotal(state.pits)} {seedTotal(state.pits) === 1 ? 'seed' : 'seeds'} on board
        </h3>
        <span aria-label="Sowing direction">↶ Anticlockwise</span>
      </div>
      <p className="lamlameta-scroll-hint" id="lamlameta-scroll-hint">
        Two rows of twelve. On a narrow screen, scroll this board horizontally to reach every pit.
      </p>
      <div
        className="lamlameta-board-scroll"
        data-testid="lamlameta-board-scroll"
        role="region"
        aria-label="Scrollable Lamlameta board"
        aria-describedby="lamlameta-scroll-hint lamlameta-board-help"
        tabIndex={0}
      >
        <div className="lamlameta-board" data-testid="lamlameta-board">
          <div className="lamlameta-row-label"><span>Player 2 · far row</span><span>Pits 24–13</span></div>
          <div className="lamlameta-row lamlameta-row--top">{TOP_ROW.map(renderPit)}</div>
          <div className="lamlameta-board__direction" aria-hidden="true">
            <span>← far row</span><span>anticlockwise circuit</span><span>near row →</span>
          </div>
          <div className="lamlameta-row">{BOTTOM_ROW.map(renderPit)}</div>
          <div className="lamlameta-row-label"><span>Player 1 · near row</span><span>Pits 1–12</span></div>
        </div>
      </div>
      <p className="lamlameta-board-help" id="lamlameta-board-help">
        Enabled pits are legal; activating one lifts its entire contents. Hover or focus to preview, then click,
        Enter or Space to sow. Visually aligned pits are opposite. Disabled buttons identify empty or opposing pits.
      </p>
    </section>
  );
}

function Instructions() {
  return (
    <details className="lamlameta-instructions" open>
      <summary>How to play · Konso Lamlameta</summary>
      <div className="lamlameta-instructions__intro">
        <p>
          Lamlameta is recorded among the <strong>Konso people of the Olanta area</strong>. The board is called
          <strong> toma tagéga</strong>, its pits <strong>awa</strong>, and its seeds <strong>tagéga</strong>.
          This reconstruction follows a secondary summary attributed to <strong>Richard Pankhurst (1971), pages 187–188</strong>.
        </p>
        <p>
          <RuleSourceLink /> ·{' '}
          <a href={PANKHURST_1971_URL} target="_blank" rel="noopener noreferrer">
            AfricaBib’s Pankhurst 1971 record<span className="visually-hidden"> (opens in a new tab)</span>
          </a>
        </p>
      </div>
      <ol>
        <li>Each player owns the nearest row. Start with two seeds in every one of the 24 pits: 48 seeds altogether. <RuleSourceLink /></li>
        <li>Lift <strong>all</strong> seeds from an occupied pit in your row and sow one per pit anticlockwise. If the last seed lands in an occupied pit, lift that entire pit and relay onward. <RuleSourceLink /></li>
        <li>After the game’s very first turn, an opposing pit holding <strong>exactly two</strong> seeds is passed over on the path and receives no seed. Your own two-seed pits are not skipped. The first player’s opening turn does not skip opposing two-seed pits. <RuleSourceLink /></li>
        <li>The turn ends only when the last seed enters a pit that was empty immediately before that drop. <RuleSourceLink /></li>
        <li>If that empty pit is in your row and the visually opposite opposing pit has exactly two seeds, empty <strong>every</strong> opposing pit with exactly two seeds. Those seeds enter your captured total. There is no capture otherwise. <RuleSourceLink /></li>
        <li>When either row has no seeds, the other player captures every seed still on the board. The higher captured total wins; equal totals draw. <RuleSourceLink /></li>
      </ol>
      <div className="lamlameta-opening-note">
        <strong>Opening custom, not a restriction</strong>
        <p>
          Pits 11 and 12—the two rightmost pits in Player 1’s displayed row—are marked as customary opening choices.
          The source does not establish an obligation, so every occupied own pit remains legal. Only the first turn
          of the game is exempt from skipping.
        </p>
      </div>
      <div className="lamlameta-interpretation">
        <strong>Evidence limits &amp; disclosed digital safeguard</strong>
        <p>
          The detailed rules were consulted through Wikipedia’s secondary summary, not directly through Pankhurst’s
          original 1971 article. The claimed name meaning “in couples” is unverified. No Tapata/Tagéga redirection,
          three-seed setup, five-win match, Gebeta capture-fours or generic opposite-pit capture is substituted.
        </p>
        <p>
          If an exact relay configuration repeats, or {MAX_RELAY_STEPS} seed placements are reached without an
          empty-pit ending, the move is rejected before the board, turn, log or score changes. Choose another pit.
          This deterministic digital safeguard prevents a hang and never invents a winner; it is not a claimed
          traditional rule. <Link to="/research/lamlameta">Read the full research dossier</Link>.
        </p>
      </div>
    </details>
  );
}

function currentStatus(state: LamlametaState): string {
  if (state.phase === 'finished') {
    return 'Game complete · all remaining board seeds have been swept into the captured totals.';
  }
  if (state.turn === 1) {
    return `Player ${state.currentPlayer + 1} opening · no opponent-two skips on this turn; every occupied own pit is legal.`;
  }
  return `Player ${state.currentPlayer + 1} to move · opposing two-seed pits are skipped on the sowing path.`;
}

export interface LamlametaGameProps extends GameComponentProps {
  /** Optional deterministic position for integration tests and replay embeds. */
  readonly initialState?: LamlametaState;
}

export default function LamlametaGame({ onAnnounce, initialState }: LamlametaGameProps) {
  const [state, setState] = useState<LamlametaState>(() => initialState ?? createGame());
  const [previewPit, setPreviewPit] = useState<number | null>(null);
  const [feedback, setFeedback] = useState(
    'New game: 24 pits and 48 seeds. Player 1 opens; pits 11 and 12 are customary, not compulsory.',
  );
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    onAnnounce?.(feedback);
  }, [feedback, onAnnounce]);

  const legal = useMemo(() => new Set(legalPits(state)), [state]);
  const previewResult: RuleResult | null = useMemo(
    () => previewPit !== null && legal.has(previewPit) ? sow(state, previewPit) : null,
    [legal, previewPit, state],
  );
  const previewing = previewResult !== null;
  const displayedMove = previewResult?.ok
    ? previewResult.state.lastMove
    : previewing
      ? null
      : state.lastMove;

  const restart = () => {
    setState(createGame());
    setPreviewPit(null);
    setFailed(false);
    setFeedback('Board restarted: every pit has two seeds. Player 1 opens with no opponent-two skips.');
  };

  const commit = (result: RuleResult) => {
    if (!result.ok) {
      setFailed(true);
      setFeedback(result.error.message);
      return;
    }
    setState(result.state);
    setFailed(false);
    setFeedback(result.events.at(-1)?.message ?? 'Move applied. Hand the board to the next player.');
  };

  const players = ([0, 1] as const).map((player: Player) => ({
    id: String(player),
    label: `Player ${player + 1}`,
    score: state.captured[player],
    detail: `${rowSeedTotal(state.pits, player)} seeds on board · captured`,
    active: state.phase === 'playing' && state.currentPlayer === player,
  }));
  const accounted = seedTotal(state.pits) + state.captured[0] + state.captured[1];

  return (
    <div className="lamlameta-game" data-testid="lamlameta-game">
      <header className="lamlameta-play-header">
        <div>
          <p className="eyebrow">Konso · Pankhurst 1971 secondary summary</p>
          <h2>Two rows. Twelve pits each. Two seeds apiece.</h2>
          <p>Local pass-and-play · no undo · captured seeds decide the finished game.</p>
        </div>
        <Button variant="secondary" size="sm" onClick={restart}>Restart board</Button>
      </header>

      <StatusBar
        label={state.phase === 'finished' ? 'Result' : state.turn === 1 ? 'Opening' : 'Turn'}
        tone={failed ? 'warning' : state.phase === 'finished' ? 'success' : 'turn'}
      >
        <span>{currentStatus(state)}</span>
        <span className="lamlameta-feedback" data-testid="move-feedback">{feedback}</span>
      </StatusBar>

      <Scoreboard label="Captured seeds · highest final total wins" players={players} />
      <p className="lamlameta-ledger" data-testid="seed-ledger">
        Seed ledger · Player 1: {state.captured[0]} captured + {rowSeedTotal(state.pits, 0)} on board ·
        Player 2: {state.captured[1]} captured + {rowSeedTotal(state.pits, 1)} on board ·{' '}
        <strong>{accounted} seeds accounted for{accounted === PIT_COUNT * 2 ? ' (complete set)' : ''}</strong>
      </p>

      <Board
        state={state}
        displayedMove={displayedMove}
        previewing={previewing}
        onSow={(pit) => commit(sow(state, pit))}
        onPreview={setPreviewPit}
      />

      {previewResult !== null && !previewResult.ok ? (
        <section className="lamlameta-move-details lamlameta-move-details--warning" data-testid="move-preview">
          <h3>Move safeguard</h3>
          <p>{previewResult.error.message}</p>
        </section>
      ) : displayedMove === null ? (
        <section className="lamlameta-move-guide" data-testid="move-guide">
          <h3>Preview a complete turn</h3>
          <p>Focus or hover an enabled pit to see its relay endpoint, path skips and any capture before committing.</p>
        </section>
      ) : (
        <MoveDetails move={displayedMove} preview={previewing} />
      )}

      {state.phase === 'finished' ? (
        <ResultPanel
          status={state.result === 'draw' ? 'draw' : 'win'}
          title={state.result === 'draw' ? 'Lamlameta draw' : `Player ${(state.result ?? 0) + 1} wins Lamlameta`}
          onRestart={restart}
          restartLabel="Play Lamlameta again"
        >
          <p>Final captured-seed score: <strong>{state.captured[0]}–{state.captured[1]}</strong>.</p>
          <p>All 24 board pits are empty after the exhaustion sweep. This score belongs to the Konso rules summary above.</p>
        </ResultPanel>
      ) : null}

      <section className="lamlameta-log" data-testid="move-log" aria-labelledby="lamlameta-log-title">
        <h3 id="lamlameta-log-title">Undo-free move log</h3>
        {state.events.length === 0 ? (
          <p>No moves yet. Choose any occupied Player 1 pit; the rightmost pair is only a custom.</p>
        ) : (
          <ol>
            {[...state.events].slice(-10).reverse().map((event, index) => (
              <li key={`${state.turn}-${index}-${event.kind}`} data-event-kind={event.kind}>{event.message}</li>
            ))}
          </ol>
        )}
      </section>

      <Instructions />
    </div>
  );
}
