/* ===== Coaches' Hub: Season =====
   League-wide P2P data (both Temecula and Murrieta, every division): standings, game results and rosters.
   Filled by the league-sync job (.github/scripts/p2p-sync.mjs) into fbleague/<season>_<site>_<division>.
   Until the Spring 2027 rosters go live, Fall 2026 is the baseline. Coach-only: rosters of other teams' kids
   never go to the team apps or to this public repo. */
const SV={docs:null,err:'',site:LS.get('sv.site','Temecula'),div:LS.get('sv.div',''),season:LS.get('sv.season',''),open:null,on:false};
function svStart(){if(SV.on)return;SV.on=true;
  FB.db.collection('fbleague').onSnapshot(q=>{SV.docs=q.docs.map(d=>Object.assign({id:d.id},d.data())).filter(d=>d.season&&d.site);SV.err='';if(H.view==='season')renderAll()},
    e=>{SV.docs=[];SV.err=e&&e.code==='permission-denied'?'rules':'error';if(H.view==='season')renderAll()})}
// '3/4' → the league's '3rd/4th Grade' (the coed division, not Girls).
function svDivFor(divs,grade){const [x,y]=String(grade||'').split('/');const ord=n=>n+(['th','st','nd','rd'][+n]||'th');
  const want=`${ord(x)}/${ord(y)}`.toLowerCase();return divs.find(d=>String(d).toLowerCase().startsWith(want)&&!/girl/i.test(d))}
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
  if(!divs.includes(SV.div))SV.div=svDivFor(divs,T().grade)||divs[0];
  const L=S.filter(d=>(SV.site==='all'||d.site===SV.site)&&d.div===SV.div);
  const synced=Math.max(...S.map(d=>d.syncedAt||0));
  $('main').innerHTML=`<div class="panel"><h2>Season · P2P league <span class="r">${synced?'synced '+new Date(synced).toLocaleString():''}</span></h2>
     <div class="chips">${seasons.map(s=>`<button class="chip ${s===SV.season?'on':''}" data-svs="${esc(s)}">${esc(s)}</button>`).join('')}</div>
     <div class="chips" style="margin-top:6px"><button class="chip ${SV.site==='all'?'on':''}" data-svl="all">Both cities</button>${sites.map(s=>`<button class="chip ${SV.site===s?'on':''}" data-svl="${esc(s)}">${esc(s)}</button>`).join('')}</div>
     <div class="chips" style="margin-top:6px">${divs.map(d=>`<button class="chip ${SV.div===d?'on':''}" data-svd="${esc(d)}">${esc(d)}</button>`).join('')}</div>
     ${SV.season!==P2P_SEASON?`<p class="small">Baseline from ${esc(SV.season)} until the ${esc(P2P_SEASON)} rosters go live.</p>`:''}</div>
   ${L.map(d=>`<div class="g2 sv"><div class="panel"><h2>${esc(d.site)} · ${esc(d.div)} standings${d.url?` <a class="r small" href="${esc(d.url)}" target="_blank" rel="noopener">P2P site ↗</a>`:''}</h2>
      ${(d.standings||[]).length?`<table><thead><tr><th>#</th><th>Team</th><th>W-L</th><th>PF</th><th>PA</th></tr></thead><tbody>${d.standings.map((r,i)=>`<tr data-svt="${esc(d.id)}|${esc(r.team)}" style="cursor:pointer"><td>${i+1}</td><td>${r.logo&&/^https:\/\/cdn\d\.sportngin\.com\//.test(r.logo)?`<img src="${esc(r.logo)}" alt="" loading="lazy" style="width:22px;height:22px;object-fit:contain;vertical-align:middle;margin-right:6px">`:''}<u>${esc(r.team)}</u>${r.full&&r.full!==r.team?`<div class="small">${esc(r.full)}</div>`:''}</td><td>${svRec(r)}</td><td>${r.pf??''}</td><td>${r.pa??''}</td></tr>`).join('')}</tbody></table>`:'<p class="small">No standings posted.</p>'}
      ${SV.open&&SV.open.doc===d.id?svTeam(d,SV.open.team):''}</div>
     <div class="panel"><h2>Results <span class="r">${(d.games||[]).length} games</span></h2>
      ${(d.games||[]).length?`<div class="scroll"><table><thead><tr><th>Date</th><th>Top (home)</th><th></th><th>Bottom (away)</th><th></th><th>Field</th></tr></thead><tbody>${d.games.map(x=>`<tr><td>${x.date?fmtD(x.date):''}${x.time?' '+t12(x.time):''}</td><td>${esc(x.home)}</td><td>${x.hs??''}</td><td>${esc(x.away)}</td><td>${x.as??''}</td><td>${esc(x.field||'')}</td></tr>`).join('')}</tbody></table></div>`:'<p class="small">No games posted.</p>'}</div></div>`).join('')||'<div class="panel">Nothing for this division.</div>'}`;
  const on=(s,f)=>document.querySelectorAll(s).forEach(b=>b.onclick=()=>f(b));
  on('[data-svs]',b=>{SV.season=b.dataset.svs;LS.set('sv.season',SV.season);renderAll()});
  on('[data-svl]',b=>{SV.site=b.dataset.svl;LS.set('sv.site',SV.site);renderAll()});
  on('[data-svd]',b=>{SV.div=b.dataset.svd;LS.set('sv.div',SV.div);SV.open=null;renderAll()});
  on('[data-svt]',b=>{const [doc,team]=b.dataset.svt.split('|');SV.open=SV.open&&SV.open.doc===doc&&SV.open.team===team?null:{doc,team};renderAll()})};
function svTeam(d,team){const R=((d.rosters||{})[team]||[]);const G=(d.games||[]).filter(x=>x.home===team||x.away===team);
  return `<div class="edit"><b>${esc(team)}</b>${(d.coaches||{})[team]?` <span class="small">· ${esc(d.coaches[team])}</span>`:''}
    <h3 class="pbg">Roster (${R.length})</h3>${R.length?`<div style="columns:2;font-size:14px">${R.map(n=>`<div>${esc(typeof n==='string'?n:((n.num?'#'+n.num+' ':'')+n.n))}</div>`).join('')}</div>`:'<p class="small">No roster posted.</p>'}
    <h3 class="pbg">Games</h3>${G.map(x=>{const home=x.home===team,u=home?x.hs:x.as,o=home?x.as:x.hs;return `<div class="small">${x.date?fmtD(x.date):''} ${home?'vs':'@'} ${esc(home?x.away:x.home)} ${u!=null&&u!==''?`<b>${+u>+o?'W':+u<+o?'L':'T'} ${u}-${o}</b>`:''}</div>`}).join('')||'<p class="small">None.</p>'}</div>`}
