# Ethiopian Traditional Games — Pass 2 Research Summary

- **Prepared:** 2026-12-13
- **Scope:** Resume the interrupted pass-1 catalogue; complete missing dossiers; expand regional and local-language discovery; deduplicate candidates; classify evidence and playability.
- **Artifacts:** `research/*.md`, `research/_catalog-pass1.json`, `research/_catalog-pass2.json`, this summary.
- **Constraint:** Research only. No application code was written or modified; `progress/backlog.json` was not edited.

## 1. What this pass produced

- **28 game entries** in the combined catalogue: **19** in `_catalog-pass1.json` and **9 new candidates** in `_catalog-pass2.json`.
- **28 dossiers**, one per entry, each using the required 11-section structure.
- **6 verification-update groups** in `_catalog-pass2.json` covering Shax, Sagno Maksegno, Tigel, Qarsa, Kebeto and Korbo.
- **Confirmed corrections applied to pass 1:**
  - Shax: **12 pieces per player**, not 9; all 24 points are filled.
  - Sagno Maksegno: **ሰኞ ማክሰኞ**, not ሳኞ.
  - Sagno Maksegno: the seven-day EJW profile has **no house buying and no fixed end**; the ORIGINS/allaboutethio house-buying profile is a separate documented variant.
  - Tigel: pass 1's “no authoritative description” is obsolete; a detailed 2012 Addis Ababa festival account supplies grips, targets, scoring, rounds and fouls.
  - Qarsa: the equation **qarsa = qillee = kollee** is not proven; the catalogue now distinguishes the allaboutethio qarsa/genna name from the BBC-documented qillee game.
  - Kebeto: player count is **4 or more** in allaboutethio and **5 or more** in Dinq; the conflict is recorded rather than resolved silently.
  - Korbo: pass 1's “moderate” evidence and apparent playability were downgraded to **weak / NOT PLAYABLE**; the unverified “Korboo” spelling was removed.

### 1.1 Count discrepancy in the pass-1 record

`progress/backlog.json` records a pass-1 candidate count of **20**, but `_catalog-pass1.json` contains **19** entries and there are **19** matching pass-1/Part A dossiers. The missing twentieth candidate is not present in the research directory. The count in the backlog appears to be a miscount or a lost candidate. This pass did not invent a replacement to make the number fit.

## 2. Method and access limits

Research used:

- English-language searches for game names, categories and regional variants.
- Local-language names where they could be identified: Amharic, Tigrinya, Afaan Oromoo, Somali, Afar, Konso, Anuak, Mursi/Suri.
- Academic bibliographic records (AfricaBib, Crossref, OpenAlex), encyclopaedia entries, museum/education resources, Ethiopian news archives, BBC language services, community heritage sites, and archived first-hand accounts.
- PDF extraction with `pdftotext` for sources that could not be read in the browser.
- Direct comparison of sources rather than reliance on a single listicle.

Access was materially limited:

- The `websearch` tool returned “No search results found” for all queries.
- Bing results were dominated by unrelated meanings (AWO, Łeba, Suzi Quatro, Lake Arenguade).
- DuckDuckGo, Mojeek and Brave returned bot/CAPTCHA pages.
- Google Books API returned HTTP 429; OpenAlex returned 503; Semantic Scholar returned 429; Crossref was intermittent.
- `webfetch` could not parse PDFs; PDFs were downloaded and converted manually.
- The original Pankhurst 1971 article was not read directly. Anywoli, Latho, Lamlameta, Tapata, Leyla and Dabuda therefore depend on secondary summaries or bibliographic records, with the original citation recorded.
- The reported 2008 Tigel manual was not obtained.

These limits are stated in the relevant dossiers, not hidden.

## 3. Coverage matrix

Status meanings:

- **Playable:** enough documented rules to implement the core loop without inventing it.
- **Playable (caveat):** playable, but a named rule, variant or reconstruction must be displayed.
- **Partial:** the core loop is documented, but scoring, end condition or identity has a material gap.
- **Blocked:** not enough evidence, or cultural/safety reasons prevent a game reconstruction.
- **Non-game:** a custom, dance or play practice rather than a competitive game.

| ID | Name | Category | Main region / community | Evidence | Status |
|---|---|---|---|---|---|
| `gebeta` | Gebeta | mancala | Ethiopian highlands; Amhara, Tigray, Oromia, Addis Ababa | strong | Playable (two profiles) |
| `senterej` | Senterej | chess variant | historic highland courts | strong | Playable (reconstructed) |
| `genna` | Genna | field ball / folk hockey | Amhara, Shewa, highlands; Christmas season | strong | Playable (traditional + exhibition) |
| `gugs` | Gugs | equestrian / mock cavalry | Awi, Gojjam, Oromia, Addis Ababa | strong for context | Partial (no codified code) |
| `lamlameta` | Lamlameta | mancala | Konso, South Ethiopia | moderate | Playable |
| `tapata` | Tapata | mancala | Konso, South Ethiopia | moderate | Playable |
| `leyla` | Leyla / Wegi | mancala | Somali Region near Jigjiga | moderate | Playable |
| `dabuda` | Dabuda | mancala | Afar (Asaita), Djibouti | moderate | Playable |
| `shax` | Shax | morris | Somali Region, Somalia, Djibouti, diaspora | strong for core | Playable (variant disagreement) |
| `latho` | Latho | solitaire / memory | Dorzé, Gamo Zone | moderate | Playable |
| `qarsa` | Qarsa / Qillee | field ball / folk hockey | Oromia (Kuyyu for qillee) | moderate for qillee; weak for qarsa identity | Partial |
| `korbo` | Korbo | target throwing | Oromia | weak | Blocked |
| `akukulu` | Akukulu | hide-and-seek | Amharic-speaking areas | moderate | Playable |
| `kebeto` | Kebeto | circle chase | Amharic-speaking areas | moderate | Partial (end/scoring gap) |
| `sagno-maksegno` | Sagno Maksegno | hopscotch | Amharic-speaking areas; school playgrounds | moderate | Playable (two profiles) |
| `kelebosh` | Kelebosh | jackstones | Amharic-speaking areas | moderate | Playable (five-stone; seven-stone undocumented) |
| `marbles-ethiopia` | Ethiopian circle marble game | marbles | Debre Zeit / Bishoftu; towns | weak | Partial (one local source; Keste missing) |
| `tigel` | Tigel | wrestling | Amhara; highlands; Addis festival variant | moderate | Playable (festival variant) |
| `awers` | Awérs | dance / courtship | Tigray | weak | Non-game / blocked |
| `anywoli` | Anywoli | mancala | Gambela Anuak; Ethiopia–South Sudan border | moderate | Playable (declared reconstruction) |
| `donga` | Donga / Saginé | stick fighting / ceremonial duelling | South Omo (Mursi, Suri) | moderate for bout; weak for contest | Blocked |
| `gheero` | Gheero | marbles | Harar | weak | Blocked |
| `demo-pepsi` | Demo / Pepsi | team chase / collection | Addis Ababa; urban Ethiopia | weak | Blocked |
| `awo-ayidelem` | Awo Aydelem | verbal party game | Ethiopia (region not documented) | weak | Blocked |
| `leba-ena-police` | Leba ena Police | role-play / chase | Addis Ababa school context | weak | Blocked |
| `suzi` | Suzi | rope game | Addis Ababa (reported) | weak | Blocked |
| `teter` | Teter | tile game | Addis Ababa (Saris / National Theatre area) | weak | Blocked |
| `arenguade` | Arenguade | singing game | Addis Ababa (reported) | very weak | Blocked |

### 3.1 Counts by category

| Category | Count | Entries |
|---|---:|---|
| Mancala / count-and-sow | 6 | gebeta, lamlameta, tapata, leyla, dabuda, anywoli |
| Abstract strategy | 2 | senterej, shax |
| Field ball / folk hockey | 2 | genna, qarsa |
| Combat / wrestling | 2 | tigel, donga |
| Marbles | 2 | marbles-ethiopia, gheero |
| Chase / role-play | 3 | kebeto, leba-ena-police, demo-pepsi |
| Children's dexterity | 4 | kelebosh, sagno-maksegno, teter, suzi |
| Verbal / singing | 2 | awo-ayidelem, arenguade |
| Other | 5 | gugs (equestrian), latho (memory), korbo (throwing), akukulu (hide-and-seek), awers (dance) |

### 3.2 Regional coverage

| Region / community | Entries |
|---|---|
| Nationwide / Amharic-speaking | gebeta, genna, akukulu, kebeto, sagno-maksegno, kelebosh, marbles-ethiopia, tigel, awo-ayidelem, leba-ena-police, suzi, teter, arenguade |
| Amhara / Tigray highlands | genna, gugs, tigel, awers |
| Oromia | qarsa/qillee, korbo, gugs (Oromo) |
| Somali-inhabited areas | shax, leyla |
| Afar | dabuda |
| Konso / South Ethiopia | lamlameta, tapata |
| Dorzé / Gamo | latho |
| Gambela / Anuak | anywoli |
| South Omo / Mursi–Suri | donga |
| Harar | gheero |
| Addis Ababa | demo-pepsi, awo-ayidelem, leba-ena-police, suzi, teter, arenguade, marbles-ethiopia, tigel (festival), genna (exhibition) |

### 3.3 Language coverage

- **Amharic:** gebeta, genna, akukulu, kebeto, sagno-maksegno, kelebosh, tigel, awers-adjacent, demo-pepsi, awo-ayidelem, leba-ena-police, suzi, teter, arenguade, marbles-ethiopia.
- **Tigrinya:** awers.
- **Afaan Oromoo:** qarsa/qillee, korbo, gugs (Oromo), gebeta.
- **Somali:** shax, leyla.
- **Afar:** dabuda.
- **Konso:** lamlameta, tapata.
- **Dorzé:** latho.
- **Anuak:** anywoli.
- **Mursi / Suri:** donga/saginé.
- **Harari:** gheero (language of play not documented).
- **Ge'ez / historical court vocabulary:** senterej has a historical literary dimension, but the language history of its piece names was not fully documented in the sources read.

## 4. Deduplicated catalogue

The combined catalogue has **28 distinct entries**. The following relationships were checked; none is merged silently.

### 4.1 Kept separate, with cross-reference

- **`lamlameta` and `tapata`** — both Konso two-row, twelve-pit mancala games. They are not duplicates: Tapata has an alternating opening, a final-counter redirection and a five-win match convention; Lamlameta has two seeds per pit and a capture of all two-seed pits. `tapata` carries `possibleDuplicateOf: "lamlameta"` as a caution, not as a merge.
- **`qarsa` and `genna`** — allaboutethio treats qarsa as another name for genna; the BBC documents qillee as a distinct Oromo game in Kuyyu. The catalogue keeps qarsa/qillee as a separate entry with Oromo terminology and records the identity as unproven. `qarsa` carries `possibleDuplicateOf: "genna"`.
- **`marbles-ethiopia` and `gheero`** — both are marble games, but Gheero is a Harar game known from a single promotional source; the Debre Zeit circle game has a different source and rules. They are not merged.
- **`akukulu`, `kebeto`, `leba-ena-police`, `demo-pepsi`** — all involve chasing or hiding, but their mechanics differ: wall-based hide-and-seek, circle belt chase, role-play with thief/judge/police/plaintiff, and two-team ball-and-cork collection. They are not variants of one game.
- **`sagno-maksegno`, `kelebosh`, `teter`, `suzi`** — hopscotch, jackstones, ceramic tiles and rope. Different equipment and genres; not merged.
- **`tigel` and `donga`** — wrestling and stick fighting are both combat sports, but they use different equipment, rules and cultural contexts. Not merged.
- **`anywoli`, `gebeta`, `lamlameta`, `tapata`, `leyla`, `dabuda`** — all mancala-family games, but with different boards, seed counts, sowing directions, captures and endings. Not merged.
- **`senterej` and `shax`** — both abstract strategy, but chess and morris are different game families.

### 4.2 Duplicate-name cautions

- **Shax / jar / jare / shah / shaxda** are names for the same Somali morris game in different regions and transliterations. The catalogue uses `shax` and lists the variants in the dossier. “Jar” also names a simpler children's game and an eight-piece version; those are not the same as standard Shax and are not separate catalogue entries.
- **Qarsa / qillee / kollee** are not proven synonyms. `kollee` and `kolle` were removed from the catalogue altNames because no source re-read in pass 2 confirmed them.
- **Tigel / tégél / tegil** are transliteration variants of the same Amharic term. They are not separate games.
- **Kebeto / Mehareben Yayachiw** are two names for the same circle game in Dinq; the catalogue keeps both.
- **Kelebosh / Kiliblibosh / Kilibosh / Handaie** are names for the same five-stone game; the seven-stone variant is named but not documented.
- **Sagno Maksegno / Segno Maksegno / Sagno Maksagno** are transliteration variants; the Amharic script is ሰኞ ማክሰኞ.
- **Gheero / Gherro** — “Gherro” appears only in an image filename on the Shega page; it is not an established alternative name.
- **Arenguade / Green** — “Green” is a translation, not a separate game. The name is also the Amharic colour word and the name of Lake Arenguade; neither is the game.

## 5. Evidence classification

### 5.1 Strong

Multiple independent sources, or a detailed primary account corroborated by at least one other source, with enough rules to implement the core.

- **Gebeta** — modern rules, Pankhurst-derived hole-capture rules, educational use and institutional recognition.
- **Senterej** — reconstructed rules from a dedicated rules source, Wikipedia and a cultural history source; historical practice still debated.
- **Genna** — encyclopaedia, museum, journalism and a modern exhibition ruleset; traditional rules were never fully codified.
- **Shax** — Davies' detailed 1988 account plus Wikipedia and Ways to Play; core rules strong, transition variant disputed.
- **Gugs** — strong cultural documentation, but no single codified competition code; therefore partial for playability.

### 5.2 Moderate

One detailed source, or several brief sources that agree on the core, with named gaps.

- Lamlameta, Tapata, Leyla, Dabuda — Pankhurst-derived summaries, with the original not read directly.
- Latho — a detailed Wikipedia summary citing Pankhurst; original not read directly.
- Qarsa/Qillee — BBC first-hand report with named players and a score; qarsa identity unproven.
- Akukulu — Dinq and ORIGINS agree on the call-and-response and wall-touch mechanic; one detailed account.
- Kebeto — Dinq and allaboutethio agree on the core; ending and scoring missing.
- Sagno Maksegno — EJW activity sheet plus ORIGINS/allaboutethio; two profiles do not fully reconcile.
- Kelebosh — EJW five-stone sequence; Dinq/allaboutethio confirm popularity and the odd-number stone count; seven-stone variant undocumented.
- Tigel — one detailed participant account plus encyclopaedic confirmation; the 2008 manual was not read.
- Anywoli — detailed Wikipedia summary citing Pankhurst; capture timing ambiguous; original not read.
- Donga/Saginé — detailed bout rules from Mursi Online and BBC; team scoring and overall contest structure missing.

### 5.3 Weak

A name, a genre, a one-line description, or a single promotional source; no complete rules.

- Korbo — one EAE summary, no independent rules account.
- Awers — one EAE summary attributed to Griaule 1935; a dance custom, not a competitive game.
- Marbles-ethiopia — one local Debre Zeit source; the Keste/arrow variant is named but not described.
- Gheero — one sponsored Shega article; no rules.
- Demo/Pepsi — three brief descriptions; no field, tagging, cork or scoring rules.
- Awo Aydelem — one short description plus a popularity list; no turn or end rules.
- Leba ena Police — roles and a premise; no procedure or win condition.
- Suzi — “a rope game”; no genre or rules.
- Teter — “played using ceramic tiles”; no mechanic.
- Arenguade — “a singing game”; no lyric, melody or action.

## 6. Playable set

These entries have enough documented rules to implement the core loop. Each dossier states the source profile and any reconstruction.

1. **Gebeta** — two selectable profiles: modern capture-fours and Pankhurst-style weg/hole capture. Do not blend them.
2. **Senterej** — reconstructed chess variant with werera, no castling/en passant, promotion to fers, bare-king draw.
3. **Genna** — traditional festive stick-and-ball game plus a separate modern exhibition profile (90×45 m, 60 minutes, penalties).
4. **Lamlameta** — 2×12, two seeds per pit, skip-two and two-seed capture.
5. **Tapata** — 2×12, alternating opening, final-counter redirection, five-win match.
6. **Leyla / Wegi** — 2×6, clockwise sowing, four-seed hole capture, captured-hole economy.
7. **Dabuda** — 2×10, four seeds, rightmost-hole opening, opposite capture.
8. **Shax** — 12 pieces, 24 points, delayed placement captures, blocked-player loss, no flying; transition variant selectable.
9. **Latho** — blindfolded 2×6 memory solitaire with a dealer; documented layout and declaration procedure.
10. **Akukulu** — wall-based hide-and-seek with call-and-response, safe touch and prisoner mechanic.
11. **Sagno Maksegno** — seven-day EJW profile and house-buying ORIGINS/allaboutethio profile, selectable and separate.
12. **Kelebosh** — five-stone sequence: singles, pairs, back-of-hand catch; turn ends on a drop.
13. **Tigel** — Addis Ababa 2012 festival variant: shoulder contact, upper-body attacks, leg trips, 1/2-point falls, 3×3-minute rounds, five fouls = DQ, towel.
14. **Anywoli** — 2×12, four seeds, exact-four capture, eight-seed endgame; capture timing is a declared reconstruction.

## 7. Partial set

These entries have a documented core but a material gap. They should be implemented only with a visible limitation, or held until the gap is closed.

- **Gugs** — rich cultural descriptions and regional variants, but no single codified ruleset for grips, falls, scoring or team structure. A digital version would have to choose a regional reconstruction and label it.
- **Qarsa / Qillee** — the BBC qillee account supports a two-team stick-and-ball game with goals, but the qarsa/qillee identity is unproven, and the account is journalism rather than a rulebook. Use the qillee profile with a naming disclaimer.
- **Kebeto** — the circle/chase loop is clear, but the sources do not document how a winner is determined or how the game ends. Implement the loop only if the missing end condition is supplied by a community source or clearly labelled as an adaptation.
- **Marbles-ethiopia** — the Debre Zeit circle knock-out game has a documented loop, but only one local source; the Keste/arrow variant is named and undescribed. Prototype only with a “single-source” warning.

## 8. Blocked set

These entries are **not playable** as traditional reconstructions. Each dossier lists exactly what is missing.

- **Korbo** — one EAE summary; no independent confirmation of the throwing distance, target size, round structure or carrying penalty.
- **Awers** — a Tigrayan dance/courtship custom, not a competitive game; one EAE summary attributed to Griaule 1935.
- **Donga / Saginé** — detailed bout rules exist, but the overall contest scoring is undocumented, and the ritual violence makes a game adaptation culturally and ethically unsafe without community leadership.
- **Gheero** — one sponsored promotional article; no rules.
- **Demo / Pepsi** — a two-team chase/collect premise; no field, ball use, tagging, cork layout, scoring or win condition.
- **Awo Aydelem** — one short description; no turn structure, consequence of saying “yes”, end condition or tie rule.
- **Leba ena Police** — roles and a premise; no objectives, arrest/trial procedure, end condition or winner.
- **Suzi** — “a rope game”; the rope genre itself is unknown.
- **Teter** — “played using ceramic tiles”; the mechanic is unknown.
- **Arenguade** — “a singing game”; no lyric, melody, action or rule.

## 9. Source quality and disputed points

### 9.1 Single-source or promotional entries

- **Gheero** — Shega “Partner Content”, sponsored; the game description is a metaphor for a technology company.
- **Korbo** — EAE summary via Sewasew; no independent rules account.
- **Awers** — EAE summary attributed to Griaule 1935; original not read.
- **Marbles-ethiopia** — one local website; no second independent rules source.
- **Awo Aydelem** — one descriptive listicle plus a popularity list.
- **Suzi, Teter, Arenguade** — one-line descriptions plus a popularity list.

### 9.2 Known disagreements

- **Shax transition:** Davies says the player who formed the first mill removes a piece and moves first; if no mill was formed, the second placement player moves first and does not remove a piece. Ways to Play says the second player removes a piece. The dossier defaults to Davies and makes the Ways to Play version selectable.
- **Sagno Maksegno:** the EJW seven-day board has no buying and no fixed end; the ORIGINS/allaboutethio house-buying grid has a fixed end. They may be different recordings of one game or two variants. The catalogue does not blend them.
- **Tigel:** the 2012 Addis Ababa festival account is one tournament variant. The EAE records many regional variants; the reported 2008 manual was not read. Do not present the festival rules as a national code.
- **Qarsa/Qillee:** allaboutethio equates qarsa with genna; the BBC documents qillee in Kuyyu. The names are not proven synonyms.
- **Donga/Saginé:** Mursi *donga* and Suri *saginé* are related but not exact synonyms. The “pick of the girls” claim is a popular myth; Mursi Online corrects it with the *dole juge* (“girl mothers”) prohibition.
- **Anywoli capture timing:** the source says captures occur whenever a hole holds four, but also says sowing ends at a capture. The dossier declares a mid-sow continuation reconstruction and labels it.
- **Senterej:** the rules are a reconstruction of a historical game; living practice is rare. The werera opening and promotion rules are source-based but not a living codified sport.
- **Genna:** traditional rules were never fully codified; the 90×45 m, 60-minute, penalty-shootout format is modern exhibition practice, not ancient tradition.
- **Gebeta:** modern capture-fours and Pankhurst's weg/hole-capture account are different profiles. The catalogue does not present one as universal.

### 9.3 Bibliographic gaps

- Pankhurst 1971, “Gabata and Related Board Games of Ethiopia and the Horn of Africa”, *Ethiopia Observer* 14(3), pp. 154–206, was not read directly. AfricaBib records the citation; Wikipedia and Edgepedia summaries supply the rules used here.
- Pankhurst 1982, *Azania* 17:27–42, was not read directly.
- Abbink 1999 and Turton 2002 on Surma/Mursi duelling were not read directly; Mursi Online summarises them.
- The 2008 “Revised Manual for Techniques and Rules of Traditional Sport Games” (Cultural Sports Federation) was not obtained.
- The 1935 Griaule source behind the Awers entry was not read.

## 10. Unresolved questions

1. **How many pass-1 candidates were intended?** The backlog says 20; the file and dossiers contain 19. Is there a lost candidate or a miscount?
2. **What is the original Pankhurst text for Anywoli, Latho, Lamlameta, Tapata, Leyla and Dabuda?** The secondary summaries may compress or misstate capture timing, opening restrictions or end conditions.
3. **Is qarsa the same game as qillee?** The names, languages and regions overlap, but no source proves identity.
4. **Which Sagno Maksegno profile is primary?** The EJW seven-day board and the ORIGINS/allaboutethio house-buying grid may be different games.
5. **What are the full Tigel regional rules?** The 2008 manual and regional variants are the next step.
6. **How is a Donga/Saginé contest scored as a team event?** The bout rules are detailed; the overall contest structure is not.
7. **What are the rules of Gheero?** A single sponsored article is not enough.
8. **What are the rules of Demo/Pepsi, Awo Aydelem, Leba ena Police, Suzi, Teter and Arenguade?** Each dossier lists the specific missing elements. These require field research with named community contributors.
9. **What is the seven-stone Kelebosh sequence?** The five-stone sequence is documented; the seven-stone variant is named but not described.
10. **What is the Keste/arrow marble variant?** It is named by the Debre Zeit source but not described.
11. **What are the traditional rules of Genna?** The modern exhibition format is documented; the older village game was not codified.
12. **How much of Senterej is living practice versus reconstruction?** The rules are coherent but historically reconstructed.
13. **What are the regional Gugs competition rules?** The cultural descriptions are strong; the scoring and team structure are not.

## 11. Scope-exhaustion statement

Discovery was pursued through English and local-language names, regional and community sources, academic bibliographic records, museum and education resources, archived journalism and first-hand accounts. For each of the 28 entries, the dossier records the sources found, the rules they support, and the specific gaps.

Within the accessible source set, no further independent rulesets were found for the blocked entries, and no additional named Ethiopian traditional game with a verifiable ruleset was found beyond the 28 catalogued entries. The search was materially limited by the tool and access failures listed in section 2. I therefore consider the **assigned pass-2 discovery scope exhausted for the accessible source set**. This is not a claim that Ethiopian traditional game culture has been exhausted; it is a claim that the remaining gaps require field research, offline archives, or community contributions rather than more of the same web search.

The next research pass should prioritise:

1. Obtaining Pankhurst 1971 and 1982 directly.
2. Obtaining the 2008 Tigel manual.
3. Field interviews with players of the blocked children's games, especially in Addis Ababa, Harar and Oromia.
4. A community review of the qarsa/qillee naming question.
5. A safety and cultural-protocol review before any Donga/Saginé treatment.

## 12. Artifact index

### Catalogues

- `research/_catalog-pass1.json` — 19 pass-1 entries; corrected for Shax, Sagno Maksegno, Tigel, Qarsa, Kebeto and Korbo.
- `research/_catalog-pass2.json` — 9 new candidates plus 6 verification-update groups.

### Dossiers (28)

`gebeta.md`, `senterej.md`, `genna.md`, `gugs.md`, `lamlameta.md`, `tapata.md`, `leyla.md`, `dabuda.md`, `shax.md`, `latho.md`, `qarsa.md`, `korbo.md`, `akukulu.md`, `kebeto.md`, `sagno-maksegno.md`, `kelebosh.md`, `marbles-ethiopia.md`, `tigel.md`, `awers.md`, `anywoli.md`, `donga.md`, `gheero.md`, `demo-pepsi.md`, `awo-ayidelem.md`, `leba-ena-police.md`, `suzi.md`, `teter.md`, `arenguade.md`.

### This summary

- `research/_research-summary.md`
