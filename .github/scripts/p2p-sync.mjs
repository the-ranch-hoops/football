// P2P league sync: pulls every Temecula and Murrieta division from www.pylon2pylon.com
// (standings, game results, rosters, coaches) and stores one Firestore doc per division in
// fbleague/<season>_<site>_<division>. The Coaches' Hub Season tab reads those docs (coach-only rules).
//
// Rosters are kids' names, so they go only to Firestore, never into this public repo.
//
//   node p2p-sync.mjs                    # every season the site lists (e.g. Fall 2026, Spring 2027)
//   node p2p-sync.mjs --season "Fall 2026"
//   node p2p-sync.mjs --dry --out x.json  # no Firestore, write what it found to a file
// Writing needs a Firebase service-account key: GOOGLE_APPLICATION_CREDENTIALS (a file) or FIREBASE_SERVICE_ACCOUNT (the JSON).

const BASE = 'https://www.pylon2pylon.com';
const args = process.argv.slice(2);
const opt = (n) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : null; };
const DRY = args.includes('--dry'), OUT = opt('--out'), ONLY = opt('--season');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function get(path) {
  const url = path.startsWith('http') ? path : BASE + path;
  for (let i = 0; i < 4; i++) {
    try {
      const r = await fetch(url, { headers: { 'user-agent': 'p2p-league-sync' } });
      if (r.ok) { await sleep(250); return await r.text(); }
      if (r.status === 404) return '';
    } catch (e) { if (i === 3) throw e; }
    await sleep(1500 * (i + 1));
  }
  throw new Error('fetch failed: ' + url);
}

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", nbsp: ' ', apos: "'" };
const txt = (s) => String(s || '').replace(/<[^>]+>/g, ' ')
  .replace(/&(#\d+|#x[0-9a-f]+|\w+);/gi, (m, e) => ENT[e.toLowerCase()] ?? (e[0] === '#' ? String.fromCodePoint(e[1] === 'x' ? parseInt(e.slice(2), 16) : +e.slice(1)) : m))
  .replace(/\s+/g, ' ').trim();
const rows = (html) => html.match(/<tr[\s\S]*?<\/tr>/g) || [];
const cells = (tr) => (tr.match(/<td[\s\S]*?<\/td>/g) || []);
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const MON = { Jan: 1, Feb: 2, Mar: 3, Apr: 4, May: 5, Jun: 6, Jul: 7, Aug: 8, Sep: 9, Oct: 10, Nov: 11, Dec: 12 };

// Season root pages, e.g. /page/show/9553270-temecula-fall-2026-
async function seasons() {
  const sm = await get('/sitemap.xml');
  const out = new Map();
  for (const m of sm.matchAll(/\/page\/show\/(\d+)-(temecula|murrieta)-(fall|spring)-(\d{4})/g)) {
    const season = `${m[3][0].toUpperCase()}${m[3].slice(1)} ${m[4]}`;
    const site = m[2][0].toUpperCase() + m[2].slice(1);
    out.set(m[1], { page: m[1], site, season, year: +m[4], term: m[3] });
  }
  return [...out.values()].filter((s) => !ONLY || s.season === ONLY);
}

// One league page lists every division's standings with each team's page and team_instance ids.
function parseStandings(html) {
  const divs = [];
  const parts = html.split(/<li id="li_node_\d+"/).slice(1);
  for (const p of parts) {
    const head = p.match(/<h4 class="teamName">([\s\S]*?)<\/h4>/);
    const table = p.match(/<table class="statTable">[\s\S]*?<\/table>/);
    if (!head || !table) continue;
    const name = txt(head[1].replace(/<span class="seasonDisplay[\s\S]*?<\/span>/, ''));
    const teams = [];
    for (const tr of rows(table[0])) {
      const id = tr.match(/id='standing_(\d+)_(\d+)'/);
      if (!id) continue;
      const c = cells(tr).map(txt);
      const a = tr.match(/class="teamName"[^>]*href="[^"]*\/page\/show\/(\d+)[^"]*">([^<]*)</);
      // The full name sits in a single-quoted title attribute, so a name like "Hawai'i" can cut it short.
      let full = txt((tr.match(/title='([^']*)'/) || [])[1] || '');
      if (a && !full.startsWith(txt(a[2]))) full = '';
      // cells: name, short, W, L, T, Pct, PF, PA, PD, GB, GP, record
      const logo = (tr.match(/background-image:url\(([^)]+_small\.[a-z]+)\)/i) || [])[1] || '';
      teams.push({ team: a ? txt(a[2]) : c[0], full, logo, page: a ? a[1] : '', ti: id[1],
        w: +c[2] || 0, l: +c[3] || 0, t: +c[4] || 0, pf: +c[6] || 0, pa: +c[7] || 0, gp: +c[10] || 0 });
    }
    divs.push({ div: name, teams });
  }
  return divs;
}

function ymd(dateText, s) {
  const m = dateText.match(/([A-Z][a-z]{2}) (\d{1,2})/);
  if (!m || !MON[m[1]]) return '';
  const mo = MON[m[1]];
  // Fall runs Aug–Dec of its year; Spring runs Jan–Jun of its year. A fall game in Jan–Jul is next year.
  const y = s.term === 'fall' && mo < 7 ? s.year + 1 : s.year;
  return `${y}-${String(mo).padStart(2, '0')}-${m[2].padStart(2, '0')}`;
}
function hm(t) {
  const m = String(t).match(/(\d{1,2}):(\d{2})\s*([AP]M)/i);
  if (!m) return '';
  let h = +m[1] % 12; if (/p/i.test(m[3])) h += 12;
  return `${String(h).padStart(2, '0')}:${m[2]}`;
}

// A team's season schedule: date, own score first, '@' = away (bottom line), location "Park --- Field N".
function parseSchedule(html, s, self) {
  const out = [];
  for (const tr of rows(html)) {
    const id = tr.match(/id="game_list_row_(\d+)"/);
    if (!id) continue;
    const c = cells(tr);
    // Some team pages use the wide layout: date | away team | score | home team | score | location | status.
    if (c.length >= 7 && /scheduleListTeam/.test(c[1]) && /scheduleListTeam/.test(c[3])) {
      const nm = (x) => txt((x.match(/class="teamName"[^>]*>([^<]*)</) || [])[1] || x);
      const pg = (x) => (x.match(/\/page\/show\/(\d+)/) || [])[1];
      const n = (x) => { const v = txt(x); return /^\d+$/.test(v) ? +v : null; };
      const meFirst = pg(c[1]) === self, where = txt(c[5]);
      const [loc, field] = where.split(/\s*-{2,}\s*/);
      out.push({ id: id[1], date: ymd(txt(c[0]), s), time: hm(txt(c[6])), away: meFirst, opp: nm(meFirst ? c[3] : c[1]),
        us: n(meFirst ? c[2] : c[4]), them: n(meFirst ? c[4] : c[2]), loc: loc || '', field: (field || '').replace(/^Field\s*/i, ''), final: /final/i.test(c[6]) });
      continue;
    }
    const opp = c[2] || '';
    const oppName = txt((opp.match(/class="teamName"[^>]*>([^<]*)</) || [])[1] || opp.replace('@', ''));
    const score = txt((c[1] || '').match(/scheduleListScore[\s\S]*?<\/div>/)?.[0] || '');
    const sc = score.match(/(\d+)\s*-\s*(\d+)/);
    const where = txt(c[3] || '');
    const [loc, field] = where.split(/\s*-{2,}\s*/);
    out.push({ id: id[1], date: ymd(txt(c[0]), s), time: hm(txt(c[4] || '') + ' ' + txt(c[1] || '')),
      away: /^\s*@/.test(txt(opp)), opp: oppName, us: sc ? +sc[1] : null, them: sc ? +sc[2] : null,
      loc: loc || '', field: (field || '').replace(/^Field\s*/i, ''), final: /final/i.test(c[4] || '') });
  }
  return out;
}

function parseRoster(html) {
  const out = [];
  for (const tr of rows(html)) {
    if (!/id="roster_player_/.test(tr)) continue;
    const num = txt((tr.match(/<td class="number">([\s\S]*?)<\/td>/) || [])[1]);
    const n = txt((tr.match(/<td class="name">([\s\S]*?)<\/td>/) || [])[1]);
    if (n) out.push(num ? { n, num } : n);
  }
  return out;
}
function parseStaff(html) {
  const out = [];
  for (const tr of rows(html)) {
    const c = cells(tr).map(txt).filter(Boolean);
    if (c.length >= 2 && !/^Name$/i.test(c[0])) out.push(`${c[c.length - 2]} (${c[c.length - 1]})`);
  }
  return out.join(', ');
}

async function syncSeason(s) {
  const page = await get(`/page/show/${s.page}`);
  const sub = (page.match(/subseason=(\d+)/) || [])[1];
  if (!sub) { console.log(`${s.season} ${s.site}: no subseason yet, skipped`); return []; }
  const divs = parseStandings(await get(`/standings/show/${s.page}?subseason=${sub}`));
  const docs = [];
  for (const d of divs) {
    const games = new Map(), rosters = {}, coaches = {};
    for (const t of d.teams) {
      const sched = parseSchedule(await get(`/schedule/team_instance/${t.ti}?subseason=${sub}`), s, t.page);
      for (const g of sched) {
        const prev = games.get(g.id) || { id: g.id, date: g.date, time: g.time, loc: g.loc, field: g.field };
        if (g.away) { prev.away = t.team; prev.home = prev.home || g.opp; prev.as = g.us; prev.hs = g.them; }
        else { prev.home = t.team; prev.away = prev.away || g.opp; prev.hs = g.us; prev.as = g.them; }
        games.set(g.id, prev);
      }
      if (t.page) {
        rosters[t.team] = parseRoster(await get(`/roster/show/${t.page}?subseason=${sub}`));
        const st = parseStaff(await get(`/roster/tab_coaches/${t.page}?subseason=${sub}`));
        if (st) coaches[t.team] = st;
      }
    }
    const G = [...games.values()].map((g) => ({ id: g.id, date: g.date, time: g.time || '', home: g.home || '', away: g.away || '',
      hs: g.hs ?? null, as: g.as ?? null, loc: g.loc || '', field: g.field || '' }))
      .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time) || a.field.localeCompare(b.field, undefined, { numeric: true }));
    docs.push({ id: slug(`${s.season}_${s.site}_${d.div}`).replace(/-/g, '_'), season: s.season, site: s.site, div: d.div,
      url: `${BASE}/standings/show/${s.page}?subseason=${sub}`,
      standings: d.teams.map(({ team, full, logo, w, l, t, pf, pa, gp }) => ({ team, full, logo, w, l, t, pf, pa, gp })),
      games: G, rosters, coaches, syncedAt: Date.now() });
    console.log(`${s.season} ${s.site} ${d.div}: ${d.teams.length} teams, ${G.length} games, ${Object.values(rosters).reduce((a, r) => a + r.length, 0)} players`);
  }
  return docs;
}

const all = [];
for (const s of await seasons()) all.push(...await syncSeason(s));
if (OUT) { (await import('node:fs')).writeFileSync(OUT, JSON.stringify(all, null, 1)); console.log('wrote', OUT); }
if (!DRY) {
  const { default: admin } = await import('firebase-admin');
  if (process.env.GOOGLE_APPLICATION_CREDENTIALS) admin.initializeApp({ credential: admin.credential.applicationDefault(), projectId: 'mvyb-hoops' });
  else if (process.env.FIREBASE_SERVICE_ACCOUNT) admin.initializeApp({ credential: admin.credential.cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) });
  else throw new Error('No Firebase key: set GOOGLE_APPLICATION_CREDENTIALS or FIREBASE_SERVICE_ACCOUNT (or use --dry to only fetch)');
  const db = admin.firestore();
  // Never lose a season: once the league archives a season its pages can come back empty, so keep what was saved.
  let kept = 0;
  for (const d of all) {
    const { id, ...data } = d;
    const ref = db.doc(`fbleague/${id}`);
    const old = (await ref.get()).data();
    if (old) {
      if (!data.standings.length && (old.standings || []).length) { kept++; console.log(`kept saved ${id}: league page came back empty`); continue; }
      for (const k of ['rosters', 'coaches']) {
        for (const [team, v] of Object.entries(old[k] || {})) {
          const now = data[k][team];
          if ((!now || (Array.isArray(now) ? !now.length : !Object.keys(now).length)) && v && (Array.isArray(v) ? v.length : Object.keys(v).length)) { data[k][team] = v; kept++; }
        }
      }
      if (!data.games.length && (old.games || []).length) { data.games = old.games; kept++; }
    }
    await ref.set(data);
  }
  console.log(`stored ${all.length} division docs in fbleague${kept ? ` (kept ${kept} saved pieces the league no longer shows)` : ''}`);
}
