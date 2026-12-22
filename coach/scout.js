/* ===== Coaches' Hub: opponent scouting (the roster deep dive) =====
   For a game's opponent, every player on their P2P roster is cross-referenced with:
   - every P2P roster the league sync has saved (fbleague: all seasons, Temecula and Murrieta),
   - our own kids (all our football rosters) and our coaches (the league's coach lists),
   - the basketball league: our MVYB rosters (kit/*) and the basketball deep dive (config/scout).
     Only Niko and Adam can read the basketball side; other coaches get the football cross-reference.
   Nothing here is stored: it is worked out in the browser from coach-only data, so kids' names never
   reach this public repo. Same layout as the basketball Hub's scouting sheet. */
const SC={bb:null,bbAsk:false,idx:null,idxOf:null,deep:null,deepAsk:false,dx:null};
const scN=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z]/g,'');
const scWords=n=>String(n||'').trim().split(/\s+/).filter(Boolean);
const scLast=n=>{const w=scWords(n);return w.length>1?w[w.length-1]:''};
const scOrd=x=>x+(x==1?'st':x==2?'nd':x==3?'rd':'th');
// "Fall 2026" → sortable number; Spring follows the Fall before it.
function scSeasonN(s){const m=/(spring|summer|fall|winter)\s+(\d{4})/i.exec(s||'');if(!m)return 0;return +m[2]*4+({spring:1,summer:2,fall:3,winter:0})[m[1].toLowerCase()]}
// School year a season belongs to: Fall 2026 and Spring 2027 are both the 2026-27 year.
function scSchoolYear(s){const m=/(spring|summer|fall|winter)\s+(\d{4})/i.exec(s||'');if(!m)return null;return /fall/i.test(m[1])?+m[2]:+m[2]-1}
function scGrades(div){const g=String(div||'').match(/kinder|\d+/gi)||[];const v=g.map(x=>/kinder/i.test(x)?0:+x);return v.length?[Math.min(...v),Math.max(...v)]:null}

/* ---------- basketball (Niko and Adam only) ---------- */
const SC_BBT={buf:'MVYB Buffaloes 5/6',nug:'MVYB Nuggets 3/4',lal:'MVYB Lakers 1/2'};
function scBB(){if(SC.bbAsk)return SC.bb;SC.bbAsk=true;if(!H.admin){SC.bb={ours:{},opp:{}};return SC.bb}
  const db=FB.db;const ours={},opp={};
  Promise.all([db.doc('config/scout').get().catch(()=>null)].concat(Object.keys(SC_BBT).map(k=>db.doc('kit/'+k).get().catch(()=>null)))).then(([sc,...kits])=>{
    kits.forEach((s,i)=>{const k=Object.keys(SC_BBT)[i];((s&&s.exists&&s.data().roster)||[]).forEach(p=>{if(!p||!p.n)return;const n=scN(p.n);(ours[n]=ours[n]||[]).push(SC_BBT[k])})});
    let x=sc&&sc.exists?(sc.data().scout||{}):{};while(x&&x.scout&&x.divt)x=x.scout;
    Object.values(x||{}).forEach(o=>(o&&o.p||[]).forEach(p=>{const n=scN(p.n);(opp[n]=opp[n]||[]).push({team:o.name||'an MVYB team',pt:p.pt||[]})}));
    SC.bb={ours,opp};if(['game'].includes(H.view))renderSoon()}).catch(()=>{SC.bb={ours,opp}});
  return null}

/* ---------- the Roster Deep Dive file (League Crossover Finder), Niko and Adam only ----------
   Loaded once from a file (Scouting panel → Load a deep dive file) into config/fbdeep, which only Niko and Adam
   can read. "me" in the file is Niko, who ran it. */
function scDeep(){if(SC.deepAsk)return SC.deep;SC.deepAsk=true;if(!H.admin)return null;
  FB.db.doc('config/fbdeep').get().then(s=>{SC.deep=s.exists?s.data():null;SC.dx=null;if(H.view==='game')renderSoon()}).catch(()=>{});return null}
function scDeepIdx(){const D=SC.deep;if(!D||!D.teams)return null;if(SC.dx)return SC.dx;const by={},tm={};
  D.teams.forEach(t=>{if(t.lg==='FLAG')tm[scN(oppShortName(t.team))]=t;(t.players||[]).forEach(p=>{const n=scN(p.n);(by[n]=by[n]||[]).push(Object.assign({lg:t.lg,team:t.team},p))})});
  return SC.dx={by,tm}}
const SC_ME='Niko';
// Niko coached every 3/4 team with Adam and every 5/6 team with Kevin, so the file's "me" reads as "our team".
function scDeepTxt(x){return String(x).replace(/^★ coached by me/,'★ Played on our team').replace(/^played vs me/,'Played against our teams').replace(/^teammate of:/,'Teammate of:')
  .replace(/^Coached: /,'On our team: ').replace(/on my team names before/,'on our teams').replace(/^Prior teams: /,'Prior teams: ')}
async function scDeepLoad(file){if(!file)return;let d;try{d=JSON.parse(await file.text())}catch(e){toast('That file isn’t a deep dive file.');return}
  if(!d||d.format!=='hub-deepdive'||!Array.isArray(d.teams)){toast('That file isn’t a deep dive file.');return}
  try{await FB.db.doc('config/fbdeep').set(Object.assign({},d,{at:Date.now(),by:myName()}));SC.deep=d;SC.dx=null;
    toast(`Deep dive loaded: ${d.teams.length} teams, ${d.teams.reduce((a,t)=>a+(t.players||[]).length,0)} players.`);renderAll()}
  catch(e){toast('Couldn’t save it (only Niko and Adam can load the deep dive).')}}

/* ---------- P2P index ---------- */
function scIndex(){if(typeof svStart==='function')svStart();if(!SV.docs)return null;if(SC.idx&&SC.idxOf===SV.docs)return SC.idx;
  const by={},last={},teams={};
  SV.docs.forEach(d=>Object.entries(d.rosters||{}).forEach(([team,L])=>{const key=d.id+'|'+team;teams[key]=(L||[]).slice();
    (L||[]).forEach(n=>{const a={d,team,key,label:`${d.season} ${d.site} ${team}`};(by[scN(n)]=by[scN(n)]||[]).push(a);const l=scN(scLast(n));if(l){last[l]=last[l]||new Set();last[l].add(scN(n))}})}));
  SC.idx={by,last,teams};SC.idxOf=SV.docs;return SC.idx}
// Our kids across every football team this coach can see.
function scOurKids(){const out={};(H.teams||[]).forEach(k=>roster(k).forEach(p=>{const n=scN(p.n);(out[n]=out[n]||[]).push({k,n:p.n})}));return out}
// Our coaches, matched to the league's coach lists by last name and the first three letters of the first name.
function scOurCoaches(){const out=[];Object.values(TEAMS).forEach(t=>String(t.coach||'').split('/').forEach(c=>{const n=c.replace(/\(.*?\)/g,'').trim();const w=scWords(n);
  if(w.length>1&&!out.some(x=>x.n===n))out.push({n,key:scN(w[w.length-1])+scN(w[0]).slice(0,3)})}));return out}
function scCoachedBy(d,team){const s=(d.coaches||{})[team];if(!s)return null;const C=scOurCoaches();
  for(const c of String(s).split(',')){const w=scWords(c.replace(/\(.*?\)/g,''));if(w.length<2)continue;const key=scN(w[w.length-1])+scN(w[0]).slice(0,3);const hit=C.find(x=>x.key===key);if(hit)return hit.n}
  return null}

/* ---------- the opponent's roster ---------- */
// Their P2P team for this game: our division, Temecula first, the newest season that has them
// (the sample season uses last fall's rosters).
function scOppTeam(k,g){const ix=scIndex();if(!ix)return null;const t=TEAMS[k];if(!g||!g.opp)return {none:'No opponent on this game yet.'};
  const want=scN(oppShortName(g.opp)),divs=[...new Set(SV.docs.map(d=>d.div))];const div=typeof svDivFor==='function'?svDivFor(divs,t.grade,t.girls):null;
  const site=(typeof LASTFALL!=='undefined'&&LASTFALL[k]||{}).site||'Temecula';
  const C=SV.docs.filter(d=>(!div||d.div===div)&&(!g.sample||/^fall/i.test(d.season))).sort((a,b)=>scSeasonN(b.season)-scSeasonN(a.season)||(a.site===site?-1:b.site===site?1:0));
  for(const d of C){const team=Object.keys(d.rosters||{}).find(x=>scN(oppShortName(x))===want||scN(x)===want);if(team&&(d.rosters[team]||[]).length)return {d,team,players:d.rosters[team]}}
  const dx=scDeepIdx(),dt=dx&&dx.tm[want];if(dt)return {d:{id:'deep',season:dt.season,site:dt.site,div:'',games:[],coaches:{}},team:dt.team,players:dt.players.map(p=>p.n)};
  return {none:`No P2P roster for ${g.opp} yet. Rosters come in with the weekly league sync once P2P posts the Spring teams.`}}

// The deep dive: one row per opponent player, plus a quick read for the whole team.
function scDive(k,g){scDeep();const O=scOppTeam(k,g);if(!O||O.none)return O;const ix=scIndex(),kids=scOurKids(),bb=scBB()||{ours:{},opp:{}};
  const sy=scSchoolYear(O.d.season),gr0=scGrades(O.d.div);const groups={};
  const kidsOn=key=>(ix.teams[key]||[]).filter(n=>kids[scN(n)]).map(n=>first(n));
  const P=O.players.map(n=>{const nn=scN(n),apps=(ix.by[nn]||[]).filter(a=>a.key!==O.d.id+'|'+O.team).sort((a,b)=>scSeasonN(b.d.season)-scSeasonN(a.d.season));
    const know=[],pt=[],bbx0=[],dps=(scDeepIdx()||{by:{}}).by[nn]||[];let dgr=null;let lo=gr0?gr0[0]:null,hi=gr0?gr0[1]:null;
    apps.forEach(a=>{pt.push(a.label);(groups[a.label]=groups[a.label]||[]).push(n);
      const r=scGrades(a.d.div),y=scSchoolYear(a.d.season);if(r&&y!=null&&sy!=null&&lo!=null){lo=Math.max(lo,r[0]+sy-y);hi=Math.min(hi,r[1]+sy-y)}
      const ch=scCoachedBy(a.d,a.team);if(ch)know.push({t:`Coached by our ${ch} on ${a.label}`,hot:1});
      const mates=kidsOn(a.key).filter(x=>scN(x)!==scN(first(n)));if(mates.length)know.push({t:`Played with ${mates.join(', ')} on ${a.label}`,hot:1});
      (a.d.games||[]).filter(x=>x.home===a.team||x.away===a.team).forEach(x=>{const other=x.home===a.team?x.away:x.home;const ks=kidsOn(a.d.id+'|'+other);if(!ks.length)return;
        const us=x.home===a.team?x.as:x.hs,them=x.home===a.team?x.hs:x.as;const sc=us!=null&&us!==''&&them!=null&&them!==''?` (${+us>+them?'W':+us<+them?'L':'T'} ${us}-${them} for ${oppShortName(other)})`:'';
        know.push({t:`Played against ${ks.join(', ')}: ${a.d.season} ${a.team} vs ${oppShortName(other)}${sc}`})})});
    // Siblings: a last name shared with one of our kids that's rare in the league.
    const ln=scN(scLast(n));if(ln&&!dps.some(r=>(r.sib||[]).length)&&(ix.last[ln]||new Set()).size<=3)Object.values(kids).flat().forEach(c=>{if(scN(scLast(c.n))===ln&&scN(c.n)!==nn)know.push({t:`Same last name as our ${c.n} (sibling?)`})});
    if(kids[nn])know.unshift({t:`Same name as our ${kids[nn][0].n}`,hot:1});
    dps.forEach(r=>{if(r.gr!=null)dgr=r.gr;(r.hist||[]).forEach(h=>{const t=scDeepTxt(h);if(/^Prior teams: /.test(t))t.slice(13).split(/;\s*/).forEach(x=>x&&pt.push(x.trim()));else know.push({t,hot:/^(★|Teammate|Played vs)/.test(t)?1:0})});
      if(r.also)know.push({t:`Also on ${r.also}`});
      if(r.lg==='HOOPS'&&r.past)bbx0.push(scDeepTxt(r.past).replace(/\s*Played together before:.*$/,''));
      (r.sib||[]).forEach(x=>know.push({t:`Same last name: ${x.replace(/^🧢 coach /,'coach ').replace(/ same team$/,', same team')}${r.sr==='rare'?' (likely family)':''}`}))});
    if(lo==null||lo!==hi){if(dgr!=null){lo=hi=dgr}}
    (bb.ours[nn]||[]).forEach(t=>know.push({t:`Basketball: on our ${t}`,hot:1}));
    const bbx=bbx0;(bb.opp[nn]||[]).forEach(o=>{know.push({t:`Basketball: plays for ${o.team} (MVYB)`});(o.pt||[]).forEach(x=>bbx.push(x))});
    const seen=new Set();const K=know.filter(x=>!seen.has(x.t)&&seen.add(x.t));
    return {n,gr:lo!=null&&lo===hi?lo:null,know:K,pt:[...new Set(pt)],bb:[...new Set(bbx)]}});
  const g2=Object.entries(groups).filter(([,L])=>L.length>=2).sort((a,b)=>b[1].length-a[1].length);
  const coached=P.filter(p=>p.know.some(x=>/^(Coached by our|★ Played on our team)/.test(x.t))).map(p=>p.n);
  const known=P.filter(p=>p.know.some(x=>x.hot)).length;
  const vets=P.filter(p=>p.pt.length).length;const qr=[];
  qr.push(`${vets} of ${P.length} have past flag or rec teams on file${vets?'':' (a new group)'}`);
  if(g2[0]&&g2[0][1].length>=3)qr.push(`${g2[0][1].length} of them played together on ${g2[0][0]}: expect chemistry`);
  if(coached.length)qr.push(`Our coaches have coached: ${coached.join(', ')}`);
  qr.push(known?`${known} of ${P.length} have played with, for or against us`:'No shared history with our kids found');
  const dt=(scDeepIdx()||{tm:{}}).tm[scN(oppShortName(O.team))];const info=[];
  if(dt){if(dt.coach)info.push(`Coach: ${dt.coach}`);(dt.info||[]).forEach(x=>info.push(x.replace(/^Coached kids I had/,'Coached kids from our teams')))}
  return {O,P,groups:g2,qr,info,bbOn:!!H.admin,deep:SC.deep}}

/* ---------- on screen (Game day) ---------- */
function scPanel(k,g){const D=scDive(k,g);const opp=g.opp||'the opponent';
  if(D===null)return `<div class="panel"><h2>Scouting · ${esc(opp)}</h2><p class="small">Loading league rosters…</p></div>`;
  if(D.none)return `<div class="panel"><h2>Scouting · ${esc(opp)}</h2><p class="small">${esc(D.none)}</p></div>`;
  return `<div class="panel"><h2>Scouting · ${esc(opp)} <span class="r">${D.P.length} players · ${esc(D.O.d.season)} ${esc(D.O.d.site)} roster${D.bbOn?' · P2P + MVYB':''}</span></h2>
   ${g.sample?`<div class="sampleban">Sample: this is ${esc(D.O.team)}’s ${esc(D.O.d.season)} roster. With the Spring schedule it uses the Spring rosters.</div>`:''}
   <div class="scq">${D.qr.map(x=>`<div>${esc(x)}</div>`).join('')}</div>${D.info.length?`<div class="small" style="margin:6px 0">${D.info.map(esc).join('<br>')}</div>`:''}
   <details class="scd" ${LS.get('sc.open',false)?'open':''}><summary>Roster deep dive (${D.P.length})</summary>
   ${D.groups.length?`<div class="small" style="margin:6px 0"><b>Played together before:</b> ${D.groups.slice(0,6).map(([l,L])=>`${esc(l)}: ${esc(L.map(first).join(', '))}`).join(' · ')}</div>`:''}
   ${D.P.map(p=>`<div class="scp"><div><b>${esc(p.n)}</b>${p.gr!=null?` <span class="small"><b>${p.gr?scOrd(p.gr):'K'} grade</b></span>`:''}</div>
     ${p.know.length?p.know.map(x=>`<div class="${x.hot?'hot':''}">${esc(x.t)}</div>`).join(''):'<div class="small">No connection to our kids found</div>'}
     <div class="small">${p.pt.length?'Past teams: '+esc(p.pt.join(' · ')):'No past teams on file'}${p.bb.length?' · Basketball: '+esc(p.bb.join(' · ')):''}</div></div>`).join('')}
   <p class="small">Grades are estimates from the divisions they’ve played in. Siblings are a guess from rare shared last names, so double-check.</p></details>
   ${scDeepRow()}</div>`}
function scDeepRow(){if(!H.admin)return '';const d=SC.deep;
  return `<div class="small" style="margin-top:8px;display:flex;gap:8px;align-items:center;flex-wrap:wrap">${d?`From the Roster Deep Dive (${esc(d.source||'deep dive')}, pulled ${esc(d.pulled||'')}) plus the weekly P2P sync.`:'Only the weekly P2P sync so far: load the Roster Deep Dive file for history, basketball and sibling checks.'}
   <label class="btn ghost sm">⬆ ${d?'Load a newer':'Load the'} deep dive file<input type="file" id="scDeepF" accept=".json,application/json" hidden></label></div>`}
function scWire(){const d=document.querySelector('.scd');if(d)d.ontoggle=()=>LS.set('sc.open',d.open);const f=$('scDeepF');if(f)f.onchange=e=>scDeepLoad(e.target.files[0])}

/* ---------- on paper (page 2 of the game plan) ---------- */
function scSheetHtml(k,g){const D=scDive(k,g);const t=TEAMS[k];if(!D||D.none)return '';
  return `<div class="scs"><div class="sh"><b>${typeof shLogo==='function'?`<img class="scl" src="${shLogo(t)}" alt="">`:''}${typeof shOpp==='function'&&shOpp(k,g.opp||'').logo?`<img class="scl" src="${shAbs(shOpp(k,g.opp||'').logo)}" alt="">`:''}SCOUTING · ${esc(String(g.opp||'').toUpperCase())}</b><span>Coaches only · ${esc(D.O.d.season)} ${esc(D.O.team)} roster · from the Roster Deep Dive</span></div>
   <table><thead><tr><th>#</th><th>PLAYER · GRADE</th><th>HOW WE KNOW THEM</th><th>PAST TEAMS</th><th>NOTES</th></tr></thead><tbody>
   ${D.P.map(p=>`<tr><td class="no"></td><td class="pn">${esc(p.n)}${p.gr!=null?`<span class="gr">${p.gr?scOrd(p.gr):'K'}</span>`:''}</td>
     <td class="kn">${p.know.length?p.know.map(x=>`<div class="${x.hot?'hot':''}">${esc(x.t)}</div>`).join(''):'<span class="mu">No connection found</span>'}</td>
     <td class="pt">${p.pt.length?p.pt.map(esc).join('<br>'):'<span class="mu">none on file</span>'}${p.bb.length?`<div class="mu">Basketball: ${esc(p.bb.join('; '))}</div>`:''}</td><td class="wr"></td></tr>`).join('')}</tbody></table>
   <div class="chem"><b>Quick read:</b> ${D.qr.map(esc).join(' · ')}${D.info.length?' · '+D.info.map(esc).join(' · '):''}</div>${D.groups.length?`<div class="chem"><b>Played together before:</b> ${D.groups.slice(0,6).map(([l,L])=>`${esc(l)}: ${esc(L.join(', '))}`).join(' | ')}</div>`:''}
   <div class="ft">Grades are estimates from league history · siblings are shared rare last names, so double-check</div></div>`}
const SC_SHEETCSS=`.scs .sh img.scl{height:26px;vertical-align:-6px;margin-right:8px}.scs{break-before:page;page-break-before:always;padding-top:4px}.scs .sh{display:flex;justify-content:space-between;align-items:baseline;border-bottom:4px solid #111;padding-bottom:4px;margin-bottom:6px}.scs .sh b{font-size:18px;letter-spacing:.04em}.scs .sh span{font-size:11px;color:#444;font-weight:700}
  .scs table{width:100%;border-collapse:collapse;font-size:11px}.scs th{background:#efe7cf;color:#111;font-size:9.5px;letter-spacing:.06em;padding:4px;text-align:left}.scs td{border:1px solid #999;padding:4px;vertical-align:top}
  .scs td.no{width:26px}.scs td.pn{font-weight:800;width:20%}.scs .gr{display:inline-block;margin-left:5px;font-size:9px;background:#eee;border-radius:3px;padding:0 4px}.scs td.kn .hot{color:#c8102e;font-weight:800}.scs td.pt{width:22%;font-size:10px}.scs td.wr{width:18%}
  .scs .mu{color:#777}.scs .chem{font-size:11px;margin-top:6px}.scs .ft{font-size:9px;color:#777;margin-top:6px}`;
