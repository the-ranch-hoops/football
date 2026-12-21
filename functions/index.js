/* P2P flag football push alerts. Its own Firebase "codebase" (football) in the shared mvyb-hoops project,
   so deploying it never touches the MVYB basketball functions, and the basketball deploy never touches these.
   - A coach posts to a team with "Send a phone alert" checked -> every approved family on that team gets it.
   - Every 15 minutes: one reminder per game, practice or team event (timing below).
   - Team chat, private messages, "message the coaches", and join requests.
   Football push tokens live in teams/<team>/fbtokens (basketball uses teams/<team>/tokens), so neither
   codebase ever sends to the other's families. Every function ignores teams that aren't football. */
const { onDocumentCreated, onDocumentWritten } = require('firebase-functions/v2/firestore');
const { onSchedule } = require('firebase-functions/v2/scheduler');
const admin = require('firebase-admin');
admin.initializeApp();
const db = admin.firestore();

const SITE = 'https://the-ranch-hoops.github.io/football/';
// Keep in step with app/teams.js.
const PATH = { fbears: 'bears', fbuf34: 'buffs34', fbuf56: 'buffs56', flong: 'longhorns' };
const SHORT = { fbears: 'Bears 1/2', fbuf34: 'Buffaloes 3/4', fbuf56: 'Buffaloes 5/6', flong: 'Longhorns 3/4 Girls' };
const REGION = 'us-west2';
const isFb = t => Object.prototype.hasOwnProperty.call(PATH, t);

async function sendTeam(t, title, body, tag, opts) {
  opts = opts || {};
  const [tokSnap, memSnap] = await Promise.all([
    db.collection(`teams/${t}/fbtokens`).get(),
    db.collection(`teams/${t}/members`).where('status', '==', 'ok').get()
  ]);
  const ok = new Set(memSnap.docs.map(d => d.id));
  const owner = {}, tokens = [];
  tokSnap.docs.forEach(d => {
    if (!ok.has(d.id) && !(opts.allow || []).includes(d.id)) return;
    if (opts.only && !opts.only.includes(d.id)) return;
    if (opts.skip && opts.skip === d.id) return;
    (d.data().tokens || []).forEach(x => { tokens.push(x); owner[x] = d.id; });
  });
  if (!tokens.length) return 0;
  const link = opts.link || (SITE + PATH[t] + '/');
  let sent = 0;
  for (let i = 0; i < tokens.length; i += 500) {
    const batch = tokens.slice(i, i + 500);
    const res = await admin.messaging().sendEachForMulticast({
      tokens: batch,
      webpush: {
        notification: { title, body, icon: SITE + PATH[t] + '/icon-192.png', badge: SITE + PATH[t] + '/icon-192.png', tag: tag || undefined },
        fcmOptions: { link }
      }
    });
    sent += res.successCount;
    const dead = [];
    res.responses.forEach((r, j) => {
      const c = r.error && r.error.code;
      if (c === 'messaging/registration-token-not-registered' || c === 'messaging/invalid-registration-token') dead.push(batch[j]);
    });
    await Promise.all(dead.map(tk => db.doc(`teams/${t}/fbtokens/${owner[tk]}`).update({ tokens: admin.firestore.FieldValue.arrayRemove(tk) }).catch(() => {})));
  }
  return sent;
}

function cl(x) { return String(x == null ? '' : x).replace(/\s+/g, ' ').trim(); }
function first(x) { return cl(x).split(' ')[0]; }
function kidsOf(a) { return (a || []).map(first).filter(Boolean).join(' & '); }
function msgBody(m) { return cl(m && m.text).slice(0, 160) || 'New message. Tap to read.'; }
function t12(hm) { if (!hm) return ''; let [h, m] = hm.split(':').map(Number); const ap = h >= 12 ? 'PM' : 'AM'; h = h % 12 || 12; return `${h}:${String(m).padStart(2, '0')} ${ap}`; }

exports.fbOnPost = onDocumentCreated({ document: 'teams/{t}/posts/{id}', region: REGION }, async (ev) => {
  const t = ev.params.t; if (!isFb(t)) return;
  const p = ev.data && ev.data.data();
  if (!p || p.notify === false) return;
  await sendTeam(t, `${SHORT[t]}: ${cl(p.title) || 'Team news'}`, cl(p.body).slice(0, 160) || 'Tap to read.', 'post-' + ev.params.id);
});

/* ---------- Game, practice and event reminders (every 15 minutes, Pacific time) ----------
   Games:     starting before 10:30 AM   -> 7:00 PM the night before
              10:30 AM - 1:00 PM         -> 8:00 AM that morning
              after 1:00 PM (Fridays)    -> 2 hours before the arrive-by time
   Practices: 4 hours before; if that's before 7 AM, at 7 PM the night before.
   Events:    7 PM the night before.
   Nothing goes out 9 PM - 7 AM. One reminder per event; a new date or time gets a fresh one. */
const TZ = 'America/Los_Angeles';
function ptMs(date, hm) {
  const [y, mo, d] = date.split('-').map(Number), [h, mi] = (hm || '0:0').split(':').map(Number);
  const guess = Date.UTC(y, mo - 1, d, h, mi);
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: TZ, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }).formatToParts(new Date(guess)).map(x => [x.type, x.value]));
  const shown = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute);
  return guess - (shown - guess);
}
function prevDay(date) { const [y, m, d] = date.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d - 1)).toISOString().slice(0, 10); }
function mins(hm) { const [h, m] = (hm || '0:0').split(':').map(Number); return h * 60 + m; }
function hm(n) { return String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0'); }
function sendAt(e, arrive) {
  const st = mins(e.start);
  if (e.type === 'event') return { at: ptMs(prevDay(e.date), '19:00'), eve: true };
  if (e.type === 'game') {
    if (st < 10 * 60 + 30) return { at: ptMs(prevDay(e.date), '19:00'), eve: true };
    if (st <= 13 * 60) return { at: ptMs(e.date, '08:00') };
    return { at: ptMs(e.date, e.start) - (2 * 60 + (arrive || 0)) * 60000 };
  }
  if (st - 240 < 7 * 60) return { at: ptMs(prevDay(e.date), '19:00'), eve: true };
  return { at: ptMs(e.date, e.start) - 4 * 3600000 };
}
function quiet(ms) { const h = +new Intl.DateTimeFormat('en-US', { timeZone: TZ, hourCycle: 'h23', hour: 'numeric' }).format(new Date(ms)); return h >= 21 || h < 7; }
function where(e) { return [cl(e.loc), cl(e.field) ? 'Field ' + cl(e.field) : ''].filter(Boolean).join(', '); }

exports.fbGameDay = onSchedule({ schedule: 'every 15 minutes', timeZone: TZ, region: REGION }, async () => {
  const now = Date.now();
  if (quiet(now)) return;
  for (const t of Object.keys(PATH)) {
    const f = await db.doc(`teams/${t}/public/feed`).get();
    if (!f.exists) continue;
    const feed = f.data(), arrive = +feed.arrive || 0;
    for (let e of (feed.events || [])) {
      if (e.type === 'event' && !e.start && e.at) e = Object.assign({}, e, { start: e.at });
      if (e.cancelled || !e.date || !e.start) continue;
      const start = ptMs(e.date, e.start);
      if (start < now + 45 * 60000 || start > now + 30 * 3600000) continue;
      const { at, eve } = sendAt(e, arrive);
      if (now < at || now - at > 12 * 3600000) continue;
      const key = (e.id + '_' + e.date + '_' + e.start).replace(/[^A-Za-z0-9_-]/g, '');
      const ref = db.doc(`teams/${t}/reminders/${key}`);
      const claimed = await db.runTransaction(async tx => { const s = await tx.get(ref); if (s.exists) return false; tx.set(ref, { at: now, ev: e.id }); return true; });
      if (!claimed) continue;
      const when = eve || e.date !== new Date(now).toLocaleDateString('en-CA', { timeZone: TZ }) ? 'tomorrow' : 'today';
      if (e.type === 'event') {
        await sendTeam(t, `${SHORT[t]}: ${cl(e.title) || 'Team event'} ${when} · ${t12(e.start)}`,
          `${cl(e.loc) || 'See the app for the location'}.${cl(e.note) ? ' ' + cl(e.note).slice(0, 140) : ''}`, 'rem-' + key);
      } else if (e.type === 'game') {
        const ab = arrive ? hm(mins(e.start) - arrive) : '';
        const opp = cl(e.oppShort || e.opp);
        await sendTeam(t, `${SHORT[t]} game ${when}: starts ${t12(e.start)}${opp ? (e.ha === 'HOME' ? ' vs ' : ' @ ') + opp : ''}`,
          `${ab ? 'Arrive by ' + t12(ab) + ' at ' : 'At '}${where(e) || 'the field listed in the app'}.${cl(e.jersey) ? ' Wear ' + cl(e.jersey) + '.' : ''} Bring water.${cl(e.note) ? ' ' + cl(e.note).slice(0, 80) : ''}`, 'rem-' + key);
      } else {
        await sendTeam(t, `${SHORT[t]} practice ${when} · ${t12(e.start)}`,
          `${t12(e.start)}${e.end ? '–' + t12(e.end) : ''} at ${where(e) || 'the usual field'}. Bring water.${cl(e.note) ? ' ' + cl(e.note).slice(0, 80) : ''}`, 'rem-' + key);
      }
    }
  }
});

async function whoIs(t, uid) {
  const d = await db.doc(`teams/${t}/directory/${uid}`).get();
  if (!d.exists) return 'Someone';
  const x = d.data();
  if (x.coach) return first(x.name) ? 'Coach ' + first(x.name) : 'Coach';
  const kids = kidsOf(x.players), nm = first(x.name);
  if (!nm) return kids ? `${kids}'s family` : 'A parent';
  return nm + (kids ? ` (${kids})` : '');
}

exports.fbOnChat = onDocumentCreated({ document: 'teams/{t}/chat/{id}', region: REGION }, async (ev) => {
  const t = ev.params.t; if (!isFb(t)) return;
  const m = ev.data && ev.data.data(); if (!m) return;
  const dir = await db.collection(`teams/${t}/directory`).where('coach', '==', true).get();
  await sendTeam(t, `${SHORT[t]} team chat · ${await whoIs(t, m.uid)}`, msgBody(m), 'chat-' + t, { skip: m.uid, allow: dir.docs.map(d => d.id) });
});

exports.fbOnDM = onDocumentCreated({ document: 'teams/{t}/dms/{th}/msgs/{id}', region: REGION }, async (ev) => {
  const t = ev.params.t; if (!isFb(t)) return;
  const m = ev.data && ev.data.data(); if (!m || !m.to) return;
  await sendTeam(t, `Message from ${await whoIs(t, m.uid)}`, msgBody(m), 'dm-' + ev.params.th, { only: [m.to], allow: [m.to] });
});

exports.fbOnCoachMsg = onDocumentCreated({ document: 'teams/{t}/coachdm/{fam}/msgs/{id}', region: REGION }, async (ev) => {
  const t = ev.params.t; if (!isFb(t)) return;
  const m = ev.data && ev.data.data(); if (!m) return;
  const fam = ev.params.fam;
  if (m.uid === fam) {
    const dir = await db.collection(`teams/${t}/directory`).where('coach', '==', true).get();
    const coaches = dir.docs.map(d => d.id);
    await sendTeam(t, `To the coaches · ${await whoIs(t, fam)}`, msgBody(m), 'cdm-' + fam, { only: coaches, allow: coaches });
  } else {
    await sendTeam(t, `${SHORT[t]} coaches`, msgBody(m), 'cdm-' + fam, { only: [fam], allow: [fam] });
  }
});

// The coaches of one team: everyone the Hub lists as a coach in that team's chat directory.
async function teamCoachUids(t) {
  const dir = await db.collection(`teams/${t}/directory`).where('coach', '==', true).get();
  return dir.docs.map(d => d.id);
}

// A family asks to join -> that team's coaches get an alert that opens the football Coaches' Hub.
exports.fbOnJoin = onDocumentWritten({ document: 'teams/{t}/members/{uid}', region: REGION }, async (ev) => {
  const t = ev.params.t; if (!isFb(t)) return;
  const before = ev.data.before.exists ? ev.data.before.data() : null;
  const after = ev.data.after.exists ? ev.data.after.data() : null;
  if (!after || after.status !== 'pending' || (before && before.status === 'pending')) return;
  const c = await teamCoachUids(t);
  const kids = kidsOf(after.players);
  const who = (cl(after.name) || 'A family') + (kids ? ` (${kids})` : '');
  await sendTeam(t, `${SHORT[t]}: new request to join`, `${who} wants to join. Tap to approve.`, 'join-' + ev.params.uid,
    { only: c, allow: c, link: SITE + 'coach/' });
});
