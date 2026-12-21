# P2P flag football — Coaches' Hub and team apps

Spring 2027 Pylon-2-Pylon flag football, Fridays at Patricia H. Birdsall Sports Park, Temecula.
Served by GitHub Pages at https://the-ranch-hoops.github.io/football/ (same Firebase project as MVYB basketball, `mvyb-hoops`).

| App | Link | Team key |
| --- | --- | --- |
| Bears 1/2 (Adam Alfaro / Brett Wininger) | `/football/bears/` | `fbears` |
| Buffaloes 3/4 (Niko Sirios, Adam assisting) | `/football/buffs34/` | `fbuf34` |
| Buffaloes 5/6 (Kevin Mason / Niko Sirios) | `/football/buffs56/` | `fbuf56` |
| Lady Longhorns (later, Brett) | not built yet | `flong` (reserved) |
| Coaches' Hub | `/football/coach/` | |

Team names are placeholders until the spring teams are assigned in January: change them in `app/teams.js`.

## Layout

- `app/` shared parent-app code (`team.js`, `teams.js` for names/colors/coaches, `fb.js`, `chat.js`, `sw-core.js`).
- `bears/`, `buffs34/`, `buffs56/` each team's page, manifest, icons and service worker.
- `coach/` the Coaches' Hub: `hub.js` (sign-in, publishing, Schedule, Roster, Coaches, Chat), `parents.js`,
  `gameday.js` (sit grid, positions, lineup card, game plan, parent card), `season.js` (league baseline).
- `functions/` football Cloud Functions (codebase `football`, all names start with `fb`): phone alerts for posts,
  game-day reminders, chat, private messages, coach messages and join requests.
- `shared/` the Firestore rules change football needs. See `shared/RULES-CHANGE.md`.

## How data flows

Coaches edit in the Hub (`teams/<k>/hub/*`, coach-only). The Hub publishes the parent-safe parts to
`teams/<k>/public/feed`, `roster` and `season`, which the team apps read. Parents never see notes, sit grids or game plans.

## Setup

1. Publish the rules change (`shared/RULES-CHANGE.md`).
2. Add the `FIREBASE_SERVICE_ACCOUNT` secret to this repo (same key as basketball) so pushes to `main` that touch
   `functions/` deploy the football functions. The workflow deploys `functions:football` only, never rules.
3. In the Hub's **Coaches** tab, add Brett's and Kevin's sign-in emails to their teams.
