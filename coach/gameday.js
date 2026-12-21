/* ===== Coaches' Hub: Game day =====
   1. Who's here (from RSVPs; tap to change)
   2. Sit grid, by the P2P substitution rules (6 a side): 6 players = nobody sits; 7 = one sits each quarter;
      8 = two sit each quarter (everyone once); 9 = Q1 is the All Play Quarter (3 OFF, 3 DEF, 3 BOTH), three sit in Q2–Q4.
   3. Positions: offense X L C Q R Y, defense FS SS DEEP DOG BOWSER BOWSER, checked against the team's hard rules.
   4. Cards: P2P league lineup card (print), game-plan card (print), parent game-night card (image → News).
   Stored in teams/<k>/hub/g_<gameId> (coach-only) and teams/<k>/hub/rules. */
const OFFP=['X','L','C','Q','R','Y'],DEFP=['FS','SS','DEEP','DOG','BOWSER1','BOWSER2'],ALLP=['X','L','C','Q','R','Y','FS','SS','DEEP','DOG','BOWSER'];
const SIDE=6,QS=[1,2,3,4];
const plab=s=>s.replace(/\d$/,'');
const SITL={O:'OFF',D:'DEF',B:'BOTH',S:'SIT'};
const GD={k:null,gid:null,doc:null,off:null,loaded:false};

/* ---------- game doc ---------- */
function gdGames(k){return games(k).filter(g=>!g.cancelled)}
function gdPick(k){const G=gdGames(k),today=ymd(new Date());const saved=LS.get('gd.'+k,null);
  if(saved&&G.some(g=>g.id===saved))return saved;const nx=G.find(g=>g.date>=today);return nx?nx.id:(G.length?G[G.length-1].id:null)}
function gdSub(k,gid){if(GD.k===k&&GD.gid===gid)return;if(GD.off)GD.off();GD.k=k;GD.gid=gid;GD.doc=null;GD.loaded=false;GD.off=null;if(!gid)return;
  GD.off=FB.db.doc(`teams/${k}/hub/g_${gid}`).onSnapshot(s=>{GD.doc=s.exists?s.data():{};GD.loaded=true;if(H.view==='game'&&H.k===k)renderSoon()},e=>{GD.loaded=true;GD.doc={};if(e&&e.code==='permission-denied'){H.denied=true;banner()}renderSoon()})}
function gdSave(patch){const k=GD.k,gid=GD.gid;GD.doc=Object.assign({},GD.doc,patch,{at:Date.now(),by:H.me});renderSoon();
  return FB.db.doc(`teams/${k}/hub/g_${gid}`).set(GD.doc).catch(e=>alert('Didn’t save: '+(e.code||e.message)))}
function gdGame(){return games(GD.k).find(g=>g.id===GD.gid)}
function rulesOf(k){return ((H.rules[k]||{}).rules||[]).filter(r=>r&&r.pos)}

/* ---------- who's here ---------- */
function gdAbsent(k,g){const d=GD.doc||{};if(Array.isArray(d.absent))return d.absent;
  const M=rsvpMerged(k,'g_'+g.id);return roster(k).filter(p=>{const x=rsvpFind(M,p.n);return x&&x.s==='n'}).map(p=>p.id)}
function present(k,g){const out=gdAbsent(k,g);return roster(k).filter(p=>!out.includes(p.id))}

/* ---------- rules ---------- */
function canPlay(k,pid,slot,side){const pos=plab(slot);const sideP=(side==='O'?OFFP:DEFP).map(plab);
  for(const r of rulesOf(k)){const has=(r.players||[]).includes(pid);
    if(r.type==='only'&&r.pos===pos&&!has)return false;
    if(r.type==='never'&&r.pos===pos&&has)return false;
    if(r.type==='always'&&has&&sideP.includes(r.pos)&&r.pos!==pos)return false}
  return true}
function ruleText(k,r){const nm=id=>(roster(k).find(p=>p.id===id)||{n:'(removed player)'}).n;const L=(r.players||[]).map(nm);
  return r.type==='only'?`Only ${L.join(', ')||'nobody'} can play ${r.pos}`:r.type==='never'?`${L.join(', ')} never play${L.length===1?'s':''} ${r.pos}`:`${L.join(', ')} always play${L.length===1?'s':''} ${r.pos} when on the field`}

/* ---------- auto-fill ---------- */
function rng(seed){let s=seed>>>0||1;return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296}}
function shuffle(a,r){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
// P2P substitution rules: how many sit in each quarter for N players here. Q1 is the All Play Quarter from 9 up.
function sitQuota(N){const o={};QS.forEach(q=>o[q]=N<=SIDE?0:N<=8?N-SIDE:(q===1?Math.max(0,N-2*SIDE):N-SIDE));return o}
function allPlay(N){return N>=9}
function subRule(N){return N<SIDE?`Only ${N} here: you need ${SIDE} a side.`:N===SIDE?'6 players: everyone plays every quarter, no subs.'
  :N===7?'7 players: one sits each quarter (you pick the 4). If the other team has 8 or 9, their coach picks one of your 4 and you pick when.'
  :N===8?'8 players: two sit each quarter until everyone has sat one quarter.'
  :N===9?'9 players: Q1 is the All Play Quarter (3 OFF only, 3 DEF only, 3 BOTH); three sit in each of Q2–Q4, everyone once.'
  :`${N} players: Q1 all play, ${N-SIDE} sit in each of Q2–Q4. (The P2P rules stop at 9; check with the league.)`}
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
function problems(k,ids,sit,pos){const hard=[],soft=[],nm=id=>(roster(k).find(p=>p.id===id)||{n:'?'}).n,N=ids.length;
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
        else if(!canPlay(k,id,s,side))hard.push(`Q${q}: ${nm(id)} at ${plab(s)} breaks a team rule.`)});
      const seen={};slots.forEach(s=>{const id=P[s];if(id){if(seen[id])hard.push(`Q${q}: ${nm(id)} is in two spots.`);seen[id]=1}});
      pl.filter(id=>!slots.some(s=>P[s]===id)).forEach(id=>{if(pl.length<=SIDE)soft.push(`Q${q}: ${nm(id)} is on ${side==='O'?'offense':'defense'} without a position.`)})})}
  return {hard,soft}}

/* ---------- render ---------- */
let RULEDRAFT={type:'only',pos:'Q',players:[]};
RENDER.game=function(){const k=H.k,t=T(),G=gdGames(k);const gid=GD.k===k&&G.some(g=>g.id===GD.gid)?GD.gid:gdPick(k);gdSub(k,gid);
  if(!G.length){$('main').innerHTML=`<div class="panel"><h2>Game day</h2><p>No games on the schedule yet. Add them on the <b>Schedule</b> tab and they show up here.</p></div>`+rulesPanel(k);wireRules(k);return}
  if(!GD.loaded){$('main').innerHTML='<div class="panel">Loading game…</div>';return}
  const g=gdGame(),R=roster(k),ids=present(k,g).map(p=>p.id),out=gdAbsent(k,g),d=GD.doc||{};
  const sit=d.sit||{},pos=d.pos||{},P=problems(k,ids,sit,pos),nm=id=>(R.find(p=>p.id===id)||{n:'?'}).n,num=id=>(R.find(p=>p.id===id)||{}).num||'';
  const M=rsvpMerged(k,'g_'+g.id);const has=Object.keys(sit).some(id=>ids.includes(id));
  const N=ids.length,hiS=Math.ceil(QS.reduce((a,q)=>a+sitSq(q),0)/Math.max(1,N));function sitSq(q){return sitQuota(N)[q]}
  const badCell=(id,q)=>{const s=sit[id]||{};const n=QS.filter(x=>s[x]==='S').length;return s[q]==='S'&&((q===1&&allPlay(N)&&N<=2*SIDE)||n>hiS)};
  $('main').innerHTML=`<div class="panel"><h2>Game day <span class="r">${esc(t.short)} ${esc(t.grade)}</span></h2>
    <div class="gpick">${G.map(x=>`<button class="gp ${x.id===gid?'on':''}" data-gid="${esc(x.id)}"><b>${P2P_LOGO_IMG(x.opp,{grade:t.grade})}${x.ha==='AWAY'?'@':'vs'} ${esc(x.opp||'TBD')}</b><span>${fmtD(x.date)}${x.time?' · starts '+t12(x.time):''}${x.field?' · Field '+esc(x.field):''}</span></button>`).join('')}</div></div>
   <div class="g2w"><div>
   <div class="panel"><h2>Who’s here <span class="r">${ids.length} of ${R.length}</span></h2>
     ${R.length?`<div class="att">${R.map(p=>{const x=rsvpFind(M,p.n);return `<button class="${out.includes(p.id)?'out':''}" data-att="${esc(p.id)}">${p.num?'#'+esc(p.num)+' ':''}${esc(p.n)}${x?`<span class="r">${x.s==='y'?'✔':x.s==='m'?'?':'✕'}</span>`:''}</button>`}).join('')}</div>
     <p class="small">${Array.isArray(d.absent)?'Tap a name to mark them out or back in.':'Started from parents’ RSVPs (✕ = can’t go). Tap a name to change.'}</p>`:'<p>Add players on the <b>Roster</b> tab first.</p>'}</div>
   <div class="panel"><h2>Sit grid <span class="r">P2P substitution rules</span></h2>
     ${ids.length?`<p class="small" style="margin-top:-4px">${esc(subRule(ids.length))}</p>`:''}
     ${ids.length?`<div class="btnrow" style="margin:0 0 8px"><button class="btn sm" id="gdAuto">${has?'↻ Redo sit grid + positions':'Fill the sit grid + positions'}</button><span class="small">Tap a box to change it.</span></div>
     <div class="scroll"><table class="grid"><thead><tr><th></th>${QS.map(q=>`<th>Q${q}</th>`).join('')}</tr></thead><tbody>
     ${ids.map(id=>`<tr><td class="nm">${num(id)?`<i>#${esc(num(id))}</i> `:''}${esc(nm(id))}</td>${QS.map(q=>{const v=(sit[id]||{})[q];return `<td><button class="cell ${v||''} ${badCell(id,q)?'bad':''}" data-sit="${esc(id)}" data-q="${q}" aria-label="${esc(nm(id))} quarter ${q}">${v?SITL[v]:'—'}</button></td>`}).join('')}</tr>`).join('')}</tbody>
     <tfoot><tr><td>Offense</td>${QS.map(q=>{const n=onSide(sit,ids,q,'O').length;return `<td class="${n!==SIDE?'badc':''}">${n}/${SIDE}</td>`}).join('')}</tr><tr><td>Defense</td>${QS.map(q=>{const n=onSide(sit,ids,q,'D').length;return `<td class="${n!==SIDE?'badc':''}">${n}/${SIDE}</td>`}).join('')}</tr></tfoot></table></div>
     <div class="legend"><span><i style="background:var(--off)"></i>OFF</span><span><i style="background:var(--def)"></i>DEF</span><span><i style="background:var(--both)"></i>BOTH</span><span><i style="background:var(--sit)"></i>SIT</span></div>`:'<p class="small">Nobody marked here yet.</p>'}</div>
   <div class="panel"><h2>Positions <span class="r">checked against ${esc(t.short)} ${esc(t.grade)} rules</span></h2>
     ${has?`<div class="btnrow" style="margin:0 0 8px"><button class="btn ghost sm" id="gdFill">Fill empty spots</button><button class="btn ghost sm" id="gdRedoPos">Redo all positions</button></div>
     ${[['O',OFFP,'Offense'],['D',DEFP,'Defense']].map(([side,slots,lab])=>`<div class="side ${side==='O'?'o':'d'}">${lab}</div><div class="scroll"><table class="pos"><thead><tr><th></th>${QS.map(q=>`<th>Q${q}</th>`).join('')}</tr></thead><tbody>
       ${slots.map(s=>`<tr><td class="ph">${plab(s)}</td>${QS.map(q=>{const pl=onSide(sit,ids,q,side),v=((pos[q]||{})[s])||'';const bad=v&&(!pl.includes(v)||!canPlay(k,v,s,side));
         return `<td><select data-pos="${s}" data-q="${q}" data-side="${side}" class="${bad?'bad':''} ${v?'':'empty'}" aria-label="Q${q} ${plab(s)}"><option value="">—</option>${pl.map(id=>`<option value="${esc(id)}" ${id===v?'selected':''}>${esc(first(nm(id)))}${canPlay(k,id,s,side)?'':' ⚠'}</option>`).join('')}</select></td>`}).join('')}</tr>`).join('')}</tbody></table></div>`).join('')}`:'<p class="small">Fill the sit grid first.</p>'}
     ${has?(P.hard.length||P.soft.length?`<div class="viol">${P.hard.map(x=>'⚠ '+esc(x)).concat(P.soft.map(x=>'• '+esc(x))).join('<br>')}</div>`:'<div class="viol ok">✔ 6 a side every quarter, sits follow the P2P sub rules, every position filled, every rule met.</div>'):''}
   </div></div>
   <div><div class="panel"><h2>Cards</h2><div class="cards">
     <button class="cardbtn" id="cdLineup"><b>🗒️ P2P lineup card</b><span>The league’s Line Up Card, filled in: last names, numbers, X for quarters sat, O / D / AP for the All Play Quarter. Prints 4 per page.</span></button>
     <button class="cardbtn" id="cdPlan"><b>📋 Game-plan card</b><span>For the coaches: positions by quarter, sits, keys and plays.</span></button>
     <button class="cardbtn" id="cdParent"><b>📣 Parent game-night card</b><span>A picture for families: starts, arrive by, field. Post it to News or share it.</span></button></div></div>
    <div class="panel"><h2>Game plan <span class="r">coaches only</span></h2>
     <div class="f"><label for="gpOpp">About the opponent</label><textarea id="gpOpp" rows="2" placeholder="Fast QB who runs right; zone on 3rd down…">${esc((d.plan||{}).opp||'')}</textarea></div>
     <div class="f" style="margin-top:8px"><label for="gpKeys">Three keys</label><textarea id="gpKeys" rows="3" placeholder="One per line">${esc((d.plan||{}).keys||'')}</textarea></div>
     <div class="f" style="margin-top:8px"><label for="gpOff">Offense: plays to call</label><textarea id="gpOff" rows="3" placeholder="One per line, e.g. 15 BASE RIGHT - GEORGIA">${esc((d.plan||{}).off||'')}</textarea>${gpPick(k,'O','gpOff')}</div>
     <div class="f" style="margin-top:8px"><label for="gpDef">Defense</label><textarea id="gpDef" rows="2">${esc((d.plan||{}).def||'')}</textarea>${gpPick(k,'D','gpDef')}</div>
     <div class="f" style="margin-top:8px"><label for="gpNote">Notes</label><textarea id="gpNote" rows="2">${esc((d.plan||{}).notes||'')}</textarea></div>
     <div class="btnrow"><button class="btn sm" id="gpSave">Save game plan</button><span class="small" id="gpM"></span></div>
     <h3 class="pbg">Message on the parent card</h3><textarea id="gpPar" rows="2" placeholder="Wear the team jersey. Bring water. Let’s go ${esc(t.short)}!">${esc(d.pnote||'')}</textarea></div>
    ${rulesPanel(k)}</div></div>`;
  wireRules(k);
  const on=(sel,f)=>document.querySelectorAll(sel).forEach(b=>b.onclick=()=>f(b));
  on('[data-gid]',b=>{LS.set('gd.'+k,b.dataset.gid);gdSub(k,b.dataset.gid);renderAll()});
  on('[data-att]',b=>{const id=b.dataset.att;const a=gdAbsent(k,g).slice();const i=a.indexOf(id);if(i>=0)a.splice(i,1);else a.push(id);
    const s=Object.assign({},sit);const p2=JSON.parse(JSON.stringify(pos));if(i<0){delete s[id];QS.forEach(q=>Object.keys(p2[q]||{}).forEach(x=>{if(p2[q][x]===id)delete p2[q][x]}))}
    gdSave({absent:a,sit:s,pos:p2})});
  if($('gdAuto'))$('gdAuto').onclick=()=>{if(has&&!sure($('gdAuto')))return;const b=autoAll(k,ids);gdSave({sit:b.sit,pos:b.pos,absent:gdAbsent(k,g)})};
  on('[data-sit]',b=>{const id=b.dataset.sit,q=+b.dataset.q;const cyc=q===1&&allPlay(ids.length)?(ids.length>2*SIDE?['O','D','B','S']:['O','D','B']):['B','O','D','S'];
    const v=(sit[id]||{})[q];const nx=cyc[(cyc.indexOf(v)+1)%cyc.length];const s=JSON.parse(JSON.stringify(sit));s[id]=s[id]||{};s[id][q]=nx;
    const p2=JSON.parse(JSON.stringify(pos));const r=rng(Date.now());p2[q]=Object.assign({},fillSide(k,s,ids,q,'O',p2[q],histOf(p2,q),r,false),fillSide(k,s,ids,q,'D',p2[q],histOf(p2,q),r,false));
    gdSave({sit:s,pos:p2,absent:gdAbsent(k,g)})});
  document.querySelectorAll('[data-pos]').forEach(sel=>sel.onchange=()=>{const s=sel.dataset.pos,q=+sel.dataset.q,v=sel.value;const p2=JSON.parse(JSON.stringify(pos));p2[q]=p2[q]||{};
    const was=p2[q][s];const other=Object.keys(p2[q]).find(x=>x!==s&&p2[q][x]===v&&(OFFP.includes(x)===OFFP.includes(s)));if(other){if(was)p2[q][other]=was;else delete p2[q][other]}
    if(v)p2[q][s]=v;else delete p2[q][s];gdSave({pos:p2})});
  if($('gdFill'))$('gdFill').onclick=()=>gdSave({pos:fillAll(k,sit,ids,pos,rng(Date.now()),false)});
  if($('gdRedoPos'))$('gdRedoPos').onclick=()=>{if(!sure($('gdRedoPos')))return;gdSave({pos:fillAll(k,sit,ids,{},rng(Date.now()),true)})};
  $('gpSave').onclick=async()=>{await gdSave({plan:{opp:$('gpOpp').value,keys:$('gpKeys').value,off:$('gpOff').value,def:$('gpDef').value,notes:$('gpNote').value},pnote:$('gpPar').value});$('gpM').textContent=' Saved'};
  document.querySelectorAll('[data-gpk]').forEach(sel=>sel.onchange=()=>{const ta=$(sel.dataset.gpk);if(!sel.value||!ta)return;ta.value=(ta.value.trim()?ta.value.replace(/\s+$/,'')+'\n':'')+sel.value;sel.value=''});
  $('gpPar').onchange=()=>gdSave({pnote:$('gpPar').value});
  $('cdLineup').onclick=()=>printLineup(k,g,ids,sit);
  $('cdPlan').onclick=()=>printPlan(k,g,ids,sit,pos,GD.doc.plan||{});
  $('cdParent').onclick=()=>parentCard(k,g,GD.doc.pnote||$('gpPar').value)};

/* ---------- team hard rules ---------- */
function rulesPanel(k){const t=TEAMS[k],R=roster(k),L=rulesOf(k);
  return `<div class="panel"><h2>${esc(t.short)} ${esc(t.grade)} hard rules <span class="r">positions</span></h2>
    ${L.length?L.map(r=>`<div class="rule"><span>${esc(ruleText(k,r))}</span><button class="btn ghost sm" data-rlx="${esc(r.id)}">Remove</button></div>`).join(''):'<p class="small">No rules yet. Examples: only two players can play Q; a player never plays C; a player always plays DEEP on defense.</p>'}
    <div class="fields" style="margin-top:8px"><div class="f w2"><label for="rlT">Rule</label><select id="rlT"><option value="only" ${RULEDRAFT.type==='only'?'selected':''}>Only these players can play…</option><option value="never" ${RULEDRAFT.type==='never'?'selected':''}>These players never play…</option><option value="always" ${RULEDRAFT.type==='always'?'selected':''}>These players always play… (when on that side)</option></select></div>
     <div class="f w2"><label for="rlP">Position</label><select id="rlP">${ALLP.map(p=>`<option ${RULEDRAFT.pos===p?'selected':''}>${p}</option>`).join('')}</select></div></div>
    <div class="chips" style="margin-top:8px">${R.map(p=>`<button class="chip ${RULEDRAFT.players.includes(p.id)?'on':''}" data-rlp="${esc(p.id)}">${esc(p.n)}</button>`).join('')||'<span class="small">Add players on the Roster tab.</span>'}</div>
    <div class="btnrow"><button class="btn sm" id="rlAdd">Add rule</button><span class="small" id="rlM"></span></div></div>`}
function wireRules(k){const save=L=>saveHub(k,'rules',Object.assign({},H.rules[k],{rules:L}));
  document.querySelectorAll('[data-rlx]').forEach(b=>b.onclick=()=>save(rulesOf(k).filter(r=>r.id!==b.dataset.rlx)));
  document.querySelectorAll('[data-rlp]').forEach(b=>b.onclick=()=>{const id=b.dataset.rlp;RULEDRAFT.players=RULEDRAFT.players.includes(id)?RULEDRAFT.players.filter(x=>x!==id):RULEDRAFT.players.concat(id);b.classList.toggle('on')});
  if($('rlT'))$('rlT').onchange=e=>RULEDRAFT.type=e.target.value;if($('rlP'))$('rlP').onchange=e=>RULEDRAFT.pos=e.target.value;
  if($('rlAdd'))$('rlAdd').onclick=()=>{if(!RULEDRAFT.players.length){$('rlM').textContent=' Pick at least one player.';return}
    save(rulesOf(k).concat(Object.assign({id:'r'+rid()},RULEDRAFT)));RULEDRAFT={type:RULEDRAFT.type,pos:RULEDRAFT.pos,players:[]}}}

/* ---------- printouts ---------- */
// Add a play from the team's Playbook to the game plan.
function gpPick(k,side,ta){if(typeof pbPlays!=='function')return '';pbSub(k);const L=pbPlays(k).filter(p=>p.side===side);if(!L.length)return '';
  return `<select data-gpk="${ta}" aria-label="Add from playbook" style="margin-top:4px"><option value="">+ Add from playbook…</option>${L.map(p=>`<option value="${esc(pbLabel(p))}">${esc(pbLabel(p))}</option>`).join('')}</select>`}
function printPage(title,css,body){const w=window.open('','_blank');if(!w){alert('Your browser blocked the new tab. Allow pop-ups for this site and try again.');return}
  w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${esc(title)}</title><meta name="viewport" content="width=device-width,initial-scale=1"><style>@page{size:letter;margin:.4in}body{margin:0;font-family:Arial,Helvetica,sans-serif;color:#111}${css}
    .bar{position:sticky;top:0;background:#eee;padding:8px;text-align:center}.bar button{font:inherit;font-weight:700;padding:8px 14px}@media print{.bar{display:none}}</style></head><body><div class="bar"><button onclick="print()">Print</button></div>${body}<script>setTimeout(function(){print()},500)<\/script></body></html>`);
  w.document.close()}
function gHead(k,g){const t=TEAMS[k];return {t,opp:g.opp||'TBD',date:longD(g.date),start:g.time?t12(g.time):'TBD',field:g.field||'',line:g.ha==='AWAY'?'Bottom line (away)':'Top line (home)'}}
// The league's own "Pylon-2-Pylon Youth Flag Football Line Up Card", four to a page like the P2P printable:
// last names, numbers, X in "Quarters Did Not Play", and O / D / AP in the All Play Quarter.
function printLineup(k,g,ids,sit){const {t,opp,date}=gHead(k,g);const N=ids.length,ap=allPlay(N)&&N<=2*SIDE;
  const R=roster(k).filter(p=>ids.includes(p.id)).sort((a,b)=>(+a.num||99)-(+b.num||99)||a.n.localeCompare(b.n));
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
  printPage(`Line up card ${t.short} ${t.grade} vs ${opp}`,`@page{size:letter;margin:.3in}.pg{display:grid;grid-template-columns:1fr 1fr;grid-template-rows:1fr 1fr;gap:.25in;height:10.3in}
    .lc{border:1px solid #999;padding:6px 8px;font-family:Georgia,'Times New Roman',serif;display:flex;flex-direction:column;overflow:hidden}
    h1{font-size:13.5px;text-align:center;margin:0;font-weight:900}h2{font-size:10.5px;text-align:center;margin:0 0 4px;font-weight:700}
    .ln{display:flex;align-items:flex-end;gap:6px;font-size:10.5px;margin:2px 0}.ln b{width:78px;text-align:right;flex:none}.ln span{flex:1;border-bottom:1px solid #111;font-family:Arial,sans-serif;font-weight:700;min-height:13px;padding-left:4px}
    .dv b{font-size:9px}.key{font-size:8.5px;text-align:right;font-family:Arial,sans-serif;font-weight:700;margin:2px 0}
    .rs,.sc{width:100%;border-collapse:collapse;font-size:10.5px;margin-top:4px}.rs th,.rs td,.sc th,.sc td{border:1px solid #111;padding:1px 3px}
    .rs th{font-size:8.5px;font-weight:700}.rs th.nm{text-align:left;font-size:10px}.rs td.nm{font-family:Arial,sans-serif;font-weight:700;height:15px}
    .rs .no{width:30px;text-align:center;font-family:Arial,sans-serif}.rs .q{width:22px;text-align:center;font-family:Arial,sans-serif;font-weight:800}
    .sc{margin-top:auto}.sc th{font-size:8px;font-weight:400}.sc td{height:11px}.sc td.l{font-size:8.5px;font-variant:small-caps;width:80px}`,
    `<div class="pg">${one+one+one+one}</div>`)}
function printPlan(k,g,ids,sit,pos,plan){const {t,opp,date,start,field}=gHead(k,g);const nm=id=>first((roster(k).find(p=>p.id===id)||{n:'—'}).n);
  const lines=s=>String(s||'').split('\n').map(x=>x.trim()).filter(Boolean);
  const chart=(slots,lab)=>`<table class="ch"><thead><tr><th>${lab}</th>${QS.map(q=>`<th>Q${q}</th>`).join('')}</tr></thead><tbody>${slots.map(s=>`<tr><td class="p">${plab(s)}</td>${QS.map(q=>`<td>${esc(((pos[q]||{})[s]&&nm(pos[q][s]))||'')}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  const sits=QS.map(q=>`<td>${ids.filter(id=>(sit[id]||{})[q]==='S').map(nm).map(esc).join(', ')||'—'}</td>`).join('');
  const box=(h,L)=>`<div class="bx"><h3>${h}</h3>${L.length?'<ul>'+L.map(x=>`<li>${esc(x)}</li>`).join('')+'</ul>':'<div class="blank"></div>'}</div>`;
  printPage(`Game plan ${t.short} ${t.grade} vs ${opp}`,`h1{font-size:22px;margin:0}.sub{color:#444;font-size:13px;margin-bottom:8px}.two{display:grid;grid-template-columns:1fr 1fr;gap:10px}
    .ch{width:100%;border-collapse:collapse;font-size:13px}.ch th,.ch td{border:1px solid #333;padding:4px;text-align:center}.ch th{background:#eee}.ch td.p{font-weight:900;background:#f6f6f6}
    .sit{width:100%;border-collapse:collapse;font-size:12px;margin-top:8px}.sit td,.sit th{border:1px solid #333;padding:4px}.bx{border:1px solid #333;border-radius:6px;padding:6px 10px;margin-top:8px}.bx h3{margin:0;font-size:12px;letter-spacing:.1em;text-transform:uppercase}
    .bx ul{margin:4px 0 2px 18px;padding:0;font-size:13px}.blank{height:40px}`,
    `<h1>${esc(t.short)} ${esc(t.grade)} ${g.ha==='AWAY'?'@':'vs'} ${esc(opp)}</h1><div class="sub">${esc(date)} · starts ${esc(start)}${field?' · Field '+esc(field):''} · ${ids.length} players</div>
     <div class="two">${chart(OFFP,'Offense')}${chart(DEFP,'Defense')}</div>
     <table class="sit"><tr><th>Sitting</th>${QS.map(q=>`<th>Q${q}</th>`).join('')}</tr><tr><td></td>${sits}</tr></table>
     <div class="two">${box('Three keys',lines(plan.keys))}${box('About them',lines(plan.opp))}</div>
     <div class="two">${box('Offense: plays to call',lines(plan.off))}${box('Defense',lines(plan.def))}</div>${box('Notes',lines(plan.notes))}`)}

/* ---------- parent game-night card (picture) ---------- */
let h2cP=null;
function loadH2C(){if(window.html2canvas)return Promise.resolve();if(!h2cP)h2cP=new Promise((res,rej)=>{const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js';s.onload=res;s.onerror=()=>{h2cP=null;rej(new Error('Couldn’t load the picture maker.'))};document.head.appendChild(s)});return h2cP}
function parentCardHtml(k,g,note){const t=TEAMS[k],arr=+((H.tinfo[k]||{}).arrive||0);const ab=g.time&&arr?t12(addMin(g.time,-arr)):'';
  return `<div class="pc" style="--c1:${t.c1};--c2:${t.c2};--on1:${t.on1}"><div class="pc-top"><img src="../${t.path}/logo.png" alt=""><div><div class="pc-k">${esc(t.short)} ${esc(t.grade)} · Game night</div><div class="pc-o">${P2P_LOGO_IMG(g.opp,{grade:t.grade})}${g.ha==='AWAY'?'@':'vs'} ${esc(g.opp||'TBD')}</div></div></div>
    <div class="pc-d">${esc(longD(g.date))}</div>
    <div class="pc-row"><div><span>Starts</span><b>${g.time?esc(t12(g.time)):'TBD'}</b></div>${ab?`<div><span>Arrive by</span><b>${esc(ab)}</b></div>`:''}${g.field?`<div><span>Field</span><b>${esc(g.field)}</b></div>`:''}</div>
    <div class="pc-v">📍 ${esc(g.loc||P2P_VENUE)}, Temecula</div>
    ${note?`<div class="pc-n">${esc(note)}</div>`:''}<div class="pc-f">RSVP in the team app · P2P flag football</div></div>`}
const PCCSS=`.pc{width:1080px;height:1350px;box-sizing:border-box;padding:80px 76px;background:var(--c2);color:#fff;font-family:'Saira Extra Condensed',Impact,Arial,sans-serif;display:flex;flex-direction:column;gap:34px;border-bottom:40px solid var(--c1)}
 .pc-top{display:flex;gap:40px;align-items:center}.pc-top img{width:260px;height:260px;object-fit:contain}.pc-k{font-size:44px;letter-spacing:.12em;text-transform:uppercase;color:var(--c1);font-weight:900}
 .pc-o{font-size:120px;line-height:.95;font-weight:900;text-transform:uppercase;transform:skewX(-9deg)}.pc-d{font-size:70px;font-weight:900;text-transform:uppercase}
 .pc-row{display:flex;gap:26px}.pc-row div{flex:1;background:rgba(255,255,255,.1);border-radius:24px;padding:22px 28px;border-left:12px solid var(--c1)}.pc-row span{display:block;font-size:38px;letter-spacing:.1em;text-transform:uppercase;color:var(--c1)}.pc-row b{font-size:92px;line-height:1}
 .pc-v{font-family:Arial,sans-serif;font-size:40px;font-weight:700}.pc-n{font-family:Arial,sans-serif;font-size:42px;line-height:1.3;background:var(--c1);color:var(--on1);border-radius:24px;padding:26px 32px;font-weight:700}
 .pc-f{margin-top:auto;font-family:Arial,sans-serif;font-size:30px;color:rgba(255,255,255,.7)}`;
async function parentCard(k,g,note){const t=TEAMS[k];const ov=document.createElement('div');ov.className='alertov';
  ov.innerHTML=`<div class="alertbox" style="max-width:560px"><div class="ak" style="color:var(--turfdk)">Parent game-night card</div><h3>${esc(t.short)} ${esc(t.grade)} ${g.ha==='AWAY'?'@':'vs'} ${P2P_LOGO_IMG(g.opp,{grade:t.grade})}${esc(g.opp||'TBD')}</h3>
    <div id="pcPrev" style="text-align:center;color:var(--mute)">Making the picture…</div>
    <div class="f" style="margin-top:10px"><label for="pcT">Headline for News</label><input id="pcT" value="${esc(`🏈 Game night: ${fmtD(g.date)}, starts ${g.time?t12(g.time):'TBD'}`)}"></div>
    <div class="btnrow"><button class="btn" id="pcPost" disabled>Post to News + alert</button><button class="btn ghost" id="pcShare" disabled>Share / save</button><button class="btn ghost" id="pcX">Close</button><span class="small" id="pcM"></span></div></div>`;
  document.body.appendChild(ov);ov.querySelector('#pcX').onclick=()=>ov.remove();
  let url='';
  try{await loadH2C();if(document.fonts&&document.fonts.ready)await document.fonts.ready;
    const off=document.createElement('div');off.style.cssText='position:fixed;left:-20000px;top:0';off.innerHTML=`<style>${PCCSS}</style>`+parentCardHtml(k,g,note);document.body.appendChild(off);
    const c=await html2canvas(off.querySelector('.pc'),{scale:1,backgroundColor:t.c2,useCORS:true,logging:false});off.remove();url=c.toDataURL('image/jpeg',.88);
    ov.querySelector('#pcPrev').innerHTML=`<img src="${url}" alt="Game-night card" style="width:100%;max-width:360px;border-radius:12px">`;
    ov.querySelector('#pcPost').disabled=false;ov.querySelector('#pcShare').disabled=false}catch(e){ov.querySelector('#pcPrev').textContent=e.message||String(e);return}
  const name=`${t.short}-${t.grade.replace('/','')}-game-${g.date}.jpg`;
  ov.querySelector('#pcShare').onclick=async()=>{const blob=await (await fetch(url)).blob();const f=new File([blob],name,{type:'image/jpeg'});
    if(navigator.canShare&&navigator.canShare({files:[f]})){try{await navigator.share({files:[f]})}catch(e){}return}
    const a=document.createElement('a');a.href=url;a.download=name;a.click()};
  ov.querySelector('#pcPost').onclick=async()=>{const b=ov.querySelector('#pcPost');b.disabled=true;ov.querySelector('#pcM').textContent=' Posting…';
    try{const thumb=await new Promise(res=>{const im=new Image();im.onload=()=>{const c=document.createElement('canvas');c.width=288;c.height=360;c.getContext('2d').drawImage(im,0,0,288,360);res(c.toDataURL('image/jpeg',.7))};im.src=url});
      const arr=+((H.tinfo[k]||{}).arrive||0);
      await savePost({kind:'reminder',teams:[k],title:ov.querySelector('#pcT').value,body:[`${g.ha==='AWAY'?'@':'vs'} ${g.opp||'TBD'} · ${longD(g.date)}`,`Starts ${g.time?t12(g.time):'TBD'}${g.time&&arr?' · arrive by '+t12(addMin(g.time,-arr)):''}${g.field?' · Field '+g.field:''}`,`${g.loc||P2P_VENUE}, Temecula`,note].filter(Boolean).join('\n'),pinned:false,notify:true,files:[{name,pages:[url],thumbData:thumb}]});
      ov.querySelector('#pcM').textContent=' Posted ✔';setTimeout(()=>ov.remove(),900)}catch(e){b.disabled=false;ov.querySelector('#pcM').textContent=' Didn’t post: '+(e.code||e.message)}}}
