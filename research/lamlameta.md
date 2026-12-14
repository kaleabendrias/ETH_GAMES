# Lamlameta

- **Game ID:** `lamlameta`
- **Category:** mancala / count-and-sow
- **Evidence strength:** moderate (single detailed secondary summary of Pankhurst's field record)
- **Research pass:** 1
- **Last updated:** 2026-12-13

## 1. Names

| Name | Form | Notes |
|---|---|---|
| Lamlameta | Latin | Standard name in game literature |
| Lamlaleta | Latin | Variant spelling in some summaries |
| Konso mancala | English | Descriptive name |

The Wikipedia article states that the name means "in couples", presumably referring to the two seeds placed in each pit. This gloss was not independently verified and should be treated as a source claim.

## 2. Region and cultural background

Lamlameta is played by the Konso people in the Olanta area of central Ethiopia, and is usually played by men. The Konso are a Cushitic-speaking people of south-western Ethiopia known for densely settled, stone-walled hilltop towns and for their assembly spaces. Board games are part of adult social life in these public spaces, alongside storytelling and dispute settlement.

The game was first described by Richard Pankhurst in 1971, in the same survey that recorded 103 mancala-type variants across Ethiopia and the Horn of Africa. It also appears in Larry Russ's *The Complete Mancala Games Book* (2000).

## 3. Sources and what they support

| URL | Source | Supports |
|---|---|---|
| https://en.wikipedia.org/wiki/Lamlameta | Wikipedia | Full rules summary: 2×12 board, two seeds per pit, relay sowing, skip-two rule, capture of two-seed pits, end and scoring; cites Pankhurst 1971:187–188 and Russ 2000:36–37 |
| https://www.africabib.org/rec.php?RID=P00045254 | AfricaBib, Pankhurst 1971 | Bibliographic anchor for the original field record and the 103-variant survey |
| https://doi.org/10.1080/00672708209511298 | Pankhurst 1982, *Azania* 17:27–42 | Comparative analysis of Ethiopian and Horn board games, including objectives and board shapes |

## 4. Players, equipment and setup

- **Players:** 2. Usually men; no formal restriction is documented.
- **Equipment:** a board called **toma tagéga** with two rows of twelve pits (**awa**), and 48 seeds (**tagéga**). Boards may be carved, drawn or dug into the ground; seeds are pebbles or similar counters.
- **Setup:** two seeds in every pit, 48 in total.

## 5. Documented rules

1. Each player owns the row nearest them.
2. On a turn, the player lifts all seeds from one of their own pits and **relay-sows** them anti-clockwise, one seed per pit.
3. The opening move is usually made from one of the two rightmost pits. This is a convention, not a stated obligation, except that the first player's first move is exempt from the skip rule below.
4. **Skip rule:** with the sole exception of the opening move (the first move of the first player), any opponent's pit holding exactly two seeds is skipped during sowing.
5. A move ends when the last seed is dropped into an empty pit.
6. **Capture:** if that empty pit is in the player's own row and the opposite pit in the opponent's row contains exactly two seeds, a capture occurs. The player removes **all of the opponent's seeds in any pit containing two seeds** — that is, every two-seed opponent pit is emptied.
7. Play ends when one player has no seeds left. The opponent then captures all seeds remaining on the board.
8. The winner is the player who captured the most seeds.

## 6. Valid and invalid actions

**Valid**

- Lifting all seeds from one own pit and relay-sowing anti-clockwise.
- Skipping an opponent's two-seed pit during sowing (after the opening move).
- Capturing when the last seed lands in an own empty pit opposite an opponent two-seed pit.
- Taking all remaining seeds when the opponent is exhausted.

**Invalid**

- Sowing clockwise.
- Sowing from an opponent's pit.
- Skipping a two-seed pit on the opening move (the opening move is exempt from the skip rule).
- Capturing from a pit that is not opposite the final empty pit.
- Continuing a turn after the last seed lands in an empty pit.

## 7. Scoring and winning

Seeds are the score. The game ends when one player has no seeds; the opponent sweeps the remaining board, and the player with the most seeds wins. There is no documented multi-round or match-play convention in the sources consulted.

Note the unusual economy: because every opponent two-seed pit can be emptied by a single capture, a player may lose a large number of seeds at once. This is a defining feature, not a bug, and should be preserved.

## 8. Regional variations and related games

- **Tapata / Tagéga (Konso):** another 2×12 Konso game, but with three-seed groups, a final-counter redirection rule and five-win matches. It is not the same game; see `tapata.md`.
- **Tagega as solitaire:** Wikipedia's Latho article lists "Tagega (Konso people, Ethiopia)" among mancala-based solitaires, which conflicts with Edgepedia's description of Tagéga as a two-player game. The naming is unresolved.
- **Other Konso games:** the sources mention Konso board-game culture but do not document additional named variants in this pass.

## 9. Digital adaptation strategy

> This section is a design proposal, not a traditional rule.

The engine must model the skip rule as a property of the sowing path, not as a post-hoc filter: when a sowing would land on an opponent pit with exactly two seeds, that pit is passed over. The capture rule is equally distinctive and should empty every opponent two-seed pit, with an animation that shows each affected pit.

A move preview is strongly recommended, because the skip and capture interaction is hard to calculate mentally. Include a "seed count" bar, an undo-free turn log, and a rules panel quoting the source. A pass-and-play mode and a simple AI are sufficient; online play is optional.

## 10. Acceptance criteria

- [ ] Given a new game, when it starts, then each of the 24 pits contains exactly 2 seeds and the total is 48.
- [ ] Given a sowing after the opening move, when the sowing path reaches an opponent pit with exactly 2 seeds, then that pit is skipped and receives no seed.
- [ ] Given the first move of the first player, when the sowing path reaches an opponent two-seed pit, then that pit is **not** skipped.
- [ ] Given a sowing that ends in an own empty pit opposite an opponent two-seed pit, when the capture resolves, then every opponent pit containing exactly two seeds is emptied.
- [ ] Given a sowing that ends in an own empty pit opposite an opponent pit with a number other than two, when the turn ends, then no capture occurs.
- [ ] Given one player has no seeds, when the endgame trigger fires, then the opponent receives all remaining seeds and the seed totals are displayed.
- [ ] Given the rules screen, when opened, then it identifies the game as Konso and cites Pankhurst 1971.

## 11. Unverified, disputed or missing information

- The rules are known in this pass through a Wikipedia summary of Pankhurst; the original 1971 article was not read directly.
- The name gloss "in couples" is a single-source claim.
- Whether the opening move is obligatory from one of the two rightmost pits, or merely customary, is not settled.
- The relationship between Lamlameta and Tapata/Tagéga needs comparative field research; they may be locally distinguished games or recordings of one game under different names.
- No information was found on women's participation, betting, or ceremonial aspects.
