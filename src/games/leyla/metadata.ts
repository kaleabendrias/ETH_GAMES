import type { GameMeta } from '../../types/game';

export const leylaMetadata = {
  id: 'leyla',
  title: 'Leyla',
  altNames: ['Wegi'],
  category: 'mancala / count-and-sow',
  region: 'Near Jigjiga · Somali Region, eastern Ethiopia',
  players: '2 players · pass and play',
  summary: 'Sow clockwise and claim pairs of holes. At the end of each round, what you collect determines how many holes you can refill.',
  evidence: 'moderate',
  evidenceNote: 'The Digital Ludeme Project and Edgepedia describe the same account from Pankhurst (1971, p. 182). The original article was not consulted directly.',
  rulesProfiles: [{
    id: 'jigjiga',
    name: 'Jigjiga · paired hole capture',
    description: 'A final drop making four in a free opposing hole claims it and its opposite. Keep sowing through claimed holes, but never lift from one. A last drop into a rival claim takes that counter and one already there if available. Refill equally in fours, carrying the surplus. The player unable to fill a hole loses.',
    reconstruction: true,
  }],
  reconstructionNote: 'A local two-player reconstruction. Opposite means directly across. A final drop in your own claim stays put and ends the turn. Claims clear between rounds. Loan timing, refill order and opening player are digital conventions explained beside the board.',
  sources: [
    { title: 'Digital Ludeme Project · Leyla (Wegi)', url: 'https://ludii.games/details.php?keyword=Leyla',
      supports: 'Jigjiga attribution, clockwise relay, pair capture, loan, surrender, surplus and match end. Cites Pankhurst 1971, p. 182.' },
    { title: 'Ludii · Leyla rules model', url: 'https://github.com/Ludeme/Ludii/blob/master/Common/res/lud/board/sow/two_rows/Leyla.lud',
      supports: 'Computational interpretation of claimed holes, clockwise path and round collection. The loan ledger here follows the prose account.' },
    { title: 'Edgepedia · Leyla', url: 'https://www.edgepedia.org/leyla',
      supports: 'Secondary description of the recorded rules and refill conventions.' },
    { title: 'AfricaBib · Richard Pankhurst (1971)', url: 'https://www.africabib.org/rec.php?RID=P00045254',
      supports: 'Bibliographic record for the original survey of Ethiopian board games.' },
  ],
} as const satisfies GameMeta;
