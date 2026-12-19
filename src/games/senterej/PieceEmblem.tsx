import type { PieceKind } from './types';

const silhouettes: Record<PieceKind, string> = {
  negus: 'M18 2h4v5h5v4h-5v6l5 5 10-11-5 19H8L3 11l10 11 5-5v-6h-5V7h5zM8 32h24v4H8z',
  fers: 'M20 1l6 9-6 8-6-8zM5 14l11 6h8l11-6-8 15H13zM9 31h22v5H9z',
  der: 'M6 5h6v6h5V5h6v6h5V5h6v12H6zM11 19h18l2 12H9zM6 33h28v4H6z',
  feresenya: 'M9 36q1-9 12-16l-3-3-7 6-7-5L16 7l-2-5 8 3 4-3 1 5q10 9 7 29zM16 12a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
  fil: 'M19 8C0-4 1 22 9 26l5-3 2 9q4 10 12 1l-2-3q-5 5-5-2l4-5 6 3C39 22 40-4 21 8ZM12 15l5 1-1 4zM28 15l-5 1 1 4z',
  medeq: 'M20 4a9 9 0 1 0 0 18 9 9 0 1 0 0-18M15 23h10l4 7H11zM8 32h24v4H8z',
};

export function PieceEmblem({ kind }: { readonly kind: PieceKind }) {
  return <svg viewBox="0 0 40 40" width="62%" aria-hidden="true">
    <path fill="currentColor" fillRule="evenodd" d={silhouettes[kind]} />
  </svg>;
}
