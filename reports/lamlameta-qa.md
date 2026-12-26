# Lamlameta — Independent QA Report

**Current verdict — [Cycle 2 PASS](#cycle-2--2026-12-26)**. The original findings below are retained for comparison.

## Cycle 1

**Date:** 2026-12-17  
**Game ID:** `lamlameta`  
**Verdict: FAIL**  
**Unique defects:** 1 (**High**)  
**Primary reason:** Traditional rules, scoring, routing, accessibility checks, reduced-motion feedback, and existing-game regressions passed, but accepted moves have **no visible ordered seed travel before the final state**. Four required Playwright motion tests fail on that defect.

Lamlameta must not be marked complete while these required browser tests fail. This is not a rule-engine failure: the settled boards and scores matched the independent oracle. It is a required gameplay-presentation failure.

## Scope and evidence

Reviewed and applied:

- `AGENTS.md`
- `research/lamlameta.md`, especially documented rules §5 and acceptance criteria §10
- `ethiopian-game-ui`
- `ethiopian-game-motion`
- `ethiopian-website-development`
- Independent implementation inspection of `src/games/lamlameta/`, registration, game shell, status, scoreboard, and routes
- Existing independent oracle and unit/integration/Playwright tests

No application source, research, acceptance criteria, or progress/backlog files were edited. No failing test was removed or weakened.

## Exact executed commands and results

| Command actually executed | Result | Exact test result |
|---|---:|---:|
| `npm run lint` | PASS | ESLint completed with zero errors/warnings |
| `npm run typecheck` | PASS | `tsc --noEmit` completed successfully |
| `npm run test:unit` | PASS | **24/24 files; 393/393 tests passed** |
| `npm run test:integration` | PASS | **14/14 files; 123/123 tests passed** |
| `npm run build` | PASS | TypeScript and production Vite build completed successfully |
| `npx playwright test tests/e2e/lamlameta-independent-qa.spec.ts --workers=1` | FAIL | **9 total; 5 passed; 4 failed** |
| `npm run test:e2e -- --workers=1` | FAIL | **62 total; 58 passed; 4 failed** |

The focused nine-test Playwright run was a diagnostic subset and is **not added again** to the aggregate below, avoiding double counting. The full 62-test run contains those same nine tests.

### Aggregate distinct tests from the required full suites

| Suite | Total | Passed | Failed | Skipped / not run |
|---|---:|---:|---:|---:|
| Unit | 393 | 393 | 0 | 0 |
| Integration | 123 | 123 | 0 | 0 |
| End-to-end, including regressions | 62 | 58 | 4 | 0 |
| **Total** | **578** | **574** | **4** | **0** |

All **50 non-Lamlameta end-to-end regressions passed**. The full browser run includes foundation/catalog/research routes and Gebeta, Genna, and Senterej coverage. No unrelated browser regression was observed.

## Research acceptance criteria

| Research §10 criterion | Result | Executed evidence |
|---|---:|---|
| New game has 24 pits, two seeds each, 48 total | PASS | Unit setup tests, integration rendering of all 24 buttons/counts, desktop and mobile browser count checks and 48-seed ledger |
| After the opening, reached opposing two-seed pits are skipped | PASS | Directed unit/integration tests, dynamic-path and later-circuit cases, and real browser play with skip feedback |
| First player's opening does not skip opposing two-seed pits | PASS | Directed opening comparisons and standard 26-drop/eight-relay opening checked against the independent oracle |
| Own-empty ending opposite an opposing two empties every opposing two-seed pit | PASS | Directed capture fixtures plus real browser capture of **12 seeds from six pits** |
| Opposite count other than two causes no capture | PASS | Parameterized counts 0, 1, 3, 4, and 6 in independent tests; integration UI confirms no capture event/score change |
| Exhausted row triggers opponent sweep and displayed totals | PASS | Unit/integration win, loss-side sweep, capture-before-sweep, and draw fixtures; real 46-turn browser game swept eight seeds and ended **34–14** with all pits empty |
| Rules identify Konso and cite Pankhurst 1971 | PASS | In-game instructions, rules/sources panel, catalog navigation, and `/research/lamlameta` browser checks; AfricaBib and other source URLs verified |

All seven documented research acceptance criteria passed. The overall verdict remains FAIL because the separately required visible-motion verification did not pass.

## Rule, state, and interaction verification

### Passed

- **Rule correctness:** Anticlockwise full-pit relay sowing, ending only in a previously empty pit, opening exemption, dynamic opponent-two skipping, all-opposing-twos capture, exhaustion sweep, highest captured-seed result, and draws.
- **Invalid moves:** Negative, out-of-range, fractional, `NaN`, and infinite source indices; opponent pits; empty pits; and moves after completion were rejected without state mutation. Empty/opponent/finished controls are disabled in the UI.
- **Boundaries:** Both circuit wraps (`11 → 12`, `23 → 0`), all opposite-pit mappings, relay wrap behavior, repeated-configuration rejection, and the disclosed 4096-placement safeguard.
- **Scoring and conservation:** Directed captured totals and seed accounting matched the oracle. Randomized play conserved all 48 seeds. The real browser result was Player 1, **34–14**, not a fabricated result panel.
- **Turn management:** Turns alternate only after accepted moves; rejected moves preserve board, score, turn, and prior log.
- **Restart/replay:** Settled restart and result-panel replay restore 24 two-seed pits, Player 1 opening, empty log/result, and a 48-seed ledger.
- **Rapid input:** A rapid double click applied exactly one opening and advanced only to turn 2.
- **Randomized state testing:** Every occupied own source in **48 deterministic randomized positions** was compared with the independent oracle (more than 200 source comparisons). Sixteen seeded pseudo-random playouts completed more than 100 moves, included terminal games, and conserved seeds.
- **Routes and cultural disclosure:** Catalog search by alternate name, lazy game route, direct game/research routes, Konso scope, Pankhurst citation, secondary-source limitation, unverified name gloss, non-compulsory opening custom, and non-traditional relay safeguard were visible.
- **Console:** No browser `console.error` or uncaught `pageerror` was observed in the independent Playwright coverage, including the motion-failing scenarios.

### Accessibility and responsive checks

- Twenty-four native pit buttons expose pit number, count, owner, opposite pit, legality, and relevant empty/opponent/capture/end state through accessible names.
- Enter and Space committed moves; Tab moved to the next pit; a visible focus outline or box shadow was present.
- Illegal controls were unavailable to pointer and keyboard users.
- Status uses `role="status"`, `aria-live="polite"`, and `aria-atomic="true"`; capture feedback and announcements remained available in reduced motion.
- Labelled board/log regions and IDs were unique in integration checks.
- At **320×812**, **375×812**, and **390×844**, document width stayed within the viewport. The dense board uses its own horizontal scroll region rather than page overflow.
- At 320 px and 375 px, all 24 pit targets measured at least **44×44 CSS px**. Touch completed real turns, horizontal scrolling reached the far pits, and restart worked.

These are targeted accessibility checks, not a claim of a complete WCAG audit.

## Actual Playwright motion and viewport observations

A `requestAnimationFrame` observer sampled all 24 pit counts and active non-pit animation/seed-flight actors. Screenshots were taken before activation, approximately 100 ms after activation, and after settlement where applicable.

| Action and viewport | Motion preference / input | Observed result | Verdict |
|---|---|---|---:|
| Standard opening from pit 1, **1440×900** | `no-preference`; keyboard Enter | **65 samples; two count states only (initial and final); zero intermediate count states; zero animated actors.** At 100 ms the entire 26-drop/eight-relay result was already settled. No ordered seed travel was visible. Final Player 2 turn and pit-3 endpoint were correct. | **FAIL** |
| Real capturing relay on turn 7, **1440×900** | `no-preference`; keyboard Enter | **62 samples; two count states only; zero intermediate states; zero animated actors.** The final capture appeared immediately. Six captured-pit markers, capture text/log/live feedback, and the **12–0** score were correct. | **FAIL** for required travel; static capture outcome passed |
| Opening followed by real capture, **1440×900** | `reduce`; Space then Enter | Opening and capture settled immediately with **zero intermediate count states**, as appropriate for reduced motion. Static origin/path and destination cues, six capture markers, 12-seed capture note/log/feedback, and polite atomic announcements were present. | PASS |
| Rapid double activation, default **1280×720** desktop | `no-preference`; double click | Exactly one opening was committed; final board and turn were correct. Settled restart was clean. | PASS |
| Restart requested **50 ms** after activation, default **1280×720** desktop | `no-preference`; click | **10 samples; two count states only; zero intermediate states; zero animated actors.** The board was already final, so there was no in-flight travel to cancel. After restart and 700 ms, the initial board/log/turn/ledger were clean with no late mutation. | **FAIL**: required motion-cancellation scenario could not exist, although cleanup itself was correct |
| Two real turns, **320×812 and 375×812** | Browser default (no reduce emulation); touch tap | Touch sowing, board-local horizontal scrolling, 44 px targets, correct turns/counts, and restart passed; no document overflow. | PASS |
| Full real 46-turn game, **390×844** | `no-preference`; touch tap | Opening: **66 samples; two count states only; zero intermediate states; zero animated actors.** The 100 ms screenshot was already settled. Subsequent touch play reached the correct **34–14** result, empty board, 48-seed ledger, rules, and clean replay. | **FAIL** solely for missing ordered opening travel |

### Screenshot/trace evidence

Artifacts from the executed full run include:

- `test-results/lamlameta-independent-qa-i-1bd9e-rdered-pits-before-settling-chromium/normal-opening-start.png`
- `test-results/lamlameta-independent-qa-i-1bd9e-rdered-pits-before-settling-chromium/normal-opening-in-transit-100ms.png`
- `test-results/lamlameta-independent-qa-i-1bd9e-rdered-pits-before-settling-chromium/normal-opening-settled.png`
- `test-results/lamlameta-independent-qa-i-ca1ed--a-distinct-capture-outcome-chromium/normal-capture-in-transit-100ms.png`
- `test-results/lamlameta-independent-qa-i-89df5-core-rules-and-clean-replay-chromium/phone-390-opening-in-transit-100ms.png`
- `test-results/lamlameta-independent-qa-i-5b76b-n-capture-and-announcements-chromium/reduced-capture-in-transit-100ms.png`
- Failure traces (`trace.zip`) in the four corresponding failed-test directories

Visual inspection confirmed that the normal-motion 100 ms frames show the completed board and move record, not seeds travelling through ordered pits.

## Failed tests

All four failures reproduce in both the focused independent run and the full regression run:

1. `independent browser QA: normal motion visibly travels through ordered pits before settling`
2. `independent browser QA: normal-motion capture shows seed travel and a distinct capture outcome`
3. `independent browser QA: restart during required motion leaves a clean board without late mutation`
4. `independent browser QA: phone touch and responsive board › 390px touch play shows ordered opening travel, a real final score, rules and clean replay`

They are four manifestations of one implementation defect, not four independent rule defects.

## Defect

### LML-QA-001 — High — Accepted moves skip visible ordered seed travel and settle atomically

**Affected modes:** Normal-motion desktop keyboard/pointer, normal-motion mobile touch, capturing and non-capturing relay moves, and restart-during-motion verification.  
**Not affected:** Rule-engine results, final scores, reduced-motion static feedback, or settled restart cleanup.

#### Reproduction

1. Open `/games/lamlameta` in Chromium at 1440×900 with `prefers-reduced-motion: no-preference`.
2. Focus pit 1 and press Enter.
3. Observe the first 50–100 ms and compare with the settled state.
4. Repeat using touch at 390×844, or play the fixed real sequence to the turn-7 capture and activate pit 2.

#### Expected

- An accepted move visibly presents its origin and seeds entering the correct pits in the independent `MoveRecord.path` order before the authoritative final state.
- Relay lifts and the ordered destinations remain understandable; capture has a distinct arrival/outcome cue.
- There is a real in-flight presentation that rapid input handling and restart can safely reject/queue/cancel.
- Reduced motion instead settles immediately and retains static origin/path/destination/capture cues and live announcements.

#### Actual

- The UI changes directly from the initial board to the completed board in one render. No ordered drops or moving seed actor are visible.
- Desktop opening, desktop capture, and 390 px touch opening each recorded only two count signatures and zero intermediate states/animated actors.
- The capture's final static cue is correct, but its sowing/capture travel is absent.
- Restart after 50 ms is clean only because the final state has already been committed; the required in-flight cancellation behavior cannot be demonstrated.

#### Implementation evidence

`LamlametaGame.tsx` calls `setState(result.state)` directly in `commit` and renders that final state in `Board`. There is no playback state, seed-flight overlay, animation frame/timer sequence, or cancellation lifecycle. `lamlameta.css` contains only general pit transitions/hover treatment and disables those transitions for reduced motion; it does not implement ordered sowing.

#### Recommended fix

- Add a presentation-only playback layer driven by the existing accepted `MoveRecord.path`, `relays`, `skipped`, `capture`, and `sweep`; do not change the verified rule engine to orchestrate animation.
- Show short, ordered per-seed arrivals and relay lifts, compressing long sequences so the 26-drop opening remains responsive. Include a distinct capture arrival/outcome.
- Keep the authoritative result deterministic and ensure exactly one presentation per accepted action.
- Define rapid-input behavior (lock, reject, or queue) and cancel outstanding RAF/timers/animations on restart, replay, route change, and unmount. Guard against late callbacks mutating a replacement game.
- Under `prefers-reduced-motion: reduce`, commit immediately and preserve the already verified static cues and announcements.
- Re-run all four failed Playwright tests, then the complete unit, integration, and browser regression suites.

## Final verdict

**FAIL — 578 distinct tests: 574 passed, 4 failed.** The traditional Lamlameta rules and all seven research acceptance criteria were verified, and no unrelated regression was found. However, required visible ordered seed travel is absent in normal motion on desktop and mobile, leaving four Playwright tests failing. Reduced-motion cues are acceptable, but they do not substitute for the required normal-motion presentation.

## Cycle 2 · 2026-12-26

**Verdict: PASS for Lamlameta.** LML-QA-001 is closed. All seven acceptance criteria in `research/lamlameta.md` §10 and the four previously failing motion scenarios passed. No open Lamlameta defects remain. A separate Genna timing failure occurred in the combined run and passed three unchanged reruns.

### Scope and method

I tested a snapshot of the four-game workspace in `/tmp/lam-qa`, isolated from development of Tapata. I followed the game UI, game motion and website skills, inspected the rule engine, playback plan, move overlay, status and scoreboard, and compared browser play with the independent oracle. I added `tests/e2e/lamlameta-capture-flight.spec.ts` to test movement of the captured pairs themselves. The application, previous tests and acceptance criteria are unchanged by this review.

### Commands and results

| Command | Result |
| --- | --- |
| `npm run lint` and `npm run typecheck` | Both passed, including after adding the new test |
| `npm run build -- --outDir /tmp/lam-production` | Production build passed |
| `npm run test:unit` | 393 passed, 0 failed |
| `npm run test:integration` | 123 passed, 0 failed |
| `npm run test:e2e -- --workers=2` | 74 passed, 1 failed in Genna |
| `npm run test:e2e -- tests/e2e/lamlameta-capture-flight.spec.ts --workers=1 --reporter=list --output=/tmp/lam-capture-results` | 1 additional case passed |
| `npm run test:e2e -- tests/e2e/genna.spec.ts:125 --workers=1 --repeat-each=3 --reporter=list --output=/tmp/lam-genna-results` | All 3 repeats passed |
| `node /tmp/lam-render.cjs` | Supplementary Playwright frame sampling and screenshots passed at both viewports |

The 592 distinct automated cases had 591 initial passes and one initial failure. All 592 have a passing execution after the isolated rerun. The three repeats and supplementary frame checks are excluded from the total.

### Observed play and acceptance

- Chromium at 1440 × 900 with Enter and 390 × 844 with emulated touch began with 24 pits of two. Activating pit 1 in normal motion sent the visible hand toward pit 3 after the first drop in pit 2. At 16 ms the visible counts in pits 1–5 were 0, 3, 2, 2, 2. At 46 ms the hand lifted three seeds from pit 3 and those counts were 0, 3, 0, 2, 2. By 646 ms the hand had disappeared and the counts were 1, 4, 1, 3, 3. The move recorded 26 drops, eight relay lifts, pit 3 as destination and Player 2 to move. These observations used the rendered count labels and actor geometry.
- Restart at 32 ms removed the in-flight hand and restored two seeds per pit through a further 800 ms. A rapid double activation committed only one move. Reduced motion gave the same settled position by the first sample, without an actor, and retained the destination, turn and capture announcements.
- Opening play accepted opposing two-seed pits. Later relays skipped them. The independent oracle, invalid move checks and seeded playouts covered capture and non-capture endings. On turn seven, all six captured pairs moved closer to the score during a 32 ms interval while the score still showed zero. Settlement removed all six actors and raised Player 1 to 12.
- The fixed 46-turn desktop and phone games both swept the last eight seeds and ended 34–14 with all pits empty. Replay restored the full 48. Keyboard focus, source links, Konso attribution, the Pankhurst 1971 secondary-source disclosure and console checks passed. At 320 and 375 px the board retained at least 44 px targets and scrolled within its own region. A portrait phone shows only part of a row at once.

### Separate regression observation

The Genna exhibition check at `tests/e2e/genna.spec.ts:146` measured ball x = 45 when it expected x > 45, 80 ms after Space. Under one worker the same test passed three times. This is an intermittent timing observation outside Lamlameta. If it recurs, inspect the strike and render timestamps before changing the simulation or test.
