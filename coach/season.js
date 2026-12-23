/* ===== Coaches' Hub: Season =====
   League-wide P2P data (both Temecula and Murrieta, every division): standings, game results and rosters.
   Filled by the league-sync job (.github/scripts/p2p-sync.mjs) into fbleague/<season>_<site>_<division>.
   Until the Spring 2027 rosters go live, Fall 2026 is the baseline. Coach-only: rosters of other teams' kids
   never go to the team apps or to this public repo. */
const SV={docs:null,err:'',site:LS.get('sv.site','Temecula'),div:'',divK:'',season:LS.get('sv.season',''),open:null,on:false};
function svStart(){if(SV.on)return;SV.on=true;
  FB.db.collection('fbleague').onSnapshot(q=>{SV.docs=q.docs.map(d=>Object.assign({id:d.id},d.data())).filter(d=>d.season&&d.site);SV.err='';if(['season','sched','game'].includes(H.view))renderSoon()},
    e=>{SV.docs=[];SV.err=e&&e.code==='permission-denied'?'rules':'error';if(H.view==='season')renderAll()})}
// '3/4' → the league's '3rd/4th Grade' (the coed division); the Longhorns (girls:true) get the Girls division.
function svDivFor(divs,grade,girls){const [x,y]=String(grade||'').split('/');const ord=n=>n+(['th','st','nd','rd'][+n]||'th');
  const want=`${ord(x)}/${ord(y)}`.toLowerCase();return divs.find(d=>String(d).toLowerCase().startsWith(want)&&!/girl/i.test(d)===!girls)}
// Point differential, shown with a sign.
function svPdN(r){return r.pf==null||r.pa==null?null:(+r.pf)-(+r.pa)}
function svPd(r){const v=svPdN(r);return v==null?'':(v>0?'+':'')+v}
// "Both cities": every team in the division from Temecula and Murrieta in one table, ranked by
// point differential, then fewest points allowed, then most points scored.
function svCombined(L){const R=[];L.forEach(d=>(d.standings||[]).forEach(r=>R.push({d,r})));if(!R.length)return '';
  const n=v=>v==null||v===''?null:+v;
  R.sort((a,b)=>{const pa=svPdN(a.r),pb=svPdN(b.r);if(pa!==pb)return pa==null?1:pb==null?-1:pb-pa;
    const A=n(a.r.pa),B=n(b.r.pa);if(A!==B)return A==null?1:B==null?-1:A-B;const F=n(a.r.pf),G=n(b.r.pf);return F===G?0:F==null?1:G==null?-1:G-F});
  const op=SV.open&&R.find(x=>x.d.id===SV.open.doc&&x.r.team===SV.open.team);
  const G=[];L.forEach(d=>(d.games||[]).forEach(x=>G.push({d,x})));G.sort((a,b)=>String(a.x.date||'').localeCompare(String(b.x.date||''))||String(a.x.time||'').localeCompare(String(b.x.time||''))||a.d.site.localeCompare(b.d.site));
  const res=`<div class="panel"><h2>Results · both cities <span class="r">${G.length} games</span></h2>${G.length?`<div class="scroll"><table><thead><tr><th>Date</th><th>City</th><th>Top (home)</th><th></th><th>Bottom (away)</th><th></th></tr></thead><tbody>${G.map(({d,x})=>`<tr><td>${x.date?fmtD(x.date):''}${x.time?' '+t12(x.time):''}${x.field?`<span class="fldc">Field ${esc(x.field)}</span>`:''}</td><td>${esc(d.site)}</td><td>${svLogo(x.home)}${esc(x.home)}</td><td class="scr">${x.hs??''}</td><td>${svLogo(x.away)}${esc(x.away)}</td><td class="scr">${x.as??''}</td></tr>`).join('')}</tbody></table></div>`:'<p class="small">No games posted.</p>'}</div>`;
  return `<div class="g2 sv"><div class="panel"><h2>Both cities · ${esc(L[0].div)} standings <span class="r">ranked by PD, then PA (fewest), then PF</span></h2>
   <div class="scroll"><table><thead><tr><th>#</th><th>Team</th><th>City</th><th>W-L</th><th>PF</th><th>PA</th><th>PD</th></tr></thead><tbody>
   ${R.map(({d,r},i)=>`<tr data-svt="${esc(d.id)}|${esc(r.team)}" style="cursor:pointer"><td>${i+1}</td><td>${svLogo(r.full||r.team)}<u>${esc(r.team)}</u>${r.full&&r.full!==r.team?`<div class="small">${esc(r.full)}</div>`:''}</td><td>${esc(d.site)}</td><td>${svRec(r)}</td><td>${r.pf??''}</td><td>${r.pa??''}</td><td><b>${svPd(r)}</b></td></tr>`).join('')}</tbody></table></div>
   ${op?svTeam(op.d,op.r.team):''}</div>${res}</div>`}
// Team logos come from sportslogos.net (app/logos.js), not the league site's cropped ones.
function svLogo(n,c){return self.P2P_LOGO_IMG?P2P_LOGO_IMG(n,{},c):''}
function svRec(r){return `${r.w||0}-${r.l||0}${r.t?'-'+r.t:''}`}
RENDER.season=function(){svStart();const D=SV.docs;
  if(D==null){$('main').innerHTML='<div class="panel">Loading league data…</div>';return}
  if(!D.length){$('main').innerHTML=`<div class="panel"><h2>Season · P2P league</h2>
    <p>${SV.err==='rules'?'League data is locked until the football rules (with the <code>fbleague</code> section) are published in the Firebase console.':'No league data yet.'}</p>
    <p class="small">The league-sync job pulls every Temecula and Murrieta division from the P2P site: standings, game results and rosters. Fall 2026 is the baseline until the Spring 2027 rosters go live in January.</p></div>`;return}
  const seasons=[...new Set(D.map(d=>d.season))].sort().reverse();if(!seasons.includes(SV.season))SV.season=seasons[0];
  const S=D.filter(d=>d.season===SV.season);const sites=[...new Set(S.map(d=>d.site))].sort();
  // Our teams play in Temecula: show it first; fall back to both cities if a season has no Temecula data yet.
  if(SV.site!=='all'&&!sites.includes(SV.site))SV.site=sites.includes('Temecula')?'Temecula':'all';
  const divs=[...new Set(S.filter(d=>SV.site==='all'||d.site===SV.site).map(d=>d.div))].sort((a,b)=>String(a).localeCompare(String(b),undefined,{numeric:true}));
  // The division follows the team picked at the top; a division chosen below lasts until the team changes.
  if(SV.divK!==H.k||!divs.includes(SV.div)){SV.div=svDivFor(divs,T().grade,T().girls)||divs[0];SV.divK=H.k}
  const L=S.filter(d=>(SV.site==='all'||d.site===SV.site)&&d.div===SV.div);
  const synced=Math.max(...S.map(d=>d.syncedAt||0));
  $('main').innerHTML=`<div class="panel"><h2>Season · P2P league <span class="r">${synced?'synced '+new Date(synced).toLocaleString():''}</span></h2>
     <button class="mfold ${SV.fopen?'open':''}" id="svFT"><span>Showing</span><b>${esc([SV.season,SV.site==='all'?'Both cities':SV.site,SV.div].filter(Boolean).join(' · '))}</b></button>
     <div class="mfoldb ${SV.fopen?'open':''}"><div class="chips">${seasons.map(s=>`<button class="chip ${s===SV.season?'on':''}" data-svs="${esc(s)}">${esc(s)}</button>`).join('')}</div>
     <div class="chips" style="margin-top:6px"><button class="chip ${SV.site==='all'?'on':''}" data-svl="all">Both cities</button>${sites.map(s=>`<button class="chip ${SV.site===s?'on':''}" data-svl="${esc(s)}">${esc(s)}</button>`).join('')}</div>
     <div class="chips" style="margin-top:6px">${divs.map(d=>`<button class="chip ${SV.div===d?'on':''}" data-svd="${esc(d)}">${esc(d)}</button>`).join('')}</div></div>
     ${SV.season!==P2P_SEASON?`<p class="small">Baseline from ${esc(SV.season)} until the ${esc(P2P_SEASON)} rosters go live.</p>`:''}</div>
   ${SV.site==='all'&&L.length>1?svCombined(L):''}
   ${(SV.site==='all'&&L.length>1?[]:L).map(d=>`<div class="g2 sv"><div class="panel"><h2>${esc(d.site)} · ${esc(d.div)} standings${d.url?` <a class="r small" href="${esc(d.url)}" target="_blank" rel="noopener">P2P site ↗</a>`:''}</h2>
      ${(d.standings||[]).length?`<table><thead><tr><th>#</th><th>Team</th><th>W-L</th><th>PF</th><th>PA</th><th>PD</th></tr></thead><tbody>${d.standings.map((r,i)=>`<tr data-svt="${esc(d.id)}|${esc(r.team)}" style="cursor:pointer"><td>${i+1}</td><td>${svLogo(r.full||r.team)}<u>${esc(r.team)}</u>${r.full&&r.full!==r.team?`<div class="small">${esc(r.full)}</div>`:''}</td><td>${svRec(r)}</td><td>${r.pf??''}</td><td>${r.pa??''}</td><td>${svPd(r)}</td></tr>`).join('')}</tbody></table>`:'<p class="small">No standings posted.</p>'}
      ${SV.open&&SV.open.doc===d.id?svTeam(d,SV.open.team):''}</div>
     <div class="panel"><h2>Results <span class="r">${(d.games||[]).length} games</span></h2>
      ${(d.games||[]).length?`<div class="scroll"><table><thead><tr><th>Date</th><th>Top (home)</th><th></th><th>Bottom (away)</th><th></th></tr></thead><tbody>${d.games.map(x=>`<tr><td>${x.date?fmtD(x.date):''}${x.time?' '+t12(x.time):''}${x.field?`<span class="fldc">Field ${esc(x.field)}</span>`:''}</td><td>${svLogo(x.home)}${esc(x.home)}</td><td class="scr">${x.hs??''}</td><td>${svLogo(x.away)}${esc(x.away)}</td><td class="scr">${x.as??''}</td></tr>`).join('')}</tbody></table></div>`:'<p class="small">No games posted.</p>'}</div></div>`).join('')||'<div class="panel">Nothing for this division.</div>'}${svPlayersPanel()}`;
  const on=(s,f)=>document.querySelectorAll(s).forEach(b=>b.onclick=()=>f(b));
  svPlayersWire();
  {const f=document.getElementById('svFT');if(f)f.onclick=()=>{SV.fopen=!SV.fopen;renderAll()}}
  on('[data-svs]',b=>{SV.season=b.dataset.svs;LS.set('sv.season',SV.season);renderAll()});
  on('[data-svl]',b=>{SV.site=b.dataset.svl;LS.set('sv.site',SV.site);renderAll()});
  on('[data-svd]',b=>{SV.div=b.dataset.svd;SV.divK=H.k;SV.open=null;renderAll()});
  on('[data-svt]',b=>{const [doc,team]=b.dataset.svt.split('|');SV.open=SV.open&&SV.open.doc===doc&&SV.open.team===team?null:{doc,team};renderAll()})};
function svTeam(d,team){const R=((d.rosters||{})[team]||[]);const G=(d.games||[]).filter(x=>x.home===team||x.away===team);
  return `<div class="edit">${svLogo((((d.standings||[]).find(r=>r.team===team)||{}).full)||team,'tlogo lg')}<b>${esc(team)}</b>${(d.coaches||{})[team]?` <span class="small">· ${esc(d.coaches[team])}</span>`:''}
    <h3 class="pbg">Roster (${R.length})</h3>${R.length?`<div style="columns:2;font-size:14px">${R.map(n=>{const nm=svName(n);const o=svMatch(nm).exact.filter(e=>!(e.doc===d.id&&e.team===team));return `<div style="break-inside:avoid">${esc(typeof n==='string'?n:((n.num?'#'+n.num+' ':'')+n.n))}${o.length?`<div class="small" style="color:var(--mut,#666)">${o.map(e=>`${esc(e.season.replace(/(\w)\w+ (\d{2})(\d{2})/,'$1$3'))} ${esc(e.full)}`).join(' · ')}</div>`:''}</div>`}).join('')}</div>`:'<p class="small">No roster posted.</p>'}
    <h3 class="pbg">Games</h3>${G.map(x=>{const home=x.home===team,u=home?x.hs:x.as,o=home?x.as:x.hs;return `<div class="small">${x.date?fmtD(x.date):''} ${home?'vs':'@'} ${esc(home?x.away:x.home)} ${u!=null&&u!==''?`<b>${+u>+o?'W':+u<+o?'L':'T'} ${u}-${o}</b>`:''}</div>`}).join('')||'<p class="small">None.</p>'}</div>`}

/* ---- Players: cross-reference names across every synced season, city and division ----
   Exact = same first and last name (case, accents, punctuation and Jr./III ignored).
   Possible = same last name and a first name that starts the same (Will / William, Gabe / Gabriel). */
const svNorm=n=>String(n||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\b(jr|sr|ii|iii|iv)\b\.?/g,'').replace(/[^a-z ]+/g,'').replace(/\s+/g,' ').trim();
const svName=x=>typeof x==='string'?x:(x&&x.n)||'';
function svIdx(){const D=SV.docs||[];const sig=D.length+':'+D.reduce((a,d)=>a+(d.syncedAt||0),0);if(SV.ix&&SV.ix.sig===sig)return SV.ix;
  const all=[],byFull={},byLast={};
  D.forEach(d=>Object.entries(d.rosters||{}).forEach(([team,R])=>(R||[]).forEach(x=>{const n=svName(x);const k=svNorm(n);if(!k)return;
    const st=(d.standings||[]).find(r=>r.team===team)||{};
    const e={n,k,first:k.split(' ')[0],last:k.split(' ').slice(-1)[0],season:d.season,site:d.site,div:d.div,team,full:st.full||team,rec:st.gp?svRec(st):'',coach:String((d.coaches||{})[team]||'').replace(/\s*\(coach\)/gi,''),doc:d.id};
    all.push(e);(byFull[k]=byFull[k]||[]).push(e);(byLast[e.last]=byLast[e.last]||[]).push(e)})));
  return SV.ix={sig,all,byFull,byLast,players:Object.keys(byFull).length}}
function svMatch(name){const ix=svIdx(),k=svNorm(name);if(!k)return {exact:[],maybe:[]};const p=k.split(' '),f=p[0],l=p.slice(-1)[0];
  const exact=ix.byFull[k]||[];const maybe=p.length>1?(ix.byLast[l]||[]).filter(e=>e.k!==k&&(e.first.startsWith(f.slice(0,3))||f.startsWith(e.first.slice(0,3)))):[];
  const ord=(a,b)=>String(b.season).localeCompare(String(a.season))||a.site.localeCompare(b.site);return {exact:exact.slice().sort(ord),maybe:maybe.slice().sort(ord)}}
function svHit(e,showName){return `<div class="small" style="margin:2px 0">${showName?`<b>${esc(e.n)}</b> · `:''}${esc(e.season)} · ${esc(e.site)} ${esc(e.div)} · <b>${esc(e.full)}</b>${e.rec?` (${e.rec})`:''}${e.coach?` · coach ${esc(e.coach)}`:''}</div>`}
function svPlayersPanel(){const ix=svIdx();const q=SV.pq||'';const lines=q.split(/\n|,|;/).map(x=>x.replace(/^\s*#?\d+[\s.)-]+/,'').trim()).filter(Boolean);
  let out='';
  if(SV.bb&&!q)return svBBPanel(ix);
  if(lines.length===1){const m=svMatch(lines[0]);const L=lines[0].trim().split(/\s+/).length===1?ix.all.filter(e=>e.k.includes(svNorm(lines[0]))):null;
    out=L?(L.length?`<p class="small">${L.length} roster spot${L.length===1?'':'s'} with “${esc(lines[0])}”${L.length>60?' (first 60)':''}:</p>${L.slice(0,60).map(e=>svHit(e,true)).join('')}`:'<p class="small">No one by that name.</p>')
      :(m.exact.length||m.maybe.length?`${m.exact.map(e=>svHit(e,true)).join('')}${m.maybe.length?`<p class="small" style="margin-top:6px">Possible matches:</p>${m.maybe.map(e=>svHit(e,true)).join('')}`:''}`:'<p class="small">Not on any synced P2P roster.</p>')}
  else if(lines.length>1){const R=lines.map(n=>({n,m:svMatch(n)}));const hit=R.filter(r=>r.m.exact.length).length,maybe=R.filter(r=>!r.m.exact.length&&r.m.maybe.length).length;
    out=`<p class="small"><b>${hit}</b> of ${R.length} found on past P2P rosters${maybe?`, <b>${maybe}</b> possible`:''}, <b>${R.length-hit-maybe}</b> new.</p>
     <div class="scroll"><table><thead><tr><th>Name</th><th>P2P history</th></tr></thead><tbody>${R.map(r=>`<tr><td>${esc(r.n)}</td><td>${r.m.exact.length?r.m.exact.map(e=>svHit(e,false)).join(''):r.m.maybe.length?`<span class="small">Possible:</span>${r.m.maybe.map(e=>svHit(e,true)).join('')}`:'<span class="small">New to P2P</span>'}</td></tr>`).join('')}</tbody></table></div>`}
  return `<div class="panel" id="svPl"><h2>Players · cross-reference <span class="r">${ix.players} players · ${ix.all.length} roster spots</span></h2>
    <p class="small">Every synced P2P roster (all seasons, both cities, every division). Type a name, or paste a whole list (one per line): a new spring roster, a basketball roster, a sign-up sheet.</p>
    <textarea id="svPq" rows="3" placeholder="First Last&#10;First Last">${esc(q)}</textarea>
    <div class="btnrow"><button class="btn sm" id="svPgo">Look up</button><button class="btn ghost sm" id="svPours">Our ${esc(T().short)} ${esc(T().grade)} roster</button><button class="btn ghost sm" id="svPbb">🏀 Basketball rosters</button>${q?'<button class="btn ghost sm" id="svPclr">Clear</button>':''}</div>${out}</div>`}
function svPlayersWire(){if(!$('svPq'))return;const go=()=>{SV.pq=$('svPq').value;renderAll();const e=$('svPl');if(e)e.scrollIntoView({block:'start'})};
  $('svPgo').onclick=go;$('svPq').onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!$('svPq').value.includes('\n')){e.preventDefault();go()}};
  $('svPours').onclick=()=>{const R=roster(H.k);if(!R.length){toast('No players on the roster yet.');return}$('svPq').value=R.map(p=>p.n).join('\n');go()};
  if($('svPclr'))$('svPclr').onclick=()=>{SV.pq='';SV.bb=null;renderAll()}
  $('svPbb').onclick=svBBLoad}
// MVYB basketball teams in the same Firebase project: their parent-safe rosters (teams/<k>/public/roster).
// Readable by league admins; other football coaches get a short note instead.
const BB_TEAMS=[['lal','Lakers 1/2 Advanced'],['nug','Nuggets 3/4 Boys'],['buf','Buffaloes 5/6 Boys']];
async function svBBLoad(){SV.pq='';SV.bb={loading:true};renderAll();
  const R=await Promise.all(BB_TEAMS.map(([k,lab])=>FB.db.doc(`teams/${k}/public/roster`).get().then(s=>({k,lab,players:((s.exists&&s.data().players)||[]).map(svName).filter(Boolean)}),e=>({k,lab,err:e&&e.code||'error',players:[]}))));
  SV.bb={teams:R};renderAll();const e=$('svPl');if(e)e.scrollIntoView({block:'start'})}
function svBBPanel(ix){const head=`<div class="panel" id="svPl"><h2>Players · basketball cross-reference <span class="r">${ix.players} P2P players</span></h2>
    <div class="btnrow"><button class="btn ghost sm" id="svPclr">Back to search</button><button class="btn ghost sm" id="svPbb">Reload basketball rosters</button><span style="display:none"><textarea id="svPq"></textarea><button id="svPgo"></button><button id="svPours"></button></span></div>`;
  if(SV.bb.loading)return head+'<p class="small">Loading the basketball rosters…</p></div>';
  const T2=SV.bb.teams||[];if(T2.every(t=>t.err))return head+`<p class="small">The basketball rosters are open to league admins only. Paste a basketball roster into the search box instead.</p></div>`;
  let all=0,hit=0;const body=T2.map(t=>{if(t.err)return `<h3 class="pbg">${esc(t.lab)}</h3><p class="small">Can’t read this roster.</p>`;
    const rows=t.players.map(n=>{const m=svMatch(n);all++;if(m.exact.length)hit++;return `<tr><td>${esc(n)}</td><td>${m.exact.length?m.exact.map(e=>svHit(e,false)).join(''):m.maybe.length?`<span class="small">Possible:</span>${m.maybe.map(e=>svHit(e,true)).join('')}`:'<span class="small">Not in P2P</span>'}</td></tr>`}).join('');
    return `<h3 class="pbg">🏀 ${esc(t.lab)} <span class="small">(${t.players.length})</span></h3>${t.players.length?`<div class="scroll"><table><thead><tr><th>Player</th><th>P2P flag football</th></tr></thead><tbody>${rows}</tbody></table></div>`:'<p class="small">No roster saved yet.</p>'}`}).join('');
  return head+`<p class="small"><b>${hit}</b> of ${all} basketball players also played P2P flag football.</p>${body}</div>`}
