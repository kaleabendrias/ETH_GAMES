# Tapata independent QA · 28 December 2026

**Verdict — PASS** for all eight criteria in `research/tapata.md`, using the opening and later-turn distinction in §9. I applied the project’s game UI, game motion and website development skills. This verifies the documented interpretation of the Konso game. The historical record and disputed restriction still require confirmation with players or the primary text.

## Execution

| Command | Passed | Failed |
| --- | ---: | ---: |
| `npm run lint` and `npm run typecheck` | clean | 0 |
| `npm run test:unit` | 402 | 0 |
| `npm run test:integration` | 123 | 0 |
| `npm run test:e2e -- tests/e2e/tapata-independent-qa.spec.ts tests/e2e/collection-site.spec.ts tests/e2e/fullscreen.spec.ts tests/e2e/foundation.spec.ts --workers=2 --reporter=list --output=/tmp/ta-results` | 17 | 0 |
| **Total tests** | **542** | **0** |

The Playwright web server uses `npm run build` and a production preview. I reviewed additional frames using Playwright with a separate production preview on port 5219. Regression coverage here includes the complete unit and integration suites and focused Chromium coverage of the catalog, routing and shared fullscreen shell. The orchestrator owns the complete browser regression run.

## Evidence against the dossier

Independent automation lives in `tests/unit/tapataIndependentQa.test.ts` and `tests/e2e/tapata-independent-qa.spec.ts`. Pit numbers below match the labels on screen.

| Expected | Reproduction and observed result |
| --- | --- |
| Initial layout | Start and restart. Both rows have repeated empty, three, three groups with 48 counters in all. |
| Opening side | Enumerate opening choices for both rows. Only populated right-half pits were legal. Pit 2 was disabled for Player 1. |
| Last opening counter redirected | Sow 8. The first two counters entered 9 and 10. The last passed 11 and entered 13. Pit 11 retained three, pit 13 held one and play passed to Player 2. |
| Occupied opposing landing relays | In post-opening turns the next lift took the contents of the exact occupied landing pit. Independent path checks covered every drop, including relays back through the mover’s row. |
| Empty own landing takes opposite | Play 8, 20, 11. Arrival in 4 took five from 21. The board, capture cue and score agreed. |
| Empty opponent landing ends turn | Checked empty opposing endings in seeded games. The opponent received the turn and neither capture total changed. |
| Five consecutive wins | Play the 22-move sequence in the browser test five times. Wins one through four offered another game. Win five awarded the match. New match cleared the streak. A separate opposing win broke a partial streak. |
| Disputed rule identified | Open Rules. The disputed restriction and Pankhurst attribution were visible. With the restriction off, the alternative choice was available. Restart restored the default Ludii model. |

Twelve seeded playouts checked the independent move calculation, turn handoff, total counters and score changes over more than 200 turns. Invalid moves left state intact.

## Rendered interactions

- At 1440 × 900 with normal motion, I launched from Games and used Enter. In successive frames of the redirect the moving counter passed from (1168, 549) to (1234, 415) in CSS pixels before settling in 13. The five-counter capture later displayed a travelling counter and +5 at 21 before the score settled.
- At 390 × 844 with normal motion, tapping the large Sow control produced the same move. The counter travelled from (321, 488) to (340, 387) on the redirect. The selector, focus ring, preview, active player, scores and landing marks remained legible. An extra submission in flight produced no extra turn. Restart during the next move cleared the overlay and restored the opening state even after advancing the clock.
- At 320 × 670 the large controls still offered a way to play without targeting individual pits. At 844 × 390 in fullscreen the complete board fit and tapping pit 8 worked. The supplementary controls require vertical scrolling at that height. No horizontal overflow at the four tested sizes.
- With reduced motion the direct route settled immediately with static landing and capture marks. The complete 110-move match ran in native Chromium fullscreen. No moving counter persisted. No captured page exceptions or console errors in the instrumented desktop and mobile opening flows.

**Defects and fixes** — No reproducible acceptance defect. No corrective change requested. Phone coverage used touch emulation in Chromium. Hardware and other browser engines remain unverified.
