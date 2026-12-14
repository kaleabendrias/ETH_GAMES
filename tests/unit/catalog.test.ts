import { describe, expect, it } from 'vitest';
import { filterGames, listGameCategories, sortGamesByTitle } from '../../src/lib/catalog';
import { makeGameMeta } from '../helpers/gameFixtures';

const gebeta = makeGameMeta({
  id: 'gebeta',
  title: 'Gebeta',
  altNames: ['Gabata'],
  category: 'mancala',
  region: 'Ethiopian highlands',
  evidence: 'strong',
});
const shax = makeGameMeta({
  id: 'shax',
  title: 'Shax',
  altNames: ['Somali morris'],
  category: 'alignment',
  region: 'Somali Region',
  evidence: 'moderate',
});
const anywoli = makeGameMeta({
  id: 'anywoli',
  title: 'Anywoli',
  altNames: ['Anuak mancala'],
  category: 'mancala',
  region: 'Gambela',
  evidence: 'moderate',
});
const games = [shax, gebeta, anywoli];

describe('game catalog helpers', () => {
  it('searches titles, alternate names and regions case-insensitively', () => {
    expect(filterGames(games, { query: '  GABATA ' }).map((game) => game.id)).toEqual(['gebeta']);
    expect(filterGames(games, { query: 'somali region' }).map((game) => game.id)).toEqual(['shax']);
    expect(filterGames(games, { query: 'ANUAK' }).map((game) => game.id)).toEqual(['anywoli']);
  });

  it('combines category and evidence filters without partial category matches', () => {
    expect(filterGames(games, { category: 'MANCALA', evidence: 'moderate' })).toEqual([anywoli]);
    expect(filterGames(games, { category: 'man' })).toEqual([]);
    expect(filterGames(games, { query: 'mancala', evidence: 'strong' })).toEqual([gebeta]);
  });

  it('sorts and derives categories without mutating the registry input', () => {
    const originalOrder = games.map((game) => game.id);
    expect(sortGamesByTitle(games).map((game) => game.id)).toEqual(['anywoli', 'gebeta', 'shax']);
    expect(listGameCategories(games)).toEqual(['alignment', 'mancala']);
    expect(games.map((game) => game.id)).toEqual(originalOrder);
  });
});
