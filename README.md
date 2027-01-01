# Cricket Strategy

An offline Android app for planning cricket tactics: an interactive fielding board, reusable field formations, team and lineup management, batting and bowling planners, match scenarios, a match-day notebook and a built-in strategy library.

No login, no backend, no network access. Everything is stored on the device.

## Stack

- React 19 + TypeScript, Vite 8, Tailwind CSS 4
- react-router (HashRouter, so routes work from Capacitor's local file server)
- lucide-react icons
- Capacitor 8: `@capacitor/app` (Android back button, pause), `@capacitor/splash-screen`, `@capacitor/filesystem` + `@capacitor/share` (backup export), core `SystemBars` (status bar style and safe-area insets)
- The field, pitch map and scoring-area picker are hand-written SVG. There is no chart, state, form or UI library.

## Run and build

```bash
npm install
npm run dev            # browser preview at http://localhost:5173
npm test               # 16 unit tests (Vitest)
npm run build          # type-check + production bundle in dist/
npm run android:sync   # build and copy into the Android project
npm run android:open   # open in Android Studio
```

In Android Studio: let Gradle sync, then **Run** on a device or emulator, or **Build > Generate Signed App Bundle / APK** for the Play Store. Requires JDK 21 and Android SDK 36 (Capacitor 8 defaults: minSdk 24, target/compile 36).

End-to-end check (needs Chrome installed):

```bash
npm run build && npx vite preview --port 4173 &
node scripts/smoke-test.mjs http://localhost:4173/ ./screenshots
```

It runs 48 checks in a 393x851 phone viewport, including real touch drags through Chrome DevTools touch events, restart persistence, JSON export/import, corrupted-storage recovery, light/dark themes and 320 px / tablet widths.

## Project layout

```
src/
  App.tsx                 routes, bottom navigation, Android back button, theme
  components/
    CricketField.tsx      the SVG ground and draggable markers
    FormationCard.tsx     formation thumbnails
    ZonePicker.tsx        scoring-area wagon wheel
    PlayerLink.tsx        team/player picker for plans
    editor.tsx            shared editor menu (duplicate / delete)
    ui.tsx                buttons, inputs, sheets, dialogs, toasts
  content/library.ts      strategy library topics (offline)
  lib/
    types.ts              data model
    field.ts              geometry, named positions, restriction checks
    storage.ts            localStorage persistence, validation and repair, import/export
    store.ts              global store, autosave, cascading deletes
    defaults.ts           example team, fields, plans and scenarios
    actions.ts            creators for new records
    overs.ts              over-plan checks (quotas, consecutive overs)
    share.ts              share sheet / file export for Android and browser
    back.ts               back-button handler stack for sheets and dialogs
  pages/                  one file per screen
scripts/smoke-test.mjs    end-to-end test
resources/                icon and splash sources (generated with @capacitor/assets)
android/                  Capacitor Android project
```

## Screens

Bottom navigation: **Home, Board, Teams, Plans, Library**. Settings is the gear on Home.

- **Home**: new match plan and new field shortcuts, recent match plans, recently used fields, team overview, counts of saved strategies, library bookmarks.
- **Board**: formation library filtered by category, each with a short explanation for beginners. The editor has drag and drop, tap to select, snap to a named position, editable labels, player assignment, per-fielder notes, add/remove markers, undo/redo, reset to default, mirror for a left-handed batter, a close-in zoom for the slip cordon, and a live field check.
- **Teams**: multiple teams with colour or logo; players with name, jersey, role, batting hand, bowling style and notes; captain and wicketkeeper; several saved lineups per team, each with an ordered playing XI (the batting order) and substitutes/reserves; warnings for a missing keeper, captain not picked, fewer than 11 or too few bowling options.
- **Plans**: four tabs.
  - *Matches*: the match notebook (title, opponent, format, date, venue, team and lineup, per-match batting order, over-by-over plan, bowling notes, attached fields and scenarios, opposition/conditions/game-plan notes). Duplicate, archive, delete, and share as text.
  - *Batting*: plans per batter with role, preferred position, powerplay / middle / death approach, a scoring-area wagon wheel, strengths and weaknesses.
  - *Bowling*: bowler profiles (style, role, a tappable pitch map for stock line and length, variations, plans for powerplay, middle, death, defending and attacking, target batters) and over-by-over plans that assign a bowler, intent and field to every over, with workload and consecutive-over checks.
  - *Scenarios*: nine worked examples (defending a low total, chasing a big target, protecting boundaries, early wickets, an aggressive batter, playing spin, playing pace, rebuilding, accelerating) plus your own. Each has format, situation, objective, strategy, linked batting plans or bowlers, an attached field and coaching notes.
- **Library**: 29 topics in 11 categories, searchable and bookmarkable. Each has a summary, tactical purpose, when it is used, examples, advantages and weaknesses. Includes an interactive positions guide (any position highlighted on the field, for either batter) and a rules page that keeps regulations separate from tactics.
- **Settings**: dark / light / system theme, default format, board display options, editable fielding-restriction rules, JSON backup export and restore, reset to example data, delete all data, about and privacy.

## The tactics board

- Coordinates are normalised to the square around the ground, `0..1` in both axes, so saved fields look the same on any screen size. The striker is at the top and the bowler runs in from the bottom, like the TV view from behind the bowler, so a right-hander's off side is on the left.
- Dragging uses pointer events with pointer capture on the SVG, which works for touch in the Android WebView and for mouse in the emulator. `touch-action: none` on the field stops the page scrolling while you drag. Hit-testing picks the marker nearest the finger, so the slip cordon stays usable.
- Markers are kept inside the rope and off the pitch strip, and are nudged apart if dropped on top of another marker.
- A dragged marker renames itself from the nearest named position (29 fielding positions, from slips to cow corner), or a description such as "Deep (off side)" when it is between positions. A label you type yourself is kept.
- The field check counts fielders outside the 30-yard circle for the chosen phase, fielders on each side, and fielders behind square on the leg side, and lists anything that breaks a limit. Offending markers get an amber ring.

### Rules accuracy

The board separates regulations from tactics and says that it is a planning aid, not an umpire.

| Limit | Default | Source |
| --- | --- | --- |
| Behind square on the leg side | max 2, keeper excluded | MCC Law 28.4, all cricket |
| T20 | overs 1–6: 2 outside the circle; 7–20: 5 | ICC men's T20I playing conditions |
| ODI | overs 1–10: 2; 11–40: 4; 41–50: 5 | ICC men's ODI playing conditions |
| Leg side, ODI/T20 | max 5 | ICC ODI/T20I playing conditions |
| Club | overs 1–6: 2; 7–30: 5 | a typical league setting |
| Test | no circle limit | |

All of these can be edited in Settings, because leagues differ. The rules page also notes the over-rate penalty (an extra fielder inside the circle) and shortened-match powerplays, without enforcing them. Every example formation passes the checks for its own format, which a unit test enforces.

## Data

- One localStorage key, `cricket-strategy:data`, plus a mirror copy (`:backup`). Saves are debounced by 250 ms and flushed when the app is paused or hidden.
- On load, everything is validated and repaired: missing fields get defaults, bad coordinates are clamped, duplicate ids and dangling player references are removed. If the main copy cannot be parsed it is kept aside as `:corrupt`, the mirror copy is used and the user is told.
- Deleting a team, player, formation, plan or scenario also removes every reference to it, such as fields attached to match plans or bowlers in over plans, so nothing points at a missing record.
- Match plans reference teams, lineups, fields and scenarios by id rather than copying them. The only copy is the per-match batting order, so you can change it for one game without changing the saved lineup.
- IndexedDB is not used: the data is small text (the full example set is about 28 KB). Team logos are cropped and resized to 128 px before they are stored.
- Export writes a JSON file. On Android it is saved to Documents when allowed and offered through the share sheet. Import validates the file and asks before replacing anything.

## Android notes

- `appId`: `com.cricketstrategy.app`, label "Cricket Strategy", version 1.0 (code 1).
- **The INTERNET permission is removed.** The bundled app is served from the APK by Capacitor's local asset loader.
- `allowBackup` is left on: Android's own device backup can keep the user's plans, which are not sensitive.
- `windowSoftInputMode="adjustResize"` keeps text fields above the keyboard.
- Edge-to-edge is handled by the core SystemBars plugin (`insetsHandling: 'css'`), and the CSS uses `--safe-area-inset-*` with `env()` fallbacks. The status bar icons follow the theme.
- Back button: it closes the open sheet or dialog first, then goes back, then returns to Home from a top-level tab, then exits.
- Icons (adaptive, with a dark background) and the splash screen were generated from `resources/` with `npx @capacitor/assets generate --android`. The full-screen opening artwork is `public/splash.webp`, shown by `index.html` and faded out by `src/splash.ts` (Android 12+ only allows an icon in the system splash).
- No APK was built in the development container because the Android SDK download host is blocked there. Build it in Android Studio.

## Not included

- No statistics or predictions. Bowling profiles record a plan and do not rate effectiveness.
- No cloud sync. Use JSON export to move data between devices.
