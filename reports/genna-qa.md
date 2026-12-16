# Genna — Independent Strict QA Report

- **Game:** Genna (`genna`)
- **QA date:** 2026-12-16
- **Cycle:** Collision-goal fix retest and full regression
- **Final verdict:** **PASS**
- **Release recommendation:** **Genna passes this QA gate.** All seven research acceptance criteria are verified, every required command is green, and no unresolved application defect remains.
- **Final unique automated tests:** **465**
- **Passed:** **465**
- **Failed:** **0**
- **Blocked/not run:** **0**
- **Open application defects:** **0**
- **Closed application defects:** **1 High — GEN-QA-01**
- **Resolved QA-harness reliability issues:** **2 Low — QA-T01 and QA-T02**
- **Acceptance criteria:** **7 fully verified, 0 failed**

In this retest QA edited only `tests/unit/gennaIndependentQa.test.ts`, `tests/unit/gennaStrictFinalQa.test.ts`, the public-control driver in `tests/e2e/genna.spec.ts`, and this report. QA did **not** edit application source, research, progress, registry metadata, or acceptance criteria. The pre-existing dirty implementation/progress tree was left intact. All original application-defect reproductions and browser assertions were retained; no failing test was deleted or skipped.

## 1. Cycle history and final disposition

| Cycle | Executed result | Disposition |
|---|---|---|
| Previous QA report | **456 unique tests: 451 passed, 5 failed** | **FAIL.** Four failures reproduced GEN-QA-01 in two directions; the fifth was the invalid long-horizon QA-T01 movement fixture. |
| Current baseline before QA edits | `gennaIndependentQa.test.ts`: **27 passed, 1 failed**; `gennaStrictFinalQa.test.ts`: **22/22 passed** | Both inherited collision reproductions and both strict collision reproductions passed. Only QA-T01 still failed. |
| QA-T01 inspection | A real 15-second diagnostic run recorded **five legitimate goals and four centre restarts** | Confirmed a QA-harness defect, not failed player clamping. The fixture was isolated without weakening its speed or boundary assertions. |
| Expanded GEN-QA-01 retest | Final strict targeted run: **31/31 passed** | Nine new cases verify exact marker edges, just-outside rebounds, diagonal collision interpolation, regulation/extra-time boundaries, both scoring directions, and duplicate prevention. |
| First complete Chromium run | **49 passed, 1 failed** | The legacy natural-play driver silently exhausted 100 attempts at 0–0. The same test passed in isolation, and two stricter public-control drivers scored in the same full run. QA-T02 was therefore classified as a driver reliability issue, not an application scoring defect. |
| QA-T02 correction and browser rerun | Legacy Genna browser file: **4/4 passed**; full Chromium: **50/50 passed** | Every application assertion remained intact. The driver now waits for player-switch rendering, uses the proven control cadence, and explicitly fails if 120 attempts produce no goal. |
| Authoritative final gate | **317 unit + 98 integration + 50 Chromium = 465/465 passed**; lint/typecheck/build passed | **PASS.** GEN-QA-01 and both QA-harness issues are closed. |

The final total is nine tests larger than the previous 456-test total because nine independent GEN-QA-01 regression cases were added. Diagnostic and repeated targeted executions are not double-counted.

## 2. Authoritative final totals

| Required suite/check | Files / cases | Passed | Failed | Result |
|---|---:|---:|---:|---|
| `npm run lint` | Entire repository | — | 0 errors / 0 warnings | **PASS** |
| `npm run typecheck` | Entire TypeScript project | — | 0 errors | **PASS** |
| `npm run test:unit` | 22 files / **317 tests** | **317** | **0** | **PASS** |
| `npm run test:integration` | 12 files / **98 tests** | **98** | **0** | **PASS** |
| `npm run test:e2e` | **50 Chromium tests** | **50** | **0** | **PASS** |
| `npm run build` | **123 modules transformed** | 123 | 0 errors | **PASS** |
| **Unique final automated tests** | **465** | **465** | **0** | **PASS** |

The 465 unique tests are exactly `317 unit + 98 integration + 50 Chromium`. Build modules, lint checks, diagnostic scripts, and repeated targeted runs are not counted as additional tests.

### Independent strict QA assets

| QA asset | Total | Passed | Failed |
|---|---:|---:|---:|
| `tests/unit/gennaStrictFinalQa.test.ts` | 31 | 31 | 0 |
| `tests/integration/gennaStrictFinalQa.test.tsx` | 11 | 11 | 0 |
| `tests/e2e/genna-strict-final-qa.spec.ts` | 7 | 7 | 0 |
| **Strict QA subtotal** | **49** | **49** | **0** |

The other retained development/prior-QA suites contribute **416 tests, all passing**: `465 = 49 strict QA + 416 retained`.

## 3. Commands actually executed

All commands ran from `/home/mint/Desktop/personal/ETH_GAMES` unless stated otherwise.

Environment established with `node --version && npm --version && npx playwright --version && npx vitest --version`:

- Node `v26.13.1`
- npm `11.20.0`
- Playwright `1.66.0`
- Vitest `5.1.2`
- Vite `8.4.2` (production build)

### Authoritative final six-check gate

| Exact command | Exit | Executed outcome | Log |
|---|---:|---|---|
| `npm run lint` | 0 | ESLint completed with zero errors/warnings. | `/tmp/opencode/genna-retest-authoritative-lint.log` |
| `npm run typecheck` | 0 | `tsc --noEmit` passed. | `/tmp/opencode/genna-retest-authoritative-typecheck.log` |
| `npm run test:unit` | 0 | **22 files and 317/317 tests passed.** | `/tmp/opencode/genna-retest-authoritative-unit.log` |
| `npm run test:integration` | 0 | **12 files and 98/98 tests passed.** | `/tmp/opencode/genna-retest-authoritative-integration.log` |
| `npm run test:e2e` | 0 | **50/50 Chromium tests passed** in 24.0 seconds using 16 workers; configured production build/web server succeeded. | `/tmp/opencode/genna-retest-final2-e2e.log` |
| `npm run build` | 0 | `tsc --noEmit && vite build` passed; **123 modules transformed**. | `/tmp/opencode/genna-retest-authoritative-build.log` |

### Targeted and diagnostic executions

| Exact command / action | Executed outcome |
|---|---|
| `npx vitest run tests/unit/gennaIndependentQa.test.ts --reporter=verbose` | Baseline: **27 passed, 1 failed**, solely QA-T01. After harness isolation: **28/28 passed**. Logs: `/tmp/opencode/genna-retest-independent-baseline.log`, `/tmp/opencode/genna-retest-independent-isolated.log`. |
| `npx vitest run tests/unit/gennaStrictFinalQa.test.ts --reporter=verbose` | Baseline after the application fix: **22/22 passed**. Final expanded collision run: **31/31 passed**. Logs: `/tmp/opencode/genna-retest-strict-baseline.log`, `/tmp/opencode/genna-retest-strict-collision-final.log`. |
| Vite SSR `node --input-type=module` diagnostic loading the actual `engine.ts` and advancing 30 × 0.5 seconds | Recorded five goals, four restarts, and repeated controlled-captain repositioning during the old QA-T01 sequence. Full output: `/tmp/opencode/genna-qa-t01-live-diagnostic.log`. No source file was changed. |
| `npm run test:e2e` (first full browser attempt) | **49 passed, 1 failed**; the legacy natural-play helper returned after 100 unsuccessful attempts. Log: `/tmp/opencode/genna-retest-final-e2e.log`. |
| `npx playwright test tests/e2e/genna.spec.ts -g "traditional arcade gameplay" --workers=1 --reporter=list` | The unmodified legacy test passed **1/1** in isolation, helping distinguish driver exhaustion from an application scoring failure. Log: `/tmp/opencode/genna-retest-natural-legacy-isolated.log`. |
| `npx playwright test tests/e2e/genna.spec.ts --workers=1 --reporter=list` | After correcting only the driver: **4/4 passed**, including natural winning and non-winning goals. Log: `/tmp/opencode/genna-retest-legacy-browser-driver-final.log`. |
| `git status --short` and file timestamp inspection | Confirmed the pre-existing dirty source/progress tree and that this retest changed QA files/report only. |

An intermediate run of the nine newly authored collision cases had four invalid QA assertions: they expected outward ball velocity after `scoreGoal`, although goal entry deliberately sets velocity to zero. Those assertions were corrected to require `{x: 0, y: 0}` while retaining the stronger outside-line position, score, phase, event, interpolation, and no-duplicate assertions. The application was not changed, no original assertion was altered, and the final 31-test run is fully green. Intermediate authoring/diagnostic failures are disclosed here and excluded from unique final totals.

## 4. GEN-QA-01 — closed High application defect

### Rule and prior failure

**Rule:** `research/genna.md` §5.1 rule 4, §7, and §10 criterion 2 require one point when the ball crosses the goal line between the markers, followed by a centre restart.

**Previous actual behavior:** ordinary ball integration checked the goal before player/ball separation. A high-speed collision could then project the ball across the line. On the next step, the previous position was already outside, so crossing detection rejected it and generic boundary handling clamped/rebounded the ball without a goal.

### Implementation inspected in this retest

`src/games/genna/engine.ts` now:

1. Saves the post-integration, pre-separation ball position immediately before high-speed collision projection.
2. Projects the ball during separation.
3. Calls `checkGoalCrossing(state, previous, false)` immediately, before a later generic boundary rebound can erase the crossing.
4. Returns from the playing step when a goal is detected.
5. Enters `goal` phase and stops ball velocity through `scoreGoal`; subsequent celebration steps cannot score again.

QA inspected this path but did not implement or modify it.

### Deterministic reproduction and verified current behavior

**Team 1 attacking right:**

1. Create a traditional target-three match and complete the captain ritual.
2. Place the controlled player at `(71.35, 18)` on the 72 × 36 digital field.
3. Place the ball at `(71.8, 18)` with velocity `(10, 0)` and Team 1 as last touch.
4. Advance one fixed `1/60`-second step with idle input.
5. **Expected:** one Team 1 goal, `goal` phase, one goal event, no boundary rebound.
6. **Current actual:** score `[1, 0]`, phase `goal`, exactly one goal event, ball remains beyond `x = 72`, and velocity is stopped. Repeated celebration/restart advancement leaves the score at one.

**Team 2 attacking left:** the mirrored setup at player `(0.65, 18)`, ball `(0.2, 18)`, velocity `(-10, 0)` produces score `[0, 1]`, one goal event, `goal` phase, and an unclamped negative-x ball before restart.

**Executed reproduction command:**

```sh
npx vitest run tests/unit/gennaStrictFinalQa.test.ts --reporter=verbose
```

The two inherited reproductions in `gennaIndependentQa.test.ts`, the two original strict reproductions, and all nine expanded cases passed.

### Expanded collision-goal evidence

| Required dimension | Executed verification | Result |
|---|---|---|
| Both directions | Team 1/right and Team 2/left collision projections score exactly one. | **PASS** |
| Before boundary rebound | Goal state occurs on the collision step while the ball is still outside the line; goal velocity is zero rather than inward rebound velocity. | **PASS** |
| Exact marker edges | Offsets `-6` and `+6` from centre were tested for collision-assisted crossings in both directions. | **PASS** |
| Just outside markers | Offsets `-6.001` and `+6.001` score zero in both directions; the following ordinary step rebounds inward without a delayed goal. | **PASS** |
| Diagonal/collision interpolation | In both directions, the projected endpoint was below the lower marker while the independently calculated interpolated crossing height was inside the mouth. Each scored exactly once, proving use of crossing height rather than endpoint height. | **PASS** |
| Regulation boundary | At `second-half = 1799.99` with 60× clock, both teams' collision goals are processed before the clock decision; the period clock remains paused during celebration and the named regulation winner is correct after restart. | **PASS** |
| Extra-time boundary | At `extra-time = 1199.99` from `[1, 1]`, both teams' collision goals produce `[2, 1]` or `[1, 2]`, then an extra-time win with no penalties. | **PASS** |
| Duplicate prevention | Additional fixed celebration steps with movement/strike/pass and subsequent centre restart preserve one goal and one goal event. | **PASS** |
| Outside-marker false positives | No goal event appears before or after the ordinary rebound for either side of either goal. | **PASS** |

**Disposition:** **CLOSED.** The original High application defect is no longer reproducible, and acceptance criterion 2 now passes.

## 5. QA-T01 — resolved Low harness reliability issue

### Independent inspection

The inherited test `normalizes held movement, distinguishes shield speed and clamps every field edge` previously:

1. Verified normal and Shield movement over 0.5 seconds.
2. Held diagonal movement for 30 × 0.5 seconds of unrestricted live AI play.
3. Expected the controlled captain's final position to remain exactly `(71.35, 0.65)`.

The independent live diagnostic recorded goals at half-second samples 4, 11, 17, 23, and 29 and centre restarts at samples 7, 13, 19, and 25. Those legal match events repeatedly repositioned the controlled captain. The baseline failure (`x = 45.85999950441094`, expected `71.35`) therefore did not demonstrate a clamping defect.

### Correction applied only to the QA fixture

The test and all original speed requirements remain. The corrected fixture:

- Retains the exact normal 0.5-second displacement assertion using `PLAYER_SPEED`.
- Retains the exact Shield 0.5-second displacement assertion using `SHIELD_SPEED`.
- Adds explicit normalized diagonal x/y displacement assertions using `PLAYER_SPEED / √2`.
- Replaces the invalid 15-second final-coordinate inference with one-fixed-step held-input fixtures at all four cardinal edges and both diagonal corners.
- Retains exact clamp coordinates, including `(fieldWidth - 0.65, 0.65)`, rather than replacing them with loose range checks.

**Executed result:** **28/28** tests in `gennaIndependentQa.test.ts` passed. The separate strict isolated edge test also passed in the full unit run.

**Disposition:** **CLOSED as a QA-harness issue. No movement application defect was found.**

## 6. QA-T02 — resolved Low browser-driver reliability issue

The first full 16-worker Chromium run failed one legacy natural-play test because `playUntilGoal` silently returned after 100 attempts with the match still at 0–0. The result-panel assertion then failed. The failure snapshot showed ordinary live play, not a lost goal or duplicate score. The same unmodified test passed in isolation, while the two independent strict natural-play scenarios scored successfully during the original full run.

QA corrected only the driver in `tests/e2e/genna.spec.ts`:

- waits 30 ms after `Q` so controlled-player state can render before the next sample;
- uses the already-proven 125 ms movement cadence and 1.5 stick-range threshold;
- permits 120 public-control attempts, matching the strict driver;
- throws an explicit score-bearing error if no natural goal occurs instead of silently returning.

Every result, score, goal-event, centre-restart, replay, mobile, and console-error assertion remains unchanged. The driver still uses only visible production keyboard controls and live SVG state; it does not inject state or force a goal.

**Executed results:** legacy Genna browser file **4/4 passed** serially; authoritative full Chromium run **50/50 passed**.

**Disposition:** **CLOSED as a QA-driver issue. No additional application defect was found.**

## 7. Research acceptance criteria verification

| `research/genna.md` §10 criterion | Verdict | Executed evidence |
|---|---|---|
| 1. Traditional start plays captain stick-tap and places ball at centre | **PASS** | Unit tests hold clock, movement and strike for the full 1.8-second ceremony; React integration verifies two captains, disabled controls and centre ball; Chromium starts through the public setup and ceremony. |
| 2. Goal crossing adds one and restarts from centre | **PASS** | Direct and collision-assisted goals pass for both teams, including exact marker edges, diagonal interpolation, non-winning centre/team-half restarts, last-instant regulation/extra-time goals, and duplicate prevention. GEN-QA-01 is closed. |
| 3. Tied exhibition at 60 minutes offers 20 extra minutes, then three penalties per side | **PASS** | Unit and React tests cover the complete state flow. Production Chromium used the real animation loop through 30-minute first half, 10-minute half-time, 30-minute second half, tied 60:00 offer, 20-minute extra time, six alternating penalties, result and replay. |
| 4. Traditional rules do not present offside/cards as traditional | **PASS** | Public setup and live instructions explicitly reject offside, cards, penalty areas and a fixed foul code as traditional mechanics. No such mechanic is offered. |
| 5. Match result names the selected profile | **PASS** | React verifies `Traditional open-field` for Team 1 and Team 2 outcomes and `Modern exhibition` after penalties; Chromium verifies both named result panels and replay. |
| 6. Game information links at least three dossier sources | **PASS** | Five distinct visible source links were verified with safe new-tab behavior; metadata contains six sources. The complete `/research/genna` dossier and acceptance section open correctly. |
| 7. Portrait mobile keeps controls reachable and field visible | **PASS** | Chromium cases at **320 × 740** and **375 × 812** verify field and controls in the viewport, no horizontal overflow, accessible names, ≥44 px targets, real touch movement, Shield, field visibility and reduced motion. Existing Genna mobile tests also passed. |

## 8. Additional rule, integration and browser coverage

### Traditional gameplay and endings

- Verified default 7 v 7 and selectable 5/7/9 digital teams without presenting those sizes as fixed history.
- Verified centre opening, starting hit, striking, passing, switching, shielding and AI movement.
- Verified one point per direct or collision-assisted goal for either side, exact marker boundaries, outside-marker rebounds and diagonal crossing interpolation.
- Verified non-winning centre restart with every player back in the correct half and no duplicate scoring during celebration.
- Verified first-to-one results for both teams and timed traditional draws with no imposed exhibition tie-break.
- Natural Chromium play scored through public keyboard controls, reached named results, replayed cleanly, and separately verified non-winning centre restarts and repeated restarts.

### Exhibition timing, scoring and shootout

- Verified 10 v 10, 90 × 45 m, centre ball, and no traditional ceremony in the modern profile.
- Verified first-half end at 30:00, complete 10-minute half-time, second-half start, regulation completion at 60:00, tied extra-time offer, 20-minute extra-time period, and penalty transition.
- Verified non-tied regulation finishes directly; a lead after extra time finishes without penalties; there is no golden goal.
- Verified three shots per side in alternating order, correct tally/result, rejection after completion, and a still-level six-shot draw rather than undocumented sudden death.
- Verified direct and collision-assisted last-instant regulation and extra-time goals are processed before period outcome decisions.
- The full tied sequence was exercised through the real production animation loop, not only fixture-based integration.

### Invalid actions, boundaries and deterministic state

- Out-of-reach strike/pass rejection passed; legal strike and pass remain distinct and pass retains simultaneous-action priority.
- Early, duplicate, wrong-profile and non-tied extra-time transitions are rejected.
- Missing/malformed aims, paused penalties, wrong-profile penalties and post-result penalties are rejected atomically.
- Invalid team size, target, duration, exhibition dimensions and unsupported clock rates are rejected.
- Player edge clamping, normalized cardinal/diagonal movement, Shield speed, field bounds and finite state passed in isolated tests.
- Pause freezes physics and playing/half-time clocks; 1×/12×/60× pace changes do not alter physics.
- Immutable identical seeded inputs and uneven render-frame partitioning produced equivalent state.
- Randomized testing executed **5,760 fixed steps across two six-seed suites** (2,160 strict + 3,600 inherited), checking finite/bounded coordinates, integer monotonic scores, at most one new goal per step, ordered event identity, and result/phase consistency. All invariants passed.

### Input, turn management, restart and rapid interaction

- Keyboard WASD/arrows, Space, E, Q, Shift and P behavior was covered at engine, React and Chromium levels.
- Multi-pointer touch direction tracking and release passed; restart clears held directions and Shield.
- Penalty alternation and automatic Team 2 turns passed; all six shots occur before the result.
- Rapid strike/pass/switch sequences, repeated pause, repeated restart, result replay and change-profile flows did not leak stale score/result/control state.
- Full E2E regression includes natural winning and non-winning goals; both passed in the authoritative 50-test run.

### Disclosure and cultural-rule comparison

- Traditional and modern exhibition profiles are clearly separated in setup, live play, metadata and results.
- Arcade physics, stick reach, rebounds, assisted passing, AI, player speeds, digital goal geometry, 72 × 36 coordinates, team-size choices, centre spacing/reaction window and exhibition-only keeper positioning are disclosed as digital choices.
- Clock acceleration is explicitly described as digital pace/accessibility control, not traditional time compression.
- The modern 90 × 45 format, halves, interval, extra time and three penalties are labelled modern codification, not recovered village rules.
- Traditional play does not invent offside, cards, a fixed foul code or a special goalkeeper role.
- No undocumented sudden death or golden goal was added; the implemented post-six-shot draw rationale is visible.

### Accessibility, mobile and browser health

- Profile radio names, control names, field image description, source-link names, result labels and keyboard operation passed.
- Source links expose new-tab behavior and `noopener`; integration found no duplicate element IDs.
- Reduced-motion preference disables decorative ceremony animation while play remains operable.
- Mobile touch targets meet the tested 44 px minimum and the field remains visible with controls.
- The final **50/50 Chromium** run reported no captured `pageerror` or error-level console messages in the Genna scenarios that monitor them.

## 9. Existing game and foundation regression

- All Gebeta, Senterej, registry, routing, research and foundation unit/integration tests passed within **317/317 unit** and **98/98 integration**.
- All existing game/foundation Chromium scenarios passed within **50/50**, including all 28 research dossier routes, catalog/pending/blocked/404 behavior, navigation/skip link, Gebeta complete games and QA scenarios, Senterej play/retraction/promotion/mobile scenarios, and all Genna routes.
- No non-Genna regression failure remains.

## 10. Defects, recommendations and release decision

### Open defects

**None.** There are zero unresolved application defects and zero unresolved QA blockers.

### Closed items

- **GEN-QA-01 — High:** collision-assisted goal-line crossings were previously lost; now verified closed in both directions and across marker, diagonal, timing, rebound and duplicate-score boundaries.
- **QA-T01 — Low:** long-horizon movement fixture invalidated by legitimate goals/restarts; corrected with equivalent-or-stronger isolated assertions.
- **QA-T02 — Low:** legacy browser driver could silently exhaust its attempts; corrected without changing application assertions or forcing state.

### Recommended follow-through

1. Retain all inherited and expanded collision regressions, especially exact marker edges, diagonal interpolation and period-boundary cases.
2. Preserve the ordering that evaluates collision displacement before generic boundary rebound.
3. Keep movement/clamping fixtures isolated from centre resets and keep natural-play drivers explicit about attempt exhaustion.
4. Run the complete six-command gate for any future physics, AI, timing or input change.

**Final verdict: PASS — 465/465 unique automated tests passed, all required checks passed, and all seven acceptance criteria were genuinely verified.**
