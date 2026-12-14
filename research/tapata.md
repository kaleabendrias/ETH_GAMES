# Tapata

- **Game ID:** `tapata`
- **Category:** mancala / count-and-sow
- **Evidence strength:** moderate (detailed single-source ruleset derived from Pankhurst)
- **Research pass:** 1
- **Last updated:** 2026-12-13

## 1. Names

| Name | Form | Notes |
|---|---|---|
| Tapata | Latin | Name used by Edgepedia and the Digital Ludeme Project |
| Tagéga | Latin | Alternative name recorded for the same Konso game |
| Tagega | Latin | Spelling also used for a Konso solitaire, creating a naming conflict |

## 2. Region and cultural background

Tapata is played by the Konso people of south-western Ethiopia. Edgepedia records that it is most often played in areas set aside for large gatherings of adult men, with boys and adolescents playing there more rarely. Konso towns are densely settled, stone-walled hilltop settlements with assembly spaces (**mora**) that serve as political, judicial and social centres; board games belong to this public adult world.

The rules were documented by Richard Pankhurst in his 1971 survey (*Ethiopia Observer* 14(3):154–206) and are summarised by Edgepedia with a citation to page 187. The Digital Ludeme Project catalogues the game as DLP.Games.339.1.

## 3. Sources and what they support

| URL | Source | Supports |
|---|---|---|
| https://www.edgepedia.org/tapata | Edgepedia, "Tapata" | Full rules: 2×12 board, alternating opening, first-move restriction, sowing redirection, continuation, capture, five-win convention; cites Pankhurst 1971:187 |
| https://www.africabib.org/rec.php?RID=P00045254 | AfricaBib, Pankhurst 1971 | Bibliographic anchor for the original documentation |
| https://en.wikipedia.org/wiki/Latho | Wikipedia, "Latho" (see also) | Lists "Tagega" as a Konso solitaire, documenting the naming conflict |

## 4. Players, equipment and setup

- **Players:** 2.
- **Equipment:** a board of two rows of twelve pits; counters (seeds, pebbles or similar). The board may be carved, drawn or dug.
- **Setup:** an alternating pattern of one empty pit followed by two pits with three counters each, starting from the leftmost pit closest to a player and proceeding anti-clockwise. For a twelve-pit row this gives four empty pits and eight pits of three, i.e. **24 counters per row and 48 in total**.

## 5. Documented rules

The following is the Edgepedia summary of Pankhurst's record. Wording in quotation marks follows the source closely.

### 5.1 First move

Each player's first move must be made from an occupied pit in the **right half** of their row.

### 5.2 Sowing

- Sowing proceeds **anti-clockwise**.
- "When the last counter would drop into a pit in the sowing player's own row, that counter goes instead into the opponent's first pit."
- Once play has begun, a player may sow from any pit in their own row, subject to the restriction below.

### 5.3 Continuation and capture

The source describes four outcomes for the last counter:

1. **Last counter in an occupied opponent pit:** that pit's counters are gathered up and sowing continues.
2. **Optional own-side continuation:** on such an occasion the player may instead place the last counter into an occupied pit on their own side, gather those counters, and continue sowing.
3. **Last counter in a vacant own pit:** all counters in the directly opposite opponent pit are captured.
4. **Last counter in an empty opponent pit:** the turn ends.

The same passage also states that a move may be made from any own pit "as long as the last counter sown would not land in a pit there that already holds counters". This appears to constrain which moves are legal, but it interacts awkwardly with outcome 2 above. The ambiguity is flagged in section 11.

### 5.4 End and match convention

- The player who captures all of the opponent's counters wins the game.
- Players typically play to achieve **five consecutive wins**, which functions as a match convention rather than a single-game rule.

## 6. Valid and invalid actions

**Valid**

- Sowing anti-clockwise from an own occupied pit.
- Redirecting a final counter from one's own row into the opponent's first pit.
- Continuing sowing from an occupied opponent pit.
- Using the optional own-side continuation when the source's condition is met.
- Capturing the opposite pit when the last counter lands in a vacant own pit.

**Invalid**

- Sowing clockwise.
- Sowing from an opponent's pit.
- Making a first move from the left half of one's row.
- Ending a turn in an occupied pit without applying a continuation rule.
- Capturing when the last counter lands in an empty opponent pit.
- Claiming a match win on a single game when the five-consecutive-win convention is in use.

## 7. Scoring and winning

Tapata is not a point-counting game in the recorded version. The score is territorial: a game is won by capturing all opponent counters, and a match is typically won by five consecutive game wins. There is no documented draw rule.

## 8. Regional variations and related games

- **Lamlameta (Konso):** 2×12 with two seeds per pit and a skip-two rule. Similar equipment, different rules; see `lamlameta.md`.
- **Tagega solitaire:** Wikipedia lists a Konso solitaire called Tagega, while Edgepedia uses Tagéga for this two-player game. The two may be distinct games sharing a name, or a recording error. Unresolved.
- **Other Konso board games:** not documented in the sources consulted.
- **Gabata family:** Tapata belongs to the wider Ethiopian mancala family but is not a regional variant of the standard 2×6 game.

## 9. Digital adaptation strategy

> This section is a design proposal, not a traditional rule.

The distinctive mechanic is the **final-counter redirection**: a sowing that would end in the player's own row bounces the last counter into the opponent's first pit. This should be implemented as an explicit rule in the sowing path, with a visible animation, because players will otherwise think it is a bug.

The optional own-side continuation and the move-legality restriction need a documented interpretation before coding. Recommended approach: implement the four outcomes in section 5.3 literally, disable the ambiguous "may not end in an occupied own pit" restriction by default, and expose it as a rules toggle labelled "disputed restriction". Provide a move preview and a match scoreboard counting consecutive wins toward five.

## 10. Acceptance criteria

- [ ] Given a new game, when it starts, then the board shows the alternating empty/three layout with 48 counters in total.
- [ ] Given the first move, when a player selects a pit in the left half of their row, then the move is rejected.
- [ ] Given a sowing whose last counter would land in the player's own row, when the sowing resolves, then that counter is placed in the opponent's first pit instead.
- [ ] Given a last counter landing in an occupied opponent pit, when the turn continues, then that pit is emptied and sowing continues from it.
- [ ] Given a last counter landing in a vacant own pit with counters opposite, when the turn ends, then the opposite pit is captured.
- [ ] Given a last counter landing in an empty opponent pit, when the turn ends, then no capture occurs.
- [ ] Given a player wins a game, when the match scoreboard updates, then consecutive wins are counted and a match is awarded at five.
- [ ] Given the rules screen, when opened, then the disputed move-legality restriction is labelled as disputed.

## 11. Unverified, disputed or missing information

- The rules are known through Edgepedia's summary of Pankhurst, not through direct reading of the 1971 article.
- The interaction between the final-counter redirection and the "may not end in an occupied own pit" restriction is unclear.
- The optional own-side continuation is described in a single sentence and its exact trigger needs verification.
- Whether the opening layout is fixed or negotiated is not stated.
- The five-consecutive-win convention is described as typical, not universal.
- The relationship between Tapata and Lamlameta, and between Tagéga (two-player) and Tagega (solitaire), is unresolved.
