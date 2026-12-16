import type { GameDefinition } from '../../types/game';
import {
  ADDIS_FORTUNE_URL,
  HABESHA_HISTORY_URL,
  HOCKEY_MUSEUM_URL,
  HORNIMAN_URL,
  KAS_URL,
  SEWASEW_URL,
} from './constants';

export const gennaMetadata = {
  id: 'genna',
  title: 'Genna (ገና)',
  altNames: ['Gänna', 'Yägena chäwata', 'የገና ጨዋታ', 'Genna hockey'],
  category: 'field ball game / folk hockey',
  region: 'Ethiopian highlands, especially Amhara and Shewa · Christmas to Timket season',
  players: '1 player vs deterministic AI · two teams',
  summary: 'Lead a team with curved sticks and a centre rur in two clearly separated profiles: traditional open-field play with a captains’ stick tap and agreed endings, or the modern 10 v 10 exhibition with timed halves, extra time and three penalties per side.',
  evidence: 'strong',
  evidenceNote: 'Strong evidence for Genna’s cultural role and the modern exhibition format; moderate evidence for traditional details. Village team size, field dimensions, duration, goal geometry and fouls were never one fixed written code.',
  rulesProfiles: [
    {
      id: 'traditional-open-field',
      name: 'Traditional open-field',
      description: 'Documented captains’ stick-tap opening, centre ball, curved-stick striking and passing, one point per goal, centre/team-half restarts and an agreed target or timed ending with draws. Default 7 v 7 with 5/7/9 digital choices; no offside, cards or invented fixed traditional foul code.',
      reconstruction: true,
    },
    {
      id: 'modern-exhibition',
      name: 'Modern exhibition',
      description: 'The separately labelled festival/display format: 10 v 10 on 90 × 45 m, two 30-minute halves, a 10-minute half-time, 20 minutes of extra time when tied, then three penalty shots per side. A still-level shootout draws because no further procedure is documented.',
      reconstruction: true,
    },
  ],
  reconstructionNote: 'Two profiles are deliberately not blended. Traditional play retains only documented customs and permits agreed goal/time endings and draws; default 7 v 7, alternative 5/9-side choices, 72 × 36 digital field coordinates, 12 m goal mouth, rebounds, stick reach, fixed-step arcade physics, starting-hit spacing and brief AI reaction delay, shield control and deterministic teammate/opponent AI are digital simplifications, not historical measurements or rules. The captains’ animation is a presentation of the documented stick ritual. Modern exhibition uses the reported 90 × 45 m format rather than silently substituting the secondary 100 × 50 m account. Clock controls at 1×, 12× and 60× accelerate match time and half-time only, never player/ball physics; they are digital pace controls, not traditional time compression. Extra time is one continuous 20-minute digital period because no interval within it is documented, and there is no golden goal. Exhibition-only goalkeeper positioning is a digital role choice; no special traditional goalkeeper is assigned. Penalty placement and deterministic keeper dives are an arcade interface for the reported three shots per side. All six shots occur; if the shootout remains level, the result is a draw rather than an invented sudden-death rule. No hand-ball or deliberate opponent-strike control is offered, and no complete foul/discipline code is claimed.',
  sources: [
    {
      title: 'Encyclopaedia Aethiopica — “Gänna” (Habesha History)',
      url: HABESHA_HISTORY_URL,
      supports: 'Definition, Christmas-season timing, curved-stick and ball equipment, team play and social setting.',
    },
    {
      title: 'The Hockey Museum — Genna Hockey, Ethiopia',
      url: HOCKEY_MUSEUM_URL,
      supports: 'Modern exhibition team size, 90 × 45 m field, 30-minute halves, 10-minute half-time, 20-minute overtime and three penalty shots per side.',
    },
    {
      title: 'Addis Fortune — Ethiopian Christmas Hockey / Yegena Chewata',
      url: ADDIS_FORTUNE_URL,
      supports: 'Contemporary practice, naming, festive context and team organisation.',
    },
    {
      title: 'Konrad-Adenauer-Stiftung Ethiopia — Ye Gena Chewata',
      url: KAS_URL,
      supports: 'Description of ye gena chewata and its Christmas cultural role.',
    },
    {
      title: 'Horniman Museum — curved wooden genna stick',
      url: HORNIMAN_URL,
      supports: 'Material culture and the curved wooden stick; it does not supply a complete rule code.',
    },
    {
      title: 'Encyclopaedia Aethiopica — Games (Sewasew)',
      url: SEWASEW_URL,
      supports: 'Genna’s place within the Ethiopian game taxonomy.',
    },
  ],
} as const satisfies Omit<GameDefinition, 'load'>;
