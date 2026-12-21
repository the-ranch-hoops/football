/* ===== Coaches' Hub: Parents tab =====
   Approve families, post News (with photos/PDFs), see and set RSVPs, team info, arrive-by, weeks off,
   team events and the season guide parents see on the News tab. Forked from the MVYB Hub's Parents tab. */
const PDRAFT={kind:'team',title:'',body:'',teams:null,pinned:false,notify:true,files:[]};
let RSVPV=LS.get('rsvpv','game'),RSVPEDIT=null,KIDEDIT=null,EVEDIT=null;
function rsvpSame(a,b){a=String(a||'').trim().toLowerCase();b=String(b||'').trim().toLowerCase();if(!a||!b)return false;return a===b||a.split(' ')[0]===b.split(' ')[0]&&(a.indexOf(' ')<0||b.indexOf(' ')<0)}
function splitNames(p){return String(p||'').split(/\s*(?:&|\+|\/|,|\band\b)\s*/i).map(x=>x.trim()).filter(Boolean)}
// One answer per player: the family's own answer wins over the coaches' sheet (_coach).
function rsvpMerged(k,ev){const M={},T2=[];
  for(const [id,d] of Object.entries(H.rsvp[k]||{})){const r=d.r&&d.r[ev];if(!r)continue;for(const [p0,v] of Object.entries(r))if(v)for(const p of splitNames(p0))T2.push({p,v,id,cb:d.cb&&d.cb[ev]&&d.cb[ev][p0]||''})}
  T2.sort((a,b)=>((a.id==='_coach')-(b.id==='_coach'))||((b.p.indexOf(' ')>0)-(a.p.indexOf(' ')>0)));
  for(const x of T2){if(Object.values(M).some(y=>rsvpSame(y.n,x.p)))continue;M[x.p.toLowerCase()]={n:x.p,s:x.v,doc:x.id,coach:x.id==='_coach'?(x.cb||'Coach'):x.cb}}
  return M}
function rsvpFind(M,name){return Object.values(M).find(x=>rsvpSame(x.n,name))}
async function rsvpSet(k,ev,name,val){const who=coachWho();
  const fam=(H.members[k]||[]).filter(m=>m.status==='ok').find(m=>(m.players||[]).some(p=>splitNames(p).some(q=>rsvpSame(q,name))));const ops=[];
  if(fam){const pn=fam.players.find(p=>rsvpSame(p,name))||fam.players.find(p=>splitNames(p).some(q=>rsvpSame(q,name)));ops.push(FB.fs.doc(`teams/${k}/rsvp/${fam.id}`).set({r:{[ev]:{[pn]:val||''}},cb:{[ev]:{[pn]:val?who:''}}},{merge:true}))}
  const cd=(H.rsvp[k]||{})._coach;const old=cd&&cd.r&&cd.r[ev]?Object.keys(cd.r[ev]).filter(p=>rsvpSame(p,name)):[];
  if(fam){if(old.length)ops.push(FB.fs.doc(`teams/${k}/rsvp/_coach`).set({r:{[ev]:Object.fromEntries(old.map(p=>[p,'']))},cb:{[ev]:Object.fromEntries(old.map(p=>[p,'']))}},{merge:true}))}
  else ops.push(FB.fs.doc(`teams/${k}/rsvp/_coach`).set({by:'Coaches',at:Date.now(),r:{[ev]:{[name]:val||''}},cb:{[ev]:{[name]:val?who:''}}},{merge:true}));
  await Promise.all(ops)}

/* attachments: photos shrink to phone size; PDFs become page pictures (and keep the PDF if it's small) */
async function imgToJpeg(src,max,q){const im=await createImageBitmap(src);const sc=Math.min(1,max/Math.max(im.width,im.height));const c=document.createElement('canvas');c.width=Math.round(im.width*sc);c.height=Math.round(im.height*sc);const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(im,0,0,c.width,c.height);return c.toDataURL('image/jpeg',q)}
async function prepFile(f){
  if(f.type.startsWith('image/')){let d=await imgToJpeg(f,1600,.82);if(d.length>900000)d=await imgToJpeg(f,1200,.7);return {name:f.name,pages:[d],thumbData:await imgToJpeg(f,360,.7)}}
  if(f.type==='application/pdf'){if(!window.pdfjsLib)throw new Error('PDF reader didn’t load');pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
    const buf=await f.arrayBuffer();const doc=await pdfjsLib.getDocument({data:buf.slice(0)}).promise;const pages=[];let thumb='';
    for(let i=1;i<=Math.min(doc.numPages,8);i++){const pg=await doc.getPage(i);const vp=pg.getViewport({scale:1});const sc=Math.min(2.2,1500/Math.max(vp.width,vp.height));const v2=pg.getViewport({scale:sc});const c=document.createElement('canvas');c.width=v2.width;c.height=v2.height;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);await pg.render({canvasContext:x,viewport:v2}).promise;let d=c.toDataURL('image/jpeg',.8);if(d.length>900000)d=c.toDataURL('image/jpeg',.6);pages.push(d);if(i===1){const t=document.createElement('canvas');const ts=360/Math.max(c.width,c.height);t.width=c.width*ts;t.height=c.height*ts;t.getContext('2d').drawImage(c,0,0,t.width,t.height);thumb=t.toDataURL('image/jpeg',.7)}}
    let pdf='';if(f.size<650000)pdf=await new Promise(r=>{const fr=new FileReader();fr.onload=()=>r(fr.result);fr.readAsDataURL(f)});
    return {name:f.name,pages,thumbData:thumb,pdfData:pdf,more:doc.numPages>8?doc.numPages-8:0}}
  throw new Error('only photos and PDFs')}

// Season guide items, same keys and defaults as app/team.js (the team app). "" hides an item.
const GUIDE_KEYS=[['games','Game nights'],['homeaway','Home or away'],['fmt','Game format'],['time','Playing time'],['ball','Ball'],['bring','What to bring'],['practice','Practices'],['stands','On the sideline']];

RENDER.parents=function(){const k=H.k,t=T(),url=SITE_BASE+t.path+'/';const M=H.members[k]||[],pend=M.filter(m=>m.status==='pending'),ok=M.filter(m=>m.status==='ok');const ti=H.tinfo[k]||{};
  if(!PDRAFT.teams||!PDRAFT.teams.every(x=>H.teams.includes(x)))PDRAFT.teams=[k];
  const today=ymd(new Date());const upc=feedFor(k).events.filter(e=>e.date>=today&&!e.cancelled);
  const nG=upc.filter(e=>e.type==='game').length,nP=upc.length-nG;const evs=upc.filter(e=>RSVPV==='game'?e.type==='game':e.type!=='game').slice(0,6);
  const R=roster(k).map(p=>p.n);
  $('main').innerHTML=`<div class="g2w"><div>
   <div class="panel"><h2>${esc(t.short)} ${esc(t.grade)} team app <span class="r">what parents install</span></h2>
     <div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap"><div id="paQR" style="background:#fff;padding:8px;border-radius:8px"></div><div style="flex:1;min-width:200px">
     <div class="small" style="word-break:break-all"><a href="${url}" target="_blank" rel="noopener">${esc(url)}</a></div>
     <div class="btnrow"><a class="btn sm" href="${url}" target="_blank" rel="noopener"><img class="ic" src="../app/ic/parentview.png" alt=""> View as parent</a><button class="btn sm" id="paShare">Share link</button><button class="btn ghost sm" id="paCopy">Copy invite text</button></div>
     <div class="small" id="paMsg">Parents open the link, sign in, and ask to join. You approve them here.</div></div></div>
     <h3 class="pbg">Join requests ${pend.length?`(${pend.length})`:''}</h3>
     ${pend.length?pend.map(m=>`<div class="mrow"><div><b>${esc(m.name)}</b> <span class="small">${esc(m.rel||'')} of ${esc((m.players||[]).join(', '))}</span><div class="small">${esc(m.email||'')}${m.phone?' · '+esc(m.phone):''}</div>${R.length&&(m.players||[]).some(p=>!R.some(r=>rsvpSame(r,p)))?'<div class="small warn">Player name doesn’t match the roster. Double-check.</div>':''}</div><div class="nw"><button class="btn sm" data-ok="${esc(m.id)}">Approve</button><button class="btn ghost sm" data-no="${esc(m.id)}">Decline</button></div></div>`).join(''):'<p class="small">No one waiting.</p>'}
     <h3 class="pbg">Families (${ok.length})</h3>
     ${ok.length?ok.sort((a,b)=>String((a.players||[''])[0]).localeCompare(String((b.players||[''])[0]))).map(m=>`<div class="mrow"><div><b>${esc((m.players||[]).join(', '))}</b> <span class="small">· ${esc(m.name)} (${esc(m.rel||'')})</span><div class="small">${esc(m.email||'')}${m.phone?' · <a href="tel:'+esc(m.phone)+'">'+esc(m.phone)+'</a>':''}</div></div><span class="nw"><button class="btn ghost sm" data-kid="${esc(m.id)}">Edit players</button><button class="btn ghost sm" data-rm="${esc(m.id)}">Remove</button></span></div>
       ${KIDEDIT===m.id?`<div class="edit"><label class="small" for="kidIn">Players for ${esc(m.name)}, one per line (first and last name):</label><textarea id="kidIn" rows="3">${esc((m.players||[]).join('\n'))}</textarea><div class="btnrow"><button class="btn sm" data-kidsave="${esc(m.id)}">Save</button><button class="btn ghost sm" data-kid="${esc(m.id)}">Cancel</button><span class="small" id="kidMsg">Their old replies carry over to the new names.</span></div></div>`:''}`).join(''):'<p class="small">Nobody yet. Share the link with your parents group.</p>'}
     ${R.length?`<div class="small" style="margin-top:8px"><b>No family signed up yet:</b> ${R.filter(r=>!ok.some(m=>(m.players||[]).some(p=>splitNames(p).some(q=>rsvpSame(q,r))))).map(esc).join(', ')||'everyone’s in ✔'}</div>`:''}
   </div>
   <div class="panel"><h2>Who’s coming <span class="r">from parents’ RSVPs</span></h2>
     <div class="btnrow" style="margin:0 0 10px"><button class="btn sm ${RSVPV==='game'?'':'ghost'}" data-rv="game">🏈 Games (${nG})</button><button class="btn sm ${RSVPV!=='game'?'':'ghost'}" data-rv="practice">Practices & events (${nP})</button></div>
     <p class="small" style="margin:0 0 8px">Got a text or a heads-up in person? Tap <b>Mark players</b> and set it yourself. It shows in that family’s app too, and they can still change it. Game day uses these answers for attendance.</p>
     ${evs.length?evs.map(e=>{const Mg=rsvpMerged(k,e.id),c={y:[],m:[],n:[]};Object.values(Mg).forEach(x=>c[x.s]&&c[x.s].push(x.n+(x.coach?' *':'')));const no=R.filter(r=>!rsvpFind(Mg,r));const open=RSVPEDIT===e.id;
       return `<div class="mrow" style="display:block"><div style="display:flex;justify-content:space-between;gap:8px;align-items:center"><div><b>${e.type==='game'?'Game '+(e.ha==='HOME'?'vs ':'@ ')+esc(e.oppShort||'TBD'):e.type==='event'?esc(e.title):'Practice'}</b> <span class="small">${fmtD(e.date)} · ${e.type==='game'?'starts ':''}${t12(e.start||e.at)}</span></div><button class="btn sm ${open?'':'ghost'}" data-rme="${esc(e.id)}">${open?'Done':'✎ Mark players'}</button></div>
        <div class="small"><span style="color:var(--ok)">✔ ${c.y.length}</span> ${c.y.map(esc).join(', ')}</div>${c.m.length?`<div class="small"><span style="color:var(--maybe)">? ${c.m.length}</span> ${c.m.map(esc).join(', ')}</div>`:''}${c.n.length?`<div class="small"><span style="color:var(--bad)">✕ ${c.n.length}</span> ${c.n.map(esc).join(', ')}</div>`:''}${no.length?`<div class="small">No reply: ${no.map(esc).join(', ')}</div>`:''}
        ${open?`<div style="margin-top:8px">${R.map(r=>{const x=rsvpFind(Mg,r),v=x?x.s:'';return `<div class="mrow"><span>${esc(r)}${x&&x.coach?` <span class="small">· set by ${esc(x.coach)}</span>`:''}</span><span class="nw">${[['y','Going'],['m','Maybe'],['n','Out']].map(([s,l])=>`<button class="btn sm ${v===s?'':'ghost'}" data-rset="${esc(e.id)}" data-rp="${esc(r)}" data-rv2="${s}">${l}</button>`).join('')}</span></div>`}).join('')}<div class="small" id="rsMsg">Tap the same answer again to clear it.</div></div>`:''}</div>`}).join(''):`<p class="small">No upcoming ${RSVPV==='game'?'games':'practices'} on the schedule yet.</p>`}
   </div></div>
   <div>
   <div class="panel"><h2>Post to parents <span class="r">News · alerts</span></h2>
     <div class="fields">
      <div class="f w2"><label for="pzKind">Type</label><select id="pzKind">${Object.entries({team:'Team news',league:'League news',picture:'Picture day',change:'Schedule change',reminder:'Reminder',game:'Game recap'}).map(([a,b])=>`<option value="${a}" ${PDRAFT.kind===a?'selected':''}>${b}</option>`).join('')}</select></div>
      <div class="f w2"><label>Send to</label><div class="chips">${H.teams.map(x=>`<button class="chip ${PDRAFT.teams.includes(x)?'on':''}" data-pt="${x}">${esc(TEAMS[x].short)} ${esc(TEAMS[x].grade)}</button>`).join('')}</div></div>
      <div class="f w4"><label for="pzTitle">Headline</label><input id="pzTitle" value="${esc(PDRAFT.title)}" placeholder="First practice is Tuesday"></div>
      <div class="f w4"><label for="pzBody">Message</label><textarea class="big" id="pzBody" placeholder="What parents need to know.">${esc(PDRAFT.body)}</textarea></div>
      <div class="f w4"><label>Attachments (photos or PDFs)</label><label class="btn ghost sm" style="cursor:pointer">📎 Add files<input type="file" id="pzFiles" accept="image/*,application/pdf" multiple hidden></label>
        <div class="chips" id="pzFl" style="margin-top:6px">${PDRAFT.files.map((f,i)=>`<span class="chip on">${esc(f.name)} <button class="x" data-fx="${i}" aria-label="Remove">×</button></span>`).join('')}</div><div class="small" id="pzFm"></div></div>
      <div class="f w4" style="display:flex;gap:18px;flex-wrap:wrap"><label class="ck"><input type="checkbox" id="pzPin" ${PDRAFT.pinned?'checked':''}> Pin to the top</label><label class="ck"><input type="checkbox" id="pzNot" ${PDRAFT.notify?'checked':''}> Send a phone alert</label></div>
     </div><div class="btnrow"><button class="btn" id="pzGo">Post</button><span class="small" id="pzMsg"></span></div>
     <h3 class="pbg">Posted to ${esc(t.short)} ${esc(t.grade)}</h3>
     ${(H.posts[k]||[]).length?H.posts[k].map(p=>`<div class="mrow"><div><span class="small" style="font-weight:800;text-transform:uppercase;letter-spacing:.06em">${esc(p.kind)}${p.pinned?' · 📌':''}</span><div><b>${esc(p.title)}</b></div><div class="small">${esc((p.body||'').slice(0,120))}${(p.files||[]).length?' · 📎 '+p.files.length:''}</div></div><span class="nw"><button class="btn ghost sm" data-pin="${esc(p.id)}">${p.pinned?'Unpin':'Pin'}</button><button class="btn ghost sm" data-del="${esc(p.id)}">Delete</button></span></div>`).join(''):'<p class="small">Nothing posted yet.</p>'}
   </div>
   <div class="panel"><h2>Team info <span class="r">parents’ Team tab</span></h2>
     <textarea class="big" id="paInfo" placeholder="Snack schedule, what to bring, how to reach the coaches…">${esc(ti.info||'')}</textarea>
     <div class="btnrow"><button class="btn sm" id="paInfoS">Save</button><span class="small" id="paInfoM"></span></div>
     <h3 class="pbg">Arrival before games</h3>
     <select id="paArr" style="max-width:220px">${['',10,15,20,25,30,45].map(n=>`<option value="${n}" ${String(ti.arrive||'')===String(n)?'selected':''}>${n?n+' minutes early':'Don’t show'}</option>`).join('')}</select> <span class="small">Shows as “arrive by 5:30 PM” on every game.</span>
     <h3 class="pbg">Weeks off</h3><p class="small">No practice and/or no game for these dates. Parents see them on their calendar.</p>
     ${(ti.off||[]).map((o,i)=>`<div class="mrow"><div><b>${esc(o.label||'Off')}</b> <span class="small">${fmtD(o.from)} – ${fmtD(o.to)} · ${o.scope==='practice'?'no practice':o.scope==='games'?'no game':'no practice or game'}</span></div><button class="btn ghost sm" data-offx="${i}">Remove</button></div>`).join('')||'<p class="small">None set.</p>'}
     <div class="fields" style="margin-top:8px"><div class="f w2"><label for="paOffL">What it is</label><input id="paOffL" placeholder="Spring break"></div><div class="f"><label for="paOffF">From</label><input type="date" id="paOffF"></div><div class="f"><label for="paOffT">To</label><input type="date" id="paOffT"></div>
      <div class="f w2"><label for="paOffS">Applies to</label><select id="paOffS"><option value="all">No practice or game</option><option value="practice">No practice</option><option value="games">No game</option></select></div></div>
     <div class="btnrow"><button class="btn sm" id="paOffAdd">Add week off</button>${H.teams.length>1?'<label class="ck"><input type="checkbox" id="paOffAll"> All my teams</label>':''}<span class="small" id="paOffM"></span></div>
     <h3 class="pbg">Team events</h3><p class="small">Picture day, parties, end-of-season celebration. They show on parents’ schedule with RSVP, Directions and Add to calendar, and get a reminder at 7 PM the night before.</p>
     ${(ti.events||[]).map(e=>`<div class="mrow"><div><b>${esc(e.title)}</b> <span class="small">${fmtD(e.date)} · ${t12(e.at)}${e.end?' – '+t12(e.end):''}${e.loc?' · '+esc(e.loc):''}</span></div><span class="nw"><button class="btn ghost sm" data-eve="${esc(e.id)}">Edit</button><button class="btn ghost sm" data-evx="${esc(e.id)}">Remove</button></span></div>`).join('')||'<p class="small">None yet.</p>'}
     ${(()=>{const e=(ti.events||[]).find(x=>x.id===EVEDIT)||{};return `<div class="fields" style="margin-top:8px"><div class="f w2"><label for="paEvT">What it is</label><input id="paEvT" value="${esc(e.title||'')}" placeholder="End-of-season party"></div><div class="f"><label for="paEvD">Date</label><input type="date" id="paEvD" value="${esc(e.date||'')}"></div><div class="f"><label for="paEvS">Starts</label><input type="time" id="paEvS" value="${esc(e.at||'')}"></div>
      <div class="f"><label for="paEvE">Ends (optional)</label><input type="time" id="paEvE" value="${esc(e.end||'')}"></div><div class="f w2"><label for="paEvL">Where</label><input id="paEvL" value="${esc(e.loc||'')}"></div><div class="f"><label for="paEvA">Address (optional)</label><input id="paEvA" value="${esc(e.addr||'')}"></div>
      <div class="f w4"><label for="paEvN">Note for parents (optional)</label><textarea id="paEvN" rows="2">${esc(e.note||'')}</textarea></div></div>
     <div class="btnrow"><button class="btn sm" id="paEvAdd">${EVEDIT?'Save changes':'Add event'}</button>${EVEDIT?'<button class="btn ghost sm" id="paEvCx">Cancel edit</button>':''}${!EVEDIT&&H.teams.length>1?'<label class="ck"><input type="checkbox" id="paEvAll"> All my teams</label>':''}<label class="ck"><input type="checkbox" id="paEvNews" ${EVEDIT?'':'checked'}> Also post to News (sends an alert)</label><span class="small" id="paEvM"></span></div>`})()}
   </div>
   <div class="panel"><h2>Season guide <span class="r">top of parents’ News tab</span></h2>
     <p class="small">Each line has a default. Rewrite any of them for ${esc(t.short)} ${esc(t.grade)}, or clear one to hide it. “Key dates” fills itself in from the schedule.</p>
     ${GUIDE_KEYS.map(([g,l])=>{const has=Object.prototype.hasOwnProperty.call(ti.guide||{},g);return `<div class="f" style="margin-top:8px"><label for="gd_${g}">${esc(l)}${has?' <span class="small">(edited · <button class="lk" data-gdr="${g}">use default</button>)</span>':''}</label><textarea id="gd_${g}" rows="2" placeholder="${g==='ball'?'Hidden. Add the ball size if the league tells you.':'Hidden for this team.'}">${esc(has?ti.guide[g]:guideDefault(g))}</textarea></div>`}).join('')}
     <h3 class="pbg">Extra items</h3><p class="small">One per line: <code>Title: text</code></p>
     <textarea id="gdX" rows="3" placeholder="Flags: wear the flag belt over the jersey, never tucked in.">${esc((ti.guideExtra||[]).map(x=>(x.t?x.t+': ':'')+(x.b||'')).join('\n'))}</textarea>
     <div class="btnrow"><button class="btn sm" id="gdSave">Save season guide</button><span class="small" id="gdM"></span></div>
   </div></div></div>`;
  try{if(window.QRCode)new QRCode($('paQR'),{text:url,width:112,height:112,correctLevel:QRCode.CorrectLevel.M});else $('paQR').remove()}catch(e){}
  const invite=`${t.name} ${t.grade} flag football parents: our team app is live! Schedule, practice changes, RSVPs and game-night alerts, all in one place.\n\n1) Open: ${url}\n2) Sign in, fill in your name and your player's name, and tap "Ask to join." We'll approve you.\n3) Once approved, tap the "Me" tab, then "Turn on alerts," then "Allow."\n\nOPTIONAL: add it to your Home Screen so it opens like an app.\niPhone users: you need this step to get alerts. Add it first, then sign in from the new icon.\niPhone (Safari): tap Share (the square with the up arrow; or ••• next to the address bar, then Share) → "Add to Home Screen" → leave "Open as Web App" on → "Add."\nAndroid (Chrome): tap ⋮ (top right) → "Add to Home screen" (or "Install app") → "Install."\n\n— ${coachWho()}`;
  $('paShare').onclick=async()=>{try{if(navigator.share)await navigator.share({title:t.short+' '+t.grade+' team app',text:invite,url});else{await navigator.clipboard.writeText(invite);$('paMsg').textContent='Invite copied.'}}catch(e){}};
  $('paCopy').onclick=async()=>{try{await navigator.clipboard.writeText(invite);$('paMsg').textContent='Invite text copied. Paste it in your parents group text.'}catch(e){$('paMsg').textContent=invite}};
  const on=(sel,f)=>document.querySelectorAll(sel).forEach(b=>b.onclick=()=>f(b));
  on('[data-ok]',b=>FB.db.doc(`teams/${k}/members/${b.dataset.ok}`).update({status:'ok',okBy:H.me,okAt:Date.now()}));
  on('[data-no]',b=>FB.db.doc(`teams/${k}/members/${b.dataset.no}`).update({status:'no'}));
  on('[data-rm]',b=>{if(!sure(b))return;FB.db.doc(`teams/${k}/members/${b.dataset.rm}`).delete();FB.db.doc(`teams/${k}/directory/${b.dataset.rm}`).delete().catch(()=>{})});
  on('[data-kid]',b=>{KIDEDIT=KIDEDIT===b.dataset.kid?null:b.dataset.kid;renderAll()});
  on('[data-kidsave]',async b=>{const id=b.dataset.kidsave;const names=$('kidIn').value.split(/\n|,/).map(x=>x.trim()).filter(Boolean);if(!names.length){$('kidMsg').textContent='Add at least one player.';return}
    b.disabled=true;try{await FB.fs.doc(`teams/${k}/members/${id}`).set({players:names},{merge:true});
      const d=(H.rsvp[k]||{})[id];if(d&&d.r){const r={};for(const [ev,o] of Object.entries(d.r)){const nx={};for(const [p0,v] of Object.entries(o||{})){if(names.includes(p0))continue;nx[p0]='';for(const q of splitNames(p0)){const n=names.find(x=>rsvpSame(x,q));if(n&&!o[n])nx[n]=v}}if(Object.keys(nx).length)r[ev]=nx}
        if(Object.keys(r).length)await FB.fs.doc(`teams/${k}/rsvp/${id}`).set({r},{merge:true})}
      KIDEDIT=null;renderAll()}catch(err){b.disabled=false;$('kidMsg').textContent='Didn’t save ('+(err.code||'error')+').'}});
  on('[data-rv]',b=>{RSVPV=b.dataset.rv;LS.set('rsvpv',RSVPV);renderAll()});
  on('[data-rme]',b=>{RSVPEDIT=RSVPEDIT===b.dataset.rme?null:b.dataset.rme;renderAll()});
  on('[data-rset]',async b=>{const ev=b.dataset.rset,p=b.dataset.rp,v=b.dataset.rv2;const x=rsvpFind(rsvpMerged(k,ev),p);b.disabled=true;try{await rsvpSet(k,ev,p,x&&x.s===v?'':v)}catch(err){$('rsMsg').textContent='Didn’t save ('+(err.code||'error')+').';b.disabled=false}});
  on('[data-pt]',b=>{const x=b.dataset.pt;PDRAFT.teams=PDRAFT.teams.includes(x)?PDRAFT.teams.filter(y=>y!==x):PDRAFT.teams.concat(x);b.classList.toggle('on')});
  $('pzKind').onchange=e=>{PDRAFT.kind=e.target.value;if(e.target.value==='league'&&PDRAFT.teams.length===1){PDRAFT.teams=H.teams.slice();renderAll()}};
  $('pzTitle').oninput=e=>PDRAFT.title=e.target.value;$('pzBody').oninput=e=>PDRAFT.body=e.target.value;
  $('pzPin').onchange=e=>PDRAFT.pinned=e.target.checked;$('pzNot').onchange=e=>PDRAFT.notify=e.target.checked;
  on('[data-fx]',b=>{PDRAFT.files.splice(+b.dataset.fx,1);renderAll()});
  $('pzFiles').onchange=async e=>{const fs=[...e.target.files];$('pzFm').textContent='Getting files ready…';for(const f of fs){try{PDRAFT.files.push(await prepFile(f))}catch(x){$('pzFm').textContent=`Couldn’t use ${f.name}: ${x.message||x}`}}renderAll()};
  $('pzGo').onclick=async()=>{if(!PDRAFT.title.trim()){$('pzMsg').textContent='Add a headline.';return}if(!PDRAFT.teams.length){$('pzMsg').textContent='Pick at least one team.';return}
    $('pzGo').disabled=true;$('pzMsg').textContent='Posting…';try{await savePost(PDRAFT);Object.assign(PDRAFT,{kind:'team',title:'',body:'',teams:[k],pinned:false,notify:true,files:[]});toast('Posted');renderAll()}catch(x){$('pzGo').disabled=false;$('pzMsg').textContent='Didn’t post: '+(x.message||x.code||x)}};
  on('[data-pin]',b=>{const p=H.posts[k].find(x=>x.id===b.dataset.pin);FB.db.doc(`teams/${k}/posts/${p.id}`).update({pinned:!p.pinned})});
  on('[data-del]',async b=>{if(!sure(b))return;const p=H.posts[k].find(x=>x.id===b.dataset.del);
    for(const f of (p.files||[]))for(const id of [...(f.pages||[]),f.thumb,f.pdf].filter(Boolean))await FB.db.doc(`teams/${k}/files/${id}`).delete().catch(()=>{});await FB.db.doc(`teams/${k}/posts/${p.id}`).delete()});
  $('paInfoS').onclick=async()=>{await saveTeam(k,{info:$('paInfo').value});$('paInfoM').textContent=' Saved'};
  $('paArr').onchange=e=>saveTeam(k,{arrive:e.target.value});
  on('[data-offx]',async b=>{const L=(ti.off||[]).slice();L.splice(+b.dataset.offx,1);await saveTeam(k,{off:L})});
  $('paOffAdd').onclick=async()=>{const f=$('paOffF').value,to=$('paOffT').value||f,l=$('paOffL').value.trim()||'Week off',sc=$('paOffS').value;if(!f){$('paOffM').textContent=' Pick a start date.';return}
    for(const kk of ($('paOffAll')&&$('paOffAll').checked?H.teams:[k])){const L=((H.tinfo[kk]||{}).off||[]).concat({from:f<=to?f:to,to:f<=to?to:f,label:l,scope:sc}).sort((a,b)=>a.from.localeCompare(b.from));await saveTeam(kk,{off:L})}};
  on('[data-eve]',b=>{EVEDIT=b.dataset.eve;renderAll();$('paEvT').scrollIntoView({block:'center'})});
  if($('paEvCx'))$('paEvCx').onclick=()=>{EVEDIT=null;renderAll()};
  on('[data-evx]',async b=>{if(!sure(b))return;await saveTeam(k,{events:(ti.events||[]).filter(x=>x.id!==b.dataset.evx)})});
  $('paEvAdd').onclick=async()=>{const title=$('paEvT').value.trim(),date=$('paEvD').value,at=$('paEvS').value;
    if(!title||!date||!at){$('paEvM').textContent=' Add what it is, the date and the start time.';return}
    const ev={id:EVEDIT||('x_'+Date.now().toString(36)),date,at,end:$('paEvE').value||'',title,short:title.split(/\s+/)[0].slice(0,7),loc:$('paEvL').value.trim(),addr:$('paEvA').value.trim(),note:$('paEvN').value.trim()};
    const teams=EVEDIT?[k]:($('paEvAll')&&$('paEvAll').checked?H.teams.slice():[k]),news=$('paEvNews').checked;$('paEvAdd').disabled=true;
    try{for(const kk of teams){const t2=H.tinfo[kk]||{};await saveTeam(kk,{events:(t2.events||[]).filter(x=>x.id!==ev.id).concat(ev)})}
      if(news)await savePost({kind:'team',teams,title:`📅 ${title}: ${fmtD(date)} at ${t12(at)}`,body:[ev.loc&&('Where: '+ev.loc+(ev.addr?', '+ev.addr:'')),ev.note,'It’s on the Schedule tab, where you can RSVP and add it to your calendar.'].filter(Boolean).join('\n\n'),pinned:false,notify:true,files:[]});
      EVEDIT=null;renderAll()}catch(x){$('paEvAdd').disabled=false;$('paEvM').textContent=' Didn’t save: '+(x.message||x.code||x)}};
  on('[data-gdr]',async b=>{const g=Object.assign({},ti.guide||{});delete g[b.dataset.gdr];await saveTeam(k,{guide:g})});
  $('gdSave').onclick=async()=>{const g={};GUIDE_KEYS.forEach(([x])=>{const v=$('gd_'+x).value.trim();if(v!==guideDefault(x))g[x]=v});
    const extra=$('gdX').value.split('\n').map(l=>l.trim()).filter(Boolean).map(l=>{const m=l.match(/^([^:]{1,40}):\s*(.+)$/);return m?{t:m[1].trim(),b:m[2].trim()}:{t:'',b:l}});
    await saveTeam(k,{guide:g,guideExtra:extra});$('gdM').textContent=' Saved. Parents see it now.'}}
// The team app's defaults, so the Hub can show them and only store real edits.
function guideDefault(g){const t=T();return ({games:`Games are on Fridays at ${P2P_VENUE}. Each game on the Schedule shows when it starts, the field number and the arrive-by time.`,
  homeaway:'The team on the top line of the league bracket is the home team. The Schedule marks every game Home or Away.',fmt:'Six players a side, four quarters.',
  time:'Everyone plays the 1st quarter. After that, each player sits one full quarter, so playing time stays even across the team. If your player will be late or miss a game, tap Can’t go on the Schedule so the coaches can plan the lineup.',
  ball:'',bring:'A full water bottle, cleats or athletic shoes, and the team jersey.',practice:'Practice times and places are on the Schedule and Team tabs. Changes and cancellations show up there right away, with an alert if you’ve turned alerts on.',
  stands:'Cheer for every kid on both teams, and let the referees and coaches run the game.'})[g]||''}
