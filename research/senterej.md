# Senterej (ሰንጠረዥ)

- **Game ID:** `senterej`
- **Category:** chess / abstract strategy
- **Evidence strength:** strong (rules reconstructed from multiple sources)
- **Research pass:** 1
- **Last updated:** 2026-12-13

## 1. Names

| Name | Form | Notes |
|---|---|---|
| Senterej | ሰንጠረዥ | Standard Amharic name |
| Sänṭäräž | Transliteration | Encyclopaedia Aethiopica style |
| Senteřej | Latin | Common web spelling |
| Ethiopian chess | English | Descriptive name used in chess literature |

## 2. Region and cultural background

Senterej is the historical chess of the Ethiopian highlands, associated with court and church scholarship in Amhara, Tigray and Shewa. It is a genuinely independent chess tradition with its own piece vocabulary and a distinctive opening phase, not a recent import with renamed pieces. It declined in the 20th century; Pankhurst and later researchers reconstructed the rules from written accounts and living memory, and the game survives today mainly through reconstruction and heritage play.

The sources disagree on some details, and modern senterej.com presents a playable reconstruction rather than a single uncontested code. This is stated openly in that source and should be stated in any digital version.

## 3. Sources and what they support

| URL | Source | Supports |
|---|---|---|
| https://senterej.com/rules/ | Senterej.com rules | Complete reconstructed ruleset: board, pieces, `werera` opening, promotion to fers, no castling or en passant, bare-king draw, seven-move rule |
| https://en.wikipedia.org/wiki/Senterej | Wikipedia | History, piece names, `werera`, decline after the 1930s, differences from international chess |
| https://www.habeshahistory.com/games/senterej | Habesha History | Ethiopian cultural and historical context, transmission and heritage status |
| https://en.sewasew.com/p/games-(ጨዋታዎች) | Encyclopaedia Aethiopica, "Games" | Places senterej within the wider Ethiopian game and leisure culture |

## 4. Players, equipment and setup

- **Players:** 2.
- **Equipment:** an 8×8 board (a cloth, wooden board or drawn grid) and two sets of pieces, distinguished by colour or material.
- **Pieces:** the same functional set as international chess — king, bishop-like **fers**, knight, rook and pawns — but with Ethiopian names and some different powers. The king is **negus**; the fers is the piece to which pawns promote. Other vernacular names vary between sources and are not asserted here.
- **Setup:** pieces are placed on the two back ranks as in chess, with the king and fers on the central files. The exact starting arrangement is described in the reconstructed rules; implementers should follow senterej.com rather than assume international chess placement.

## 5. Documented rules

### 5.1 The werera opening

The defining rule of senterej is **werera** ("mobilisation"). At the start of the game both players move without waiting for the opponent. Each side may develop pieces freely, and the opening phase continues until the first capture occurs. After that first capture, the game becomes ordinary alternating chess.

Sources differ on the precise timing mechanics of werera (how many moves each side may make, and what happens if one player refuses to engage). The reconstruction treats it as a simultaneous free-movement phase ending at the first capture.

### 5.2 Movement and captures

- Pieces move as in chess, with the documented exceptions below.
- There is **no castling**.
- There is **no en passant**.
- Pawns move forward one square and capture diagonally; a pawn that reaches the last rank promotes **only to a fers**, never to a rook or knight.
- A capture is made by moving onto an occupied square and removing the captured piece.

### 5.3 Check, mate and draws

- Check and checkmate are recognised; checkmate ends the game.
- A player reduced to a bare king may claim a draw.
- **Seven-move rule:** a player left with a king and a single supporting piece must force mate within seven moves, otherwise the game is drawn.
- Other draw conditions (repetition, fifty-move rule, stalemate) are not uniformly documented in the sources consulted and should not be invented.

## 6. Valid and invalid actions

**Valid**

- Moving any number of own pieces during werera, subject to the movement rules.
- Capturing during werera — this immediately ends the phase.
- Promoting a pawn to fers on the last rank.
- Claiming a draw with a bare king or under the seven-move rule.

**Invalid**

- Castling.
- En passant capture.
- Promoting a pawn to anything other than a fers.
- Continuing werera after the first capture.
- Moving an opponent's piece or moving out of turn after werera has ended.
- Treating stalemate as an automatic win without a documented rule.

## 7. Scoring and winning

Senterej is a win/loss/draw game, not a point game. Checkmate wins; bare-king and seven-move situations are draws. There is no documented material scoring, clock, or tournament point system in the sources consulted. Any clock or rating system in a digital version is a modern addition and must be labelled as such.

## 8. Regional variations and related games

- **Court vs. popular senterej:** sources describe a scholarly court tradition and a more widely played vernacular game; the reconstructed rules sit between them.
- **Piece naming:** names and sometimes powers differ between Amharic and Tigrinya informants. The fers/pawn-promotion rule is the best-attested difference from international chess.
- **Related games:** none of the other Ethiopian games in this catalogue are chess variants. Gebeta is a mancala game and Shax is a morris game; they should not be grouped with senterej.

## 9. Digital adaptation strategy

> This section is a design proposal, not a traditional rule.

Implement a chess-variant engine with a first-class **werera state**:

- Both players can move continuously during werera, each with an independent move cooldown so that one player cannot freeze the other out.
- The first capture transitions the game to normal alternating turns; the UI announces the transition and the reason.
- Disable castling and en passant at the engine level, not just in the UI.
- Restrict promotion to fers.
- Implement bare-king and seven-move draws exactly as specified.
- Provide a "learn the difference" panel comparing senterej with international chess.

Because werera is simultaneous, the implementation needs deterministic conflict resolution (for example, a server-side or local move queue with timestamps). A turn-based "werera lite" mode may be offered, but it must be labelled as a modern simplification.

## 10. Acceptance criteria

- [ ] Given a new game, when it starts, then the engine is in the werera state and both players can move without waiting for the opponent.
- [ ] Given the werera state, when the first capture occurs, then the engine switches to alternating turns and does not allow a second simultaneous move.
- [ ] Given any position, when a player attempts to castle, then the move is rejected with an explanation that senterej has no castling.
- [ ] Given an en passant opportunity, when a pawn attempts the en passant capture, then the move is rejected.
- [ ] Given a pawn reaching the last rank, when promotion is chosen, then only the fers is offered and the pawn becomes a fers.
- [ ] Given a player with a bare king, when they claim a draw, then the game is drawn.
- [ ] Given a player with a king and one supporting piece, when seven of their moves pass without mate, then the game is drawn.
- [ ] Given the game info screen, when opened, then it states that the rules are a reconstruction and links to the sources.

## 11. Unverified, disputed or missing information

- The precise timing rules of werera (move counts, penalties for refusing to engage) are not settled across sources.
- Piece names beyond negus and fers vary and were not independently verified in this pass.
- Whether stalemate is a draw, a loss, or continues is not consistently documented.
- Some historical accounts describe capture of the king rather than checkmate; the reconstruction used here relies on checkmate.
- The date and route of senterej's decline are described broadly (20th century, especially the Italian invasion period) and should not be stated more precisely without a primary source.
- No archaeological or manuscript evidence was examined in this pass.
