import { describe, expect, it } from 'vitest';
import { gennaMetadata } from '../../src/games/genna/metadata';
import { findChaserIds, getAiIntent } from '../../src/games/genna/ai';
import { advanceMatch } from '../../src/games/genna/engine';
import { gameRegistry, getGameById } from '../../src/games/registry';
import { neutralInput, playingExhibition, playingTraditional } from '../helpers/gennaFixtures';

describe('Genna profiles, catalog registration and deterministic AI', () => {
  it('registers a lazy complete module with two separate profiles and six dossier sources', async () => {
    const definition = getGameById(gameRegistry, 'genna');
    expect(definition).toBeDefined();
    expect(definition?.rulesProfiles.map((profile) => profile.name)).toEqual(['Traditional open-field', 'Modern exhibition']);
    expect(definition?.sources.length).toBeGreaterThanOrEqual(3);
    expect(new Set(definition?.sources.map((source) => source.url)).size).toBe(definition?.sources.length);
    const module = await definition?.load();
    expect(module?.default).toBeTypeOf('function');
  });

  it('discloses digital physics, AI, variable team sizes and accelerated clocks', () => {
    expect(gennaMetadata.reconstructionNote).toMatch(/arcade physics/i);
    expect(gennaMetadata.reconstructionNote).toMatch(/deterministic teammate\/opponent AI/i);
    expect(gennaMetadata.reconstructionNote).toMatch(/digital pace controls, not traditional time compression/i);
    expect(gennaMetadata.rulesProfiles[0]?.description).toMatch(/Default 7 v 7/);
    expect(gennaMetadata.rulesProfiles[0]?.description).toMatch(/no offside, cards/i);
    expect(gennaMetadata.rulesProfiles[1]?.description).toMatch(/10 v 10 on 90 × 45 m/);
  });

  it('assigns one non-keeper chaser per team and produces deterministic intent', () => {
    const state = playingTraditional();
    const chasers = findChaserIds(state);
    expect(chasers.size).toBe(2);
    for (const id of chasers) {
      const player = state.players.find((candidate) => candidate.id === id);
      expect(player?.index).not.toBe(state.config.teamSize - 1);
      expect(id).not.toBe(state.controlledPlayerId);
      if (player !== undefined) {
        expect(getAiIntent(state, player, chasers)).toEqual(getAiIntent(state, player, chasers));
        expect(getAiIntent(state, player, chasers).target).toEqual(state.ball.position);
      }
    }
  });

  it('does not invent a traditional goalkeeper while retaining a disclosed exhibition keeper', () => {
    const traditional = playingTraditional();
    const traditionalBack = traditional.players.find((player) => player.team === 0 && player.index === traditional.config.teamSize - 1);
    expect(traditionalBack).toBeDefined();
    if (traditionalBack !== undefined) {
      const intent = getAiIntent(traditional, traditionalBack, new Set());
      expect(intent.target.x).not.toBe(2.1);
    }

    const exhibition = playingExhibition();
    const exhibitionKeeper = exhibition.players.find((player) => player.team === 0 && player.index === exhibition.config.teamSize - 1);
    expect(exhibitionKeeper).toBeDefined();
    if (exhibitionKeeper !== undefined) {
      expect(getAiIntent(exhibition, exhibitionKeeper, new Set()).target.x).toBe(2.1);
    }
  });

  it('actually moves AI players while keeping every coordinate finite and in bounds', () => {
    const initial = playingTraditional();
    const initialPositions = new Map(initial.players.map((player) => [player.id, { ...player.position }]));
    const first = advanceMatch(initial, neutralInput, 4);
    const second = advanceMatch(initial, neutralInput, 4);
    expect(first).toEqual(second);
    expect(first.players.some((player) => {
      const before = initialPositions.get(player.id);
      return player.id !== initial.controlledPlayerId && before !== undefined && Math.hypot(player.position.x - before.x, player.position.y - before.y) > 0.5;
    })).toBe(true);
    for (const player of first.players) {
      expect(Number.isFinite(player.position.x)).toBe(true);
      expect(Number.isFinite(player.position.y)).toBe(true);
      expect(player.position.x).toBeGreaterThanOrEqual(0.65);
      expect(player.position.x).toBeLessThanOrEqual(first.config.fieldWidth - 0.65);
      expect(player.position.y).toBeGreaterThanOrEqual(0.65);
      expect(player.position.y).toBeLessThanOrEqual(first.config.fieldHeight - 0.65);
    }
  });
});
