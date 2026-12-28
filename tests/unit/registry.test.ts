import { describe, expect, it, vi } from 'vitest';
import {
  assertUniqueGameIds,
  defineGame,
  gameRegistry,
  getGameById,
} from '../../src/games/registry';
import { makeGameDefinition } from '../helpers/gameFixtures';

describe('game module registry', () => {
  it('rejects malformed and duplicate ids', () => {
    expect(() => assertUniqueGameIds([{ id: 'Invalid ID' }])).toThrow(/invalid game id/i);
    expect(() => assertUniqueGameIds([{ id: 'same' }, { id: 'same' }])).toThrow(/duplicate game id/i);
    expect(assertUniqueGameIds([{ id: 'valid-id-2' }])).toEqual([{ id: 'valid-id-2' }]);
  });

  it('validates cultural metadata before accepting a lazy game', () => {
    expect(() => defineGame(makeGameDefinition({ sources: [] }))).toThrow(/at least one source/i);
    expect(() => defineGame(makeGameDefinition({ rulesProfiles: [] }))).toThrow(/rule profile/i);
    expect(() => defineGame(makeGameDefinition({ reconstructionNote: ' ' }))).toThrow(/reconstruction note/i);
    expect(() =>
      defineGame(
        makeGameDefinition({
          sources: [{ title: 'Invalid', url: 'file:///tmp/rules', supports: 'Invalid protocol.' }],
        }),
      ),
    ).toThrow(/HTTP\(S\)/i);
  });

  it('preserves an independent lazy loader and resolves its module contract', async () => {
    const gameModule = { default: () => null };
    const load = vi.fn(async () => gameModule);
    const definition = defineGame(makeGameDefinition({ load }));

    expect(definition.load).toBe(load);
    await expect(definition.load()).resolves.toBe(gameModule);
    expect(load).toHaveBeenCalledTimes(1);
  });

  it('looks up only explicitly registered production games', () => {
    const definition = makeGameDefinition({ id: 'complete-game' });
    expect(getGameById([definition], 'complete-game')).toBe(definition);
    expect(getGameById([definition], 'pending-game')).toBeUndefined();
    expect(gameRegistry.map((game) => game.id)).toEqual(['gebeta', 'senterej', 'genna', 'lamlameta', 'tapata', 'leyla']);
    expect(getGameById(gameRegistry, 'gebeta')?.rulesProfiles).toHaveLength(2);
    expect(getGameById(gameRegistry, 'senterej')?.rulesProfiles).toHaveLength(1);
    expect(getGameById(gameRegistry, 'genna')?.rulesProfiles).toHaveLength(2);
    expect(getGameById(gameRegistry, 'genna')?.sources.length).toBeGreaterThanOrEqual(3);
    expect(getGameById(gameRegistry, 'lamlameta')?.rulesProfiles).toHaveLength(1);
    expect(getGameById(gameRegistry, 'lamlameta')?.sources.length).toBeGreaterThanOrEqual(3);
    expect(getGameById(gameRegistry, 'pending-game')).toBeUndefined();
  });
});
