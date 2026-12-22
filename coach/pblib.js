/* ===== Coaches' Hub: Play Library =====
   Every play from every team's playbook in one place, so a coach can copy any of them into their own book.
   - Niko and Adam read every team's playbook live (teams/<k>/hub/playbook).
   - Other coaches can only open their own teams' playbooks, so the Hub keeps a read-only copy of each
     playbook in fbleague/plays_<team> (any football coach can read fbleague; only Niko and Adam write it).
     Niko's or Adam's Hub refreshes those copies when a playbook changes or the Playbook tab opens.
   Plays are diagrams and play names only: no kids' names. */
const PL={side:LS.get('pl.side','O'),team:LS.get('pl.team',''),q:'',copy:{},asked:false,mir:{},mirT:{}};
const plTeams=()=>P2P_ORDER.filter(k=>TEAMS[k]);
const plTeamLbl=k=>{const t=TEAMS[k]||{};return `${t.short||k} ${t.grade||''}`.trim()};
// Plays for a team: live when this coach can open that playbook, otherwise the shared copy.
function plPlaysOf(k){if(PB.data[k]&&(PB.data[k].plays||[]).length)return PB.data[k].plays;return ((PL.copy[k]||{}).plays)||[]}
function plLoad(){plTeams().forEach(k=>{if(H.admin||(H.teams||[]).includes(k))pbSub(k)});
  if(PL.asked)return;PL.asked=true;
  plTeams().forEach(k=>FB.db.doc('fbleague/plays_'+k).get().then(s=>{PL.copy[k]=s.exists?s.data():null;PL.mir[k]=s.exists?s.data().at||0:0;plMirrorAll();if(PB.lib&&H.view==='playbook')renderSoon()}).catch(()=>{PL.copy[k]=null}))}
// Niko/Adam: refresh a team's shared copy when its playbook is newer than the copy.
function plMirror(k){if(!H.admin)return;const d=PB.data[k];if(!d||!d.at||d.at<=(PL.mir[k]||0))return;clearTimeout(PL.mirT[k]);
  PL.mirT[k]=setTimeout(()=>{const plays=(d.plays||[]).map(p=>({id:p.id,num:p.num,name:p.name,side:p.side,cats:p.cats||[],tag:p.tag||'',desc:p.desc||'',reads:p.reads||'',dg:p.dg||null}));
    let doc={kind:'playbook',team:k,at:d.at,plays};if(JSON.stringify(doc).length>900000)doc.plays=plays.map(p=>Object.assign({},p,{desc:'',reads:''}));
    FB.db.doc('fbleague/plays_'+k).set(doc).then(()=>{PL.mir[k]=d.at;PL.copy[k]=doc}).catch(()=>{})},3000)}
function plMirrorAll(){if(H.admin)plTeams().forEach(k=>{if(PL.mir[k]!=null)plMirror(k)})}
const _pbPut=pbPut;pbPut=function(k,patch,now){const r=_pbPut(k,patch,now);if(PL.mir[k]!=null)plMirror(k);return r};

// Already in my playbook? Same name on the same side.
const plKey=p=>(p.side||'O')+'|'+String(p.name||'').trim().toUpperCase();
function plAdd(k,src,p){const mine=pbDoc(k).plays||[];if(mine.some(x=>plKey(x)===plKey(p))){toast('That play is already in your playbook.');return}
  const side=p.side||'O';const nums=mine.filter(x=>x.side===side).map(x=>+x.num||0);
  const cp=JSON.parse(JSON.stringify(p));Object.assign(cp,{id:rid(),num:side==='X'?'':(nums.length?Math.max(...nums)+1:1),from:src});
  const C=Object.assign({O:[],D:[]},pbDoc(k).cats||{});if(side!=='X'){const s=side==='D'?'D':'O';const have=pbCats(k,s);C[s]=have.concat((cp.cats||[]).filter(c=>!have.includes(c)))}
  pbPut(k,{plays:mine.concat(cp),cats:C},1);toast(`Added ${pbLabel(cp)} to the ${plTeamLbl(k)} playbook. Renumber or edit it there.`);renderAll()}

function pbLibRender(){const k=H.k;plLoad();plMirrorAll();
  if(plTeams().some(s=>(H.admin||(H.teams||[]).includes(s))&&!PB.data[s])){clearTimeout(PL.rt);PL.rt=setTimeout(()=>{if(PB.lib&&H.view==='playbook')renderAll()},700)}const ks=plTeams();const side=PL.side,tf=ks.includes(PL.team)?PL.team:'';const q=PL.q.trim().toLowerCase();
  const mine=new Set((pbDoc(k).plays||[]).map(plKey));
  const all=[];ks.forEach(src=>plPlaysOf(src).forEach(p=>all.push({src,p})));
  const sideOf=p=>p.side==='D'?'D':p.side==='X'?'X':'O';
  const L=all.filter(x=>sideOf(x.p)===side&&(!tf||x.src===tf)&&(!q||`${x.p.num} ${x.p.name} ${x.p.tag||''} ${(x.p.cats||[]).join(' ')}`.toLowerCase().includes(q)))
    .sort((a,b)=>ks.indexOf(a.src)-ks.indexOf(b.src)||pbNum(a.p)-pbNum(b.p)||String(a.p.name).localeCompare(String(b.p.name)));
  const cnt=s=>all.filter(x=>sideOf(x.p)===s&&(!tf||x.src===tf)).length;
  const missing=ks.filter(s=>!plPlaysOf(s).length);
  $('main').innerHTML=`<div class="panel pllib"><div class="plhd"><button class="btn ghost sm" id="plBack">← ${esc(plTeamLbl(k))} playbook</button><h2>📚 Play Library <span class="r">${all.length} plays · ${ks.length-missing.length} playbooks</span></h2></div>
    <p class="small">Every play from every team’s playbook. Add any of them to the <b>${esc(plTeamLbl(k))}</b> playbook; the copy is yours to renumber and redraw, and the original stays as it is.</p>
    <div class="chips"><button class="chip ${!tf?'on':''}" data-plt="">All teams</button>${ks.map(s=>`<button class="chip ${tf===s?'on':''}" data-plt="${s}">${esc(plTeamLbl(s))}${s===k?' (yours)':''}</button>`).join('')}</div>
    <div class="chips"><button class="chip ${side==='O'?'on':''}" data-pls="O">Offense <b>${cnt('O')}</b></button><button class="chip ${side==='D'?'on':''}" data-pls="D">Defense <b>${cnt('D')}</b></button><button class="chip ${side==='X'?'on':''}" data-pls="X">Line checks <b>${cnt('X')}</b></button>
      <input id="plQ" value="${esc(PL.q)}" placeholder="Search name, number or tag" style="flex:1;min-width:160px"></div>
    ${missing.length?`<p class="small">Not in the library yet: ${missing.map(s=>esc(plTeamLbl(s))).join(', ')}${H.admin?' (no plays in those playbooks)':' (empty, or Niko and Adam haven’t opened the Hub since it changed)'}.</p>`:''}</div>
   <div class="pbgrid">${L.map(({src,p})=>{const i=all.findIndex(x=>x.p===p);const have=mine.has(plKey(p));
     return `<div class="pbc plc"><span class="no">${esc(p.num===''||p.num==null?'·':p.num)}</span><span class="plsrc" style="--c1:${(TEAMS[src]||{}).c1||'#333'}">${esc(plTeamLbl(src))}</span>
      ${pbSvgFor(src,p,{uid:'l'+i})}<div class="nm">${esc(p.name||'Untitled')}</div>${p.tag?`<div class="tg">${esc(p.tag)}</div>`:''}${!pbDrawn(p)?'<div class="tg">Not drawn yet</div>':''}
      <div class="btnrow">${src===k?'<span class="small">Your play</span>':have?'<span class="small">In your playbook ✔</span>':`<button class="btn sm" data-pla="${i}">+ Add to my playbook</button>`}</div></div>`}).join('')}</div>
   ${!L.length?'<div class="panel"><p class="small">No plays here yet.</p></div>':''}`;
  const on=(sel,f)=>document.querySelectorAll(sel).forEach(b=>b.onclick=()=>f(b));
  $('plBack').onclick=()=>{PB.lib=false;renderAll();window.scrollTo(0,0)};
  on('[data-plt]',b=>{PL.team=b.dataset.plt;LS.set('pl.team',PL.team);renderAll()});
  on('[data-pls]',b=>{PL.side=b.dataset.pls;LS.set('pl.side',PL.side);renderAll()});
  on('[data-pla]',b=>{const x=all[+b.dataset.pla];if(x)plAdd(k,x.src,x.p)});
  $('plQ').oninput=()=>{PL.q=$('plQ').value;clearTimeout(PL.qt);PL.qt=setTimeout(()=>{renderAll();const i=$('plQ');if(i){i.focus();i.setSelectionRange(i.value.length,i.value.length)}},250)}}

// The big button on top of the Playbook tab, and the library view itself.
const _pbRender=RENDER.playbook;
RENDER.playbook=function(){if(PB.lib)return pbLibRender();_pbRender();if(PB.open)return;plLoad();plMirrorAll();
  const n=plTeams().reduce((a,s)=>a+plPlaysOf(s).length,0);
  $('main').insertAdjacentHTML('afterbegin',`<button class="pblibbtn" id="pbLib">📚 PLAY LIBRARY<span>Every play from every team’s playbook${n?` · ${n} plays`:''}. Add any of them to yours.</span></button>`);
  $('pbLib').onclick=()=>{PB.lib=true;renderAll();window.scrollTo(0,0)}};
