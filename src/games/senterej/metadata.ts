import type { GameDefinition } from '../../types/game';
import {
  ENCYCLOPAEDIA_URL,
  HABESHA_HISTORY_URL,
  SENTEREJ_PIECES_URL,
  SENTEREJ_RULES_URL,
  WIKIPEDIA_URL,
} from './constants';

export const senterejMetadata = {
  id: 'senterej',
  title: 'Senterej (ሰንጠረዥ)',
  altNames: ['Sänṭäräž', 'Senteřej', 'Ethiopian chess'],
  category: 'chess / abstract strategy',
  region: 'Historic Ethiopian highlands: Amhara, Tigray and Shewa court traditions',
  players: '2 players · local pass and play',
  summary: 'Mobilise freely in werera until the first capture, then play alternating senterej with negus, one-step fers, leaping fil, feresenya, der and single-step medeq. This is a source-linked historical reconstruction, not international chess with renamed pieces.',
  evidence: 'strong',
  evidenceNote: 'Strong documentation for the game and its principal reconstructed rules; precise werera timing, the first alternating player, some piece names and stalemate treatment remain disputed or incomplete across accounts.',
  rulesProfiles: [
    {
      id: 'senterej-com-historical-reconstruction',
      name: 'Senterej.com historical reconstruction',
      description: 'Mirrored negus/fers central setup, shatranj-derived piece powers, free werera mobilisation with own-latest-move retraction and substitution until any first capture, ordinary alternating play thereafter, fers-only promotion, checkmate, bare-negus draw and the seven-move sole-support rule. No castling, pawn double-step or en passant.',
      reconstruction: true,
    },
  ],
  reconstructionNote: 'Historical reconstruction, not a single uncontested traditional code. Setup and piece powers follow senterej.com: fers moves one diagonal square and fil leaps two; other vernacular names and powers vary. The local interface serialises physical simultaneous werera actions in click order and provides independent seat controls plus own-latest-move retraction and substitution rather than inventing a clock, move quota or penalty. Local deterministic digital convention, not a settled sourced rule: after first capture, the capturer’s opponent receives the first alternating turn; this non-capturer-first mapping is not established by the cited passages. Own-negus safety is enforced and the negus is never captured. Medeq have no double-step. The seven-move counter starts when a side is reduced to its negus, one non-pawn support and any medeq; only subsequent moves of that sole support count, and the count resets if that condition is lost and later re-established. Bare-negus draws can be claimed as the dossier specifies; an otherwise mating position against an unsupported negus is drawn rather than awarded as mate. Stalemate, repetition and fifty-move outcomes are not uniformly documented here: no winner or automatic draw is invented for them, and an unresolved no-move position is identified without a result.',
  sources: [
    {
      title: 'Senterej.com — Rules',
      url: SENTEREJ_RULES_URL,
      supports: 'Werera until first capture, own-move retraction and substitution, checkmate objective, unsupported-negus draw and the seven-move rule for the sole supporting piece; it does not settle the first alternating player.',
    },
    {
      title: 'Senterej.com — Pieces and setup',
      url: SENTEREJ_PIECES_URL,
      supports: 'Negus/fers placement, fers and fil movement, feresenya, der and medeq powers, no double-step or en passant, and promotion to fers.',
    },
    {
      title: 'Wikipedia — Senterej',
      url: WIKIPEDIA_URL,
      supports: 'Starting diagram, historical context, werera, shatranj-derived movement and documented regional uncertainties.',
    },
    {
      title: 'Habesha History — Senterej',
      url: HABESHA_HISTORY_URL,
      supports: 'Court and heritage context, opening takebacks, named pieces and comparison of reconstructed court and casual conventions; this module follows the dossier rather than silently importing every site-specific convention.',
    },
    {
      title: 'Encyclopaedia Aethiopica — Games',
      url: ENCYCLOPAEDIA_URL,
      supports: 'Wider Ethiopian and Eritrean game and leisure culture; it does not settle disputed senterej edge cases.',
    },
  ],
} as const satisfies Omit<GameDefinition, 'load'>;
