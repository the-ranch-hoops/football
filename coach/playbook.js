/* ===== Coaches' Hub: Playbook =====
   Numbered offensive plays, defensive calls and line checks for each team, each with a field diagram the coach
   draws (drag players, tap out routes). Starts from the Fall 2026 lists in the Buffaloes Film Pads (names only:
   the diagrams and notes are yours to add). Prints a call sheet and play cards; Practice and Game day use the numbers.
   Stored coach-only in teams/<k>/hub/playbook: {plays:[{id,num,name,side:'O'|'D'|'X',form,desc,reads,dg}]}. */
const PB={data:{},on:{},side:LS.get('pb.side','O'),q:'',sel:null,tool:'move',kind:'route',drag:null,form:''};
// Fall 2026 lists from the Film Pads (same text in both pads; the 3/4 pad uses P34, the 5/6 pad P56).
const PB_P34=['BASE LEFT','BASE LEFT - PA BOOT RIGHT - FLOOD','BASE LEFT - FLIPPER RPO','BASE LEFT - FLIPPER - REV/FAKE RIGHT','BASE LEFT - MOTION - CHEETAH','BASE RIGHT','QUADS - BLITZ BEATER L','QUADS - BLITZ BEATER X','QUADS - BLITZ BEATER Y','QUADS - X UNDER','QUADS - Y UNDER','TRIPS RIGHT - COMEBACK','TRIPS LEFT - COMEBACK','TRIPS LEFT - BUNCH - AUSSIE - BLITZ BEATER','BASE RIGHT - GEORGIA','DOUBLE BASE - FLIPPER - Y','DOUBLE BASE - FLIPPER - X','SPLIT - FLIPPER - REVERSE RY','BASE RIGHT - FLIPPER RPO','BASE RIGHT - REVERSE','BASE RIGHT - MOTION - CHEETAH','BASE RIGHT - FLIPPER - REV/FAKE LEFT','BASE RIGHT - PA BOOT LEFT - FLOOD','BASE RIGHT - STRETCH / SLANT','BASE LEFT - REVERSE','BASE LEFT - Y SLANT','BASE - MOTION OUT - PUMP / GO','DOUBLE BASE - CROSSERS - X SMASH','DOUBLE BASE - CROSSERS - Y SMASH','TRIPS RIGHT - BANANA','TRIPS RIGHT - CIRCLE','TRIPS RIGHT - FLAG','TRIPS RIGHT - JET SWEEP LEFT','TRIPS RIGHT - SCREEN RIGHT','TRIPS RIGHT - COWBOY BOOT','TRIPS LEFT - BANANA','TRIPS LEFT - FLAG','TRIPS LEFT - JET SWEEP RIGHT','TRIPS LEFT - SCREEN LEFT','TRIPS LEFT - MOTION - REVERSE','QUADS - TWISTER','QUADS - THUNDER','QUADS - LIGHTNING','QUADS - SLOT SEAMS','QUADS - SLOT SCREENS','QUADS - CENTER X','QUADS - BLITZ BEATER R','QUADS - GOAL LINE - RANDY','SPLIT - CROSSERS','SPLIT - CROSSERS R - PA PASS','SPLIT - QUICK RPO RIGHT','SPLIT - QUICK RPO LEFT','BOX - YL CROSS','BOX - XR CROSS','BOX - FILL','WAVE RIGHT','WAVE LEFT','WAVE RIGHT - OPTION','WAVE LEFT - OPTION','TRIPS - DOUBLE PASS RIGHT','TRIPS LEFT - DOUBLE PASS','QUADS - NO MOTION - L JET SWEEP','QUADS - NO MOTION - R JET SWEEP','QUADS - Y2K','QUADS - X2K','QUADS - Y UNDER LATERAL','QUADS - X UNDER LATERAL'];
const PB_P56=['TRIPS RIGHT - FLAG','TRIPS LEFT - FLAG','TRIPS LEFT - BUNCH - BANANA LEFT','TRIPS LEFT - BUNCH - AUSSIE - BLITZ BEATER','TRIPS LEFT - BUNCH - OPTIONS','TRIPS RIGHT - AUSSIE - XR WHIP','BASE RIGHT - AUSSIE - MOTION','BASE LEFT - AUSSIE - MOTION - PA BOOT RIGHT','QUADS - NO MOTION - SONIC TOOTHBRUSH R','QUADS - BLITZ BEATER - L','QUADS - BLITZ BEATER - X','QUADS - BLITZ BEATER - R OPTION 2','QUADS - AUSSIE - WIDE QUICK HITTERS','QUADS - DOUBLE WHIPS','DOUBLE BASE - FAKE PITCH','DOUBLE BASE - FLIPPER - Y','DOUBLE BASE - FLIPPER - X','DOUBLE BASE - CROSSERS'];
const PB_COVS=['RALPHIE','RALPHIE DOG','RALPHIE DBL BOWSER','MAN UNDER','ROBBER','CURRY','CURRY ROBBER','CURRY SHELL','KOBE','ACE','ACE DROP ZONE','ACE CORNER BLITZ','ACE PRESS','Q','Q PREVENT','BUFFALO SOLDIER','EDGE STOP DBL DOG','BUFFALO BILL','BUFFALO NICKEL'];
const PB_RUSH=['DOG','DOUBLE DOG','MIDDLE DOG','BLITZ'];
const PB_CHECKS=['RADDISH','HARD RADDISH','LETTUCE','HARD LETTUCE','MUSTARD','HORSESHOE','RANDY','FOLSOM FIELD','FOLSOM ONLY','AUSSIE','ALASKA'];
const PB_SEED={fbuf34:PB_P34,fbuf56:PB_P56};
const PBSIDE={O:'Offense',D:'Defense',X:'Line checks'};
// Field: 30 yards wide (x 0–300), line of scrimmage at y=110; offense below it, defense above. 10 units = 1 yard.
const LOS=110,OPOS=['X','L','C','Q','R','Y'],DPOS=['FS','SS','DEEP','DOG','BOWSER1','BOWSER2'];
const OSTART={X:[30,116],L:[95,118],C:[150,116],Q:[150,150],R:[205,118],Y:[270,116]};
const DSTART={FS:[150,20],SS:[60,55],DEEP:[240,55],DOG:[150,80],BOWSER1:[110,40],BOWSER2:[190,40]};
const RKIND={route:{lab:'Route',dash:'',w:2.6,col:'#111'},motion:{lab:'Motion',dash:'6 5',w:2.2,col:'#555'},ball:{lab:'Ball / handoff',dash:'2 4',w:3,col:'#b3261e'},rush:{lab:'Rush',dash:'',w:2.6,col:'#b3261e'},zone:{lab:'Zone drop',dash:'4 3',w:2.4,col:'#1d4ed8'}};
function pbSub(k){if(PB.on[k])return;PB.on[k]=FB.db.doc(`teams/${k}/hub/playbook`).onSnapshot(s=>{PB.data[k]=s.exists?s.data():{};if(['playbook','practice','game'].includes(H.view)&&H.k===k)renderSoon()},e=>{PB.data[k]=PB.data[k]||{};if(e&&e.code==='permission-denied'){H.denied=true;banner()}})}
function pbPlays(k){return ((PB.data[k]||{}).plays||[]).slice().sort((a,b)=>(a.side||'').localeCompare(b.side||'')||(+a.num||999)-(+b.num||999)||String(a.name).localeCompare(String(b.name)))}
function pbSave(k,plays){const d={plays,at:Date.now(),by:myName()};PB.data[k]=d;renderSoon();return FB.db.doc(`teams/${k}/hub/playbook`).set(d).catch(e=>toast('Didn’t save: '+(e.code||e.message)))}
function pbForm(name){const s=String(name||'').split(' - ')[0].trim();return s}
function pbDefaultDg(side){const pl={};OPOS.forEach(p=>pl[p]=OSTART[p].slice());if(side==='D'){const deep=((TEAMS[H.k]||{}).grade==='5/6');DPOS.forEach(p=>{pl[p]=DSTART[p].slice();if(deep&&p.startsWith('BOWSER'))pl[p][1]=LOS-100})}return {pl,rt:[]}}
function pbDrawn(p){return !!(p&&p.dg&&((p.dg.rt||[]).length||p.dg.moved))}
function pbSeed(k){const L=[];(PB_SEED[k]||[]).forEach((n,i)=>L.push({id:rid(),num:i+1,name:n,side:'O',form:pbForm(n),desc:'',reads:''}));
  PB_COVS.forEach(n=>L.push({id:rid(),num:'',name:n,side:'D',form:'',desc:'',reads:''}));PB_CHECKS.forEach(n=>L.push({id:rid(),num:'',name:n,side:'X',form:'',desc:'',reads:''}));return L}
const plab2=s=>String(s).replace(/\d$/,'');
// SVG field + players + routes. opt.small: card size; opt.edit: interactive ids.
function pbSvg(p,opt){opt=opt||{};const dg=p.dg||pbDefaultDg(p.side);const pl=dg.pl||pbDefaultDg(p.side).pl;const sel=opt.sel;
  const yard=y=>`<line x1="0" y1="${y}" x2="300" y2="${y}" stroke="#fff" stroke-opacity=".35" stroke-width="1"/>`;
  let g=`<rect x="0" y="0" width="300" height="200" fill="#3d7a46"/>${[30,50,70,90,130,150,170,190].map(yard).join('')}<line x1="0" y1="${LOS}" x2="300" y2="${LOS}" stroke="#fff" stroke-width="2"/>`;
  const rush=p.side==='D'||opt.rushMark,rm=LOS-(((TEAMS[opt.k||H.k]||{}).grade==='5/6')?100:70);if(rush)g+=`<line x1="0" y1="${rm}" x2="300" y2="${rm}" stroke="#ffd54a" stroke-width="1.5" stroke-dasharray="6 5"/>`;
  g+=`<defs><marker id="ah${opt.uid||''}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="context-stroke"/></marker></defs>`;
  (dg.rt||[]).forEach((r,i)=>{const s=pl[r.pos];if(!s||!(r.pts||[]).length)return;const K=RKIND[r.k]||RKIND.route;const pts=[s].concat(r.pts.map(q=>Array.isArray(q)?q:[q.x,q.y]));
    g+=`<polyline points="${pts.map(q=>q.join(',')).join(' ')}" fill="none" stroke="${K.col}" stroke-width="${K.w}" stroke-dasharray="${K.dash}" stroke-linejoin="round" marker-end="url(#ah${opt.uid||''})" ${opt.edit?`data-rt="${i}"`:''}/>`});
  const dot=(pos,xy,def)=>{const on=sel===pos;const lab=plab2(pos);return `<g ${opt.edit?`data-pl="${pos}" style="cursor:grab"`:''}><circle cx="${xy[0]}" cy="${xy[1]}" r="${opt.small?9:11}" fill="${def?'#fff':'var(--c1,#CFB87C)'}" stroke="${on?'#ffd54a':'#111'}" stroke-width="${on?4:1.5}"/>${def?`<text x="${xy[0]}" y="${xy[1]+3.5}" text-anchor="middle" font-size="${lab.length>3?6:9}" font-weight="800" fill="#111" font-family="Arial">${esc(lab.slice(0,4))}</text>`:`<text x="${xy[0]}" y="${xy[1]+3.5}" text-anchor="middle" font-size="10" font-weight="900" fill="var(--on1,#111)" font-family="Arial">${esc(lab)}</text>`}</g>`};
  OPOS.forEach(pos=>{if(pl[pos])g+=p.side==='D'?`<g opacity=".45">${dot(pos,pl[pos],false)}</g>`:dot(pos,pl[pos],false)});
  if(p.side==='D')DPOS.forEach(pos=>{if(pl[pos])g+=dot(pos,pl[pos],true)});
  return `<svg class="fld" viewBox="0 0 300 200" ${opt.edit?'id="pbField"':''} role="img" aria-label="${esc((p.num?p.num+' ':'')+(p.name||''))} diagram">${g}</svg>`}
function pbDiagram(k,id,opt){const p=pbPlays(k).find(x=>x.id===id);return p?pbSvg(p,Object.assign({uid:'d'+id},opt||{})):''}
function pbLabel(p){return `${p.num!==''&&p.num!=null?p.num+' ':''}${p.name||''}`.trim()}

RENDER.playbook=function(){const k=H.k,t=T();pbSub(k);
  if(!PB.data[k]){$('main').innerHTML='<div class="panel">Loading playbook…</div>';return}
  const all=pbPlays(k);
  if(!all.length){const seed=PB_SEED[k];$('main').innerHTML=`<div class="panel"><h2>Playbook <span class="r">${esc(t.short)} ${esc(t.grade)}</span></h2>
     ${seed?`<p>Start from the Fall 2026 ${esc(t.grade)} playbook in your Film Pad: <b>${seed.length} numbered plays</b>, ${PB_COVS.length} defensive calls and ${PB_CHECKS.length} line checks. They come in as names; draw each diagram here when you’re ready.</p><div class="btnrow"><button class="btn" id="pbSeed">Load the Fall 2026 playbook</button></div>`
       :`<p>No plays yet for the ${esc(t.short)}. Add your first play, or copy plays from another team’s playbook (open that team, pick a play, and use <b>Copy to…</b>).</p>`}
     <div class="btnrow"><button class="btn ghost" id="pbNew">+ New play</button>${!seed?`<button class="btn ghost" id="pbSeedD">Add the defensive calls and line checks</button>`:''}</div></div>`;
    if($('pbSeed'))$('pbSeed').onclick=()=>pbSave(k,pbSeed(k));
    if($('pbSeedD'))$('pbSeedD').onclick=()=>pbSave(k,pbSeed(k));
    $('pbNew').onclick=()=>pbNew(k);return}
  const q=PB.q.trim().toLowerCase();const forms=[...new Set(all.filter(p=>p.side==='O').map(p=>p.form||pbForm(p.name)).filter(Boolean))].sort();
  const L=all.filter(p=>p.side===PB.side&&(!q||pbLabel(p).toLowerCase().includes(q)||String(p.num)===q)&&(PB.side!=='O'||!PB.form||(p.form||pbForm(p.name))===PB.form));
  const cur=all.find(p=>p.id===PB.sel);const drawn=all.filter(p=>p.side!=='X'&&pbDrawn(p)).length,total=all.filter(p=>p.side!=='X').length;
  $('main').innerHTML=`<div class="g2w"><div><div class="panel"><h2>Playbook <span class="r">${drawn} of ${total} diagrams drawn</span></h2>
     <div class="chips">${Object.entries(PBSIDE).map(([s,l])=>`<button class="chip ${PB.side===s?'on':''}" data-pbs="${s}">${l} (${all.filter(p=>p.side===s).length})</button>`).join('')}</div>
     ${PB.side==='O'&&forms.length>1?`<div class="chips" style="margin-top:6px"><button class="chip ${!PB.form?'on':''}" data-pbf="">All formations</button>${forms.map(f=>`<button class="chip ${PB.form===f?'on':''}" data-pbf="${esc(f)}">${esc(f)}</button>`).join('')}</div>`:''}
     <div class="btnrow"><input id="pbQ" data-live="1" value="${esc(PB.q)}" placeholder="Search by number or name" style="flex:1;min-width:160px"><button class="btn sm" id="pbNew">+ New ${PB.side==='O'?'play':PB.side==='D'?'call':'check'}</button><button class="btn ghost sm" id="pbSheet">🖨 Call sheet</button><button class="btn ghost sm" id="pbCards">🖨 Play cards</button></div>
     ${PB.side==='D'?`<p class="small">Rush add-ons for any call: ${PB_RUSH.map(esc).join(' · ')} (e.g. “KOBE + DOG”).</p>`:''}
     ${L.length?`<div class="pbgrid">${L.map(p=>`<button class="pbc ${p.id===PB.sel?'on':''}" data-pb="${esc(p.id)}">${p.side!=='X'?pbSvg(p,{small:true,uid:'c'+p.id}):''}<div class="nm">${p.num!==''&&p.num!=null?`<i>${esc(p.num)}</i>`:''}${esc(p.name||'Untitled')}</div>${p.side!=='X'&&!pbDrawn(p)?'<div class="small">Diagram not drawn yet</div>':''}${p.desc?`<div class="small">${esc(p.desc.slice(0,90))}${p.desc.length>90?'…':''}</div>`:''}</button>`).join('')}</div>`:'<p class="small">Nothing matches.</p>'}</div></div>
   <div id="pbCol">${cur?pbEditor(k,cur):`<div class="panel"><h2>Edit a play</h2><p class="small">Pick a play to draw its diagram and add notes. Drag players into the formation, then tap <b>Draw</b>, pick a player and tap the field to lay out his route. The dashed yellow line on defense diagrams is the rush mark.</p></div>`}</div></div>`;
  const on=(s,f)=>document.querySelectorAll(s).forEach(b=>b.onclick=()=>f(b));
  on('[data-pbs]',b=>{PB.side=b.dataset.pbs;LS.set('pb.side',PB.side);PB.form='';renderAll()});
  on('[data-pbf]',b=>{PB.form=b.dataset.pbf;renderAll()});
  on('[data-pb]',b=>{PB.sel=b.dataset.pb;PB.tool='move';PB.pick=null;renderAll();const e=$('pbEd');if(e&&window.innerWidth<900)e.scrollIntoView({behavior:'smooth'})});
  $('pbQ').oninput=()=>{PB.q=$('pbQ').value;clearTimeout(PB.qt);PB.qt=setTimeout(()=>{renderAll();const i=$('pbQ');if(i){i.focus();i.setSelectionRange(i.value.length,i.value.length)}},250)};
  $('pbNew').onclick=()=>pbNew(k);$('pbSheet').onclick=()=>pbSheet(k);$('pbCards').onclick=()=>pbCards(k,L.filter(p=>p.side!=='X'));
  if(cur)pbWire(k,cur)};
function pbNew(k){const all=pbPlays(k);const side=PB.side||'O';const nums=all.filter(p=>p.side==='O').map(p=>+p.num||0);
  const p={id:rid(),num:side==='O'?(nums.length?Math.max(...nums)+1:1):'',name:side==='O'?'NEW PLAY':side==='D'?'NEW CALL':'NEW CHECK',side,form:'',desc:'',reads:''};
  PB.sel=p.id;PB.side=side;pbSave(k,(PB.data[k].plays||[]).concat(p))}
function pbEditor(k,p){const others=H.teams.filter(x=>x!==k);
  return `<div class="panel" id="pbEd"><h2>${esc(PBSIDE[p.side])} <span class="r"><button class="btn ghost sm" id="pbClose">Close</button></span></h2>
   <div class="fields">${p.side==='O'?`<div class="f" style="max-width:90px"><label for="pbNum">No.</label><input id="pbNum" type="number" min="0" value="${esc(p.num)}"></div>`:''}
    <div class="f" style="flex:1"><label for="pbName">Name</label><input id="pbName" value="${esc(p.name||'')}"></div></div>
   ${p.side!=='X'?`<div class="pbtools"><button class="chip ${PB.tool==='move'?'on':''}" data-tool="move">✋ Move players</button><button class="chip ${PB.tool==='draw'?'on':''}" data-tool="draw">✏️ Draw</button>
     ${PB.tool==='draw'?Object.entries(RKIND).filter(([kk])=>p.side==='D'?['rush','zone','route'].includes(kk):kk!=='rush'&&kk!=='zone').map(([kk,v])=>`<button class="chip ${PB.kind===kk?'on':''}" data-kind="${kk}">${v.lab}</button>`).join(''):''}
     <button class="chip" id="pbUndo">↶ Undo line</button><button class="chip" id="pbClear">Clear lines</button><button class="chip" id="pbReset">Reset players</button></div>
    <p class="small" id="pbHint">${PB.tool==='move'?'Drag a player to move him.':PB.pick?`Drawing for <b>${esc(plab2(PB.pick))}</b>: tap the field to add points. Tap another player to start his line.`:'Tap the player whose line you want to draw.'}</p>
    ${pbSvg(p,{edit:true,sel:PB.tool==='draw'?PB.pick:null,uid:'e'})}`:''}
   <div class="f" style="margin-top:8px"><label for="pbDesc">${p.side==='X'?'What it means':'What happens'}</label><textarea id="pbDesc" rows="3" placeholder="${p.side==='O'?'e.g. Jet motion from X, fake to the jet, hand to L':p.side==='D'?'e.g. Man under, FS deep middle, DOG rushes from the mark':'e.g. Flip the play to the C'}">${esc(p.desc||'')}</textarea></div>
   ${p.side!=='X'?`<div class="f" style="margin-top:8px"><label for="pbReads">${p.side==='O'?'Reads / coaching points':'Keys / coaching points'}</label><textarea id="pbReads" rows="2">${esc(p.reads||'')}</textarea></div>`:''}
   <div class="btnrow"><button class="btn sm" id="pbSave">Save</button>${others.length?`<select id="pbTo" aria-label="Copy to team"><option value="">Copy to…</option>${others.map(x=>`<option value="${x}">${esc(TEAMS[x].short)} ${esc(TEAMS[x].grade)}</option>`).join('')}</select>`:''}<button class="btn ghost sm" id="pbDel">Delete</button><span class="small" id="pbMsg"></span></div></div>`}
function pbWire(k,p){const upd=patch=>{const L=(PB.data[k].plays||[]).map(x=>x.id===p.id?Object.assign({},x,patch):x);return pbSave(k,L)};
  const dg=()=>JSON.parse(JSON.stringify(p.dg||pbDefaultDg(p.side)));
  $('pbClose').onclick=()=>{PB.sel=null;renderAll()};
  $('pbSave').onclick=async()=>{const patch={name:$('pbName').value.trim()||p.name,desc:$('pbDesc').value.trim()};if($('pbNum'))patch.num=$('pbNum').value===''?'':+$('pbNum').value;if($('pbReads'))patch.reads=$('pbReads').value.trim();patch.form=p.side==='O'?pbForm(patch.name):'';await upd(patch);toast('Saved')};
  $('pbDel').onclick=()=>{if(!sure($('pbDel')))return;PB.sel=null;pbSave(k,(PB.data[k].plays||[]).filter(x=>x.id!==p.id))};
  if($('pbTo'))$('pbTo').onchange=async()=>{const to=$('pbTo').value;if(!to)return;pbSub(to);const cur=(PB.data[to]||{}).plays||[];
    const copy=Object.assign({},p,{id:rid()});if(copy.side==='O'&&cur.some(x=>x.side==='O'&&+x.num===+copy.num))copy.num=Math.max(0,...cur.filter(x=>x.side==='O').map(x=>+x.num||0))+1;
    await FB.db.doc(`teams/${to}/hub/playbook`).set({plays:cur.concat(copy),at:Date.now(),by:myName()});$('pbMsg').textContent=`Copied to ${TEAMS[to].short} ${TEAMS[to].grade}${copy.num!==p.num?' as #'+copy.num:''}.`};
  if(p.side==='X')return;
  document.querySelectorAll('[data-tool]').forEach(b=>b.onclick=()=>{PB.tool=b.dataset.tool;PB.pick=null;if(PB.tool==='draw'&&p.side==='D'&&!['rush','zone','route'].includes(PB.kind))PB.kind='rush';if(PB.tool==='draw'&&p.side==='O'&&['rush','zone'].includes(PB.kind))PB.kind='route';renderAll()});
  document.querySelectorAll('[data-kind]').forEach(b=>b.onclick=()=>{PB.kind=b.dataset.kind;renderAll()});
  $('pbUndo').onclick=()=>{const d=dg();d.rt=(d.rt||[]);if(PB.pick&&d.rt.length){const last=d.rt[d.rt.length-1];if(last.pts.length>1&&last.pos===PB.pick){last.pts.pop()}else d.rt.pop()}else d.rt.pop();upd({dg:d})};
  $('pbClear').onclick=()=>{const d=dg();d.rt=[];PB.pick=null;upd({dg:d})};
  $('pbReset').onclick=()=>{const d=pbDefaultDg(p.side);d.rt=[];PB.pick=null;upd({dg:d})};
  const svg=$('pbField');const pt=ev=>{const r=svg.getBoundingClientRect();const e=ev.touches?ev.touches[0]:ev;return [Math.round(Math.max(4,Math.min(296,(e.clientX-r.left)/r.width*300))),Math.round(Math.max(4,Math.min(196,(e.clientY-r.top)/r.height*200)))]};
  const myPos=p.side==='D'?DPOS:OPOS;
  svg.addEventListener('pointerdown',ev=>{const g=ev.target.closest('[data-pl]');const pos=g&&g.dataset.pl;
    if(PB.tool==='move'){if(!pos)return;PB.drag={pos,d:dg()};svg.setPointerCapture(ev.pointerId);ev.preventDefault();return}
    if(pos&&myPos.includes(pos)){PB.pick=pos;const d=dg();d.rt=d.rt||[];d.rt.push({pos,k:PB.kind,pts:[]});p.dg=d;renderAll();return}
    if(!PB.pick){$('pbHint').innerHTML='<b>Tap one of your players first</b>, then tap the field.';return}
    const d=dg();d.rt=d.rt||[];let r=d.rt[d.rt.length-1];if(!r||r.pos!==PB.pick){r={pos:PB.pick,k:PB.kind,pts:[]};d.rt.push(r)}{const q=pt(ev);r.pts.push({x:q[0],y:q[1]})}d.rt=d.rt.filter(x=>x.pts.length||x===r);upd({dg:d})});
  svg.addEventListener('pointermove',ev=>{if(!PB.drag)return;const xy=pt(ev);PB.drag.d.pl[PB.drag.pos]=xy;const g=svg.querySelector(`[data-pl="${PB.drag.pos}"]`);if(g){g.querySelector('circle').setAttribute('cx',xy[0]);g.querySelector('circle').setAttribute('cy',xy[1]);g.querySelector('text').setAttribute('x',xy[0]);g.querySelector('text').setAttribute('y',xy[1]+3.5)}});
  const end=()=>{if(!PB.drag)return;const d=PB.drag.d;d.moved=1;PB.drag=null;upd({dg:d})};svg.addEventListener('pointerup',end);svg.addEventListener('pointercancel',end)}
// Call sheet: every number and name on one page, for the sideline (and a wristband-size strip).
function pbSheet(k){const t=TEAMS[k],A=pbPlays(k);const O=A.filter(p=>p.side==='O'),D=A.filter(p=>p.side==='D'),X=A.filter(p=>p.side==='X');
  const col=(h,L)=>L.length?`<div class="cs"><h2>${h}</h2>${L.map(p=>`<div class="r"><b>${esc(p.num)}</b><span>${esc(p.name)}</span></div>`).join('')}</div>`:'';
  printPage(`${t.short} ${t.grade} call sheet`,`.hd{display:flex;align-items:center;gap:10px;border-bottom:4px solid ${t.c1};margin-bottom:6px}.hd img{height:40px}.hd h1{font-size:20px;margin:0}
    .cols{columns:3;column-gap:.25in;font-size:10.5px}.cs{break-inside:auto}.cs h2{font-size:12px;margin:6px 0 2px;letter-spacing:.08em;text-transform:uppercase;break-after:avoid}.r{display:flex;gap:6px;border-bottom:1px solid #ddd;padding:1.5px 0;break-inside:avoid}.r b{width:22px;text-align:right;flex:none}`,
    `<div class="hd"><img src="${new URL("../"+t.path+"/logo.png",location.href).href}" alt=""><h1>${esc(t.short)} ${esc(t.grade)} · call sheet</h1></div><div class="cols">${col('Offense',O)}${col('Defense',D)}${D.length?`<div class="cs"><h2>Rush add-ons</h2>${PB_RUSH.map(r=>`<div class="r"><b></b><span>${esc(r)}</span></div>`).join('')}</div>`:''}${col('Line checks',X)}</div>`)}
// Play cards: six diagrams to a page with notes.
function pbCards(k,L){const t=TEAMS[k];if(!L.length){toast('No plays to print here.');return}
  printPage(`${t.short} ${t.grade} play cards`,`.pg{display:grid;grid-template-columns:1fr 1fr;gap:.2in}.cd{border:1px solid #999;border-radius:6px;padding:6px;break-inside:avoid}.cd h3{margin:0 0 4px;font-size:13px}.cd .s{font-size:10.5px;margin-top:4px}.fld{width:100%}`,
    `<div class="pg">${L.map(p=>`<div class="cd"><h3>${esc(pbLabel(p))}</h3>${pbSvg(p,{small:true,uid:'p'+p.id})}${p.desc?`<div class="s">${esc(p.desc)}</div>`:''}${p.reads?`<div class="s"><i>${esc(p.reads)}</i></div>`:''}</div>`).join('')}</div>`)}
