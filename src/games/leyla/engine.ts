// Near holes 0–5 run left to right. The far row 6–11 runs right to left.
// Decreasing IDs traverse the board clockwise, including 0 → 11 and 6 → 5.
export type Player = 0 | 1;
export type Totals = readonly [number, number];
export const rival = (p: Player): Player => p === 0 ? 1 : 0;
export const rowOf = (id: number): Player => id < 6 ? 0 : 1;
export const opposite = (id: number) => 11 - id;
export const holes = Array.from({ length: 12 }, (_, id) => id);
export type Claim = Player | null;

export interface Refill {
  readonly gathered: Totals;
  readonly settled: Totals;
  readonly lender: Player | null;
  readonly paid: Player | null;
  readonly surrendered: Player | null;
  readonly offer: Player | null;
  readonly winner: Player | null;
}

export interface LeylaState {
  readonly pits: readonly number[];
  readonly claims: readonly Claim[];
  readonly bank: Totals;
  readonly round: number;
  readonly turn: number;
  readonly currentPlayer: Player;
  readonly phase: 'playing' | 'refill' | 'finished';
  readonly lender: Player | null;
  readonly refill: Refill | null;
  readonly log: readonly string[];
}

export function createGame(): LeylaState {
  return {
    pits: holes.map(() => 4), claims: holes.map(() => null), bank: [0, 0],
    round: 1, turn: 1, currentPlayer: 0, phase: 'playing', lender: null, refill: null, log: [],
  };
}

// The dossier doesn't prescribe the order of these operations. Settle earlier
// debt first if two can be paid without consuming the last four. With 48
// counters, a remainder of one always has a complementary remainder of three.
export function planRefill(gathered: Totals, outstanding: Player | null): Refill {
  const settled: [number, number] = [...gathered];
  const paid = outstanding !== null && settled[rival(outstanding)] >= 6 ? rival(outstanding) : null;
  if (paid !== null) {
    settled[paid] -= 2;
    settled[rival(paid)] += 2;
  }
  const lender = paid === null ? outstanding : null;
  const surrendered = settled[0] % 4 === 1 ? 0 : settled[1] % 4 === 1 ? 1 : null;
  if (surrendered !== null) {
    settled[surrendered]--;
    settled[rival(surrendered)]++;
  }
  const winner = settled[0] < 4 ? 1 : settled[1] < 4 ? 0 : null;
  const offer = winner === null && settled[0] % 4 === 2 && lender === null
    ? settled[0] > settled[1] ? 0 : 1
    : null;
  return { gathered, settled, paid, lender, surrendered, winner, offer };
}

export function allocation(plan: Refill, accept: boolean) {
  const reserve: [number, number] = [...plan.settled];
  const lender = accept ? plan.offer : null;
  if (lender !== null) {
    reserve[lender] -= 2;
    reserve[rival(lender)] += 2;
  }
  const width = Math.min(6, Math.floor(Math.min(...reserve) / 4));
  reserve[0] -= width * 4;
  reserve[1] -= width * 4;
  return { width, reserve, lender: lender ?? plan.lender };
}

export function refillRound(state: LeylaState, accept: boolean): LeylaState {
  const plan = state.refill;
  if (state.phase !== 'refill' || !plan || (accept && plan.offer === null)) return state;
  const { width, reserve, lender } = allocation(plan, accept);
  const decision = plan.offer === null ? '' : accept
    ? `Player ${plan.offer + 1} lent two. ` : 'Loan declined. ';
  return {
    ...createGame(), round: state.round + 1, currentPlayer: state.currentPlayer, lender,
    pits: holes.map((id) => id % 6 < width ? 4 : 0), bank: reserve,
    log: [`Round ${state.round + 1} · ${decision}${width} holes each. Reserve ${reserve.join(' / ')}.`, ...state.log],
  };
}

export function legalPits(state: LeylaState, player = state.currentPlayer) {
  if (state.phase !== 'playing') return [];
  return holes.filter((id) => rowOf(id) === player && state.claims[id] === null && state.pits[id]! > 0);
}

export interface Drop {
  readonly from: number;
  readonly to: number;
  readonly before: readonly number[];
  readonly hand: number;
}
export interface Move {
  readonly player: Player;
  readonly source: number;
  readonly target: number;
  readonly drops: readonly Drop[];
  readonly claimed: boolean;
  readonly taken: number;
  readonly finalPits: readonly number[];
  readonly summary: string;
}
export type Result =
  | { readonly ok: true; readonly state: LeylaState; readonly move: Move }
  | { readonly ok: false; readonly error: string };

export function sow(state: LeylaState, source: number): Result {
  if (!legalPits(state).includes(source)) return { ok: false, error: 'Pick an occupied, unclaimed hole in your own row.' };
  const pits = [...state.pits];
  const claims = [...state.claims];
  const bank: [number, number] = [...state.bank];
  const player = state.currentPlayer;
  const other = rival(player);
  const drops: Drop[] = [];
  const seen = new Set<string>();
  let target = source;
  let claimed = false;
  let taken = 0;
  while (true) {
    const signature = target + '/' + pits.join(',');
    if (seen.has(signature) || drops.length >= 4096) {
      return { ok: false, error: 'Relay safety limit reached. Choose another hole.' };
    }
    seen.add(signature);
    let hand = pits[target]!;
    pits[target] = 0;
    while (hand > 0) {
      const from = target;
      target = (target + 11) % 12;
      drops.push({ from, to: target, before: [...pits], hand });
      pits[target] = pits[target]! + 1;
      hand--;
    }
    const count = pits[target]!;
    if (claims[target] !== null) {
      if (claims[target] === other) {
        taken = Math.min(2, count);
        pits[target] = count - taken;
        bank[player] += taken;
      }
      break;
    }
    if (rowOf(target) === other && count === 4) {
      claims[target] = claims[opposite(target)] = player;
      claimed = true;
      break;
    }
    if (count === 1) break;
  }
  const summary = claimed ? `Claimed holes ${target + 1} and ${opposite(target) + 1}`
    : taken ? `Took ${taken} from hole ${target + 1}`
    : `Stopped at hole ${target + 1}`;
  const move: Move = { source, player, target, drops, claimed, taken, finalPits: pits, summary };
  const next: LeylaState = { ...state, pits, claims, bank, currentPlayer: other, turn: state.turn + 1,
    log: [`R${state.round} · Player ${player + 1} · Hole ${source + 1} · ${summary}.`, ...state.log] };
  if (legalPits(next, 0).length && legalPits(next, 1).length) return { ok: true, state: next, move };
  const gathered: [number, number] = [...bank];
  for (const id of holes) gathered[claims[id] ?? rowOf(id)] += pits[id]!;
  const refill = planRefill(gathered, state.lender);
  const paid = refill.paid === null ? '' : ` Player ${refill.paid + 1} repaid two.`;
  const gift = refill.surrendered === null ? '' : ` Player ${refill.surrendered + 1} surrendered one.`;
  return { ok: true, move, state: {
    ...next, pits: holes.map(() => 0), bank: refill.settled, refill, lender: refill.lender,
    phase: refill.winner === null ? 'refill' : 'finished',
    log: [`Round ${state.round} collected · ${gathered.join(' / ')}.${paid}${gift}`, ...next.log],
  } };
}
