# Demo / Pepsi

- **Game ID:** `demo-pepsi`
- **Category:** team chase / collection game
- **Evidence strength:** weak (three brief descriptions; no complete rules)
- **Research pass:** 2 (new candidate)
- **Last updated:** 2026-12-13

## 1. Names

| Name | Form | Notes |
|---|---|---|
| Demo | Latin | Older name, associated with the Haile Selassie era in the sources |
| Pepsi | Latin | Later name, reportedly adopted during the Derg regime |
| Demo-Pepsi | Latin | Combined catalogue label |
| ደሞ / ፔፕሲ | Amharic script | Likely spellings; confirm with a speaker before display |

The name “Pepsi” is not evidence of a commercial relationship with PepsiCo. The sources present it as a local renaming, not a sponsorship.

## 2. Region and cultural background

Demo/Pepsi is described as a traditional Ethiopian children's game with two opposing teams. allaboutethio says one team chases the other with a ball while the chased team tries to escape and collect corks. The Reporter's 2016 feature on the decline of outdoor games gives the same core description and adds a political naming story:

- Some say the game was called **Demo** during the time of Emperor Haile Selassie.
- During the early years of the Derg regime, the name was changed to **Pepsi** because “Demo” was strongly associated with the Ethiopian People's Revolutionary Party's ideological publication *Democracia*.
- The Reporter attributes this to “some say”, so it is a reported recollection, not a documented official renaming.

Dinq magazine lists Demo-Pepsi among the most popular Ethiopian children's games. The game is reported from Addis Ababa and is described as a physically active outdoor game. The Reporter interviewee Rabea Seid, who grew up playing it, says it helped build social interaction and physical agility. The game is not described as a school subject or a competitive league.

No source gives the game's age range, gender composition, seasonal timing, or regional variants.

## 3. Sources and what they support

| URL | Source | Supports |
|---|---|---|
| https://allaboutethio.com/10-best-ethiopian-traditional-sports-games.html | allaboutethio, “10 of the Best Ethiopian Traditional Sports and Games” | Two opposing teams; one chases with a ball; the other escapes and collects corks; name change from Demo to Pepsi; Derg/EPRP context; skills development |
| https://www.thereporterethiopia.com/3680/ | The Reporter, “Traditional Outdoor Games In Decline” (2016) | First-hand recollection of playing Pepsi; two teams; one chases with a ball; the other escapes and piles up corks; Demo/Pepsi naming story; social and physical benefits |
| https://online.flipbuilder.com/vqoc/ydji/files/basic-html/page57.html | Dinq magazine / *The Ethiopian Herald*, December 2020, p. 57 | Lists Demo-Pepsi among the most popular Ethiopian children's games |

The three sources agree on the core image — two teams, a ball, chasing, and corks — but none gives a complete ruleset. The game is therefore **NOT PLAYABLE** as a traditional reconstruction.

## 4. Players, equipment and setup

- **Players:** two teams. The number of players per team is **not stated**.
- **Equipment:**
  - A ball.
  - Corks (the Reporter says “corks”; allaboutethio says “corks”).
- **Setup:** the sources do not describe a field, boundaries, a base, a jail, or how the corks are arranged. The only setup information is that the players divide into two teams.

## 5. Documented rules

Only the following fragments are documented:

1. There are two opposing teams.
2. One team chases the other.
3. The chasing team uses a ball.
4. The other team tries to escape and collect/pile up corks.
5. The game is physically active and is played outdoors.

The sources do not describe:

- the size and shape of the playing area;
- whether there are boundaries or safe zones;
- how the ball is used (thrown, rolled, tagged with, carried);
- whether a player hit by the ball is out, frozen, or sent to a jail;
- where the corks are and how many there are;
- whether the corks are collected one at a time or in a pile;
- how a team wins;
- how long a game lasts;
- whether there are rounds or substitutions.

Any complete ruleset would be an invention.

## 6. Valid and invalid actions

The source does not give enough information to define a complete valid/invalid action set. The only documented actions are:

- chasing the other team;
- using a ball while chasing;
- escaping;
- collecting/piling corks.

A digital implementation must not add “tagging”, “jailing”, “reviving”, “safe zones” or a point system and call them traditional. Those are common features of chase games, but they are not documented for Demo/Pepsi.

## 7. Scoring and winning

No scoring system or winning condition is documented. The game may be a repeated chase with no formal winner, or the corks may serve as a score, but the sources do not say. A digital version must not invent a winner.

## 8. Regional variations and related games

- **Name change:** Demo (older) → Pepsi (Derg era), according to recollections reported by allaboutethio and The Reporter.
- **Related chase games:** the game is structurally similar to team chase and capture games, but the sources do not identify a specific relative. Do not merge it with British bulldog, prisoner's base, dodgeball or cops and robbers.
- **Leba ena Police (Thief and Police):** a different role-play chase game with thief, judge, police and plaintiff roles. Not the same.
- **Akukulu:** hide-and-seek, not a team ball chase.
- **Kebeto:** a circle chase with a belt, not a team ball game.
- No regional variants of Demo/Pepsi were located.

## 9. Digital adaptation strategy

> **Design proposal — not a traditional rule.**

**Status: blocked for playable implementation.** The evidence gives a premise, not a game. A prototype would have to invent the field, the ball mechanic, the cork objective, the tagging rules and the win condition, and those inventions would be the actual game.

If a future source supplies the rules, a suitable adaptation would be:

1. **Two teams, asymmetric roles.** One team chases; the other collects corks. Swap roles after a round.
2. **Ball as a tagging tool, not a weapon.** If the source confirms ball-tagging, use a soft touch/tag mechanic with no head shots and no injury simulation. If the source does not confirm it, do not add it.
3. **Cork collection.** A clear cork area, a carrying limit, and a score based on corks delivered to a safe zone — only if the source supports it.
4. **Short rounds.** Because no match length is documented, use a short round and label it as an adaptation.
5. **No “Pepsi” branding.** Use the historical name in the info panel but do not use PepsiCo logos, colours or sponsorship language.
6. **Cultural note.** Explain the Demo/Pepsi naming story as a reported recollection, not as a confirmed official renaming.

Until then, the app should show Demo/Pepsi only in an evidence/coming-soon panel.

## 10. Acceptance criteria

- [ ] Given the game catalogue, when Demo/Pepsi is selected, then the app shows an evidence note and does not start a playable match.
- [ ] Given the Demo/Pepsi evidence panel, when opened, then it lists the documented elements: two teams, one chasing with a ball, the other escaping and collecting/piling corks.
- [ ] Given the Demo/Pepsi evidence panel, when opened, then it lists the missing rules: field, boundaries, ball use, tagging, cork layout, scoring, match length and winning condition.
- [ ] Given the naming story, when displayed, then it is labelled as a reported recollection (“some say”) and not as a confirmed official renaming.
- [ ] Given a proposed playable adaptation, when it adds tagging, jails, safe zones or points, then those rules are labelled as modern inventions.
- [ ] Given a proposed adaptation, when it uses the Pepsi name, then no PepsiCo logo, branding or sponsorship implication is used.
- [ ] Given the game-info screen, when opened, then it distinguishes Demo/Pepsi from Leba ena Police and other chase games.
- [ ] Given the pass-1 or catalogue summary, when Demo/Pepsi is described, then it is not presented as a fully documented game.

## 11. Unverified, disputed or missing information

- No complete ruleset was found. The three sources give only a premise.
- The name change from Demo to Pepsi is reported as “some say” by The Reporter and repeated by allaboutethio. The political explanation (EPRP's *Democracia*) is plausible but not officially documented.
- The number of players, field size, ball type, cork count and cork layout are unknown.
- It is not known whether the ball is thrown at players, rolled, carried, or used only to tag a base.
- It is not known whether players can be eliminated, frozen, jailed or revived.
- It is not known how a winner is determined, or whether the game has a winner at all.
- The game's age range, gender composition, seasonality and regional distribution are undocumented.
- The relationship between Demo/Pepsi and other Ethiopian chase games is unknown.
- The Amharic spellings ደሞ and ፔፕሲ are best-effort and should be confirmed.
