import type { GameDefinition } from '../../types/game';
import {
  LAMLAMETA_SOURCE_URL,
  PANKHURST_1971_URL,
  PANKHURST_1982_URL,
} from './board';

export const lamlametaMetadata = {
  id: 'lamlameta',
  title: 'Lamlameta',
  altNames: ['Lamlaleta (variant spelling)', 'Konso mancala'],
  category: 'mancala / count-and-sow',
  region: 'Konso people · Olanta area, Ethiopia',
  players: '2 players · pass and play',
  summary: 'A Konso two-row game of 48 seeds: relay-sow anticlockwise, pass over opposing two-seed pits after the opening, and trigger a distinctive capture that empties every opposing two-seed pit.',
  evidence: 'moderate',
  evidenceNote: 'Moderate: the complete rule loop is available through one detailed Wikipedia summary of Pankhurst’s 1971 field record. The original article was not read directly; the name gloss and rightmost-opening custom are not independently verified.',
  rulesProfiles: [
    {
      id: 'konso-pankhurst-1971-summary',
      name: 'Konso · Pankhurst 1971 secondary summary',
      description: 'Two rows of twelve with two seeds per pit, full-pit anticlockwise relay sowing, path-level opponent-two skips after the first turn, all-opponent-twos capture from an own-empty ending, exhaustion sweep and highest captured-seed score.',
      reconstruction: true,
    },
  ],
  reconstructionNote: 'This module follows the cited secondary summary of Pankhurst 1971, pp. 187–188, not the original article, which was not directly consulted. It does not substitute Tapata/Tagéga, Gebeta or generic mancala mechanics. The two-rightmost-pits opening is offered only as a labelled custom, never a legality restriction. Pit numbers and highlights are digital aids; opposite pits are the visually aligned pits. Equal final captured totals are shown as a draw. If an exact relay configuration repeats, or 4096 seed placements are reached without an empty-pit ending, the move is rejected atomically and no winner is declared; that deterministic safety rule is a digital safeguard, not documented tradition. The claim that Lamlameta means “in couples” is retained only as an unverified source claim.',
  sources: [
    {
      title: 'Wikipedia — “Lamlameta” (secondary rules summary)',
      url: LAMLAMETA_SOURCE_URL,
      supports: 'The 2×12 setup, two-seed pits, anticlockwise relay, opening exemption, opponent-two path skips, all-opponent-twos capture, exhaustion sweep and captured-seed scoring; it cites Pankhurst 1971:187–188 and Russ 2000:36–37.',
    },
    {
      title: 'AfricaBib — Richard Pankhurst 1971 bibliographic record',
      url: PANKHURST_1971_URL,
      supports: 'Bibliographic anchor for the original field record and its survey of 103 mancala-type variants; the article itself was not directly consulted for this implementation.',
    },
    {
      title: 'Pankhurst 1982 — Ethiopian and Horn board games, Azania 17',
      url: PANKHURST_1982_URL,
      supports: 'Comparative cultural and board-shape context only; it is not treated as an independent second transcription of the detailed Lamlameta rules.',
    },
  ],
} as const satisfies Omit<GameDefinition, 'load'>;
