# Korbo

- **Game ID:** `korbo`
- **Category:** target throwing
- **Evidence strength:** weak (single short source, based on a personal communication)
- **Research pass:** 2 (evidence review; pass 1 had overstated completeness)
- **Last updated:** 2026-12-13

## 1. Names

| Name | Form | Notes |
|---|---|---|
| Korbo | Latin | Name recorded by the Encyclopaedia Aethiopica |
| Korboo | Latin | Pass-1 spelling variant; not found in the source re-read in pass 2 |
| “Circle” | English gloss | The source says the game is named after a circle drawn on the ground |

No other traditional name was located. “Korboo” should be treated as an unverified spelling until a source is found.

## 2. Region and cultural background

Korbo is described in the Encyclopaedia Aethiopica's “Games” article as “a more sporty competition-game among Oromo children”. The source is a short entry based on **personal communication with Kebede Hordofa**, not a full ethnographic study. It places the game among Oromo boys and describes a master-and-throwers format.

The entry compares Korbo only loosely with a separate Gojjam stick-throwing game in which two boys throw sticks at each other's stick and the winner is carried on the loser's shoulders. That Gojjam game is not Korbo and must not be merged with it. The EAE uses both examples to show that throwing games with carrying penalties existed in different regions.

No information was found on the game's seasonal timing, its relationship to cattle herding or schooling, its age range, or whether adults also play. The only social detail is the “master” role and the carrying penalty.

## 3. Sources and what they support

| URL | Source | Supports |
|---|---|---|
| https://en.sewasew.com/p/games-(ጨዋታዎች) | Encyclopaedia Aethiopica, “Games” (via Sewasew) | Korbo as an Oromo children's competition; circle target; sharpened sticks; boys; “master” on higher ground; order to throw from a defined distance; misses carry the winners; best thrower becomes master for the next round; attribution to Kebede Hordofa |
| https://www.africabib.org/rec.php?RID=P00045254 | AfricaBib record of Pankhurst 1971 | General bibliographic context for Ethiopian games; does not describe Korbo |

There is only **one** substantive source. It gives a memorable sketch but not a complete game. Pass 1 rated the evidence “moderate”; pass 2 downgrades it to **weak** and marks the game **NOT PLAYABLE** as a complete traditional ruleset.

## 4. Players, equipment and setup

- **Players:** a group of Oromo boys. The number is **not stated**. The source implies several throwers plus one “master”.
- **Equipment:**
  - One **sharpened stick** per boy, compared by the source to a “spear”.
  - A **circle** drawn on the ground as the target.
  - Higher ground for the master.
- **Setup:**
  - Draw a circle on the ground.
  - One boy acts as “master” and stands on higher ground.
  - The other boys stand at a throwing distance defined by the master.
  - The source does not give the circle's diameter, the throwing distance, the number of sticks per boy, or how teams (if any) are formed.

## 5. Documented rules

Only the following fragments are documented:

1. A circle is drawn on the ground and serves as the target.
2. Each boy has a sharpened stick.
3. One boy is the “master”. He stands on higher ground.
4. The master gives the order to throw from a defined distance.
5. Boys who miss the circle must carry the winners.
6. The best thrower becomes the master for the next round.

The source does not describe:

- whether each boy throws once or several times;
- whether the sticks are thrown individually or in teams;
- how a hit is judged (inside the circle, sticking in the ground, knocking another stick, etc.);
- how the “best” thrower is determined;
- how many rounds are played;
- what “carrying the winners” means in practice (distance, duration, who carries whom);
- whether there is a point score or only win/loss;
- whether the game is played to a target score or for a fixed time.

## 6. Valid and invalid actions

**Valid (documented)**

- Drawing a circle as a target.
- Taking the master role.
- Standing on higher ground as master.
- Giving the order to throw.
- Throwing a sharpened stick from the defined distance.
- Carrying a winner after a miss (customary consequence).

**Invalid (documented or implied)**

- Throwing before the master's order.
- Throwing from a position other than the defined distance.
- Deliberately throwing at a person rather than at the target.

**Unknown**

- Whether a throw that lands on the line counts.
- Whether a stick that bounces into the circle counts.
- Whether the master also throws.
- Whether a boy who hits the target may be carried rather than carry.
- Whether physical contact or wrestling is allowed when carrying.

## 7. Scoring and winning

No point score is documented. The source describes a hit/miss outcome and a social consequence:

| Outcome | Consequence |
|---|---|
| Hit the circle | The thrower is a “winner” and is carried by a misser |
| Miss the circle | The thrower must carry a winner |
| Best thrower | Becomes master for the next round |

The source does not define “best” (most hits, closest stick, first hit, etc.) and does not define a match winner. A digital implementation must not invent a points table and call it traditional.

## 8. Regional variations and related games

- **Gojjam stick-throwing game:** a separate two-boy game in which one throws a stick and the other tries to hit it; the winner is carried on the loser's shoulders to the sticks. The EAE records this from Getie Gelaye. It is **not** Korbo, despite the shared carrying motif.
- **Gugs:** an equestrian contest, not a throwing game.
- **Genna / qarsa / qillee:** team stick-and-ball games, not target throwing.
- No regional variants of Korbo were located. The pass-1 spelling “Korboo” is unverified.

## 9. Digital adaptation strategy

> **Design proposal — not a traditional rule.**

**Status: blocked for playable implementation.** The evidence is too thin to produce a game that can honestly be called Korbo. A target-throwing prototype would have to invent the target size, distance, number of throws, round structure and definition of “best”, and those inventions would dominate the experience.

If a future source supplies those details, a suitable adaptation would be:

1. A first-person or side-view stick-throw with aim, power and release timing.
2. A visible circle target and a marked throwing line.
3. A “master” role that sets the distance and calls the start of each round.
4. A round ladder in which the best thrower becomes master.
5. A non-humiliating representation of the carrying penalty: a score forfeit or a short animated “carry” token, never a simulation of a child carrying another child against their will.
6. No real sharp sticks in the visual design; use safe wooden practice sticks and a clear “do not try this with sharpened sticks” safety note.

Until then, the app should show Korbo only in an **evidence/coming-soon** panel, not as a playable game.

## 10. Acceptance criteria

- [ ] Given the game catalogue, when Korbo is selected, then the app shows an evidence notice and does not start a playable match.
- [ ] Given the Korbo evidence panel, when opened, then it lists the documented fragments (circle, sharpened sticks, master on higher ground, throwing distance, carrying penalty, master succession) with the EAE source URL.
- [ ] Given the Korbo evidence panel, when opened, then it explicitly lists the missing rules: target size, distance, number of throws, team/individual format, definition of “best”, round structure, scoring and match end.
- [ ] Given a future implementation proposal, when it invents a target size or distance, then the value is labelled as a modern design choice and not as a traditional rule.
- [ ] Given the carrying consequence is represented, when it appears, then it is non-violent, non-humiliating and does not simulate physical coercion.
- [ ] Given the game-info screen, when opened, then it does not describe Korbo as a “team sport” or as a “spear-throwing contest” unless a new source supports that description.
- [ ] Given the pass-1 alias “Korboo”, when names are displayed, then it is marked unverified or omitted.

## 11. Unverified, disputed or missing information

- The entire description rests on a **personal communication** summarised in one encyclopaedia entry. No independent account, photograph series, video or academic article was located.
- The number of players, target size, throwing distance, stick length and number of throws are unknown.
- The meaning of “master” is unclear: coach, judge, first thrower, or the previous round's best thrower.
- The carrying penalty is described in one sentence. Its duration, distance and social meaning are unknown.
- The pass-1 spelling “Korboo” and the pass-1 claim that the game is “moderate” evidence are not supported.
- The game's relationship to the Gojjam stick-throwing game is unclear; the EAE presents them as analogous, not identical.
- Whether girls play Korbo is not stated. The source says “boys”.
- The safety of the game is unknown; sharpened sticks thrown at a target near other children present an obvious risk. No source discusses injury or supervision.
