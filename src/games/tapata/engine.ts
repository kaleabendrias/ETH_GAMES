/** Pit IDs run anticlockwise from the near player's left. Each row is numbered
 * from its owner's perspective, so opposing pits sum to 23. */
export type Player = 0 | 1;
type Pair = readonly [number, number];

interface Choice {
  readonly landing: number;
  readonly from: number;
  readonly via: number | null;
}

export interface TapataState {
  readonly pits: readonly number[];
  readonly captured: Pair;
  readonly currentPlayer: Player;
  readonly turn: number;
  readonly game: number;
  readonly restricted: boolean;
  readonly streak: Pair;
  readonly phase: 'playing' | 'choice' | 'finished' | 'blocked';
  readonly choice: Choice | null;
  readonly winner: Player | null;
  readonly matchWinner: Player | null;
  readonly message: string;
}

export interface Flight {
  readonly from: number;
  readonly to: number;
  readonly via: number | null;
  readonly kind: 'drop' | 'relay' | 'redirect' | 'capture';
  readonly amount: number;
  /** Snapshot after lifting, before this landing. */
  readonly pits: readonly number[];
}

export type MoveResult =
  | { readonly ok: false; readonly error: string }
  | { readonly ok: true; readonly state: TapataState; readonly flights: readonly Flight[] };

export const row = (player: Player) => Array.from({ length: 12 }, (_, i) => player * 12 + i);
export const owner = (pit: number): Player => pit < 12 ? 0 : 1;
export const opposite = (pit: number) => 23 - pit;
export const onBoard = (pits: readonly number[], player: Player) =>
  row(player).reduce((total, pit) => total + pits[pit]!, 0);

export function createGame(restricted = true): TapataState {
  return {
    pits: Array.from({ length: 24 }, (_, index) => index % 3 === 0 ? 0 : 3),
    captured: [0, 0], streak: [0, 0], turn: 1, game: 1,
    currentPlayer: 0, restricted, phase: 'playing', choice: null, winner: null, matchWinner: null,
    message: 'Each player opens from the right half of their own row.',
  };
}

export function nextGame(state: TapataState): TapataState {
  if (state.matchWinner !== null) return createGame(state.restricted);
  if (state.phase !== 'finished' && state.phase !== 'blocked') return state;
  return { ...createGame(state.restricted), streak: state.streak, game: state.game + 1 };
}

export function legalPits(state: TapataState): number[] {
  const { pits, choice, currentPlayer: player } = state;
  if (state.phase === 'finished' || state.phase === 'blocked') return [];
  const occupied = row(player).filter((i) => pits[i]! > 0);
  if (choice) return [choice.landing, ...occupied];
  if (state.turn <= 2) return occupied.filter((i) => i % 12 >= 6);
  if (!state.restricted) return occupied;
  return occupied.filter((i) => {
    const target = (i + pits[i]!) % 24;
    // The Ludii model tests the endpoint on the board before lifting.
    return owner(target) !== player || !pits[target];
  });
}

export function sow(state: TapataState, pit: number): MoveResult {
  if (!legalPits(state).includes(pit)) {
    return { ok: false, error: state.turn <= 2 && !state.choice
      ? 'Open from an occupied pit on your right half.'
      : 'Select a highlighted pit.' };
  }
  const player = state.currentPlayer;
  const other: Player = player === 0 ? 1 : 0;
  const pits = [...state.pits];
  const captured: [number, number] = [...state.captured];
  const flights: Flight[] = [];
  if (state.choice) {
    // The final seed is still in hand. Only the chosen pit receives it.
    const { landing, via, from } = state.choice;
    flights.push({ from, to: pit, via: pit === landing ? via : landing,
      kind: pit === landing && via === null ? 'relay' : 'redirect', pits: [...pits], amount: 1 });
    pits[pit] = pits[pit]! + 1;
  }

  let source = pit;
  let opening = state.turn <= 2 && state.choice === null;
  const seen = new Set<string>();
  while (true) {
    const key = source + '/' + pits.join(',');
    if (seen.has(key) || flights.length > 4096) {
      return { ok: false, error: 'This relay cannot settle safely. Choose a different pit.' };
    }
    seen.add(key);
    const count = pits[source]!;
    pits[source] = 0;
    let from = source;
    for (let n = 1; n <= count; n++) {
      const ordinary = (from + 1) % 24;
      const last = n === count;
      const via = last && opening && owner(ordinary) === player ? ordinary : null;
      const to = via === null ? ordinary : other * 12;
      const occupied = pits[to]! > 0;
      const relay = last && occupied && !(opening && state.restricted);
      if (relay && !state.restricted && owner(to) === other && onBoard(pits, player) > 0) {
        return { ok: true, flights, state: { ...state, pits, phase: 'choice',
          choice: { landing: to, via, from },
          message: `One stone in hand. Relay from pit ${to + 1} or choose an occupied pit on your side.` } };
      }
      flights.push({ from, to, via, amount: 1, pits: [...pits],
        kind: via !== null ? 'redirect' : relay ? 'relay' : 'drop' });
      pits[to] = pits[to]! + 1;
      from = to;
      if (!last) continue;
      if (relay) {
        opening = false;
        source = to;
        break;
      }
      const across = opposite(to);
      const taken = !occupied && owner(to) === player ? pits[across]! : 0;
      if (taken > 0) {
        pits[across] = 0;
        captured[player] += taken;
        flights.push({ from: across, to, via: null, kind: 'capture', amount: taken, pits: [...pits] });
      }

      const winner = !onBoard(pits, other) ? player : !onBoard(pits, player) ? other : null;
      const streak: Pair = winner === null ? state.streak :
        winner === 0 ? [state.streak[0] + 1, 0] : [0, state.streak[1] + 1];
      const matchWinner = winner !== null && streak[winner] >= 5 ? winner : null;
      const next: TapataState = {
        ...state, pits, captured, winner, streak, matchWinner, choice: null,
        currentPlayer: other, turn: state.turn + 1, phase: winner === null ? 'playing' : 'finished',
        message: taken > 0 ? `Captured ${taken} from opposite pit ${across + 1}.`
          : occupied ? `Opening complete at pit ${to + 1}. No relay.`
          : `Landed in empty pit ${to + 1}. No capture.`,
      };
      if (winner === null && !legalPits(next).length) {
        return { ok: true, flights, state: { ...next, phase: 'blocked',
          message: 'No permitted lift remains. The source gives no ruling for this position. No win awarded.' } };
      }
      return { ok: true, flights, state: next };
    }
  }
}
