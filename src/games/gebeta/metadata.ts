import type { GameDefinition } from '../../types/game';
import { LUDII_SOURCE_URL, MODERN_SOURCE_URL, PANKHURST_SOURCE_URL } from './board';

export const gebetaMetadata = {
  id: 'gebeta',
  title: 'Gebeta (ገበጣ)',
  altNames: ['Gabata', 'Gäbäṭa', 'Mengas'],
  category: 'mancala / count-and-sow',
  region: 'Ethiopian highlands: Shoa, Adigrat and Gondar traditions',
  players: '2 players · pass and play',
  summary: 'Sow 48 counters anticlockwise on a two-row board in two carefully separated profiles: modern relay play with capture-fours, or Pankhurst’s Shoa/Adigrat game of wegs and territorial rounds.',
  evidence: 'strong',
  evidenceNote: 'Strong documentation for the game family and both named traditions; modern regional details vary, and the source’s unnumbered opening description needs a disclosed board mapping.',
  rulesProfiles: [
    {
      id: 'modern-capture-fours',
      name: 'Modern popular · capture-fours',
      description: 'The research dossier’s single-board score game, clarified with Gebeta.net’s relay and any-row four-capture account. Intermediate fours go to the hole owner; a last-counter four goes to the sower.',
      reconstruction: true,
    },
    {
      id: 'pankhurst-shoa-adigrat',
      name: 'Pankhurst Shoa/Adigrat · Mengas',
      description: 'Prescribed 5/3 opening, relay sowing, weg creation and capture, passes, four-counter refills, ceded or drawn remainder holes, and victory when the opponent owns no holes. The empty-opponent-weg capture and extra-sow boundary is a disclosed digital interpretation, not sourced tradition.',
      reconstruction: true,
    },
  ],
  reconstructionNote: 'These are two named profiles, not a universal traditional rule. The modern score-game endpoint follows the dossier; the live source also describes a separate multi-round Gondar adaptation that is not silently substituted. Its variable exhaustion ending consistently uses the stated remaining-board convention. Exact opening indices are fixed seat-relative digital mappings because the prose source has no numbered diagram. The Edgepedia/Pankhurst summary and fuller Ludii/Pankhurst transcription document an ordinary opponent-weg capture but do not document an empty opponent’s weg. For that boundary, this digital interpretation captures only the final counter (zero additional weg counters) and retains the extra sow described by the fuller transcription for ordinary captures; neither the zero-available-counter outcome nor the extra-sow decision at an empty weg is presented as sourced tradition. Non-terminating relay cycles are rejected before changing state; repeated modern whole-turn positions end the score game and compare tallies. These are disclosed digital safeguards. Deterministic seeded lots replace physical lot-drawing only for the documented 2/2 remainder. Refill retains existing holes where possible and uses board order for otherwise unspecified transfers.',
  sources: [
    {
      title: 'Gebeta.net — Gebeta rules and regional variations',
      url: MODERN_SOURCE_URL,
      supports: 'Modern 2×6 setup, anticlockwise relay sowing, intermediate and last-counter capture-fours, exhausted-side play and competition-format names.',
    },
    {
      title: 'Edgepedia — Gabata (Shoa and Adegrat)',
      url: PANKHURST_SOURCE_URL,
      supports: 'Pankhurst 1971 opening, ordinary final-counter-plus-one opponent-weg capture, passing, rounds, refill remainders and hole-ownership victory; it does not document an empty opponent’s weg.',
    },
    {
      title: 'Ludii Portal — Pankhurst rule transcription',
      url: LUDII_SOURCE_URL,
      supports: 'Bibliographic anchor and fuller transcription of Pankhurst 1971, pp. 172–176, including another sow after an ordinary capture from an opponent’s weg; it does not document the empty-weg boundary, which is disclosed as a digital interpretation.',
    },
  ],
} as const satisfies Omit<GameDefinition, 'load'>;
