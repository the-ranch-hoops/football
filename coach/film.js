/* ===== Coaches' Hub: Film library (football and basketball game film on YouTube) =====
   One doc per video in fbfilm/<id> (needs the fbfilm rules block, see shared/RULES-CHANGE.md):
     {yt, title, date, pub, sport:'fb'|'bb', season:'Fall 2026', div:'3/4', team:'Buffaloes', player:'', opp, oppCoach,
      us, them, part, pl (playlist), fb (football team key whose coaches may watch it), notes, at, by}
   Niko and Adam add, import and edit; a team's other coaches watch films tagged with their team.
   Seasons: football runs Spring and Fall, basketball Summer and Winter. Search finds an opponent across every
   season and division (by name or by their head coach), so a 5/6 opponent shows the games from 3/4. */
const FM={list:null,on:null,denied:false,q:'',sport:LS.get('fm.sport',''),player:'',season:'',play:null,edit:null,imp:null,msg:''};
const FM_PARTS=['Full game','1st half','2nd half','Highlights','Other'];
function fmSub(){if(FM.on&&(H.admin||FM.onK===H.k))return;if(FM.on){FM.on();FM.list=null}FM.onK=H.k;let q=FB.db.collection('fbfilm');if(!H.admin)q=q.where('fb','==',H.k);
  FM.on=q.onSnapshot(s=>{FM.list=s.docs.map(d=>Object.assign({id:d.id},d.data()));if(H.view==='film')renderSoon()},
    e=>{FM.list=[];FM.denied=e&&e.code==='permission-denied';if(H.view==='film')renderAll()})}
const fmSeasons=sp=>sp==='bb'?['Summer','Winter']:['Spring','Fall'];
// Season from a date: football Spring (Jan–Jun) / Fall (Jul–Dec); basketball Winter (Nov–Mar, named by the year it starts) / Summer (Apr–Oct).
function fmSeasonOf(sport,date){if(!date)return '';const d=pd(date),m=d.getMonth()+1,y=d.getFullYear();
  if(sport==='bb')return m>=11?`Winter ${y}`:m<=3?`Winter ${y-1}`:`Summer ${y}`;
  if(sport==='fb')return m<=6?`Spring ${y}`:`Fall ${y}`;return ''}
function fmSeasonKey(s){const m=/(\w+) (\d{4})/.exec(s||'');if(!m)return 0;return +m[2]*10+({Winter:1,Spring:2,Summer:3,Fall:4}[m[1]]||0)}
const fmNK=s=>String(s||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
// Best guesses from a YouTube title and playlist (every guess shows in the review table before anything is saved).
function fmGuess(v){const t=`${v.pl||''} ${v.title||''}`,o={};
  o.sport=/basket|hoops|mvyb|b-?ball|nugget|laker|\bnba\b/i.test(t)?'bb':/flag|football|p2p|pylon|bear|\btd\b|touchdown/i.test(t)?'fb':'';
  let date='';const m=/(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{2,4})/.exec(v.title||'');
  if(m){const y=+m[3]<100?2000+ +m[3]:+m[3];date=`${y}-${String(m[1]).padStart(2,'0')}-${String(m[2]).padStart(2,'0')}`}
  o.date=date||(v.pub||'').slice(0,10);
  if(!o.sport&&o.date){const mo=pd(o.date).getMonth()+1;o.sport=[3,4,5,9,10,11].includes(mo)?'fb':[1,2,6,7,12].includes(mo)?'bb':''}
  o.season=fmSeasonOf(o.sport,o.date);
  const dv=/\b([1357])\s*[\/-]\s*([2468])\b/.exec(t);o.div=dv?`${dv[1]}/${dv[2]}`:'';
  const op=/(?:\bvs\.?|\bv\.|\bversus|@|\bagainst)\s+([A-Za-z0-9' &.-]+?)(?=\s*(?:\d{1,2}[\/.-]\d|[-–|(,]|\bgame\b|\b(?:1st|2nd|first|second)\s+half\b|\bhalf\b|\bfull\b|\b(?:q|quarter\s*)[1-4]\b|\b[1-4](?:st|nd|rd|th)\s+(?:q|quarter)\b|\bhighlights?\b|\bscrimmage\b|$))/i.exec(v.title||'');o.opp=op?op[1].replace(/^the\s+/i,'').trim():'';
  const sc=/\b(\d{1,3})\s*[-–]\s*(\d{1,3})\b(?![\/.-]\d)/.exec((v.title||'').replace(/(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{2,4})/g,''));if(sc){o.us=sc[1];o.them=sc[2]}
  o.part=/1st half|first half|\bh1\b/i.test(t)?'1st half':/2nd half|second half|\bh2\b/i.test(t)?'2nd half':/highlight/i.test(t)?'Highlights':'Full game';
  const tm=/(buff?alo(?:e?s)?|buffs|nuggets|lakers|bears|longhorns)/i.exec(t);o.team=tm?({buffs:'Buffaloes',nuggets:'Nuggets',lakers:'Lakers',bears:'Bears',longhorns:'Longhorns'}[tm[1].toLowerCase()]||'Buffaloes'):'';
  const pls=FM_CFG().players;o.player=(pls.find(p=>new RegExp('\\b'+p.n+'\\b','i').test(t))||{}).n||'';
  const P=pls.find(p=>p.n===o.player);if(P&&o.sport==='fb'&&P.fb)o.fb=P.fb;
  return o}
function FM_CFG(){const c=(FM.list||[]).find(x=>x.id==='_cfg')||{};return {players:c.players||[]}}
function fmVids(){return (FM.list||[]).filter(x=>x.id!=='_cfg'&&x.yt)}
function fmResult(v){if(v.us===''||v.us==null||v.them===''||v.them==null)return '';const a=+v.us,b=+v.them;return `${a>b?'W':a<b?'L':'T'} ${a}-${b}`}
function fmLabel(v){return [v.sport==='bb'?'Basketball':v.sport==='fb'?'Football':'',v.season,[v.div,v.team].filter(Boolean).join(' '),v.player].filter(Boolean).join(' · ')}
function fmHits(v,q){if(!q)return true;const h=fmNK([v.title,v.opp,v.oppCoach,v.season,v.div,v.team,v.player,v.pl,v.notes].join(' '));return fmNK(q).split(' ').every(w=>h.includes(w))}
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
  const V=fmVids(),cfg=FM_CFG();const seasons=[...new Set(V.map(v=>v.season).filter(Boolean))].sort((a,b)=>fmSeasonKey(b)-fmSeasonKey(a));
  const L=V.filter(v=>(!FM.sport||v.sport===FM.sport)&&(!FM.player||v.player===FM.player)&&(!FM.season||v.season===FM.season)&&fmHits(v,FM.q))
    .sort((a,b)=>fmSeasonKey(b.season)-fmSeasonKey(a.season)||(b.date||'').localeCompare(a.date||''));
  const opp=FM.q.trim().length>=3?fmOpps(FM.q):[];const playing=FM.play&&V.find(v=>v.id===FM.play);
  let last=null;
  $('main').innerHTML=`<div class="panel"><h2>Film library <span class="r">${V.length} video${V.length===1?'':'s'}</span></h2>
     <input id="fmQ" data-live="1" value="${esc(FM.q)}" placeholder="Search an opponent, their coach, a season, a team…" style="width:100%">
     <div class="chips" style="margin-top:8px">${[['','All'],['fb','Football'],['bb','Basketball']].map(([v,l])=>`<button class="chip ${FM.sport===v?'on':''}" data-fs="${v}">${l}</button>`).join('')}
      ${cfg.players.map(p=>`<button class="chip ${FM.player===p.n?'on':''}" data-fp="${esc(p.n)}">${esc(p.n)}</button>`).join('')}
      <select id="fmSeason" aria-label="Season"><option value="">Every season</option>${seasons.map(s=>`<option ${FM.season===s?'selected':''}>${esc(s)}</option>`).join('')}</select></div>
     ${H.admin?`<div class="btnrow"><button class="btn sm" id="fmAdd">+ Add links</button><button class="btn ghost sm" id="fmImp">⬇ Import from YouTube</button><button class="btn ghost sm" id="fmCfg">Players & teams</button>${FM.msg?`<span class="small">${esc(FM.msg)}</span>`:''}</div>`:''}</div>
   ${playing?`<div class="panel fmplay"><div class="fmv"><iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(playing.yt)}?autoplay=1&rel=0" title="${esc(playing.title||'Game film')}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe></div>
     <div class="btnrow"><b>${esc(playing.opp?'vs '+playing.opp:playing.title||'')}</b><span class="small">${esc(fmLabel(playing))}${playing.date?' · '+esc(fmtD(playing.date)):''}${fmResult(playing)?' · '+fmResult(playing):''}</span><a class="btn ghost sm" href="https://youtu.be/${encodeURIComponent(playing.yt)}" target="_blank" rel="noopener">Open in YouTube</a><button class="btn ghost sm" id="fmClose">Close</button></div></div>`:''}
   ${opp.length>1?`<div class="panel"><h2>History vs ${esc(FM.q)} <span class="r">${opp.length} games</span></h2>${opp.map(v=>`<div class="fmh"><button class="btn ghost sm" data-fplay="${esc(v.id)}">▶</button><span><b>${esc(v.season||'')}</b> ${esc([v.div,v.team].filter(Boolean).join(' '))} vs <b>${esc(v.opp)}</b>${v.oppCoach?` (coach ${esc(v.oppCoach)})`:''}</span><span class="small">${v.date?esc(fmtD(v.date)):''} ${fmResult(v)}</span></div>`).join('')}</div>`:''}
   <div class="panel">${L.length?L.map(v=>{const hd=v.season!==last?`<h3 class="pbg">${esc(v.season||'No season yet')}</h3>`:'';last=v.season;
      return hd+`<div class="fmrow"><button class="fmthumb" data-fplay="${esc(v.id)}" aria-label="Play ${esc(v.title||'')}"><img loading="lazy" src="https://i.ytimg.com/vi/${encodeURIComponent(v.yt)}/mqdefault.jpg" alt=""><span>▶</span></button>
        <div class="fmi"><div><b>${v.opp?'vs '+esc(v.opp):esc(v.title||'Game')}</b>${fmResult(v)?` <span class="tagx">${fmResult(v)}</span>`:''}${v.part&&v.part!=='Full game'?` <span class="small">${esc(v.part)}</span>`:''}</div>
         <div class="small">${esc(fmLabel(v))}${v.date?' · '+esc(fmtD(v.date))+' '+v.date.slice(0,4):''}${v.oppCoach?' · their coach: '+esc(v.oppCoach):''}</div>
         ${v.title&&v.opp?`<div class="small">${esc(v.title)}</div>`:''}${v.notes?`<div class="small"><i>${esc(v.notes)}</i></div>`:''}</div>
        ${H.admin?`<button class="btn ghost sm" data-fed="${esc(v.id)}">Edit</button>`:''}</div>`}).join('')
     :`<p class="small">${V.length?'Nothing matches.':H.admin?'No film yet. Import your YouTube playlists or paste links.':'No film for this team yet.'}</p>`}</div>
   ${FM.edit?'<div id="fmEd"></div>':''}`;
  const on=(s,f)=>document.querySelectorAll(s).forEach(b=>b.onclick=()=>f(b));
  on('[data-fs]',b=>{FM.sport=b.dataset.fs;LS.set('fm.sport',FM.sport);renderAll()});
  on('[data-fp]',b=>{FM.player=FM.player===b.dataset.fp?'':b.dataset.fp;renderAll()});
  on('[data-fplay]',b=>{FM.play=b.dataset.fplay;renderAll();window.scrollTo(0,0)});
  on('[data-fed]',b=>{FM.edit=b.dataset.fed;fmEditDlg()});
  if($('fmClose'))$('fmClose').onclick=()=>{FM.play=null;renderAll()};
  $('fmSeason').onchange=()=>{FM.season=$('fmSeason').value;renderAll()};
  $('fmQ').oninput=()=>{FM.q=$('fmQ').value;clearTimeout(FM.qt);FM.qt=setTimeout(()=>{renderAll();const i=$('fmQ');i.focus();i.setSelectionRange(i.value.length,i.value.length)},250)};
  if($('fmAdd'))$('fmAdd').onclick=fmAddDlg;if($('fmImp'))$('fmImp').onclick=()=>{FM.imp={step:'key'};renderAll()};if($('fmCfg'))$('fmCfg').onclick=fmCfgDlg};

function fmYtId(s){const m=/(?:youtu\.be\/|v=|\/embed\/|\/shorts\/|\/live\/)([A-Za-z0-9_-]{11})/.exec(s||'');return m?m[1]:/^[A-Za-z0-9_-]{11}$/.test(s||'')?s:''}
function fmFields(v,pre){const cfg=FM_CFG(),sp=v.sport||'fb',seasonsSel=[];const y=new Date().getFullYear();for(let yy=y+1;yy>=y-5;yy--)fmSeasons(sp).slice().reverse().forEach(s=>seasonsSel.push(`${s} ${yy}`));
  if(v.season&&!seasonsSel.includes(v.season))seasonsSel.unshift(v.season);
  return `<div class="fields"><div class="f"><label>Sport</label><select id="${pre}sp"><option value="fb" ${sp==='fb'?'selected':''}>Football</option><option value="bb" ${sp==='bb'?'selected':''}>Basketball</option></select></div>
    <div class="f"><label>Season</label><select id="${pre}se"><option value="">—</option>${seasonsSel.map(s=>`<option ${v.season===s?'selected':''}>${esc(s)}</option>`).join('')}</select></div>
    <div class="f"><label>Date</label><input type="date" id="${pre}dt" value="${esc(v.date||'')}"></div></div>
   <div class="fields"><div class="f"><label>Division</label><select id="${pre}dv">${['','1/2','3/4','5/6','7/8'].map(d=>`<option ${v.div===d?'selected':''} value="${d}">${d||'—'}</option>`).join('')}</select></div>
    <div class="f"><label>Our team</label><input id="${pre}tm" value="${esc(v.team||'')}" placeholder="Buffaloes" list="fmTeams"></div>
    <div class="f"><label>Player</label><input id="${pre}pl" value="${esc(v.player||'')}" list="fmPlayers"></div></div>
   <div class="fields"><div class="f"><label>Opponent (as the league named them)</label><input id="${pre}op" value="${esc(v.opp||'')}" list="fmOppL"></div>
    <div class="f"><label>Their head coach</label><input id="${pre}oc" value="${esc(v.oppCoach||'')}" list="fmCoachL" placeholder="Links them across divisions"></div></div>
   <div class="fields"><div class="f" style="max-width:90px"><label>Us</label><input id="${pre}us" inputmode="numeric" value="${esc(v.us??'')}"></div><div class="f" style="max-width:90px"><label>Them</label><input id="${pre}th" inputmode="numeric" value="${esc(v.them??'')}"></div>
    <div class="f"><label>Part</label><select id="${pre}pt">${FM_PARTS.map(p=>`<option ${v.part===p?'selected':''}>${p}</option>`).join('')}</select></div>
    <div class="f"><label>Football team that can watch it</label><select id="${pre}fb"><option value="">Only Niko and Adam</option>${P2P_ORDER.filter(k=>TEAMS[k]).map(k=>`<option value="${k}" ${v.fb===k?'selected':''}>${esc(TEAMS[k].short)} ${esc(TEAMS[k].grade)}</option>`).join('')}</select></div></div>
   <div class="f"><label>Notes</label><input id="${pre}nt" value="${esc(v.notes||'')}"></div>
   <datalist id="fmTeams">${['Buffaloes','Nuggets','Lakers','Bears','Longhorns'].map(x=>`<option value="${x}">`).join('')}</datalist>
   <datalist id="fmPlayers">${cfg.players.map(p=>`<option value="${esc(p.n)}">`).join('')}</datalist>
   <datalist id="fmOppL">${[...new Set(fmVids().map(x=>x.opp).filter(Boolean))].map(x=>`<option value="${esc(x)}">`).join('')}</datalist>
   <datalist id="fmCoachL">${[...new Set(fmVids().map(x=>x.oppCoach).filter(Boolean))].map(x=>`<option value="${esc(x)}">`).join('')}</datalist>`}
function fmRead(pre){const g=id=>($(pre+id)||{}).value;const sp=g('sp');let se=g('se');if(!se&&g('dt'))se=fmSeasonOf(sp,g('dt'));
  return {sport:sp,season:se||'',date:g('dt')||'',div:g('dv')||'',team:(g('tm')||'').trim(),player:(g('pl')||'').trim(),opp:(g('op')||'').trim(),oppCoach:(g('oc')||'').trim(),us:(g('us')||'').trim(),them:(g('th')||'').trim(),part:g('pt')||'Full game',fb:g('fb')||'',notes:(g('nt')||'').trim()}}
function fmEditDlg(){const v=fmVids().find(x=>x.id===FM.edit);if(!v)return;
  pbModal('EDIT FILM',`<p class="small">${esc(v.title||'')}${v.pl?' · playlist: '+esc(v.pl):''}</p>${fmFields(v,'fe')}<div class="btnrow"><button class="btn" id="feSave">Save</button><button class="btn ghost" id="feDel">Delete</button></div>`,()=>{
    $('fesp').onchange=()=>{const x=fmRead('fe');x.season=fmSeasonOf(x.sport,x.date);Object.assign(v,x);fmEditDlg()};
    $('feSave').onclick=async()=>{await FB.db.doc('fbfilm/'+v.id).set(Object.assign({},v,fmRead('fe'),{at:Date.now(),by:myName()}));pbModalClose();FM.edit=null};
    $('feDel').onclick=async()=>{if(!sure($('feDel')))return;await FB.db.doc('fbfilm/'+v.id).delete();pbModalClose();FM.edit=null}})}
function fmAddDlg(){pbModal('ADD FILM',`<p class="small">Paste YouTube links, one per line. Anything after the link on the same line is used as its title (e.g. <i>https://youtu.be/… Buffs vs Raiders 3/14/25 W 24-18</i>). Then check the labels.</p>
   <textarea id="faT" rows="6" style="width:100%"></textarea><div class="btnrow"><button class="btn" id="faGo">Next: check labels</button></div>`,()=>{
  $('faGo').onclick=()=>{const rows=$('faT').value.split('\n').map(l=>{const yt=fmYtId(l);return yt?{yt,title:l.replace(/\S*(youtu\.?be|youtube\.com)\S*/,'').trim(),pub:'',pl:''}:null}).filter(Boolean);
    if(!rows.length){toast('No YouTube links found.');return}pbModalClose();FM.imp={step:'review',rows:rows.map(r=>Object.assign(r,fmGuess(r),{on:true}))};renderAll()}})}
function fmCfgDlg(){const P=FM_CFG().players;
  pbModal('PLAYERS & TEAMS',`<p class="small">The players whose games you film. Their name in a playlist or video title tags the video, and their football team’s coaches can watch it.</p>
   ${P.concat([{n:'',fb:''}]).map((p,i)=>`<div class="fields"><div class="f"><label>Player</label><input data-cn="${i}" value="${esc(p.n)}"></div><div class="f"><label>Football team now</label><select data-cf="${i}"><option value="">—</option>${P2P_ORDER.filter(k=>TEAMS[k]).map(k=>`<option value="${k}" ${p.fb===k?'selected':''}>${esc(TEAMS[k].short)} ${esc(TEAMS[k].grade)}</option>`).join('')}</select></div></div>`).join('')}
   <div class="btnrow"><button class="btn" id="fcSave">Save</button></div>`,()=>{
  $('fcSave').onclick=async()=>{const L=[...document.querySelectorAll('[data-cn]')].map(i=>({n:i.value.trim(),fb:document.querySelector(`[data-cf="${i.dataset.cn}"]`).value})).filter(p=>p.n);
    await FB.db.doc('fbfilm/_cfg').set({players:L,at:Date.now(),by:myName()});pbModalClose()}})}

/* ---------- import from YouTube ---------- */
// Runs in the coach's browser with their own YouTube Data API key (kept on this device only).
async function fmYT(path,params){const u=new URL('https://www.googleapis.com/youtube/v3/'+path);Object.entries(Object.assign({key:LS.get('ytkey','')},params)).forEach(([k,v])=>u.searchParams.set(k,v));
  const r=await fetch(u);const j=await r.json();if(!r.ok)throw new Error((j.error&&j.error.message)||('YouTube said '+r.status));return j}
// Playlist IDs from any link: youtube.com/playlist?list=…, watch?v=…&list=…, studio.youtube.com/playlist/…/videos, or a bare PL… id.
function fmPlIds(t){return [...new Set([...String(t||'').matchAll(/(?:list=|\/playlist\/)([A-Za-z0-9_-]{10,})|\b((?:PL|UU|OL|FL)[A-Za-z0-9_-]{10,})\b/g)].map(m=>m[1]||m[2]))]}
async function fmYTAll(path,params){let out=[],tok='';for(let i=0;i<40;i++){const j=await fmYT(path,Object.assign({maxResults:50},params,tok?{pageToken:tok}:{}));out=out.concat(j.items||[]);tok=j.nextPageToken;if(!tok)break}return out}
function fmImportView(){const I=FM.imp;
  if(I.step==='key'){$('main').innerHTML=`<div class="panel"><h2>Import from YouTube</h2>
     <p class="small">The Hub reads your channel’s playlists with a YouTube Data API key. The key stays in this browser only. One-time setup in the Google Cloud console (project <b>mvyb-hoops</b>): APIs &amp; Services → Library → enable <b>YouTube Data API v3</b>; then Credentials → Create credentials → API key; restrict it to that API and to the website <code>the-ranch-hoops.github.io/*</code>.</p>
     <div class="f"><label for="fiKey">API key</label><input id="fiKey" value="${esc(LS.get('ytkey',''))}" autocomplete="off"></div>
     <div class="f"><label for="fiCh">Channel ID or link (starts with UC…)</label><input id="fiCh" value="${esc(LS.get('ytch',''))}"></div>
     <div class="f"><label for="fiPl">Or playlist links, one per line (YouTube or YouTube Studio links both work)</label><textarea id="fiPl" rows="3">${esc(LS.get('ytpl',''))}</textarea></div>
     <p class="small">Public playlists show up from the channel. Unlisted playlists need their links. Private playlists and private videos can’t be read with a key: make them unlisted first (YouTube Studio → Playlists → Visibility).</p>
     <div class="btnrow"><button class="btn" id="fiGo">Find my playlists</button><button class="btn ghost" id="fiX">Cancel</button><span class="small" id="fiMsg">${esc(I.err||'')}</span></div></div>`;
    $('fiX').onclick=()=>{FM.imp=null;renderAll()};
    $('fiGo').onclick=async()=>{LS.set('ytkey',$('fiKey').value.trim());const ch=(/(UC[A-Za-z0-9_-]{22})/.exec($('fiCh').value)||[])[1]||'';LS.set('ytch',ch);LS.set('ytpl',$('fiPl').value);$('fiMsg').textContent='Reading YouTube…';
      try{let pls=[];if(ch){pls=(await fmYTAll('playlists',{part:'snippet,contentDetails',channelId:ch})).map(p=>({id:p.id,t:p.snippet.title,n:p.contentDetails.itemCount}));
          const c=await fmYT('channels',{part:'contentDetails',id:ch});const up=c.items&&c.items[0]&&c.items[0].contentDetails.relatedPlaylists.uploads;if(up)pls.push({id:up,t:'All public uploads',n:''})}
        const ids=fmPlIds($('fiPl').value).filter(id=>!pls.some(p=>p.id===id));
        if(ids.length){const j=await fmYT('playlists',{part:'snippet,contentDetails',id:ids.join(',')});(j.items||[]).forEach(p=>pls.push({id:p.id,t:p.snippet.title,n:p.contentDetails.itemCount}));
          const miss=ids.filter(id=>!(j.items||[]).some(p=>p.id===id));if(miss.length&&!pls.length)throw new Error('YouTube didn’t return that playlist. If it’s Private, make it Unlisted (YouTube Studio → Playlists → the playlist → Visibility), then try again.')}
        if(!pls.length)throw new Error('No playlists found. Check the channel ID, or paste playlist links.');
        FM.imp={step:'pick',pls:pls.map(p=>Object.assign(p,{on:p.t!=='All public uploads'}))};renderAll()}catch(e){FM.imp.err=e.message;renderAll()}};return}
  if(I.step==='pick'){$('main').innerHTML=`<div class="panel"><h2>Import from YouTube <span class="r">pick playlists</span></h2>
     ${I.pls.map((p,i)=>`<label class="fmck"><input type="checkbox" data-pk="${i}" ${p.on?'checked':''}> <b>${esc(p.t)}</b> <span class="small">${p.n!==''?p.n+' videos':''}</span></label>`).join('')}
     <div class="btnrow"><button class="btn" id="fiNext">Read the videos</button><button class="btn ghost" id="fiX">Cancel</button><span class="small" id="fiMsg"></span></div></div>`;
    document.querySelectorAll('[data-pk]').forEach(c=>c.onchange=()=>I.pls[+c.dataset.pk].on=c.checked);
    $('fiX').onclick=()=>{FM.imp=null;renderAll()};
    $('fiNext').onclick=async()=>{$('fiMsg').textContent='Reading videos…';const have=new Set(fmVids().map(v=>v.yt));const rows=[],seen=new Set();
      try{for(const p of I.pls.filter(p=>p.on)){const items=await fmYTAll('playlistItems',{part:'snippet,contentDetails',playlistId:p.id});
          items.forEach(it=>{const yt=it.contentDetails.videoId;if(!yt||seen.has(yt)||/^(Private|Deleted) video$/.test(it.snippet.title))return;seen.add(yt);
            const r={yt,title:it.snippet.title,pub:it.contentDetails.videoPublishedAt||it.snippet.publishedAt||'',pl:p.t==='All public uploads'?'':p.t,dup:have.has(yt)};rows.push(Object.assign(r,fmGuess(r),{on:!r.dup}))})}
        rows.sort((a,b)=>(a.date||'').localeCompare(b.date||''));FM.imp={step:'review',rows};renderAll()}catch(e){$('fiMsg').textContent=e.message}};return}
  // review: every label editable in place, then save the checked rows
  const R=I.rows;const sel=R.filter(r=>r.on).length;const pls=[...new Set(R.map(r=>r.pl).filter(Boolean))];
  $('main').innerHTML=`<div class="panel"><h2>Check the labels <span class="r">${sel} of ${R.length} selected</span></h2>
    <p class="small">Guesses come from the playlist name, the video title and the date it was played or posted. Fix anything that’s off. A whole playlist can be set at once:</p>
    ${pls.length?`<div class="fmbulk"><select id="fbPl">${pls.map(p=>`<option>${esc(p)}</option>`).join('')}</select><select id="fbSp"><option value="">sport…</option><option value="fb">Football</option><option value="bb">Basketball</option></select>
      <select id="fbDv"><option value="">division…</option>${['1/2','3/4','5/6','7/8'].map(d=>`<option>${d}</option>`).join('')}</select><input id="fbTm" placeholder="team" list="fmTeams2" style="width:110px"><input id="fbPy" placeholder="player" style="width:110px" list="fmPl2"><button class="btn sm" id="fbGo">Apply to playlist</button></div>
      <datalist id="fmTeams2">${['Buffaloes','Nuggets','Lakers','Bears'].map(x=>`<option value="${x}">`).join('')}</datalist><datalist id="fmPl2">${FM_CFG().players.map(p=>`<option value="${esc(p.n)}">`).join('')}</datalist>`:''}
    <div class="scroll"><table class="tbl fmtbl"><thead><tr><th><input type="checkbox" id="frAll" ${sel===R.length?'checked':''} aria-label="Select all"></th><th>Video</th><th>Sport</th><th>Season</th><th>Date</th><th>Div</th><th>Team</th><th>Player</th><th>Opponent</th><th>Us</th><th>Them</th><th>Part</th></tr></thead><tbody>
    ${R.map((r,i)=>`<tr class="${r.dup?'past':''}"><td><input type="checkbox" data-ri="${i}" ${r.on?'checked':''}></td><td class="fmt"><a href="https://youtu.be/${esc(r.yt)}" target="_blank" rel="noopener">${esc(r.title)}</a><div class="small">${esc(r.pl||'')}${r.dup?' · already in the library':''}</div></td>
      <td><select data-r="${i}" data-f="sport"><option value="" ${!r.sport?'selected':''}>?</option><option value="fb" ${r.sport==='fb'?'selected':''}>FB</option><option value="bb" ${r.sport==='bb'?'selected':''}>BB</option></select></td>
      <td><input data-r="${i}" data-f="season" value="${esc(r.season||'')}" size="10" class="${r.season?'':'warnb'}"></td><td><input type="date" data-r="${i}" data-f="date" value="${esc(r.date||'')}"></td>
      <td><select data-r="${i}" data-f="div">${['','1/2','3/4','5/6','7/8'].map(d=>`<option ${r.div===d?'selected':''} value="${d}">${d||'?'}</option>`).join('')}</select></td>
      <td><input data-r="${i}" data-f="team" value="${esc(r.team||'')}" size="9"></td><td><input data-r="${i}" data-f="player" value="${esc(r.player||'')}" size="8"></td>
      <td><input data-r="${i}" data-f="opp" value="${esc(r.opp||'')}" size="12"></td><td><input data-r="${i}" data-f="us" value="${esc(r.us||'')}" size="2"></td><td><input data-r="${i}" data-f="them" value="${esc(r.them||'')}" size="2"></td>
      <td><select data-r="${i}" data-f="part">${FM_PARTS.map(p=>`<option ${r.part===p?'selected':''}>${p}</option>`).join('')}</select></td></tr>`).join('')}</tbody></table></div>
    <div class="btnrow"><button class="btn" id="frSave">Save ${sel} to the library</button><button class="btn ghost" id="fiX">Cancel</button><span class="small" id="fiMsg"></span></div></div>`;
  document.querySelectorAll('[data-ri]').forEach(c=>c.onchange=()=>{R[+c.dataset.ri].on=c.checked;fmImportView()});
  $('frAll').onchange=()=>{R.forEach(r=>r.on=$('frAll').checked);fmImportView()};
  document.querySelectorAll('[data-r]').forEach(c=>c.onchange=()=>{const r=R[+c.dataset.r],f=c.dataset.f;r[f]=c.value;
    if((f==='sport'||f==='date')&&r.date){r.season=fmSeasonOf(r.sport,r.date);fmImportView()}});
  if($('fbGo'))$('fbGo').onclick=()=>{const pl=$('fbPl').value;R.filter(r=>r.pl===pl).forEach(r=>{if($('fbSp').value){r.sport=$('fbSp').value;r.season=fmSeasonOf(r.sport,r.date)}if($('fbDv').value)r.div=$('fbDv').value;if($('fbTm').value.trim())r.team=$('fbTm').value.trim();
      if($('fbPy').value.trim()){r.player=$('fbPy').value.trim();const P=FM_CFG().players.find(p=>p.n===r.player);if(P&&r.sport==='fb')r.fb=P.fb}});fmImportView()};
  $('fiX').onclick=()=>{FM.imp=null;renderAll()};
  $('frSave').onclick=async()=>{const go=R.filter(r=>r.on);$('fiMsg').textContent='Saving…';
    try{for(const r of go){const P=FM_CFG().players.find(p=>p.n===r.player);const doc={yt:r.yt,title:r.title||'',pub:r.pub||'',pl:r.pl||'',sport:r.sport||'',season:r.season||'',date:r.date||'',div:r.div||'',team:r.team||'',player:r.player||'',
          opp:r.opp||'',oppCoach:r.oppCoach||'',us:r.us||'',them:r.them||'',part:r.part||'Full game',fb:r.fb||(P&&r.sport==='fb'?P.fb:'')||'',notes:'',at:Date.now(),by:myName()};
        await FB.db.doc('fbfilm/'+r.yt).set(doc)}
      FM.msg=`Saved ${go.length} video${go.length===1?'':'s'}.`;FM.imp=null;renderAll()}catch(e){$('fiMsg').textContent='Didn’t save: '+(e.code||e.message)}}}
