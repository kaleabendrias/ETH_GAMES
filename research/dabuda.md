# Dabuda

- **Game ID:** `dabuda`
- **Category:** mancala / count-and-sow
- **Evidence strength:** moderate (detailed single-source ruleset derived from Pankhurst)
- **Research pass:** 1
- **Last updated:** 2026-12-13

## 1. Names

| Name | Form | Notes |
|---|---|---|
| Dabuda | Latin | Standard name in the Digital Ludeme Project and Edgepedia |
| Dabuda (Afar) | English | Regional label used to distinguish the Afar ruleset |

## 2. Region and cultural background

Dabuda is an Afar mancala game, recorded from men in **Asaita** (Afar Region, Ethiopia), **Jibuti** (Djibouti) and **Thio** (Djibouti). The Afar are a pastoralist and trading people of the Horn of Africa, and board games are part of leisure in towns and at gatherings. The game belongs to the count-and-sow family and uses an **opposite-capture** rule, where a sowing ending in one's own empty hole captures the contents of the opponent's opposite hole.

Two rulesets are recorded: an **Afar** ruleset, in which play begins from one of the four rightmost holes, and a **Damohoita** ruleset, in which play begins from the rightmost hole only. This entry treats the Afar ruleset as primary and notes the Damohoita variation.

## 3. Sources and what they support

| URL | Source | Supports |
|---|---|---|
| https://www.edgepedia.org/dabuda | Edgepedia, "Dabuda" | Full rules: 2×10 board, four-counter start, four-rightmost-holes opening, anti-clockwise multi-lap sowing, opposite capture, end and count-four scoring; Afar and Damohoita rulesets; cites Pankhurst 1971 |
| https://www.africabib.org/rec.php?RID=P00045254 | AfricaBib, Pankhurst 1971 | Bibliographic anchor for the original record |
| https://doi.org/10.1080/00672708209511298 | Pankhurst 1982, *Azania* 17:27–42 | Regional comparison of board sizes and capture rules |

## 4. Players, equipment and setup

- **Players:** 2.
- **Equipment:** a board of two rows of **ten** holes; four counters per hole at the start, i.e. **40 counters per row and 80 in total**. Counters are pebbles, seeds or similar.
- **Setup:** four counters in every hole.

## 5. Documented rules

1. Each player owns the row nearest them.
2. On a turn, the player picks up the counters from one of the **rightmost four holes** in their own row (Afar ruleset) and sows them one by one **anti-clockwise**.
3. When the final counter lands in an occupied hole, those counters are picked up and sowing continues. This is a multi-lap sowing style: a turn can pass through several holes and, in principle, several circuits.
4. **Capture:** if the final counter lands in an **empty hole in the player's own row**, the player captures the contents of the opponent's hole directly opposite, together with the final counter.
   - If the opposite hole is empty, nothing is captured.
   - If the final counter lands in an empty hole in the **opponent's** row, the turn simply ends with no capture.
5. After the first move, a player may sow from any hole on their side of the board, so long as the sowing either enters the opponent's row or ends in an empty hole on their own side.

### 5.1 End and scoring

- Play continues until one player cannot move because all their holes are empty.
- The opponent then captures all counters remaining on the board.
- Each player counts their captured counters **four by four** into their holes.
- The player with the most counters wins.

## 6. Valid and invalid actions

**Valid**

- Sowing anti-clockwise from an allowed starting hole.
- Continuing sowing from an occupied hole.
- Capturing the opposite hole when the final counter lands in an own empty hole.
- Choosing any own hole after the first move, subject to the entry/empty-end restriction.

**Invalid**

- Sowing clockwise.
- Sowing from an opponent's hole.
- Starting from a hole outside the permitted rightmost set on the first move.
- Capturing when the final counter lands in an empty opponent hole.
- Capturing when the opposite hole is empty.
- Continuing a turn after the final counter lands in an empty hole.

## 7. Scoring and winning

| Ruleset | First move | Win condition |
|---|---|---|
| Afar | From one of the four rightmost holes | Most captured counters after the opponent is exhausted |
| Damohoita | From the rightmost hole only | Most captured counters after the opponent is exhausted |

Counting is done in fours, which reflects the four-counter setup and makes the final tally easy to check by filling holes. There is no documented multi-round match structure; the game appears to be a single board resolved by exhaustion.

## 8. Regional variations and related games

- **Afar vs. Damohoita:** the only documented difference is the first-move restriction (four rightmost holes vs. rightmost hole). Whether other differences exist is not stated.
- **Leyla (Jigjiga):** 2×6 with hole capture; see `leyla.md`.
- **Tapata and Lamlameta (Konso):** 2×12 games with different capture logic; see the separate entries.
- **Bosh (Somali/Darod):** 2×5 with Indian-style laps, recorded by Marin in 1931. It is a related Horn game, not an Ethiopian variant, and is outside this catalogue's scope.

## 9. Digital adaptation strategy

> This section is a design proposal, not a traditional rule.

The 2×10 board and opposite capture are straightforward to implement; the main design work is communicating the "enter the opponent's row or end in an own empty hole" restriction on later moves. A move preview that highlights legal starting holes and the projected sowing path is recommended.

The scoring screen should literally count captured counters in groups of four, matching the traditional checking method. Include both Afar and Damohoita presets, name the recorded localities (Asaita, Jibuti, Thio), and avoid implying a single pan-Afar code.

## 10. Acceptance criteria

- [ ] Given a new game, when it starts, then each of the 20 holes contains exactly 4 counters and the total is 80.
- [ ] Given the Afar preset, when a player attempts a first move from the fifth hole from the right, then the move is rejected.
- [ ] Given the Damohoita preset, when a player attempts a first move from any hole other than the rightmost, then the move is rejected.
- [ ] Given a sowing that ends in an own empty hole with counters opposite, when the turn resolves, then the opposite hole's contents and the final counter are captured.
- [ ] Given a sowing that ends in an own empty hole with an empty opposite hole, when the turn resolves, then no counters are captured.
- [ ] Given a sowing that ends in an empty opponent hole, when the turn resolves, then the turn ends without capture.
- [ ] Given the opponent has no counters, when the endgame check runs, then the remaining counters are awarded and counted in fours.
- [ ] Given the game info screen, when opened, then both presets and the recorded localities are named.

## 11. Unverified, disputed or missing information

- The rules are known through Edgepedia's summary of Pankhurst, not through direct reading of the 1971 article.
- The precise scope of the "may sow from any hole after the first move" rule needs verification; the source's wording is compressed.
- No information was found on the number of rounds, betting, or the social setting of play.
- The relationship between the Afar and Damohoita rulesets beyond the first-move restriction is unknown.
- Whether women play Dabuda is not documented in the sources consulted.
