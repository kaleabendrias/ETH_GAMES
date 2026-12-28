import { GameSound } from '../../components/GameSound';
import { useContext, forwardRef, useImperativeHandle, useLayoutEffect, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import {
  PIECE_ABBREVIATIONS,
  PIECE_NAMES,
  SHORT_PLAYER_NAMES,
} from './constants';
import {
  fileOf,
  findKing,
  indexFromFileRank,
  rankOf,
  squareName,
} from './board';
import { isInCheck } from './engine';
import type { LegalMove, Piece, Player, SenterejState } from './types';

import { PieceEmblem } from './PieceEmblem';

interface SenterejBoardProps {
  readonly state: SenterejState;
  readonly activePlayer: Player;
  readonly selected: number | null;
  readonly legalMoves: readonly LegalMove[];
  readonly onSquare: (square: number) => void;
}

export interface SenterejBoardHandle {
  /** Set both the roving tab stop and real DOM focus on a logical square. */
  readonly focusSquare: (square: number) => void;
}

function PieceMark({ piece }: { readonly piece: Pick<Piece, 'player' | 'kind'> }) {
  return (
    <span className="senterej-piece" data-piece={piece.kind} data-player={piece.player} aria-hidden="true">
      <PieceEmblem kind={piece.kind} />
      <span className="senterej-piece__abbr">{PIECE_ABBREVIATIONS[piece.kind]}</span>
    </span>
  );
}

export const SenterejBoard = forwardRef<SenterejBoardHandle, SenterejBoardProps>(function SenterejBoard({
  state,
  activePlayer,
  selected,
  legalMoves,
  onSquare,
}, ref) {
  const [focusSquare, setFocusSquare] = useState(12); // e2, a familiar Light starting pawn.
  const boardRef = useRef<HTMLDivElement>(null);
  const play = useContext(GameSound);
  const previousLength = useRef(state.history.length);
  useLayoutEffect(() => {
    const moved = state.history.length > previousLength.current;
    previousLength.current = state.history.length;
    const move = state.lastMove;
    const board = boardRef.current;
    if (!moved || !move) return;
    play(move.captured || move.promotion ? 'capture' : 'piece');
    if (!board?.animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const square = (index: number) => board.querySelector<HTMLElement>(`[data-square="${index}"]`)!;
    const from = square(move.from).getBoundingClientRect();
    const target = square(move.to);
    const to = target.getBoundingClientRect();
    const piece = target.querySelector<HTMLElement>('.senterej-piece')!;
    const travel = piece.animate([
      { transform: `translate(${from.x - to.x}px,${from.y - to.y}px)` },
      { transform: 'translate(0,0)' },
    ], { duration: 310, easing: 'cubic-bezier(.22,.65,.32,1)' });
    const layer = target.animate([{ zIndex: 6 }, { zIndex: 6 }], 310);
    const arrival = move.captured || move.promotion
      ? piece.animate([{ filter: 'brightness(2)', transform: 'scale(1.22)' }, { filter: 'none', transform: 'scale(1)' }], { delay: 310, duration: 300 })
      : undefined;
    return () => {
      travel.cancel();
      layer.cancel();
      arrival?.cancel();
    };
  }, [state.history.length, state.lastMove, play]);
  const focusBoardSquare = (square: number) => {
    setFocusSquare(square);
    boardRef.current?.querySelector<HTMLButtonElement>(`[data-square="${square}"]`)?.focus();
  };
  useImperativeHandle(ref, () => ({ focusSquare: focusBoardSquare }));
  const legalByDestination = new Map(legalMoves.map((move) => [move.to, move]));
  const checkedKings = new Set(
    (['light', 'dark'] as const)
      .filter((player) => isInCheck(state, player))
      .map((player) => findKing(state.board, player))
      .filter((square): square is number => square !== null),
  );

  const moveFocus = (from: number, fileDelta: number, rankDelta: number) => {
    const next = indexFromFileRank(fileOf(from) + fileDelta, rankOf(from) + rankDelta);
    if (next === null) {
      return;
    }
    focusBoardSquare(next);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const target = (event.target as HTMLElement).closest<HTMLButtonElement>('button[data-square]');
    const from = Number(target?.dataset.square);
    if (!Number.isInteger(from)) {
      return;
    }

    const movements: Partial<Record<string, readonly [number, number]>> = {
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
      ArrowUp: [0, 1],
      ArrowDown: [0, -1],
    };
    const movement = movements[event.key];
    if (movement !== undefined) {
      event.preventDefault();
      moveFocus(from, movement[0], movement[1]);
      return;
    }
    if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      const file = event.key === 'Home' ? 0 : 7;
      const next = indexFromFileRank(file, rankOf(from));
      if (next !== null) {
        focusBoardSquare(next);
      }
    }
  };

  const rows = [];
  for (let rank = 7; rank >= 0; rank -= 1) {
    const squares = [];
    for (let file = 0; file < 8; file += 1) {
      const index = indexFromFileRank(file, rank);
      if (index === null) {
        continue;
      }
      const piece = state.board[index] ?? null;
      const legal = legalByDestination.get(index);
      const target = state.board[index] ?? null;
      const isLastMove = state.lastMove?.from === index || state.lastMove?.to === index;
      const description = [
        squareName(index),
        piece === null
          ? 'empty'
          : `${SHORT_PLAYER_NAMES[piece.player]} ${PIECE_NAMES[piece.kind]}`,
        selected === index ? 'selected' : null,
        legal === undefined ? null : 'legal destination',
        legal !== undefined && target !== null ? `capture ${PIECE_NAMES[target.kind]}` : null,
        checkedKings.has(index) ? 'negus in check' : null,
        isLastMove ? 'part of last move' : null,
      ].filter((part): part is string => part !== null).join(', ');

      squares.push(
        <button
          type="button"
          key={index}
          className="senterej-square"
          data-testid={`square-${squareName(index)}`}
          data-square={index}
          data-legal={legal !== undefined}
          data-capture={legal !== undefined && target !== null}
          data-selected={selected === index}
          data-last-move={isLastMove}
          data-check={checkedKings.has(index)}
          aria-label={description}
          aria-pressed={selected === index}
          aria-describedby="senterej-board-help"
          tabIndex={focusSquare === index ? 0 : -1}
          disabled={state.phase === 'finished'}
          onFocus={() => setFocusSquare(index)}
          onClick={() => onSquare(index)}
        >
          {file === 0 ? <span className="senterej-coordinate senterej-coordinate--rank" aria-hidden="true">{rank + 1}</span> : null}
          {rank === 0 ? <span className="senterej-coordinate senterej-coordinate--file" aria-hidden="true">{squareName(index)[0]}</span> : null}
          {piece === null ? null : <PieceMark piece={piece} />}
          {legal === undefined ? null : <span className="senterej-legal-mark" aria-hidden="true" />}
        </button>,
      );
    }
    rows.push(<div className="senterej-board__row" key={rank}>{squares}</div>);
  }

  return (
    <section className="senterej-board-wrap" aria-labelledby="senterej-board-title">
      <div className="senterej-board-heading">
        <div>
          <p className="eyebrow">Red-cloth reconstruction · Light at the bottom</p>
          <h3 id="senterej-board-title">Senterej board</h3>
        </div>
        <span>{SHORT_PLAYER_NAMES[activePlayer]} seat selected</span>
      </div>
      <div className="senterej-board-frame">
        <span className="senterej-side-label senterej-side-label--top">Dark · Player 2</span>
        <div
          className="senterej-board"
          data-testid="senterej-board"
          role="group"
          aria-label="Senterej board. Use arrow keys to move between squares and Enter to select or move."
          ref={boardRef}
          onKeyDown={onKeyDown}
        >
          {rows}
        </div>
        <span className="senterej-side-label">Light · Player 1</span>
      </div>
      <p className="senterej-board-help" id="senterej-board-help">
        Tab enters the board; arrow keys move focus, Home and End move across a rank, and Enter selects a piece or destination. Highlighted squares are legal for the selected piece.
      </p>
    </section>
  );
});

export { PieceMark };
