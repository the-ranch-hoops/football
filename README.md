# P2P flag football — Coaches' Hub and team apps

Spring 2027 Pylon-2-Pylon flag football, Fridays at Patricia H. Birdsall Sports Park, Temecula.
Served by GitHub Pages at https://the-ranch-hoops.github.io/football/ (same Firebase project as MVYB basketball, `mvyb-hoops`).

| App | Link | Team key |
| --- | --- | --- |
| Bears 1/2 (Adam Alfaro / Brett Wininger) | `/football/bears/` | `fbears` |
| Buffaloes 3/4 (Niko Sirios, Adam assisting) | `/football/buffs34/` | `fbuf34` |
| Buffaloes 5/6 (Kevin Mason / Niko Sirios) | `/football/buffs56/` | `fbuf56` |
| Longhorns 3/4 Girls (Brett Wininger / Kyle Clark) | `/football/longhorns/` | `flong` |
| Coaches' Hub | `/football/coach/` | |

Team names are placeholders until the spring teams are assigned in January: change them in `app/teams.js`.

## Layout

- `app/` shared parent-app code (`team.js`, `teams.js` for names/colors/coaches, `fb.js`, `chat.js`, `sw-core.js`).
- `bears/`, `buffs34/`, `buffs56/` each team's page, manifest, icons and service worker.
- `coach/` the Coaches' Hub: `hub.js` (sign-in, publishing, Schedule, Roster, Coaches, Chat), `parents.js`,
  `gameday.js` (sit grid, positions, lineup card, game plan, parent card), `practice.js` (practice planner,
  work-on notes, drill library), `playbook.js` (numbered plays, defensive calls and line checks with drawable
  field diagrams, call sheet and play cards), `season.js` (league baseline, Temecula by default, and the Players cross-reference: any name or pasted list
  against every synced P2P roster, plus our basketball rosters for league admins).
- `functions/` football Cloud Functions (codebase `football`, all names start with `fb`): phone alerts for posts,
  game-day reminders, chat, private messages, coach messages and join requests.
- `shared/` the Firestore rules change football needs. See `shared/RULES-CHANGE.md`.
- `.github/scripts/p2p-sync.mjs` + `.github/workflows/p2p-sync.yml` the league sync: every Temecula and Murrieta
  division on www.pylon2pylon.com (standings, results with fields, rosters, coaches) into Firestore `fbleague/*`
  for the Hub's Season tab. Runs Friday night and Saturday morning, or by hand from the Actions tab. It picks up
  any season the site lists, so Spring 2027 appears on its own once the league posts the divisions.
  Rosters are kids' names: they live only in Firestore (coach-only), never in this public repo.
  Seasons are never lost: if the league later shows an archived season empty, the sync keeps the saved rosters,
  coaches, games and standings, so past seasons stay available for cross-referencing new rosters.

## How data flows

Coaches edit in the Hub (`teams/<k>/hub/*`, coach-only). The Hub publishes the parent-safe parts to
`teams/<k>/public/feed`, `roster` and `season`, which the team apps read. Parents never see notes, sit grids or game plans.

## Setup

1. Publish the rules change (`shared/RULES-CHANGE.md`).
2. Add the `FIREBASE_SERVICE_ACCOUNT` secret to this repo (same key as basketball) so pushes to `main` that touch
   `functions/` deploy the football functions (`functions:football` only, never rules), and so the league sync can
   store data. Then run **Sync P2P league data** once from the Actions tab to load the Fall 2026 baseline.
   (Scheduled and hand-run workflows only work once they are on `main`. If the sync says PERMISSION_DENIED, give
   that service account the "Cloud Datastore User" role in Google Cloud IAM.)
3. In the Hub's **Coaches** tab, add Brett's and Kevin's sign-in emails to their teams.
