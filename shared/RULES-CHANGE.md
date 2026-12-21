# Firestore rules change for football (waiting on you)

The football apps use the same Firebase project as MVYB basketball (`mvyb-hoops`), and that project has one
set of Firestore rules. Football needs a few additions. Nothing in this repo publishes rules: you publish them.

**What changes**

- New `isFbTeam(t)`: the football team keys `fbears`, `fbuf34`, `fbuf56`, `flong` (Lady Longhorns, reserved).
- New `fbstaff/<team>` docs: the sign-in emails of football coaches besides Niko and Adam. Niko or Adam edits
  them from the football Hub's **Coaches** tab, so adding Brett or Kevin later needs no rules change.
- `coachOf(t)` = Niko/Adam (the existing `isCoach()` list) **or** a coach listed for that football team.
  Inside `match /teams/{t}`, every `isCoach()` becomes `coachOf(t)`. For basketball teams (`buf`, `nug`, `lal`)
  `coachOf(t)` is exactly `isCoach()`, so basketball access doesn't change.
- New `teams/<t>/hub/*` (football coach-only data: rosters, schedules, sit grids, game plans) and
  `teams/<t>/fbtokens/*` (football phone alerts, kept apart from basketball's `tokens`).
- New `fbleague/*`: P2P league data for the Season tab (Temecula and Murrieta rosters, results, standings).
  Football coaches can read it; only Niko/Adam and the sync job write it.

The exact diff against the basketball repo's `firestore.rules` is in `firestore.rules.diff`.
The full file, ready to paste, is `firestore.rules`.

**To publish**

1. Firebase console → project **mvyb-hoops** → Firestore Database → **Rules**.
2. Replace everything with the contents of `shared/firestore.rules` and click **Publish**.
3. Put the same file into the basketball repo as `firestore.rules` and push it. The basketball deploy workflow
   publishes that file whenever it runs, so if it still has the old rules, the next basketball deploy would
   undo step 2 and lock the football Hub out again.

Until this is published, the football Hub shows a yellow "Coach-only football data is locked" note and
can't load or save rosters, schedules or game-day sheets.
