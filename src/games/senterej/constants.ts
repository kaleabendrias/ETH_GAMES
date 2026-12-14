import type { PieceKind, Player } from './types';

export const SENTEREJ_RULES_URL = 'https://senterej.com/rules/';
export const SENTEREJ_PIECES_URL = 'https://senterej.com/pieces/';
export const WIKIPEDIA_URL = 'https://en.wikipedia.org/wiki/Senterej';
export const HABESHA_HISTORY_URL = 'https://www.habeshahistory.com/games/senterej';
export const ENCYCLOPAEDIA_URL = 'https://en.sewasew.com/p/games-(ጨዋታዎች)';

export const BOARD_SIZE = 8;
export const SQUARE_COUNT = 64;
export const SEVEN_MOVE_LIMIT = 7;

export const PLAYER_NAMES: Readonly<Record<Player, string>> = {
  light: 'Player 1 · Light',
  dark: 'Player 2 · Dark',
};

export const SHORT_PLAYER_NAMES: Readonly<Record<Player, string>> = {
  light: 'Light',
  dark: 'Dark',
};

export const PIECE_NAMES: Readonly<Record<PieceKind, string>> = {
  negus: 'negus',
  fers: 'fers',
  fil: 'fil',
  feresenya: 'feresenya',
  der: 'der',
  medeq: 'medeq',
};

export const PIECE_DESCRIPTIONS: Readonly<Record<PieceKind, string>> = {
  negus: 'king · one square in any direction',
  fers: 'minister · one square diagonally',
  fil: 'elephant · leaps exactly two squares diagonally',
  feresenya: 'horse · moves as a knight',
  der: 'rook · any clear orthogonal line',
  medeq: 'pawn · one forward; captures diagonally',
};

export const PIECE_GLYPHS: Readonly<Record<PieceKind, string>> = {
  negus: '♔',
  fers: '✦',
  fil: '◆',
  feresenya: '♞',
  der: '♜',
  medeq: '●',
};

export const PIECE_ABBREVIATIONS: Readonly<Record<PieceKind, string>> = {
  negus: 'N',
  fers: 'F',
  fil: 'Fi',
  feresenya: 'H',
  der: 'D',
  medeq: 'M',
};
