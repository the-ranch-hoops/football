/* ===== P2P Flag Football — Coaches' Hub: core =====
   Sign-in and team access, live data, publishing to the team apps, Schedule, Roster, Coaches and Chat.
   Parents tab: parents.js · Game day: gameday.js · Season (Fall 2026 baseline): season.js
   Data (Firebase project mvyb-hoops, shared with MVYB basketball):
     fbstaff/<k>            coaches of a football team besides Niko and Adam {emails:[], names:{email:name}}
     teams/<k>              parent-safe team info (info, arrive-by, weeks off, events, season guide)
     teams/<k>/hub/*        coach-only: roster, sched, rules, g_<gameId> (sit grid, positions, game plan)
     teams/<k>/public/*     what the team app shows: feed (schedule), roster, season
   Words: games "start" (never "kick off"); the home team is the top line of the league bracket. */
const $=id=>document.getElementById(id);
const TEAMS=P2P_TEAMS;
const SITE_BASE=new URL('../',location.href).href;
// The league's coach documents (P2P "For Coaches" page).
const P2P_DOCS=[['For Coaches page (game times, timeline, sub rules)','https://www.pylon2pylon.com/page/show/7082396-for-coaches'],
  ['P2P Flag Football Rules & Policies','https://cdn2.sportngin.com/attachments/document/46ac-3547847/Pylon2Pylon_Flag_Football_Rules___Policies.pdf'],
  ['P2P Substitution Rules','https://cdn4.sportngin.com/attachments/document/cc58-2932478/P2P_Substitution_Rules.pdf'],
  ['P2P Line Up Card (blank, printable)','https://cdn3.sportngin.com/attachments/document/b9fa-2782389/P2PLineUpCard.pdf'],
  ['P2P Line Up Card (example)','https://cdn3.sportngin.com/attachments/document/fb26-2782392/P2P_Line_Up_Card_-_Example.pdf'],
  ['Code of Conduct & Disciplinary Schedule','https://cdn2.sportngin.com/attachments/document/0ad0-3619680/P2P_Code_of_Conduct___Disciplinary_Schedule.pdf'],
  ['Coaches Code of Conduct','https://cdn4.sportngin.com/attachments/document/e2ae-2765952/Mandatory_Coaches_Code_of_Conduct.pdf'],
  ['Video: Game basics','https://youtube.com/watch?v=deBALxJPDOk'],['Video: Sub rules','https://youtube.com/watch?v=srollv598_Y'],
  ['Video: Practice plan','https://youtube.com/watch?v=5EH6CYB_QEQ'],['Video: P2P defensive playbook','https://youtube.com/watch?v=toj93EiF318'],
  ['Video: P2P offensive playbook','https://youtube.com/watch?v=ZHHqk1Rv6vY']];
const LS={get(k,d){try{const v=localStorage.getItem('fbh.'+k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem('fbh.'+k,JSON.stringify(v))}catch(e){}}};
const DOWN=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
function pd(s){const [y,m,d]=String(s).split('-').map(Number);return new Date(y,m-1,d)}
function ymd(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function t12(hm){if(!hm)return '';let [h,m]=hm.split(':').map(Number);const ap=h>=12?'PM':'AM';h=h%12||12;return h+':'+String(m).padStart(2,'0')+' '+ap}
function fmtD(s){const d=pd(s);return ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][d.getDay()]+' '+(d.getMonth()+1)+'/'+d.getDate()}
function longD(s){return pd(s).toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'})}
function addMin(hm,m){let [h,x]=String(hm||'0:0').split(':').map(Number);x+=h*60+m;x=(x+1440)%1440;return String(Math.floor(x/60)).padStart(2,'0')+':'+String(x%60).padStart(2,'0')}
function nextFriday(from){const d=from?pd(from):new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()+((5-d.getDay()+7)%7));return ymd(d)}
function rid(){return Math.random().toString(36).slice(2,9)}
function first(n){return String(n||'').trim().split(/\s+/)[0]||''}
function toast(m){const t=document.createElement('div');t.className='toast';t.textContent=m;document.body.appendChild(t);setTimeout(()=>t.remove(),2600)}
function sure(b){if(b.dataset.sure==='1')return true;b.dataset.sure='1';b.dataset.lbl=b.textContent;b.textContent='Tap again to confirm';setTimeout(()=>{if(b.isConnected){b.dataset.sure='';b.textContent=b.dataset.lbl}},4000);return false}

/* ---------- state ---------- */
const H={user:null,me:'',email:'',admin:false,teams:[],k:LS.get('cur',null),view:LS.get('view','game'),
  staff:{},tinfo:{},roster:{},sched:{},rules:{},members:{},posts:{},rsvp:{},loaded:{},denied:false,sw:null};
const T=()=>TEAMS[H.k];
const VIEWS=[['game','Game day'],['practice','Practice'],['playbook','Playbook'],['parents','Parents'],['sched','Schedule'],['roster','Roster'],['season','Season'],['film','Film'],['chat','Chat'],['coaches','Coaches']];
function myName(){const n=((H.staff[H.k]||{}).names||{})[H.email]||(H.user&&H.user.displayName)||'';return n||H.email.split('@')[0]||'Coach'}
function coachWho(){return 'Coach '+first(myName())}
// Is the signed-in coach on team k? Listed in fbstaff/<k>, or Niko/Adam with their first name in the team's coach line.
function onTeam(k){return ((H.staff[k]||{}).emails||[]).includes(H.email)||(H.admin&&String(TEAMS[k].coach).toLowerCase().includes(first(myName()).toLowerCase()))}

/* ---------- sign-in ---------- */
function coachGate(){return new Promise(resolve=>{
  const ov=document.createElement('div');ov.id='cgate';
  ov.innerHTML=`<div class="cg"><img src="icon-192.png" alt="" style="width:84px;height:84px;border-radius:18px"><h1>Coaches’ Hub</h1><p>P2P flag football coaches only. Sign in with the email Niko added for you.</p>
    ${FB.googleOK?'<button class="btn" id="cgG">Continue with Google</button><div class="cgor">or</div>':''}
    <input id="cgE" type="email" placeholder="Email" autocomplete="email"><input id="cgP" type="password" placeholder="Password" autocomplete="current-password">
    <button class="btn ghost" id="cgGo">Sign in with email</button><button class="cglink" id="cgNew">First time with email? Set up my password</button><button class="cglink" id="cgR">Forgot password?</button><div id="cgM" class="cgm"></div></div>`;
  let shown=false;const M=()=>ov.querySelector('#cgM');
  const show=m=>{if(!shown){document.body.appendChild(ov);shown=true;
      if(ov.querySelector('#cgG'))ov.querySelector('#cgG').onclick=async()=>{try{await FB.signInGoogle()}catch(e){M().textContent=FB.errText(e)}};
      ov.querySelector('#cgGo').onclick=async()=>{try{await FB.signInEmail(ov.querySelector('#cgE').value,ov.querySelector('#cgP').value)}catch(e){M().textContent=FB.errText(e)}};
      ov.querySelector('#cgNew').onclick=async()=>{const e=ov.querySelector('#cgE').value,p=ov.querySelector('#cgP').value;if(!e||p.length<6){M().textContent='Type your email and a new password (6+ characters) first.';return}
        try{const r=await FB.coachPassword(e,p);M().textContent=r==='reset'?`That email already has an account (maybe from Google). We emailed ${e} a link: open it, set your password, then sign in here.`:`Almost done: we emailed ${e} a link to confirm it’s you. Tap it, then come back and reload.`}catch(x){M().textContent=FB.errText(x)}};
      ov.querySelector('#cgR').onclick=async()=>{const e=ov.querySelector('#cgE').value;if(!e){M().textContent='Type your email first.';return}try{await FB.reset(e);M().textContent='Reset link sent. Check your email.'}catch(x){M().textContent=FB.errText(x)}};
      pwToggles(ov)}
    M().textContent=m||''};
  FB.auth.onAuthStateChanged(async u=>{if(!u)return show();
    if(!u.emailVerified){await u.reload().catch(()=>{});if(!FB.auth.currentUser.emailVerified){show(`Check ${u.email} for a link to confirm your email, tap it, then come back and reload this page. `);
      const r=document.createElement('button');r.className='cglink';r.textContent='Send the link again';r.onclick=()=>u.sendEmailVerification().then(()=>{r.textContent='Sent ✔'}).catch(()=>{});M().appendChild(r);return}}
    const teams=await teamAccess(u);
    if(!teams.length){show(`${u.email} isn’t on a football team’s coach list yet. Ask Niko or Adam to add this email in the Hub’s Coaches tab. `);
      const b=document.createElement('button');b.className='cglink';b.textContent='Sign out';b.onclick=()=>FB.auth.signOut();M().appendChild(b);return}
    ov.remove();resolve({u,teams})})})}
// Niko and Adam are the coaches in the shared rules' coach list (the same check the basketball Hub uses:
// only they can read config/slots). They reach every football team. Anyone else reaches only the teams
// whose fbstaff list has their email.
async function teamAccess(u){H.email=String(u.email||'').toLowerCase();
  try{await FB.fs.doc('config/slots').get();H.admin=true}catch(e){H.admin=false}
  const ok=[];
  for(const k of P2P_ORDER){try{const s=await FB.fs.doc('fbstaff/'+k).get();H.staff[k]=s.exists?s.data():{};if(H.admin||(H.staff[k].emails||[]).includes(H.email))ok.push(k)}
    catch(e){if(H.admin){ok.push(k);H.denied=true}}}
  return ok}

/* ---------- live data ---------- */
function onErr(k,what){return e=>{console.warn(k,what,e&&e.code);if(e&&e.code==='permission-denied'&&/^hub/.test(what)){H.denied=true;banner();renderSoon()}}}
function subTeam(k){const db=FB.db,rr=()=>renderSoon();
  db.doc(`teams/${k}`).onSnapshot(s=>{H.tinfo[k]=s.exists?s.data():{};H.loaded[k+'t']=1;rr();schedulePublish()},onErr(k,'team'));
  ['roster','sched','rules'].forEach(n=>db.doc(`teams/${k}/hub/${n}`).onSnapshot(s=>{H[n][k]=s.exists?s.data():{};H.loaded[k+n]=1;rr();if(n!=='rules')schedulePublish()},onErr(k,'hub/'+n)));
  db.collection(`teams/${k}/members`).onSnapshot(q=>{const L=q.docs.map(d=>Object.assign({id:d.id},d.data()));H.members[k]=L;rr();badges();syncDirectory(k,L)},onErr(k,'members'));
  db.collection(`teams/${k}/posts`).orderBy('at','desc').limit(40).onSnapshot(q=>{H.posts[k]=q.docs.map(d=>Object.assign({id:d.id},d.data()));rr()},onErr(k,'posts'));
  db.collection(`teams/${k}/rsvp`).onSnapshot(q=>{const o={};q.docs.forEach(d=>o[d.id]=d.data());H.rsvp[k]=o;rr()},onErr(k,'rsvp'));
  db.doc('fbstaff/'+k).onSnapshot(s=>{H.staff[k]=s.exists?s.data():{};rr();if(H.members[k])syncDirectory(k,H.members[k])},()=>{})}
let rTimer=null;function renderSoon(){clearTimeout(rTimer);rTimer=setTimeout(()=>{const a=document.activeElement;if(a&&/INPUT|TEXTAREA|SELECT/.test(a.tagName)&&a.closest('#main')&&!a.dataset.live)return renderSoon();renderAll()},120)}
function ready(k){return ['t','roster','sched'].every(n=>H.loaded[k+n])}
function banner(){let b=$('rulesNote');if(!H.denied){if(b)b.remove();return}if(b)return;b=document.createElement('div');b.id='rulesNote';b.className='rulesnote';
  b.innerHTML='<b>Coach-only football data is locked.</b> The shared Firestore rules don’t have the football section yet, so rosters, schedules and game-day sheets can’t load or save. Publish <code>shared/firestore.rules</code> from the football repo in the Firebase console (Firestore → Rules), then reload.';
  document.body.insertBefore(b,$('main'))}

/* ---------- what the team app shows ---------- */
function roster(k){return ((H.roster[k]||{}).players||[]).filter(p=>p&&p.n)}
function games(k){return ((H.sched[k]||{}).games||[]).filter(g=>g&&g.date).slice().sort((a,b)=>(a.date+(a.time||'')).localeCompare(b.date+(b.time||'')))}
/* ---------- sample season (until the league posts the Spring bracket) ----------
   Last fall's schedule for the same team (the Bears use the Temecula 1/2 Cowboys), moved to Fridays from Feb 5. */
const LASTFALL={fbears:{site:'Temecula',div:'1st/2nd Grade',team:'1/2 Cowboys'},fbuf34:{site:'Temecula',div:'3rd/4th Grade',team:'3/4 Colorado'},
  flong:{site:'Temecula',div:'3rd/4th Grade Girls',team:'3/4 Texas Girls'},fbuf56:{site:'Temecula',div:'5th/6th Grade',team:'5/6 Colorado'}};
const SAMPLE_START='2027-02-05',SAMPLE_TIME='17:30';
function oppShortName(n){return String(n||'').replace(/^\s*(K|\d)\/\d\s+/,'').replace(/\s+girls\s*$/i,'').trim()}
function lastFall(k){const L=LASTFALL[k];if(!L)return [];if(typeof svStart==='function')svStart();if(!SV.docs)return null;
  const d=SV.docs.filter(x=>/^fall/i.test(x.season)&&x.site===L.site&&x.div===L.div).sort((a,b)=>String(b.season).localeCompare(String(a.season)))[0];if(!d)return [];
  return (d.games||[]).filter(g=>g.home===L.team||g.away===L.team).sort((a,b)=>String(a.date).localeCompare(String(b.date)))}
function sampleGames(k){const F=lastFall(k);if(F===null)return null;if(!F.length)return [];const L=LASTFALL[k];const d0=new Date(F[0].date+'T12:00');const s0=new Date(SAMPLE_START+'T12:00');
  return F.map((g,i)=>{const wk=Math.round((new Date(g.date+'T12:00')-d0)/(7*864e5));const dt=new Date(s0.getTime()+wk*7*864e5);const home=g.home===L.team;
    const us=home?g.hs:g.as,them=home?g.as:g.hs;const done=us!=null&&us!==''&&them!=null&&them!=='';
    return {id:'sample-'+(i+1),sample:true,date:ymd(dt),time:SAMPLE_TIME,opp:oppShortName(home?g.away:g.home),ha:home?'HOME':'AWAY',field:String(g.field||''),loc:'',
      fall:done?`${+us>+them?'W':+us<+them?'L':'T'} ${us}-${them}`:'',fallDate:g.date}})}
function sampleNote(k){const L=LASTFALL[k];return L?`last fall’s ${L.site} ${L.team} schedule`:'a sample schedule'}
function pracList(k){const S=H.sched[k]||{},ti=H.tinfo[k]||{},prs=S.prs||{},out=[];
  const gd=games(k).map(g=>g.date);const today=new Date();today.setHours(0,0,0,0);const from0=new Date(today.getTime()-28*864e5);
  (S.slots||[]).forEach(sl=>{if(!sl||sl.dow==null)return;const a=sl.from?pd(sl.from):from0;const b=sl.to?pd(sl.to):(gd.length?pd(gd[gd.length-1]):new Date(today.getTime()+120*864e5));
    for(let d=new Date(Math.max(a.getTime(),from0.getTime()));d<=b;d.setDate(d.getDate()+1)){if(d.getDay()!==+sl.dow)continue;const date=ymd(d);
      if((ti.off||[]).some(o=>date>=o.from&&date<=o.to&&o.scope!=='games'))continue;
      const id=sl.id+'_'+date,o=prs[id]||{};if(o.hidden)continue;
      out.push({id,slot:sl.id,date:o.date||date,start:o.start||sl.start,end:o.end||sl.end,loc:o.loc||sl.loc||'',cancelled:!!o.cancelled,note:o.note||''})}});
  Object.entries(prs).forEach(([id,o])=>{if(o&&o.oneoff&&!o.hidden&&o.date)out.push({id,date:o.date,start:o.start||'',end:o.end||'',loc:o.loc||'',cancelled:!!o.cancelled,note:o.note||'',oneoff:true})});
  return out.sort((a,b)=>(a.date+a.start).localeCompare(b.date+b.start))}
function gameEv(g){return {id:'g_'+g.id,type:'game',date:g.date,start:g.time||'',opp:g.opp||'',oppShort:g.opp||'',ha:g.ha==='AWAY'?'AWAY':'HOME',loc:g.loc||P2P_VENUE,field:g.field||'',
  jersey:g.jersey||'',us:g.us??'',them:g.them??'',note:g.note||'',cancelled:!!g.cancelled,video:/^https:\/\//.test(g.video||'')?g.video:'',logo:''}}
function feedFor(k){const t=TEAMS[k],ti=H.tinfo[k]||{},S=H.sched[k]||{};const ev=[];
  games(k).forEach(g=>{if(!g.hidden)ev.push(gameEv(g))});
  pracList(k).forEach(p=>ev.push({id:'p_'+p.id,type:'practice',date:p.date,start:p.start,end:p.end,loc:p.loc,cancelled:p.cancelled,note:p.note}));
  (ti.events||[]).forEach(x=>ev.push(Object.assign({type:'event'},x)));
  ev.sort((a,b)=>(a.date+(a.start||a.at||'')).localeCompare(b.date+(b.start||b.at||'')));
  return {events:ev,slots:(S.slots||[]).map(s=>({day:DOWN[s.dow],start:s.start,end:s.end,loc:s.loc||''})),coach:ti.coach||t.coach,info:ti.info||'',off:ti.off||[],arrive:ti.arrive||'',
    guide:ti.guide||{},guideExtra:ti.guideExtra||[]}}
function rosterFor(k){return {players:roster(k).map(p=>({n:p.n,num:p.num||''})).sort((a,b)=>(+a.num||99)-(+b.num||99)||a.n.localeCompare(b.n))}}
function seasonFor(k){const res=games(k).filter(g=>!g.cancelled&&g.us!==''&&g.us!=null&&g.them!==''&&g.them!=null);const rec={w:0,l:0,t:0,pf:0,pa:0};
  res.forEach(g=>{const u=+g.us,o=+g.them;rec.pf+=u;rec.pa+=o;if(u>o)rec.w++;else if(u<o)rec.l++;else rec.t++});
  return {rec,div:TEAMS[k].grade+' P2P flag',updated:'',results:res.map(g=>({date:g.date,opp:g.opp||'',logo:'',ha:g.ha==='AWAY'?'AWAY':'HOME',us:+g.us,them:+g.them,video:/^https:\/\//.test(g.video||'')?g.video:''})),standings:[],teams:{}}}
const PUB={};let pubTimer=null;const ALERT_BASE={};
function schedulePublish(){clearTimeout(pubTimer);pubTimer=setTimeout(publishAll,2500)}
// Never publish a team until its schedule, roster and team info have all loaded, so an empty Hub can’t wipe the team app.
async function publishAll(){if(!FB.auth.currentUser||H.denied)return;let changed=false;
  for(const k of H.teams){if(!ready(k))continue;const parts={feed:feedFor(k),roster:rosterFor(k),season:seasonFor(k)};
    for(const [n,v] of Object.entries(parts)){const j=JSON.stringify(v);if(PUB[k+n]===j)continue;
      if(n==='feed'&&PUB[k+n]&&Date.now()-(window.LOCAL_EDIT||0)<20000){if(!ALERT_BASE[k])ALERT_BASE[k]=JSON.parse(PUB[k+n]).events;changed=true}
      PUB[k+n]=j;try{await FB.db.doc(`teams/${k}/public/${n}`).set(Object.assign({},v,{at:Date.now()}));pubMsg()}catch(e){console.warn('publish',k,n,e)}}}
  if(changed)queueAlert()}
function pubMsg(){H.pubAt=Date.now();const m=$('pubMsg');if(m)m.textContent='Team app updated ✔'}
function touch(){window.LOCAL_EDIT=Date.now()}
async function saveHub(k,doc,obj){H[doc][k]=obj;touch();renderSoon();schedulePublish();await FB.db.doc(`teams/${k}/hub/${doc}`).set(obj)}
async function saveTeam(k,patch){H.tinfo[k]=Object.assign({},H.tinfo[k],patch);touch();schedulePublish();await FB.db.doc(`teams/${k}`).set(H.tinfo[k])}

/* "Schedule changed: message the team?" after a coach edits the schedule */
function evName(e){return (e.type==='game'?'Game '+(e.ha==='HOME'?'vs ':'@ ')+e.oppShort:e.type==='event'?(e.title||'Team event'):'Practice')+' '+fmtD(e.date)}
function diffEvents(a,b){const today=ymd(new Date()),A={},B={},out=[];a.forEach(e=>A[e.id]=e);b.forEach(e=>B[e.id]=e);const tm=e=>t12(e.start||e.at);
  b.forEach(e=>{const o=A[e.id];if(e.date<today&&(!o||o.date<today))return;
    if(!o){out.push(`Added: ${evName(e)}, ${e.type==='game'?'starts ':''}${tm(e)}${e.loc?' at '+e.loc:''}${e.field?', Field '+e.field:''}`);return}
    const why=e.note?` (${e.note})`:'';
    if(e.cancelled&&!o.cancelled)out.push(`Cancelled: ${evName(e)}${why}`);
    else if(!e.cancelled&&o.cancelled)out.push(`Back on: ${evName(e)}, ${tm(e)}${why}`);
    else if(o.date!==e.date)out.push(`Moved: ${evName(o)} is now ${fmtD(e.date)}, ${tm(e)}${why}`);
    else if((o.start||o.at)!==(e.start||e.at)||o.end!==e.end)out.push(`New time: ${evName(e)} ${e.type==='game'?'now starts':'is now'} ${tm(e)}${e.end&&e.type!=='game'?'–'+t12(e.end):''}${why}`);
    else if(o.loc!==e.loc||(o.field||'')!==(e.field||''))out.push(`New location: ${evName(e)} is at ${e.loc}${e.field?', Field '+e.field:''}${why}`);
    else if((o.note||'')!==(e.note||'')&&e.note)out.push(`Update: ${evName(e)}: ${e.note}`)});
  a.forEach(o=>{if(o.date>=today&&!B[o.id])out.push(`Removed: ${evName(o)}`)});
  return out}
let alertTimer=null;
function queueAlert(){clearTimeout(alertTimer);alertTimer=setTimeout(()=>{if(Date.now()-(window.LOCAL_EDIT||0)<6000||document.querySelector('.alertov'))return queueAlert();showAlert()},6500)}
function showAlert(){const items=[];
  for(const k of Object.keys(ALERT_BASE)){const cur=JSON.parse(PUB[k+'feed']||'{"events":[]}').events;const L=diffEvents(ALERT_BASE[k],cur);delete ALERT_BASE[k];if(L.length)items.push({k,L})}
  if(!items.length)return;
  const ov=document.createElement('div');ov.className='alertov';
  ov.innerHTML=`<div class="alertbox"><div class="ak">Schedule changed</div><h3>Message the team about it?</h3>
    ${items.map(({k,L})=>`<div class="aitem"><div class="at"><img src="../${TEAMS[k].path}/logo.png" alt=""><b>${esc(TEAMS[k].short)} ${esc(TEAMS[k].grade)}</b></div>
      <textarea data-ak="${k}" rows="${Math.min(8,L.length+2)}">${esc('Schedule update:\n'+L.map(x=>'• '+x).join('\n'))}</textarea></div>`).join('')}
    <label class="ck"><input type="checkbox" id="alChat" checked> Also post it in team chat</label>
    <div class="small" style="margin:4px 0 12px">Families get a phone alert and see it in News. Their schedule is already updated either way.</div>
    <div class="btnrow"><button class="btn" id="alYes">📣 Message the team</button><button class="btn ghost" id="alNo">Don’t message the team</button></div></div>`;
  document.body.appendChild(ov);ov.querySelector('#alNo').onclick=()=>ov.remove();
  ov.querySelector('#alYes').onclick=async()=>{const b=ov.querySelector('#alYes');b.disabled=true;b.textContent='Sending…';
    for(const ta of ov.querySelectorAll('[data-ak]')){const k=ta.dataset.ak,txt=ta.value.trim();if(!txt)continue;
      try{await savePost({kind:'change',title:'Schedule change',body:txt.replace(/^Schedule update:\n?/,''),teams:[k],notify:true,pinned:false,files:[]});
        if(ov.querySelector('#alChat').checked)await FB.db.collection(`teams/${k}/chat`).doc().set({uid:H.me,name:myName(),text:txt,at:Date.now()})}catch(e){alert('Didn’t send to '+TEAMS[k].short+': '+(e.code||e.message))}}
    ov.remove()}}

/* ---------- posts (News) ---------- */
async function savePost(d){const at=Date.now();
  for(const k of d.teams){const files=[];
    for(const f of d.files||[]){const ids={pages:[]};const fid=()=>Math.random().toString(36).slice(2,10)+at.toString(36);
      for(const p of f.pages){const id=fid();await FB.db.doc(`teams/${k}/files/${id}`).set({data:p,at});ids.pages.push(id)}
      ids.thumb=fid();await FB.db.doc(`teams/${k}/files/${ids.thumb}`).set({data:f.thumbData||f.pages[0],at});
      if(f.pdfData){ids.pdf=fid();await FB.db.doc(`teams/${k}/files/${ids.pdf}`).set({data:f.pdfData,at})}
      files.push({name:f.name,pages:ids.pages,thumb:ids.thumb,pdf:ids.pdf||null,more:f.more||0})}
    await FB.db.collection(`teams/${k}/posts`).doc().set({kind:d.kind,title:d.title.trim(),body:(d.body||'').trim(),pinned:!!d.pinned,notify:!!d.notify,files,at,by:H.me,byName:myName()})}}

/* ---------- team chat directory: approved families + this team's coaches ----------
   Each coach's own Hub lists them on the teams they coach. Staff coaches who leave a team's list are removed;
   Niko's and Adam's entries carry admin:true and are only removed by their own Hub. */
const DIRSEEN={};
async function syncDirectory(k,members){const me=FB.auth.currentUser;if(!me)return;const staff=((H.staff[k]||{}).emails||[]);
  const key=JSON.stringify([members.map(m=>[m.id,m.status,m.name,m.players,m.email]),staff,onTeam(k)]);if(DIRSEEN[k]===key)return;DIRSEEN[k]=key;
  const want={};
  members.filter(m=>m.status==='ok').forEach(m=>{const em=String(m.email||'').toLowerCase();want[m.id]={name:m.name||'',players:m.players||[],rel:m.rel||'Parent',coach:!!m.coach&&staff.includes(em),at:m.okAt||m.at||Date.now()};if(want[m.id].coach)want[m.id].email=em});
  if(onTeam(k)){const w=want[me.uid]||{name:myName(),players:[],rel:'',at:Date.now()};w.coach=true;w.email=H.email;w.name=w.name||myName();if(H.admin)w.admin=true;want[me.uid]=w}
  let cur={};try{const q=await FB.db.collection(`teams/${k}/directory`).get();q.docs.forEach(d=>cur[d.id]=d.data())}catch(e){return}
  for(const [u,v] of Object.entries(want)){const c=cur[u];if(c&&c.admin&&u!==me.uid)continue;const nx=Object.assign({},c||{},v);if(!v.email)delete nx.email;
    if(!c||JSON.stringify([c.name,c.players||[],!!c.coach,c.email||''])!==JSON.stringify([nx.name,nx.players||[],!!nx.coach,nx.email||'']))await FB.db.doc(`teams/${k}/directory/${u}`).set(nx).catch(()=>{})}
  for(const u of Object.keys(cur)){if(want[u])continue;const c=cur[u];
    const stale=(u===me.uid)||(c.coach&&!c.admin&&(!c.email||!staff.includes(c.email)))||(!c.coach&&members.some(m=>m.id===u&&m.status!=='ok'));
    if(stale)await FB.db.doc(`teams/${k}/directory/${u}`).delete().catch(()=>{})}}

/* ---------- badges ---------- */
function pendingN(k){return (H.members[k]||[]).filter(m=>m.status==='pending').length}
function badges(){const p=H.teams.reduce((a,k)=>a+pendingN(k),0),c=hcUnread();setIconBadge(p+c);
  document.querySelectorAll('[data-v="parents"] .pb').forEach(b=>{b.textContent=p||'';b.hidden=!p});
  document.querySelectorAll('[data-v="chat"] .pb').forEach(b=>{b.textContent=c||'';b.hidden=!c});bnBadges()}

/* ---------- phones: bottom tab bar (4 picked tabs + More) ---------- */
const BN_IC={game:'<path d="M12 2.2C19.6 6.6 19.6 17.4 12 21.8C4.4 17.4 4.4 6.6 12 2.2z"/><path d="M7.6 7.2Q12 5.6 16.4 7.2M7.6 16.8Q12 18.4 16.4 16.8"/><g stroke-width="1.5"><path d="M12 9.6v4.8M10.5 10.4h3M10.5 12h3M10.5 13.6h3"/></g>',
 practice:'<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
 playbook:'<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M8.5 10l2 2m0-2l-2 2M13 15.5a2 2 0 1 0 0-.01M12.5 11.5l2.5-2.5h-2"/>',
 parents:'<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.6 2.7-6 6-6s6 2.4 6 6"/><circle cx="17" cy="9" r="2.6"/><path d="M15.5 14.2c3 .2 5.5 2.4 5.5 5.8"/>',
 sched:'<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4M8 14h2M14 14h2M8 17h2"/>',
 roster:'<rect x="3.5" y="4" width="17" height="16" rx="2"/><circle cx="9" cy="10" r="2.2"/><path d="M5.8 16.5c.5-1.8 1.8-2.8 3.2-2.8s2.7 1 3.2 2.8M14 9h4M14 12.5h4"/>',
 season:'<path d="M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 6H4v1.5A3.5 3.5 0 0 0 7.5 11M17 6h3v1.5a3.5 3.5 0 0 1-3.5 3.5M12 14v3M8.5 20h7M10 17h4v3h-4z"/>',
 film:'<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M10 9.2v5.6l4.8-2.8z"/>',
 chat:'<path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v7a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 4v-4h0A2.5 2.5 0 0 1 4 13.5z"/><path d="M8.5 10h.01M12 10h.01M15.5 10h.01"/>',
 coaches:'<circle cx="10" cy="8" r="3.5"/><path d="M3.5 20c0-3.8 2.9-6.4 6.5-6.4 1.3 0 2.5.3 3.5.9"/><path d="M17.5 13.5l1.1 2.2 2.4.3-1.8 1.7.5 2.4-2.2-1.2-2.2 1.2.5-2.4-1.8-1.7 2.4-.3z"/>',
 more:'<path d="M4 7h16M4 12h16M4 17h16"/>'};
const bnIcon=v=>`<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${BN_IC[v]||''}</svg>`;
const BN_DEF=['game','practice','chat','parents'];
function bnPicked(){let a;try{a=JSON.parse(localStorage.getItem('fbh.bnav')||'null')}catch(e){}a=(Array.isArray(a)?a:BN_DEF).filter(v=>VIEWS.some(x=>x[0]===v));return a.length?a.slice(0,4):BN_DEF}
function bnGo(v){H.view=v;LS.set('view',v);bnClose();renderAll();window.scrollTo(0,0)}
function bnClose(){const m=$('bnMore');if(m)m.remove()}
function bnDraw(){const phone=matchMedia('(max-width:640px)').matches;let b=$('bnav');
  if(!phone){if(b)b.remove();bnClose();document.body.classList.remove('hasbn');return}
  if(!b){b=document.createElement('nav');b.id='bnav';document.body.appendChild(b)}document.body.classList.add('hasbn');
  const P=bnPicked(),inMore=!P.includes(H.view);
  b.innerHTML=P.map(v=>`<button data-bv="${v}" class="${v===H.view?'on':''}">${bnIcon(v)}<span>${esc(VIEWS.find(x=>x[0]===v)[1])}</span><i class="pb" hidden></i></button>`).join('')+
   `<button id="bnMoreB" class="${inMore?'on':''}">${bnIcon('more')}<span>${inMore?esc((VIEWS.find(x=>x[0]===H.view)||[0,'More'])[1]):'More'}</span><i class="pb dot" hidden></i></button>`;
  b.querySelectorAll('[data-bv]').forEach(x=>x.onclick=()=>bnGo(x.dataset.bv));$('bnMoreB').onclick=()=>$('bnMore')?bnClose():bnMoreOpen(false);bnBadges()}
function bnMoreOpen(edit){bnClose();const P=bnPicked();const m=document.createElement('div');m.id='bnMore';
  const list=edit?VIEWS:VIEWS.filter(v=>!P.includes(v[0]));
  m.innerHTML=`<div class="bnsheet" role="dialog" aria-label="${edit?'Customize the tab bar':'More tabs'}"><div class="bnhd"><b>${edit?'Pick the 4 tabs for your bar':'More'}</b>${edit?`<span class="small">${P.length} of 4</span>`:''}<button class="btn ghost sm" id="bnEdit">${edit?'Done':'✎ Customize'}</button></div>
   ${edit?'<p class="small" style="margin:0 0 8px">Tap to add or remove. The rest stay under More. Saved on this phone.</p>':''}
   <div class="bngrid">${list.map(([v,n])=>`<button data-mv="${v}" class="${edit?(P.includes(v)?'pin':''):(v===H.view?'on':'')}">${bnIcon(v)}<span>${esc(n)}</span>${edit?`<em>${P.includes(v)?'✓':'+'}</em>`:'<i class="pb" hidden></i>'}</button>`).join('')}</div>
   ${edit?`<button class="btn ghost sm" id="bnReset" style="margin-top:8px">↺ Back to the standard four</button>`:''}</div>`;
  document.body.appendChild(m);m.onclick=e=>{if(e.target===m)bnClose()};
  $('bnEdit').onclick=()=>edit?(bnClose(),bnDraw()):bnMoreOpen(true);
  if(edit){m.querySelectorAll('[data-mv]').forEach(x=>x.onclick=()=>{let A=bnPicked();const v=x.dataset.mv;
      if(A.includes(v)){if(A.length<=1)return;A=A.filter(y=>y!==v)}else{if(A.length>=4){toast('Four tabs fit on the bar: remove one first.');return}A=VIEWS.map(y=>y[0]).filter(y=>A.includes(y)||y===v)}
      localStorage.setItem('fbh.bnav',JSON.stringify(A));bnDraw();bnMoreOpen(true)});
    $('bnReset').onclick=()=>{localStorage.removeItem('fbh.bnav');bnDraw();bnMoreOpen(true)}}
  else m.querySelectorAll('[data-mv]').forEach(x=>x.onclick=()=>bnGo(x.dataset.mv));bnBadges()}
function bnBadges(){const n=v=>{const b=document.querySelector(`#nav [data-v="${v}"] .pb`);return b&&!b.hidden?b.textContent:''};
  document.querySelectorAll('#bnav [data-bv],#bnMore [data-mv]').forEach(x=>{const p=x.querySelector('.pb');if(!p)return;const c=n(x.dataset.bv||x.dataset.mv);p.textContent=c;p.hidden=!c});
  const d=document.querySelector('#bnMoreB .pb');if(d){const P=bnPicked();d.hidden=!VIEWS.some(([v])=>!P.includes(v)&&n(v))}}
/* ---------- frame ---------- */
/* phones: the tabs and team buttons ride in one bar that sticks to the top; the title scrolls away */
function placeNav(){const nav=$('nav'),tt=$('teamTabs'),top=document.querySelector('header.top');if(!nav||!tt||!top)return;
  let bar=$('mbar');
  if(matchMedia('(max-width:640px)').matches){if(!bar){bar=document.createElement('div');bar.id='mbar';top.after(bar)}bar.append(nav,tt)}
  else if(bar){top.append(nav);bar.after(tt);bar.remove()}}
function frame(){document.body.insertAdjacentHTML('afterbegin',`<header class="top"><img class="lg" src="icon-192.png" alt=""><div><h1 class="d">Coaches’ Hub</h1><div class="who">P2P flag football · ${esc(P2P_SEASON)} · ${esc(myName())} <button class="upd" id="upd" title="Check for a newer version of the Hub">↻ Checking…</button></div></div>
   <nav class="nav" id="nav">${VIEWS.map(([v,n])=>`<button data-v="${v}">${n}<span class="pb" hidden></span></button>`).join('')}</nav></header>
   <div class="teams" id="teamTabs"></div>`);
  placeNav();matchMedia('(max-width:640px)').addEventListener('change',()=>{placeNav();bnDraw()});
  $('nav').querySelectorAll('[data-v]').forEach(b=>b.onclick=()=>{H.view=b.dataset.v;LS.set('view',H.view);renderAll();window.scrollTo(0,0)})}
function teamTabs(){$('teamTabs').innerHTML=H.teams.map(k=>{const t=TEAMS[k];return `<button class="tab ${k===H.k?'on':''}" data-k="${k}" style="--tc1:${t.c1};--tc2:${t.c2}"><img src="../${t.path}/logo.png" alt=""><span>${esc(t.short)} <small>${esc(t.grade)}</small></span>${pendingN(k)?`<i class="pb">${pendingN(k)}</i>`:''}</button>`}).join('')+
  `<span class="pubm small" id="pubMsg">${H.pubAt?'Team app updated ✔':''}</span>`;
  $('teamTabs').querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{H.k=b.dataset.k;LS.set('cur',H.k);renderAll()})}
function applyTheme(){const t=T(),r=document.documentElement.style;r.setProperty('--c1',t.c1);r.setProperty('--c2',t.c2);r.setProperty('--tink',t.ink);r.setProperty('--on1',t.on1)}
const RENDER={};
function renderAll(){if(!H.k)return;{const gp=document.getElementById("gdPop");if(gp&&H.view!=="game")gp.remove()}applyTheme();teamTabs();
  if(!VIEWS.some(v=>v[0]===H.view))H.view='game';
  $('nav').querySelectorAll('[data-v]').forEach(b=>b.classList.toggle('on',b.dataset.v===H.view));
  const y=window.scrollY;
  if(!ready(H.k)&&!H.denied&&!['chat','coaches','season'].includes(H.view)){$('main').innerHTML='<div class="panel">Loading…</div>';return}
  const f=RENDER[H.view]||{sched:renderSched,roster:renderRoster,chat:renderChat,coaches:renderCoaches}[H.view];
  if(f)f();else $('main').innerHTML='<div class="panel">Coming soon.</div>';
  foldPanels();
  for(const [c,sel] of [['#mbar .nav','button.on'],['#mbar .teams','.tab.on']]){const box=document.querySelector(c),el=box&&box.querySelector(sel);if(el){const l=el.offsetLeft-box.offsetLeft,r=l+el.offsetWidth;if(l<box.scrollLeft+12)box.scrollLeft=l-12;else if(r>box.scrollLeft+box.clientWidth-12)box.scrollLeft=r-box.clientWidth+12}}
  if(H.lastView===H.view+H.k)window.scrollTo(0,y);H.lastView=H.view+H.k;badges();bnDraw()}
/* phones: setup sections a coach rarely changes start folded; tap the heading to open */
H.fold=new Set(JSON.parse(localStorage.getItem('fbh.fold')||'[]'));
function foldPanels(){document.querySelectorAll('#main .panel[data-fold]').forEach(p=>p.classList.toggle('fo',H.fold.has(p.dataset.fold)))}
document.addEventListener('click',e=>{const h=e.target.closest('#main .panel[data-fold]>h2');if(!h||e.target.closest('button,a,input,select')||!matchMedia('(max-width:640px)').matches)return;
  const p=h.parentElement,k=p.dataset.fold;H.fold.has(k)?H.fold.delete(k):H.fold.add(k);localStorage.setItem('fbh.fold',JSON.stringify([...H.fold]));p.classList.toggle('fo',H.fold.has(k))});

/* ---------- Schedule ---------- */
let GEDIT=null,PEDIT=null;
function sampleSchedHtml(k){const S=sampleGames(k);if(S===null)return '<p class="small">Loading last season…</p>';
  if(!S.length)return '<p class="small">No games yet. Add them as the league posts the bracket.</p>';const t=TEAMS[k];
  return `<div class="sampleban"><b>Sample schedule.</b> No Spring games yet, so this is ${esc(sampleNote(k))}: the same opponents and fields, moved to Fridays from ${esc(fmtD(SAMPLE_START))} with a ${esc(t12(SAMPLE_TIME))} start. It goes away when you add your first game. Game day uses it too.</div>
   <div class="scroll"><table class="tbl sample mcard"><thead><tr><th>Date</th><th>Starts</th><th>Opponent</th><th>Field</th><th>Line</th><th>Last fall</th></tr></thead><tbody>${S.map(g=>`<tr>
    <td>${fmtD(g.date)}</td><td>${t12(g.time)}</td><td><b>${g.ha==='AWAY'?'@':'vs'} ${P2P_LOGO_IMG(g.opp,{grade:t.grade})}${esc(g.opp)}</b></td><td>${esc(g.field||'—')}</td><td>${g.ha==='AWAY'?'Bottom · away':'Top · home'}</td>
    <td>${g.fall?`<b class="${g.fall[0]==='W'?'win':''}">${esc(g.fall)}</b> <span class="small">${esc(fmtD(g.fallDate))}</span>`:'—'}</td></tr>`).join('')}</tbody></table></div>`}
function renderSched(){const k=H.k,t=T(),S=H.sched[k]||{},G=games(k),today=ymd(new Date());const P=pracList(k).filter(p=>p.date>=today).slice(0,24);
  const gEd=GEDIT&&GEDIT!=='new'?G.find(g=>g.id===GEDIT):null;const g0=gEd||{date:nextFriday(),time:'',opp:'',field:'',ha:'HOME',loc:''};
  $('main').innerHTML=`<div class="g2w"><div>
   <div class="panel"><h2>${esc(t.short)} ${esc(t.grade)} games <span class="r">Fridays · ${esc(P2P_VENUE)}</span></h2>
    ${G.length?`<div class="scroll"><table class="tbl mcard"><thead><tr><th>Date</th><th>Starts</th><th>Opponent</th><th>Field</th><th>Line</th><th>Score</th><th></th></tr></thead><tbody>${G.map(g=>`<tr class="${g.cancelled?'cx':''} ${g.date<today?'past':''}">
      <td>${fmtD(g.date)}</td><td>${g.time?t12(g.time):'<span class="warn">TBD</span>'}</td><td><b>${g.ha==='AWAY'?'@':'vs'} ${P2P_LOGO_IMG(g.opp,{grade:TEAMS[H.k].grade})}${esc(g.opp||'TBD')}</b>${g.cancelled?' <span class="tagx">cancelled</span>':''}${g.note?`<div class="small">${esc(g.note)}</div>`:''}</td>
      <td>${esc(g.field||'—')}</td><td>${g.ha==='AWAY'?'Bottom · away':'Top · home'}</td>
      <td>${g.us!==''&&g.us!=null&&g.them!==''&&g.them!=null?`<b>${+g.us>+g.them?'W':+g.us<+g.them?'L':'T'}</b> ${esc(g.us)}-${esc(g.them)}`:`<button class="btn ghost sm" data-gs="${esc(g.id)}">Score</button>`}</td>
      <td class="nw"><button class="btn ghost sm" data-ge="${esc(g.id)}">Edit</button></td></tr>`).join('')}</tbody></table></div>`:sampleSchedHtml(k)}
    <div class="btnrow"><button class="btn sm" id="gNew">+ Add a game</button><span class="small">Home is the team on the <b>top line</b> of the league bracket.</span></div>
    ${GEDIT?`<div class="edit"><h3 class="pbg">${gEd?'Edit game':'New game'}</h3><div class="fields">
      <div class="f"><label for="gD">Date</label><input type="date" id="gD" value="${esc(g0.date)}"></div>
      <div class="f"><label for="gT">Starts</label><input type="time" id="gT" value="${esc(g0.time||'')}"></div>
      <div class="f w2"><label for="gO">Opponent</label><input id="gO" value="${esc(g0.opp||'')}" placeholder="Team name from the bracket"></div>
      <div class="f"><label for="gF">Field</label><input id="gF" value="${esc(g0.field||'')}" placeholder="3"></div>
      <div class="f"><label for="gH">Bracket line</label><select id="gH"><option value="HOME" ${g0.ha!=='AWAY'?'selected':''}>Top line · home</option><option value="AWAY" ${g0.ha==='AWAY'?'selected':''}>Bottom line · away</option></select></div>
      <div class="f w2"><label for="gL">Where</label><input id="gL" value="${esc(g0.loc||'')}" placeholder="${esc(P2P_VENUE)}"></div>
      <div class="f w2"><label for="gJ">Jersey (optional)</label><input id="gJ" value="${esc(g0.jersey||'')}" placeholder="Leave blank unless families need to know"></div>
      <div class="f w2"><label for="gN">Note for parents (optional)</label><input id="gN" value="${esc(g0.note||'')}"></div>
      ${gEd?`<div class="f"><label for="gU">Our score</label><input id="gU" inputmode="numeric" value="${esc(g0.us??'')}"></div><div class="f"><label for="gV">Their score</label><input id="gV" inputmode="numeric" value="${esc(g0.them??'')}"></div>
      <div class="f w2"><label for="gW">Game film link (optional)</label><input id="gW" value="${esc(g0.video||'')}" placeholder="https://"></div>`:''}</div>
      <div class="btnrow"><button class="btn sm" id="gSave">${gEd?'Save':'Add game'}</button><button class="btn ghost sm" id="gCx">Close</button>
      ${gEd?`<button class="btn ghost sm" id="gCan">${gEd.cancelled?'Un-cancel':'Cancel game'}</button><button class="btn ghost sm danger" id="gDel">Delete</button>`:''}<span class="small" id="gM"></span></div></div>`:''}
   </div>
   <div class="panel" data-fold="scPrac"><h2>Practices <span class="r">repeat every week</span></h2>
    ${(S.slots||[]).length?S.slots.map(s=>`<div class="mrow"><div><b>${DOWN[s.dow]}s</b> ${t12(s.start)}–${t12(s.end)} · ${esc(s.loc||'')}<div class="small">${s.from?'from '+fmtD(s.from):'from now'} ${s.to?'through '+fmtD(s.to):'through the last game'}</div></div><button class="btn ghost sm" data-slx="${esc(s.id)}">Remove</button></div>`).join(''):'<p class="small">No weekly practice yet.</p>'}
    <div class="fields" style="margin-top:8px"><div class="f"><label for="sDw">Day</label><select id="sDw">${DOWN.map((d,i)=>`<option value="${i}" ${i===2?'selected':''}>${d}</option>`).join('')}</select></div>
     <div class="f"><label for="sS">Starts</label><input type="time" id="sS" value="17:30"></div><div class="f"><label for="sE">Ends</label><input type="time" id="sE" value="18:30"></div>
     <div class="f"><label for="sL">Where</label><input id="sL" placeholder="Park and field"></div>
     <div class="f"><label for="sF">First practice (optional)</label><input type="date" id="sF"></div><div class="f"><label for="sT">Last practice (optional)</label><input type="date" id="sT"></div></div>
    <div class="btnrow"><button class="btn sm" id="sAdd">Add weekly practice</button><span class="small" id="sM"></span></div>
    <h3 class="pbg">Coming up</h3>
    ${P.length?P.map(p=>`<div class="mrow ${p.cancelled?'cx':''}"><div><b>${fmtD(p.date)}</b> ${t12(p.start)}–${t12(p.end)} · ${esc(p.loc)}${p.cancelled?' <span class="tagx">cancelled</span>':''}${p.oneoff?' <span class="small">(one-off)</span>':''}${p.note?`<div class="small">${esc(p.note)}</div>`:''}</div>
      <span class="nw"><button class="btn ghost sm" data-pe="${esc(p.id)}">Edit</button><button class="btn ghost sm" data-pc="${esc(p.id)}">${p.cancelled?'Back on':'Cancel'}</button></span></div>
      ${PEDIT===p.id?`<div class="edit"><div class="fields"><div class="f"><label for="pD">Date</label><input type="date" id="pD" value="${esc(p.date)}"></div><div class="f"><label for="pS">Starts</label><input type="time" id="pS" value="${esc(p.start)}"></div><div class="f"><label for="pE">Ends</label><input type="time" id="pE" value="${esc(p.end)}"></div><div class="f"><label for="pL">Where</label><input id="pL" value="${esc(p.loc)}"></div><div class="f w4"><label for="pN">Note for parents</label><input id="pN" value="${esc(p.note)}" placeholder="Bring a ball"></div></div>
        <div class="btnrow"><button class="btn sm" data-ps="${esc(p.id)}">Save</button><button class="btn ghost sm" data-px="${esc(p.id)}">Remove this practice</button><button class="btn ghost sm" id="pCx">Close</button></div></div>`:''}`).join(''):'<p class="small">Nothing on the calendar.</p>'}
    <div class="btnrow"><button class="btn ghost sm" id="pOne">+ One-off practice</button></div>
   </div></div>
   <div><div class="panel" data-fold="scReach"><h2>How it reaches parents</h2><p class="small">Every change here goes to the ${esc(t.short)} ${esc(t.grade)} team app within a few seconds. Move, cancel or add something and the Hub offers to message the team.</p>
    <div class="btnrow"><a class="btn sm" href="../${t.path}/" target="_blank" rel="noopener"><img class="ic" src="../app/ic/parentview.png" alt=""> View as parent</a></div>
    <h3 class="pbg">Team-wide</h3><p class="small">Weeks off, arrive-by time, team events and the season guide are on the <b>Parents</b> tab.</p></div></div></div>`;
  const k2=k,S2=()=>JSON.parse(JSON.stringify(H.sched[k2]||{}));
  $('gNew').onclick=()=>{GEDIT='new';renderSched()};
  document.querySelectorAll('[data-ge]').forEach(b=>b.onclick=()=>{GEDIT=b.dataset.ge;renderSched()});
  document.querySelectorAll('[data-gs]').forEach(b=>b.onclick=()=>{GEDIT=b.dataset.gs;renderSched();setTimeout(()=>$('gU')&&$('gU').focus(),50)});
  if($('gCx'))$('gCx').onclick=()=>{GEDIT=null;renderSched()};
  if($('gSave'))$('gSave').onclick=async()=>{const s=S2();s.games=s.games||[];const v=id=>$(id)?$(id).value.trim():undefined;
    const g=Object.assign({},gEd||{id:rid()},{date:v('gD'),time:v('gT'),opp:v('gO'),field:v('gF'),ha:v('gH'),loc:v('gL'),jersey:v('gJ'),note:v('gN')});
    if(gEd){g.us=v('gU');g.them=v('gV');g.video=v('gW')}
    if(!g.date){$('gM').textContent=' Pick a date.';return}
    if(pd(g.date).getDay()!==5&&!$('gM').dataset.ok){$('gM').dataset.ok='1';$('gM').textContent=' That’s not a Friday. Tap Save again if it’s right.';return}
    s.games=s.games.filter(x=>x.id!==g.id).concat(g);GEDIT=null;try{await saveHub(k2,'sched',s)}catch(e){alert('Didn’t save: '+(e.code||e.message))}};
  if($('gCan'))$('gCan').onclick=async()=>{const s=S2();const g=s.games.find(x=>x.id===gEd.id);g.cancelled=!g.cancelled;GEDIT=null;await saveHub(k2,'sched',s)};
  if($('gDel'))$('gDel').onclick=async e=>{if(!sure(e.target))return;const s=S2();s.games=s.games.filter(x=>x.id!==gEd.id);GEDIT=null;await saveHub(k2,'sched',s)};
  $('sAdd').onclick=async()=>{const s=S2();const sl={id:'s'+rid(),dow:+$('sDw').value,start:$('sS').value,end:$('sE').value,loc:$('sL').value.trim(),from:$('sF').value,to:$('sT').value};
    if(!sl.start||!sl.end||!sl.loc){$('sM').textContent=' Add the times and where.';return}s.slots=(s.slots||[]).concat(sl);await saveHub(k2,'sched',s)};
  document.querySelectorAll('[data-slx]').forEach(b=>b.onclick=async()=>{if(!sure(b))return;const s=S2();s.slots=(s.slots||[]).filter(x=>x.id!==b.dataset.slx);await saveHub(k2,'sched',s)});
  const setPr=async(id,patch)=>{const s=S2();s.prs=s.prs||{};s.prs[id]=Object.assign({},s.prs[id]||{},patch);await saveHub(k2,'sched',s)};
  document.querySelectorAll('[data-pe]').forEach(b=>b.onclick=()=>{PEDIT=PEDIT===b.dataset.pe?null:b.dataset.pe;renderSched()});
  document.querySelectorAll('[data-pc]').forEach(b=>b.onclick=()=>{const p=pracList(k2).find(x=>x.id===b.dataset.pc);setPr(p.id,{cancelled:!p.cancelled})});
  document.querySelectorAll('[data-ps]').forEach(b=>b.onclick=()=>{PEDIT=null;setPr(b.dataset.ps,{date:$('pD').value,start:$('pS').value,end:$('pE').value,loc:$('pL').value.trim(),note:$('pN').value.trim()})});
  document.querySelectorAll('[data-px]').forEach(b=>b.onclick=()=>{if(!sure(b))return;PEDIT=null;setPr(b.dataset.px,{hidden:true})});
  if($('pCx'))$('pCx').onclick=()=>{PEDIT=null;renderSched()};
  $('pOne').onclick=async()=>{const id='x'+rid();const sl=(S.slots||[])[0]||{};PEDIT=id;await setPr(id,{oneoff:true,date:ymd(new Date(Date.now()+864e5)),start:sl.start||'17:30',end:sl.end||'18:30',loc:sl.loc||''})}}

/* ---------- Roster ---------- */
function renderRoster(){const k=H.k,t=T(),R=roster(k);
  $('main').innerHTML=`<div class="g2w"><div class="panel"><h2>${esc(t.short)} ${esc(t.grade)} roster <span class="r">${R.length} player${R.length===1?'':'s'}</span></h2>
    ${R.length?`<div class="scroll"><table class="tbl"><thead><tr><th>#</th><th>Player</th><th>Coach note (coaches only)</th><th></th></tr></thead><tbody>${R.map(p=>`<tr><td><input class="num" data-rn="${esc(p.id)}" value="${esc(p.num||'')}" inputmode="numeric" aria-label="Jersey number"></td>
      <td><input data-rnm="${esc(p.id)}" value="${esc(p.n)}" aria-label="Name"></td><td><input data-rno="${esc(p.id)}" value="${esc(p.note||'')}" placeholder="Fast, good hands, learning to pull flags…" aria-label="Note"></td><td><button class="btn ghost sm" data-rx="${esc(p.id)}">Remove</button></td></tr>`).join('')}</tbody></table></div>
      <div class="btnrow"><button class="btn sm" id="rSave">Save changes</button></div>`:'<p class="small">No players yet.</p>'}
    <h3 class="pbg">Add players</h3><p class="small">One per line. Put the jersey number first if you have it: <code>7 First Last</code></p>
    <textarea id="rAdd" rows="5" placeholder="7 First Last&#10;12 First Last"></textarea><div class="btnrow"><button class="btn sm" id="rGo">Add to roster</button></div></div>
   <div class="panel"><h2>Where the roster shows</h2><p class="small">Names and numbers go to the team app’s Team tab. Coach notes never leave the Hub. Game day uses this list for the sit grid, positions and the league lineup card.</p>
    ${R.length>12?'<p class="warn small">More than 12 players: with 6 a side, not everyone can play the 1st quarter.</p>':''}</div></div>`;
  const k2=k;
  if($('rSave'))$('rSave').onclick=async()=>{const L=roster(k2).map(p=>Object.assign({},p,{num:document.querySelector(`[data-rn="${p.id}"]`).value.trim(),n:document.querySelector(`[data-rnm="${p.id}"]`).value.trim()||p.n,note:document.querySelector(`[data-rno="${p.id}"]`).value.trim()}));
    await saveHub(k2,'roster',Object.assign({},H.roster[k2],{players:L}));toast('Roster saved')};
  document.querySelectorAll('[data-rx]').forEach(b=>b.onclick=async()=>{if(!sure(b))return;await saveHub(k2,'roster',Object.assign({},H.roster[k2],{players:roster(k2).filter(p=>p.id!==b.dataset.rx)}))});
  $('rGo').onclick=async()=>{const add=$('rAdd').value.split('\n').map(x=>x.trim()).filter(Boolean).map(x=>{const m=x.match(/^#?(\d{1,2})[\s.,-]+(.+)$/);return {id:'p'+rid(),num:m?m[1]:'',n:(m?m[2]:x).trim()}});
    if(!add.length)return;await saveHub(k2,'roster',Object.assign({},H.roster[k2],{players:roster(k2).concat(add)}))}}

/* ---------- Coaches (staff lists + alerts on this device) ---------- */
function renderCoaches(){const ps=FB.pushState();
  $('main').innerHTML=`<div class="g2w"><div class="panel" data-fold="coWho"><h2>Who coaches what</h2>
    <p class="small">Niko and Adam reach every football team. Everyone else reaches only the teams listed with their email, so a coach never sees another team’s families, sit grids or game plans.</p>
    ${H.teams.map(k=>{const t=TEAMS[k],s=H.staff[k]||{},em=s.emails||[];return `<div class="staff"><div class="st"><img src="../${t.path}/logo.png" alt=""><b>${esc(t.short)} ${esc(t.grade)}</b><span class="small">${esc(t.coach)}</span></div>
      ${em.length?em.map(e=>`<div class="mrow"><div><b>${esc((s.names||{})[e]||e)}</b> <span class="small">${esc(e)}</span></div>${H.admin?`<button class="btn ghost sm" data-sx="${k}|${esc(e)}">Remove</button>`:''}</div>`).join(''):'<p class="small">Only Niko and Adam so far.</p>'}
      ${H.admin?`<div class="fields"><div class="f w2"><label for="se_${k}">Coach’s sign-in email</label><input id="se_${k}" type="email" placeholder="name@example.com"></div><div class="f w2"><label for="sn_${k}">Name</label><input id="sn_${k}" placeholder="First Last"></div></div><div class="btnrow"><button class="btn sm" data-sa="${k}">Add coach to ${esc(t.short)} ${esc(t.grade)}</button></div>`:''}</div>`}).join('')}
    ${H.admin?'<p class="small">After you add someone, they open this Hub, sign in with that exact email (Google, or “First time with email? Set up my password”), and see only their teams.</p>':''}</div>
   <div class="panel" data-fold="coAlerts"><h2>Alerts on this device</h2><p class="small">Get a phone alert when a family asks to join or messages the coaches, for every team you coach.</p>
    ${ps==='unsupported'?'<p class="small">This browser can’t show alerts. On iPhone, add the Hub to your Home Screen first.</p>':ps==='denied'?'<p class="small">Alerts are blocked for this site in your phone’s settings.</p>':`<button class="btn sm" id="cPush">🔔 ${LS.get('push',0)?'Alerts are on. Refresh them':'Turn on alerts'}</button>`}<span class="small" id="cPM"></span>
    <h3 class="pbg">Signed in</h3><p class="small">${esc(myName())} · ${esc(H.email)}</p><button class="btn ghost sm" id="cOut">Sign out</button>
    <p class="small" style="margin-top:14px">Basketball lives in its own Hub: <a href="../../coach/">MVYB Coaches’ Hub</a>.</p></div>
   <div class="panel" data-fold="coLeague"><h2>League resources <span class="r">pylon2pylon.com</span></h2><ul class="small" style="line-height:1.9;padding-left:18px;margin:0">${P2P_DOCS.map(([t,u])=>`<li><a href="${u}" target="_blank" rel="noopener">${esc(t)}</a></li>`).join('')}</ul></div></div>`;
  document.querySelectorAll('[data-sa]').forEach(b=>b.onclick=async()=>{const k=b.dataset.sa,e=$('se_'+k).value.trim().toLowerCase(),n=$('sn_'+k).value.trim();if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e))return alert('Type their email.');
    const s=H.staff[k]||{};const emails=[...new Set((s.emails||[]).concat(e))];const names=Object.assign({},s.names||{},n?{[e]:n}:{});
    try{await FB.fs.doc('fbstaff/'+k).set({emails,names,at:Date.now(),by:H.me});toast('Added')}catch(x){alert('Didn’t save ('+(x.code||x.message)+'). The football rules may not be published yet.')}});
  document.querySelectorAll('[data-sx]').forEach(b=>b.onclick=async()=>{if(!sure(b))return;const [k,e]=b.dataset.sx.split('|');const s=H.staff[k]||{};const names=Object.assign({},s.names||{});delete names[e];
    await FB.fs.doc('fbstaff/'+k).set({emails:(s.emails||[]).filter(x=>x!==e),names,at:Date.now(),by:H.me}).catch(x=>alert(x.code||x.message))});
  if($('cPush'))$('cPush').onclick=async()=>{const mine=H.teams.filter(onTeam);if(!mine.length){$('cPM').textContent=' You’re not listed as a coach on any team yet.';return}
    try{for(const k of mine)await FB.enablePush(k,H.sw);LS.set('push',1);$('cPM').textContent=' On for '+mine.map(k=>TEAMS[k].short+' '+TEAMS[k].grade).join(', ')}catch(x){$('cPM').textContent=' Couldn’t turn on alerts ('+(x.code||x.message)+').'}};
  $('cOut').onclick=()=>FB.auth.signOut().then(()=>location.reload())}

/* ---------- Chat: every team chat + every "message the coaches" thread ---------- */
const HC={on:false,chat:{},cdm:{},dir:{},sel:null,msgs:[],moff:null,seen:LS.get('hcseen',{})};
function hcName(k,u){const d=(HC.dir[k]||{})[u];if(!d)return u===H.me?'You':'Someone';const p=(d.players||[]).map(first).join(' & ');return d.coach?'Coach '+first(d.name):first(d.name)+(p?` (${p}’s ${(d.rel||'parent').toLowerCase()})`:'')}
function hcStart(){if(HC.on)return;HC.on=true;H.teams.forEach(k=>{
  FB.db.collection(`teams/${k}/directory`).onSnapshot(q=>{const o={};q.docs.forEach(d=>o[d.id]=d.data());HC.dir[k]=o;hcDraw()},()=>{});
  FB.db.collection(`teams/${k}/chat`).orderBy('at','desc').limit(150).onSnapshot(q=>{HC.chat[k]=q.docs.map(d=>Object.assign({id:d.id},d.data())).reverse();hcDraw();badges()},()=>{});
  FB.db.collection(`teams/${k}/coachdm`).onSnapshot(q=>{HC.cdm[k]=q.docs.map(d=>Object.assign({id:d.id},d.data()));hcDraw();badges()},()=>{})})}
function hcThreads(){const L=[];H.teams.forEach(k=>{const c=HC.chat[k]||[],l=c[c.length-1];
  L.push({key:'g:'+k,k,kind:'g',title:`${TEAMS[k].short} ${TEAMS[k].grade} team chat`,sub:l?`${hcName(k,l.uid)}: ${l.text}`:'No messages yet',at:l?l.at:0,un:c.some(m=>m.at>(HC.seen['g:'+k]||0)&&m.uid!==H.me)});
  (HC.cdm[k]||[]).forEach(t=>{const l=t.last||{};L.push({key:'c:'+k+':'+t.id,k,kind:'c',fam:t.id,title:hcName(k,t.id),team:TEAMS[k].short+' '+TEAMS[k].grade,sub:l.text?(l.uid===H.me?'You: ':'')+l.text:'',at:l.at||0,un:!!(l.at&&l.uid!==H.me&&l.at>((t.readCoach||{})[H.me]||0))})})});return L}
function hcUnread(){return HC.on?hcThreads().filter(t=>t.un).length:0}
function renderChat(){hcStart();$('main').innerHTML='<div class="hcw"><div class="hcl" id="hcList"></div><div class="hcm" id="hcMain"></div></div>';hcDraw(true)}
function hcOpen(key){HC.sel=key;HC.msgs=[];if(HC.moff){HC.moff();HC.moff=null}const [kind,k,fam]=key.split(':');
  if(kind==='c')HC.moff=FB.db.collection(`teams/${k}/coachdm/${fam}/msgs`).orderBy('at','asc').limit(300).onSnapshot(q=>{HC.msgs=q.docs.map(d=>Object.assign({id:d.id},d.data()));hcDraw()},()=>{});
  hcDraw(true)}
function hcDraw(force){if(H.view!=='chat'||!$('hcList'))return;const L=hcThreads();
  const row=t=>`<button class="hct ${t.un?'un':''} ${HC.sel===t.key?'on':''}" data-hk="${esc(t.key)}"><img src="../${TEAMS[t.k].path}/logo.png" alt=""><div><b>${esc(t.title)}</b>${t.team?`<i>${esc(t.team)}</i>`:''}<span>${esc((t.sub||'').slice(0,80))}</span></div></button>`;
  const cs=L.filter(t=>t.kind==='c').sort((a,b)=>b.at-a.at);
  $('hcList').innerHTML=`<div class="hch">Team chats</div>${L.filter(t=>t.kind==='g').map(row).join('')}<div class="hch">Messages to the coaches</div>${cs.length?cs.map(row).join(''):'<p class="small" style="padding:6px 10px">When a family taps “Message the coaches,” it shows up here.</p>'}
    <p class="small" style="padding:10px">Private messages to just one coach stay private: read and answer those in the team app (View as parent → Chat).</p>`;
  $('hcList').querySelectorAll('[data-hk]').forEach(b=>b.onclick=()=>hcOpen(b.dataset.hk));
  document.querySelector('.hcw').classList.toggle('open',!!HC.sel);
  const box=$('hcMain');if(!HC.sel){box.innerHTML='<div class="empty">Pick a conversation.</div>';return}
  const [kind,k,fam]=HC.sel.split(':');const list=kind==='g'?(HC.chat[k]||[]):HC.msgs;
  const keep=$('hcIn')?$('hcIn').value:'';const focus=document.activeElement&&document.activeElement.id==='hcIn';
  const atEnd=(()=>{const x=$('hcMsgs');return !x||x.scrollHeight-x.scrollTop-x.clientHeight<80})();
  if(force||!$('hcMsgs')){box.innerHTML=`<div class="hchd"><button class="btn ghost sm" id="hcBack">‹ All chats</button><b>${kind==='g'?esc(TEAMS[k].short+' '+TEAMS[k].grade)+' team chat':esc(hcName(k,fam))+' → the coaches'}</b></div>
      <div class="hcmsgs" id="hcMsgs"></div><div class="hcbox"><textarea id="hcIn" rows="2" data-live="1" placeholder="${kind==='g'?'Message the whole team…':'Reply as '+esc(coachWho())+'…'}"></textarea><button class="btn" id="hcGo">Send</button></div>`;
    $('hcBack').onclick=()=>{HC.sel=null;if(HC.moff){HC.moff();HC.moff=null}hcDraw(true)};
    const go=async()=>{const i=$('hcIn'),t=i.value.trim();if(!t)return;$('hcGo').disabled=true;const at=Date.now();
      try{if(kind==='g')await FB.db.collection(`teams/${k}/chat`).doc().set({uid:H.me,name:myName(),text:t,at});
        else{await FB.db.collection(`teams/${k}/coachdm/${fam}/msgs`).doc().set({uid:H.me,text:t,at});await FB.fs.doc(`teams/${k}/coachdm/${fam}`).set({last:{text:t.slice(0,140),at,uid:H.me},readCoach:{[H.me]:at}},{merge:true})}
        i.value=''}catch(e){alert('Didn’t send: '+(e.code||e.message))}$('hcGo').disabled=false;i.focus()};
    $('hcGo').onclick=go;$('hcIn').onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!/iPhone|iPad|Android/.test(navigator.userAgent)){e.preventDefault();go()}}}
  let last='';$('hcMsgs').innerHTML=list.length?list.map(m=>{const mine=m.uid===H.me,day=new Date(m.at).toDateString();const sep=day!==last?`<div class="hcday">${new Date(m.at).toLocaleDateString([],{weekday:'short',month:'short',day:'numeric'})}</div>`:'';last=day;
    return sep+`<div class="hcmsg ${mine?'me':''}">${mine?'':`<div class="who">${esc(hcName(k,m.uid))}</div>`}<div class="bub">${esc(m.text||'')}</div><div class="mt">${new Date(m.at).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})} · <button class="lk" data-hdel="${esc(m.id)}">Delete</button></div></div>`}).join(''):'<div class="empty">No messages yet.</div>';
  if(keep&&!$('hcIn').value)$('hcIn').value=keep;if(focus)$('hcIn').focus();if(atEnd||force){const x=$('hcMsgs');x.scrollTop=x.scrollHeight}
  $('hcMsgs').querySelectorAll('[data-hdel]').forEach(b=>b.onclick=async()=>{if(!sure(b))return;await FB.db.doc(kind==='g'?`teams/${k}/chat/${b.dataset.hdel}`:`teams/${k}/coachdm/${fam}/msgs/${b.dataset.hdel}`).delete().catch(()=>{})});
  const mx=Math.max(0,...list.map(m=>m.at||0));
  if(kind==='g'){if(mx>(HC.seen[HC.sel]||0)){HC.seen[HC.sel]=mx;LS.set('hcseen',HC.seen);badges()}}
  else{const t=(HC.cdm[k]||[]).find(x=>x.id===fam);if(t&&t.last&&t.last.at>((t.readCoach||{})[H.me]||0))FB.fs.doc(`teams/${k}/coachdm/${fam}`).set({readCoach:{[H.me]:Date.now()}},{merge:true}).catch(()=>{})}}

/* ---------- version check ----------
   The ?v= on hub.js is the Hub's version. The live index.html is fetched past every cache and compared:
   same = "Up to date", newer = "Update ready". Tapping reloads from a fresh URL so the new files load. */
const HUB_V=((document.querySelector('script[src*="hub.js?v="]')||{}).src||'').split('v=')[1]||'';
async function updCheck(){const b=$('upd');if(!b)return;
  try{const h=await (await fetch('index.html?chk='+Date.now(),{cache:'no-store'})).text();const live=(/hub\.js\?v=([0-9a-z]+)/.exec(h)||[])[1]||'';
    const t=new Date().toLocaleTimeString([],{hour:'numeric',minute:'2-digit'});
    if(live&&live!==HUB_V){b.className='upd new';b.textContent='⬆ Update ready: tap to load';b.title='A newer Hub is live'}
    else{b.className='upd ok';b.textContent='✓ Up to date · '+t;b.title='Version '+HUB_V+'. Tap to reload anyway.'}}
  catch(e){b.className='upd';b.textContent='↻ Refresh';b.title='Couldn’t check (offline?). Tap to reload.'}}
function updGo(){const b=$('upd');if(b)b.textContent='Loading…';
  const go=()=>location.replace(location.pathname+'?r='+Date.now()+location.hash);
  (H.sw&&H.sw.update?H.sw.update().catch(()=>{}):Promise.resolve()).then(go,go)}
function updStart(){if(!$('upd'))return;$('upd').onclick=updGo;updCheck();setInterval(updCheck,10*60*1000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)updCheck()})}

/* ---------- start ---------- */
async function start(){if(!FB.ready){document.body.innerHTML='<div class="panel" style="margin:20px">Firebase isn’t set up.</div>';return}
  if('serviceWorker' in navigator){try{H.sw=await navigator.serviceWorker.register('sw.js')}catch(e){}}
  const {u,teams}=await coachGate();H.user=u;H.me=u.uid;H.teams=teams;if(!teams.includes(H.k))H.k=teams[0];
  frame();updStart();banner();teams.forEach(subTeam);hcStart();renderAll();
  FB.auth.onAuthStateChanged(x=>{if(!x)location.reload()})}
window.addEventListener('DOMContentLoaded',start);
