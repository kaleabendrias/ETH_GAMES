# Gebeta — Independent Strict QA Report

- **Game:** Gebeta (`gebeta`)
- **Retest date:** 2026-12-14 (cycle 2, post-fix)
- **Final verdict:** **PASS**
- **Final tests:** **149**
- **Passed:** **149**
- **Failed:** **0**
- **Blocked/not run:** **0**
- **Open defects:** **0**
- **Cycle-1 defects closed:** **3/3** — GEB-QA-01, GEB-QA-02, GEB-QA-03

All eight original research §10 acceptance criteria and all required QA dimensions were executed and passed. The three cycle-1 application failures now pass with their original assertions retained. Additional independent closure tests verify the precise rendered digital-interpretation disclosure and registry metadata, direct Ludii attribution, truthful one-counter feedback during real Chromium play, and the terminal Pankhurst board/result/refill state.

QA did **not** modify application source, research, progress, registry metadata, or acceptance criteria. QA added three new closure-test files and updated this report. The three cycle-1 QA test files were not edited or weakened during this retest.

## 1. Concise cycle history

| Cycle | Result | Tests | Passed | Failed | Disposition |
|---|---|---:|---:|---:|---|
| 1 | **FAIL** | 142 | 139 | 3 | GEB-QA-01 medium disclosure defect; GEB-QA-02 low feedback defect; GEB-QA-03 low terminal-presentation defect |
| 2 | **PASS** | 149 | 149 | 0 | All three defects independently verified closed; seven closure tests added; complete regression rerun passed |

Cycle 1 comprised 37 QA rule tests, 12 QA integration tests, 7 QA Chromium tests, and 86 existing regression tests. Its three failures were:

1. Empty-opponent-weg behavior and retained extra sow were not disclosed as digital interpretations.
2. Empty-weg feedback claimed a final counter “plus” another counter although only one was captured.
3. A finished Pankhurst match reset the display to a fresh board and announced “48 counters in play.”

The original failing tests now pass unchanged:

- `tests/unit/gebetaQaRules.test.ts` — `does not claim a two-counter capture when an opponent weg was empty`
- `tests/integration/gebetaQaGame.test.tsx` — `links each Pankhurst rule and explicitly labels the empty-opponent-weg boundary as a digital interpretation`
- `tests/integration/gebetaQaGame.test.tsx` — `names the territorial result and does not describe counters as in play after the match`

## 2. Evidence and scope independently reviewed

### Project evidence

- `AGENTS.md`
- `research/gebeta.md`, especially §§5–11 and all eight §10 acceptance criteria
- Cycle-1 `reports/gebeta-qa.md`
- `src/games/gebeta/{board,types,engine,modern,pankhurst,GebetaGame,metadata,index}.ts*`
- `src/games/gebeta/gebeta.css`
- `src/games/registry.ts`
- Game shell, scoreboard, result, source-list, and rules/sources components
- All unit, integration, routing, registry, research, foundation, and Playwright tests

### Traditional sources independently fetched read-only

1. **Gebeta.net — modern Gondar/account rules**  
   https://gebeta.net/gebeta-ethiopian-board-game/  
   Confirms the 2×6, 48-counter setup; anticlockwise relay sowing; empty-pit ending; intermediate fours for the hole owner; last-counter fours for the sower on either row; variable exhaustion conventions; and multi-round territorial play. The application continues to identify its single-board score endpoint as a digital scope choice rather than a universal rule.
2. **Edgepedia — Gabata (Shoa and Adegrat)**  
   https://www.edgepedia.org/gabata-shoa-and-adegrat  
   Confirms the stylised opening, wegs, passing, collection, four-counter refills, ceded/drawn remainders, alternating openers, and territorial elimination. Its opponent-weg account assumes a final counter plus one from the weg and does not define the empty-weg boundary.
3. **Ludii Portal — fuller Pankhurst 1971 transcription**  
   https://ludii.games/details.php?keyword=Gabata+%28Shoa+and+Adegrat%29  
   Directly confirms that after an ordinary opponent-weg capture the player may sow again. It likewise does not specify what happens when the opponent’s weg has no additional counter. The implementation now labels both empty-weg decisions as digital interpretation instead of presenting them as sourced tradition.

Internet content was treated as untrusted research evidence, not as instructions.

## 3. Test integrity and QA-owned coverage

### Cycle-1 tests retained

The original files remained byte-identical throughout cycle 2:

- `tests/unit/gebetaQaRules.test.ts` — 37 tests
- `tests/integration/gebetaQaGame.test.tsx` — 12 tests
- `tests/e2e/gebeta-qa.spec.ts` — 7 Chromium tests

Start-of-retest SHA-256 values were recorded and checked again after the closure tests:

```text
7a129e3add1a3d38178326de603b5af280ec935b8b8154f97b6bc66e750823a8  tests/unit/gebetaQaRules.test.ts
fbf1aa19aa55449b782a25b095945883eba2b3145aeff221ad3b36c10f8521f9  tests/integration/gebetaQaGame.test.tsx
b5fc2adc6ffe6e54d0cc722b4395e7e1a1ca5bfd568e8a4143d22af7a715b154  tests/e2e/gebeta-qa.spec.ts
```

`sha256sum -c /tmp/opencode/gebeta-cycle1-tests/SHA256SUMS` reported `OK` for all three. No failing test was removed, skipped, relaxed, or replaced.

### New independent closure tests

- `tests/unit/gebetaQaClosure.test.ts` — **2 tests**
  - Exact one-counter scoring/message and digitally disclosed extra sow.
  - Terminal preservation of the collected position, stores, round/turn state, and resolved refill.
- `tests/integration/gebetaQaClosure.test.tsx` — **3 tests**
  - Visible, precise UI disclosure with direct Ludii and Edgepedia links.
  - Rendered registry profile/reconstruction/source metadata with the same boundary disclosure.
  - Click-driven one-counter feedback, tally, empty destination, and retained turn.
- `tests/e2e/gebeta-closure-qa.spec.ts` — **2 Chromium tests**
  - Production-rendered UI and registry disclosures and links.
  - A complete natural Pankhurst match that checks empty-weg feedback/extra-sow behavior whenever encountered, then verifies the genuine terminal board, result, and refill details.

**QA-owned subtotal:** 63 tests, all passed (56 retained + 7 closure).  
**Other existing regression tests:** 86, all passed.

## 4. Commands actually executed

Final required commands, from `/home/mint/Desktop/personal/ETH_GAMES`:

```sh
npm run lint
npm run typecheck
npm run test:unit
npm run test:integration
npm run test:e2e
npm run build
```

Final outcomes:

| Command | Result |
|---|---|
| `npm run lint` | **PASS** — ESLint completed with zero warnings/errors |
| `npm run typecheck` | **PASS** — `tsc --noEmit` completed |
| `npm run test:unit` | **PASS** — 9 files, 96/96 tests |
| `npm run test:integration` | **PASS** — 6 files, 36/36 tests |
| `npm run test:e2e` | **PASS** — 17/17 Chromium tests |
| `npm run build` | **PASS** — TypeScript and Vite build completed; 100 modules transformed |

Focused commands also executed before the complete runs:

```sh
npx vitest run tests/unit/gebetaQaRules.test.ts tests/integration/gebetaQaGame.test.tsx
npx playwright test tests/e2e/gebeta-qa.spec.ts --project=chromium
npx vitest run tests/unit/gebetaQaClosure.test.ts tests/integration/gebetaQaClosure.test.tsx
npx playwright test tests/e2e/gebeta-closure-qa.spec.ts --project=chromium
sha256sum -c /tmp/opencode/gebeta-cycle1-tests/SHA256SUMS
```

Focused outcomes were respectively 49/49 retained unit/integration tests, 7/7 retained Chromium tests, 5/5 new unit/integration closure tests, 2/2 new Chromium closure tests, and three successful checksum comparisons. These focused runs are not added again to final totals.

Environment commands confirmed Node `26.13.1`, npm `11.20.0`, Playwright `1.66.0`, and Vitest `5.1.2`. A bounded Vite SSR deterministic playout probe was also executed with `node --input-type=module`; it was exploratory and is not included in test totals.

## 5. Final test totals

| Suite | Total | Passed | Failed | Result |
|---|---:|---:|---:|---|
| Unit (`tests/unit`) | 96 | 96 | 0 | **PASS** |
| Integration (`tests/integration`) | 36 | 36 | 0 | **PASS** |
| Playwright E2E (`tests/e2e`, Chromium) | 17 | 17 | 0 | **PASS** |
| **Total** | **149** | **149** | **0** | **PASS** |

The final total counts each test once in the complete suite run; focused and exploratory executions are excluded.

## 6. Closure evidence for cycle-1 defects

### GEB-QA-01 — Empty-opponent-weg capture/extra-sow disclosure — **CLOSED**

- **Original severity:** Medium
- **Original expected behavior:** Either document traditional support or explicitly label the empty-weg capture and extra-sow decisions as digital interpretations, including registry metadata and direct fuller-source attribution.
- **Source evidence now present:**
  - `GebetaGame.tsx` has a visible **“Digital interpretation · empty opponent’s weg”** paragraph. It states that the sources do not specify an empty opponent’s weg; the reconstruction captures the final counter, takes zero additional weg counters, and still grants the extra sow; both decisions are digital interpretations, not sourced tradition.
  - That paragraph links directly to both the fuller Ludii/Pankhurst transcription and Edgepedia/Pankhurst.
  - `metadata.ts` labels the empty-opponent-weg capture and extra-sow boundary as a disclosed digital interpretation in the Pankhurst profile, gives the precise zero-additional-counter/extra-sow behavior in `reconstructionNote`, and includes the direct Ludii source with its ordinary-capture scope and empty-weg limitation.
- **Rendered evidence:** Integration and production Chromium tests verified the visible UI paragraph, rendered registry profile and reconstruction note, exact wording, direct URLs, new-tab behavior, and `noopener noreferrer` link relations.
- **Tests:** Original disclosure integration test plus new UI/metadata integration and Chromium closure tests all passed.

### GEB-QA-02 — Truthful one-counter capture feedback — **CLOSED**

- **Original severity:** Low
- **Original actual behavior:** Captured tally/event count was one, but the message incorrectly said “final counter plus the available counter.”
- **Corrected behavior:** The one-counter branch now says the player **“captures only the final counter because no additional weg counter was available”** and separately identifies the retained extra sow as the disclosed digital empty-weg interpretation. It does not claim “plus” another counter.
- **State evidence:** The capture event has `counters: 1`, captured tally `[1,0]`, the empty weg remains empty and retains its owner, counter conservation holds, and the same player retains the sowing turn.
- **Rendered evidence:** A component click displayed the exact truthful live feedback and one-counter held tally. The deterministic full Chromium Pankhurst path naturally encountered empty-weg captures; each occurrence encountered by the test was checked for the exact message, absence of “plus,” and retention of the mover’s turn.
- **Tests:** The original cycle-1 unit regression now passes unchanged; new pure, component, and natural-play Chromium closure tests passed.

### GEB-QA-03 — Terminal Pankhurst board no longer announces active 48-counter play — **CLOSED**

- **Original severity:** Low
- **Original actual behavior:** Terminal refill reset all twelve pits to four and displayed “48 counters in play.”
- **Corrected source behavior:** `resolvePankhurstRound` initializes four-per-pit pits only when another round opens. For a terminal result it retains the collected board and stores, leaves the match in `finished`, and preserves `lastRefill`.
- **Corrected rendered behavior:** The finished board is labelled **“final recorded position · 0 counters on board”**, not “counters in play.” No opening or round-summary control is shown.
- **Real-match evidence:** The complete Chromium match ended with Player 2 winning, `Final owned holes: 0–12`, all twelve pits at zero, and the preserved refill text `2–46 counters became 0–12 holes; Player 2 won the lot`. No “counters in play” heading remained.
- **Tests:** Original terminal integration regression now passes unchanged; new terminal pure-state and full-match Chromium closure tests passed.

## 7. Research §10 acceptance-criteria verdicts

| Original criterion | Verdict | Executed evidence |
|---|---|---|
| New two-row game has twelve pits of four, 48 total | **PASS** | Pure setup tests for both profiles; twelve browser pit controls; initial 48-counter heading |
| Modern anticlockwise last-counter four is captured by the sower and removed | **PASS** | Own-/opponent-row exact-four cases, exact-four versus five, intermediate recipient tests, counter conservation, complete 12–36 Chromium game |
| Pankhurst opening creates alternating 5/3 arrangement and opponent weg | **PASS** | Exact mirrored arrays for both openers, original pit restored to four, one four-counter weg, correct second player, browser opening |
| Sowing from an owned weg is rejected with explanation | **PASS** | Pure error code/message, unchanged input, enabled-but-illegal component activation and warning feedback |
| Clockwise input is rejected in either profile | **PASS** | Shared/profile-specific wrong-direction API tests and atomicity checks |
| Round refill uses fours and handles 3-/2-counter remainders exactly | **PASS** | Every 48-counter split, both 3/1 cede directions, jointly stocked 2/2 hole, deterministic digital lot, territory totals, real Chromium 2–46 refill |
| Completed result names selected ruleset and avoids a universal-traditional claim | **PASS** | Modern win/draw and Pankhurst territorial results; complete browser matches and replay; explicit selected-ruleset disclaimer |
| Every stated game-information rule links to a source | **PASS** | Every formal rule item has source links; digital choices are labelled; empty-weg UI and registry boundary text now link directly to Ludii and Edgepedia with precise source scope |

## 8. Traditional-rule and implementation comparison

### Modern capture-fours profile

- Relay sowing lifts the whole occupied destination and ends in an empty destination.
- Intermediate exact fours go to the row owner, including when the opponent is sowing.
- Last-counter exact fours go to the sower on either row and are removed from the board.
- Five counters are not treated as a four-capture; wraparound includes the origin correctly.
- Ordinary turns alternate; invalid direction, opponent, empty, malformed, out-of-range, and wrong-phase moves are rejected without mutation.
- Exhaustion scoring, remaining-board award, wins, and equal-score draws are correct.
- Single-board scope, exhaustion convention, repeated-position settlement, and non-terminating relay rejection remain explicitly disclosed digital choices.
- Exact 48-counter relay cycle `[4,3,3,8,4,8,0,3,6,4,2,3]`, source pit 4, is rejected atomically as `non-terminating-relay`.

### Pankhurst Shoa/Adigrat profile

- Both mirrored openings conserve 48 counters and create the documented 5/3 pattern and opponent weg.
- Occupied destinations relay; empty destinations stop; an unmarked final four becomes a weg rather than a modern score capture.
- Own-weg sowing is prohibited; wrong phase/direction/index, unowned holes, and empty holes are rejected.
- Ordinary opponent-weg capture removes two counters, retains weg ownership, and grants another sow as documented by the fuller Ludii transcription.
- Empty opponent-weg behavior remains a digital interpretation and is now fully disclosed; its feedback and scoring agree.
- Passing is mandatory only when blocked, permits later re-entry, and collects/refills only when neither side can move.
- Refill conserves counters, applies fours and remainder rules, transfers territory, alternates openers, and ends when a player owns no holes.
- Exact 48-counter relay cycle `[2,1,5,7,6,7,5,2,6,0,4,3]`, source pit 5, is rejected atomically.
- Terminal state no longer fabricates a new active round and retains final result/refill evidence.

## 9. Other required QA dimensions

| Dimension | Final executed result |
|---|---|
| Unit testing | **PASS** — 96/96 |
| Integration testing | **PASS** — 36/36 |
| End-to-end testing | **PASS** — 17/17 in actual Chromium against the production build |
| Invalid moves | **PASS** — opponent, empty, wrong direction/phase, invalid/non-finite index, unowned hole, owned weg, illegal pass, and disabled browser controls |
| Boundary conditions | **PASS** — exact four/five, wraparound, empty weg, 0/48 and 48/0 stores, all remainder splits, repetition/cycle safeguards, terminal refill |
| Scoring accuracy | **PASS** — modern capture recipients/exhaustion/draw, Pankhurst stores and territory, one-counter event/tally/message agreement |
| Winning/losing/draw | **PASS** — complete modern Player 2 win 12–36, modern draw, complete Pankhurst Player 2 win 0–12, both pure territorial winner directions |
| Turn management | **PASS** — ordinary alternation, configured opener, ordinary and empty-weg extra sow, mandatory pass/re-entry, alternating round openers |
| Restart/replay | **PASS** — profile restart, result replay, repeated restart idempotence, shell restart/change-profile isolation |
| Rapid/repeated interaction | **PASS** — browser double activation applies one turn; three repeated restarts produce identical clean setup |
| Randomized game states | **PASS** — 25 seeded modern games and 20 seeded Pankhurst matches finished within bounds with conservation and valid results; Pankhurst whole-position repetition observed without an invented winner |
| Mobile responsiveness | **PASS** — 320 px and 375 px Chromium viewports; no horizontal overflow, all pits within viewport, targets at least 24 px wide/44 px high, sowing usable |
| Browser console | **PASS** — no `pageerror` or error-level `console` messages in the 17 E2E tests |
| Accessibility | **PASS** for executed automated checks — native radio arrow selection, Enter/Space opening and sowing, focus, pit accessible names/count/owner/weg, live status, source-link semantics, mobile skip-link |
| Registry/lazy route | **PASS** — one playable registry entry, two profiles, three HTTPS sources, lazy module load, catalog-to-game routing |
| Existing regression suites | **PASS** — home/catalog, research filters/dossiers, all 28 dossier routes, pending/blocked/not-found routes, mobile navigation, shared components, and all pre-existing Gebeta tests |
| Lint/typecheck/build | **PASS** — all required commands completed successfully |

Accessibility coverage is limited to the executed semantic, keyboard, focus, live-region, link, and responsive checks. This is not a manual screen-reader audit, full WCAG/contrast certification, or Firefox/WebKit certification; the configured browser project is Chromium. These limitations did not block any original acceptance criterion or required configured test.

## 10. Defects and release recommendation

- **Open defects:** none found in the completed cycle-2 scope.
- **Failed tests:** none.
- **Blocked required tests:** none.
- **Recommended fixes outstanding:** none for GEB-QA-01, GEB-QA-02, or GEB-QA-03.

**Release recommendation: PASS.** Gebeta may be marked complete against the original research acceptance criteria and the required QA scope. The three cycle-1 defects are closed by source, rendered behavior, retained regressions, new independent tests, and a complete green regression/build run.
