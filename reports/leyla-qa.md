# Leyla (Wegi) independent QA · 28 December 2026

**Verdict — PASS** for all eight criteria in `research/leyla.md` §10. I used the project’s game UI, game motion and website development skills, inspected the game and source disclosures, and reviewed actual Chromium frames. The evidence remains moderate. The game identifies its interpretation of the Jigjiga rules as a reconstruction.

## Execution

| Checks | Passed | Failed |
| --- | ---: | ---: |
| `npm run lint` and `npm run typecheck` | clean | 0 |
| `npm run test:unit` | 413 | 0 |
| `npm run test:integration` (coordinated regression) | 123 | 0 |
| `npm run test:e2e -- -c /tmp/leyla.config.mjs leyla-independent-qa.spec.ts --workers=1 --reporter=list` | 3 | 0 |
| `npm run test:e2e -- -c /tmp/leyla.config.mjs fullscreen.spec.ts lamlameta-independent-qa.spec.ts:210 --workers=2 --reporter=list` | 10 | 0 |
| **Distinct tests** | **549** | **0** |

I ran the focused Playwright checks on the project dev server at port 5255 with a temporary config. The orchestrator ran `npm run build` successfully and repeated the same 13 checks on the production preview at port 4173. All 13 passed there as well. The initial shared regression found an outdated Lamlameta catalog test expecting four game URLs. I updated the exact array to include the two new entries and kept the order check. The totals above reflect the corrected tests and exclude duplicate executions and the separate full browser run.

## Acceptance evidence

Numbers below follow the board labels. Independent tests are in `tests/unit/leylaIndependentQa.test.ts` and `tests/e2e/leyla-independent-qa.spec.ts`.

| Expected | Reproduction and observed result |
| --- | --- |
| Twelve holes with four each | Open from the game catalog, restart while sowing, or replay a finished match. All three gave twelve fours, no claims, zero reserve and Player 1 first. |
| Clockwise relay | From 4, the opening hand went 3, 2, 1, 12 then relayed to 11. After 26 drops the last counter sat alone in 2. Player 2 was next. |
| Claim an opposing four and its opposite | Reply from 11. The final drop made four in 2. Holes 2 and 11 retained four and three counters respectively. Both acquired Player 2 ownership markers. |
| Captured holes unavailable | Both claimed holes were disabled and exposed the owner in their accessible names. The engine rejected invalid lifts without mutating state. |
| Finish in the opponent’s claim | Continue from 3. The last drop reached 2. Player 1 received the landing counter plus one already there, leaving four. The claim remained Player 2’s and the turn passed. |
| Loan, surrender and reserve | Complete 4, 11, 3, 10, 1, 7. The summary explained the 30 / 18 collection. Declining filled four holes each and retained 14 / 2. Lending two filled five each and retained 8 / 0. After lending, play 5, 10, 6, 11, 6, 12, 6. Player 2 repaid two and Player 1 surrendered one. The summary and ledger agreed. The next round kept 0 / 16 in reserve. |
| Cannot fill a hole | Play 4, 10, 4, 11, 4, 12, 3, 11, 3. The 46 / 2 split awarded Player 1 the match. The result persisted through fullscreen exit. The unit suite also reached the opposite outcome. |
| Jigjiga and sources | The Rules control revealed the Jigjiga profile, reconstruction note, and Pankhurst attribution. The game names Wegi and explains the digital decisions on opposite geometry, claim reset, unfilled holes, timing of repayment and next opener. |

I compared 480 seeded turns to an independent clockwise circuit, including ordered drops, claims, eligible lifts, collection by ownership, scoring and conservation of all 48 counters. The refill checks covered 49 possible splits with either player as lender and with no lender, both choices wherever a loan was available, and the threshold where repaying would consume the last four.

## Rendered browser checks

- At 1440 × 900 with normal motion I used Tab and Enter. The focused hole had an additional visible outline. The first counter moved left from 4 toward 3. The fourth crossed from the near to the far row at the left edge. The +2 marker subsequently travelled from the claimed hole toward Player 1’s bank, passing (421, 723) then (557, 449) in CSS pixels before the held count became two.
- At 390 × 844 with touch, the same capture marker passed (102, 562) then (132, 365). Round collection sent eight visible counters from occupied holes to the two banks. The refill screen offered both actions. Selecting a loan returned to the refilled board.
- At 320 × 670 and in native fullscreen at 844 × 390, I inspected the opening, travel, handoff and marked pair. The two complete rows stayed visible. The landscape layout kept the standings and current action alongside the board. No horizontal overflow appeared at the four tested sizes.
- During travel an extra Enter did not duplicate the move. Restart interrupted the next tested action, cleared the overlay and restored the initial board after advancing past the original end time.
- In reduced motion, direct navigation to `/games/leyla`, native fullscreen play, collection, refills, final result and replay all worked. Static origin, endpoint and ownership cues replaced the flying counters. No page exceptions or console errors appeared in the instrumented runs.

**Defects and recommended fixes** — No outstanding acceptance defect. The stale test expectation was corrected and verified. The browser coverage uses Chromium with emulated touch. Hardware and other browser engines remain unverified. The primary 1971 article and local conventions were not independently authenticated by this QA pass.
