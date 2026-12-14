# Genna (ገና)

- **Game ID:** `genna`
- **Category:** field ball game / folk hockey
- **Evidence strength:** strong (cultural role and modern exhibition format), moderate for traditional rules
- **Research pass:** 1
- **Last updated:** 2026-12-13

## 1. Names

| Name | Form | Notes |
|---|---|---|
| Genna | ገና | Amharic; also the name of Ethiopian Christmas |
| Gänna | Transliteration | Encyclopaedia Aethiopica style |
| Yägena chäwata | የገና ጨዋታ | "Genna play", the usual descriptive phrase |
| Genna hockey | English | Used by museums and sports media |
| Qarsa / qillee / kollee | Oromo | Related Oromo stick-and-ball games; see `qarsa.md` |

## 2. Region and cultural background

Genna is a winter-season stick-and-ball game played in the Ethiopian highlands, above all in Amhara and Shewa. It is tied to the Christmas cycle: games begin around Genna (7 January in the Gregorian calendar, 29 Tahsas in the Ethiopian calendar) and continue until Timket (Epiphany). In rural areas, teams representing villages or wards play on open fields, and the game is associated with festive visiting, rivalry and the physical confidence of young men and boys.

The game has never had a single written code. What is documented is a family of local customs plus a modern exhibition format created for festivals and sports demonstrations. This entry separates the two.

## 3. Sources and what they support

| URL | Source | Supports |
|---|---|---|
| https://www.habeshahistory.com/encyclopedia/ganna-p0723-a-y0978-v2 | Encyclopaedia Aethiopica, "Gänna" (via Habesha History) | Definition, Christmas-season timing, team play, equipment, social setting |
| https://hockeymuseum.org/genna-hockey-ethiopia/ | Hockey Museum | Modern exhibition format: field size, team size, match duration, overtime, penalty procedure |
| https://addisfortune.news/ethiopian-christmas-hockey-yegena-chewata-still-alive | Addis Fortune | Contemporary practice, naming, festive context, team organisation |
| https://www.kas.de/de/web/aethiopien/statische-inhalte-detail/-/content/ye-gena-chewata-1 | Konrad-Adenauer-Stiftung Ethiopia | Description of ye gena chewata and its Christmas role |
| https://www.horniman.ac.uk/object/23.2.65/37/ | Horniman Museum collection | Material culture: a curved wooden genna stick held in a museum collection |
| https://en.sewasew.com/p/games-(ጨዋታዎች) | Encyclopaedia Aethiopica, "Games" | Genna as a ball/throw game within the Ethiopian game taxonomy |

## 4. Players, equipment and setup

- **Players:** two teams. The documented exhibition format uses **10 players per side**; village games vary with the number of available players, and smaller-sided games are common.
- **Equipment:**
  - a curved wooden stick per player (**genna**), roughly hip-to-waist height;
  - a ball (**rur**), traditionally made of wood, leather or cloth, sometimes stuffed and bound;
  - goal markers — stones, posts or other available objects at each end.
- **Field:** the exhibition format uses **90 m × 45 m** (some accounts give 100 m × 50 m). Traditional fields are simply open ground of convenient size, with goals agreed by the teams.
- **Setup:** teams agree on goals and boundaries; captains meet in the middle. In the documented start ritual the captains strike their sticks together or against the ground before the first ball is played.

## 5. Documented rules

### 5.1 Traditional play (as documented)

1. Two teams face each other across an open field with a goal at each end.
2. Play begins with the captains' stick ritual and a starting hit.
3. Players use the curved stick to carry, strike or pass the ball toward the opposing goal.
4. A goal is scored when the ball crosses the goal line or passes between the goal markers.
5. Play restarts after a goal with the teams returning to their halves.
6. The team with more goals wins.

**What is not documented:** offside, penalty areas, a fixed number of players, card systems, substitution rules, standard fouls, and a standard match length. Traditional genna was a rough game with considerable physical contact; injuries were an accepted risk. Reports do not describe a formal disciplinary code.

### 5.2 Modern exhibition format

The format used in festivals and sports demonstrations (as reported by the Hockey Museum) is:

- 10 players per side;
- field 90 m × 45 m (or 100 m × 50 m);
- two halves of 30 minutes, i.e. 60 minutes total;
- a 10-minute half-time;
- if scores are level, 20 minutes of extra time;
- if still level, three penalty shots per side.

This format is a **modern codification for display and competition**, not a recovered traditional code. It should be labelled as such wherever it is used.

## 6. Valid and invalid actions

**Valid (documented or universally implied by the game's structure)**

- Striking the ball with the curved stick.
- Passing and receiving with the stick.
- Scoring by putting the ball through the opposing goal.
- Restarting from the centre after a goal.

**Invalid (modern exhibition format only)**

- Deliberately striking an opponent with the stick.
- Handling the ball with the hands (except by an agreed goalkeeper role, which is not documented in the traditional game).
- Entering the goal area as a non-goalkeeper (exhibition rule; traditional game has no fixed area).

> Traditional genna is not documented as having a fixed foul list. The digital version must not present modern field-hockey fouls as traditional rules.

## 7. Scoring and winning

- **Score:** one point per goal.
- **Win:** the team with more goals at the end of the agreed duration, or the first team to reach an agreed target in informal play.
- **Tie-break (exhibition):** 20 minutes of extra time, then three penalty shots per side.
- **Traditional tie-break:** not documented. Village games may simply end level or continue by agreement.

## 8. Regional variations and related games

- **Amhara / Shewa genna:** the Christmas-season stick-and-ball game described here.
- **Oromo qarsa / qillee / kollee:** a closely related stick-and-ball game with its own vocabulary and local rivalries; see `qarsa.md`. Whether these are one game under different names or a family of distinct local games is not settled.
- **Children's small-sided games:** boys play reduced versions in streets and schoolyards, often with a cloth ball and simple goal markers.
- **Other Ethiopian field games:** the sources list various running, throwing and wrestling contests, but these are not genna variants.

## 9. Digital adaptation strategy

> This section is a design proposal, not a traditional rule.

Ship an arcade field-hockey mode with two explicit profiles:

1. **Traditional profile** — no offside, no codified fouls, no fixed player count (default 7 v 7), an agreed score or time limit, and a captain's stick-tap start animation. The rules screen must say which behaviours are documented and which are simplifications.
2. **Exhibition profile** — 10 v 10, 90 × 45 m, 60 minutes, 10-minute half-time, 20-minute extra time, three penalty shots.

Controls should be simple (move, strike, pass, shield) and tuned for mobile. A "festive crowd" presentation and Amharic commentary would add cultural texture without altering rules. Do not add field-hockey cards, penalty corners or offside unless a source supports them.

## 10. Acceptance criteria

- [ ] Given a new match in the traditional profile, when it starts, then the captain stick-tap ritual plays and the ball is placed at the centre.
- [ ] Given a goal, when the ball crosses the goal line, then the score increases by one and play restarts from the centre.
- [ ] Given the exhibition profile, when a match reaches 60 minutes with a tie, then 20 minutes of extra time are offered, followed by three penalty shots if still tied.
- [ ] Given the traditional profile, when the player searches the rules screen, then no offside or card system is presented as traditional.
- [ ] Given a match end, when the result screen appears, then it names the profile used (traditional or exhibition).
- [ ] Given the game info screen, when opened, then it links to at least three sources from this document.
- [ ] Given a mobile device in portrait orientation, when the match is played, then the controls remain reachable and the field remains visible.

## 11. Unverified, disputed or missing information

- Traditional team size, field size and match duration are not fixed in the sources.
- The shape and size of traditional goals are not documented.
- Fouls, discipline and injury handling in traditional play are not codified; reports mention roughness but not rules.
- The relationship between genna and Oromo qarsa/qillee is described differently by different sources and needs comparative field research.
- The 100 m × 50 m alternative field size comes from a secondary account and may be a variant of the 90 m × 45 m exhibition standard.
- No verified pre-20th-century written ruleset was located in this pass.
