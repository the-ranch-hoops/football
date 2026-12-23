/* ===== Coaches' Hub: Game day =====
   1. Who's here (from RSVPs; tap to change)
   2. Sit grid, by the P2P substitution rules (6 a side): 6 players = nobody sits; 7 = one sits each quarter;
      8 = two sit each quarter (everyone once); 9 = Q1 is the All Play Quarter (3 OFF, 3 DEF, 3 BOTH), three sit in Q2–Q4.
   3. Positions: offense X L C Q R Y, defense CB CB S DOG BOWSER BOWSER (or a write-in). Coaches give individual direction in plain notes
      (“Lucas never plays C”, “only Nico and Brody play Q”); the builder reads them from the game notes and open work-on notes.
   4. Sheets, previewed in place: P2P league lineup card, stat sheet, game plan, parent game-night card (picture with a field diagram → News).
   Before the Spring schedule is posted, a sample season (last fall's, from Feb 5) fills in so every piece can be tried.
   Stored in teams/<k>/hub/g_<gameId> (coach-only). */
const OFFP=['X','L','C','Q','R','Y'],DEFP=['CB1','CB2','S','DOG','BOWSER1','BOWSER2'],ALLP=['X','L','C','Q','R','Y','CB','S','DOG','BOWSER'];
// Defense the coach can pick in the rotation grid; anything else is a write-in label (d.dlab[q][id]) on the player's spot.
const DEFCH=['CB','S','DOG','BOWSER'];
// Defense colors: corners split yellow/orange, safety blue, Dog red, Bowser gray, and a wildcard (purple) for write-ins.
const DEFCOL={CB:'linear-gradient(135deg,#E1C501 0 50%,#FF7A00 50% 100%)',S:'#0273CF',DOG:'#E50101',BOWSER:'#4D4D4D',WILD:'#8E24AA'};
const DEFTXT={CB:'#111'};
// Offense boxes take the letter colors from the playbook diagrams.
const POSCOL={X:'#FF7A00',L:'#0273CF',C:'#4D4D4D',Q:'#E50101',R:'#00746B',Y:'#E1C501'};
// Games saved before the switch to CB / S: FS becomes S, SS and DEEP become the corners.
function gdMigPos(pos){const o={};Object.keys(pos||{}).forEach(q=>{const P=Object.assign({},pos[q]);[['FS','S'],['SS','CB1'],['DEEP','CB2']].forEach(([a,b])=>{if(a in P){if(!P[b])P[b]=P[a];delete P[a]}});o[q]=P});return o}
const SIDE=6,QS=[1,2,3,4];
const plab=s=>s.replace(/\d$/,'');
const SITL={O:'OFF',D:'DEF',B:'BOTH',S:'SIT'};
const GD={defTried:{},pop:null,pside:LS.get('gd.pside','O'),pform:'',pq:'',k:null,gid:null,doc:null,off:null,loaded:false,sheet:LS.get('gd.sheet','lineup'),rules:[]};

/* ---------- game doc ---------- */
function gdGames(k){return games(k).filter(g=>!g.cancelled)}
// Real games, or the sample season until the first real one is added (null while last season loads).
function gdList(k){const G=gdGames(k);return G.length?G:(typeof sampleGames==='function'?sampleGames(k):[])}
// The roster, or eight sample players so the builder and sheets can be tried before the roster is in.
function gdR(k){const R=roster(k);return R.length?R:Array.from({length:8},(_,i)=>({id:'sp'+(i+1),n:'Player '+(i+1),num:String(i+1),sample:true}))}
function gdPick(k){const G=gdList(k)||[],today=ymd(new Date());const saved=LS.get('gd.'+k,null);
  if(saved&&G.some(g=>g.id===saved))return saved;const nx=G.find(g=>g.date>=today);return nx?nx.id:(G.length?G[G.length-1].id:null)}
function gdSub(k,gid){if(GD.k===k&&GD.gid===gid)return;if(GD.off)GD.off();GD.k=k;GD.gid=gid;GD.doc=null;GD.loaded=false;GD.off=null;if(!gid)return;
  GD.off=FB.db.doc(`teams/${k}/hub/g_${gid}`).onSnapshot(s=>{GD.doc=s.exists?s.data():{};GD.loaded=true;if(H.view==='game'&&H.k===k)renderSoon()},e=>{GD.loaded=true;GD.doc={};if(e&&e.code==='permission-denied'){H.denied=true;banner()}renderSoon()})}
function gdSave(patch){const k=GD.k,gid=GD.gid;GD.doc=Object.assign({},GD.doc,patch,{at:Date.now(),by:H.me});renderSoon();
  return FB.db.doc(`teams/${k}/hub/g_${gid}`).set(GD.doc).catch(e=>alert('Didn’t save: '+(e.code||e.message)))}
function gdGame(){return (gdList(GD.k)||[]).find(g=>g.id===GD.gid)}
function rulesOf(k){return GD.rules||[]}

/* ---------- who's here ---------- */
function gdAbsent(k,g){const d=GD.doc||{};if(Array.isArray(d.absent))return d.absent;
  const M=rsvpMerged(k,'g_'+g.id);if(g.sample)return [];return gdR(k).filter(p=>{const x=rsvpFind(M,p.n);return x&&x.s==='n'}).map(p=>p.id)}
function present(k,g){const out=gdAbsent(k,g);return gdR(k).filter(p=>!out.includes(p.id))}

/* ---------- directions from notes ----------
   Sentences in the game notes and open work-on notes that name a player and a position:
   “Lucas never plays C” · “no QB for Weston” · “only Nico and Brody play Q” · “Corben always plays S”. */
const POSW={x:'X',l:'L',c:'C',center:'C',q:'Q',qb:'Q',quarterback:'Q',r:'R',y:'Y',cb:'CB',corner:'CB',corners:'CB',s:'S',safety:'S',fs:'S',ss:'S',deep:'S',dog:'DOG',bowser:'BOWSER',bowsers:'BOWSER'};
const reEsc=x=>String(x).replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
function noteRules(k){const R=gdR(k).filter(p=>!p.sample),d=GD.doc||{},src=[];
  if(d.gnote)src.push(['game notes',d.gnote]);
  if(typeof prNotes==='function')prNotes(k).filter(n=>!n.done).forEach(n=>src.push(['work-on note',n.text||'']));
  const fc={};R.forEach(p=>{const f=first(p.n).toLowerCase();fc[f]=(fc[f]||0)+1});
  const map={},list=[];
  src.forEach(([from,txt])=>String(txt).split(/[.;!?\n]+/).forEach(sen=>{let S=sen.trim();if(!S)return;
    const type=/\bonly\b/i.test(S)?'only':/\b(never|not|no|cannot)\b|n['’]t\b/i.test(S)?'never':/\balways\b/i.test(S)?'always':null;if(!type)return;
    const pl=[];let rest=S;
    R.forEach(p=>{const full=p.n.trim(),f=first(full);const re=[new RegExp('\\b'+reEsc(full)+'\\b','i')].concat(fc[f.toLowerCase()]===1?[new RegExp('\\b'+reEsc(f)+'\\b','i')]:[]);
      if(re.some(x=>x.test(rest))){pl.push(p.id);re.forEach(x=>rest=rest.replace(new RegExp(x.source,'gi'),' '))}});
    if(!pl.length)return;
    const ps=[];rest.replace(/[A-Za-z]+/g,w=>{const v=POSW[w.toLowerCase()];if(v&&!(w.length===1&&w!==w.toUpperCase())&&!ps.includes(v))ps.push(v);return w});
    if(!ps.length)return;
    ps.forEach(pos=>{const key=type+'|'+pos;map[key]=map[key]||{type,pos,players:[]};pl.forEach(id=>{if(!map[key].players.includes(id))map[key].players.push(id)})});
    list.push({from,text:S})}));
  return {rules:Object.values(map),list}}

/* ---------- position checks ---------- */
function canPlay(k,pid,slot,side){const pos=plab(slot);const sideP=(side==='O'?OFFP:DEFP).map(plab);
  for(const r of rulesOf(k)){const has=(r.players||[]).includes(pid);
    if(r.type==='only'&&r.pos===pos&&!has)return false;
    if(r.type==='never'&&r.pos===pos&&has)return false;
    if(r.type==='always'&&has&&sideP.includes(r.pos)&&r.pos!==pos)return false}
  return true}
function ruleText(k,r){const nm=id=>(gdR(k).find(p=>p.id===id)||{n:'(removed player)'}).n;const L=(r.players||[]).map(nm);
  return r.type==='only'?`Only ${L.join(', ')||'nobody'} can play ${r.pos}`:r.type==='never'?`${L.join(', ')} never play${L.length===1?'s':''} ${r.pos}`:`${L.join(', ')} always play${L.length===1?'s':''} ${r.pos} when on the field`}

/* ---------- auto-fill ---------- */
function rng(seed){let s=seed>>>0||1;return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296}}
function shuffle(a,r){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
// P2P substitution rules: how many sit in each quarter for N players here. Q1 is the All Play Quarter from 9 up.
// Only a 9-player team has the All Play Quarter (Q1: OFF only, DEF only, BOTH). Every other quarter, and every
// quarter with 8 or fewer (or 10+), a player is simply IN (both ways) or OUT.
function sitQuota(N){const o={};QS.forEach(q=>o[q]=N<=SIDE?0:(q===1&&allPlay(N))?0:N-SIDE);return o}
function allPlay(N){return N===9}
const cellLbl=(v,q,N)=>!v?'—':v==='S'?(q===1&&allPlay(N)?'SIT':'OUT'):(q===1&&allPlay(N))?SITL[v]:'IN';
function subRule(N){return N<SIDE?`Only ${N} here: you need ${SIDE} a side.`:N===SIDE?'6 players: everyone plays every quarter, no subs.'
  :N===7?'7 players: one sits each quarter (you pick the 4). If the other team has 8 or 9, their coach picks one of your 4 and you pick when.'
  :N===8?'8 players: two sit each quarter until everyone has sat one quarter.'
  :N===9?'9 players: Q1 is the All Play Quarter (3 OFF only, 3 DEF only, 3 BOTH); three sit in each of Q2–Q4, everyone once.'
  :`${N} players: ${N-SIDE} sit each quarter, everyone plays both ways. (The P2P rules stop at 9; check with the league.)`}
function autoSit(ids,r){const N=ids.length,sit={};ids.forEach(id=>sit[id]={});const cnt={},od={},sc={};ids.forEach(id=>{cnt[id]=0;od[id]=0;sc[id]=0});
  const quota=sitQuota(N),sitQ={1:[],2:[],3:[],4:[]};
  for(const q of shuffle(QS,r).sort((a,b)=>quota[b]-quota[a])){const pick=shuffle(ids,r).sort((a,b)=>sc[a]-sc[b]).slice(0,quota[q]);pick.forEach(id=>{sitQ[q].push(id);sc[id]++})}
  for(const q of QS){const play=ids.filter(id=>!sitQ[q].includes(id));sitQ[q].forEach(id=>sit[id][q]='S');
    const p=play.length,b=Math.max(0,Math.min(p,2*SIDE-p));
    const byCnt=shuffle(play,r).sort((a,c)=>cnt[a]-cnt[c]);const both=byCnt.slice(0,b),rest=byCnt.slice(b);
    rest.sort((a,c)=>od[c]-od[a]);const nO=Math.min(rest.length,Math.max(0,SIDE-b));const offs=rest.slice(0,nO),defs=rest.slice(nO);
    both.forEach(id=>{sit[id][q]='B';cnt[id]+=2});offs.forEach(id=>{sit[id][q]='O';cnt[id]++;od[id]--});defs.forEach(id=>{sit[id][q]='D';cnt[id]++;od[id]++})}
  return sit}
function onSide(sit,ids,q,side){return ids.filter(id=>{const v=(sit[id]||{})[q];return v==='B'||v===side})}
// Positions for one side of one quarter: keep what's set and still legal, fill the rest with the least-repeated legal player.
function fillSide(k,sit,ids,q,side,pos,hist,r,redo){const slots=side==='O'?OFFP:DEFP;const pl=onSide(sit,ids,q,side);const cur=Object.assign({},pos||{});
  slots.forEach(s=>{if(redo||!pl.includes(cur[s])||!canPlay(k,cur[s],s,side))delete cur[s]});
  const used=new Set(slots.map(s=>cur[s]).filter(Boolean));const open=slots.filter(s=>!cur[s]);const free=pl.filter(id=>!used.has(id));
  let best=null,bestC=1e9;const noise={};free.forEach(id=>open.forEach(s=>noise[id+s]=r()*0.5));
  const cost=(id,s)=>(hist[id]&&hist[id][plab(s)]||0)*3+noise[id+s];
  const order=open.slice().sort((a,c)=>free.filter(id=>canPlay(k,id,a,side)).length-free.filter(id=>canPlay(k,id,c,side)).length);
  let steps=0;
  (function dfs(i,acc,c,taken){if(++steps>20000||c>=bestC)return;if(i===order.length){best=Object.assign({},acc);bestC=c;return}
    const s=order[i];let any=false;
    for(const id of free){if(taken.has(id)||!canPlay(k,id,s,side))continue;any=true;taken.add(id);acc[s]=id;dfs(i+1,acc,c+cost(id,s),taken);taken.delete(id);delete acc[s]}
    if(!any||free.length<order.length){dfs(i+1,acc,c+50,taken)}})(0,{},0,new Set());
  return Object.assign(cur,best||{})}
function histOf(pos,upto){const h={};for(const q of QS){if(q>=upto)break;Object.entries((pos||{})[q]||{}).forEach(([s,id])=>{if(!id)return;h[id]=h[id]||{};h[id][plab(s)]=(h[id][plab(s)]||0)+1})}return h}
function fillAll(k,sit,ids,pos,r,redo){const out={};for(const q of QS){const h=histOf(out,q);const cur=(pos||{})[q]||{};
  const o=fillSide(k,sit,ids,q,'O',cur,h,r,redo),d=fillSide(k,sit,ids,q,'D',cur,h,r,redo);out[q]=Object.assign({},o,d)}return out}
function autoAll(k,ids){let best=null;
  for(let t=0;t<40;t++){const r=rng(Date.now()+t*7919);const sit=autoSit(ids,r);const pos=fillAll(k,sit,ids,{},r,true);const p=problems(k,ids,sit,pos);const sc=p.hard.length*100+p.soft.length;
    if(!best||sc<best.sc)best={sit,pos,sc};if(!sc)break}
  return best}

/* ---------- checks ---------- */
function problems(k,ids,sit,pos){const hard=[],soft=[],nm=id=>(gdR(k).find(p=>p.id===id)||{n:'?'}).n,N=ids.length;
  if(N<SIDE)hard.push(`Only ${N} players here: you need ${SIDE} a side.`);
  for(const q of QS){const o=onSide(sit,ids,q,'O').length,d=onSide(sit,ids,q,'D').length;
    if(o!==SIDE&&N>=SIDE)hard.push(`Q${q}: ${o} on offense (need ${SIDE}).`);if(d!==SIDE&&N>=SIDE)hard.push(`Q${q}: ${d} on defense (need ${SIDE}).`)}
  const quota=sitQuota(N),total=QS.reduce((a,q)=>a+quota[q],0),lo=Math.floor(total/Math.max(1,N)),hi=Math.ceil(total/Math.max(1,N));
  ids.forEach(id=>{const s=sit[id]||{};const n=QS.filter(q=>s[q]==='S').length;
    if(allPlay(N)&&N<=2*SIDE&&s[1]==='S')soft.push(`${nm(id)} sits Q1, the All Play Quarter.`);
    if(n>hi)soft.push(`${nm(id)} sits ${n} quarters.`);else if(n<lo)soft.push(`${nm(id)} doesn’t sit a quarter.`)});
  if(allPlay(N)&&N<=2*SIDE){const v=ids.map(id=>(sit[id]||{})[1]);const b=v.filter(x=>x==='B').length,o=v.filter(x=>x==='O').length,d=v.filter(x=>x==='D').length;
    if(b!==2*SIDE-N||o!==N-SIDE||d!==N-SIDE)soft.push(`Q1 All Play Quarter should be ${N-SIDE} OFF only, ${N-SIDE} DEF only, ${2*SIDE-N} BOTH.`)}
  for(const q of QS){const P=(pos||{})[q]||{};
    [['O',OFFP],['D',DEFP]].forEach(([side,slots])=>{const pl=onSide(sit,ids,q,side);
      slots.forEach(s=>{const id=P[s];if(!id){if(pl.length>=SIDE)hard.push(`Q${q}: nobody at ${plab(s)}.`);return}
        if(!pl.includes(id))hard.push(`Q${q}: ${nm(id)} is at ${plab(s)} but isn’t on ${side==='O'?'offense':'defense'}.`);
        else if(!canPlay(k,id,s,side))hard.push(`Q${q}: ${nm(id)} at ${plab(s)} goes against your notes.`)});
      const seen={};slots.forEach(s=>{const id=P[s];if(id){if(seen[id])hard.push(`Q${q}: ${nm(id)} is in two spots.`);seen[id]=1}});
      pl.filter(id=>!slots.some(s=>P[s]===id)).forEach(id=>{if(pl.length<=SIDE)soft.push(`Q${q}: ${nm(id)} is on ${side==='O'?'offense':'defense'} without a position.`)})})}
  return {hard,soft}}

/* ---------- render ---------- */
const SHEETS=[['lineup','P2P lineup card'],['stats','Stat sheet'],['plan','Game plan'],['parent','Parent card']];
RENDER.game=function(){const k=H.k,t=T();if(typeof prSub==='function')prSub(k);if(typeof pbSub==='function')pbSub(k);
  const real=gdGames(k),G=gdList(k);
  if(G===null){$('main').innerHTML='<div class="panel">Loading last season for the sample schedule…</div>';return}
  if(!G.length){$('main').innerHTML=`<div class="panel"><h2>Game day</h2><p>No games on the schedule yet. Add them on the <b>Schedule</b> tab and they show up here.</p></div>`;return}
  const sample=!real.length;const gid=GD.k===k&&G.some(g=>g.id===GD.gid)?GD.gid:gdPick(k);gdSub(k,gid);
  if(!GD.loaded){$('main').innerHTML='<div class="panel">Loading game…</div>';return}
  const g=gdGame(),R=gdR(k),sampleR=!roster(k).length,ids=present(k,g).map(p=>p.id),out=gdAbsent(k,g),d=GD.doc||{};
  const NR=noteRules(k);GD.rules=NR.rules;
  const sit=d.sit||{},pos=gdMigPos(d.pos||{}),dlab=d.dlab||{},P=problems(k,ids,sit,pos),nm=id=>(R.find(p=>p.id===id)||{n:'?'}).n,num=id=>(R.find(p=>p.id===id)||{}).num||'';
  const M=sample?{}:rsvpMerged(k,'g_'+g.id);const has=Object.keys(sit).some(id=>ids.includes(id));
  const DEFL=(H.rules[k]||{}).lineup||null;
  if(!has&&DEFL&&!d.nodef&&!GD.defTried[g.id]){GD.defTried[g.id]=1;gdSave(gdFromDefault(k,DEFL,ids));return}
  const N=ids.length,hiS=Math.ceil(QS.reduce((a,q)=>a+sitQuota(N)[q],0)/Math.max(1,N));
  const badCell=(id,q)=>{const s=sit[id]||{};const n=QS.filter(x=>s[x]==='S').length;return s[q]==='S'&&((q===1&&allPlay(N)&&N<=2*SIDE)||n>hiS)};
  const offOf=(id,q)=>OFFP.find(s=>(pos[q]||{})[s]===id)||'',defOf=(id,q)=>DEFP.find(s=>(pos[q]||{})[s]===id)||'';
  const posOf=(id,q)=>{const o=offOf(id,q),df=defOf(id,q);const dl=df?(((dlab[q]||{})[id])||plab(df)):'';return [o,dl].filter(Boolean).join(' · ')};
  const arr=+((H.tinfo[k]||{}).arrive||0),ab=g.time&&arr?t12(addMin(g.time,-arr)):'';const plan=d.plan||{};
  const PB=typeof pbPlays==='function'?pbPlays(k).filter(p=>p.side==='O'||p.side==='D'):[];const chosen=d.plays||[];
  const sheet=SHEETS.some(x=>x[0]===GD.sheet)?GD.sheet:'lineup';
  $('main').innerHTML=`<div class="g2">
   <div class="panel"><h2>Game <span class="r">${esc(t.short)} ${esc(t.grade)} · 6 a side · four quarters</span></h2>
    ${sample?`<div class="sampleban"><b>Sample game.</b> No Spring games yet, so Game day uses ${esc(sampleNote(k))}, moved to Fridays from ${esc(fmtD(SAMPLE_START))}. Everything works for real; nothing goes to parents. Add the Spring games on the <b>Schedule</b> tab when the league posts them.</div>`:''}
    ${sampleR?'<div class="sampleban">No roster yet, so eight sample players fill in. Add players on the <b>Roster</b> tab.</div>':''}
    <div class="fields"><div class="f w4"><label for="gdSel">Game</label><select id="gdSel">${G.map(x=>`<option value="${esc(x.id)}" ${x.id===gid?'selected':''}>${esc(fmtD(x.date))} · ${x.ha==='AWAY'?'@':'vs'} ${esc(x.opp||'TBD')}${x.sample?' (sample)':''}</option>`).join('')}</select></div></div>
    <div class="gfacts"><div><span>Date</span><b>${esc(longD(g.date))}</b></div><div><span>Starts</span><b>${g.time?esc(t12(g.time)):'TBD'}</b></div><div><span>Arrive by</span><b>${esc(ab||'—')}</b></div><div><span>Field</span><b>${esc(g.field||'TBD')}</b></div>
     <div class="w2"><span>Opponent</span><b>${g.ha==='AWAY'?'@':'vs'} ${P2P_LOGO_IMG(g.opp,{grade:t.grade})}${esc(g.opp||'TBD')}</b></div><div class="w2"><span>Bracket line</span><b>${g.ha==='AWAY'?'Bottom · away':'Top · home'}</b>${g.fall?`<div class="small">Last fall: ${esc(g.fall)}</div>`:''}</div></div>
    ${sample?'':'<div class="btnrow"><button class="btn ghost sm" id="gdEdit">Edit this game on the Schedule tab</button></div>'}</div>
   <div class="panel"><h2>Coach’s notes for this game <span class="r">print on the game plan</span></h2>
    <textarea class="big" id="gdNote" rows="4" placeholder="Matchups, what they ran last week… Directions work too: “Brody never plays C”, “only Nico and Lucas play Q”, “Weston always plays S”.">${esc(d.gnote||'')}</textarea>
    <div class="fields" style="margin-top:8px"><div class="f w2"><label for="gpOpp">About the opponent</label><textarea id="gpOpp" rows="2" placeholder="Fast QB who throws right; zone on 4th down…">${esc(plan.opp||'')}</textarea></div>
     <div class="f w2"><label for="gpKeys">Three keys</label><textarea id="gpKeys" rows="2" placeholder="One per line">${esc(plan.keys||'')}</textarea></div></div>
    <div class="btnrow"><button class="btn sm" id="gdNSave">Save notes</button><span class="small" id="gdNM"></span></div>
    <h2 style="margin-top:14px">Plays to run <span class="r">${chosen.length?chosen.length+' picked · ':''}diagrams print on the game plan</span></h2>
    ${PB.length?gdPlaysPicker(PB,chosen)
      :'<p class="small">No plays in the Playbook yet. Import or draw them on the <b>Playbook</b> tab.</p>'}</div></div>
   ${typeof scPanel==='function'?scPanel(k,g):''}
   <div class="panel"><h2>Who’s here <span class="r">${ids.length} of ${R.length}</span></h2>
    <div class="att">${R.map(p=>{const x=rsvpFind(M,p.n);return `<button class="${out.includes(p.id)?'out':''}" data-att="${esc(p.id)}">${p.num?'#'+esc(p.num)+' ':''}${esc(p.n)}${x?`<span class="r">${x.s==='y'?'✔':x.s==='m'?'?':'✕'}</span>`:''}</button>`}).join('')}</div>
    <p class="small">${sample?'Tap a name to mark them out or back in.':Array.isArray(d.absent)?'Tap a name to mark them out or back in.':'Started from parents’ RSVPs (✕ = can’t go). Tap a name to change.'}</p></div>
   <div class="panel"><h2>Rotation <span class="r">P2P substitution rules · ${N} here</span></h2>
    <div class="rotb"><div><b>Rotation builder</b> <span class="small">— every quarter follows the P2P sub rules and your notes</span></div>
     <div class="btnrow"><button class="btn dk sm" id="gdAuto">⭐ ${has?'Rebuild rotation':'Build rotation'}</button><button class="btn dk sm" id="gdShuf" ${has?'':'disabled'}>🎲 Shuffle</button><button class="btn ghost sm" id="gdFill" ${has?'':'disabled'}>Fill empty spots</button><button class="btn ghost sm" id="gdClr" ${has?'':'disabled'}>Clear</button></div>
     <div class="btnrow gddef"><button class="btn ghost sm" id="gdDefSave" ${has?'':'disabled'}>📌 Set as our default lineup</button>${DEFL?`<button class="btn ghost sm" id="gdDefUse">↺ Start over from the default</button><span class="small">${d.fromDef?'This game started from your default lineup. ':''}Default saved ${esc(fmtD(DEFL.at||''))}${DEFL.n?' · '+DEFL.n+' players':''}.</span>`:'<span class="small">Like this lineup? Set it as the default and every new game starts from it.</span>'}</div>
     <div class="small">${esc(subRule(N))}</div>
     ${NR.list.length?`<div class="small gdnr"><b>Following your notes:</b> ${NR.rules.map(r=>esc(ruleText(k,r))).join(' · ')}</div>`:'<div class="small gdnr">Individual direction goes in the notes: write “Brody never plays C” in the game notes or a work-on note and the builder follows it.</div>'}</div>
    ${N?`<div class="scroll"><table class="grid rotg"><thead><tr><th></th>${QS.map(q=>`<th>Q${q}${q===1&&allPlay(N)?'<div class="small">All play</div>':''}</th>`).join('')}<th>Sits</th></tr></thead><tbody>
     ${ids.map(id=>`<tr><td class="nm">${num(id)?`<i>#${esc(num(id))}</i> `:''}${esc(nm(id))}</td>${QS.map(q=>{const v=(sit[id]||{})[q];const ps=v&&v!=='S'?posOf(id,q):'';const o=v&&v!=='S'&&v!=='D'?offOf(id,q):'';const ap=q===1&&allPlay(N)&&v;const st=o?`background:${POSCOL[o]};color:${o==='Y'?'#111':'#fff'}`:'';
       return `<td><button class="cell ${v||''} ${o?'pc':''} ${badCell(id,q)?'bad':''} ${GD.pop&&GD.pop.id===id&&GD.pop.q===q?'sel':''}" style="${st}" data-sit="${esc(id)}" data-q="${q}" aria-label="${esc(nm(id))} quarter ${q}">${ps?(()=>{const [x,y]=ps.includes(' · ')?ps.split(' · '):(OFFP.includes(ps)?[ps,'']:['',ps]);return `<b>${esc(x||'—')}</b><small class="dp">${esc(y||'—')}</small>`})():cellLbl(v,q,N)}${ap&&v!=='S'?`<small>${esc(cellLbl(v,q,N))}</small>`:''}</button></td>`}).join('')}<td class="sc">${QS.filter(q=>(sit[id]||{})[q]==='S').length}</td></tr>`).join('')}</tbody>
     <tfoot><tr><td>Offense</td>${QS.map(q=>{const n=onSide(sit,ids,q,'O').length;return `<td class="${n!==SIDE?'badc':''}">${n}/${SIDE}</td>`}).join('')}<td></td></tr><tr><td>Defense</td>${QS.map(q=>{const n=onSide(sit,ids,q,'D').length;return `<td class="${n!==SIDE?'badc':''}">${n}/${SIDE}</td>`}).join('')}<td></td></tr></tfoot></table></div>
     <div class="legend"><span>Offense: ${OFFP.map(x=>`<i style="background:${POSCOL[x]}"></i>${x}`).join(' ')}</span><span><i style="background:var(--both)"></i>IN, no spot yet</span>${allPlay(N)?'<span><i style="background:var(--def)"></i>Q1 DEF only</span>':''}<span><i style="background:var(--sit)"></i>OUT</span><span>Tap a box to pick positions or sit a player.</span></div>`:'<p class="small">Nobody marked here.</p>'}
    ${has?`<details class="gdpos" ${LS.get('gd.posOpen',false)?'open':''}><summary>Offense by quarter <span class="small">(pick who plays where)</span></summary><div class="g2">
     ${[['O',OFFP,'Offense']].map(([side,slots,lab])=>`<div><div class="side ${side==='O'?'o':'d'}">${lab} <span class="small">(defense spots are picked by tapping a box above)</span></div><div class="scroll"><table class="pos"><thead><tr><th></th>${QS.map(q=>`<th>Q${q}</th>`).join('')}</tr></thead><tbody>
       ${slots.map(s=>`<tr><td class="ph">${plab(s)}</td>${QS.map(q=>{const pl=onSide(sit,ids,q,side),v=((pos[q]||{})[s])||'';const bad=v&&(!pl.includes(v)||!canPlay(k,v,s,side));
         return `<td><select data-pos="${s}" data-q="${q}" data-side="${side}" class="${bad?'bad':''} ${v?'':'empty'}" aria-label="Q${q} ${plab(s)}"><option value="">—</option>${pl.map(id=>`<option value="${esc(id)}" ${id===v?'selected':''}>${esc(first(nm(id)))}${canPlay(k,id,s,side)?'':' ⚠'}</option>`).join('')}</select></td>`}).join('')}</tr>`).join('')}</tbody></table></div></div>`).join('')}</div></details>
     ${P.hard.length||P.soft.length?`<div class="viol"><b>Rule check:</b><br>${P.hard.map(x=>'⚠ '+esc(x)).concat(P.soft.map(x=>'• '+esc(x))).join('<br>')}</div>`:'<div class="viol ok">✔ 6 a side every quarter, sits follow the P2P sub rules, every position filled, your notes followed.</div>'}`:''}</div>
   <div class="panel"><h2>Game-day sheets <span class="r">${sample?'sample game':esc(fmtD(g.date))+' · '+(g.ha==='AWAY'?'@':'vs')+' '+esc(g.opp||'TBD')}</span></h2>
    <div class="pvtabs">${SHEETS.map(([v,l])=>`<button data-sh="${v}" class="${v===sheet?'on':''}">${esc(l)}</button>`).join('')}</div>
    <p class="small">${({lineup:'The league’s Line Up Card, filled in from the rotation: last names, numbers, X for quarters sat, O / D / AP in the All Play Quarter. Four to a page; hand one to the ref.',stats:'For a parent or assistant on the sideline: quarters played from the rotation, then tally touchdowns, extra points, catches, flag pulls, interceptions and sacks.',plan:'For the coaches: positions by quarter, who sits, your keys and notes, and diagrams of the plays you picked.',parent:'The game-night picture for families: opponent, start and be-there time, and the Birdsall map with your field lit up and both sidelines marked (home takes the outside sideline). The message goes in the black box over the next game. Post it to News (alerts parents) or share it.'})[sheet]}</p>
    ${sheet==='parent'?`<div class="f" style="margin:6px 0 8px"><label for="gpPar">Message on the card (optional)</label><input id="gpPar" value="${esc(d.pnote||'')}" placeholder="Win and we’re in the semifinal"></div>`:''}
    <div class="stage" id="gdStage"><div id="gdScale"><iframe id="gdPrev" title="Sheet preview" scrolling="no"></iframe></div></div>
    <div class="btnrow">${sheet==='parent'?`<button class="btn" id="gdPost" ${sample?'disabled':''}>📣 Post to News + alert</button><button class="btn ghost" id="gdShare">⬇ Save / share picture</button>`:`<button class="btn" id="gdPrint">🖨 Print this sheet</button>`}<button class="btn ghost" id="gdPrintAll">🖨 Print all four</button><span class="small" id="gdShM">${sheet==='parent'&&sample?'Posting is off for the sample game.':''}</span></div></div>`;
  gdPreview(k,g,ids,sit,pos,d,sheet);
  const on=(sel,f)=>document.querySelectorAll(sel).forEach(b=>b.onclick=()=>f(b));
  $('gdSel').onchange=e=>{LS.set('gd.'+k,e.target.value);gdSub(k,e.target.value);renderAll()};
  if($('gdEdit'))$('gdEdit').onclick=()=>{GEDIT=g.id;H.view='sched';LS.set('view','sched');renderAll()};
  on('[data-att]',b=>{const id=b.dataset.att;const a=gdAbsent(k,g).slice();const i=a.indexOf(id);if(i>=0)a.splice(i,1);else a.push(id);
    const s=Object.assign({},sit);const p2=JSON.parse(JSON.stringify(pos));if(i<0){delete s[id];QS.forEach(q=>Object.keys(p2[q]||{}).forEach(x=>{if(p2[q][x]===id)delete p2[q][x]}))}
    gdSave({absent:a,sit:s,pos:p2})});
  const build=()=>{const b=autoAll(k,ids);GD.pop=null;gdSave({sit:b.sit,pos:b.pos,dlab:{},fromDef:false,absent:gdAbsent(k,g)})};
  $('gdDefSave').onclick=async()=>{if(DEFL&&!sure($('gdDefSave')))return;const keep=x=>JSON.parse(JSON.stringify(x||{}));
    await saveHub(k,'rules',Object.assign({},H.rules[k]||{},{lineup:{sit:keep(sit),pos:keep(pos),dlab:keep(dlab),n:ids.length,at:ymd(new Date())}}));toast('Saved. New games start from this lineup.')};
  if($('gdDefUse'))$('gdDefUse').onclick=()=>{if(has&&!sure($('gdDefUse')))return;GD.pop=null;gdSave(gdFromDefault(k,DEFL,ids))};
  $('gdAuto').onclick=()=>{if(has&&!sure($('gdAuto')))return;build()};
  $('gdShuf').onclick=build;
  $('gdClr').onclick=()=>{if(!sure($('gdClr')))return;GD.pop=null;gdSave({sit:{},pos:{},dlab:{},nodef:true,fromDef:false})};
  $('gdFill').onclick=()=>gdSave({pos:fillAll(k,sit,ids,pos,rng(Date.now()),false)});
  on('[data-sit]',b=>{const id=b.dataset.sit,q=+b.dataset.q;GD.pop=GD.pop&&GD.pop.id===id&&GD.pop.q===q?null:{id,q};document.querySelectorAll('.cell.sel').forEach(c=>c.classList.remove('sel'));if(GD.pop)b.classList.add('sel');gdPop(k,g,ids,sit,pos,dlab,nm)});
  gdPop(k,g,ids,sit,pos,dlab,nm);
  document.querySelectorAll('[data-pos]').forEach(sel=>sel.onchange=()=>{const s=sel.dataset.pos,q=+sel.dataset.q,v=sel.value;const p2=JSON.parse(JSON.stringify(pos));p2[q]=p2[q]||{};
    const was=p2[q][s];const other=Object.keys(p2[q]).find(x=>x!==s&&p2[q][x]===v&&(OFFP.includes(x)===OFFP.includes(s)));if(other){if(was)p2[q][other]=was;else delete p2[q][other]}
    if(v)p2[q][s]=v;else delete p2[q][s];gdSave({pos:p2})});
  const dp=document.querySelector('.gdpos');if(dp)dp.ontoggle=()=>LS.set('gd.posOpen',dp.open);
  if(typeof scWire==='function')scWire();
  $('gdNSave').onclick=async()=>{await gdSave({gnote:$('gdNote').value,plan:Object.assign({},plan,{opp:$('gpOpp').value,keys:$('gpKeys').value})});$('gdNM').textContent=' Saved'};
  on('[data-gps]',b=>{GD.pside=b.dataset.gps;LS.set('gd.pside',GD.pside);GD.pform='';renderAll()});
  if($('gdPF')){$('gdPF').onchange=()=>{GD.pform=$('gdPF').value;gdPlaysFilter()};$('gdPQ').oninput=()=>{GD.pq=$('gdPQ').value;gdPlaysFilter()};gdPlaysFilter()}
  on('[data-gpl]',b=>{const id=b.dataset.gpl;const L=(d.plays||[]).slice();const i=L.indexOf(id);if(i>=0)L.splice(i,1);else L.push(id);gdSave({plays:L})});
  on('[data-sh]',b=>{GD.sheet=b.dataset.sh;LS.set('gd.sheet',GD.sheet);renderAll()});
  if($('gpPar'))$('gpPar').onchange=()=>gdSave({pnote:$('gpPar').value});
  $('gdPrintAll').onclick=()=>gdPrintAll(k,g,ids,sit,pos,d);
  if($('gdPrint'))$('gdPrint').onclick=()=>{const S=gdSheet(k,g,ids,sit,pos,d,sheet);printPage(S.title,S.css,S.body)};
  if($('gdShare'))$('gdShare').onclick=()=>pcShare(k,g,($('gpPar')||{}).value||d.pnote||'',$('gdShM'));
  if($('gdPost'))$('gdPost').onclick=()=>pcPost(k,g,($('gpPar')||{}).value||d.pnote||'',$('gdPost'),$('gdShM'))};
function gdSheet(k,g,ids,sit,pos,d,sheet){return sheet==='stats'?statSheet(k,g,ids,sit):sheet==='plan'?planSheet(k,g,ids,sit,pos,d):lineupSheet(k,g,ids,sit)}
// The sheet drawn on a paper-sized page inside the panel, scaled to fit.
function gdPreview(k,g,ids,sit,pos,d,sheet){const fr=$('gdPrev'),st=$('gdStage');if(!fr||!st)return;
  const fonts='<link href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700;800&family=Saira+Extra+Condensed:wght@900&display=swap" rel="stylesheet">';
  let W,html;
  if(sheet==='parent'){W=1080;html=`<!doctype html><html><head><meta charset="utf-8">${typeof SH_FONTS!=='undefined'?SH_FONTS:fonts}<style>body{margin:0}${PCCSS}</style></head><body>${parentCardHtml(k,g,d.pnote||'')}</body></html>`}
  else{const S=gdSheet(k,g,ids,sit,pos,d,sheet);W=S.w;const pad=S.w>900?'.35in':'.3in';
    html=`<!doctype html><html><head><meta charset="utf-8">${typeof SH_FONTS!=='undefined'?SH_FONTS:''}<style>body{margin:0;background:#fff;font-family:Arial,Helvetica,sans-serif;color:#111}.pgw{padding:${pad};box-sizing:border-box;width:${W}px;min-height:${Math.round(W*(S.w>900?8.5/11:11/8.5))}px}${S.css}${self.LOGO_OL_LIGHT||''}</style></head><body><div class="pgw">${S.body}</div></body></html>`}
  const avail=Math.max(240,st.clientWidth-32);const sc=Math.min(sheet==='parent'?.42:1,avail/W);
  fr.style.width=W+'px';fr.style.transform=`scale(${sc})`;fr.style.transformOrigin='top left';
  fr.onload=()=>{const h=Math.max(fr.contentDocument.documentElement.scrollHeight,200);fr.style.height=h+'px';const z=$('gdScale');z.style.width=W*sc+'px';z.style.height=h*sc+'px'};
  fr.srcdoc=html}


/* ---------- printouts ---------- */
/* Print all four: lineup cards, stat sheet, game plan (with scouting) and the parent card in one print job.
   Each sheet's CSS is scoped to its own wrapper so the sheets' class names don't collide. */
function shScope(css,sc){let out='',i=0;const n=css.length;
  while(i<n){const ob=css.indexOf('{',i);if(ob<0)break;const head=css.slice(i,ob).trim();let d=1,j=ob+1;while(j<n&&d){if(css[j]==='{')d++;else if(css[j]==='}')d--;j++}
    const inner=css.slice(ob+1,j-1);
    if(/^@page/.test(head)){}
    else if(/^@media/.test(head))out+=`${head}{${shScope(inner,sc)}}`;
    else if(/^@/.test(head))out+=`${head}{${inner}}`;
    else out+=head.split(',').map(x=>{x=x.trim();return /^(html|body)$/.test(x)?'.'+sc:/^(html|body)\b/.test(x)?'.'+sc+x.replace(/^(html|body)/,''):'.'+sc+' '+x}).join(',')+`{${inner}}`;
    i=j}
  return out}
function gdPrintAll(k,g,ids,sit,pos,d){
  const parts=['lineup','stats','plan'].map(v=>{const S=gdSheet(k,g,ids,sit,pos,d,v);return {v,css:S.css,body:S.body}});
  parts.push({v:'parent',css:PCCSS,body:`<div class="pcw"><div style="zoom:.5;width:1080px">${parentCardHtml(k,g,d.pnote||'')}</div></div>`});
  /* browsers print one page size per job, so the set prints portrait; the stat sheet fits a portrait page */
  const css='@page{size:letter;margin:.3in}'+parts.map(p=>`.sc-${p.v}{break-after:page}${shScope(p.css,'sc-'+p.v)}`).join('\n')+'.sc-parent .pcw{display:flex;justify-content:center}.sc-parent{break-after:auto}';
  const t=TEAMS[k];printPage(`Game day ${t.short} ${t.grade} ${g.date} vs ${g.opp||''}`,css,parts.map(p=>`<div class="sc-${p.v}">${p.body}</div>`).join(''))}

// Add a play from the team's Playbook to the game plan.
/* The default lineup (teams/<k>/hub/rules → lineup): sits, positions and defense labels by player.
   A new game starts from it. Players who aren't here drop out and the empty spots are filled the usual way;
   the rule check below the grid says if the sits need a tweak. */
function gdFromDefault(k,L,ids){const cp=x=>JSON.parse(JSON.stringify(x||{}));const sit={},pos={},dl={};
  ids.forEach(id=>{if((L.sit||{})[id])sit[id]=cp(L.sit[id])});
  QS.forEach(q=>{pos[q]={};Object.entries((L.pos||{})[q]||{}).forEach(([sl,id])=>{if(ids.includes(id)&&sit[id])pos[q][sl]=id});
    dl[q]={};Object.entries((L.dlab||{})[q]||{}).forEach(([id,v])=>{if(ids.includes(id))dl[q][id]=v})});
  // anyone new to the team gets a fresh line: in every quarter, then the fill sorts out positions
  ids.forEach(id=>{if(!sit[id]){sit[id]={};QS.forEach(q=>sit[id][q]=q===1&&allPlay(ids.length)?'B':'B')}});
  const full=fillAll(k,sit,ids,pos,rng(Date.now()),false);
  return {sit,pos:full,dlab:dl,fromDef:true,nodef:false}}
/* Tap a rotation box: a small card to sit the player or pick positions.
   Offense letters swap with whoever had them; defense picks CB, S, DOG or BOWSER (or a write-in) for that quarter. */
function gdPop(k,g,ids,sit,pos,dlab,nm){const old=document.getElementById('gdPop');if(old)old.remove();const P=GD.pop;if(!P)return;
  const cell=document.querySelector(`[data-sit="${CSS.escape(P.id)}"][data-q="${P.q}"]`);if(!cell){GD.pop=null;return}
  const N=ids.length,q=P.q,id=P.id,v=(sit[id]||{})[q]||'',Pq=pos[q]||{};const ap=q===1&&allPlay(N);
  const st=ap?[['O','OFF only'],['D','DEF only'],['B','BOTH']]:[['B','IN'],['S','OUT']];
  const o=OFFP.find(s=>Pq[s]===id),df=DEFP.find(s=>Pq[s]===id);const dcur=df?(((dlab[q]||{})[id])||plab(df)):'';const wl=dcur&&!DEFCH.includes(dcur)?dcur:'';
  const dlOf=x=>{const s2=DEFP.find(z=>Pq[z]===x);return s2?(((dlab[q]||{})[x])||plab(s2)):''};
  const onO=v==='O'||v==='B',onD=v==='D'||v==='B';
  const el=document.createElement('div');el.id='gdPop';el.className='gdpop';
  el.innerHTML=`<div class="gph"><b>${esc(nm(id))}</b> · Q${q}<button class="x" id="gpX" aria-label="Close">✕</button></div>
   <div class="gpr">${st.map(([c,l])=>`<button data-pst="${c}" class="${v===c?'on':''}">${l}</button>`).join('')}</div>
   ${onO?`<div class="gpl">Offense</div><div class="gpr">${OFFP.map(x=>{const h=Pq[x]&&Pq[x]!==id?first(nm(Pq[x])):'';return `<button data-pof="${x}" class="pl ${o===x?'on':''}" style="--pc:${POSCOL[x]};--pt:${x==='Y'?'#111':'#fff'}" title="${h?esc(h)+' has it; tap to swap':''}">${x}${h?`<small>${esc(h)}</small>`:''}</button>`}).join('')}</div>`:''}
   ${onD?`<div class="gpl">Defense</div><div class="gpr">${DEFCH.map(x=>{const on=dcur===x;const h=DEFP.map(s=>Pq[s]).filter(z=>z&&z!==id&&dlOf(z)===x).map(z=>first(nm(z)));return `<button data-pdf="${x}" class="pl ${on?'on':''}" style="--pc:${DEFCOL[x]};--pt:${DEFTXT[x]||'#fff'}">${x}${h.length?`<small>${esc(h.join(', '))}</small>`:''}</button>`}).join('')}</div>
    <div class="gpr gpw"><input id="gpWr" placeholder="Write in (Robber, Spy…)" value="${esc(wl)}" maxlength="14" aria-label="Write-in defense position"><button id="gpWrB" class="pl ${wl?'on':''}" style="--pc:${DEFCOL.WILD};--pt:#fff">${wl?'Saved':'Use'}</button></div>`:''}`;
  document.body.appendChild(el);
  const r=cell.getBoundingClientRect(),w=Math.min(330,innerWidth-16);el.style.width=w+'px';
  let left=r.left+r.width/2-w/2+scrollX;left=Math.max(scrollX+8,Math.min(left,scrollX+innerWidth-w-8));
  let top=r.bottom+6+scrollY;if(r.bottom+el.offsetHeight+12>innerHeight&&r.top-el.offsetHeight-6>0)top=r.top-el.offsetHeight-6+scrollY;
  el.style.left=left+'px';el.style.top=top+'px';
  const cp=x=>JSON.parse(JSON.stringify(x));
  el.querySelector('#gpX').onclick=()=>{GD.pop=null;el.remove();document.querySelectorAll('.cell.sel').forEach(c=>c.classList.remove('sel'))};
  el.querySelectorAll('[data-pst]').forEach(b=>b.onclick=()=>{const nx=b.dataset.pst;if(nx===v)return;const s=cp(sit);s[id]=s[id]||{};s[id][q]=nx;
    const p2=cp(pos);const r2=rng(Date.now());const keep=Object.assign({},p2[q]||{});
    Object.keys(keep).forEach(x=>{if(keep[x]===id&&((OFFP.includes(x)&&!(nx==='O'||nx==='B'))||(DEFP.includes(x)&&!(nx==='D'||nx==='B'))))delete keep[x]});
    p2[q]=Object.assign({},fillSide(k,s,ids,q,'O',keep,histOf(p2,q),r2,false),fillSide(k,s,ids,q,'D',keep,histOf(p2,q),r2,false));
    const dl=cp(dlab);if(!(nx==='D'||nx==='B')&&dl[q])delete dl[q][id];if(nx==='S')GD.pop=null;gdSave({sit:s,pos:p2,dlab:dl,absent:gdAbsent(k,g)})});
  const put=(p2,slot,from)=>{const h=p2[q][slot];p2[q][slot]=id;if(from&&from!==slot){if(h)p2[q][from]=h;else delete p2[q][from]}};
  el.querySelectorAll('[data-pof]').forEach(b=>b.onclick=()=>{const p2=cp(pos);p2[q]=p2[q]||{};put(p2,b.dataset.pof,o);gdSave({pos:p2})});
  // Defense: as many players as you like can share a spot (all six at CB is fine); picking one never moves anyone else.
  el.querySelectorAll('[data-pdf]').forEach(b=>b.onclick=()=>{const x=b.dataset.pdf;const p2=cp(pos);p2[q]=p2[q]||{};const dl=cp(dlab);dl[q]=dl[q]||{};
    let sl=df;if(!sl){sl=DEFP.find(s=>!p2[q][s]);if(!sl)return;p2[q][sl]=id}
    if(plab(sl)===x)delete dl[q][id];else dl[q][id]=x;gdSave({pos:p2,dlab:dl})});
  const wr=el.querySelector('#gpWr');if(wr){const go=()=>{const t=wr.value.trim().toUpperCase();const dl=cp(dlab);dl[q]=dl[q]||{};const p2=cp(pos);p2[q]=p2[q]||{};
      if(t){dl[q][id]=t;if(!df){const f=DEFP.find(s=>!p2[q][s]);if(f)p2[q][f]=id}}else delete dl[q][id];gdSave({pos:p2,dlab:dl})};
    el.querySelector('#gpWrB').onclick=go;wr.onkeydown=e=>{if(e.key==='Enter')go()};wr.oninput=()=>{const b=el.querySelector('#gpWrB');b.textContent='Use';b.classList.remove('on')}}
}
document.addEventListener('click',e=>{const p=document.getElementById('gdPop');if(p&&!p.contains(e.target)&&!e.target.closest('[data-sit]')){p.remove();GD.pop=null;document.querySelectorAll('.cell.sel').forEach(c=>c.classList.remove('sel'))}});
// Plays to run: what's picked sits on top; the full list is a short scrolling box with Offense/Defense tabs,
// a formation filter and search, so a 200-play book doesn't turn into a long page.
function gdPlaysPicker(PB,chosen){const sd=GD.pside==='D'?'D':'O';const L=PB.filter(p=>p.side===sd);const forms=[...new Set(L.map(p=>pbForm(p.name)))].sort();
  const pk=PB.filter(p=>chosen.includes(p.id));
  return `<div class="gdpicked">${pk.length?['O','D'].map(x=>{const P=pk.filter(p=>p.side===x);return P.length?`<span class="small"><b>${x==='O'?'Offense':'Defense'}:</b></span>${P.map(p=>`<button class="chip on" data-gpl="${esc(p.id)}" title="Remove">${esc(pbLabel(p))} ✕</button>`).join('')}`:''}).join(''):'<span class="small">None picked yet. Tap plays below to add them.</span>'}</div>
   <div class="gdpk"><div class="pvtabs">${['O','D'].map(x=>`<button data-gps="${x}" class="${x===sd?'on':''}">${x==='O'?'Offense':'Defense'} ${PB.filter(p=>p.side===x).length}</button>`).join('')}</div>
    <select id="gdPF" aria-label="Formation"><option value="">All formations</option>${forms.map(f=>`<option ${GD.pform===f?'selected':''}>${esc(f)}</option>`).join('')}</select>
    <input id="gdPQ" placeholder="Search plays" value="${esc(GD.pq||'')}" aria-label="Search plays"></div>
   <div class="gdplist">${L.map(p=>`<button class="chip ${chosen.includes(p.id)?'on':''}" data-gpl="${esc(p.id)}" data-f="${esc(pbForm(p.name))}" data-t="${esc((pbLabel(p)+' '+(p.tag||'')).toLowerCase())}">${esc(pbLabel(p))}</button>`).join('')}</div>`}
function gdPlaysFilter(){const f=GD.pform||'',q=(GD.pq||'').trim().toLowerCase();let n=0;document.querySelectorAll('.gdplist [data-gpl]').forEach(b=>{const ok=(!f||b.dataset.f===f)&&(!q||b.dataset.t.includes(q));b.style.display=ok?'':'none';if(ok)n++})}
function gpPick(k,side,ta){if(typeof pbPlays!=='function')return '';pbSub(k);const L=pbPlays(k).filter(p=>p.side===side);if(!L.length)return '';
  return `<select data-gpk="${ta}" aria-label="Add from playbook" style="margin-top:4px"><option value="">+ Add from playbook…</option>${L.map(p=>`<option value="${esc(pbLabel(p))}">${esc(pbLabel(p))}</option>`).join('')}</select>`}
/* Printouts open inside the app (full-screen sheet with Back and Print), not in a new window: an app installed on a
   phone's home screen has no way back from a new window. */
function printPage(title,css,body){
  const doc=`<!doctype html><html><head><meta charset="utf-8"><title>${esc(title)}</title><style>@page{size:letter;margin:.4in}body{margin:0;font-family:Arial,Helvetica,sans-serif;color:#111;background:#fff}${css}${self.LOGO_OL_LIGHT||''}</style></head><body>${body}</body></html>`;
  let ov=document.getElementById('prOv');if(ov)ov.remove();
  ov=document.createElement('div');ov.id='prOv';
  ov.innerHTML=`<div class="prbar"><button class="btn ghost sm" id="prBack">← Back to the Hub</button><b>${esc(title)}</b><button class="btn sm" id="prGo">🖨 Print</button></div><div class="prwrap" id="prWrap"><iframe id="prFr" title="${esc(title)}"></iframe></div>`;
  document.body.appendChild(ov);document.documentElement.classList.add('prOpen');
  const fr=ov.querySelector('#prFr'),wrap=ov.querySelector('#prWrap'),W=816;
  const fit=()=>{const vw=wrap.clientWidth-16,sc=Math.min(1,vw/W);let h=1100;try{h=fr.contentDocument.documentElement.scrollHeight}catch(e){}
    fr.style.width=W+'px';fr.style.height=h+'px';fr.style.transform=`scale(${sc})`;fr.parentNode.style.height=(h*sc)+'px';fr.parentNode.style.width=(W*sc)+'px'};
  const sizer=document.createElement('div');sizer.className='prsz';wrap.appendChild(sizer);sizer.appendChild(fr);
  const go=()=>{try{fr.contentWindow.focus();fr.contentWindow.print()}catch(e){window.print()}};
  const close=()=>{ov.remove();document.documentElement.classList.remove('prOpen');window.removeEventListener('resize',fit)};
  ov.querySelector('#prBack').onclick=close;ov.querySelector('#prGo').onclick=go;window.addEventListener('resize',fit);
  fr.onload=()=>{fit();const d=fr.contentDocument;(d.fonts&&d.fonts.ready?d.fonts.ready:Promise.resolve()).then(()=>{setTimeout(fit,50);
    const imgs=[...d.images].filter(i=>!i.complete);Promise.all(imgs.map(i=>new Promise(r=>{i.onload=i.onerror=r}))).then(()=>{fit();setTimeout(go,300)})})};
  fr.srcdoc=doc}
function gHead(k,g){const t=TEAMS[k];return {t,opp:g.opp||'TBD',date:longD(g.date),start:g.time?t12(g.time):'TBD',field:g.field||'',line:g.ha==='AWAY'?'Bottom line (away)':'Top line (home)'}}
// The league's own "Pylon-2-Pylon Youth Flag Football Line Up Card", four to a page like the P2P printable:
// last names, numbers, X in "Quarters Did Not Play", and O / D / AP in the All Play Quarter.
function lineupSheet(k,g,ids,sit){const {t,opp,date}=gHead(k,g);const N=ids.length,ap=allPlay(N)&&N<=2*SIDE;
  const R=gdR(k).filter(p=>ids.includes(p.id)).sort((a,b)=>(+a.num||99)-(+b.num||99)||a.n.localeCompare(b.n));
  const last=n=>{const w=String(n).trim().split(/\s+/);return w.length>1?w.slice(1).join(' '):w[0]};
  const dup=R.reduce((o,p)=>(o[last(p.n)]=(o[last(p.n)]||0)+1,o),{});
  const nm=p=>dup[last(p.n)]>1?`${last(p.n)}, ${p.n.trim()[0]}.`:last(p.n);
  const mark=(id,q)=>{const v=(sit[id]||{})[q];if(v==='S')return 'X';if(ap&&q===1)return v==='B'?'AP':v==='O'?'O':v==='D'?'D':'';return ''};
  const rows=Math.max(10,R.length);const coach=String(t.coach||'').split('/')[0].replace(/\(.*?\)/g,'').trim();
  const div=({'K/1':'Kinder/1st Grade','1/2':'1st/2nd Grade','3/4':'3rd/4th Grade','5/6':'5th/6th Grade','7/8':'7th/8th Grade'})[t.grade]||t.label||'';const divL=div&&t.girls?div+' Girls':div;
  const one=`<div class="lc"><h1>Pylon-2-Pylon Youth Flag Football</h1><h2>Line Up Card</h2>
    <div class="ln"><b>Date</b><span>${esc(date)}</span></div><div class="ln"><b>Team Name</b><span>${esc(t.name)}</span></div>
    <div class="ln"><b>Coach’s Name</b><span>${esc(coach)}</span></div><div class="ln"><b>Opponent</b><span>${P2P_LOGO_IMG(opp,{grade:t.grade})}${esc(opp)}</span></div>
    <div class="ln dv"><b>Division</b><span>${esc(divL)}</span></div>
    ${ap?'<div class="key">O = OFFENSE · D = DEFENSE · AP = ALL PLAY</div>':''}
    <table class="rs"><thead><tr><th class="nm" rowspan="2">PRINT PLAYERS’ NAME</th><th class="no" rowspan="2">Player No.</th><th colspan="4" class="qh">Quarters Did Not Play</th></tr><tr>${QS.map(q=>`<th class="q">${q}</th>`).join('')}</tr></thead>
    <tbody>${Array.from({length:rows},(_,i)=>{const p=R[i];return `<tr><td class="nm">${p?esc(nm(p)):''}</td><td class="no">${p?esc(p.num||''):''}</td>${QS.map(q=>`<td class="q">${p?mark(p.id,q):''}</td>`).join('')}</tr>`}).join('')}</tbody></table>
    <table class="sc"><thead><tr><th></th>${QS.map(q=>`<th>${q}</th>`).join('')}<th>Total</th></tr></thead><tbody>${['Our Score','Our Timeouts','Their Score','Their Timeouts'].map(x=>`<tr><td class="l">${x}</td>${'<td></td>'.repeat(5)}</tr>`).join('')}</tbody></table></div>`;
  return {title:`Line up card ${t.short} ${t.grade} vs ${opp}`,w:816,css:`@page{size:letter;margin:.3in}.pg{display:grid;grid-template-columns:1fr 1fr;grid-template-rows:1fr 1fr;gap:.25in;height:10.3in}
    .lc{border:1px solid #999;padding:6px 8px;font-family:Georgia,'Times New Roman',serif;display:flex;flex-direction:column;overflow:hidden}
    h1{font-size:13.5px;text-align:center;margin:0;font-weight:900}h2{font-size:10.5px;text-align:center;margin:0 0 4px;font-weight:700}
    .ln{display:flex;align-items:flex-end;gap:6px;font-size:10.5px;margin:2px 0}.ln b{width:78px;text-align:right;flex:none}.ln span{flex:1;border-bottom:1px solid #111;font-family:Arial,sans-serif;font-weight:700;min-height:13px;padding-left:4px}
    .dv b{font-size:9px}.key{font-size:8.5px;text-align:right;font-family:Arial,sans-serif;font-weight:700;margin:2px 0}
    .rs,.sc{width:100%;border-collapse:collapse;font-size:10.5px;margin-top:4px}.rs th,.rs td,.sc th,.sc td{border:1px solid #111;padding:1px 3px}
    .rs th{font-size:8.5px;font-weight:700}.rs th.nm{text-align:left;font-size:10px}.rs td.nm{font-family:Arial,sans-serif;font-weight:700;height:15px}
    .rs .no{width:30px;text-align:center;font-family:Arial,sans-serif}.rs .q{width:22px;text-align:center;font-family:Arial,sans-serif;font-weight:800}
    .sc{margin-top:auto}.sc th{font-size:8px;font-weight:400}.sc td{height:11px}.sc td.l{font-size:8.5px;font-variant:small-caps;width:80px}`,
    body:`<div class="pg">${one+one+one+one}</div>`}}
function planSheet(k,g,ids,sit,pos,d){const {t,opp,date,start,field}=gHead(k,g);const plan=d.plan||{};const nm=id=>first((gdR(k).find(p=>p.id===id)||{n:'—'}).n);
  const lines=s=>String(s||'').split('\n').map(x=>x.trim()).filter(Boolean);
  const chart=(slots,lab)=>`<table class="ch"><thead><tr><th>${lab}</th>${QS.map(q=>`<th>Q${q}</th>`).join('')}</tr></thead><tbody>${slots.map(s=>`<tr><td class="p">${plab(s)}</td>${QS.map(q=>`<td>${esc(((pos[q]||{})[s]&&nm(pos[q][s]))||'')}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  const sits=QS.map(q=>`<td>${ids.filter(id=>(sit[id]||{})[q]==='S').map(nm).map(esc).join(', ')||'—'}</td>`).join('');
  const box=(h,L)=>`<div class="bx"><h3>${h}</h3>${L.length?'<ul>'+L.map(x=>`<li>${esc(x)}</li>`).join('')+'</ul>':'<div class="blank"></div>'}</div>`;
  const PL=(typeof pbPlays==='function'?pbPlays(k):[]).filter(p=>(d.plays||[]).includes(p.id));
  const plays=side=>{const L=PL.filter(p=>p.side===side);return L.length?`<div class="pls">${L.map(p=>`<div class="pl"><div class="dg">${typeof pbDiagram==='function'?pbDiagram(k,p.id,{small:true,print:true}):''}</div><b>${esc(pbLabel(p))}</b></div>`).join('')}</div>`:''};
  const offL=lines(plan.off),defL=lines(plan.def);
  return {title:`Game plan ${t.short} ${t.grade} vs ${opp}`,w:816,css:`h1{font-size:22px;margin:0}.sub{color:#444;font-size:13px;margin-bottom:8px}.two{display:grid;grid-template-columns:1fr 1fr;gap:10px}
    .ch{width:100%;border-collapse:collapse;font-size:13px}.ch th,.ch td{border:1px solid #333;padding:4px;text-align:center}.ch th{background:#eee}.ch td.p{font-weight:900;background:#f6f6f6}
    .sit{width:100%;border-collapse:collapse;font-size:12px;margin-top:8px}.sit td,.sit th{border:1px solid #333;padding:4px}.bx{border:1px solid #333;border-radius:6px;padding:6px 10px;margin-top:8px}.bx h3{margin:0;font-size:12px;letter-spacing:.1em;text-transform:uppercase}
    .bx ul{margin:4px 0 2px 18px;padding:0;font-size:13px}.blank{height:40px}.pls{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-top:4px}.pl{font-size:10px;text-align:center;break-inside:avoid}.pl b{display:block;margin-top:2px}${typeof SC_SHEETCSS!=='undefined'?SC_SHEETCSS:''}`,
    body:`<h1>${esc(t.short)} ${esc(t.grade)} ${g.ha==='AWAY'?'@':'vs'} ${esc(opp)}</h1><div class="sub">${esc(date)} · starts ${esc(start)}${field?' · Field '+esc(field):''} · ${ids.length} players</div>
     <div class="two">${chart(OFFP,'Offense')}${chart(DEFP,'Defense')}</div>
     <table class="sit"><tr><th>Sitting</th>${QS.map(q=>`<th>Q${q}</th>`).join('')}</tr><tr><td></td>${sits}</tr></table>
     <div class="two">${box('Three keys',lines(plan.keys))}${box('About them',lines(plan.opp))}</div>
     <div class="bx"><h3>Offense: plays to run</h3>${plays('O')||(offL.length?'':'<div class="blank"></div>')}${offL.length?'<ul>'+offL.map(x=>`<li>${esc(x)}</li>`).join('')+'</ul>':''}</div>
     <div class="bx"><h3>Defense</h3>${plays('D')||(defL.length?'':'<div class="blank"></div>')}${defL.length?'<ul>'+defL.map(x=>`<li>${esc(x)}</li>`).join('')+'</ul>':''}</div>
     ${box('Coach’s notes',lines(d.gnote))}${typeof scSheetHtml==='function'?scSheetHtml(k,g):''}`}}
// Stat sheet for the sideline: who played which quarters, then tallies for touchdowns, extra points, catches, flag pulls, interceptions and sacks.
function statSheet(k,g,ids,sit){const {t,opp,date,start,field}=gHead(k,g);
  const R=gdR(k).filter(p=>ids.includes(p.id)).sort((a,b)=>(+a.num||99)-(+b.num||99)||a.n.localeCompare(b.n));
  const qv=(id,q)=>{const v=(sit[id]||{})[q];return v?cellLbl(v,q,ids.length).replace('OUT','SIT'):''};const cols=['TD','XP','Carries','Targets','Catches','Flag pulls','INT','Sacks'];const sub={XP:'write 1 or 2'};
  const blank=Math.max(2,12-R.length);const oppS=oppShortName?oppShortName(opp):opp;
  return {title:`Stat sheet ${t.short} ${t.grade} vs ${opp}`,w:1056,css:`@page{size:letter landscape;margin:.35in}
    .hd{display:flex;align-items:center;gap:12px;border-bottom:5px solid ${t.c1};padding-bottom:6px}.hd img{height:50px}.hd h1{margin:0;font-size:24px}.hd .s{font-size:12px;font-weight:700;color:#444}.hd .k{margin-left:auto;font-size:11px;font-weight:900;letter-spacing:.12em}.hd img.op{height:50px;margin-left:14px}.sc td.l img{height:16px;vertical-align:-3px;margin-right:5px}
    table{border-collapse:collapse;width:100%}.st{margin-top:8px;font-size:12px}.st th,.st td{border:1px solid #222;padding:3px 4px;text-align:center}.st th{background:#eee;font-size:10px;letter-spacing:.04em}.st th.sb{font-size:8px;font-weight:700;letter-spacing:0;text-transform:none}
    .st td.n{text-align:left;font-weight:700;white-space:nowrap}.st td.q{font-size:9px;font-weight:800;width:34px}.st td.q.SIT{background:#e5e5e5;color:#555}.st td.t{width:62px;height:24px}.st td.nt{width:150px}
    .bot{display:grid;grid-template-columns:1.2fr 1fr;gap:14px;margin-top:10px}.sc{font-size:12px}.sc th,.sc td{border:1px solid #222;padding:4px;text-align:center;height:20px}.sc td.l{text-align:left;font-weight:700;width:120px}
    .key{font-size:11px;color:#333;line-height:1.5}`,
    body:`<div class="hd"><img src="${location.origin}${location.pathname.replace(/coach\/.*$/,'')}${t.path}/logo.png" alt=""><div><h1>${esc(t.short)} ${esc(t.grade)} ${g.ha==='AWAY'?'@':'vs'} ${esc(opp)}</h1><div class="s">${esc(date)} · starts ${esc(start)}${field?' · Field '+esc(field):''}</div></div><div class="k">STAT SHEET</div>${typeof shOpp==='function'&&shOpp(k,opp).logo?`<img class="op" src="${shAbs(shOpp(k,opp).logo)}" alt="">`:''}</div>
     <table class="st"><thead><tr><th rowspan="2">#</th><th rowspan="2" style="text-align:left">Player</th><th colspan="4">Quarters</th>${cols.map(c=>sub[c]?`<th>${c}</th>`:`<th rowspan="2">${c}</th>`).join('')}<th rowspan="2">Notes</th></tr><tr>${QS.map(q=>`<th>Q${q}</th>`).join('')}${cols.filter(c=>sub[c]).map(c=>`<th class="sb">${sub[c]}</th>`).join('')}</tr></thead>
     <tbody>${R.map(p=>`<tr><td>${esc(p.num||'')}</td><td class="n">${esc(p.n)}</td>${QS.map(q=>`<td class="q ${qv(p.id,q)}">${qv(p.id,q)}</td>`).join('')}${cols.map(()=>'<td class="t"></td>').join('')}<td class="nt"></td></tr>`).join('')}
     ${Array.from({length:blank},()=>`<tr><td></td><td class="n"></td>${QS.map(()=>'<td class="q"></td>').join('')}${cols.map(()=>'<td class="t"></td>').join('')}<td class="nt"></td></tr>`).join('')}</tbody></table>
     <div class="bot"><table class="sc"><thead><tr><th></th>${QS.map(q=>`<th>Q${q}</th>`).join('')}<th>Final</th></tr></thead><tbody>${[`<img src="${location.origin}${location.pathname.replace(/coach\/.*$/,'')}${t.path}/logo.png" alt="">`+esc(t.short),(typeof shOpp==='function'&&shOpp(k,opp).logo?`<img src="${shAbs(shOpp(k,opp).logo)}" alt="">`:'')+esc(oppS)].map(x=>`<tr><td class="l">${x}</td>${'<td></td>'.repeat(5)}</tr>`).join('')}<tr><td class="l">Our timeouts</td>${'<td></td>'.repeat(5)}</tr></tbody></table>
     <div class="key"><b>Tally with marks</b> (|||| ). TD = touchdown · Targets = passes thrown to them (caught or not) · XP = extra point: write 1 (from the 5) or 2 (from the 10) each time · Carries = runs with the ball · Flag pulls = flags pulled on defense · INT = interceptions · Sacks = QB flag pulled behind the line.<br>Quarters come from the rotation: OFF, DEF, BOTH or SIT.</div></div>`}}

/* ---------- parent game-night card (picture) ---------- */
let h2cP=null;
function loadH2C(){if(window.html2canvas)return Promise.resolve();if(!h2cP)h2cP=new Promise((res,rej)=>{const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js';s.onload=res;s.onerror=()=>{h2cP=null;rej(new Error('Couldn’t load the picture maker.'))};document.head.appendChild(s)});return h2cP}
// A flag field drawn to scale-ish (end zones, midfield, the no-run zones the refs call), with our field number on it.
function fieldSvg(t,g){const c1=t.c1,c2=t.c2,on=t.on1;const W=928,H=300,ez=96,x0=10,x1=W-10,mid=W/2,nr=34;
  const yl=[];for(let i=1;i<10;i++){const x=x0+ez+(x1-x0-2*ez)*i/10;yl.push(`<line x1="${x}" y1="26" x2="${x}" y2="${H-26}" stroke="rgba(255,255,255,.35)" stroke-width="3"/>`)}
  return `<svg class="pc-fd" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
   <rect x="0" y="0" width="${W}" height="${H}" rx="26" fill="#2f7d3b"/><rect x="${x0}" y="16" width="${x1-x0}" height="${H-32}" fill="none" stroke="#fff" stroke-width="6"/>
   <rect x="${x0}" y="16" width="${ez}" height="${H-32}" fill="${c1}"/><rect x="${x1-ez}" y="16" width="${ez}" height="${H-32}" fill="${c1}"/>
   ${yl.join('')}<line x1="${mid}" y1="16" x2="${mid}" y2="${H-16}" stroke="#fff" stroke-width="7"/>
   <rect x="${mid-nr}" y="16" width="${2*nr}" height="${H-32}" fill="rgba(255,255,255,.12)" stroke="#fff" stroke-width="3" stroke-dasharray="12 10"/>
   <rect x="${x0+ez}" y="16" width="${nr}" height="${H-32}" fill="rgba(255,255,255,.12)" stroke="#fff" stroke-width="3" stroke-dasharray="12 10"/>
   <rect x="${x1-ez-nr}" y="16" width="${nr}" height="${H-32}" fill="rgba(255,255,255,.12)" stroke="#fff" stroke-width="3" stroke-dasharray="12 10"/>
   <text x="${x0+ez/2}" y="${H/2}" fill="${on}" font-size="34" font-weight="900" text-anchor="middle" dominant-baseline="middle" transform="rotate(-90 ${x0+ez/2} ${H/2})" font-family="Arial,sans-serif" letter-spacing="4">END ZONE</text>
   <text x="${x1-ez/2}" y="${H/2}" fill="${on}" font-size="34" font-weight="900" text-anchor="middle" dominant-baseline="middle" transform="rotate(90 ${x1-ez/2} ${H/2})" font-family="Arial,sans-serif" letter-spacing="4">END ZONE</text>
   <rect x="${mid-190}" y="${H/2-62}" width="380" height="124" rx="22" fill="${c2}" stroke="${c1}" stroke-width="8"/>
   <text x="${mid}" y="${H/2+4}" fill="#fff" font-size="${g.field?96:64}" font-weight="900" text-anchor="middle" dominant-baseline="middle" font-family="'Saira Extra Condensed',Impact,Arial,sans-serif">${g.field?'FIELD '+esc(g.field):'FIELD TBD'}</text></svg>`}
const pcT=hm=>{const x=t12(hm).split(' ');return esc(x[0])+(x[1]?`<small>${esc(x[1])}</small>`:'')};
function parentCardHtml(k,g,note){const t=TEAMS[k],arr=+((H.tinfo[k]||{}).arrive||0);const ab=g.time&&arr?t12(addMin(g.time,-arr)):'';
  return `<div class="pc" style="--c1:${t.c1};--c2:${t.c2};--on1:${t.on1}"><div class="pc-top"><img src="../${t.path}/logo.png" alt=""><div><div class="pc-k">${esc(t.short)} ${esc(t.grade)} · Game night</div><div class="pc-o">${g.ha==='AWAY'?'@':'vs'} ${P2P_LOGO_IMG(g.opp,{grade:t.grade})}${esc(g.opp||'TBD')}</div></div></div>
    <div class="pc-d">${esc(longD(g.date))}</div>
    <div class="pc-row"><div><span>Starts</span><b>${g.time?pcT(g.time):'TBD'}</b></div>${ab?`<div><span>Arrive by</span><b>${pcT(addMin(g.time,-arr))}</b></div>`:''}<div><span>Field</span><b>${esc(g.field||'TBD')}</b></div></div>
    ${fieldSvg(t,g)}
    <div class="pc-v">📍 ${esc(g.loc||P2P_VENUE)}, Temecula</div>
    ${note?`<div class="pc-n">${esc(note)}</div>`:''}<div class="pc-f">RSVP in the team app · P2P flag football</div></div>`}
let PCCSS=`.pc{width:1080px;height:1350px;box-sizing:border-box;padding:64px 76px;background:var(--c2);color:#fff;font-family:'Saira Extra Condensed',Impact,Arial,sans-serif;display:flex;flex-direction:column;gap:28px;border-bottom:40px solid var(--c1)}
 .pc-top{display:flex;gap:40px;align-items:center}.pc-top img{width:220px;height:220px;object-fit:contain}.pc-k{font-size:44px;letter-spacing:.12em;text-transform:uppercase;color:var(--c1);font-weight:900}
 .pc-o{font-size:104px;line-height:.95;font-weight:900;text-transform:uppercase;transform:skewX(-9deg)}.pc-o img{height:96px!important;width:auto!important;max-width:150px!important;vertical-align:-8px!important;margin-right:18px!important;transform:skewX(9deg)}.pc-d{font-size:66px;font-weight:900;text-transform:uppercase}
 .pc-row{display:flex;gap:26px}.pc-row div{flex:1;min-width:0;background:rgba(255,255,255,.1);border-radius:24px;padding:18px 28px;border-left:12px solid var(--c1)}.pc-row span{display:block;white-space:nowrap;font-size:36px;letter-spacing:.1em;text-transform:uppercase;color:var(--c1)}.pc-row b{font-size:84px;line-height:1;white-space:nowrap}.pc-row b small{font-size:.55em;margin-left:6px}
 .pc-fd{display:block;width:928px;height:300px}
 .pc-v{font-family:Arial,sans-serif;font-size:38px;font-weight:700}.pc-n{font-family:Arial,sans-serif;font-size:38px;line-height:1.3;background:var(--c1);color:var(--on1);border-radius:24px;padding:22px 30px;font-weight:700}
 .pc-f{margin-top:auto;font-family:Arial,sans-serif;font-size:30px;color:rgba(255,255,255,.7)}`;
async function pcPicture(k,g,note){const t=TEAMS[k];await loadH2C();if(document.fonts&&document.fonts.ready)await document.fonts.ready;
  const off=document.createElement('div');off.style.cssText='position:fixed;left:-20000px;top:0';off.innerHTML=`<style>${PCCSS}</style>`+parentCardHtml(k,g,note);document.body.appendChild(off);
  try{const c=await html2canvas(off.querySelector('.pc'),{scale:1,backgroundColor:'#ffffff',useCORS:true,logging:false});return c.toDataURL('image/jpeg',.88)}finally{off.remove()}}
function pcName(k,g){const t=TEAMS[k];return `${t.short}-${t.grade.replace('/','')}-game-${g.date}.jpg`}
async function pcShare(k,g,note,msg){msg.textContent=' Making the picture…';try{const url=await pcPicture(k,g,note);const name=pcName(k,g);const blob=await (await fetch(url)).blob();const f=new File([blob],name,{type:'image/jpeg'});
    msg.textContent='';if(navigator.canShare&&navigator.canShare({files:[f]})){try{await navigator.share({files:[f]})}catch(e){}return}
    const a=document.createElement('a');a.href=url;a.download=name;a.click()}catch(e){msg.textContent=' '+(e.message||e)}}
async function pcPost(k,g,note,btn,msg){btn.disabled=true;msg.textContent=' Posting…';
  try{const url=await pcPicture(k,g,note);const thumb=await new Promise(res=>{const im=new Image();im.onload=()=>{const c=document.createElement('canvas');c.width=288;c.height=360;c.getContext('2d').drawImage(im,0,0,288,360);res(c.toDataURL('image/jpeg',.7))};im.src=url});
    const arr=+((H.tinfo[k]||{}).arrive||0);
    await savePost({kind:'reminder',teams:[k],title:`🏈 Game night: ${fmtD(g.date)}, starts ${g.time?t12(g.time):'TBD'}`,body:[`${g.ha==='AWAY'?'@':'vs'} ${g.opp||'TBD'} · ${longD(g.date)}`,`Starts ${g.time?t12(g.time):'TBD'}${g.time&&arr?' · arrive by '+t12(addMin(g.time,-arr)):''}${g.field?' · Field '+g.field:''}`,`${g.loc||P2P_VENUE}, Temecula`,note].filter(Boolean).join('\n'),pinned:false,notify:true,files:[{name:pcName(k,g),pages:[url],thumbData:thumb}]});
    msg.textContent=' Posted to News ✔'}catch(e){btn.disabled=false;msg.textContent=' Didn’t post: '+(e.code||e.message)}}
