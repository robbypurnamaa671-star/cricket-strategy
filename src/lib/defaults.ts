// Starter content so the app is useful on first launch. Example items can be edited or deleted.
import { DEFAULT_RULES, fielderFromKey } from './field'
import type {
  AppData, BattingPlan, BowlingProfile, Formation, FormationCategory, Format, MatchPlan, OverPlan, Player, Prefs, Scenario, Team,
} from './types'

export const DATA_VERSION = 1

export const DEFAULT_PREFS: Prefs = {
  theme: 'dark',
  defaultFormat: 't20',
  showLabels: true,
  showRing: true,
  markerText: 'position',
  bookmarks: [],
  onboarded: false,
}

const T0 = Date.UTC(2026, 11, 1)

function preset(id: string, name: string, category: FormationCategory, format: Format | 'any', description: string, keys: string[]): Formation {
  return {
    id,
    name,
    category,
    format,
    description,
    hand: 'R',
    fielders: ['wk', 'bowler', ...keys].map((k, i) => ({ ...fielderFromKey(k, 'R'), id: `${id}-${i}` })),
    builtIn: true,
    createdAt: T0,
    updatedAt: T0,
  }
}

export const PRESET_FORMATIONS: Formation[] = [
  preset('ex-f-balanced', 'Balanced standard field', 'middle', 'any',
    'A neutral starting point: one slip, a full ring and two fielders back for the edges and glances.',
    ['slip1', 'point', 'cover', 'midoff', 'midon', 'midwicket', 'squareleg', 'fineleg', 'thirdman']),
  preset('ex-f-newball', 'New-ball attack (pace)', 'pace', 'test',
    'Three slips and a gully for the moving ball. Cover, mid-off and mid-on block the drive; fine leg saves the glance.',
    ['slip1', 'slip2', 'slip3', 'gully', 'cover', 'midoff', 'midon', 'squareleg', 'fineleg']),
  preset('ex-f-test-attack', 'Close-catching attack', 'attacking', 'test',
    'Slips, gully and a short leg to put pressure on a new batter. Leaves big gaps in front of square.',
    ['slip1', 'slip2', 'slip3', 'gully', 'shortleg', 'cover', 'midoff', 'midon', 'fineleg']),
  preset('ex-f-t20-pp', 'T20 powerplay (2 out)', 'powerplay', 't20',
    'Fits the overs 1\u20136 limit of two fielders outside the circle: third man and deep square leg back, one slip, a tight ring.',
    ['slip1', 'point', 'cover', 'midoff', 'midon', 'midwicket', 'shortfine', 'thirdman', 'deepsquareleg']),
  preset('ex-f-odi-middle', 'ODI middle overs, spin (4 out)', 'spin', 'odi',
    'Overs 11\u201340: four boundary riders with the spinner. Singles are on offer; boundaries are not.',
    ['point', 'cover', 'midwicket', 'squareleg', 'shortfine', 'longoff', 'longon', 'deepmidwicket', 'deeppoint']),
  preset('ex-f-t20-death', 'T20 death overs (5 out)', 'death', 't20',
    'For a yorker-and-slower-ball plan after the powerplay: five on the rope covering straight and square hits.',
    ['point', 'extracover', 'midwicket', 'shortfine', 'thirdman', 'deepcover', 'longoff', 'longon', 'deepmidwicket']),
  preset('ex-f-spin-attack', 'Attacking off-spin', 'spin', 'test',
    'Slip, silly point and short leg for bat-pad chances, with a deep mid-wicket for the slog-sweep.',
    ['slip1', 'sillypoint', 'shortleg', 'point', 'midoff', 'midon', 'midwicket', 'squareleg', 'deepmidwicket']),
  preset('ex-f-defensive', 'Defensive spread (no circle limit)', 'defensive', 'test',
    'Six on the boundary to dry up the runs against a set batter. Only legal where no circle restriction applies.',
    ['point', 'cover', 'midwicket', 'deeppoint', 'deepcover', 'longoff', 'longon', 'deepmidwicket', 'fineleg']),
  preset('ex-f-boundary', 'Boundary protection (5 out)', 'boundary', 'odi',
    'Overs 41\u201350: the full five on the rope, four inside to stop the easy single.',
    ['point', 'cover', 'midwicket', 'shortfine', 'deepcover', 'longoff', 'longon', 'deepmidwicket', 'deepsquareleg']),
]

const P = (id: string, name: string, jersey: string, role: Player['role'], bat: Player['bat'], bowl: Player['bowl'], notes = ''): Player =>
  ({ id, name, jersey, role, bat, bowl, notes })

export const SAMPLE_TEAM: Team = {
  id: 'ex-team',
  name: 'Riverside CC',
  shortName: 'RCC',
  color: '#16a34a',
  players: [
    P('ex-p1', 'Arjun Mehta', '7', 'batter', 'R', 'none', 'Strong off the back foot.'),
    P('ex-p2', 'Tom Hayes', '18', 'batter', 'L', 'none', 'Attacks the new ball.'),
    P('ex-p3', 'Sam Okafor', '4', 'batter', 'R', 'rob', 'Captain. Reads spin well.'),
    P('ex-p4', 'Daniel Price', '23', 'keeper-batter', 'R', 'none'),
    P('ex-p5', 'Ravi Kumar', '10', 'batter', 'R', 'leg'),
    P('ex-p6', 'Jake Wilson', '33', 'all-rounder', 'L', 'lm', 'Clean striker at the death.'),
    P('ex-p7', 'Imran Sheikh', '9', 'all-rounder', 'R', 'sla'),
    P('ex-p8', 'Chris Barnes', '14', 'bowler', 'R', 'rf'),
    P('ex-p9', 'Liam Foster', '11', 'bowler', 'L', 'lf'),
    P('ex-p10', 'Nikhil Rao', '27', 'bowler', 'R', 'rob'),
    P('ex-p11', 'Owen Clarke', '5', 'bowler', 'R', 'rm'),
    P('ex-p12', 'Ben Turner', '21', 'batter', 'R', 'none'),
    P('ex-p13', 'Kofi Mensah', '19', 'bowler', 'R', 'leg'),
    P('ex-p14', 'Harry Lane', '3', 'wicketkeeper', 'R', 'none'),
  ],
  captainId: 'ex-p3',
  keeperId: 'ex-p4',
  lineups: [
    {
      id: 'ex-lineup',
      name: 'First XI',
      xi: ['ex-p1', 'ex-p2', 'ex-p3', 'ex-p4', 'ex-p5', 'ex-p6', 'ex-p7', 'ex-p8', 'ex-p9', 'ex-p10', 'ex-p11'],
      reserves: ['ex-p12', 'ex-p13', 'ex-p14'],
    },
  ],
  activeLineupId: 'ex-lineup',
  createdAt: T0,
  updatedAt: T0,
}

const bp = (o: Partial<BattingPlan> & Pick<BattingPlan, 'id' | 'title' | 'batterName'>): BattingPlan => ({
  teamId: 'ex-team', hand: 'R', position: 1, role: 'opener', format: 't20', powerplay: '', middle: '', death: '',
  zones: [], strengths: '', weaknesses: '', notes: '', createdAt: T0, updatedAt: T0, ...o,
})

export const SAMPLE_BATTING: BattingPlan[] = [
  bp({
    id: 'ex-bp1', title: 'Arjun \u2013 T20 opener', playerId: 'ex-p1', batterName: 'Arjun Mehta', position: 1, role: 'opener',
    powerplay: 'Use the field restrictions: punch through cover and point when the ball is short or wide. Target 35\u201345 in the six overs with Tom.',
    middle: 'Rotate strike against spin; sweep only when the ball pitches outside leg.',
    death: 'If still in, stay deep in the crease and back yourself to clear mid-wicket.',
    zones: ['point', 'cover', 'square-leg'], strengths: 'Cut and pull. Fast between the wickets.',
    weaknesses: 'Full inswing early on. Can be tied down by a tight off-stump line.', notes: 'Takes first strike.',
  }),
  bp({
    id: 'ex-bp2', title: 'Tom \u2013 powerplay aggressor', playerId: 'ex-p2', batterName: 'Tom Hayes', hand: 'L', position: 2, role: 'aggressive',
    powerplay: 'Licence to attack from ball one while the two-fielder limit applies. Lofted drives over mid-off.',
    middle: 'Pick one bowler per spell to attack; respect the best bowler.',
    death: 'Usually out by now; if not, target the shorter boundary.',
    zones: ['cover', 'long-off', 'third-man'], strengths: 'Drives on the up, strong square of the wicket.',
    weaknesses: 'Short ball into the body. Off-spin turning away.',
  }),
  bp({
    id: 'ex-bp3', title: 'Jake \u2013 finisher', playerId: 'ex-p6', batterName: 'Jake Wilson', hand: 'L', position: 6, role: 'finisher',
    powerplay: 'Not expected to bat in the powerplay. If early collapse, rebuild with the anchor.',
    middle: 'Take 10\u201312 balls to settle, run hard, target the weaker spinner.',
    death: 'Clear the front leg for long-on and deep mid-wicket. Look for the wide yorker and use the pace.',
    zones: ['long-on', 'mid-wicket', 'fine-leg'], strengths: 'Power down the ground, calm under pressure.',
    weaknesses: 'Wide yorker outside off; slower bouncer.',
  }),
]

const bw = (o: Partial<BowlingProfile> & Pick<BowlingProfile, 'id' | 'bowlerName'>): BowlingProfile => ({
  teamId: 'ex-team', style: 'rf', role: 'new-ball', line: 'outside-off', length: 'good', variations: [],
  powerplay: '', middle: '', death: '', defensive: '', attacking: '', targets: '', notes: '', createdAt: T0, updatedAt: T0, ...o,
})

export const SAMPLE_BOWLING: BowlingProfile[] = [
  bw({
    id: 'ex-bw1', playerId: 'ex-p8', bowlerName: 'Chris Barnes', style: 'rf', role: 'new-ball', line: 'outside-off', length: 'good',
    variations: ['Outswinger', 'Wobble seam', 'Bouncer'],
    powerplay: 'Two overs up front looking for swing, slip in. Third over held back for over 6.',
    death: 'One over at most; mix yorkers with the bouncer.',
    attacking: 'Full on the fourth stump, two slips, make them drive.',
    defensive: 'Back of a length into the body with fine leg and deep square back.',
    targets: 'Tom-type left-handers: angle across with the outswinger.',
  }),
  bw({
    id: 'ex-bw2', playerId: 'ex-p9', bowlerName: 'Liam Foster', style: 'lf', role: 'death', line: 'stumps', length: 'yorker',
    variations: ['Yorker', 'Wide yorker', 'Slower ball', 'Inswinger'],
    powerplay: 'Bring the ball back into right-handers early. Full and straight.',
    death: 'Wide yorker with deep point and third man back; slower ball into the pitch when the batter moves across.',
    defensive: 'Wide yorker outside off to a packed off-side boundary.',
    targets: 'Right-handers looking to free their arms.',
  }),
  bw({
    id: 'ex-bw3', playerId: 'ex-p10', bowlerName: 'Nikhil Rao', style: 'rob', role: 'holding-spinner', line: 'off-stump', length: 'good',
    variations: ['Arm ball', 'Carrom ball', 'Flat & quick'],
    middle: 'Four straight overs through the middle; quick, flat, stump to stump. Long-on and deep mid-wicket back.',
    attacking: 'Slip and short leg against a new batter; give it more air.',
    targets: 'Left-handers: turning away, invite the drive to long-off.',
  }),
  bw({
    id: 'ex-bw4', playerId: 'ex-p7', bowlerName: 'Imran Sheikh', style: 'sla', role: 'attacking-spinner', line: 'off-stump', length: 'good',
    variations: ['Arm ball', 'Loop & flight', 'Slider'],
    middle: 'Partner Nikhil from the other end. Change pace rather than line.',
    targets: 'Right-handers trying to hit against the turn.',
  }),
  bw({
    id: 'ex-bw5', playerId: 'ex-p11', bowlerName: 'Owen Clarke', style: 'rm', role: 'containing', line: 'off-stump', length: 'back-of-length',
    variations: ['Cutter', 'Knuckle ball', 'Slower bouncer'],
    middle: 'Cutters into the pitch, hard to hit square.',
    death: 'Slower balls to the bigger side of the ground.',
  }),
]

const OVER_ORDER = ['ex-bw1', 'ex-bw2', 'ex-bw1', 'ex-bw5', 'ex-bw2', 'ex-bw1', 'ex-bw3', 'ex-bw4', 'ex-bw3', 'ex-bw5', 'ex-bw4', 'ex-bw3', 'ex-bw4', 'ex-bw3', 'ex-bw4', 'ex-bw5', 'ex-bw1', 'ex-bw2', 'ex-bw5', 'ex-bw2']

export const SAMPLE_OVER_PLAN: OverPlan = {
  id: 'ex-op1',
  name: 'T20 bowling plan \u2013 standard',
  format: 't20',
  overs: 20,
  teamId: 'ex-team',
  slots: OVER_ORDER.map((profileId, i) => {
    const over = i + 1
    const intent = over <= 6 ? (over <= 2 ? 'Swing, attack the stumps' : 'Hit the deck, protect the ring') : over <= 15 ? 'Dot-ball pressure, 4 out' : 'Yorkers and slower balls'
    const formationId = over <= 6 ? 'ex-f-t20-pp' : over >= 16 ? 'ex-f-t20-death' : undefined
    return { over, profileId, intent, formationId }
  }),
  notes: 'Nobody bowls consecutive overs; maximum four overs each in T20. Swap Owen and Imran if the pitch is turning.',
  createdAt: T0,
  updatedAt: T0,
}

const sc = (o: Partial<Scenario> & Pick<Scenario, 'id' | 'title' | 'type' | 'side'>): Scenario => ({
  format: 't20', score: '', target: '', overs: '', wickets: '', situation: '', objective: '', strategy: '',
  battingPlanIds: [], bowlingProfileIds: [], coachingNotes: '', example: true, createdAt: T0, updatedAt: T0, ...o,
})

export const SAMPLE_SCENARIOS: Scenario[] = [
  sc({
    id: 'ex-s1', title: 'Defending 128 in a T20', type: 'defend-low', side: 'bowling', score: '128/9', overs: '20', target: '129',
    situation: 'Low-scoring pitch, some grip for spin. Opposition bat deep.',
    objective: 'Take two wickets in the first four overs and keep the required rate climbing.',
    strategy: 'Open with pace and a slip; bring Nikhil on in over 3 if the new ball is not swinging. Attack with catchers rather than saving runs early: a low total is defended with wickets.',
    bowlingProfileIds: ['ex-bw1', 'ex-bw3'], formationId: 'ex-f-t20-pp',
    coachingNotes: 'Body language matters. One wicket brings the target into question.',
  }),
  sc({
    id: 'ex-s2', title: 'Chasing 185 in a T20', type: 'chase-high', side: 'batting', target: '185', overs: '20',
    situation: 'Good batting pitch, short leg-side boundary.',
    objective: '55+ in the powerplay with no more than one wicket down; 9 an over through the middle; 60 off the last five.',
    strategy: 'Tom attacks from ball one; Arjun rotates. Pick off the weaker fifth bowler. Keep Jake in reserve for overs 15\u201320.',
    battingPlanIds: ['ex-bp1', 'ex-bp2', 'ex-bp3'],
    coachingNotes: 'Check the required rate at the end of each phase, not every ball.',
  }),
  sc({
    id: 'ex-s3', title: 'Shutting down boundaries, overs 41\u201350', type: 'protect-boundaries', side: 'bowling', format: 'odi', overs: '10 left', score: '245/4',
    situation: 'Two set batters, the opposition looking for 330.',
    objective: 'Concede fewer than 80 in the last ten overs.',
    strategy: 'Five on the rope. Wide yorker with the off-side boundary covered; slower ball into the pitch to the bigger side. Bowl to the field.',
    bowlingProfileIds: ['ex-bw2', 'ex-bw5'], formationId: 'ex-f-boundary',
  }),
  sc({
    id: 'ex-s4', title: 'New ball on a green pitch', type: 'early-wickets', side: 'bowling', format: 'test',
    situation: 'Overcast morning, grass on the pitch, first session.',
    objective: 'Two or three wickets before lunch.',
    strategy: 'Full length, fourth-stump line, three slips and a gully. Be patient: let the batter play and miss rather than chasing the edge with short balls.',
    bowlingProfileIds: ['ex-bw1'], formationId: 'ex-f-newball',
  }),
  sc({
    id: 'ex-s5', title: 'Quietening a hard-hitting opener', type: 'aggressive-batter', side: 'bowling',
    situation: 'Opposition opener has 30 off 12 balls, strong through mid-wicket.',
    objective: 'Cut off the leg-side scoring and make them hit against the field.',
    strategy: 'Bowl wide of off stump with deep point and third man back. Change pace every ball. A spinner turning away is an option.',
    formationId: 'ex-f-t20-pp', bowlingProfileIds: ['ex-bw2', 'ex-bw3'],
  }),
  sc({
    id: 'ex-s6', title: 'Batting against two spinners', type: 'vs-spin', side: 'batting', format: 'odi', overs: '11\u201330',
    situation: 'Ball turning, ring of fielders saving the single.',
    objective: 'Keep the run rate above 5 without losing wickets to the sweep.',
    strategy: 'Use the feet early to change the length; sweep only the ball outside leg; take the single to long-on and long-off each over.',
    battingPlanIds: ['ex-bp1'],
  }),
  sc({
    id: 'ex-s7', title: 'Seeing off a fast spell', type: 'vs-pace', side: 'batting', format: 'test',
    situation: 'Hostile spell, bouncers, two men out for the hook.',
    objective: 'Survive the spell; runs will come later.',
    strategy: 'Leave anything outside off; duck or sway under the short ball rather than hooking into the trap. Keep strike rotation simple.',
  }),
  sc({
    id: 'ex-s8', title: 'Rebuilding at 30/3', type: 'build-innings', side: 'batting', format: 'local', overs: '30', score: '30/3 after 8',
    situation: 'Early collapse in a 30-over club game.',
    objective: 'A 60-run partnership before the 20th over without another wicket.',
    strategy: 'Singles every over, punish only the bad ball. Set mini-targets of 5 overs at a time.',
    battingPlanIds: ['ex-bp3'],
  }),
  sc({
    id: 'ex-s9', title: '60 off the last five', type: 'accelerate', side: 'batting', overs: '15', score: '120/4',
    situation: 'Two set batters, the opposition with two overs left from its best bowler.',
    objective: '60 runs from overs 16\u201320.',
    strategy: 'Take a calculated risk against the weakest bowler; milk the best bowler for singles. Jake targets the short boundary.',
    battingPlanIds: ['ex-bp3'],
  }),
]

export const SAMPLE_MATCH: MatchPlan = {
  id: 'ex-m1',
  title: 'League match vs Hillside Strikers',
  opponent: 'Hillside Strikers',
  format: 't20',
  date: '',
  venue: 'Home ground',
  teamId: 'ex-team',
  lineupId: 'ex-lineup',
  battingOrder: SAMPLE_TEAM.lineups[0].xi.slice(),
  overPlanId: 'ex-op1',
  bowlingNotes: 'If we bowl first, Liam and Chris share the new ball. Nikhil comes on at over 7.',
  formationIds: ['ex-f-t20-pp', 'ex-f-odi-middle', 'ex-f-t20-death'],
  scenarioIds: ['ex-s1', 'ex-s2'],
  opponentNotes: 'Their No. 3 is a strong sweeper. Their openers struggle against left-arm pace.',
  conditions: 'Dry pitch, short boundary on the leg side from the pavilion end.',
  tacticalNotes: 'Win the toss: bat first if the pitch looks dry. Captain sets fields; vice-captain watches the over rate.',
  archived: false,
  createdAt: T0,
  updatedAt: T0,
}

export function createDefaultData(): AppData {
  // structuredClone keeps the module-level samples untouched
  return structuredClone({
    version: DATA_VERSION,
    prefs: DEFAULT_PREFS,
    rules: DEFAULT_RULES,
    teams: [SAMPLE_TEAM],
    formations: PRESET_FORMATIONS,
    battingPlans: SAMPLE_BATTING,
    bowlingProfiles: SAMPLE_BOWLING,
    overPlans: [SAMPLE_OVER_PLAN],
    scenarios: SAMPLE_SCENARIOS,
    matchPlans: [SAMPLE_MATCH],
  })
}

export function createEmptyData(): AppData {
  return structuredClone({
    version: DATA_VERSION,
    prefs: { ...DEFAULT_PREFS, onboarded: true },
    rules: DEFAULT_RULES,
    teams: [],
    formations: [],
    battingPlans: [],
    bowlingProfiles: [],
    overPlans: [],
    scenarios: [],
    matchPlans: [],
  })
}
