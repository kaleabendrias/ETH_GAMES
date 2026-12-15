# Senterej independent QA report

- **Game:** Senterej (`senterej`)
- **QA date:** 2026-12-15
- **Current cycle:** Cycle 3 — D5 atomic replay-equivalence closure and complete regression retest
- **Final verdict:** **PASS**
- **Release recommendation:** All eight enumerated research acceptance criteria are verified, D1–D5 are closed, all six required checks passed, and there are **zero unresolved test failures or open defects in the executed release scope**. Senterej may be marked complete for the current researched acceptance scope.
- **Application/research/progress changes by QA:** None. The existing Cycle 3 closure tests were inspected, retained, and executed. All original QA tests were preserved; QA updated this report only.

## 1. Cycle history

| Cycle | Scope | Final unique suite totals | Result | Disposition |
|---|---|---:|---|---|
| 1 | Original independent QA | 280 total; 274 passed; 6 failed | **FAIL** | D1 missing werera retraction, D2 promotion-cancel focus loss, D3 reversed medeq empty-square attack predicate, and D4 insufficient non-capturer-first convention disclosure. |
| 2 | Retest D1–D4; add retraction boundary/stress coverage | 317 total; 315 passed; 2 failed | **FAIL** | Original D1–D4 symptoms closed. New **D5 (High)**: retraction replay could turn a recorded non-capture into a capture, invent first capture, and enter alternating play. |
| 3 | Verify D5 semantic/atomic rejection, retain every earlier test, and rerun all games/foundation checks | **327 total; 327 passed; 0 failed** | **PASS** | Original D5 unit and integration reproductions now pass. Symmetric ordinary and terminal hazards, frozen-state atomicity, real-component behavior, and natural production-board browser reproductions all pass. D1–D4 remain closed. |

Cycle 3 added **10 executed closure cases** to the 317 cases retained from Cycle 2: 4 unit, 4 integration, and 2 Chromium cases. No failing test was removed, skipped, weakened, or rewritten to match the implementation.

## 2. Authoritative final result summary

| Area | Files / cases | Passed | Failed | Result |
|---|---:|---:|---:|---|
| Unit tests (`npm run test:unit`) | 16 files / **216 tests** | **216** | **0** | **PASS** |
| Integration tests (`npm run test:integration`) | 10 files / **74 tests** | **74** | **0** | **PASS** |
| Chromium end-to-end tests (`npm run test:e2e`) | **37 tests** | **37** | **0** | **PASS** |
| **All unique cases in required test suites** | **327** | **327** | **0** | **PASS** |
| ESLint (`npm run lint`) | — | — | 0 errors / 0 warnings | **PASS** |
| TypeScript (`npm run typecheck`) | — | — | 0 errors | **PASS** |
| Production build (`npm run build`) | 111 modules transformed | 111 | 0 errors | **PASS** |

### Coverage accounting

| Subset | Total | Passed | Failed |
|---|---:|---:|---:|
| Original independent QA, retained unchanged | 76 | **76** | **0** |
| Cycle 2 independent retraction tests, including both former D5 failures | 24 | **24** | **0** |
| Existing Cycle 3 D5 closure tests | 10 | **10** | **0** |
| Other retained Senterej, Gebeta, routing, registry, research, and foundation suites | 217 | **217** | **0** |
| **Full final suites** | **327** | **327** | **0** |

The 10 Cycle 3 cases comprise four engine tests, four real-component tests, and two natural-browser tests. Targeted diagnostic executions are listed below but are not double-counted in the 327 unique final-suite cases.

## 3. Commands actually executed

Commands ran from `/home/mint/Desktop/personal/ETH_GAMES`. Piped commands ran with `set -o pipefail`. Environment: Node `v26.13.1`, npm `11.20.0`, Playwright `1.66.0`, Vitest `5.1.2`, Vite `8.4.2`.

### Final required six-check gate

| Exact command | Exit | Authoritative outcome |
|---|---:|---|
| `npm run lint 2>&1 \| tee /tmp/opencode/senterej-cycle3-lint.log` | 0 | ESLint completed with no errors or warnings. |
| `npm run typecheck 2>&1 \| tee /tmp/opencode/senterej-cycle3-typecheck.log` | 0 | `tsc --noEmit` passed. |
| `npm run test:unit 2>&1 \| tee /tmp/opencode/senterej-cycle3-unit.log` | 0 | **16/16 files; 216/216 tests passed.** |
| `npm run test:integration 2>&1 \| tee /tmp/opencode/senterej-cycle3-integration.log` | 0 | **10/10 files; 74/74 tests passed.** |
| `npm run test:e2e 2>&1 \| tee /tmp/opencode/senterej-cycle3-e2e.log` | 0 | **37/37 Chromium tests passed.** The configured Playwright web-server build also succeeded. |
| `npm run build 2>&1 \| tee /tmp/opencode/senterej-cycle3-build.log` | 0 | `tsc --noEmit && vite build` passed; **111 modules transformed**. |

### Independent targeted and integrity commands

| Exact command | Executed outcome |
|---|---|
| `npx vitest run tests/unit/senterejIndependentQa.test.ts tests/unit/senterejRetractionIndependentQa.test.ts tests/unit/senterejRetractionClosureQa.test.ts --reporter=verbose` | **67/67 passed**: 48 original unit, 15 retraction unit, and 4 D5 closure unit cases. |
| `npx vitest run tests/integration/senterejIndependentQa.test.tsx tests/integration/senterejRetractionIndependentQa.test.tsx tests/integration/senterejRetractionClosureQa.test.tsx --reporter=verbose` | **28/28 passed**: 19 original integration, 5 retraction integration, and 4 D5 closure integration cases. |
| `npx playwright test tests/e2e/senterej-independent-qa.spec.ts tests/e2e/senterej-source-qa.spec.ts tests/e2e/senterej-retraction-independent-qa.spec.ts tests/e2e/senterej-retraction-closure-qa.spec.ts --reporter=list` | **15/15 passed**, including original D1–D4 browser regressions and both new natural D5 browser reproductions. |
| `node --version && npm --version && npx playwright --version && npx vitest --version` | Confirmed the versions above. |
| `sha256sum` over the eight original/Cycle 2 independent QA assets, before and after final execution | Before/after hashes identical; see §4. |

## 4. QA asset integrity and Cycle 3 coverage

### Original QA assets: byte-for-byte verification

| Retained QA asset | SHA-256 before and after Cycle 3 |
|---|---|
| `tests/helpers/senterejQaIndependent.ts` | `05101c7474cc292b9e923efbeeed32f3e147db98d0143ef5ff1b36332073a926` |
| `tests/unit/senterejIndependentQa.test.ts` | `848cbc06c70c76d4b35d03299233e90a03b2b044d3883b005ae5a84c670868b3` |
| `tests/integration/senterejIndependentQa.test.tsx` | `a15f0acf79e0fcc5984aa0fe361fe908dba86fbb31b65bd56c4ebc6501ae1c41` |
| `tests/e2e/senterej-independent-qa.spec.ts` | `de43c18040c950844853fad771b9a9bd6346505f5f83864b01df854739d703f8` |
| `tests/e2e/senterej-source-qa.spec.ts` | `46686cf2c838b609c68a9bd20e7008a30f6af110c1770944026824bec96803b2` |
| `tests/unit/senterejRetractionIndependentQa.test.ts` | `c5d0cb51318b94c2ed1d4fc76ba57830232d404eff70dea2687e4299d79cd31f` |
| `tests/integration/senterejRetractionIndependentQa.test.tsx` | `2aa8cdde1048925f949351ab43a258c0066a8bf0acbc21f566e6d2347844e677` |
| `tests/e2e/senterej-retraction-independent-qa.spec.ts` | `38ee9f04ba852d2ed7c7c947b3ff077dc2aa9529c5a4bd437f628698d0d06302` |

### Existing Cycle 3 closure assets inspected and executed

- `tests/unit/senterejRetractionClosureQa.test.ts` — **4/4 passed**:
  - exact Cycle 2 Light der non-capture→capture dependency;
  - 180-degree symmetric Dark der dependency;
  - Light replay that would otherwise fabricate checkmate;
  - symmetric Dark replay that would otherwise fabricate checkmate.
- `tests/integration/senterejRetractionClosureQa.test.tsx` — **4/4 passed**: the same four hazards through real `SenterejGame` controls, with repeated activation and exact displayed-state checks.
- `tests/e2e/senterej-retraction-closure-qa.spec.ts` — **2/2 passed**: Light and Dark dependencies reached entirely from the production initial board, with no fixture injection or route hook.

These tests independently prove the counterfactual hazard before asserting rejection: replay on the restored board really would capture, and in the terminal fixtures really would produce a checkmate result. The assertions are therefore not self-checking fixtures that merely agree with the guard.

## 5. D1–D5 closure evidence

| Defect | Final status | Executed closure evidence |
|---|---|---|
| **D1 — documented werera retraction/substitution absent** | **CLOSED** | Original source browser test finds and uses Retraction, restores `e2`, and substitutes `g1–f3`. Independent engine/component tests pass for both seats, latest-own-only behavior, substitution, successive actions, promoted-medeq restoration on both ranks, immutable equivalent replay, illegal-dependency rejection, and first-capture lockout. Chromium verifies replay order/renumbering, retained opposing substitution, rapid input, restart, and 320 px touch operation. |
| **D2 — promotion cancellation loses keyboard focus** | **CLOSED** | Original integration focus regression and ordinary-play Chromium test pass. Real-keyboard Chromium reaches promotion through ordinary moves, activates Cancel with Enter, and hard-asserts DOM focus plus `tabindex=0` on the invoking square; it then confirms fers by keyboard and asserts focus plus `tabindex=0` on the destination. Developer regression coverage also passes. |
| **D3 — medeq empty-square attacks reversed** | **CLOSED** | Original failing attack cases now pass. Both colors are checked on empty, own-occupied, and enemy-occupied forward diagonals; straight ahead is never an attack, including when occupied; all board edges clip without wrapping. Independent legal-move oracle comparisons and seeded playouts remain green. |
| **D4 — non-capturer-first presented as sourced fact** | **CLOSED** | Open instructions visibly state “Local deterministic choice—not settled sourced fact,” explain that non-capturer-first is digital, and state that the sources do not settle who moves first. Digital mapping and Rules/sources repeat the qualification. Chromium verifies the text after a real Dark first capture and checks the transition announcement’s local-convention wording. |
| **D5 — High: retraction replay could invent capture/phase/result** | **CLOSED** | The two retained Cycle 2 failures now pass. Four new engine and four new component cases prove symmetric atomic rejection, including terminal hazards. Two new production-browser cases reject changed-capture replay after repeated click/keyboard activation while preserving board labels, all history text, captured panels, werera phase, absence of result, and console health. |

### D5 implementation inspection

The corrected `retractWereraMove` path in `src/games/senterej/engine.ts` now:

1. rebuilds on copied state and invokes the ordinary rule engine for each retained suffix action;
2. compares original and replayed player, stable piece identity/kind, origin, destination, promotion, recorded phase, and captured piece/status;
3. requires every replay in active werera to remain non-capturing;
4. requires rebuilt `phase === 'werera'`, `currentPlayer === null`, `firstCapture === null`, and `result === null`;
5. verifies captured-piece arrays are unchanged; and
6. returns `retraction-blocked` rather than exposing a partially rebuilt state when legality or semantics differ.

The real component returns immediately on failure and only installs state or emits “Werera continues; choose a substitute move” after a successful engine result. This prevents the contradictory Cycle 2 status in which alternation had begun while retraction feedback claimed werera continued.

### D5 reproduction, expected behavior, and actual final behavior

**Original engine reproduction retained from Cycle 2:**

1. Create a legal werera position with Light negus `e4`, Dark negus `d8`, Light der `a1`, and Dark der `h1`.
2. Play Light `a1–a2`, recorded as a non-capture.
3. Play Dark `h1–a1`, also recorded as a non-capture because `a1` is empty.
4. Call `retractWereraMove(state, 'light')`.

**Expected:** Restoring Light’s der to `a1` changes Dark’s retained `h1–a1` action into a capture. The engine must atomically return `retraction-blocked`, with no exposed state, no altered records, no capture, no first capture, and continued werera.

**Cycle 2 actual:** Returned `ok: true`; Dark’s replay captured the restored der, created `firstCapture`, changed captured-piece state, entered alternating play, and could run terminal-result logic.

**Cycle 3 actual:** Returns `ok: false` with `error.code === 'retraction-blocked'` and an explicit “no state was changed” message. The failure has no `state` or `retracted` property. Deep-frozen caller state executes without mutation; serialized bytes, parsed state, board/history/captured-array references, every original move-record reference, and `lastMove` remain unchanged. The real UI likewise remains byte-for-byte unchanged in its displayed board/history/captured text after repeated rejected activation.

**Terminal boundary:** Separate Light and Dark fixtures prove that the unsafe counterfactual replay would checkmate the opponent and produce `#` notation. Retraction rejects both atomically and exposes no result panel or terminal state.

**Natural browser boundary:** From the ordinary initial setup, Light `b1–a3` followed by Dark feresenya `g8–f6–d5–c3–b1`, and the 180-degree Dark/Light analogue, create the same changed-capture dependency without any test fixture. Repeated retraction by mouse and Enter is rejected with unchanged five-record history, zero captured pieces, continued werera, no result, and no `pageerror` or `console.error`.

**D5 resolution:** No remaining reproduction is open. No D5 fix is outstanding; the semantic-equivalence guard and all closure tests should remain mandatory regression coverage.

## 6. Research §10 acceptance criteria

All eight enumerated criteria were executed successfully in the final suites.

| # | Criterion | Final executed evidence | Result |
|---|---|---|---|
| 1 | New game is werera; both players move without waiting | Setup/rule tests; repeated Light/Light and Dark/Dark actions; real seat switching; both-seat retraction/substitution | **PASS** |
| 2 | First capture starts alternation and blocks a second simultaneous move | Light and Dark first-capture engine/browser cases; opponent receives next turn under disclosed local convention; retraction locks immediately | **PASS** |
| 3 | Castling rejected with explanation | Both directions return `no-castling`; visible UI explanation; board/history unchanged | **PASS** |
| 4 | En passant rejected | Explicit `no-en-passant`, unchanged adjacent medeq, no double-step, visible feedback | **PASS** |
| 5 | Only fers offered and pawn becomes fers | Omitted/other promotion rejection; Light/Dark and capture-promotion cases; keyboard cancellation/confirmation and focus; post-promotion retraction boundaries | **PASS** |
| 6 | Bare-king player can claim draw | Only reduced player eligible; medeq excluded from support; claim result and terminal lockout; replay reset | **PASS** |
| 7 | Seven qualifying support moves without mate draw | Six/seven boundary, sole-support identity, negus/medeq exclusions, automatic draw, claim path, and seventh-move mate precedence | **PASS** |
| 8 | Game information states reconstruction and links sources | Five source links/metadata, safe external-link attributes, digital mapping, unresolved evidence, and complete `/research/senterej` dossier | **PASS** |

## 7. Other rule, terminal, and state verification

| Dimension | Executed evidence | Result |
|---|---|---|
| Negus safety and king-capture prevention | Pinned pieces, capture/block responses, attacked destinations, adjacent negus, explicit `king-capture`, and post-move checks | **PASS** |
| Check versus mate | Fers, fil, feresenya, and medeq checks; safe escape prevents mate; supported no-response position gives checkmate and `#` notation | **PASS** |
| Unsupported-negus mating position | Mating net without opposing non-pawn support produces the reconstruction’s draw, not a win | **PASS** |
| Stalemate honesty | No-check/no-legal-move fixture remains `stalemate-unresolved`, with no invented result | **PASS per dossier** |
| Repetition/fifty-move | Neither international-chess rule is silently imposed; uncertainty remains disclosed | **PASS** |
| Invalid actions | Malformed squares, empty origin, same square, opponent/own piece, illegal geometry, double-step, castling, en passant, wrong turn, and invalid promotion leave prior state intact | **PASS** |
| Scoring accuracy | Win/draw result model only; no material points; captured panels are records rather than scores | **PASS** |
| Winning/losing and terminal lockout | Checkmate winner, special draws, disabled finished board/claims, and `game-over` API behavior | **PASS** |
| Turn management | Free werera seats, exact first-capture transition for either capturer, strict alternating ownership thereafter, and D5-safe retraction rejection | **PASS** |
| Immutable ordinary history | Original state/board/record checks, capture order, stable identities, notation, counters, and seeded playouts | **PASS** |
| Immutable retraction replay | Equivalent suffixes preserve semantics and original records; changed-capture and terminal suffixes reject atomically | **PASS** |
| Restart/replay | Shell/internal restart, repeated restart, pending promotion, post-promotion retraction, post-draw replay, selection/history/result reset | **PASS** |
| Rapid/repeated interaction | Burst moves cannot duplicate history or leak seats; repeated retraction cannot cross ownership or chip away at rejected state; repeated restart is clean | **PASS** |
| Randomized states | 35 synthetic boards compared for both players (70 comparisons), 12 seeded playouts up to 60 plies, and 8 seeded move/retraction sessions up to 30 steps | **PASS** |

## 8. Accessibility, responsive behavior, browser health, and full regression

### Accessibility

- 64 named square buttons with one roving tab stop passed.
- Enter selection/movement, arrows, Home/End, and non-wrapping edges passed.
- Selected/legal/capture/check/last-move accessible names passed.
- Controls have non-empty names, unique IDs, valid `aria-describedby` references, polite status announcements, and safe new-tab names/relationships.
- Seat and retraction controls are keyboard operable; successful retraction restores real DOM focus and roving tab stop to the retracted origin.
- Promotion cancellation restores the invoking square; keyboard confirmation restores the promoted destination. D2 remains closed.
- Visible local-convention wording is available without opening the collapsed Digital mapping panel.

These are the project’s executed semantic, keyboard, focus, and target-size checks; no unexecuted assistive-technology or additional-browser certification is claimed.

### Mobile and responsive behavior

Chromium exercised **320×568, 375×812, 768×1024, and 1280×800**. The document and board stayed within horizontal viewport bounds, squares retained at least 24×24 CSS px targets, and both seats remained playable. The 320×568 `isMobile`/`hasTouch`, device-scale-factor-2 scenario completed seat switching and retraction by tap; the retraction target met the 24 px minimum. No horizontal overflow was observed.

### Browser console

Independent Chromium scenarios registered both `pageerror` and `console.error`; their collections were empty at completion, including both new D5 natural-browser cases. The final **37/37** run had no failed console-monitoring assertion.

### Regression of existing games and foundation

- **All 317 cases present before Cycle 3 passed**, including both tests that failed in Cycle 2.
- Full Chromium regression: **37/37 passed**, comprising **20 Senterej** cases and **17 Gebeta/foundation** cases.
- Senterej’s original setup, ordinary play, retraction, promotion, terminal states, source disclosure, keyboard/focus, mobile, and console coverage remained green.
- Gebeta modern keyboard play, Pankhurst play, terminal results, empty-weg behavior, rapid/restart handling, mobile layouts, registry/source behavior, closure disclosures, and console checks remained green.
- Foundation catalog, navigation, pending/blocked routes, not-found behavior, research search, and all **28 dossier routes** remained green.
- Production build passed with both lazy playable-game modules present.

## 9. Source and uncertainty review

The implementation continues to follow the named research reconstruction rather than silently merging conflicting accounts:

- Senterej.com Rules and Habesha History support own-move retraction/substitution; the action now exists and D5 replay semantics are guarded.
- Senterej.com Pieces supports the tested medeq movement/capture distinction and fers-only promotion; D3 is corrected independently of occupancy.
- The cited passages establish alternation after first capture but not the first alternating player; non-capturer-first remains visibly labelled as a local convention.
- Habesha History’s first-Medeq-capture and stalemate variations are not silently substituted for the dossier’s any-first-capture and unresolved-stalemate profile.
- No timer, cooldown, move quota, refusal penalty, repetition rule, fifty-move rule, or material scoring system is invented.
- The product continues to identify the rules as a historical reconstruction with regional/evidentiary uncertainty and source links.

## 10. Defects, severity, and final disposition

### Unresolved defects by severity

| Severity | Open count |
|---|---:|
| Critical | **0** |
| High | **0** |
| Medium | **0** |
| Low | **0** |
| **Total open defects** | **0** |

D1–D5 are closed by executed regression evidence. There are no retained failing tests, no required checks that could not run, and no recommended corrective fixes outstanding for the current acceptance scope. Retain the D5 semantic-equivalence/atomicity tests and the original D1–D4 regressions as permanent release gates.

**Final verdict: PASS — 327/327 tests passed, 0 failed; lint, typecheck, end-to-end browser execution, and production build all passed.**
