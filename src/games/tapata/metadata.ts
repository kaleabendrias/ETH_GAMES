import type { GameMeta } from '../../types/game';

export const tapataMetadata = {
  id: 'tapata',
  title: 'Tapata',
  altNames: ['Tagéga'],
  category: 'mancala / count-and-sow',
  region: 'Konso · southwestern Ethiopia',
  players: '2 players · pass and play',
  summary: 'Sow anticlockwise across two rows of twelve. The opening can send a final stone across the board. Later, land in an empty home pit to capture the stones opposite.',
  evidence: 'moderate',
  evidenceNote: 'A reconstruction from the Digital Ludeme Project and Edgepedia, both tracing the rules to Pankhurst (1971, p. 187). The original survey was not consulted directly.',
  rulesProfiles: [{
    id: 'konso',
    name: 'Optional continuation · Digital alternative',
    description: 'Each player opens from the right half. Apply the final-stone redirect on opening. Occupied landings continue the relay, even on opening. Before landing in an occupied opposing pit, you can instead place the last stone in any occupied home pit and relay from there. This choice is an interpretation of the prose account. Empty landings stop it. Empty your opponent’s row to win. Five consecutive wins take a match.',
    reconstruction: true,
  }, {
    id: 'ludii',
    name: 'Digital Ludeme Project · Disputed restriction on',
    description: 'Each opening ends after one handful, even on an occupied pit. Later turns cannot start with a lift ending in an already occupied home pit. A relay always continues from the occupied landing itself.',
    reconstruction: true,
  }],
  reconstructionNote: 'The Digital Ludeme Project model separates the opening from later turns, resolving the apparent conflict between redirection and own-side captures. The disputed restriction on initial lifts ending in an occupied home pit is optional here. Five wins in succession is a typical match convention. Colours, pit numbers and previews are digital aids. The similarly named Konso solitaire may be a separate game.',
  sources: [
    {
      title: 'Digital Ludeme Project · Tapata (Tagéga)',
      url: 'https://ludii.games/details.php?keyword=Tapata',
      supports: 'Konso context, layout, opening, relay and five-win convention. Cites Pankhurst (1971, p. 187).',
    },
    {
      title: 'Ludii · Tapata rules model',
      url: 'https://github.com/Ludeme/Ludii/blob/master/Common/res/lud/board/sow/two_rows/Tapata.lud',
      supports: 'Formal interpretation of opening redirection, later relays, restricted lifts, captures and row exhaustion.',
    },
    {
      title: 'Edgepedia · Tapata',
      url: 'https://www.edgepedia.org/tapata',
      supports: 'Secondary account of redirection and the disputed relationship between the opening and occupied home landings.',
    },
    {
      title: 'AfricaBib · Richard Pankhurst, 1971',
      url: 'https://www.africabib.org/rec.php?RID=P00045254',
      supports: 'Bibliographic record for the original survey.',
    },
    {
      title: 'Latho · related names',
      url: 'https://en.wikipedia.org/wiki/Latho',
      supports: 'Documents the similar name for a Konso solitaire.',
    },
  ],
} as const satisfies GameMeta;
