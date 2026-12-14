import type { GameDefinition, GameMeta } from '../../src/types/game';

export function makeGameMeta(overrides: Partial<GameMeta> = {}): GameMeta {
  return {
    id: 'fixture-game',
    title: 'Fixture game',
    altNames: ['Fixture alternate'],
    category: 'strategy',
    region: 'Fixture region',
    players: '2 players',
    summary: 'A test-only catalog fixture.',
    evidence: 'strong',
    evidenceNote: 'Test evidence note.',
    rulesProfiles: [
      {
        id: 'documented',
        name: 'Documented profile',
        description: 'Test-only profile description.',
        reconstruction: false,
      },
    ],
    reconstructionNote: 'No reconstruction is used in this test fixture.',
    sources: [
      {
        title: 'Fixture source',
        url: 'https://example.com/source',
        supports: 'Fixture rules.',
      },
    ],
    ...overrides,
  };
}

export function makeGameDefinition(
  overrides: Partial<GameDefinition> = {},
): GameDefinition {
  return {
    ...makeGameMeta(overrides),
    load: async () => ({ default: () => null }),
    ...overrides,
  };
}
