# Anywoli

- **Game ID:** `anywoli`
- **Category:** mancala / count-and-sow
- **Evidence strength:** moderate (detailed single-source ruleset attributed to Pankhurst 1971; several ambiguities)
- **Research pass:** 2 (new candidate)
- **Last updated:** 2026-12-13

## 1. Names

| Name | Form | Notes |
|---|---|---|
| Anywoli | Latin | Standard name in the available literature |
| Anywoli | Anuak | The name is reported to mean “bringing to life” or “giving birth” |
| Oto / udi | Anuak | *Oto* (singular) and *udi* (plural) mean “house”; the name for a board hole |
| Nyibaré | Anuak | “Children (sons) of the board game”; the name for the seeds |
| Anuak mancala | English descriptive | Identifies the community; not a traditional name |

No alternative game name was found. The pass-1 catalogue did not contain Anywoli; it is a new candidate in pass 2.

## 2. Region and cultural background

Anywoli is a mancala game played by the **Anuak** people of **Gambela** in western Ethiopia, and in the **Akobo, Pochalla and Jokau** regions of South Sudan. The Anuak are a Nilotic people living along the Sobat and Akobo river systems; the game is part of a wider mancala culture that crosses the Ethiopia–South Sudan border.

The board is two rows of twelve holes. The holes are called *oto* (plural *udi*), “house”, and the seeds are *nyibaré*, “children (sons) of the board game”. The naming is culturally specific: seeds are not generic counters but the “children” of the board. A digital adaptation should preserve the terms in the glossary and avoid replacing them with “stones” in the primary interface.

The game is documented in Richard Pankhurst's 1971 survey of Gabata and related board games (p. 203). Pankhurst is the primary source behind the Wikipedia article. The game is similar to Ba-awa and Obridjie in West Africa, but it is a distinct Ethiopian/South Sudanese game and must not be implemented as a Ba-awa clone.

## 3. Sources and what they support

| URL | Source | Supports |
|---|---|---|
| https://en.wikipedia.org/wiki/Anywoli | Wikipedia, “Anywoli” | Anuak provenance; Gambela; Akobo/Pochalla/Jokau; 2×12 board; four seeds per hole; *oto/udi* and *nyibaré*; relay sowing counterclockwise; capture of any hole holding exactly four; owner scores except when the last seed creates the four; game ends at eight seeds; first player takes them; winner has most seeds; cites Pankhurst 1971 p. 203 |
| https://www.africabib.org/rec.php?RID=P00045254 | AfricaBib record of R. Pankhurst, “Gabata and Related Board Games of Ethiopia and the Horn of Africa” (1971) | Bibliographic anchor for the original description; *Ethiopia Observer* 14(3), pp. 154–206 |
| https://en.wikipedia.org/wiki/Ba-awa | Wikipedia, “Ba-awa” | A related West African mancala with four-seed captures and an eight-seed ending; useful only as a comparison. Its rules are **not** Anywoli rules and must not be substituted |

The rules are known through Wikipedia's summary of Pankhurst. The original article was not read directly. The game is detailed enough to implement with a declared interpretation, but the capture-timing and endgame wording need care.

## 4. Players, equipment and setup

- **Players:** 2. Each player owns one row.
- **Equipment:** a board of **two rows of twelve holes** (24 holes); **four seeds in every hole** at setup, i.e. **48 seeds per row and 96 in total**. Seeds are undifferentiated; the traditional term is *nyibaré*.
- **Setup:** four seeds in each of the 24 holes.

The board may be dug into the ground or made of wood. The sources do not describe board dimensions, seed materials, or whether the holes are called by separate names on each side.

## 5. Documented rules

1. **Ownership.** Each player owns the twelve holes nearest them.
2. **First move.** The sources do not specify who starts. The player who moves first at the beginning of the game has a special endgame right (see below), so the first player must be chosen by agreement or lot.
3. **Sowing.** On a turn, the player takes all the seeds from one of their own holes and **relay sows** them counterclockwise, one seed per hole.
4. **Relay sowing.** If the last seed falls into an occupied hole, the player picks up that hole's contents and continues sowing from there. A turn can therefore pass through many holes and several circuits.
5. **End of sowing.** The sowing ends when the last seed falls into an empty hole, or when a capture occurs.
6. **Capture.** A capture occurs whenever, during play, a hole holds **exactly four seeds**. Those four seeds are removed from the game and taken by the player who owns the hole.
7. **Mover's capture on the last seed.** If the last seed of a sowing is placed into a hole that already holds three seeds — thus making four — the mover takes those four seeds, regardless of who owns the hole. This also ends the mover's turn.
8. **End of game.** When only **eight seeds** remain on the board, the player who moved first at the beginning of the game captures them and the game ends.
9. **Winner.** The player who has captured the most seeds wins.

### 5.1 The capture-timing ambiguity

The source says both:

- “The sowing ends when the last seed falls in an empty hole or when a capture occurs.”
- “Capture occurs whenever, during play, a hole holds exactly four seeds.”

If every capture ended the sowing, a capture made before the last seed would leave the mover with unsown seeds in hand. The related West African game Ba-awa resolves this by allowing multiple captures during a sowing and ending the sowing only when the last seed creates a four. Anywoli's text does not state whether it follows that pattern.

**Declared interpretation for implementation:** a capture made before the last seed removes the four seeds and the sowing **continues** from the next hole; a capture made by the last seed removes the four seeds and **ends the turn**. This is the only interpretation that uses all the seeds and matches the special “last seed” sentence. It must be labelled as a reconstruction until the Pankhurst text is checked.

### 5.2 The eight-seed ending

The source says that when eight seeds remain, the player who moved first at the beginning of the game takes them and the game ends. This is unusual: it gives a fixed endgame bonus to the first player. It also means the game does not continue until one side is empty. A digital implementation must follow this, not the standard “play until one player cannot move” ending of many mancala games.

## 6. Valid and invalid actions

**Valid**

- Taking all seeds from one of one's own holes.
- Sowing one seed per hole counterclockwise.
- Relay sowing from an occupied hole.
- Capturing a hole that holds exactly four seeds.
- The mover capturing a four created by the last seed, regardless of hole ownership.
- Ending the game at eight seeds and awarding them to the first player.

**Invalid**

- Sowing clockwise.
- Sowing from an opponent's hole.
- Taking only part of a hole's contents.
- Capturing a hole with three or five seeds.
- Continuing to sow after the last seed falls into an empty hole.
- Playing past eight seeds instead of applying the endgame rule.
- Using the Ba-awa “control all pits” objective; Anywoli's objective is captured seeds.

## 7. Scoring and winning

| Item | Documented position |
|---|---|
| Score | Captured seeds |
| Capture unit | Exactly four seeds |
| End | Eight seeds remain on the board |
| Endgame award | The first player takes the remaining eight seeds |
| Winner | Player with the most captured seeds |

There is no point value per hole and no territorial ownership score beyond the capture of seeds. The first player's eight-seed bonus can swing a close game; the UI should show it explicitly.

## 8. Regional variations and related games

- **Gambela (Ethiopia):** the Anuak heartland.
- **Akobo, Pochalla and Jokau (South Sudan):** the cross-border distribution. The game is not confined to Ethiopia.
- **Ba-awa (Ghana):** a related four-seed capture game with a six-pit row and an eight-seed ending. It is similar but not the same; do not import its rules.
- **Obridjie / J'erin (Nigeria):** further related games mentioned in the Ba-awa article. Not documented here.
- **Leyla, Dabuda, Tapata, Lamlameta, Gebeta:** other Ethiopian/Horn mancala games. Anywoli is distinct in board size, capture rule and endgame.
- No regional variants of Anywoli itself were located.

## 9. Digital adaptation strategy

> **Design proposal — not a traditional rule.**

1. **2×12 board, 96 seeds.** Use a wide board that remains legible on mobile, or a scrollable/zoomed board with a minimap. Show the total seed count.
2. **Counterclockwise relay sowing.** Animate each seed drop. When the last seed lands in an occupied hole, pause and continue from that hole. Show the sowing trail.
3. **Capture rule.** A hole that reaches exactly four is captured. Implement the declared interpretation: mid-sow captures remove four and continue; last-seed captures remove four and end the turn. Put this in a “rules interpretation” note until the Pankhurst text is verified.
4. **Ownership matters.** A capture made by a mid-sow four goes to the hole's owner; a last-seed four goes to the mover. This is unusual and must be explained in the tutorial with a concrete example.
5. **Eight-seed endgame.** When the board reaches eight seeds, the first player takes them. Display a dedicated endgame modal: “Eight seeds remain; the first player takes them.” Do not continue play.
6. **First-player choice.** Since the sources do not say how the first player is chosen, offer a coin toss or alternating first player between games. The first-player advantage is real because of the eight-seed bonus.
7. **Terminology.** Use *oto/udi* for holes and *nyibaré* for seeds in the glossary. The main UI may use “hole” and “seed” for accessibility, with the Anuak terms available.
8. **AI.** A minimax or Monte Carlo AI must model the first-player endgame bonus and the owner/mover capture distinction. A generic mancala AI would misplay both.
9. **Cultural note.** Explain that Anywoli is an Anuak game of Gambela and the South Sudan border, that the seeds are called “children of the board”, and that the rules are a summary of Pankhurst 1971.

## 10. Acceptance criteria

- [ ] Given a new Anywoli game, when it starts, then the board has 24 holes and every hole contains exactly 4 seeds (96 total).
- [ ] Given a turn, when the player selects one of their own non-empty holes, then the seeds are sown counterclockwise one per hole.
- [ ] Given the last seed lands in an occupied hole, when the turn continues, then the player picks up that hole's seeds and continues sowing from the next hole.
- [ ] Given a hole reaches exactly four seeds during sowing before the last seed, when the capture resolves, then the four seeds go to the hole's owner and the sowing continues.
- [ ] Given the last seed creates a four, when the capture resolves, then the four seeds go to the mover regardless of ownership and the turn ends.
- [ ] Given the last seed falls into an empty hole, when the turn resolves, then the turn ends with no capture.
- [ ] Given the board has exactly eight seeds, when the endgame check runs, then the first player takes all eight and the game ends.
- [ ] Given the game ends, when the result screen appears, then the winner is the player with the most captured seeds, including the eight-seed award.
- [ ] Given the rules screen, when opened, then the capture-timing interpretation is labelled as a reconstruction pending verification of Pankhurst 1971.
- [ ] Given the game-info screen, when opened, then it names the Anuak, Gambela, Akobo, Pochalla and Jokau and does not describe Anywoli as Ba-awa.

## 11. Unverified, disputed or missing information

- The rules are known only through Wikipedia's summary of Pankhurst 1971 p. 203. The original article was not read.
- The capture-timing wording is ambiguous: “whenever a hole holds exactly four” versus “sowing ends when a capture occurs.” The implementation interpretation in §5.1 is a reconstruction.
- The source does not say who moves first. The first player has a significant endgame right, so this is not a trivial gap.
- The source does not describe what happens to the remaining seeds in hand if a mid-sow capture is treated as ending the turn. The chosen interpretation avoids this problem but needs confirmation.
- The eight-seed ending is unusual and may be a summary error or a specific Anywoli rule. It should be checked against Pankhurst before release.
- The source does not describe board dimensions, seed materials, or whether the board is carved or dug.
- The game's social setting, age and gender composition, betting, and seasonality are undocumented.
- The relationship between Anywoli and Ba-awa/Obridjie is described as similarity, not descent. Do not claim a historical direction of transmission.
- The Anuak names *oto/udi* and *nyibaré* are single-source; a speaker should confirm spelling and pronunciation.
- No regional variants within Gambela or South Sudan were found.
