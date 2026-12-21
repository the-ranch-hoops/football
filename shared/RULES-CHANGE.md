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

**To publish (about 5 minutes, all in a web browser)**

The basketball repo's deploy job publishes `firestore.rules` every time that file changes on its `main` branch.
So publishing is one paste on GitHub, and the basketball repo and Firebase stay in step.

1. Open the new rules: https://github.com/the-ranch-hoops/football/blob/main/shared/firestore.rules
   (until this branch is merged, switch the branch menu to `claude/admiring-davinci-986zb6`).
   Click the **Copy raw file** button (two overlapping squares, top right of the file).
2. Open the basketball rules: https://github.com/the-ranch-hoops/the-ranch-hoops.github.io/blob/main/firestore.rules
   and click the **pencil** (Edit this file).
3. Select everything in the editor (Ctrl+A, or Cmd+A on a Mac), paste (Ctrl+V / Cmd+V).
   The file should now start with `// MVYB Hoops + P2P flag football`.
4. Click **Commit changes…**, keep "Commit directly to the main branch", message "Add football rules", **Commit changes**.
5. Click the **Actions** tab of the basketball repo. "Deploy" starts within a few seconds; wait for the green check
   (about 2–3 minutes). That run publishes the rules to Firebase.
6. Check it took: Firebase console (https://console.firebase.google.com) → **mvyb-hoops** → **Firestore Database** →
   **Rules** tab. The top line should read `// MVYB Hoops + P2P flag football`, with a publish time of a minute ago.
7. Open https://the-ranch-hoops.github.io/football/coach/ and sign in: the yellow "locked" note is gone.

If step 5 turns red (or the basketball repo has no deploy key), publish by hand: in step 6's **Rules** tab, select all,
paste the same file, click **Publish**. Keep the step 4 commit either way, or the next basketball deploy would put the
old rules back.

To undo: edit the basketball `firestore.rules` back to its previous version (the file's **History** → the commit
before "Add football rules" → copy it) and commit; the deploy job republishes the old rules.

Until this is published, the football Hub shows a yellow "Coach-only football data is locked" note and
can't load or save rosters, schedules or game-day sheets.


## Film library (December 2026): one more block

The Hub's **Film** tab keeps game film (football and basketball) in a new `fbfilm` collection. Niko and Adam add and
edit films; a football team's other coaches (Brett, Kevin) can watch the films tagged with their team. Nothing else changes.

Paste this into the basketball repo's `firestore.rules`, on the line **just above** `    match /teams/{t} {`
(GitHub: open the file, pencil to edit, paste, **Commit changes** to `main`; the Deploy action publishes it):

```
    // Game film library (football and basketball), from the football Hub's Film tab. Niko/Adam add and edit;
    // a football team's other coaches can watch the films tagged with their team (field fb).
    match /fbfilm/{id} {
      allow read: if isCoach() || (resource.data.fb is string && isTeamCoach(resource.data.fb));
      allow write: if isCoach();
    }

```

Or replace the whole file with `shared/firestore.rules` from this repo (it's the live file plus this block;
`firestore.rules.diff` shows the difference). Until it's published, the Film tab says it's waiting on the rules.
