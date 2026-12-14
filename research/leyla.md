# Leyla (Wegi)

- **Game ID:** `leyla`
- **Category:** mancala / count-and-sow
- **Evidence strength:** moderate (detailed single-source ruleset derived from Pankhurst)
- **Research pass:** 1
- **Last updated:** 2026-12-13

## 1. Names

| Name | Form | Notes |
|---|---|---|
| Leyla | Latin | Standard name in the Digital Ludeme Project and Edgepedia |
| Wegi | Latin | Alternative name recorded for the same game |
| Leyla (Wegi) | Latin | Combined form used by catalogues |

## 2. Region and cultural background

Leyla is played near Jigjiga in the Somali Region of eastern Ethiopia. Jigjiga is the capital of the Somali Region and a long-standing meeting point for Somali clans, traders and pastoralists; board games are part of the coffee-shop and household leisure culture there. The game belongs to the Horn of Africa mancala family and is unusual within it because capture is directed at **whole holes** rather than only at the counters inside them.

The rules were recorded by Richard Pankhurst in his 1971 survey and are catalogued by the Digital Ludeme Project as DLP.Games.348, with a machine-readable Ludii ruleset.

## 3. Sources and what they support

| URL | Source | Supports |
|---|---|---|
| https://www.edgepedia.org/leyla | Edgepedia, "Leyla" | Full rules: 2×6 board, clockwise sowing, four-counter hole capture, captured-hole restrictions, refill and loan rules, match end; cites Pankhurst 1971 |
| https://www.africabib.org/rec.php?RID=P00045254 | AfricaBib, Pankhurst 1971 | Bibliographic anchor for the original record |
| https://doi.org/10.1080/00672708209511298 | Pankhurst 1982, *Azania* 17:27–42 | Regional comparison of capture objectives, including hole capture |

## 4. Players, equipment and setup

- **Players:** 2.
- **Equipment:** a board of two rows of six holes; 48 counters (four per hole). As with other Horn games, the board may be carved, drawn or dug into the ground.
- **Setup:** four counters in each of the twelve holes.

## 5. Documented rules

1. Each player owns the row nearest them.
2. On a turn, the player lifts all counters from one of their own holes and sows them one at a time **clockwise** into successive holes.
3. If the final counter lands in an occupied hole, the player picks up that hole's contents and continues sowing.
4. If the final counter lands in an empty hole, the turn ends.
5. **Hole capture:** if the final counter lands in an occupied hole in the opponent's row and brings that hole to **exactly four counters**, the hole and the one opposite it are captured. The counters remain in place, but the holes are marked as captured.
6. Players may not sow from captured holes.
7. If a later sowing ends in an opponent's captured hole, the player captures one counter from that hole together with the sowing counter, and the turn ends.

### 5.1 Rounds and refilling

- A round ends when one player can no longer move. The opponent takes any remaining counters in free holes on their own side, and each player takes the counters in their captured holes.
- A new round begins: players try to fill their holes with four counters each.
- A player with **two extra counters** may loan them to the other player, to be repaid in a later round when possible.
- A player with **one extra counter** surrenders it to the opponent.
- A player with more counters fills only as many holes as the opponent is able to fill, retaining the surplus for future rounds.
- The match continues until one player cannot fill any holes.

## 6. Valid and invalid actions

**Valid**

- Sowing clockwise from an own occupied hole.
- Continuing from an occupied hole.
- Capturing a hole by bringing it to exactly four counters.
- Capturing a single counter by ending a sowing in an opponent's captured hole.
- Loaning or surrendering surplus counters during refill, as specified.

**Invalid**

- Sowing anti-clockwise.
- Sowing from an opponent's hole.
- Sowing from a captured hole.
- Capturing a hole that is brought to a number other than four.
- Continuing a turn after landing in an empty hole.
- Refilling a hole with more or fewer than four counters when counters allow.

## 7. Scoring and winning

The score is the number of captured counters, but the match is decided by **hole ownership and refill capacity**: play continues in rounds until one player cannot fill any holes. That player loses the match. The hole-capture and loan rules make Leyla a game of long-term board position rather than a single-board race.

## 8. Regional variations and related games

- **Leyla Gobale (Gabradarre), Lamosh, Gabata (Ansaba):** related games listed by the Digital Ludeme Project; not documented in this pass.
- **Gabata (Shoa/Adigrat):** also a hole-capture game but with a stylised opening and different capture trigger; see `gebeta.md`.
- **Dabuda (Afar):** 2×10 with opposite-hole capture; see `dabuda.md`.
- **Standard 2×6 capture-fours gebeta:** captures counters, not holes. The contrast is useful for teaching the family's variety.

## 9. Digital adaptation strategy

> This section is a design proposal, not a traditional rule.

Captured holes must be first-class state, not just empty holes: the UI needs a distinct treatment (for example, a marked rim) and must block sowing from them. The refill phase is the hardest part to communicate, so build a dedicated round-summary screen that shows captured counters, hole ownership, loans outstanding and surplus. A match log should record loans so that repayment can be tracked.

A pass-and-play mode plus an AI are sufficient. Because only one detailed source was found, include a "rules provenance" panel citing Pankhurst and inviting correction from Jigjiga players.

## 10. Acceptance criteria

- [ ] Given a new game, when it starts, then each of the 12 holes contains exactly 4 counters.
- [ ] Given a turn, when a player sows clockwise, then the counters are distributed clockwise and not anti-clockwise.
- [ ] Given a sowing that brings an opponent hole to exactly 4 counters, when the turn resolves, then that hole and the opposite hole are marked captured.
- [ ] Given a captured hole, when a player attempts to sow from it, then the move is rejected.
- [ ] Given a sowing that ends in an opponent's captured hole, when the turn resolves, then one counter is captured and the turn ends.
- [ ] Given a round end, when the refill screen appears, then the 2-extra loan, 1-extra surrender and surplus-retention rules are applied and explained.
- [ ] Given a player cannot fill any hole at refill, when the match-end check runs, then the match ends and the winner is declared.
- [ ] Given the info screen, when opened, then the game is identified as played near Jigjiga and the source is cited.

## 11. Unverified, disputed or missing information

- The rules are known through Edgepedia's summary of Pankhurst, not through direct reading of the 1971 article.
- The exact meaning of "the hole and the one opposite it are captured" for board geometry (which hole is "opposite" in a 2×6 row) should be confirmed against the original diagram.
- Whether captured holes can ever be recaptured or restored is not stated.
- The loan system's enforcement (what happens if a loan cannot be repaid) is not fully specified.
- No information was found on the game's social setting, betting, or gender participation.
