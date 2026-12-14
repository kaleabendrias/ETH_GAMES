# Gheero

- **Game ID:** `gheero`
- **Category:** marbles
- **Evidence strength:** weak (a single promotional article; no rules)
- **Research pass:** 2 (new candidate)
- **Last updated:** 2026-12-13

## 1. Names

| Name | Form | Notes |
|---|---|---|
| gheero | Latin, lower-case stylisation | The spelling used by the Shega article and the technology company named after the game |
| Gheero | Latin, sentence case | Convenient catalogue spelling |
| Gherro | Latin | Appears only in an image filename on the Shega page; not enough evidence to treat it as a traditional variant |
| Harar marble game | English descriptive | Identifies the city and genre; not a traditional name |

The name is now also the name of an Ethiopian technology company (formerly iCog), which creates a search and disambiguation problem. The catalogue entry is about the **game**, not the company.

## 2. Region and cultural background

The Shega article (8 October 2026) says there is a game children play in **Harar**, in the Harari Region of eastern Ethiopia. It begins with “a marble, a patch of ground and a circle drawn into the dirt”. The article says the game rewards a steady hand, a good eye and a sense of where to make the next move; it is “less about force than judgment, and more about understanding the ground than simply moving across it”.

That is the entire description of the game in the source. The rest of the article is about the technology company gheero, its CEO Betelhem Dessie, its AI/data/training work, and the metaphor of “reading the ground” before making a move. Wikipedia's article on Betelhem Dessie confirms that she is the CEO of gheero and that the company was formerly iCog, but it does not describe the game.

The article is labelled **“Partner Content”** by Shega, i.e. sponsored/branded content. It is useful for establishing that a marble game called *gheero* is associated with Harar and that the company's name comes from it, but it is not an ethnographic study. No player count, rules, scoring, equipment details or community informants are given.

## 3. Sources and what they support

| URL | Source | Supports |
|---|---|---|
| https://shega.co/news/gheero-how-a-marble-game-from-harar-became-the-name-behind-practical-technology | Shega, “gheero: How a Marble Game From Harar Became the Name Behind Practical Technology” (8 Oct 2026) | Game exists in Harar; children play it; marble, ground and circle; steady hand, good eye, judgment; flicking a marble; “read the ground”; the company name derives from the game. **No rules** |
| https://en.wikipedia.org/wiki/Betelhem_Dessie | Wikipedia, “Betelhem Dessie” | Confirms Betelhem Dessie is CEO of gheero and that the company was formerly iCog; cites the Shega article. Does not describe the game |

There is no independent rules source. The article is promotional and the game description is a metaphor-laden paragraph. The entry is therefore **NOT PLAYABLE**.

## 4. Players, equipment and setup

- **Players:** children; the number is **not stated**.
- **Equipment:** a marble, a patch of ground, and a circle drawn in the dirt.
- **Setup:** a circle is drawn in the dirt; a marble is used. The source does not say how many marbles, where they are placed, how large the circle is, or where the players stand.

## 5. Documented rules

Only the following fragments are documented:

1. The game is played by children in Harar.
2. It uses a marble and a circle drawn in the dirt.
3. The player needs a steady hand, a good eye, and judgment about where to make the next move.
4. The player flicks a marble.
5. The player must “read the ground” before making the shot.

The source does not describe:

- the number of players;
- the number of marbles;
- the size of the circle;
- the position of the marbles;
- the shooting technique (thumb flick, finger flick, throw, etc.);
- the order of play;
- what counts as a hit, capture or miss;
- whether players take turns or shoot until they miss;
- how a winner is determined;
- whether there is a score at all.

There are therefore no complete rules to implement.

## 6. Valid and invalid actions

The source does not give enough information to define a valid/invalid action set. The only documented action is flicking a marble toward/around a circle in the dirt. Any list of legal shots, fouls or turn-ending conditions would be invented.

A digital implementation must not present an invented rule (for example, “knock the marble out of the circle to capture it”) as Gheero. That rule belongs to the Debre Zeit circle game, not to the Harar game described here.

## 7. Scoring and winning

No scoring system or winning condition is documented. The article's language of “judgment” and “making the move count” is metaphorical, not a score.

## 8. Regional variations and related games

- **Harar:** the only recorded location for Gheero.
- **Ethiopian circle marble game (Debre Zeit/Bishoftu):** a separate marble game with a circle, target marbles, order-of-play roll and capture rules. See `marbles-ethiopia.md`. It must not be merged with Gheero.
- **Keste / Arrow game:** a separate marble variant named by the Debre Zeit source. Not Gheero.
- **Biy:** the general Ethiopian word for marbles. Gheero may be a local Harari name for a marble game, but the relationship between *biy* and *gheero* is not documented.
- No regional variants of Gheero were found.

## 9. Digital adaptation strategy

> **Design proposal — not a traditional rule.**

**Status: NOT PLAYABLE.** The evidence is a single promotional paragraph. A game built from it would be a generic marble flicking game with a Harar-themed skin, not a reconstruction of Gheero.

The honest digital treatment is:

1. **An evidence card / coming-soon entry.** Show the Harar setting, the marble-and-circle description, the “steady hand, good eye, judgment” quote, and a clear note that the rules are not documented.
2. **A research prompt.** Invite Harari players and cultural organisations to contribute the rules, with a named contact and a credit policy. Do not accept anonymous rules as authoritative without review.
3. **No generic marble clone under the Gheero name.** If the project wants a marble game, use the better-documented Debre Zeit circle game and label it as such.

If future field research supplies the rules, a small flick-physics game could be developed with Harari consultants. It should be reviewed for cultural accuracy and should not use the technology company's branding as if it were a traditional marker.

## 10. Acceptance criteria

- [ ] Given the game catalogue, when Gheero is selected, then the app shows an evidence card and does not start a playable game.
- [ ] Given the Gheero evidence card, when opened, then it states that Gheero is a children's marble game from Harar.
- [ ] Given the Gheero evidence card, when opened, then it quotes only the documented elements: marble, patch of ground, circle in the dirt, steady hand, good eye, judgment, flicking, reading the ground.
- [ ] Given the Gheero evidence card, when opened, then it lists the missing rules: players, marble count, circle size, marble placement, shooting technique, order of play, hit/capture definition, turn structure, scoring and winning.
- [ ] Given a proposed playable Gheero, when the design uses the Debre Zeit circle rules, then it is rejected or relabelled as the Debre Zeit game.
- [ ] Given a proposed playable Gheero, when it is based only on the Shega article, then it is rejected as an invented game.
- [ ] Given the game-info screen, when opened, then it distinguishes the game from the gheero technology company.
- [ ] Given a future community submission, when rules are received, then they are attributed, reviewed and dated before being marked as traditional.

## 11. Unverified, disputed or missing information

- The only source is a **sponsored “Partner Content” article** on Shega. It is not an academic or community-authored ethnographic source.
- The game description is a single paragraph and is used as a metaphor for the company's work. It may be compressed or romanticised.
- No player count, equipment details, setup, rules, scoring or winning condition are given.
- The spelling “Gherro” appears only in an image filename; it should not be treated as an alternative traditional name without evidence.
- The relationship between Gheero and the general Ethiopian marble game *biy* is unknown.
- The relationship between Gheero and the Debre Zeit circle game is unknown. They may be related, but the sources do not establish it.
- Harari-language terminology, the age and gender of players, the occasion, and the game's current vitality are undocumented.
- The Wikipedia article on Betelhem Dessie confirms the company name but not the game's rules; it cites the same Shega article.
