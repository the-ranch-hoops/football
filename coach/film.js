/* ===== Coaches' Hub: Film library (football and basketball game film on YouTube) =====
   One doc per video in fbfilm/<id> (needs the fbfilm rules block, see shared/RULES-CHANGE.md):
     {yt, title, date, pub, sport:'fb'|'bb', season:'Fall 2026', div:'3/4', team:'Buffaloes', opp, oppCoach,
      us, them, part, pl (playlist), fb (football team key whose coaches may watch it), notes, at, by}
   Niko and Adam add, import and edit; a team's other coaches watch films tagged with their team.
   Seasons: football runs Spring and Fall, basketball Summer and Winter. Search finds an opponent across every
   season and division (by name or by their head coach), so a 5/6 opponent shows the games from 3/4. */
const FM={list:null,on:null,denied:false,q:'',sport:LS.get('fm.sport',''),season:'',play:null,edit:null,imp:null,msg:''};
const FM_KINDS=[['','Game'],['playoff','Playoffs'],['allstar','All-Star'],['scout','Scouting']];
// Library categories: [id, label, test].
const FM_CATS=[['','All',v=>true],['game','Games',v=>v.sport!=='bb'&&!v.kind],['playoff','Playoffs',v=>v.kind==='playoff'],['as','All-Star',v=>v.kind==='allstar'],['sc','Scouting',v=>v.kind==='scout'],['bb','Basketball',v=>v.sport==='bb']];
const FM_PARTS=['Full game','1st half','2nd half','Highlights','Other'];
// Film details are edited only by the person who shot and posted it: the Firestore rules let only
// that account read filmowner/*, so a successful read here means "show the edit buttons".
function fmOwnerCheck(){if(FM.ownerChecked)return;FM.ownerChecked=1;FB.fs.doc('filmowner/check').get().then(()=>{FM.owner=true;if(H.view==='film')renderAll()},()=>{FM.owner=false})}
function fmSub(){fmOwnerCheck();if(FM.on&&(H.admin||FM.onK===H.k))return;if(FM.on){FM.on();FM.list=null}FM.onK=H.k;let q=FB.db.collection('fbfilm');if(!H.admin)q=q.where('fb','==',H.k);
  FM.on=q.onSnapshot(s=>{FM.list=s.docs.map(d=>Object.assign({id:d.id},d.data()));if(H.view==='film')renderSoon()},
    e=>{FM.list=[];FM.denied=e&&e.code==='permission-denied';if(H.view==='film')renderAll()})}
const fmSeasons=sp=>sp==='bb'?['Summer','Winter']:['Spring','Fall'];
// Season from a date: football Spring (Jan–Jun) / Fall (Jul–Dec); basketball Winter (Nov–Mar, named by the year it starts) / Summer (Apr–Oct).
function fmSeasonOf(sport,date){if(!date)return '';const d=pd(date),m=d.getMonth()+1,y=d.getFullYear();
  if(sport==='bb')return m>=11?`Winter ${y}`:m<=3?`Winter ${y-1}`:`Summer ${y}`;
  if(sport==='fb')return m<=6?`Spring ${y}`:`Fall ${y}`;return ''}
function fmSeasonKey(s){const m=/(\w+) (\d{4})/.exec(s||'');if(!m)return 0;return +m[2]*10+({Winter:1,Spring:2,Summer:3,Fall:4}[m[1]]||0)}
const fmNK=s=>String(s||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
// School year a season belongs to (Fall 2025 and Spring 2026 are both 2025–26), and the grade then of the kids a team's film follows.
function fmSY(season){const m=/(\w+) (\d{4})/.exec(season||'');if(!m)return null;return /^(Fall|Winter)$/i.test(m[1])?+m[2]:+m[2]-1}
function fmNowSY(){const d=new Date();return d.getMonth()>=6?d.getFullYear():d.getFullYear()-1}
function fmGradeIn(P,season){const sy=fmSY(season);if(!P||P.grade===''||P.grade==null||sy==null)return null;return +P.grade-(fmNowSY()-sy)}
const fmDivOf=g=>g==null?'':g<=0?'K/1':g<=2?'1/2':g<=4?'3/4':g<=6?'5/6':'7/8';
const fmGradeName=g=>g==null?'':g<=0?'K':g+(g===1?'st':g===2?'nd':g===3?'rd':'th');
// Names a title can use for a Hub team: "Colorado", "Buffaloes", "Buffs", "Colorado Buffaloes".
function fmNamesOf(k){const t=TEAMS[k],n=new Set([t.name,t.short,t.name.split(' ').slice(0,-1).join(' ')].map(fmNK));
  if(/buffalo/i.test(t.name))['buffs','cu'].forEach(x=>n.add(x));if(/longhorn/i.test(t.name))n.add('horns');return n}
// The film's Hub team, or with none set yet any of our own teams (Colorado, Chicago Bears, Texas Longhorns...).
function fmOurNames(P){const n=new Set();if(P&&P.past){const w=P.name.split(/\s+/).filter(Boolean),ini=w.map(x=>x[0]).join('');
    [P.name,w.slice(-1)[0],ini,ini+'u',...String(P.aka||'').split(',')].forEach(x=>{if(x&&String(x).trim())n.add(fmNK(x))});return n}
  (P&&TEAMS[P.fb]?[P.fb]:P2P_ORDER.filter(k=>TEAMS[k])).forEach(k=>fmNamesOf(k).forEach(x=>n.add(x)));return n}
const fmTeamKeyOf=name=>P2P_ORDER.find(k=>TEAMS[k]&&fmNamesOf(k).has(fmNK(name)));
// "USC - 0 @ Colorado - 52", "Colorado 24 @ Texas Tech 13", "Buffs 20 vs Raiders 12"
function fmScoreLine(t){// A score stands apart from the name ("49ers 12", "Broncos - 13"), so "49ers" is never team "4" with 9 points.
  const m=/^\s*(.+?)(?:\s*[-–:]\s*|\s+)(\d{1,3})\s*(@|\bvs\.?|\bv\.?|\bat\b)\s*(.+?)(?:\s*[-–:]\s*|\s+)(\d{1,3})(?![\w\/.])/i.exec(t);
  return m?{a:m[1].trim(),as:m[2],b:m[4].trim(),bs:m[5],at:m[3]==='@'||/^at$/i.test(m[3])}:null}
// Fills what follows from the film's Hub team: who "us" is in the score, division from its grade, and Scouting for
// film from before its first filmed season (or titled "scout"). Runs on import and whenever the team, date or season changes.
// The name in the score changes over the years (Broncos in 1/2, Colorado in 3/4, Fire Hawks for All-Stars). For each Hub
// team, season and All-Star-or-not, the name in most of its score titles is "us". Learned from the whole batch before guessing.
const fmLine=t=>fmScoreLine(String(t||'').replace(/(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{2,4})/g,'').replace(/^\W+/,''));
const fmIsAll=o=>/all[\s-]?stars?\b/i.test(`${o.title||''} ${o.desc||''}`);
const fmLKey=o=>`${o.fb||''}|${o.season||''}|${fmIsAll(o)?'as':''}`;
function fmLearn(items){const C={},N={};
  items.forEach(o=>{const L=fmLine(o.title);if(!L||!o.fb||!o.season)return;const k=fmLKey(o);C[k]=C[k]||{};
    [L.a,L.b].forEach(x=>{const n=fmNK(x);C[k][n]=(C[k][n]||0)+1;N[n]=x})});
  const M=new Map();Object.entries(C).forEach(([k,c])=>{const r=Object.entries(c).sort((a,b)=>b[1]-a[1]);
    if(r[0][1]>=2&&(!r[1]||r[0][1]>r[1][1]))M.set(k,N[r[0][0]])});return M}
// Guess a batch: a first pass finds each video's team and season, then the teams are learned (with the library for
// context) and every video is guessed again. keep(v,g) can fill gaps from what was saved before.
function fmGuessAll(list,keep){FM.learn=null;const g1=list.map(v=>{const g=fmGuess(v);if(keep)keep(v,g);return g});
  const have=new Set(list.map(v=>v.yt));FM.learn=fmLearn(g1.concat(fmVids().filter(v=>!have.has(v.yt))));
  const out=list.map(v=>{const g=fmGuess(v);if(keep)keep(v,g);fmApply(g);return g});FM.learn=null;return out}
function fmApply(o){const P=fmTeamCfg(o.fb);const t=o.title||'';
  if(P&&o.sport!=='bb'&&!o.team)o.team=P.past?P.name:TEAMS[P.fb].short;
  const L=fmScoreLine(t.replace(/(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{2,4})/g,'').replace(/^\W+/,'')),our=fmOurNames(P);
  const ln=FM.learn&&FM.learn.get(fmLKey(Object.assign({},o,{season:o.season||fmSeasonOf(o.sport,o.date)})))
    ||(L&&o.team&&[L.a,L.b].find(x=>fmNK(x)===fmNK(o.team)))||'';  // else the team named in the title ("Nuggets")
  if(L&&(our.size||ln)){let A=our.has(fmNK(L.a)),B=our.has(fmNK(L.b));
    if(A===B&&ln){A=fmNK(L.a)===fmNK(ln);B=fmNK(L.b)===fmNK(ln)}else if(ln&&fmNK(ln)!==fmNK(A?L.a:L.b)&&(fmNK(L.a)===fmNK(ln)||fmNK(L.b)===fmNK(ln))){A=fmNK(L.a)===fmNK(ln);B=!A}
    if(A!==B){if(o.sportBy!=='kw'){o.sport='fb';o.sportBy='score'}o.opp=A?L.b:L.a;o.us=A?L.as:L.bs;o.them=A?L.bs:L.as;o.ha=!L.at?'':A?'AWAY':'HOME';const side=A?L.a:L.b,k=fmTeamKeyOf(side)||(our.has(fmNK(side))&&P&&TEAMS[P.fb]?P.fb:'');o.team=P&&P.past&&our.has(fmNK(side))?P.name:k?TEAMS[k].short:side}
    else if(o.opp)o.opp=o.opp.replace(/\s*[-–]?\s*\d{1,3}$/,'')}  // sides unknown: "Michigan 33" -> "Michigan"
  else if(L&&o.opp)o.opp=o.opp.replace(/\s*[-–]?\s*\d{1,3}$/,'');
  if(o.sport&&o.date&&!o.seasonFromTitle)o.season=fmSeasonOf(o.sport,o.date);
  const first=P&&P.first&&o.sport==='fb'?fmSeasonKey(P.first):0;
  const all=`${t} ${o.desc||''}`;
  o.round=fmRound(all);
  o.kind=o.forceKind!=null?o.forceKind:/scout/i.test(all)||(first&&o.season&&fmSeasonKey(o.season)<first)?'scout':/all[\s-]?stars?\b/i.test(all)?'allstar':/quarter-?final|semi-?final|championship|playoff|\bfinals?\b/i.test(all)?'playoff':'';
  if(o.kind==='allstar'&&!ln)o.team='All-Stars';
  if(o.kind==='scout'){o.div='';o.us='';o.them='';o.opp=L?`${L.a} vs ${L.b}`:o.opp;o.team=''}
  else if(P&&P.past){if(P.div)o.div=P.div}
  else if(o.sport==='fb'){const g=fmGradeIn(P,o.season);if(g!=null)o.div=fmDivOf(g);
    else if(P&&TEAMS[P.fb]&&fmSY(o.season)===fmNowSY())o.div=TEAMS[P.fb].grade}  // no grade set: this school year's division is the team's own
  return o}
// "Gold Division Quarterfinal", "Semifinal", "Game 8": the round, as the title or description says it.
function fmRound(t){const m=/((?:gold|silver|bronze|platinum)\s+divi?si?on\s+(?:\d\s+)?)?(quarter-?final|semi-?final|championship|playoffs?|finals?)\b/i.exec(t);
  if(m)return m[0].toLowerCase().replace(/\s+/g,' ').replace(/\b\w/g,c=>c.toUpperCase()).replace(/Divison/,'Division');const g=/\bgame\s*#?\s*(\d{1,2})\b/i.exec(t);return g?'Game '+g[1]:''}
const FM_MON='jan feb mar apr may jun jul aug sep oct nov dec'.split(' ');
// "November 15th, 2026" / "Nov 15 2026" in a title or description.
function fmLongDate(t){const m=/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(20\d\d)\b/i.exec(t||'');
  return m?`${m[3]}-${String(FM_MON.indexOf(m[1].toLowerCase().slice(0,3))+1).padStart(2,'0')}-${m[2].padStart(2,'0')}`:''}
// Best guesses from a YouTube title and playlist (every guess shows in the review table before anything is saved).
function fmGuess(v){const t=`${v.pl||''} ${v.title||''}`,o={title:v.title,desc:v.desc||'',forceKind:v.forceKind};
  o.fb=v.fb||fmTeamOfPl(v.pl,v.title);
  o.sport=/basket|hoops|mvyb|b-?ball|nugget|laker|\bnba\b/i.test(t)?'bb':/flag|football|p2p|pylon|\btd\b|touchdown/i.test(t)?'fb':'';if(o.sport)o.sportBy='kw';
  let date='';const m=/(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{2,4})/.exec(v.title||'');
  if(m){const y=+m[3]<100?2000+ +m[3]:+m[3];date=`${y}-${String(m[1]).padStart(2,'0')}-${String(m[2]).padStart(2,'0')}`}
  o.date=date||fmLongDate(v.title)||fmLongDate(v.desc)||(v.pub||'').slice(0,10);
  if(!o.sport&&o.fb)o.sport='fb';
  if(!o.sport&&o.date){const mo=pd(o.date).getMonth()+1;o.sport=[3,4,5,9,10,11].includes(mo)?'fb':[1,2,6,7,12].includes(mo)?'bb':''}
  o.season=fmSeasonOf(o.sport,o.date);
  // "(Fall 2024)" in the title wins over the upload date, which then isn't the game date.
  const ts=/\b(spring|fall|summer|winter)\s+(20\d\d)\b/i.exec(v.title||'')||/\b(spring|fall|summer|winter)\s+(20\d\d)\b/i.exec(v.desc||'');
  if(ts){const se=ts[1][0].toUpperCase()+ts[1].slice(1).toLowerCase()+' '+ts[2];if(se!==o.season){o.season=se;o.seasonFromTitle=true;if(!date)o.date=''}}
  const dv=/\b([1357])\s*[\/-]\s*([2468])\b/.exec(t);o.div=dv?`${dv[1]}/${dv[2]}`:'';
  const op=/(?:\bvs\.?|\bv\.|\bversus|@|\bagainst)\s+([A-Za-z0-9' &.-]+?)(?=\s*(?:\d{1,2}[\/.-]\d|[-–|(,]|\bgame\b|\b(?:1st|2nd|first|second)\s+half\b|\bhalf\b|\bfull\b|\b(?:q|quarter\s*)[1-4]\b|\b[1-4](?:st|nd|rd|th)\s+(?:q|quarter)\b|\bhighlights?\b|\bscrimmage\b|$))/i.exec(v.title||'');o.opp=op?op[1].replace(/^the\s+/i,'').trim():'';
  const sc=/\b(\d{1,3})\s*[-–]\s*(\d{1,3})\b(?![\/.-]\d)/.exec((v.title||'').replace(/(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{2,4})/g,''));if(sc){o.us=sc[1];o.them=sc[2]}
  o.part=/1st half|first half|\bh1\b/i.test(t)?'1st half':/2nd half|second half|\bh2\b/i.test(t)?'2nd half':/highlight/i.test(t)?'Highlights':/partial|clip/i.test(t)?'Other':'Full game';
  const tm=/(buff?alo(?:e?s)?|buffs|nuggets|lakers|bears|longhorns)/i.exec(t);o.team=tm?({buffs:'Buffaloes',nuggets:'Nuggets',lakers:'Lakers',bears:'Bears',longhorns:'Longhorns'}[tm[1].toLowerCase()]||'Buffaloes'):'';
  return fmApply(o)}
// Setup (fbfilm/_cfg): {teams:{fbuf56:{grade:'6',first:'Spring 2025'}}, pls:{"playlist name":"fbuf56"}}. Each playlist's film
// belongs to one Hub team; the grade and first season are those of the kids that team's film follows. An older setup
// (a list of kids) is read once for its teams and is replaced on the next Save.
function FM_CFG(){const c=(FM.list||[]).find(x=>x.id==='_cfg')||{};const teams=Object.assign({},c.teams||{}),pls=Object.assign({},c.pls||{}),past=(c.past||[]).slice();
  (c.players||[]).forEach(p=>{if(p.fb&&!teams[p.fb])teams[p.fb]={grade:p.grade??'',first:p.first||''}});
  return {teams,pls,past,legacy:c.players||[]}}
// Past teams: a season with a team that isn't in the Hub (e.g. North Dakota State, Spring 2026). Key 'x:<id>'; admins only.
const fmPast=k=>String(k||'').startsWith('x:')?FM_CFG().past.find(t=>'x:'+t.id===k):null;
const fmIsTeam=k=>!!(TEAMS[k]||fmPast(k));
function fmTeamLbl(k){const t=fmPast(k);return t?`${t.name}${t.season?' · '+t.season:''}`:TEAMS[k]?`${TEAMS[k].short} ${TEAMS[k].grade}`:''}
function fmTeamLogo(k){const t=fmPast(k);return t?(self.P2P_LOGO?P2P_LOGO(t.name):''):TEAMS[k]?`../${TEAMS[k].path}/logo.png`:''}
// <option>s for every team film can belong to: the Hub's teams, then past teams.
function fmTeamOpts(sel){const P=FM_CFG().past;return P2P_ORDER.filter(k=>TEAMS[k]).map(k=>`<option value="${k}" ${sel===k?'selected':''}>${esc(fmTeamLbl(k))}</option>`).join('')
  +(P.length?`<optgroup label="Past teams">${P.map(t=>`<option value="x:${esc(t.id)}" ${sel==='x:'+t.id?'selected':''}>${esc(fmTeamLbl('x:'+t.id))}</option>`).join('')}</optgroup>`:'')}
// The team a playlist's film belongs to: Setup's choice, else an older setup's name match.
function fmTeamOfPl(pl,title){const c=FM_CFG();if(pl&&c.pls[pl]!=null)return c.pls[pl];const t=`${pl||''} ${title||''}`;
  const p=c.legacy.find(p=>p.n&&p.fb&&new RegExp('\\b'+p.n.replace(/[^\w ]/g,'')+'\\b','i').test(t));return p?p.fb:''}
function fmTeamCfg(k){const X=fmPast(k);if(X)return {fb:k,past:1,name:X.name,season:X.season||'',div:X.div||'',aka:X.aka||''};if(!k||!TEAMS[k])return null;const t=FM_CFG().teams[k]||{};return {fb:k,grade:t.grade??'',first:t.first||''}}
// Captions off by default: YouTube can still switch them on from the viewer's own settings once a video starts,
// so the player is told to drop them a few times over the first seconds. The CC button still brings them back.
function fmNoCC(f){const send=()=>{try{f.contentWindow.postMessage(JSON.stringify({event:'command',func:'unloadModule',args:['captions']}),'*');
    f.contentWindow.postMessage(JSON.stringify({event:'command',func:'unloadModule',args:['cc']}),'*')}catch(e){}};
  f.addEventListener('load',()=>{try{f.contentWindow.postMessage(JSON.stringify({event:'listening',id:'fmIfr'}),'*')}catch(e){}[600,1500,3000,6000,10000].forEach(t=>setTimeout(send,t))})}
function fmVids(){return (FM.list||[]).filter(x=>x.id!=='_cfg'&&x.yt)}
const fmResTag=v=>{const r=fmResult(v);return r?` <span class="tagx ${r[0]==='W'?'fmw':r[0]==='L'?'fml':'fmtie'}">${r}</span>`:''};
function fmResult(v){if(v.us===''||v.us==null||v.them===''||v.them==null)return '';const a=+v.us,b=+v.them;return `${a>b?'W':a<b?'L':'T'} ${a}-${b}`}
function fmLabel(v){return [v.sport==='bb'?'Basketball':'',v.season,[v.div,v.team].filter(Boolean).join(' ')].filter(Boolean).join(' · ')}
function fmHits(v,q){if(!q)return true;const h=fmNK([v.title,v.opp,v.oppCoach,v.season,v.div,v.team,v.round,v.notes].join(' '));return fmNK(q).split(' ').every(w=>h.includes(w))}
// Opponents grouped across seasons: same name, or the same head coach under a new name in an older division.
function fmOpps(q){const V=fmVids().filter(v=>v.opp);const nq=fmNK(q);if(!nq)return [];
  const hit=V.filter(v=>fmNK(v.opp).includes(nq)||fmNK(v.oppCoach).includes(nq));
  const coaches=new Set(hit.map(v=>fmNK(v.oppCoach)).filter(Boolean)),names=new Set(hit.map(v=>fmNK(v.opp)));
  return V.filter(v=>names.has(fmNK(v.opp))||coaches.has(fmNK(v.oppCoach))).sort((a,b)=>(a.date||'').localeCompare(b.date||''))}

RENDER.film=function(){fmSub();
  if(FM.list===null){$('main').innerHTML='<div class="panel">Loading film…</div>';return}
  if(FM.denied){$('main').innerHTML=`<div class="panel"><h2>Film library</h2><p>The film library needs one small addition to the shared Firestore rules before it can load or save.
    It’s in the football repo: <code>shared/RULES-CHANGE.md</code>, section <b>Film library</b>. Publish it the same way as before (paste into the basketball repo’s <code>firestore.rules</code> on GitHub), then reload.</p></div>`;return}
  if(FM.imp)return fmImportView();
  const V=fmVids();const seasons=[...new Set(V.map(v=>v.season).filter(Boolean))].sort((a,b)=>fmSeasonKey(b)-fmSeasonKey(a));
  // The team picks the film (every sport linked to it); "All teams" lifts it.
  const NT=V.filter(v=>!fmIsTeam(v.fb));if(FM.none&&!NT.length)FM.none=false;if(FM.past&&(!H.admin||!fmPast(FM.past)))FM.past='';
  const VT=FM.none?NT:FM.past?V.filter(v=>v.fb===FM.past):FM.all?V:V.filter(v=>v.fb===H.k);
  // Each season's record (games and playoffs; halves of one game count once). Not for "All teams", which mixes teams.
  const REC={};if(!FM.all&&!FM.none)VT.forEach(v=>{if(v.kind==='scout'||v.kind==='allstar')return;const r=fmResult(v);if(!r)return;const s=v.season||'',k=(v.date||'')+'|'+fmNK(v.opp);
    REC[s]=REC[s]||{};REC[s][k]=r[0]});
  const recOf=s=>{const R=Object.values(REC[s]||{});if(!R.length)return '';const w=R.filter(x=>x==='W').length,l=R.filter(x=>x==='L').length,t=R.length-w-l;return `${w}-${l}${t?'-'+t:''}`};
  if(!FM_CATS.some(c=>c[0]===FM.sport))FM.sport='';
  const cat=(FM_CATS.find(c=>c[0]===FM.sport)||FM_CATS[0])[2];const L=VT.filter(v=>cat(v)&&(!FM.season||v.season===FM.season)&&fmHits(v,FM.q))
    .sort((a,b)=>fmSeasonKey(b.season)-fmSeasonKey(a.season)||(b.date||'').localeCompare(a.date||''));
  const opp=FM.q.trim().length>=3?fmOpps(FM.q):[];const playing=FM.play&&V.find(v=>v.id===FM.play);
  let last=null;
  $('main').innerHTML=`<div class="panel"><h2>Film library <span class="r">${FM.none?'No team · ':FM.past?esc(fmTeamLbl(FM.past))+' · ':FM.all?'':esc(TEAMS[H.k].short+' '+TEAMS[H.k].grade)+' · '}${VT.length} video${VT.length===1?'':'s'}</span></h2>
     <input id="fmQ" data-live="1" value="${esc(FM.q)}" placeholder="Search an opponent, their coach, a season, a team…" style="width:100%">
     <button class="mfold ${FM.fopen?'open':''}" id="fmFT"><span>Filters</span><b>${esc([FM.none?'No team':FM.past?fmTeamLbl(FM.past):FM.all?'All teams':TEAMS[H.k].short+' '+TEAMS[H.k].grade,(FM_CATS.find(c=>c[0]===FM.sport)||[0,'All'])[1],FM.season||'Every season'].join(' · '))}</b></button>
     <div class="mfoldb ${FM.fopen?'open':''}"><div class="chips fmteams" style="margin-top:8px">${H.teams.filter(k=>TEAMS[k]).map(k=>`<button class="chip ${!FM.all&&!FM.none&&!FM.past&&H.k===k?'on':''}" data-ft="${k}"><img src="../${TEAMS[k].path}/logo.png" alt="">${esc(TEAMS[k].short)} ${esc(TEAMS[k].grade)}</button>`).join('')}${H.teams.length>1?`<button class="chip ${FM.all&&!FM.none&&!FM.past?'on':''}" id="fmAll">All teams</button>`:''}${H.admin?FM_CFG().past.map(t=>{const k='x:'+t.id,lg=fmTeamLogo(k);return `<button class="chip ${FM.past===k?'on':''}" data-fpast="${esc(k)}">${lg?`<img src="${esc(lg)}" alt="">`:''}${esc(fmTeamLbl(k))}</button>`}).join(''):''}${H.admin&&NT.length?`<button class="chip warnb ${FM.none?'on':''}" id="fmNone" title="Videos whose playlist has no team in Setup: only admins see them">No team <span class="small">${NT.length}</span></button>`:''}</div>
     <div class="chips" style="margin-top:6px">${FM_CATS.map(([v,l])=>`<button class="chip ${FM.sport===v?'on':''}" data-fs="${v}">${l} <span class="small">${VT.filter(FM_CATS.find(c=>c[0]===v)[2]).length}</span></button>`).join('')}
      <select id="fmSeason" aria-label="Season"><option value="">Every season</option>${seasons.map(s=>`<option ${FM.season===s?'selected':''}>${esc(s)}</option>`).join('')}</select></div>
     ${FM.owner?`<div class="btnrow"><button class="btn sm" id="fmAdd">+ Add links</button><button class="btn ghost sm ${FM.sel?'on':''}" id="fmSel" title="Tick videos and move them to a team">☑ Select</button><button class="btn ghost sm" id="fmImp">⬇ Import from YouTube</button><button class="btn ghost sm" id="fmCfg" title="Which team each playlist belongs to, and each team's grade and first season">⚙ Setup</button><button class="btn ghost sm" id="fmRe" title="Read every video's title and description from YouTube again: opponent, score, date, round, division and type">↻ Re-read from YouTube</button>${FM.msg?`<span class="small">${esc(FM.msg)}</span>`:''}</div>`:''}</div></div>
   ${FM.sel?`<div class="panel fmselbar"><b>${FM.sel.size} selected</b> <select id="fmSelT" aria-label="Move to team"><option value="">Move to team…</option>${fmTeamOpts('')}<option value="-">No team</option></select>
     <select id="fmSelK" aria-label="Type"><option value="?">Keep type</option>${FM_KINDS.map(([k,l])=>`<option value="${k}">${l}</option>`).join('')}</select>
     <button class="btn sm" id="fmSelGo" ${FM.sel.size?'':'disabled'}>Apply</button><button class="btn ghost sm" id="fmSelAll">Tick all ${L.length} shown</button><button class="btn ghost sm" id="fmSelX">Done</button></div>`:''}
   ${playing?`<div class="panel fmplay"><div class="fmv"><iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(playing.yt)}?autoplay=1&rel=0&cc_load_policy=0&enablejsapi=1&playsinline=1" id="fmIfr" title="${esc(playing.title||'Game film')}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe></div>
     <div class="btnrow"><b>${esc(playing.opp?(playing.ha==='AWAY'?'@ ':'vs ')+playing.opp:playing.title||'')}</b><span class="small">${esc(fmLabel(playing))}${playing.date?' · '+esc(fmtD(playing.date)):''}${fmResult(playing)?' · '+fmResult(playing):''}</span><a class="btn ghost sm" href="https://youtu.be/${encodeURIComponent(playing.yt)}" target="_blank" rel="noopener">Open in YouTube</a><button class="btn ghost sm" id="fmClose">Close</button></div></div>`:''}
   ${opp.length>1?`<div class="panel"><h2>History vs ${esc(FM.q)} <span class="r">${opp.length} games</span></h2>${opp.map(v=>`<div class="fmh"><button class="btn ghost sm" data-fplay="${esc(v.id)}">▶</button><span><b>${esc(v.season||'')}</b> ${esc([v.div,v.team].filter(Boolean).join(' '))} vs <b>${esc(v.opp)}</b>${v.oppCoach?` (coach ${esc(v.oppCoach)})`:''}</span><span class="small">${v.date?esc(fmtD(v.date)):''} ${fmResult(v)}</span></div>`).join('')}</div>`:''}
   <div class="panel">${L.length?L.map(v=>{const hd=v.season!==last?`<h3 class="pbg">${esc(v.season||'No season yet')}${recOf(v.season||'')?`<span class="fmrec">${recOf(v.season||'')}</span>`:''}</h3>`:'';last=v.season;const sc=v.kind==='scout';
      return hd+`<div class="fmrow">${FM.sel?`<input type="checkbox" class="fmck" data-fsel="${esc(v.id)}" ${FM.sel.has(v.id)?'checked':''} aria-label="Select">`:''}<button class="fmthumb" data-fplay="${esc(v.id)}" aria-label="Play ${esc(v.title||'')}"><img loading="lazy" src="https://i.ytimg.com/vi/${encodeURIComponent(v.yt)}/mqdefault.jpg" alt=""><span>▶</span></button>
        <div class="fmi"><div>${sc?'<span class="tagx fmsct">Scouting</span> ':v.kind==='allstar'?'<span class="tagx fmast">All-Star</span> ':v.kind==='playoff'?'<span class="tagx fmpo">Playoffs</span> ':''}<b>${sc?esc(v.opp||v.title||'Film'):v.opp?(v.ha==='AWAY'?'@ ':'vs ')+P2P_LOGO_IMG(v.opp,{sport:v.sport==='bb'?'bb':undefined})+esc(v.opp):esc(v.title||'Game')}</b>${!sc?fmResTag(v):''}${v.part&&v.part!=='Full game'?` <span class="small">${esc(v.part)}</span>`:''}</div>
         <div class="small">${esc(fmLabel(v))}${v.date?' · '+esc(fmtD(v.date))+' '+v.date.slice(0,4):''}${v.round?' · <b>'+esc(v.round)+'</b>':''}${v.oppCoach?' · their coach: '+esc(v.oppCoach):''}</div>
         ${v.title&&v.opp?`<div class="small">${esc(v.title)}</div>`:''}${v.notes?`<div class="small"><i>${esc(v.notes)}</i></div>`:''}${v.priv==='private'?`<div class="small"><b class="fmpv">Private on YouTube</b>: won’t play here until it’s Unlisted · <a href="https://studio.youtube.com/video/${encodeURIComponent(v.yt)}/edit" target="_blank" rel="noopener">change it in Studio</a></div>`:''}</div>
        ${FM.owner?`<button class="btn ghost sm" data-fed="${esc(v.id)}">Edit</button>`:''}</div>`}).join('')
     :`<p class="small">${V.length?'Nothing matches.':FM.owner?'No film yet. Import your YouTube playlists or paste links.':'No film for this team yet.'}</p>`}</div>
   ${FM.edit?'<div id="fmEd"></div>':''}`;
  const on=(s,f)=>document.querySelectorAll(s).forEach(b=>b.onclick=()=>f(b));
  on('[data-fs]',b=>{FM.sport=b.dataset.fs;LS.set('fm.sport',FM.sport);renderAll()});
  if($('fmIfr'))fmNoCC($('fmIfr'));
  if($('fmAll'))$('fmAll').onclick=()=>{FM.all=true;FM.none=false;FM.past='';renderAll()};
  if($('fmNone'))$('fmNone').onclick=()=>{FM.none=true;FM.past='';renderAll()};
  on('[data-fpast]',b=>{FM.past=b.dataset.fpast;FM.none=false;renderAll()});
  if($('fmSel'))$('fmSel').onclick=()=>{FM.sel=FM.sel?null:new Set();renderAll()};
  document.querySelectorAll('[data-fsel]').forEach(c=>c.onchange=()=>{c.checked?FM.sel.add(c.dataset.fsel):FM.sel.delete(c.dataset.fsel);renderAll()});
  if($('fmSelX'))$('fmSelX').onclick=()=>{FM.sel=null;renderAll()};
  if($('fmSelAll'))$('fmSelAll').onclick=()=>{L.forEach(v=>FM.sel.add(v.id));renderAll()};
  if($('fmSelGo'))$('fmSelGo').onclick=()=>fmMove([...FM.sel],$('fmSelT').value,$('fmSelK').value);
  on('[data-ft]',b=>{FM.all=false;FM.none=false;FM.past='';H.k=b.dataset.ft;LS.set('cur',H.k);renderAll()});
  on('[data-fplay]',b=>{FM.play=b.dataset.fplay;renderAll();window.scrollTo(0,0)});
  on('[data-fed]',b=>{FM.edit=b.dataset.fed;fmEditDlg()});
  if($('fmClose'))$('fmClose').onclick=()=>{FM.play=null;renderAll()};
  $('fmSeason').onchange=()=>{FM.season=$('fmSeason').value;renderAll()};
  $('fmFT').onclick=()=>{FM.fopen=!FM.fopen;renderAll()};
  $('fmQ').oninput=()=>{FM.q=$('fmQ').value;clearTimeout(FM.qt);FM.qt=setTimeout(()=>{renderAll();const i=$('fmQ');i.focus();i.setSelectionRange(i.value.length,i.value.length)},250)};
  if($('fmAdd'))$('fmAdd').onclick=fmAddDlg;if($('fmImp'))$('fmImp').onclick=()=>{FM.imp={step:'key'};renderAll()};if($('fmCfg'))$('fmCfg').onclick=fmCfgDlg;if($('fmRe'))$('fmRe').onclick=fmReread};
// Re-runs the import guesses on every saved video. Keeps notes, their coach, the part and who can watch; a Type set by hand stays.
async function fmReread(){const V=fmVids();let n=0,note='';$('fmRe').disabled=true;$('fmRe').textContent='Reading YouTube…';
  // Descriptions hold the round and the full date: read them from YouTube (Connect YouTube, or the saved API key).
  const D={};try{if(!fmYTOn()&&!LS.get('ytkey',''))await fmYTConnect();
    for(let i=0;i<V.length;i+=50){const j=await fmYT('videos',{part:'snippet',id:V.slice(i,i+50).map(v=>v.yt).join(',')});
      (j.items||[]).forEach(it=>D[it.id]={desc:String(it.snippet.description||'').slice(0,600),pub:it.snippet.publishedAt||''})}}
  catch(e){note=' Descriptions not read ('+fmYTErr(e)+'), titles only.'}
  $('fmRe').textContent='Reading titles…';
  try{n=await fmRelabel(D);FM.msg=(n?`Updated ${n} video${n===1?'':'s'} from YouTube.`:'Every video already matches YouTube.')+note}catch(e){FM.msg='Didn’t finish: '+(e.code||e.message)}
  renderAll()}
// Move ticked videos to a team (and/or set their type), then label them again for that team. A move by hand
// sticks (fbHand): it wins over the playlist's team in Setup.
async function fmMove(ids,fb,kind){if(!fb&&kind==='?'){toast('Pick a team or a type first.');return}$('fmSelGo').disabled=true;$('fmSelGo').textContent='Moving…';
  try{for(const id of ids){const v=fmVids().find(x=>x.id===id);if(!v)continue;const up={};
      if(fb){up.fb=fb==='-'?'':fb;up.fbHand=1;if(up.fb!==v.fb){up.team='';Object.assign(v,{fb:up.fb,team:''})}v.fbHand=1}
      if(kind!=='?'){up.kind=kind;up.kindHand=1;v.kind=kind;v.kindHand=1}
      await FB.db.doc('fbfilm/'+id).set(up,{merge:true})}
    const n=await fmRelabel({},new Set(ids));FM.msg=`Moved ${ids.length} video${ids.length===1?'':'s'}.`;FM.sel=new Set()}catch(e){FM.msg='Didn’t finish: '+(e.code||e.message)}
  renderAll()}
// Labels every saved video again from its title and description (D: fresh ones from YouTube, else the saved ones),
// with each playlist's team from Setup. Saves only what changed; returns how many videos changed.
async function fmRelabel(D,only){const V=fmVids();let n=0;const G=fmGuessAll(V.map(v=>({yt:v.yt,title:v.title,desc:(D[v.yt]||{}).desc??v.desc,pub:v.pub||(D[v.yt]||{}).pub||v.date,pl:v.pl,fb:v.fbHand?v.fb:FM_CFG().pls[v.pl]||v.fb,forceKind:v.forceKind??(v.kindHand?v.kind:undefined),_v:v})));
  for(const [i,v] of V.entries()){const g=G[i];if(only&&!only.has(v.id))continue;
      const up={};['opp','us','them','ha','div','team','kind','season','round','date','fb'].forEach(f=>{const x=g[f]==null?'':String(g[f]);if(x&&x!==String(v[f]??''))up[f]=x});
      if(v.player)up.player='';  // kids' names are no longer kept
      if(D[v.yt]&&D[v.yt].desc!==(v.desc||''))up.desc=D[v.yt].desc;
      if(v.kind&&v.kind!=='playoff'&&g.kind==='playoff')delete up.kind;  // a hand-set All-Star or Scouting stays
      if(g.kind==='scout'&&v.kind!=='scout'){up.kind='scout';['div','us','them','team'].forEach(f=>up[f]='')}
      if(g.sport&&g.sport!==v.sport&&g.sportBy)up.sport=g.sport;
      if(Object.keys(up).length){await FB.db.doc('fbfilm/'+v.id).set(up,{merge:true});n++}}
  return n}

function fmYtId(s){const m=/(?:youtu\.be\/|v=|\/embed\/|\/shorts\/|\/live\/)([A-Za-z0-9_-]{11})/.exec(s||'');return m?m[1]:/^[A-Za-z0-9_-]{11}$/.test(s||'')?s:''}
function fmFields(v,pre){const sp=v.sport||'fb',seasonsSel=[];const y=new Date().getFullYear();for(let yy=y+1;yy>=y-5;yy--)fmSeasons(sp).slice().reverse().forEach(s=>seasonsSel.push(`${s} ${yy}`));
  if(v.season&&!seasonsSel.includes(v.season))seasonsSel.unshift(v.season);
  return `<div class="fields"><div class="f"><label>Sport</label><select id="${pre}sp"><option value="fb" ${sp==='fb'?'selected':''}>Football</option><option value="bb" ${sp==='bb'?'selected':''}>Basketball</option></select></div>
    <div class="f"><label>Season</label><select id="${pre}se"><option value="">—</option>${seasonsSel.map(s=>`<option ${v.season===s?'selected':''}>${esc(s)}</option>`).join('')}</select></div>
    <div class="f"><label>Date</label><input type="date" id="${pre}dt" value="${esc(v.date||'')}"></div></div>
   <div class="fields"><div class="f"><label>Division</label><select id="${pre}dv">${['','K/1','1/2','3/4','5/6','7/8'].map(d=>`<option ${v.div===d?'selected':''} value="${d}">${d||'—'}</option>`).join('')}</select></div>
    <div class="f"><label>Name in the score (us)</label><input id="${pre}tm" value="${esc(v.team||'')}" placeholder="Buffaloes" list="fmTeams"></div></div>
   <div class="fields"><div class="f"><label>Opponent (as the league named them)</label><input id="${pre}op" value="${esc(v.opp||'')}" list="fmOppL"></div>
    <div class="f"><label>Their head coach</label><input id="${pre}oc" value="${esc(v.oppCoach||'')}" list="fmCoachL" placeholder="Links them across divisions"></div></div>
   <div class="fields"><div class="f" style="max-width:90px"><label>Us</label><input id="${pre}us" inputmode="numeric" value="${esc(v.us??'')}"></div><div class="f" style="max-width:90px"><label>Them</label><input id="${pre}th" inputmode="numeric" value="${esc(v.them??'')}"></div>
    <div class="f"><label>Part</label><select id="${pre}pt">${FM_PARTS.map(p=>`<option ${v.part===p?'selected':''}>${p}</option>`).join('')}</select></div>
    <div class="f"><label>Team</label><select id="${pre}fb"><option value="">None (admins only)</option>${fmTeamOpts(v.fb)}</select></div></div>
   <div class="f"><label>Notes</label><input id="${pre}nt" value="${esc(v.notes||'')}"></div>
   <div class="f" style="max-width:200px"><label>Type</label><select id="${pre}kd">${FM_KINDS.map(([k,l])=>`<option value="${k}" ${(v.kind||'')===k?'selected':''}>${l}</option>`).join('')}</select></div>
   <datalist id="fmTeams">${['Buffaloes','Nuggets','Lakers','Bears','Longhorns'].map(x=>`<option value="${x}">`).join('')}</datalist>
   <datalist id="fmOppL">${[...new Set(fmVids().map(x=>x.opp).filter(Boolean))].map(x=>`<option value="${esc(x)}">`).join('')}</datalist>
   <datalist id="fmCoachL">${[...new Set(fmVids().map(x=>x.oppCoach).filter(Boolean))].map(x=>`<option value="${esc(x)}">`).join('')}</datalist>`}
function fmRead(pre){const g=id=>($(pre+id)||{}).value;const sp=g('sp');let se=g('se');if(!se&&g('dt'))se=fmSeasonOf(sp,g('dt'));
  return {sport:sp,season:se||'',date:g('dt')||'',div:g('dv')||'',team:(g('tm')||'').trim(),player:'',opp:(g('op')||'').trim(),oppCoach:(g('oc')||'').trim(),us:(g('us')||'').trim(),them:(g('th')||'').trim(),part:g('pt')||'Full game',fb:g('fb')||'',notes:(g('nt')||'').trim(),kind:($(pre+'kd')||{}).value||''}}
function fmEditDlg(){const v=fmVids().find(x=>x.id===FM.edit);if(!v)return;
  pbModal('EDIT FILM',`<p class="small">${esc(v.title||'')}${v.pl?' · playlist: '+esc(v.pl):''}</p>${fmFields(v,'fe')}<div class="btnrow"><button class="btn" id="feSave">Save</button><button class="btn ghost" id="feDel">Delete</button></div>`,()=>{
    $('fesp').onchange=()=>{const x=fmRead('fe');x.season=fmSeasonOf(x.sport,x.date);Object.assign(v,x);fmEditDlg()};
    $('feSave').onclick=async()=>{const x=fmRead('fe');await FB.db.doc('fbfilm/'+v.id).set(Object.assign({},v,x,x.fb!==(v.fb||'')?{fbHand:1}:{},x.kind!==(v.kind||'')?{kindHand:1}:{},{at:Date.now(),by:myName()}));pbModalClose();FM.edit=null};
    $('feDel').onclick=async()=>{if(!sure($('feDel')))return;await FB.db.doc('fbfilm/'+v.id).delete();pbModalClose();FM.edit=null}})}
function fmAddDlg(){pbModal('ADD FILM',`<p class="small">Paste YouTube links, one per line. Anything after the link on the same line is used as its title (e.g. <i>https://youtu.be/… Buffs vs Raiders 3/14/25 W 24-18</i>). Then check the labels.</p>
   <textarea id="faT" rows="6" style="width:100%"></textarea><div class="btnrow"><button class="btn" id="faGo">Next: check labels</button></div>`,()=>{
  $('faGo').onclick=()=>{const rows=$('faT').value.split('\n').map(l=>{const yt=fmYtId(l);return yt?{yt,title:l.replace(/\S*(youtu\.?be|youtube\.com)\S*/,'').trim(),pub:'',pl:''}:null}).filter(Boolean);
    if(!rows.length){toast('No YouTube links found.');return}pbModalClose();const G=fmGuessAll(rows);FM.imp={step:'review',rows:rows.map((r,i)=>Object.assign(r,G[i],{on:true}))};renderAll()}})}
function fmCfgDlg(){const c=FM_CFG(),T=JSON.parse(JSON.stringify(c.teams)),PL={};let PT=c.past.map(t=>Object.assign({},t));
  const known=[...new Set(fmVids().map(v=>v.pl).concat((FM.imp&&FM.imp.rows||[]).map(r=>r.pl)).filter(Boolean))].sort();
  known.forEach(pl=>{PL[pl]=c.pls[pl]??(fmVids().find(v=>v.pl===pl&&v.fb)||{}).fb??fmTeamOfPl(pl,'')});
  const ks=P2P_ORDER.filter(k=>TEAMS[k]),sy=fmNowSY(),y=new Date().getFullYear(),firsts=[];for(let yy=y;yy>=y-8;yy--)['Fall','Spring'].forEach(s=>firsts.push(`${s} ${yy}`));
  const tsel=(v,attr)=>`<select ${attr}><option value="">—</option>${ks.map(k=>`<option value="${k}" ${v===k?'selected':''}>${esc(TEAMS[k].short)} ${esc(TEAMS[k].grade)}</option>`).join('')}${PT.filter(t=>t.name).length?`<optgroup label="Past teams">${PT.filter(t=>t.name).map(t=>`<option value="x:${esc(t.id)}" ${v==='x:'+t.id?'selected':''}>${esc(t.name)}${t.season?' · '+esc(t.season):''}</option>`).join('')}</optgroup>`:''}</select>`;
  const grab=()=>{PT=[...document.querySelectorAll('[data-xn]')].map(i=>{const q=a=>document.querySelector(`[data-${a}="${i.dataset.xn}"]`).value;return {id:i.dataset.xn,name:i.value.trim(),season:q('xs'),div:q('xd'),aka:q('xa').trim()}});
    known.forEach((pl,i)=>{const e=document.querySelector(`[data-cp="${i}"]`);if(e)PL[pl]=e.value})};
  const pastRow=t=>`<div class="fields fmcfgt"><div class="f"><label>Team</label><input data-xn="${esc(t.id)}" value="${esc(t.name||'')}" placeholder="North Dakota State"></div>
     <div class="f" style="max-width:140px"><label>Season</label><select data-xs="${esc(t.id)}"><option value="">—</option>${firsts.map(f=>`<option ${t.season===f?'selected':''}>${f}</option>`).join('')}</select></div>
     <div class="f" style="max-width:100px"><label>Division</label><select data-xd="${esc(t.id)}">${['','K/1','1/2','3/4','5/6','7/8'].map(d=>`<option value="${d}" ${t.div===d?'selected':''}>${d||'—'}</option>`).join('')}</select></div>
     <div class="f"><label>Also called in titles</label><input data-xa="${esc(t.id)}" value="${esc(t.aka||'')}" placeholder="NDSU, Bison"></div></div>`;
  const drawPls=()=>{$('fcPls').innerHTML=known.length?known.map((pl,i)=>`<div class="fields"><div class="f"><label>&nbsp;</label><span>${esc(pl)}</span></div><div class="f" style="max-width:240px"><label>Team</label>${tsel(PL[pl],`data-cp="${i}"`)}</div></div>`).join(''):'<p class="small">Playlists show up here after the first import.</p>';
};
  // A name change only refreshes the playlists' team lists (redrawing the field being left breaks the blur).
  const draw=()=>{$('fcPast').innerHTML=PT.length?PT.map(pastRow).join(''):'<p class="small">None yet.</p>';drawPls();
    document.querySelectorAll('[data-xn]').forEach(i=>i.onchange=()=>{grab();drawPls()})};
  pbModal('FILM SETUP',`<p class="small">Each YouTube playlist’s film belongs to one team. For older seasons, the <b>grade this year</b> and <b>first season filmed</b> of the kids that team’s film follows give each video’s division (4th grade in Spring 2025 is 3/4, then 5/6 for the next four seasons); anything older is filed under <b>Scouting</b>.</p>
   <h3 class="pbg">Teams</h3>${ks.map(k=>{const t=T[k]||{};return `<div class="fields fmcfgt"><div class="f"><label>&nbsp;</label><b><img src="../${TEAMS[k].path}/logo.png" alt="" class="tlogo">${esc(TEAMS[k].short)} ${esc(TEAMS[k].grade)}</b></div>
     <div class="f" style="max-width:130px"><label>Grade ${sy}–${String(sy+1).slice(2)}</label><select data-cg="${k}"><option value="">—</option>${[0,1,2,3,4,5,6,7,8].map(g=>`<option value="${g}" ${String(t.grade)===String(g)?'selected':''}>${fmGradeName(g)}</option>`).join('')}</select></div>
     <div class="f" style="max-width:160px"><label>First season filmed</label><select data-cs="${k}"><option value="">—</option>${firsts.map(f=>`<option ${t.first===f?'selected':''}>${f}</option>`).join('')}</select></div></div>`}).join('')}
   <h3 class="pbg">Past teams</h3><p class="small">A season you coached a team that isn’t in the Hub. Its film gets its own button in Film (admins only). Clear a name to remove it.</p>
   <div id="fcPast"></div><div class="btnrow"><button class="btn ghost sm" id="fcAddX">+ Add a past team</button></div>
   <h3 class="pbg">Playlists</h3><div id="fcPls"></div>
   <div class="btnrow"><button class="btn" id="fcSave">Save</button></div>`,()=>{draw();
  $('fcAddX').onclick=()=>{grab();PT.push({id:rid(),name:'',season:'',div:'',aka:''});draw();const L=document.querySelectorAll('[data-xn]');L[L.length-1].focus()};
  $('fcSave').onclick=async()=>{grab();const teams={},pls={},past=PT.filter(t=>t.name);
    ks.forEach(k=>{const g=document.querySelector(`[data-cg="${k}"]`).value,f=document.querySelector(`[data-cs="${k}"]`).value;if(g!==''||f)teams[k]={grade:g,first:f}});
    known.forEach(pl=>{pls[pl]=PL[pl]&&(!PL[pl].startsWith('x:')||past.some(t=>'x:'+t.id===PL[pl]))?PL[pl]:''});
    $('fcSave').disabled=true;$('fcSave').textContent='Saving…';
    await FB.db.doc('fbfilm/_cfg').set({teams,pls,past,at:Date.now(),by:myName()});  // replaces any older list of kids
    const c=FM.list.find(x=>x.id==='_cfg');if(c){delete c.players;Object.assign(c,{teams,pls,past})}else FM.list.push({id:'_cfg',teams,pls,past});
    try{const n=await fmRelabel({});FM.msg=n?`Setup saved. ${n} video${n===1?'':'s'} re-labeled.`:'Setup saved.'}catch(e){FM.msg='Setup saved; re-labeling didn’t finish: '+(e.code||e.message)}
    pbModalClose();
    if(FM.imp&&FM.imp.rows){FM.imp.rows.forEach(r=>r.fb='');const G=fmGuessAll(FM.imp.rows);FM.imp.rows.forEach((r,i)=>Object.assign(r,G[i]))}renderAll()}})}

/* ---------- import from YouTube ----------
   Two ways in, both from the coach's own browser:
   - Connect YouTube: sign in with the Google account that owns the channel (read-only YouTube access). Sees every
     playlist, Private ones too. Uses a second Firebase app so the Hub's own sign-in is never touched; the access
     token lives in memory only and is gone when the page closes.
   - An API key (kept on this device): Public and Unlisted playlists only. */
const FM_YT_SCOPE='https://www.googleapis.com/auth/youtube.readonly';
async function fmYTConnect(){const app=firebase.apps.find(a=>a.name==='yt')||firebase.initializeApp(firebase.app().options,'yt');
  const pr=new firebase.auth.GoogleAuthProvider();pr.addScope(FM_YT_SCOPE);pr.setCustomParameters({prompt:'select_account'});
  const res=await app.auth().signInWithPopup(pr);const tok=res.credential&&res.credential.accessToken;
  const who=res.user&&res.user.email||'';app.auth().signOut().catch(()=>{});
  if(!tok)throw new Error('Google didn’t hand back YouTube access. Try again and allow “View your YouTube account”.');
  FM.yt={tok,exp:Date.now()+55*60e3,who};return FM.yt}
const fmYTOn=()=>FM.yt&&FM.yt.exp>Date.now();
function fmYTErr(e){const m=String(e&&e.message||e||'');
  if(/popup-closed|cancelled-popup|popup_closed/i.test(m))return 'The Google window closed before finishing. Click Connect YouTube again.';
  if(/popup-blocked/i.test(m))return 'Your browser blocked the Google window. Allow pop-ups for the-ranch-hoops.github.io and try again.';
  if(/access_denied|admin_policy|disallowed|org_internal|not completed the Google verification|testing/i.test(m))return 'Google stopped the sign-in: '+m+' — send Claude a screenshot of the Google screen; it’s one setting in the Google Cloud console.';
  if(/unauthorized-domain/i.test(m))return 'Firebase doesn’t list this website as allowed for sign-in (Authentication → Settings → Authorized domains).';
  if(/API key not valid/i.test(m))return 'YouTube says the API key isn’t valid. A new key can take a few minutes to start working; otherwise copy it again.';
  if(/referer|referrer/i.test(m))return 'The key’s website restriction doesn’t match. In Google Cloud set it to https://the-ranch-hoops.github.io/* exactly.';
  if(/has not been used|is disabled|accessNotConfigured/i.test(m))return 'The YouTube Data API v3 is off in this Google Cloud project. Turn it on (APIs & Services → Library), wait a minute, try again.';
  if(/youtubeSignupRequired|channelNotFound|no channel/i.test(m))return 'That Google account has no YouTube channel. Connect again and pick the account (or brand account) the videos are on.';
  return m}
async function fmYT(path,params){const u=new URL('https://www.googleapis.com/youtube/v3/'+path);const o=Object.assign({},params);const h={};
  if(fmYTOn())h.Authorization='Bearer '+FM.yt.tok;else o.key=LS.get('ytkey','');
  Object.entries(o).forEach(([k,v])=>u.searchParams.set(k,v));
  const r=await fetch(u,{headers:h});const j=await r.json().catch(()=>({}));
  if(r.status===401&&FM.yt){FM.yt=null;throw new Error('The YouTube connection timed out (they last an hour). Click Connect YouTube again.')}
  if(!r.ok){const er=j.error||{};throw new Error([er.message,(er.errors||[]).map(x=>x.reason).join(' ')].filter(Boolean).join(' · ')||('YouTube said '+r.status))}return j}
// Playlist IDs from any link: youtube.com/playlist?list=…, watch?v=…&list=…, studio.youtube.com/playlist/…/videos, or a bare PL… id.
function fmPlIds(t){return [...new Set([...String(t||'').matchAll(/(?:list=|\/playlist\/)([A-Za-z0-9_-]{10,})|\b((?:PL|UU|OL|FL)[A-Za-z0-9_-]{10,})\b/g)].map(m=>m[1]||m[2]))]}
async function fmYTAll(path,params){let out=[],tok='';for(let i=0;i<40;i++){const j=await fmYT(path,Object.assign({maxResults:50},params,tok?{pageToken:tok}:{}));out=out.concat(j.items||[]);tok=j.nextPageToken;if(!tok)break}return out}
const fmPlRow=p=>({id:p.id,t:p.snippet.title,n:p.contentDetails.itemCount,priv:p.status&&p.status.privacyStatus||''});
// Playlists for the pick step: the connected channel's own (all of them), or by channel ID / pasted links with a key.
async function fmFindPlaylists(ch,links){let pls=[],warn='';
  if(fmYTOn()){pls=(await fmYTAll('playlists',{part:'snippet,contentDetails,status',mine:'true'})).map(fmPlRow);
    const c=await fmYT('channels',{part:'contentDetails,snippet',mine:'true'});const C=c.items&&c.items[0];
    if(!C)throw new Error('youtubeSignupRequired');FM.yt.ch=C.snippet.title;
    const up=C.contentDetails.relatedPlaylists.uploads;if(up)pls.push({id:up,t:'All uploads (every video on the channel)',n:'',up:1})}
  else if(ch){pls=(await fmYTAll('playlists',{part:'snippet,contentDetails,status',channelId:ch})).map(fmPlRow);
    const c=await fmYT('channels',{part:'contentDetails',id:ch});const up=c.items&&c.items[0]&&c.items[0].contentDetails.relatedPlaylists.uploads;
    if(up)pls.push({id:up,t:'All public uploads',n:'',up:1});
    if(!pls.some(p=>!p.up))warn='YouTube shows no Public playlists on this channel: with a key, Private playlists are invisible. Use Connect YouTube instead.'}
  const ids=fmPlIds(links).filter(id=>!pls.some(p=>p.id===id));
  if(ids.length){const j=await fmYT('playlists',{part:'snippet,contentDetails,status',id:ids.join(',')});(j.items||[]).forEach(p=>pls.push(fmPlRow(p)));
    const miss=ids.filter(id=>!(j.items||[]).some(p=>p.id===id));
    if(miss.length)warn=`YouTube didn’t return ${miss.length===1?'one pasted playlist':miss.length+' pasted playlists'}. ${fmYTOn()?'It may belong to a different Google account or channel: connect with that one.':'It’s probably Private: use Connect YouTube instead.'}`}
  return {pls,warn}}
function fmImportView(){const I=FM.imp;
  if(I.step==='key'){const on=fmYTOn();
    $('main').innerHTML=`<div class="panel"><h2>Import from YouTube</h2>
     ${I.err?`<div class="fmerr">${esc(I.err)}</div>`:''}
     <div class="fmcon"><div><b>Connect YouTube</b> <span class="small">recommended</span>
       <p class="small">Sign in with the Google account your game videos are on. The Hub lists every playlist on that channel, Private ones included, and only reads: it can’t change or post anything. The connection lasts an hour and stays in this browser tab.</p>
       ${on?`<p class="fmok">✓ Connected${FM.yt.who?' as '+esc(FM.yt.who):''}${FM.yt.ch?' · channel “'+esc(FM.yt.ch)+'”':''}</p>`:''}</div>
       <div class="btnrow"><button class="btn" id="fiCon">${on?'Find my playlists':'▶ Connect YouTube'}</button>${on?'<button class="btn ghost sm" id="fiSwap">Use a different account</button>':''}</div></div>
     <p class="small">The first time, Google may show “Google hasn’t verified this app”: click <b>Advanced</b>, then <b>Go to mvyb-hoops.firebaseapp.com</b>. If a Google screen stops you, send a screenshot.</p>
     <details class="fmkey"><summary>Or use an API key (Public and Unlisted playlists only)</summary>
      <div class="f"><label for="fiKey">API key</label><input id="fiKey" value="${esc(LS.get('ytkey',''))}" autocomplete="off"></div>
      <div class="f"><label for="fiCh">Channel ID or link (starts with UC…)</label><input id="fiCh" value="${esc(LS.get('ytch',''))}"></div>
      <div class="btnrow"><button class="btn ghost" id="fiGo">Find playlists with the key</button></div></details>
     <div class="f"><label for="fiPl">Extra playlist links, one per line (optional; YouTube or YouTube Studio links)</label><textarea id="fiPl" rows="2">${esc(LS.get('ytpl',''))}</textarea></div>
     <div class="btnrow"><button class="btn ghost" id="fiX">Cancel</button><span class="small" id="fiMsg"></span></div></div>`;
    $('fiX').onclick=()=>{FM.imp=null;renderAll()};
    const find=async(ch)=>{LS.set('ytpl',$('fiPl').value);$('fiMsg').textContent='Reading YouTube…';
      try{const {pls,warn}=await fmFindPlaylists(ch,$('fiPl').value);if(!pls.length)throw new Error('No playlists found on that channel.');
        FM.imp={step:'pick',warn,pls:pls.map(p=>Object.assign(p,{on:!p.up}))};renderAll()}catch(e){FM.imp.err=fmYTErr(e);renderAll()}};
    $('fiCon').onclick=async()=>{FM.imp.err='';try{if(!fmYTOn()){$('fiMsg').textContent='Waiting for Google…';await fmYTConnect()}await find('')}catch(e){FM.imp.err=fmYTErr(e);renderAll()}};
    if($('fiSwap'))$('fiSwap').onclick=async()=>{FM.yt=null;FM.imp.err='';try{await fmYTConnect();await find('')}catch(e){FM.imp.err=fmYTErr(e);renderAll()}};
    $('fiGo').onclick=()=>{FM.yt=null;FM.imp.err='';LS.set('ytkey',$('fiKey').value.trim());const ch=(/(UC[A-Za-z0-9_-]{22})/.exec($('fiCh').value)||[])[1]||'';LS.set('ytch',ch);
      if(!LS.get('ytkey','')){FM.imp.err='Paste the API key first, or use Connect YouTube.';renderAll();return}find(ch)};return}
  if(I.step==='pick'){$('main').innerHTML=`<div class="panel"><h2>Import from YouTube <span class="r">pick playlists</span></h2>
     ${I.warn?`<div class="fmerr">${esc(I.warn)}</div>`:''}${I.err?`<div class="fmerr">${esc(I.err)}</div>`:''}
     ${I.pls.map((p,i)=>`<label class="fmck"><input type="checkbox" data-pk="${i}" ${p.on?'checked':''}> <b>${esc(p.t)}</b> <span class="small">${p.n!==''?p.n+' videos':''}${p.priv&&p.priv!=='public'?' · '+esc(p.priv):''}</span></label>`).join('')}
     <div class="btnrow"><button class="btn" id="fiNext">Read the videos</button><button class="btn ghost" id="fiX">Cancel</button><span class="small" id="fiMsg"></span></div></div>`;
    document.querySelectorAll('[data-pk]').forEach(c=>c.onchange=()=>I.pls[+c.dataset.pk].on=c.checked);
    $('fiX').onclick=()=>{FM.imp=null;renderAll()};
    $('fiNext').onclick=async()=>{$('fiMsg').textContent='Reading videos…';const have=new Set(fmVids().map(v=>v.yt));const rows=[],seen=new Set();
      try{for(const p of I.pls.filter(p=>p.on)){const items=await fmYTAll('playlistItems',{part:'snippet,contentDetails,status',playlistId:p.id});
          items.forEach(it=>{const yt=it.contentDetails.videoId;if(!yt||seen.has(yt)||/^(Private|Deleted) video$/.test(it.snippet.title))return;seen.add(yt);
            const r={yt,title:it.snippet.title,desc:String(it.snippet.description||'').slice(0,600),pub:it.contentDetails.videoPublishedAt||it.snippet.publishedAt||'',pl:p.up?'':p.t,dup:have.has(yt),priv:it.status&&it.status.privacyStatus||''};rows.push(Object.assign(r,fmGuess(r),{on:!r.dup}))})}
        {const G=fmGuessAll(rows);rows.forEach((r,i)=>Object.assign(r,G[i]))}rows.sort((a,b)=>(a.date||'').localeCompare(b.date||''));FM.imp={step:'review',rows};renderAll()}catch(e){I.err=fmYTErr(e);fmImportView()}};return}
  // review: every label editable in place, then save the checked rows
  const R=I.rows;const sel=R.filter(r=>r.on).length;const pls=[...new Set(R.map(r=>r.pl).filter(Boolean))];
  $('main').innerHTML=`<div class="panel"><h2>Check the labels <span class="r">${sel} of ${R.length} selected</span></h2>
    ${R.some(r=>r.priv==='private')?`<div class="fmerr">${R.filter(r=>r.priv==='private').length} of these videos are <b>Private</b> on YouTube. They’ll be in the library, but YouTube won’t play Private videos inside the Hub. To watch them here (and for the other coaches), set them to <b>Unlisted</b> in YouTube Studio: Content → tick the videos → Edit → Visibility → Unlisted. Nothing needs re-importing after.</div>`:''}
    <p class="small">Guesses come from the playlist name, the video title and the date. ${Object.keys(FM_CFG().teams).length?'Division and Scouting come from each team’s grade and first season (<a href="#" id="frCfg">Setup</a>).':'<b>Set each team’s grade and first season, and which playlist is whose, in <a href="#" id="frCfg">Setup</a></b>, and the division and Scouting fill themselves in.'} Videos already in the library are unticked; tick them to re-label them (their notes stay). A whole playlist can be set at once:</p>
    ${pls.length?`<div class="fmbulk"><select id="fbPl">${pls.map(p=>`<option>${esc(p)}</option>`).join('')}</select><select id="fbSp"><option value="">sport…</option><option value="fb">Football</option><option value="bb">Basketball</option></select>
      <select id="fbDv"><option value="">division…</option>${['1/2','3/4','5/6','7/8'].map(d=>`<option>${d}</option>`).join('')}</select><input id="fbTm" placeholder="name in the score" list="fmTeams2" style="width:140px"><select id="fbPy"><option value="">Team…</option>${fmTeamOpts('')}</select><button class="btn sm" id="fbGo">Apply to playlist</button></div>
      <datalist id="fmTeams2">${['Buffaloes','Nuggets','Lakers','Bears'].map(x=>`<option value="${x}">`).join('')}</datalist>`:''}
    <div class="scroll"><table class="tbl fmtbl"><thead><tr><th><input type="checkbox" id="frAll" ${sel===R.length?'checked':''} aria-label="Select all"></th><th>Video</th><th>Sport</th><th>Season</th><th>Date</th><th>Div</th><th>Us</th><th>Hub team</th><th>Opponent</th><th>Us</th><th>Them</th><th>Part</th><th title="All-Star games and scouting film are kept apart from the team’s own games">Type</th></tr></thead><tbody>
    ${R.map((r,i)=>`<tr class="${r.dup?'past':''} ${r.kind?'fmsc':''}"><td><input type="checkbox" data-ri="${i}" ${r.on?'checked':''}></td><td class="fmt"><a href="https://youtu.be/${esc(r.yt)}" target="_blank" rel="noopener">${esc(r.title)}</a><div class="small">${esc(r.pl||'')}${r.dup?' · already in the library':''}${r.priv==='private'?' · <b class="fmpv">Private</b>':r.priv==='unlisted'?' · Unlisted':''}</div></td>
      <td><select data-r="${i}" data-f="sport"><option value="" ${!r.sport?'selected':''}>?</option><option value="fb" ${r.sport==='fb'?'selected':''}>FB</option><option value="bb" ${r.sport==='bb'?'selected':''}>BB</option></select></td>
      <td><input data-r="${i}" data-f="season" value="${esc(r.season||'')}" size="10" class="${r.season?'':'warnb'}"></td><td><input type="date" data-r="${i}" data-f="date" value="${esc(r.date||'')}"></td>
      <td><select data-r="${i}" data-f="div">${['','K/1','1/2','3/4','5/6','7/8'].map(d=>`<option ${r.div===d?'selected':''} value="${d}">${d||'?'}</option>`).join('')}</select></td>
      <td><input data-r="${i}" data-f="team" value="${esc(r.team||'')}" size="9"></td><td><select data-r="${i}" data-f="fb"><option value="">—</option>${fmTeamOpts(r.fb)}</select></td>
      <td><input data-r="${i}" data-f="opp" value="${esc(r.opp||'')}" size="12"></td><td><input data-r="${i}" data-f="us" value="${esc(r.us||'')}" size="3" style="min-width:40px"></td><td><input data-r="${i}" data-f="them" value="${esc(r.them||'')}" size="3" style="min-width:40px"></td>
      <td><select data-r="${i}" data-f="part">${FM_PARTS.map(p=>`<option ${r.part===p?'selected':''}>${p}</option>`).join('')}</select></td><td><select data-rk="${i}" aria-label="Type">${FM_KINDS.map(([k,l])=>`<option value="${k}" ${(r.kind||'')===k?'selected':''}>${l}</option>`).join('')}</select></td></tr>`).join('')}</tbody></table></div>
    <div class="btnrow"><button class="btn" id="frSave">Save ${sel} to the library</button><button class="btn ghost" id="fiX">Cancel</button><span class="small" id="fiMsg"></span></div></div>`;
  document.querySelectorAll('[data-ri]').forEach(c=>c.onchange=()=>{R[+c.dataset.ri].on=c.checked;fmImportView()});
  $('frAll').onchange=()=>{R.forEach(r=>r.on=$('frAll').checked);fmImportView()};
  document.querySelectorAll('[data-r]').forEach(c=>c.onchange=()=>{const r=R[+c.dataset.r],f=c.dataset.f;r[f]=c.value;
    if(f==='season')r.seasonFromTitle=true;if(f==='date')r.seasonFromTitle=false;if(f==='sport')r.sportBy='kw';
    if(['sport','date','season','fb'].includes(f)){if(f==='fb'){r.team='';Object.assign(r,fmGuess(r))}else fmApply(r);fmImportView()}});
  document.querySelectorAll('[data-rk]').forEach(c=>c.onchange=()=>{const r=R[+c.dataset.rk];r.forceKind=c.value;Object.assign(r,fmGuess(r));fmImportView()});
  if($('fbGo'))$('fbGo').onclick=()=>{const pl=$('fbPl').value;R.filter(r=>r.pl===pl).forEach(r=>{if($('fbSp').value){r.sport=$('fbSp').value;r.season=fmSeasonOf(r.sport,r.date)}if($('fbDv').value)r.div=$('fbDv').value;if($('fbTm').value.trim())r.team=$('fbTm').value.trim();
      if($('fbPy').value){r.fb=$('fbPy').value;r.team='';Object.assign(r,fmGuess(r))}});fmImportView()};
  $('fiX').onclick=()=>{FM.imp=null;renderAll()};if($('frCfg'))$('frCfg').onclick=e=>{e.preventDefault();fmCfgDlg()};
  $('frSave').onclick=async()=>{const go=R.filter(r=>r.on);$('fiMsg').textContent='Saving…';
    const old=Object.fromEntries(fmVids().map(v=>[v.yt,v]));
    try{for(const r of go){const o=old[r.yt]||{};const doc={yt:r.yt,title:r.title||'',pub:r.pub||'',pl:r.pl||'',sport:r.sport||'',season:r.season||'',date:r.date||'',div:r.div||'',team:r.team||'',player:'',
          opp:r.opp||'',oppCoach:r.oppCoach||o.oppCoach||'',us:r.us||'',them:r.them||'',ha:r.ha||'',kind:r.kind||'',round:r.round||'',desc:r.desc||o.desc||'',part:r.part||'Full game',priv:r.priv||o.priv||'',fb:r.fb||'',notes:o.notes||'',at:Date.now(),by:myName()};
        await FB.db.doc('fbfilm/'+r.yt).set(doc)}
      FM.msg=`Saved ${go.length} video${go.length===1?'':'s'}.`;FM.imp=null;renderAll()}catch(e){$('fiMsg').textContent='Didn’t save: '+(e.code||e.message)}}}
