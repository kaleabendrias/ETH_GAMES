import { Link } from 'react-router-dom';
import {
  HABESHA_HISTORY_URL,
  SENTEREJ_PIECES_URL,
  SENTEREJ_RULES_URL,
  WIKIPEDIA_URL,
} from './constants';
import { PieceMark } from './SenterejBoard';
import type { PieceKind } from './types';

function PiecePair({ kind }: { readonly kind: PieceKind }) {
  return (
    <span className="senterej-examples" aria-hidden="true">
      <PieceMark piece={{ kind, player: 'light' }} />
      <PieceMark piece={{ kind, player: 'dark' }} />
    </span>
  );
}

function SourceLink({ href, children }: { readonly href: string; readonly children: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {children}<span className="visually-hidden"> (opens in a new tab)</span>
    </a>
  );
}

export function SenterejInstructions() {
  return (
    <div className="senterej-learning">
      <details className="senterej-instructions" open>
        <summary>How to play this historical reconstruction</summary>
        <div className="senterej-instructions__body">
          <p className="senterej-reconstruction-note">
            <strong>Historical reconstruction.</strong> Surviving accounts do not form one uncontested rule code. This module follows the research dossier and senterej.com reconstruction and labels its local digital choices; it is not international chess with renamed pieces. <SourceLink href={SENTEREJ_RULES_URL}>Rules source</SourceLink>
          </p>
          <ol>
            <li><strong>Mobilise in werera.</strong> Choose either seat and move its pieces without waiting for the other side. The same seat may move again. Before any capture, retract the selected seat’s own latest werera move to restore its piece and substitute a different mobilisation. Any first capture ends werera and locks retraction immediately. <SourceLink href={SENTEREJ_RULES_URL}>Werera source</SourceLink></li>
            <li><strong>Local deterministic choice—not settled sourced fact.</strong> After the first capture, the non-capturer takes the first ordinary alternating turn in this digital reconstruction. The cited sources establish that alternation starts after first capture, but do not settle which player moves first.</li>
            <li><strong>Protect the negus.</strong> A move may not leave your own negus attacked. Checkmate wins; the negus is not captured. There is no castling.</li>
            <li><strong>Move medeq one step.</strong> They advance one empty square and capture one square diagonally forward onto an occupied square. There is no opening double-step and no en passant. On the farthest rank, the only promotion is fers. <SourceLink href={SENTEREJ_PIECES_URL}>Piece source</SourceLink></li>
            <li><strong>Recognise the special draws.</strong> A side with no non-pawn support may claim a bare-negus draw; medeq do not count as support. When only one non-pawn support remains, that piece has seven of its own moves before the position becomes drawn if mate has not occurred.</li>
          </ol>

          <h3>Pieces and the reconstructed setup</h3>
          <div className="senterej-table-wrap">
            <table>
              <caption>Six piece types per side; sixteen pieces in total</caption>
              <thead><tr><th scope="col">Piece</th><th scope="col">Movement</th><th scope="col">Initial files</th></tr></thead>
              <tbody>
                <tr><th scope="row"><PiecePair kind="negus" />Negus <span>king</span></th><td>One square in any direction; never left attacked.</td><td>Light e1, Dark d8</td></tr>
                <tr><th scope="row"><PiecePair kind="fers" />Fers / ferz <span>minister</span></th><td>Exactly one square diagonally—not a modern queen.</td><td>Light d1, Dark e8</td></tr>
                <tr><th scope="row"><PiecePair kind="fil" />Fil <span>elephant</span></th><td>Leaps exactly two squares diagonally, over any intervening piece.</td><td>c/f on each back rank</td></tr>
                <tr><th scope="row"><PiecePair kind="feresenya" />Feresenya <span>horse</span></th><td>The familiar knight’s L-shaped leap.</td><td>b/g on each back rank</td></tr>
                <tr><th scope="row"><PiecePair kind="der" />Der <span>rook</span></th><td>Any distance along an unobstructed rank or file.</td><td>a/h on each back rank</td></tr>
                <tr><th scope="row"><PiecePair kind="medeq" />Medeq <span>pawn</span></th><td>One square forward; diagonal capture; fers-only promotion.</td><td>Light rank 2, Dark rank 7</td></tr>
              </tbody>
            </table>
          </div>
          <p>Back ranks run der–feresenya–fil–fers/negus–fil–feresenya–der, with the central pair mirrored so each negus stands to its player’s right of the centreline. Names and powers vary in regional accounts; the labels here follow senterej.com. <SourceLink href={SENTEREJ_PIECES_URL}>Setup and movement source</SourceLink> <SourceLink href={WIKIPEDIA_URL}>Starting diagram</SourceLink></p>
        </div>
      </details>

      <details className="senterej-instructions">
        <summary>Learn the difference from international chess</summary>
        <div className="senterej-instructions__body">
          <div className="senterej-table-wrap">
            <table>
              <caption>Do not substitute familiar chess rules while playing</caption>
              <thead><tr><th scope="col">Topic</th><th scope="col">This senterej reconstruction</th><th scope="col">International chess</th></tr></thead>
              <tbody>
                <tr><th scope="row">Opening</th><td>Both sides may move freely in werera until first capture.</td><td>Alternation begins immediately.</td></tr>
                <tr><th scope="row">Fers</th><td>One diagonal square.</td><td>Queen combines rook and bishop lines.</td></tr>
                <tr><th scope="row">Fil</th><td>Two-square diagonal leap.</td><td>Bishop slides any clear diagonal distance.</td></tr>
                <tr><th scope="row">Medeq</th><td>No double-step or en passant; promotes only to fers.</td><td>Optional initial double-step, en passant and several promotion choices.</td></tr>
                <tr><th scope="row">Negus</th><td>No castling.</td><td>Castling is available under chess conditions.</td></tr>
                <tr><th scope="row">Endgames</th><td>Bare-negus and sole-support seven-move rules.</td><td>These particular draw rules do not apply.</td></tr>
              </tbody>
            </table>
          </div>
        </div>
      </details>

      <details className="senterej-instructions" id="senterej-reconstruction-details">
        <summary>Digital mapping and unresolved evidence</summary>
        <div className="senterej-instructions__body senterej-caveats">
          <p><strong>Werera interface:</strong> a shared local screen cannot reproduce physical simultaneity. Moves are applied deterministically in click order, while independent seat controls allow either side to act without alternation. Retraction removes only the selected seat’s latest active move and rebuilds any later opposing action; if that action would become illegal, it must be retracted first rather than overwritten. No timer, cooldown, move quota or refusal penalty is added because the sources do not settle them.</p>
          <p><strong>First alternating player:</strong> non-capturer-first is a local deterministic digital convention, not a settled sourced rule. The consulted passages say that ordinary alternation begins after first capture but do not identify who takes that first turn.</p>
          <p><strong>Seven-move count:</strong> following the sourced “that piece has moved seven times” wording, only moves of the sole non-pawn supporting piece count—not negus moves, medeq moves or ordinary turns. Counting starts when that endgame condition arises and resets if it is lost and later re-established. Mate takes precedence on the seventh move; otherwise the draw is automatic.</p>
          <p><strong>Bare negus:</strong> “bare” follows the source’s exclusion of medeq from support. The reduced player may claim the draw as specified in the dossier. If an unsupported negus has no escape while attacked, the engine records a draw rather than an impermissible mate.</p>
          <p><strong>Unresolved stalemate:</strong> the consulted sources do not consistently establish stalemate, repetition or fifty-move outcomes. A no-legal-move position without check is therefore labelled unresolved and receives no invented win or automatic draw. This module does not silently add international chess repetition or fifty-move rules.</p>
          <p>Read the <Link to="/research/senterej">full research dossier and acceptance criteria</Link>, the <SourceLink href={SENTEREJ_RULES_URL}>reconstructed rules</SourceLink>, and the <SourceLink href={HABESHA_HISTORY_URL}>historical account and named variations</SourceLink>.</p>
        </div>
      </details>
    </div>
  );
}
