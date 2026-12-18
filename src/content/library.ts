// Built-in strategy library. Everything here ships with the app and works offline.
// "Tactic" content is general coaching guidance; regulations are kept to the separate
// rules topic, which says where they come from and that competitions vary.

export interface LibCategory {
  id: string
  title: string
  blurb: string
}

export interface Topic {
  id: string
  category: string
  title: string
  summary: string
  purpose: string
  when: string
  examples: string[]
  pros: string[]
  cons: string[]
  formationId?: string // opens the matching example field on the board
  special?: 'positions' | 'rules'
}

export const LIB_CATEGORIES: LibCategory[] = [
  { id: 'positions', title: 'Fielding positions', blurb: 'Where every position is and what it is for.' },
  { id: 'formations', title: 'Fielding formations', blurb: 'Attacking, defensive and balanced fields.' },
  { id: 'batting', title: 'Batting approaches', blurb: 'Roles, tempo and building an innings.' },
  { id: 'bowling', title: 'Bowling tactics', blurb: 'Lines, lengths, plans and matchups.' },
  { id: 'powerplay', title: 'Powerplay strategy', blurb: 'Using and attacking the fielding restrictions.' },
  { id: 'death', title: 'Death-over strategy', blurb: 'Finishing an innings with bat and ball.' },
  { id: 'spin', title: 'Spin bowling tactics', blurb: 'Flight, pace and fields for spinners.' },
  { id: 'pace', title: 'Fast bowling tactics', blurb: 'Swing, seam, bounce and the short ball.' },
  { id: 'captaincy', title: 'Captaincy decisions', blurb: 'Toss, bowling changes and field setting.' },
  { id: 'awareness', title: 'Match awareness', blurb: 'Reading the game situation.' },
  { id: 'rules', title: 'Rules & restrictions', blurb: 'What the regulations say, and where they vary.' },
]

export const TOPICS: Topic[] = [
  // ---------- positions ----------
  {
    id: 'positions-guide', category: 'positions', title: 'Fielding positions guide', special: 'positions',
    summary: 'Every common position, shown on the field. Positions are named for a right-handed batter; for a left-hander the whole field is mirrored.',
    purpose: 'A shared vocabulary lets a captain move a fielder with one word.',
    when: 'Learning the game, briefing a new team-mate, or labelling a plan.',
    examples: ['"Deep" or "long" means near the boundary; "short" or "silly" means very close to the bat.', '"Fine" means closer to the line of the pitch behind the batter; "square" means level with the batter.'],
    pros: ['Positions are standard across all formats.'],
    cons: ['Exact spots vary with pitch, bowler and batter; treat the dots as typical, not fixed.'],
  },
  {
    id: 'pos-off-leg', category: 'positions', title: 'Off side, leg side and "behind square"',
    summary: 'The off side is the side the batter faces in their stance; the leg (or on) side is behind their legs. For a right-hander facing the bowler, the off side is to their right.',
    purpose: 'Most field placements and many regulations are described in terms of off side, leg side and square.',
    when: 'Every field you set. On this board, the off side for a right-hander is on the left of the screen, as in the TV view from behind the bowler.',
    examples: ['A batter who drives well is fed on the off side; a strong leg-side player is starved with an off-side line.', '"Behind square on the leg side" covers fine leg, leg slip, leg gully and short fine leg.'],
    pros: ['Lets you balance the field: e.g. "6\u20133 off-side field" means six on the off side, three on the leg side.'],
    cons: ['Everything flips for a left-hander. Use the board\u2019s mirror button when a left-hander is on strike.'],
  },
  {
    id: 'pos-catching', category: 'positions', title: 'Catching positions',
    summary: 'Slips, gully, short leg, silly point and leg slip are close catchers that wait for edges and bat-pad chances.',
    purpose: 'Turn a false shot into a wicket.',
    when: 'New ball, a new batter at the crease, a spinner getting turn, or when defending is not needed.',
    examples: ['Three slips and a gully with a swinging new ball.', 'Short leg and silly point for an off-spinner bowling to a right-hander on a turning pitch.'],
    pros: ['Creates wicket chances and pressure.', 'Close fielders can unsettle batters.'],
    cons: ['Each catcher is one fewer fielder saving runs.', 'Short leg and silly point need helmets and quick reactions.'],
  },

  // ---------- formations ----------
  {
    id: 'form-attacking', category: 'formations', title: 'Attacking fields', formationId: 'ex-f-test-attack',
    summary: 'Several catchers around the bat with the outfield left open. The aim is wickets, not saving runs.',
    purpose: 'Maximise the chance that a mistake becomes a dismissal.',
    when: 'Early in an innings, with a new batter, when the ball is swinging or turning, or when you need wickets to win.',
    examples: ['Test cricket, first hour: three slips, gully, short leg.', 'Limited overs: an extra slip in the first two overs when the ball moves.'],
    pros: ['Creates chances.', 'Signals intent and builds pressure.'],
    cons: ['Boundaries leak through the gaps.', 'Restricted in limited-overs powerplays only by the number of fielders allowed out, but the gaps still cost runs.'],
  },
  {
    id: 'form-defensive', category: 'formations', title: 'Defensive fields', formationId: 'ex-f-defensive',
    summary: 'Fielders spread to save boundaries and cut off the batter\u2019s favourite shots. Singles are conceded.',
    purpose: 'Slow the scoring rate and make the batter take risks to score boundaries.',
    when: 'A set batter is scoring freely, the bowler needs a breather, or the total is being defended late in the innings.',
    examples: ['Sweeper (deep cover) and deep mid-wicket to a set batter in the middle overs.', 'Six-man boundary field in a Test to slow a declaration push.'],
    pros: ['Limits boundaries.', 'Buys time for a bowling change.'],
    cons: ['Few wicket chances.', 'Easy singles let batters rotate strike and settle.', 'In limited-overs cricket the circle limits cap how defensive you can be.'],
  },
  {
    id: 'form-balanced', category: 'formations', title: 'Balanced and ring fields', formationId: 'ex-f-balanced',
    summary: 'A ring of fielders saving the single plus one or two catchers and a couple of boundary riders.',
    purpose: 'Build dot-ball pressure while keeping a wicket chance.',
    when: 'Most of a limited-overs innings, and when a new bowler is settling in.',
    examples: ['One slip, point, cover, mid-off, mid-on, mid-wicket, square leg, fine leg, third man.'],
    pros: ['Flexible: easy to move one fielder to attack or defend.'],
    cons: ['Can feel passive against an aggressive batter.'],
  },
  {
    id: 'form-off-leg-theory', category: 'formations', title: 'Off-side and leg-side heavy fields',
    summary: 'Loading one side of the field and bowling to it, for example a 7\u20132 off-side field for a bowler aiming outside off stump.',
    purpose: 'Make the batter hit against the field or not at all.',
    when: 'The bowler can hold a consistent line; the batter is strong on one side.',
    examples: ['Wide-yorker plan at the death with deep point, deep cover and third man back.', 'Short-ball plan with fine leg and deep square back (watch the two-behind-square limit).'],
    pros: ['Cuts off scoring areas.', 'Easy for bowlers to understand.'],
    cons: ['One loose ball on the wrong side goes for four.', 'Leg-side limits apply: no more than two behind square on the leg side in any match, and in ICC limited-overs cricket no more than five on the leg side.'],
  },

  // ---------- batting ----------
  {
    id: 'bat-roles', category: 'batting', title: 'Batting roles in a line-up',
    summary: 'Openers face the new ball, the top order sets the platform, anchors bat long, finishers close the innings, and all-rounders bat where the situation needs them.',
    purpose: 'Each batter knows their job, so the side does not all attack or all defend at once.',
    when: 'Picking the XI and setting the batting order.',
    examples: ['T20: one aggressive opener with one who rotates strike.', 'ODI: an anchor at No. 3 so the innings does not collapse.'],
    pros: ['Clear responsibilities.', 'Easier to plan around matchups.'],
    cons: ['Roles must be flexible when early wickets fall.'],
  },
  {
    id: 'bat-anchor', category: 'batting', title: 'Building an innings (anchor role)',
    summary: 'Bat long, rotate the strike, and attack only the bad ball until the partnership is established.',
    purpose: 'Keep wickets in hand for a late acceleration.',
    when: 'After early wickets, on difficult pitches, or in longer formats.',
    examples: ['Set five-over targets (e.g. 25 runs, no wickets).', 'Take the single to the sweeper rather than trying to hit over the top.'],
    pros: ['Reduces collapse risk.', 'Frees team-mates to attack.'],
    cons: ['Too slow a start can leave too much for the finishers.'],
  },
  {
    id: 'bat-chasing', category: 'batting', title: 'Chasing a target',
    summary: 'Break the target into phases and keep the required rate within reach while preserving wickets.',
    purpose: 'Turn a large number into small achievable goals.',
    when: 'Batting second in limited-overs cricket.',
    examples: ['185 in T20: 55 in the powerplay, about 75 in overs 7\u201315, 55 off the last five.', 'Identify the weakest bowler and plan to score most off them.'],
    pros: ['Removes panic.', 'Gives the dug-out a clear checkpoint each phase.'],
    cons: ['Plans fall apart if two wickets fall together; agree a plan B.'],
  },
  {
    id: 'bat-vs-spin', category: 'batting', title: 'Playing spin',
    summary: 'Use your feet to change the length, sweep balls pitching outside leg, and work singles into the gaps.',
    purpose: 'Stop the spinner from settling into a rhythm.',
    when: 'Middle overs and on turning pitches.',
    examples: ['Step out to a flighted ball to hit it on the full.', 'Sweep or reverse-sweep to disturb the field.'],
    pros: ['Forces the captain to change the field.', 'Ones and twos keep the scoreboard moving.'],
    cons: ['Stumping and bat-pad risk.', 'Sweeping straight balls risks lbw.'],
  },
  {
    id: 'bat-vs-pace', category: 'batting', title: 'Playing fast bowling',
    summary: 'Judge what to leave, play late and under the eyes, and punish width and short balls only when set.',
    purpose: 'Survive the new ball and good spells without giving catches behind.',
    when: 'Opening, against a fresh fast bowler, or a short-ball plan.',
    examples: ['Leave anything outside off early in the innings.', 'Duck or sway under the bouncer when two men are out for the hook.'],
    pros: ['Tires the bowler and sets up easier batting later.'],
    cons: ['Over-cautious play builds pressure in limited-overs games.'],
  },

  // ---------- bowling ----------
  {
    id: 'bowl-line-length', category: 'bowling', title: 'Line and length',
    summary: 'Line is where the ball travels across the pitch (off stump, leg stump, wide); length is where it pitches (yorker, full, good, short).',
    purpose: 'A consistent line and length lets the captain set a field that matches.',
    when: 'Every ball. The stock ball is the one you can bowl under pressure.',
    examples: ['"Fourth stump, good length" for a seamer looking for the edge.', 'Wide yorker to a batter backing away at the death.'],
    pros: ['Predictable for your own fielders.', 'Builds dot balls.'],
    cons: ['Too predictable for good batters; mix in variations.'],
  },
  {
    id: 'bowl-plans', category: 'bowling', title: 'Bowling plans and matchups',
    summary: 'Plan who bowls to whom: e.g. off-spin to left-handers (ball turning away), left-arm pace angled into right-handers.',
    purpose: 'Use the bowler whose strengths match the batter\u2019s weaknesses.',
    when: 'Planning the bowling order and making changes during the innings.',
    examples: ['Hold back the leg-spinner until a weaker player of wrist-spin comes in.', 'Bring the fast bowler back for a new batter.'],
    pros: ['Creates wickets and dot balls.'],
    cons: ['Over-planning can leave the best bowler with overs unused.'],
  },
  {
    id: 'bowl-variations', category: 'bowling', title: 'Variations',
    summary: 'Slower balls, cutters, bouncers, wide yorkers for pace; arm balls, googlies, carrom balls and changes of flight for spin.',
    purpose: 'Disturb the batter\u2019s timing.',
    when: 'Once the batter is set, at the death, or to surprise a new batter.',
    examples: ['Slower ball after two yorkers.', 'Quicker arm ball after three flighted off-breaks.'],
    pros: ['Takes wickets against set batters.'],
    cons: ['A badly bowled variation is often a boundary ball.'],
  },

  // ---------- powerplay ----------
  {
    id: 'pp-fielding', category: 'powerplay', title: 'Bowling in the powerplay', formationId: 'ex-f-t20-pp',
    summary: 'With only two fielders allowed outside the circle in the opening overs (in standard ICC playing conditions), bowlers must hit their lengths and the captain must choose which two boundaries to protect.',
    purpose: 'Take early wickets with the new ball while limiting boundaries through the gaps.',
    when: 'T20 overs 1\u20136 and ODI overs 1\u201310 under ICC men\u2019s playing conditions. Club competitions vary.',
    examples: ['Third man and fine leg back for a seamer; one slip.', 'Deep square leg instead of fine leg for a batter who pulls.'],
    pros: ['Catchers are affordable because runs will come anyway.', 'New-ball swing gives wicket chances.'],
    cons: ['Anything over the ring is four.', 'A loose over can cost 15+.'],
  },
  {
    id: 'pp-batting', category: 'powerplay', title: 'Batting in the powerplay',
    summary: 'Use the fielding restrictions to score boundaries over and through the ring without losing early wickets.',
    purpose: 'Set the platform for the innings.',
    when: 'The opening overs of a limited-overs innings.',
    examples: ['Lofted drive over mid-off when mid-off is up.', 'Run the ball to third man for singles and twos.'],
    pros: ['Easiest time to score boundaries.'],
    cons: ['New ball movement brings edges; losing two wickets early hurts more than scoring slowly.'],
  },

  // ---------- death ----------
  {
    id: 'death-bowling', category: 'death', title: 'Death bowling', formationId: 'ex-f-t20-death',
    summary: 'The final overs of a limited-overs innings, when batters attack every ball. Bowlers rely on yorkers, wide yorkers, slower balls and bouncers, bowled to a field set for that plan.',
    purpose: 'Limit boundaries when batters are taking risks.',
    when: 'T20 overs 16\u201320; ODI overs 41\u201350 (and when five fielders are allowed out).',
    examples: ['Wide yorker with deep point, deep cover and third man back.', 'Slower ball into the pitch to the longer boundary.'],
    pros: ['A clear plan makes execution easier under pressure.'],
    cons: ['A missed yorker becomes a full toss; the margin for error is tiny.'],
  },
  {
    id: 'death-batting', category: 'death', title: 'Finishing an innings',
    summary: 'Finishers pick their matchups, target the shorter boundary, and run hard to turn ones into twos.',
    purpose: 'Maximise runs in the last overs.',
    when: 'Final overs with wickets in hand.',
    examples: ['Clear the front leg to hit full balls over long-on.', 'Ramp or scoop when fine leg is up.'],
    pros: ['Big overs swing matches.'],
    cons: ['Wickets fall often; the incoming batter must be ready to hit immediately.'],
  },

  // ---------- spin ----------
  {
    id: 'spin-attacking', category: 'spin', title: 'Attacking spin', formationId: 'ex-f-spin-attack',
    summary: 'Flight, drift and turn with catchers around the bat: slip, short leg, silly point.',
    purpose: 'Draw the batter into false shots: edges, bat-pad catches, stumpings.',
    when: 'Turning pitch, new batter, or in a Test when the scoring rate does not matter.',
    examples: ['Off-spinner to a right-hander: slip, short leg, silly point, deep mid-wicket for the slog-sweep.'],
    pros: ['Many ways to take wickets.'],
    cons: ['Flighted balls can be hit over the top; keep a deep fielder for the sweep.'],
  },
  {
    id: 'spin-containing', category: 'spin', title: 'Containing spin', formationId: 'ex-f-odi-middle',
    summary: 'Quicker and flatter, stump to stump, with long-on, long-off and a sweeper to stop boundaries.',
    purpose: 'Control the run rate through the middle overs.',
    when: 'Limited-overs middle overs, or to dry up runs in a Test.',
    examples: ['Arm ball and quicker deliveries at the stumps; four boundary riders under ODI middle-overs restrictions.'],
    pros: ['Cheap overs and dot-ball pressure.'],
    cons: ['Fewer wicket chances; batters can milk singles.'],
  },

  // ---------- pace ----------
  {
    id: 'pace-new-ball', category: 'pace', title: 'New-ball swing and seam', formationId: 'ex-f-newball',
    summary: 'Pitch the ball up, on the fourth or fifth stump, and let the swing or seam find the edge.',
    purpose: 'Early wickets while the ball is hard and shiny.',
    when: 'The first overs of an innings, overcast conditions, a green pitch.',
    examples: ['Outswingers to the right-hander with three slips and a gully.', 'Inswinger at the stumps for lbw and bowled.'],
    pros: ['The best time to take wickets.'],
    cons: ['Over-pitching gives easy drives; short balls waste the new ball.'],
  },
  {
    id: 'pace-short-ball', category: 'pace', title: 'The short-ball plan',
    summary: 'A spell of bouncers and short balls at the batter\u2019s body with men out for the hook and pull.',
    purpose: 'Unsettle a batter who is uncomfortable against bounce, or set up a full ball.',
    when: 'A quick bowler, a bouncy pitch, a batter who hooks in the air.',
    examples: ['Fine leg and deep square leg back, short leg in; full ball after three short ones.'],
    pros: ['Can force a mistake or a change of approach.'],
    cons: ['Bouncers per over are limited by playing conditions (e.g. two per over in ICC ODIs, one in ICC T20Is). Only two fielders may be behind square on the leg side.'],
  },

  // ---------- captaincy ----------
  {
    id: 'cap-toss', category: 'captaincy', title: 'Winning the toss',
    summary: 'Bat or bowl depending on pitch, weather, dew, team strengths and the format.',
    purpose: 'Give your side the best conditions.',
    when: 'Before every match.',
    examples: ['Bowl first on a green pitch under cloud.', 'Bat first on a dry pitch likely to turn later.', 'Bowl first if heavy evening dew is expected to make gripping the ball hard in the second innings.'],
    pros: ['Small edge that adds up.'],
    cons: ['Conditions change; do not overthink it.'],
  },
  {
    id: 'cap-changes', category: 'captaincy', title: 'Bowling changes',
    summary: 'Use short spells for fast bowlers, match bowlers to batters, and keep overs in hand for the death.',
    purpose: 'Have the right bowler on at the right time.',
    when: 'Throughout the innings.',
    examples: ['Bring a spinner on immediately for a new left-hander.', 'Keep two overs of your best death bowler for overs 18 and 20.'],
    pros: ['Keeps batters guessing.'],
    cons: ['Changing too often stops bowlers settling.'],
  },
  {
    id: 'cap-field-setting', category: 'captaincy', title: 'Setting the field',
    summary: 'Agree the plan with the bowler first, then set the field for that plan, not for the last shot hit.',
    purpose: 'Bowler and field work together.',
    when: 'Every over; adjust after each batter\u2019s scoring pattern becomes clear.',
    examples: ['"Wide yorker plan" = off-side boundary fielders.', 'Move a fielder before the batter gets used to a gap.'],
    pros: ['Clarity reduces bad balls.'],
    cons: ['Over-reacting to one shot can open a bigger gap.'],
  },

  // ---------- awareness ----------
  {
    id: 'aw-phases', category: 'awareness', title: 'Reading the phases of a game',
    summary: 'Each innings has phases: powerplay, consolidation, acceleration. Know which one you are in.',
    purpose: 'Decide when to attack and when to defend.',
    when: 'Every over: check score, wickets, overs and required rate.',
    examples: ['A T20 side at 40/3 after six overs consolidates for two or three overs.', 'In Tests, the last hour before a new ball is a chance to score.'],
    pros: ['Better decisions under pressure.'],
    cons: ['Rigid phase plans can miss momentum swings.'],
  },
  {
    id: 'aw-conditions', category: 'awareness', title: 'Pitch, weather and ground',
    summary: 'Pitch hardness, grass, cracks, cloud cover, dew and boundary size all change tactics.',
    purpose: 'Adapt plans to the actual day.',
    when: 'Before the match and at each break.',
    examples: ['Short square boundary: bowl straighter and protect that side.', 'Dry, cracked pitch: spinners will matter later.'],
    pros: ['Small adjustments win close games.'],
    cons: ['Reading conditions takes experience; ask the groundskeeper.'],
  },

  // ---------- rules ----------
  {
    id: 'rules-fielding-restrictions', category: 'rules', title: 'Fielding restrictions by format', special: 'rules',
    summary: 'Limits on where fielders may stand. Some come from the Laws of Cricket and apply everywhere; others are competition playing conditions that vary.',
    purpose: 'Know which fields are legal before you plan them.',
    when: 'Every limited-overs match, and the leg-side limit in all cricket.',
    examples: [],
    pros: [],
    cons: [],
  },
]

export const topicById = (id: string) => TOPICS.find((t) => t.id === id)
