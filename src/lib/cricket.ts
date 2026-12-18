import type {
  BattingRole, BowlingRole, BowlingStyle, FormationCategory, Format, Length, Line, PlayerRole, ScenarioType, Zone,
} from './types'

export const FORMATS: { id: Format; label: string; short: string; overs: number | null }[] = [
  { id: 't20', label: 'T20', short: 'T20', overs: 20 },
  { id: 'odi', label: 'One Day (ODI)', short: 'ODI', overs: 50 },
  { id: 'test', label: 'Test / multi-day', short: 'Test', overs: null },
  { id: 'local', label: 'Local / club', short: 'Club', overs: 30 },
]
export const formatLabel = (f: Format | 'any') => (f === 'any' ? 'Any format' : FORMATS.find((x) => x.id === f)?.label ?? f)
export const formatShort = (f: Format | 'any') => (f === 'any' ? 'Any' : FORMATS.find((x) => x.id === f)?.short ?? f)

export const PLAYER_ROLES: Record<PlayerRole, string> = {
  batter: 'Batter',
  bowler: 'Bowler',
  'all-rounder': 'All-rounder',
  wicketkeeper: 'Wicketkeeper',
  'keeper-batter': 'Keeper-batter',
}

export const BOWLING_STYLES: Record<BowlingStyle, string> = {
  none: 'Does not bowl',
  rf: 'Right-arm fast',
  lf: 'Left-arm fast',
  rm: 'Right-arm medium',
  lm: 'Left-arm medium',
  rob: 'Right-arm off-spin',
  sla: 'Left-arm orthodox spin',
  leg: 'Leg-spin',
  lws: 'Left-arm wrist spin',
}
export const isSpin = (s: BowlingStyle) => s === 'rob' || s === 'sla' || s === 'leg' || s === 'lws'

export const BATTING_ROLES: Record<BattingRole, { label: string; hint: string }> = {
  opener: { label: 'Opening batter', hint: 'Sees off the new ball and sets the platform.' },
  aggressive: { label: 'Aggressive batter', hint: 'Takes the attack to the bowlers, accepts more risk.' },
  anchor: { label: 'Anchor batter', hint: 'Bats long, rotates strike and holds the innings together.' },
  middle: { label: 'Middle-order batter', hint: 'Consolidates after early wickets or builds on a good start.' },
  finisher: { label: 'Finisher', hint: 'Closes out the innings with boundaries and smart running.' },
  'all-rounder': { label: 'All-rounder', hint: 'Flexible position; bats to the match situation.' },
  tail: { label: 'Lower order', hint: 'Supports the set batter and adds valuable runs.' },
}

export const BOWLING_ROLES: Record<BowlingRole, { label: string; hint: string }> = {
  'new-ball': { label: 'New-ball bowler', hint: 'Uses swing and seam early to take wickets.' },
  enforcer: { label: 'Enforcer', hint: 'Pace and bounce to unsettle batters.' },
  containing: { label: 'Containing bowler', hint: 'Builds dot-ball pressure with accuracy.' },
  'wicket-taker': { label: 'Strike bowler', hint: 'Brought on to break partnerships.' },
  death: { label: 'Death specialist', hint: 'Yorkers, slower balls and composure late on.' },
  'holding-spinner': { label: 'Holding spinner', hint: 'Controls the run rate through the middle.' },
  'attacking-spinner': { label: 'Attacking spinner', hint: 'Flight, turn and close catchers.' },
  'part-time': { label: 'Part-time option', hint: 'Fills overs and offers a change of pace.' },
}

export const LINES: Record<Line, string> = {
  'off-stump': 'Off stump',
  'outside-off': 'Fourth stump (just outside off)',
  'wide-outside-off': 'Wide outside off',
  stumps: 'At the stumps',
  'leg-stump': 'Leg stump',
  body: 'Into the body',
}

export const LENGTHS: Record<Length, string> = {
  yorker: 'Yorker',
  full: 'Full',
  good: 'Good length',
  'back-of-length': 'Back of a length',
  short: 'Short',
  mixed: 'Mixed / situational',
}

export const VARIATIONS = [
  'Outswinger', 'Inswinger', 'Wobble seam', 'Cutter', 'Knuckle ball', 'Slower ball', 'Slower bouncer',
  'Bouncer', 'Yorker', 'Wide yorker', 'Back-of-hand slower ball',
  'Arm ball', 'Carrom ball', 'Doosra', 'Googly', 'Top-spinner', 'Slider', 'Flipper', 'Flat & quick', 'Loop & flight',
]

export const ZONES: { id: Zone; label: string }[] = [
  { id: 'third-man', label: 'Third man' },
  { id: 'point', label: 'Point' },
  { id: 'cover', label: 'Cover' },
  { id: 'long-off', label: 'Long-off' },
  { id: 'long-on', label: 'Long-on' },
  { id: 'mid-wicket', label: 'Mid-wicket' },
  { id: 'square-leg', label: 'Square leg' },
  { id: 'fine-leg', label: 'Fine leg' },
]

export const CATEGORIES: Record<FormationCategory, { label: string; purpose: string }> = {
  attacking: {
    label: 'Attacking',
    purpose: 'Close catchers (slips, gully, short leg) to create wicket chances. Gaps in the outfield are accepted as the price of pressure.',
  },
  defensive: {
    label: 'Defensive',
    purpose: 'Saves runs. Fielders sit deeper and in the batter\u2019s favourite scoring areas so singles are allowed but boundaries are not.',
  },
  powerplay: {
    label: 'Powerplay',
    purpose: 'For the fielding-restriction overs in limited-overs cricket, when only a few fielders may be outside the inner circle. Mixes catchers with ring fielders who stop singles.',
  },
  middle: {
    label: 'Middle overs',
    purpose: 'Balanced field that cuts off easy singles and invites the batter to take a risk against the spinner or change bowler.',
  },
  death: {
    label: 'Death overs',
    purpose: 'Final overs of a limited-overs innings. Most permitted fielders go to the boundary, placed to match the planned yorker or slower ball.',
  },
  spin: {
    label: 'Spin bowling',
    purpose: 'Set around turn and flight: men around the bat when attacking, or a sweeper and long-on/long-off when containing.',
  },
  pace: {
    label: 'Fast bowling',
    purpose: 'Catching cordon behind the wicket for the edge, with a fine leg and third man protecting the deflections.',
  },
  boundary: {
    label: 'Boundary protection',
    purpose: 'Puts the maximum allowed fielders on the rope to stop fours and sixes, conceding ones and twos instead.',
  },
  custom: {
    label: 'Custom',
    purpose: 'Your own set-up for a specific batter, pitch or plan.',
  },
}

export const SCENARIO_TYPES: Record<ScenarioType, { label: string; side: 'batting' | 'bowling'; hint: string }> = {
  'defend-low': { label: 'Defending a low total', side: 'bowling', hint: 'Attack for wickets early; one breakthrough changes the chase.' },
  'chase-high': { label: 'Chasing a high target', side: 'batting', hint: 'Break the target into phases and keep wickets for the finish.' },
  'protect-boundaries': { label: 'Protecting boundaries', side: 'bowling', hint: 'Bowl to the field and make batters run.' },
  'early-wickets': { label: 'Taking early wickets', side: 'bowling', hint: 'Full length, slips in, make the new ball count.' },
  'aggressive-batter': { label: 'Handling an aggressive batter', side: 'bowling', hint: 'Deny their favourite zones and change pace.' },
  'vs-spin': { label: 'Playing against spin', side: 'batting', hint: 'Use your feet, sweep, and rotate strike.' },
  'vs-pace': { label: 'Playing against fast bowling', side: 'batting', hint: 'Leave well, play late, punish width.' },
  'build-innings': { label: 'Building a stable innings', side: 'batting', hint: 'Partnerships first, then accelerate.' },
  accelerate: { label: 'Accelerating in the final overs', side: 'batting', hint: 'Pre-plan targets for each bowler.' },
  custom: { label: 'Custom scenario', side: 'batting', hint: 'Any situation you want to prepare for.' },
}

export const TEAM_COLORS = ['#16a34a', '#2563eb', '#dc2626', '#d97706', '#7c3aed', '#0891b2', '#db2777', '#475569']
