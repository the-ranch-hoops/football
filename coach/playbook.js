/* ===== Coaches' Hub: Playbook (built like Playmaker X) =====
   Offense ○ / Defense ✕, categories with counts, numbered play cards, and an editor that works the Playmaker X way:
   tap a player, tap the field to lay out his route; the toolbar sets settings, route tree 0–9, star, motion (zigzag),
   dashed, the end (arrow / T / none), rounded corners, clear. Drawing lives in pbdraw.js.
   Stored coach-only in teams/<k>/hub/playbook:
     {plays:[{id,num,name,side:'O'|'D'|'X',cats:[],tag,desc,reads,dg}], cats:{O:[],D:[]}, names:{POS:'Name'}}
   side 'X' = line checks / audibles (offense pictures, kept in their own list). */
const PB={data:{},on:{},side:LS.get('pb.side','O'),q:'',cat:LS.get('pb.cat',''),open:null,pos:null,z:0,d:0,panel:'',undo:[],drag:null,anim:null,names:LS.get('pb.names',0),saveT:null};
const PB_P34=['BASE LEFT','BASE LEFT - PA BOOT RIGHT - FLOOD','BASE LEFT - FLIPPER RPO','BASE LEFT - FLIPPER - REV/FAKE RIGHT','BASE LEFT - MOTION - CHEETAH','BASE RIGHT','QUADS - BLITZ BEATER L','QUADS - BLITZ BEATER X','QUADS - BLITZ BEATER Y','QUADS - X UNDER','QUADS - Y UNDER','TRIPS RIGHT - COMEBACK','TRIPS LEFT - COMEBACK','TRIPS LEFT - BUNCH - AUSSIE - BLITZ BEATER','BASE RIGHT - GEORGIA','DOUBLE BASE - FLIPPER - Y','DOUBLE BASE - FLIPPER - X','SPLIT - FLIPPER - REVERSE RY','BASE RIGHT - FLIPPER RPO','BASE RIGHT - REVERSE','BASE RIGHT - MOTION - CHEETAH','BASE RIGHT - FLIPPER - REV/FAKE LEFT','BASE RIGHT - PA BOOT LEFT - FLOOD','BASE RIGHT - STRETCH / SLANT','BASE LEFT - REVERSE','BASE LEFT - Y SLANT','BASE - MOTION OUT - PUMP / GO','DOUBLE BASE - CROSSERS - X SMASH','DOUBLE BASE - CROSSERS - Y SMASH','TRIPS RIGHT - BANANA','TRIPS RIGHT - CIRCLE','TRIPS RIGHT - FLAG','TRIPS RIGHT - JET SWEEP LEFT','TRIPS RIGHT - SCREEN RIGHT','TRIPS RIGHT - COWBOY BOOT','TRIPS LEFT - BANANA','TRIPS LEFT - FLAG','TRIPS LEFT - JET SWEEP RIGHT','TRIPS LEFT - SCREEN LEFT','TRIPS LEFT - MOTION - REVERSE','QUADS - TWISTER','QUADS - THUNDER','QUADS - LIGHTNING','QUADS - SLOT SEAMS','QUADS - SLOT SCREENS','QUADS - CENTER X','QUADS - BLITZ BEATER R','QUADS - GOAL LINE - RANDY','SPLIT - CROSSERS','SPLIT - CROSSERS R - PA PASS','SPLIT - QUICK RPO RIGHT','SPLIT - QUICK RPO LEFT','BOX - YL CROSS','BOX - XR CROSS','BOX - FILL','WAVE RIGHT','WAVE LEFT','WAVE RIGHT - OPTION','WAVE LEFT - OPTION','TRIPS - DOUBLE PASS RIGHT','TRIPS LEFT - DOUBLE PASS','QUADS - NO MOTION - L JET SWEEP','QUADS - NO MOTION - R JET SWEEP','QUADS - Y2K','QUADS - X2K','QUADS - Y UNDER LATERAL','QUADS - X UNDER LATERAL'];
const PB_P56=['TRIPS RIGHT - FLAG','TRIPS LEFT - FLAG','TRIPS LEFT - BUNCH - BANANA LEFT','TRIPS LEFT - BUNCH - AUSSIE - BLITZ BEATER','TRIPS LEFT - BUNCH - OPTIONS','TRIPS RIGHT - AUSSIE - XR WHIP','BASE RIGHT - AUSSIE - MOTION','BASE LEFT - AUSSIE - MOTION - PA BOOT RIGHT','QUADS - NO MOTION - SONIC TOOTHBRUSH R','QUADS - BLITZ BEATER - L','QUADS - BLITZ BEATER - X','QUADS - BLITZ BEATER - R OPTION 2','QUADS - AUSSIE - WIDE QUICK HITTERS','QUADS - DOUBLE WHIPS','DOUBLE BASE - FAKE PITCH','DOUBLE BASE - FLIPPER - Y','DOUBLE BASE - FLIPPER - X','DOUBLE BASE - CROSSERS'];
const PB_COVS=['RALPHIE','RALPHIE DOG','RALPHIE DBL BOWSER','MAN UNDER','ROBBER','CURRY','CURRY ROBBER','CURRY SHELL','KOBE','ACE','ACE DROP ZONE','ACE CORNER BLITZ','ACE PRESS','Q','Q PREVENT','BUFFALO SOLDIER','EDGE STOP DBL DOG','BUFFALO BILL','BUFFALO NICKEL'];
const PB_RUSH=['DOG','DOUBLE DOG','MIDDLE DOG','BLITZ'];
const PB_CHECKS=['RADDISH','HARD RADDISH','LETTUCE','HARD LETTUCE','MUSTARD','HORSESHOE','RANDY','FOLSOM FIELD','FOLSOM ONLY','AUSSIE','ALASKA'];
const PB_SEED={fbuf34:PB_P34,fbuf56:PB_P56};
const PB_CATCOL=['#E50101','#FF7A00','#E1C501','#00746B','#0273CF','#8E24AA','#4D4D4D','#E91E8C','#6D4C41','#2E7D32'];
const PB_D34={pl:{B1:[50,PMX_LOS.D+3*PMX_YD],DOG:[150,PMX_LOS.D+7*PMX_YD],B2:[250,PMX_LOS.D+3*PMX_YD],SS:[85,PMX_LOS.D+8*PMX_YD],FS:[215,PMX_LOS.D+8*PMX_YD],DEEP:[150,PMX_LOS.D+12*PMX_YD]},
  lab:{B1:'B',B2:'B',DEEP:'DP'},col:{FS:'#E1C501',SS:'#00746B',DEEP:'#0273CF',DOG:'#E50101',B1:'#4D4D4D',B2:'#4D4D4D'}};
function pbNewDg(k,side){const dg=pmxNew(side==='D'?'D':'O');if(side==='D'&&(TEAMS[k]||{}).grade==='3/4')Object.assign(dg,JSON.parse(JSON.stringify(PB_D34)));return dg}
const pbDrawSide=p=>p&&p.side==='D'?'D':'O';
function pbSub(k){if(PB.on[k])return;PB.on[k]=FB.db.doc(`teams/${k}/hub/playbook`).onSnapshot(s=>{if(PB.saveT&&H.k===k)return;PB.data[k]=s.exists?s.data():{};if(['playbook','practice','game'].includes(H.view)&&H.k===k&&!PB.drag)renderSoon()},e=>{PB.data[k]=PB.data[k]||{};if(e&&e.code==='permission-denied'){H.denied=true;banner()}})}
function pbDoc(k){return PB.data[k]||{}}
function pbPlays(k){return (pbDoc(k).plays||[]).slice().sort((a,b)=>(a.side||'').localeCompare(b.side||'')||(pbNum(a)-pbNum(b))||String(a.name).localeCompare(String(b.name)))}
const pbNum=p=>p.num===''||p.num==null||isNaN(+p.num)?9999:+p.num;
function pbLabel(p){return `${p.num!==''&&p.num!=null?p.num+' ':''}${p.name||''}`.trim()}
function pbForm(name){return String(name||'').split(' - ')[0].trim()}
function pbCats(k,side){const d=pbDoc(k);const s=side==='D'?'D':'O';const L=((d.cats||{})[s]||[]).slice();
  (d.plays||[]).filter(p=>(p.side==='D')===(s==='D')).forEach(p=>(p.cats||[]).forEach(c=>{if(!L.includes(c))L.push(c)}));return L}
function pbCatCol(k,side,c){const i=pbCats(k,side).indexOf(c);return PB_CATCOL[(i<0?0:i)%PB_CATCOL.length]}
// Saves: the whole doc, debounced while drawing so each tap doesn't hit the network.
function pbPut(k,patch,now){const d=Object.assign({},pbDoc(k),patch,{at:Date.now(),by:myName()});PB.data[k]=d;
  clearTimeout(PB.saveT);const go=()=>{PB.saveT=null;return FB.db.doc(`teams/${k}/hub/playbook`).set(d).catch(e=>toast('Didn’t save: '+(e.code||e.message)))};
  if(now)return go();PB.saveT=setTimeout(go,600);return Promise.resolve()}
function pbSave(k,plays,now){return pbPut(k,{plays},now)}
function pbSeed(k){const L=[];(PB_SEED[k]||[]).forEach((n,i)=>L.push({id:rid(),num:i+1,name:n,side:'O',cats:[pbForm(n)],tag:'',desc:'',reads:'',dg:pbNewDg(k,'O')}));
  PB_COVS.forEach((n,i)=>L.push({id:rid(),num:i+1,name:n,side:'D',cats:[n.split(' ')[0]],tag:'',desc:'',reads:'',dg:pbNewDg(k,'D')}));
  PB_CHECKS.forEach(n=>L.push({id:rid(),num:'',name:n,side:'X',cats:[],tag:'',desc:'',reads:'',dg:pmxNew('O')}));return L}
function pbDrawn(p){const d=p&&p.dg;return !!(d&&((d.rt||[]).length||d.v===2&&Object.keys(d.zn||{}).length))}
function pbRush(k){return ((TEAMS[k]||{}).grade==='5/6')?10:7}
function pbSvgFor(k,p,opt){return pmxSvg(pmxUp(p.dg,pbDrawSide(p)),Object.assign({side:pbDrawSide(p),title:pbLabel(p)},opt||{}))}
function pbDiagram(k,id,opt){const p=pbPlays(k).find(x=>x.id===id);return p?pbSvgFor(k,p,{names:opt&&opt.names?pbDoc(k).names:null}):''}
function pbList(k){const q=PB.q.trim().toLowerCase();const s=PB.side;
  return pbPlays(k).filter(p=>(s==='X'?p.side==='X':s==='D'?p.side==='D':p.side==='O')&&(!PB.cat||(p.cats||[]).includes(PB.cat))&&(!q||pbLabel(p).toLowerCase().includes(q)||String(p.num)===q||(p.tag||'').toLowerCase().includes(q)))}

RENDER.playbook=function(){const k=H.k,t=T();pbSub(k);
  if(!PB.data[k]){$('main').innerHTML='<div class="panel">Loading playbook…</div>';return}
  const all=pbPlays(k);
  if(PB.open&&all.some(p=>p.id===PB.open))return pbEditor(k,all.find(p=>p.id===PB.open));
  PB.open=null;
  if(!all.length){const seed=PB_SEED[k];$('main').innerHTML=`<div class="panel"><h2>Playbook <span class="r">${esc(t.short)} ${esc(t.grade)}</span></h2>
     <p>Bring in your plays: import a play file (your Fall 2026 binder comes as one), start from the Fall 2026 Film Pad list${seed?` (${seed.length} numbered plays, ${PB_COVS.length} defensive calls, ${PB_CHECKS.length} line checks)`:''}, or draw your first play.</p>
     <div class="btnrow"><label class="btn">⬆ Import plays (Playmaker PDF or play file)<input type="file" id="pbImp" accept=".json,.pdf,application/json,application/pdf" hidden></label>${seed?`<button class="btn ghost" id="pbSeed">Load the Film Pad list</button>`:`<button class="btn ghost" id="pbSeed">Add the defensive calls and line checks</button>`}<button class="btn ghost" id="pbNew">+ New play</button></div></div>`;
    $('pbSeed').onclick=()=>pbSave(k,pbSeed(k),1);$('pbNew').onclick=()=>pbNew(k);$('pbImp').onchange=e=>pbImport(k,e.target.files[0]);return}
  const s=PB.side,cats=s==='X'||s==='S'?[]:pbCats(k,s);if(PB.cat&&!cats.includes(PB.cat))PB.cat='';
  const L=pbList(k);const sideAll=all.filter(p=>s==='X'?p.side==='X':p.side===(s==='S'?'O':s));const drawn=sideAll.filter(pbDrawn).length;
  const lbl={O:'Offensive',D:'Defensive',X:'Line check',S:'Offensive'}[s];
  $('main').innerHTML=`<div class="pbw"><aside class="pbside"><div class="pbod"><button class="${s==='O'?'on':''}" data-pbs="O" title="Offense" aria-label="Offense">○</button><button class="${s==='D'?'on':''}" data-pbs="D" title="Defense" aria-label="Defense">✕</button></div>
      <button class="pbcat ${!PB.cat&&s!=='X'&&s!=='S'?'on':''}" data-pbc="" ${s==='S'?'data-pbs="O"':''}>All ${lbl} Plays<b>${s==='X'?'':sideAll.length}</b></button>
      ${cats.map(c=>`<button class="pbcat ${PB.cat===c?'on':''}" data-pbc="${esc(c)}"><i style="background:${pbCatCol(k,s,c)}"></i>${esc(c)}<b>${all.filter(p=>p.side===s&&(p.cats||[]).includes(c)).length}</b></button>`).join('')}
      ${s!=='D'?`<button class="pbcat ${s==='S'?'on':''}" data-pbs="S">💡 Suggested plays<b>${typeof PB_SUGG!=='undefined'?PB_SUGG.length:''}</b></button>`:''}
      ${s!=='D'?`<button class="pbcat ${s==='X'?'on':''}" data-pbs="X">Line checks / audibles<b>${all.filter(p=>p.side==='X').length}</b></button>`:''}
      <div class="pbsb"><button class="btn ghost sm" id="pbCatEd">✎ Edit categories</button><label class="btn ghost sm">⬆ Import<input type="file" id="pbImp" accept=".json,.pdf,application/json,application/pdf" hidden></label><button class="btn ghost sm" id="pbExp">⬇ Export</button></div></aside>
    <section>${s==='S'?pbSuggHtml(k):`<div class="pbtop"><input id="pbQ" data-live="1" value="${esc(PB.q)}" placeholder="Search number, name or tag"><button class="btn ghost sm" id="pbPrint">🖨 Print</button><span class="small">${drawn} of ${sideAll.length} drawn</span></div>
     ${s==='D'?`<p class="small">Rush add-ons for any call: ${PB_RUSH.map(esc).join(' · ')}. The gold line in the editor is the ${pbRush(k)}-yard rush mark.</p>`:''}
     <div class="pbgrid"><button class="pbc pbnew" id="pbNew"><span>+</span>NEW ${s==='D'?'DEFENSIVE':s==='X'?'LINE CHECK':'OFFENSIVE'} PLAY</button>
     ${L.map(p=>`<button class="pbc" data-pb="${esc(p.id)}"><span class="no">${esc(p.num===''||p.num==null?'·':p.num)}</span>${(p.cats||[]).slice(0,3).map(c=>`<i class="cb" style="background:${pbCatCol(k,s==='X'?'O':s,c)}" title="${esc(c)}"></i>`).join('')}
        ${pbSvgFor(k,p,{uid:'c'})}<div class="nm">${esc(p.name||'Untitled')}</div>${p.tag?`<div class="tg">${esc(p.tag)}</div>`:''}${!pbDrawn(p)?'<div class="tg">Not drawn yet</div>':''}</button>`).join('')}</div>
     ${!L.length?'<p class="small">Nothing here.</p>':''}`}</section></div>`;
  const on=(sel,f)=>document.querySelectorAll(sel).forEach(b=>b.onclick=()=>f(b));
  on('[data-pbs]',b=>{PB.side=b.dataset.pbs;LS.set('pb.side',PB.side);PB.cat='';LS.set('pb.cat','');renderAll()});
  on('[data-pbc]',b=>{PB.cat=b.dataset.pbc;LS.set('pb.cat',PB.cat);renderAll()});
  on('[data-pb]',b=>pbOpen(b.dataset.pb));
  $('pbCatEd').onclick=()=>pbCatDlg(k);$('pbExp').onclick=()=>pbExport(k);$('pbImp').onchange=e=>pbImport(k,e.target.files[0]);
  if(s==='S')return pbSuggWire(k);
  $('pbNew').onclick=()=>pbNew(k);$('pbPrint').onclick=()=>pbPrintDlg(k);
  $('pbQ').oninput=()=>{PB.q=$('pbQ').value;clearTimeout(PB.qt);PB.qt=setTimeout(()=>{renderAll();const i=$('pbQ');if(i){i.focus();i.setSelectionRange(i.value.length,i.value.length)}},250)}};
function pbOpen(id){PB.open=id;PB.pos=null;PB.panel='';PB.undo=[];PB.z=PB.d=0;renderAll();window.scrollTo(0,0)}
function pbNew(k){const s=PB.side;const side=s==='D'?'D':s==='X'?'X':'O';const nums=pbPlays(k).filter(p=>p.side===side).map(p=>+p.num||0);
  const p={id:rid(),num:nums.length?Math.max(...nums)+1:1,name:side==='D'?'NEW DEFENSE':side==='X'?'NEW CHECK':'NEW PLAY',side,cats:PB.cat?[PB.cat]:[],tag:'',desc:'',reads:'',dg:pbNewDg(k,side)};
  pbSave(k,(pbDoc(k).plays||[]).concat(p),1);pbOpen(p.id)}

/* ---------- the editor ---------- */
function pbCur(k){return (pbDoc(k).plays||[]).find(p=>p.id===PB.open)}
function pbEdit(k,fn,keepUndo){const p=pbCur(k);if(!p)return;const before=JSON.stringify(p.dg||null);const dg=JSON.parse(JSON.stringify(pmxUp(p.dg,pbDrawSide(p))));
  if(fn(dg,p)===false)return;if(!keepUndo){PB.undo.push(before);if(PB.undo.length>40)PB.undo.shift()}
  pbSave(k,(pbDoc(k).plays||[]).map(x=>x.id===p.id?Object.assign({},x,{dg}):x));pbField(k)}
function pbPatch(k,patch){const p=pbCur(k);pbSave(k,(pbDoc(k).plays||[]).map(x=>x.id===p.id?Object.assign({},x,patch):x),1)}
function pbRoute(dg,pos){return (dg.rt||[]).find(r=>r.pos===pos&&!r.s)}
function pbEditor(k,p){const side=pbDrawSide(p),D=side==='D';const L=pbList(k);const i=L.findIndex(x=>x.id===p.id);
  $('main').innerHTML=`<div class="pbed"><div class="pbbar"><button class="pbi" id="pbBack" title="Back to the playbook">‹</button><b class="pbt">${esc(pbLabel(p)||'Play')}</b>
     <span class="pbic"><button class="pbi" data-pp="info" title="Play info">ⓘ</button><button class="pbi" id="pbFlip" title="Flip the play">⇋</button><button class="pbi ${PB.names?'on':''}" id="pbNames" title="Show player names">👤</button><button class="pbi" id="pbPlay" title="Walk it through">▶</button><button class="pbi" id="pbUndo" title="Undo">↶</button><button class="pbi" id="pbDup" title="Duplicate">⧉</button><button class="pbi" id="pbPrint1" title="Print this play">🖨</button></span></div>
   <div class="pbfw"><div id="pbFld"></div>
     <div class="pbtb" id="pbTb"></div><div class="pbpn" id="pbPn"></div>
     ${i>0?`<button class="pbnav l" data-go="${esc(L[i-1].id)}" title="Previous play">‹</button>`:''}${i>=0&&i<L.length-1?`<button class="pbnav r" data-go="${esc(L[i+1].id)}" title="Next play">›</button>`:''}</div>
   <p class="small pbh" id="pbHint"></p>
   ${p.tag||p.desc||p.reads?`<div class="panel pbnotes">${p.tag?`<div class="tg">${esc(p.tag)}</div>`:''}${p.desc?`<p>${esc(p.desc)}</p>`:''}${p.reads?`<p class="small"><b>Coaching points:</b> ${esc(p.reads)}</p>`:''}</div>`:''}</div>`;
  $('pbBack').onclick=()=>{PB.open=null;PB.pos=null;renderAll()};
  document.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>pbOpen(b.dataset.go));
  document.querySelector('[data-pp="info"]').onclick=()=>{PB.panel=PB.panel==='info'?'':'info';pbField(k)};
  $('pbFlip').onclick=()=>pbEdit(k,dg=>{Object.assign(dg,pmxFlip(dg))});
  $('pbNames').onclick=()=>{PB.names=PB.names?0:1;LS.set('pb.names',PB.names);if(PB.names&&!Object.keys(pbDoc(k).names||{}).length)toast('Pick a player, open ⚙ and type a name to show it here.');renderAll()};
  $('pbUndo').onclick=()=>{const u=PB.undo.pop();if(u==null){toast('Nothing to undo');return}const dg=JSON.parse(u);pbSave(k,(pbDoc(k).plays||[]).map(x=>x.id===p.id?Object.assign({},x,{dg}):x));pbField(k)};
  $('pbDup').onclick=()=>{const c=JSON.parse(JSON.stringify(p));c.id=rid();c.name=c.name+' (copy)';const nums=pbPlays(k).filter(x=>x.side===p.side).map(x=>+x.num||0);c.num=nums.length?Math.max(...nums)+1:1;pbSave(k,(pbDoc(k).plays||[]).concat(c),1);pbOpen(c.id)};
  $('pbPlay').onclick=()=>pbAnimate(k);$('pbPrint1').onclick=()=>pbPrintRun(k,{style:'book1n',ids:[p.id],labels:'both',names:PB.names});
  pbField(k)}
function pbField(k){const p=pbCur(k);if(!p||!$('pbFld'))return;const side=pbDrawSide(p),D=side==='D';const dg=pmxUp(p.dg,side);const pos=PB.pos&&dg.pl[PB.pos]?PB.pos:null;PB.pos=pos;
  $('pbFld').innerHTML=pmxSvg(dg,{side,edit:true,sel:pos,fade:true,names:PB.names?pbDoc(k).names:null,rush:D?pbRush(k):0,title:pbLabel(p)});
  const r=pos&&pbRoute(dg,pos);
  $('pbHint').innerHTML=!pos?`Tap a player to draw. Drag players to line them up.${D?' Defense: tap a player, then ◌ for a zone.':''}`:
    `<b>${esc(pmxLab(dg,pos))}</b> selected: tap the field to add route points${r&&r.segs.length?' (drag the white dots to adjust)':''}. Tap another player to switch, ✓ when done.`;
  const B=(id,ic,tt,on,dis)=>`<button class="pbt-b ${on?'on':''}" id="${id}" title="${tt}" aria-label="${tt}" ${dis?'disabled':''}>${ic}</button>`;
  const endIc=r?{arrow:'↑',tee:'⊥',ring:'○',dot:'•',none:'│'}[r.end||'arrow']:'↑';const z=(dg.zn||{})[pos];
  $('pbTb').innerHTML=pos?`<button class="pbt-b" id="pbMenu" title="More">≡</button><span class="pbt-g">${B('tbSet','⚙','Player settings',PB.panel==='set')}${!D?B('tbTree','⑂','Route tree',PB.panel==='tree'):B('tbZone','◌','Zone',PB.panel==='zone'||!!z)}${B('tbStar','☆','Star',(dg.st||{})[pos])}${B('tbZig','〰','Motion (zigzag)',PB.z)}${B('tbDash','┅','Dashed',PB.d)}${B('tbEnd',endIc,'Route end: arrow, T, dot or none',0,!r)}${B('tbCv','◜','Rounded corners',r&&r.cv,!r)}${B('tbDel','⌀','Clear route',0,!r)}</span><button class="pbt-b ok" id="tbOk" title="Done">✓</button>`
    :`<button class="pbt-b" id="pbMenu" title="More">≡</button><span class="pbt-g small">Tap a player</span><span></span>`;
  pbPanel(k,p,dg,pos);
  const tb=(id,f)=>{const b=$(id);if(b)b.onclick=f};
  tb('pbMenu',()=>{PB.panel=PB.panel==='menu'?'':'menu';pbField(k)});
  tb('tbSet',()=>{PB.panel=PB.panel==='set'?'':'set';pbField(k)});tb('tbTree',()=>{PB.panel=PB.panel==='tree'?'':'tree';pbField(k)});
  tb('tbZone',()=>{if(!z)pbEdit(k,dg=>{dg.zn=dg.zn||{};dg.zn[pos]={t:'c',r:22,dx:0,dy:0}});PB.panel='zone';pbField(k)});
  tb('tbStar',()=>pbEdit(k,dg=>{dg.st=dg.st||{};if(dg.st[pos])delete dg.st[pos];else dg.st[pos]=1}));
  const styl=(f)=>{PB[f]=PB[f]?0:1;if(f==='z'&&PB.z)PB.d=PB.d;pbEdit(k,dg=>{const r=pbRoute(dg,pos);if(!r||!r.segs.length){pbField(k);return false}const s=r.segs[r.segs.length-1];if(PB[f])s[f]=1;else delete s[f]})};
  tb('tbZig',()=>styl('z'));tb('tbDash',()=>styl('d'));
  tb('tbEnd',()=>pbEdit(k,dg=>{const r=pbRoute(dg,pos);if(!r)return false;r.end={arrow:'tee',tee:'ring',ring:'dot',dot:'none',none:'arrow'}[r.end||'arrow']}));
  tb('tbCv',()=>pbEdit(k,dg=>{const r=pbRoute(dg,pos);if(!r)return false;if(r.cv)delete r.cv;else r.cv=1}));
  tb('tbDel',()=>pbEdit(k,dg=>{dg.rt=(dg.rt||[]).filter(r=>r.pos!==pos)}));
  tb('tbOk',()=>{PB.pos=null;PB.panel='';PB.z=PB.d=0;pbPut(k,{},1);pbField(k)});
  pbWireField(k,p)}
function pbPanel(k,p,dg,pos){const el=$('pbPn');if(!el)return;const D=pbDrawSide(p)==='D';let h='';
  if(PB.panel==='tree'&&pos)h=`<div class="pbpt">APPLY ROUTE TEMPLATE</div><div class="pbtree">${PMX_TREE.map((t,i)=>`<button data-tr="${i}" title="${t[0]}">${i}<small>${t[0]}</small></button>`).join('')}</div>`;
  else if(PB.panel==='set'&&pos){const names=pbDoc(k).names||{};
    h=`<div class="pbpt">PLAYER</div><div class="pbset"><label>Letter<input id="psLab" maxlength="3" value="${esc(pmxLab(dg,pos))}"></label>
      <label>Name on diagrams<input id="psName" maxlength="14" value="${esc(names[pos]||'')}" placeholder="Shown with 👤"></label>
      <div class="pbsw">${PMX_PAL.map(c=>`<button data-col="${c}" style="background:${c}" class="${pmxCol(dg,pos)===c?'on':''}" aria-label="Color ${c}"></button>`).join('')}</div>
      <div class="pbsw">${[['c','●','Circle'],['s','■','Square'],['t','▲','Triangle']].map(([v,ic,tt])=>`<button data-shp="${v}" class="shp ${pmxShape(dg,pos,D?'D':'O')===v?'on':''}" title="${tt}">${ic}</button>`).join('')}</div></div>`}
  else if(PB.panel==='zone'&&pos){const z=(dg.zn||{})[pos];
    h=z?`<div class="pbpt">ZONE</div><div class="pbset"><div class="pbsw"><button data-zt="c" class="shp ${z.t==='c'?'on':''}" title="Circle">◯</button><button data-zt="r" class="shp ${z.t==='r'?'on':''}" title="Box">▭</button><button data-zt="x" class="shp" title="Remove zone">⌀</button></div>
      ${z.t==='c'?`<label>Size<input type="range" id="zR" min="8" max="90" value="${Math.round(z.r)}"></label>`:`<label>Width<input type="range" id="zW" min="16" max="300" value="${Math.round(z.w)}"></label><label>Depth<input type="range" id="zH" min="12" max="160" value="${Math.round(z.h)}"></label>`}
      <p class="small">Drag the shaded zone to move it.</p></div>`:''}
  else if(PB.panel==='menu'){h=`<div class="pbpt">PLAY</div><div class="pbset pbmenu"><button class="btn ghost sm" id="pmAdd">+ Add a player</button>${pos?`<button class="btn ghost sm" id="pmRem">Remove ${esc(pmxLab(dg,pos))}</button>`:''}
      <button class="btn ghost sm" id="pmClr">Clear all routes</button><button class="btn ghost sm" id="pmReset">Reset the formation</button><button class="btn ghost sm" id="pmDel">Delete this play</button></div>`}
  else if(PB.panel==='info'){const cats=pbCats(k,p.side==='D'?'D':'O');
    h=`<div class="pbpt">PLAY INFO</div><div class="pbset pbinfo"><div class="fields"><div class="f" style="max-width:80px"><label for="piNum">No.</label><input id="piNum" value="${esc(p.num??'')}"></div><div class="f" style="flex:1"><label for="piName">Name</label><input id="piName" value="${esc(p.name||'')}"></div></div>
      <div class="f"><label for="piTag">Tag</label><input id="piTag" value="${esc(p.tag||'')}" placeholder="PASS · RED ZONE"></div>
      <div class="f"><label>Categories</label><div class="chips">${cats.map(c=>`<button class="chip ${(p.cats||[]).includes(c)?'on':''}" data-pic="${esc(c)}">${esc(c)}</button>`).join('')}<input id="piNewCat" placeholder="+ new category" style="width:140px"></div></div>
      <div class="f"><label for="piDesc">Notes (what happens)</label><textarea id="piDesc" rows="3">${esc(p.desc||'')}</textarea></div>
      <div class="f"><label for="piReads">Coaching points / reads</label><textarea id="piReads" rows="2">${esc(p.reads||'')}</textarea></div>
      ${H.teams.length>1?`<div class="f"><label for="piTo">Copy to another team</label><select id="piTo"><option value="">Pick a team…</option>${H.teams.filter(x=>x!==k).map(x=>`<option value="${x}">${esc(TEAMS[x].short)} ${esc(TEAMS[x].grade)}</option>`).join('')}</select></div>`:''}
      <div class="btnrow"><button class="btn sm" id="piSave">Save</button><span class="small" id="piMsg"></span></div></div>`}
  el.innerHTML=h;el.style.display=h?'':'none';
  el.querySelectorAll('[data-tr]').forEach(b=>b.onclick=()=>pbEdit(k,dg=>{const xy=dg.pl[pos];dg.rt=(dg.rt||[]).filter(r=>r.pos!==pos||r.s);dg.rt.push({pos,end:'arrow',segs:pmxTree(xy,+b.dataset.tr)})}));
  if($('psLab'))$('psLab').onchange=()=>pbEdit(k,dg=>{dg.lab=dg.lab||{};const v=$('psLab').value.trim().toUpperCase();if(!v||v===pos)delete dg.lab[pos];else dg.lab[pos]=v});
  if($('psName'))$('psName').onchange=()=>{const n=Object.assign({},pbDoc(k).names||{});const v=$('psName').value.trim();if(v)n[pos]=v;else delete n[pos];pbPut(k,{names:n},1);if(v&&!PB.names){PB.names=1;LS.set('pb.names',1)}pbField(k)};
  el.querySelectorAll('[data-col]').forEach(b=>b.onclick=()=>pbEdit(k,dg=>{dg.col=dg.col||{};dg.col[pos]=b.dataset.col}));
  el.querySelectorAll('[data-shp]').forEach(b=>b.onclick=()=>pbEdit(k,dg=>{dg.shp=dg.shp||{};dg.shp[pos]=b.dataset.shp}));
  el.querySelectorAll('[data-zt]').forEach(b=>b.onclick=()=>pbEdit(k,dg=>{const z=dg.zn[pos];if(b.dataset.zt==='x'){delete dg.zn[pos];PB.panel=''}else if(b.dataset.zt==='r'){z.t='r';z.w=z.w||90;z.h=z.h||60}else{z.t='c';z.r=z.r||22}}));
  const rng=(id,key)=>{const i=$(id);if(!i)return;i.oninput=()=>{const p2=pbCur(k);const d2=pmxUp(p2.dg,'D');d2.zn[pos][key]=+i.value;p2.dg=d2;$('pbFld').innerHTML=pmxSvg(d2,{side:'D',edit:true,sel:pos,fade:true,rush:pbRush(k)});pbWireField(k,p2)};i.onchange=()=>pbEdit(k,dg=>{dg.zn[pos][key]=+i.value})};
  rng('zR','r');rng('zW','w');rng('zH','h');
  if($('pmAdd'))$('pmAdd').onclick=()=>pbEdit(k,dg=>{const D2=pbDrawSide(p)==='D';const base=D2?PMX_DPOS:PMX_OPOS;let n=base.find(x=>!dg.pl[x]);if(!n){let i=1;while(dg.pl['P'+i])i++;n='P'+i;dg.col=dg.col||{};dg.col[n]='#8E24AA'}dg.pl[n]=[150,PMX_LOS[D2?'D':'O']+(D2?6:3)*PMX_YD];PB.pos=n;PB.panel=''});
  if($('pmRem'))$('pmRem').onclick=()=>pbEdit(k,dg=>{delete dg.pl[pos];dg.rt=(dg.rt||[]).filter(r=>r.pos!==pos);if(dg.zn)delete dg.zn[pos];PB.pos=null;PB.panel=''});
  if($('pmClr'))$('pmClr').onclick=()=>pbEdit(k,dg=>{dg.rt=[];PB.panel=''});
  if($('pmReset'))$('pmReset').onclick=()=>pbEdit(k,dg=>{const f=pbNewDg(k,pbDrawSide(p));dg.pl=f.pl;dg.lab=f.lab;dg.col=f.col;PB.panel=''});
  if($('pmDel'))$('pmDel').onclick=()=>{if(!sure($('pmDel')))return;PB.open=null;PB.pos=null;PB.panel='';pbSave(k,(pbDoc(k).plays||[]).filter(x=>x.id!==p.id),1)};
  if($('piSave'))$('piSave').onclick=()=>{const cats=[...el.querySelectorAll('[data-pic].on')].map(b=>b.dataset.pic);const nc=$('piNewCat').value.trim();if(nc&&!cats.includes(nc))cats.push(nc);
    const v=$('piNum').value.trim();pbPatch(k,{num:v===''?'':isNaN(+v)?v:+v,name:$('piName').value.trim()||p.name,tag:$('piTag').value.trim(),desc:$('piDesc').value.trim(),reads:$('piReads').value.trim(),cats});
    if(nc){const d=pbDoc(k);const s=p.side==='D'?'D':'O';const C=Object.assign({O:[],D:[]},d.cats||{});if(!C[s].includes(nc))C[s]=pbCats(k,s).concat(C[s].includes(nc)?[]:[nc]).filter((x,i,a)=>a.indexOf(x)===i);pbPut(k,{cats:C},1)}
    PB.panel='';toast('Saved');renderAll()};
  el.querySelectorAll('[data-pic]').forEach(b=>b.onclick=()=>b.classList.toggle('on'));
  if($('piTo'))$('piTo').onchange=async()=>{const to=$('piTo').value;if(!to)return;pbSub(to);const snap=await FB.db.doc(`teams/${to}/hub/playbook`).get();const cur=((snap.exists&&snap.data())||{}).plays||[];
    const c=Object.assign(JSON.parse(JSON.stringify(p)),{id:rid()});if(c.num!==''&&cur.some(x=>x.side===c.side&&+x.num===+c.num))c.num=Math.max(0,...cur.filter(x=>x.side===c.side).map(x=>+x.num||0))+1;
    await FB.db.doc(`teams/${to}/hub/playbook`).set(Object.assign({},(snap.exists&&snap.data())||{},{plays:cur.concat(c),at:Date.now(),by:myName()}));$('piMsg').textContent=`Copied to ${TEAMS[to].short} ${TEAMS[to].grade}${c.num!==p.num?' as #'+c.num:''}.`}}
// Pointer handling: tap a player to select, drag to move him (his route and zone come along), tap the field to add a route point,
// drag a white dot to move that point, drag a zone to move it.
function pbWireField(k,p){const svg=$('pbField');if(!svg)return;const side=pbDrawSide(p);
  const pt=ev=>{const m=svg.getScreenCTM().inverse();const q=new DOMPoint(ev.clientX,ev.clientY).matrixTransform(m);return [Math.round(Math.max(2,Math.min(298,q.x))*10)/10,Math.round(Math.max(2,Math.min(PMX_H-2,q.y))*10)/10]};
  svg.onpointerdown=ev=>{if(PB.anim)return;const t=ev.target;const g=t.closest('[data-pl]'),h=t.closest('[data-pt]'),zn=t.closest('[data-zn]');const xy=pt(ev);
    if(h){PB.drag={kind:'pt',ref:h.dataset.pt,start:xy,moved:false};}
    else if(g){PB.drag={kind:'pl',pos:g.dataset.pl,start:xy,moved:false};}
    else if(zn&&zn.dataset.zn===PB.pos){PB.drag={kind:'zn',pos:zn.dataset.zn,start:xy,moved:false};}
    else{PB.drag={kind:'tap',start:xy,moved:false}}
    PB.drag.base=JSON.parse(JSON.stringify(pmxUp(pbCur(k).dg,side)));svg.setPointerCapture(ev.pointerId);ev.preventDefault()};
  svg.onpointermove=ev=>{const d=PB.drag;if(!d||d.kind==='tap')return;const xy=pt(ev);const dx=xy[0]-d.start[0],dy=xy[1]-d.start[1];if(!d.moved&&Math.hypot(dx,dy)<2.2)return;d.moved=true;
    const dg=JSON.parse(JSON.stringify(d.base));
    if(d.kind==='pl'){const o=dg.pl[d.pos];dg.pl[d.pos]=[Math.round((o[0]+dx)*10)/10,Math.round((o[1]+dy)*10)/10];(dg.rt||[]).forEach(r=>{if(r.pos===d.pos&&!r.s)r.segs.forEach(q=>{q.x=Math.round((q.x+dx)*10)/10;q.y=Math.round((q.y+dy)*10)/10;if(q.c)q.c=q.c.map((v,i)=>Math.round((v+(i%2?dy:dx))*10)/10)})})}
    else if(d.kind==='pt'){const [ri,si]=d.ref.split(':').map(Number);const R=dg.rt[ri],q=R.segs[si],ox=d.base.rt[ri].segs[si].x,oy=d.base.rt[ri].segs[si].y,mx=xy[0]-ox,my=xy[1]-oy;q.x=xy[0];q.y=xy[1];if(q.c){const b=d.base.rt[ri].segs[si].c;q.c=[b[0],b[1],b[2]+mx,b[3]+my]}const nx=R.segs[si+1];if(nx&&nx.c){const b=d.base.rt[ri].segs[si+1].c;nx.c=[b[0]+mx,b[1]+my,b[2],b[3]]}}
    else if(d.kind==='zn'){const z=dg.zn[d.pos];z.dx=Math.round(((z.dx||0)+dx)*10)/10;z.dy=Math.round(((z.dy||0)+dy)*10)/10}
    d.cur=dg;const p2=pbCur(k);$('pbFld').innerHTML=pmxSvg(dg,{side,edit:true,sel:d.kind==='pl'?d.pos:PB.pos,fade:true,names:PB.names?pbDoc(k).names:null,rush:side==='D'?pbRush(k):0});
    const s2=$('pbField');s2.onpointermove=svg.onpointermove;s2.onpointerup=svg.onpointerup;try{s2.setPointerCapture(ev.pointerId)}catch(e){}};
  svg.onpointerup=ev=>{const d=PB.drag;PB.drag=null;if(!d)return;
    if(d.moved&&d.cur){PB.undo.push(JSON.stringify(d.base));const p2=pbCur(k);pbSave(k,(pbDoc(k).plays||[]).map(x=>x.id===p2.id?Object.assign({},x,{dg:d.cur}):x));if(d.kind==='pl'&&!PB.pos)PB.pos=null;pbField(k);return}
    if(d.kind==='pl'){if(PB.pos===d.pos){PB.pos=null;PB.panel=''}else{PB.pos=d.pos;if(PB.panel!=='set'&&PB.panel!=='zone'&&PB.panel!=='tree')PB.panel='';PB.z=PB.d=0}pbField(k);return}
    if(d.kind==='tap'||d.kind==='zn'){if(!PB.pos){if(PB.panel){PB.panel='';pbField(k)}return}const pos=PB.pos;
      pbEdit(k,dg=>{let r=pbRoute(dg,pos);if(!r){r={pos,segs:[],end:'arrow'};dg.rt=(dg.rt||[]).concat(r)}const s={x:d.start[0],y:d.start[1]};if(PB.z)s.z=1;if(PB.d)s.d=1;r.segs.push(s)})}}}
function pbAnimate(k){const p=pbCur(k);if(!p||PB.anim)return;const side=pbDrawSide(p);const dg=pmxUp(p.dg,side);const t0=performance.now(),T=2600;
  const step=now=>{const t=Math.min(1,(now-t0)/T);const d2=JSON.parse(JSON.stringify(dg));Object.keys(d2.pl).forEach(pos=>d2.pl[pos]=pmxAt(dg,pos,t));
    // routes stay drawn from where they started
    d2.rt=(dg.rt||[]).map(r=>r.s||!dg.pl[r.pos]?r:Object.assign({},r,{s:{x:dg.pl[r.pos][0],y:dg.pl[r.pos][1]}}));
    $('pbFld').innerHTML=pmxSvg(d2,{side,names:PB.names?pbDoc(k).names:null});if(t<1)PB.anim=requestAnimationFrame(step);else setTimeout(()=>{PB.anim=null;pbField(k)},700)};
  PB.anim=requestAnimationFrame(step)}

/* ---------- categories, import / export ---------- */
function pbCatDlg(k){const s=PB.side==='D'?'D':'O';const L=pbCats(k,s);
  pbModal(`EDIT CATEGORIES · ${s==='D'?'DEFENSE':'OFFENSE'}`,`<p class="small">Order sets the wristband and call-sheet sections and their colors. Renaming updates every play.</p>
    <div id="ceL">${L.map((c,i)=>`<div class="cerow"><i style="background:${PB_CATCOL[i%PB_CATCOL.length]}"></i><input value="${esc(c)}" data-ce="${i}"><button class="btn ghost sm" data-cu="${i}" ${i?'':'disabled'}>↑</button><button class="btn ghost sm" data-cx="${i}">✕</button></div>`).join('')}</div>
    <div class="btnrow"><input id="ceNew" placeholder="New category"><button class="btn sm" id="ceAdd">Add</button></div><div class="btnrow"><button class="btn" id="ceSave">Save</button></div>`,()=>{
    let cur=L.slice();const ren={};
    const draw=()=>{document.querySelectorAll('[data-cu]').forEach(b=>b.onclick=()=>{collect();const i=+b.dataset.cu;[cur[i-1],cur[i]]=[cur[i],cur[i-1]];redraw()});
      document.querySelectorAll('[data-cx]').forEach(b=>b.onclick=()=>{collect();cur.splice(+b.dataset.cx,1);redraw()})};
    const collect=()=>document.querySelectorAll('[data-ce]').forEach(i=>{const o=cur[+i.dataset.ce];const v=i.value.trim();if(v&&v!==o){ren[o]=v;cur[+i.dataset.ce]=v}});
    const redraw=()=>{$('ceL').innerHTML=cur.map((c,i)=>`<div class="cerow"><i style="background:${PB_CATCOL[i%PB_CATCOL.length]}"></i><input value="${esc(c)}" data-ce="${i}"><button class="btn ghost sm" data-cu="${i}" ${i?'':'disabled'}>↑</button><button class="btn ghost sm" data-cx="${i}">✕</button></div>`).join('');draw()};
    draw();$('ceAdd').onclick=()=>{collect();const v=$('ceNew').value.trim();if(v&&!cur.includes(v))cur.push(v);redraw()};
    $('ceSave').onclick=()=>{collect();const C=Object.assign({O:[],D:[]},pbDoc(k).cats||{});C[s]=cur;const keep=new Set(cur);
      const plays=(pbDoc(k).plays||[]).map(p=>(p.side==='D')===(s==='D')?Object.assign({},p,{cats:(p.cats||[]).map(c=>ren[c]||c).filter(c=>keep.has(c))}):p);
      pbPut(k,{cats:C,plays},1);pbModalClose();renderAll()}})}
function pbModal(title,body,wire){let m=$('pbModal');if(!m){m=document.createElement('div');m.id='pbModal';document.body.appendChild(m)}
  m.innerHTML=`<div class="pbmd" role="dialog" aria-label="${esc(title)}"><div class="pbmh"><button class="pbi" id="pbmX" aria-label="Close">✕</button><b>${esc(title)}</b><span id="pbmR"></span></div><div class="pbmb">${body}</div></div>`;
  m.style.display='flex';$('pbmX').onclick=pbModalClose;m.onclick=e=>{if(e.target===m)pbModalClose()};if(wire)wire()}
function pbModalClose(){const m=$('pbModal');if(m)m.style.display='none'}
function pbExport(k){const d=pbDoc(k);const blob=new Blob([JSON.stringify({format:'hub-playbook',v:1,team:k,exported:new Date().toISOString(),cats:d.cats||{},plays:d.plays||[]},null,1)],{type:'application/json'});
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`${TEAMS[k].short}-${TEAMS[k].grade.replace('/','-')}-playbook.json`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000)}
// Import a play file: plays with the same number and name (or the same name) are updated, the rest are added.
async function pbImport(k,file){if(!file)return;if(/\.pdf$/i.test(file.name)||file.type==='application/pdf')return pbImportPdf(k,file);let J;try{J=JSON.parse(await file.text())}catch(e){toast('That file isn’t a play file.');return}
  if(J.team&&J.team!==k&&TEAMS[J.team]&&!confirm(`This file is for ${TEAMS[J.team].short} ${TEAMS[J.team].grade}. Import it into ${TEAMS[k].short} ${TEAMS[k].grade} anyway?`))return;
  const inc=(J.plays||[]).filter(p=>p&&p.name);if(!inc.length){toast('No plays in that file.');return}
  const cur=(pbDoc(k).plays||[]).slice();const nk=s=>String(s||'').toUpperCase().replace(/[^A-Z0-9]+/g,' ').trim();let upd=0,add=0;
  inc.forEach(p=>{const side=p.side||'O';const same=cur.map((x,j)=>j).filter(j=>cur[j].side===side&&nk(cur[j].name)===nk(p.name));const i=same.length?(same.find(j=>String(cur[j].num)===String(p.num))??same[0]):-1;
    const clean={num:p.num??'',name:p.name,side,cats:p.cats||[],tag:p.tag||'',desc:p.desc||'',reads:p.reads||'',dg:p.dg||pbNewDg(k,side)};
    if(i>=0){const x=cur[i];cur[i]=Object.assign({},x,clean,{id:x.id,cats:[...new Set((x.cats||[]).concat(clean.cats))],desc:clean.desc||x.desc,reads:clean.reads||x.reads,tag:clean.tag||x.tag});upd++}
    else{cur.push(Object.assign({id:rid()},clean));add++}});
  const C=Object.assign({O:[],D:[]},pbDoc(k).cats||{});['O','D'].forEach(s=>{((J.cats||{})[s]||[]).forEach(c=>{if(!C[s].includes(c))C[s].push(c)})});
  await pbPut(k,{plays:cur,cats:C},1);toast(`Imported: ${add} new, ${upd} updated.`);renderAll()}

/* ---------- import a Playmaker X PDF (pmxpdf.js reads the vector drawings) ----------
   Plays whose name matches one you have get its drawing (numbers stay locked); the rest can come in unnumbered. */
async function pbImportPdf(k,file){
  pbModal('Import a Playmaker PDF',`<p id="pbPdfS">Reading ${esc(file.name)}…</p><div class="pbprog"><i id="pbPdfB" style="width:0"></i></div>`);
  let got;try{if(!window.pdfjsLib)throw new Error('The PDF reader didn’t load. Check your connection and try again.');
    pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
    got=pmxBest(await pmxPdfRead(pdfjsLib,new Uint8Array(await file.arrayBuffer()),(n,N)=>{const b=$('pbPdfB'),t=$('pbPdfS');if(b)b.style.width=(100*n/N)+'%';if(t)t.textContent=`Reading page ${n} of ${N}…`}))}
  catch(e){$('pbPdfS').textContent='Couldn’t read that PDF: '+(e&&e.message||e);return}
  if(!got.length){$('pbPdfS').innerHTML='No plays found. In Playmaker X, use Print and pick a <b>Playbooks</b> style (one play per gray title bar), then Save as PDF.';return}
  const cur=pbPlays(k);const nk=pmxKey;const taken=new Set();const match=new Map();
  cur.forEach(p=>{const side=p.side==='D'?'D':'O';const g=got.find(r=>r.side===side&&!taken.has(r)&&nk(r.name)===nk(p.name));if(g){match.set(p.id,g);taken.add(g)}});
  // Plays with no exact match: one PDF play whose name holds every word of yours (QUADS XX OPTIONS → Quads - XX - RADDISH/LETTUCE OPTIONS).
  cur.forEach(p=>{if(match.has(p.id)||p.side==='X')return;const w=nk(p.name).split(' ').filter(Boolean);if(!w.length)return;const side=p.side==='D'?'D':'O';
    const c=got.filter(r=>r.side===side&&!taken.has(r)&&w.every(x=>nk(r.name).split(' ').includes(x)));if(c.length===1){match.set(p.id,c[0]);taken.add(c[0])}});
  const M=cur.filter(p=>match.has(p.id));const drawn=M.filter(pbDrawn).length;const rest=got.filter(r=>!taken.has(r));
  const fuzzy=M.filter(p=>nk(p.name)!==nk(match.get(p.id).name));
  const still=cur.filter(p=>p.side!=='X'&&p.num!==''&&p.num!=null&&!pbDrawn(p)&&!match.has(p.id));
  $('pbPdfS').parentElement.innerHTML=`<p><b>${got.length}</b> plays in the PDF${got.some(r=>r.side==='D')?` (${got.filter(r=>r.side==='D').length} defense)`:''}.</p>
    <p><b>${M.length}</b> match plays you already have${drawn?`, ${drawn} of them already drawn`:''}. Their numbers and names stay as they are.</p>
    ${fuzzy.length?`<p class="small">Matched by close name: ${fuzzy.map(p=>`${esc(String(p.num||''))} ${esc(p.name)} → ${esc(match.get(p.id).name)}`).join(' · ')}</p>`:''}
    ${drawn?`<label class="pbck"><input type="checkbox" id="pbPdfR"> Replace the ${drawn} drawing${drawn===1?'':'s'} you already have</label>`:''}
    ${rest.length?`<label class="pbck"><input type="checkbox" id="pbPdfA" checked> Add the other ${rest.length} as unnumbered plays in “Playmaker library”</label>`:''}
    ${still.length?`<p class="small">Still not drawn after this (no play with that name in the PDF): ${still.map(p=>`${esc(String(p.num))} ${esc(p.name)}`).join(' · ')}</p>`:''}
    <div class="btnrow"><button class="btn" id="pbPdfGo">Import</button><button class="btn ghost" id="pbPdfNo">Cancel</button></div>`;
  $('pbPdfNo').onclick=pbModalClose;
  $('pbPdfGo').onclick=async()=>{const rep=$('pbPdfR')&&$('pbPdfR').checked,addR=$('pbPdfA')&&$('pbPdfA').checked;let upd=0,add=0;
    const plays=(pbDoc(k).plays||[]).map(p=>{const g=match.get(p.id);if(!g||(pbDrawn(p)&&!rep))return p;upd++;return Object.assign({},p,{dg:g.dg})});
    const C=Object.assign({O:[],D:[]},pbDoc(k).cats||{});
    if(addR)rest.forEach(r=>{plays.push({id:rid(),num:'',name:r.name.toUpperCase(),side:r.side,cats:['Playmaker library'],tag:'',desc:'From the Playmaker X PDF.',reads:'',dg:r.dg});add++;
      const s=r.side==='D'?'D':'O';C[s]=C[s]||[];if(!C[s].includes('Playmaker library'))C[s].push('Playmaker library')});
    await pbPut(k,{plays,cats:C},1);pbModalClose();toast(`From the PDF: ${upd} drawn, ${add} added.`);renderAll()}}

/* ---------- print (Playmaker X styles) ---------- */
const PB_PRINT=[['wb','Wristband diagrams'],['wbl','Wristband list'],['cs','Call sheet diagrams'],['csl','Call sheet list'],['book1','Playbook: 1 play a page'],['book1n','Playbook: notes below'],['book1s','Playbook: notes on the side'],['book2','Playbook: 2 a page'],['scout','Scout cards'],['tree','Route tree']];
function pbPrintDlg(k){const s=PB.side==='D'?'D':PB.side;const cats=s==='X'?[]:pbCats(k,s);const O=Object.assign({style:'wb',cat:PB.cat||'',cols:2,w:4,h:2,labels:'both',numbering:'cont',grid:'3x6',icon:'m',lw:'m',names:0,cover:1,copies:1},LS.get('pb.print',{}));
  const seg=(key,opts)=>`<div class="pbo" data-k="${key}">${opts.map(([v,l])=>`<button data-v="${v}" class="${String(O[key])===String(v)?'on':''}">${l}</button>`).join('')}</div>`;
  const body=()=>`<div class="pbpr"><div class="pbpl"><button data-pc="" class="${!O.cat?'on':''}">All ${s==='D'?'defensive':s==='X'?'line check':'offensive'} plays<b>${pbPlays(k).filter(p=>p.side===s).length}</b></button>${cats.map(c=>`<button data-pc="${esc(c)}" class="${O.cat===c?'on':''}">${esc(c)}<b>${pbPlays(k).filter(p=>p.side===s&&(p.cats||[]).includes(c)).length}</b></button>`).join('')}</div>
     <div class="pbps">${PB_PRINT.map(([v,l])=>`<button data-st="${v}" class="${O.style===v?'on':''}">${l}</button>`).join('')}</div>
     <div class="pbpo">${O.style==='wb'||O.style==='wbl'?`<h4>Columns</h4>${seg('cols',[[1,'1'],[2,'2'],[3,'3']])}<h4>Width (inches)</h4>${seg('w',[[3,'3'],[3.5,'3.5'],[4,'4'],[4.5,'4.5'],[5,'5']])}<h4>Height (inches)</h4>${seg('h',[[2,'2'],[2.25,'2.25'],[2.5,'2.5'],[2.75,'2.75'],[3,'3'],[3.5,'3.5']])}<h4>Copies</h4>${seg('copies',[[1,'1'],[2,'2'],[3,'3'],[4,'4']])}`:''}
       ${O.style==='cs'?`<h4>Grid</h4>${seg('grid',[['4x6','24 · 4×6'],['3x6','18 · 3×6'],['4x4','16 · 4×4'],['3x4','12 · 3×4'],['2x3','6 · 2×3']])}<h4>Position icon size</h4>${seg('icon',[['s','Small'],['m','Medium'],['l','Large']])}<h4>Route line weight</h4>${seg('lw',[['s','Thin'],['m','Medium'],['l','Thick']])}`:''}
       ${O.style.startsWith('book')?`<h4>Cover page</h4>${seg('cover',[[1,'Yes'],[0,'No']])}`:''}
       ${O.style!=='tree'?`<h4>Play labels</h4>${seg('labels',[['both','Name & number'],['name','Name'],['num','Number']])}<h4>Numbering</h4>${seg('numbering',[['cont','Continuous'],['sect','By section'],['custom','Play numbers']])}`:''}
       ${['book1','book1n','book1s','book2','scout','cs','wb'].includes(O.style)?`<h4>Player names</h4>${seg('names',[[0,'Hide'],[1,'Show']])}`:''}</div></div>`;
  pbModal('PRINT',`<div id="pbPrB">${body()}</div>`,()=>{$('pbmR').innerHTML='<button class="btn sm" id="pbGo">🖨 Print</button>';
    const wire=()=>{document.querySelectorAll('#pbPrB [data-pc]').forEach(b=>b.onclick=()=>{O.cat=b.dataset.pc;re()});document.querySelectorAll('#pbPrB [data-st]').forEach(b=>b.onclick=()=>{O.style=b.dataset.st;re()});
      document.querySelectorAll('#pbPrB .pbo').forEach(g=>g.querySelectorAll('button').forEach(b=>b.onclick=()=>{const v=b.dataset.v;O[g.dataset.k]=isNaN(+v)?v:+v;re()}))};
    const re=()=>{$('pbPrB').innerHTML=body();wire()};wire();
    $('pbGo').onclick=()=>{LS.set('pb.print',O);const ids=pbPlays(k).filter(p=>p.side===s&&(!O.cat||(p.cats||[]).includes(O.cat))).map(p=>p.id);pbPrintRun(k,Object.assign({},O,{ids,side:s}))}})}
function pbPrintRun(k,O){const t=TEAMS[k];const A=pbPlays(k);const L=(O.ids||[]).map(id=>A.find(p=>p.id===id)).filter(Boolean);if(!L.length&&O.style!=='tree'){toast('No plays to print.');return}
  const side=L[0]?pbDrawSide(L[0]):'O',cats=pbCats(k,side==='D'?'D':'O');const names=O.names?pbDoc(k).names:null;
  // numbering: continuous 1..n in list order, by section (restart per first category), or the plays' own numbers
  const secOf=p=>(p.cats||[]).find(c=>cats.includes(c))||'';const cnt={};
  const nums=L.map((p,i)=>O.numbering==='custom'?(p.num??''):O.numbering==='sect'?(cnt[secOf(p)]=(cnt[secOf(p)]||0)+1):i+1);
  const lab=(p,i)=>O.labels==='name'?esc(p.name):O.labels==='num'?esc(nums[i]):`<b>${esc(nums[i])}</b> ${esc(p.name)}`;
  const col=p=>{const c=secOf(p);return c?PB_CATCOL[cats.indexOf(c)%PB_CATCOL.length]:'#111'};
  const icon={s:.8,m:1,l:1.25}[O.icon||'m'],lw={s:.7,m:1,l:1.45}[O.lw||'m'];
  const dia=(p,o)=>pmxSvg(pmxUp(p.dg,pbDrawSide(p)),Object.assign({side:pbDrawSide(p),names,icon,lw},o||{}));
  const font=`<link href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700;800&display=swap" rel="stylesheet">`;
  const css=`body{font-family:'Barlow Condensed',Arial,sans-serif}.fld{display:block;width:100%;height:auto}.hd{display:flex;align-items:center;gap:10px;border-bottom:4px solid ${t.c1};margin-bottom:8px}.hd img{height:38px}.hd h1{font-size:22px;margin:0;text-transform:uppercase}
    .cut{border:1px dashed #999;break-inside:avoid;page-break-inside:avoid}.lbl{font-weight:800;text-transform:uppercase;font-size:11px;line-height:1.1;padding:2px 4px;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .pg{break-after:page;page-break-after:always}.pg:last-child{break-after:auto}`;
  const head=`<div class="hd"><img src="${new URL('../'+t.path+'/logo.png',location.href).href}" alt=""><h1>${esc(t.name)} ${esc(t.grade)}${O.cat?' · '+esc(O.cat):''}</h1></div>`;
  let body='',extra='';
  if(O.style==='wb'){const W=O.w||4,Hh=O.h||2,C=O.cols||2;const cw=W/C;const ch=cw*.42+.1;const R=Math.max(1,Math.floor(Hh/ch));const per=C*R;
    extra=`.wbs{display:flex;flex-wrap:wrap;gap:.12in}.wb{width:${W}in;height:${Hh}in;display:grid;grid-template-columns:repeat(${C},1fr);grid-auto-rows:${(Hh/R).toFixed(3)}in;overflow:hidden}.wb>div{border:.5px solid #bbb;display:flex;flex-direction:column;overflow:hidden}.wb .lbl{font-size:${Math.max(7,Math.round(cw*3.2))}px}.wb svg{flex:1;min-height:0}`;
    let cards='';for(let c=0;c<(O.copies||1);c++)for(let i=0;i<L.length;i+=per)cards+=`<div class="wb cut">${L.slice(i,i+per).map((p,j)=>`<div><div class="lbl" style="background:${col(p)}">${lab(p,i+j)}</div>${dia(p,{crop:true})}</div>`).join('')}</div>`;
    body=`<div class="wbs">${cards}</div><p style="font-size:10px;color:#666">Cut on the dashed lines. ${per} plays per card (${W}" × ${Hh}").</p>`}
  else if(O.style==='wbl'){const W=O.w||4,Hh=O.h||2,C=O.cols||2;const rows=Math.max(3,Math.floor(Hh/.19));const per=rows*C;
    extra=`.wbs{display:flex;flex-wrap:wrap;gap:.12in}.wb{width:${W}in;height:${Hh}in;display:grid;grid-template-columns:repeat(${C},1fr);grid-auto-flow:column;grid-template-rows:repeat(${rows},1fr);font-size:11px}.wb div{display:flex;align-items:center;gap:4px;border-bottom:.5px solid #ccc;padding:0 3px;overflow:hidden;white-space:nowrap}.wb b{display:inline-block;min-width:18px;text-align:center;color:#fff;border-radius:2px;padding:0 2px}`;
    let cards='';for(let c=0;c<(O.copies||1);c++)for(let i=0;i<L.length;i+=per)cards+=`<div class="wb cut">${L.slice(i,i+per).map((p,j)=>`<div><b style="background:${col(p)}">${esc(nums[i+j])}</b>${esc(O.labels==='num'?'':p.name)}</div>`).join('')}</div>`;body=`<div class="wbs">${cards}</div>`}
  else if(O.style==='cs'){const [c,r]=(O.grid||'3x6').split('x').map(Number);const per=c*r;
    extra=`.cs{display:grid;grid-template-columns:repeat(${c},1fr);gap:4px}.cs>div{border:1px solid #999;break-inside:avoid}.cs .lbl{font-size:${c>=4?10:12}px}`;
    for(let i=0;i<L.length;i+=per)body+=`<div class="pg">${head}<div class="cs">${L.slice(i,i+per).map((p,j)=>`<div><div class="lbl" style="background:${col(p)}">${lab(p,i+j)}</div>${dia(p,{crop:true})}</div>`).join('')}</div></div>`}
  else if(O.style==='csl'){extra=`.csl{columns:3;column-gap:.25in;font-size:12px}.csl div{display:flex;gap:6px;border-bottom:1px solid #ddd;padding:2px 0;break-inside:avoid}.csl b{min-width:22px;text-align:center;color:#fff;border-radius:3px}.csl h3{margin:6px 0 2px;break-after:avoid;font-size:13px}`;
    let last=null;body=head+`<div class="csl">${L.map((p,i)=>{const s=secOf(p);const h=s!==last?`<h3 style="color:${col(p)}">${esc(s||'Other')}</h3>`:'';last=s;return h+`<div><b style="background:${col(p)}">${esc(nums[i])}</b><span>${esc(p.name)}${p.tag?` <small style="color:#666">· ${esc(p.tag)}</small>`:''}</span></div>`}).join('')}</div>`}
  else if(O.style.startsWith('book')||O.style==='scout'){
    extra=`.bk h2{margin:4px 0;font-size:24px;text-transform:uppercase;display:flex;gap:8px;align-items:center}.bk h2 b{background:#111;color:#fff;padding:0 8px;border-radius:4px}.bk .tg{font-weight:800;color:#8B6F1E;letter-spacing:.06em;text-transform:uppercase;font-size:13px}
      .bk .nt{font-family:Arial;font-size:14px;line-height:1.4;margin-top:6px}.side{display:grid;grid-template-columns:1.6fr 1fr;gap:16px;align-items:start}.two{display:grid;gap:12px}.two.lr{grid-template-columns:1fr 1fr}.cover{display:flex;flex-direction:column;align-items:center;justify-content:center;height:9.5in;text-align:center}.cover img{height:2.4in}.cover h1{font-size:44px;margin:.2in 0 0;text-transform:uppercase}`;
    const one=(p,i,wNotes)=>`<div class="bk"><h2>${O.labels!=='name'?`<b>${esc(nums[i])}</b>`:''}${O.labels!=='num'?esc(p.name):''}</h2>${O.style!=='scout'&&p.tag?`<div class="tg">${esc(p.tag)}</div>`:''}
      ${wNotes==='side'?`<div class="side">${dia(p)}<div class="nt">${esc(p.desc||'')}${p.reads?`<p><b>Coaching points:</b> ${esc(p.reads)}</p>`:''}</div></div>`:dia(p)}
      ${wNotes==='below'?`<div class="nt">${esc(p.desc||'')}${p.reads?`<p><b>Coaching points:</b> ${esc(p.reads)}</p>`:''}<div style="border-bottom:1px solid #ccc;height:28px"></div><div style="border-bottom:1px solid #ccc;height:28px"></div></div>`:''}</div>`;
    if(O.cover&&O.style.startsWith('book'))body+=`<div class="pg cover"><img src="${new URL('../'+t.path+'/logo.png',location.href).href}" alt=""><h1>${esc(t.name)}</h1><h2>${esc(t.grade)} · ${esc(O.cat||({D:'Defense',X:'Line checks'}[side]||'Offense'))} · ${new Date().getFullYear()}</h2></div>`;
    if(O.style==='book2')for(let i=0;i<L.length;i+=2)body+=`<div class="pg two">${L.slice(i,i+2).map((p,j)=>one(p,i+j,'')).join('')}</div>`;
    else body+=L.map((p,i)=>`<div class="pg">${one(p,i,O.style==='book1n'?'below':O.style==='book1s'?'side':'')}</div>`).join('')}
  else if(O.style==='tree'){extra=`.tr{display:grid;grid-template-columns:repeat(5,1fr);gap:8px}.tr div{border:1px solid #ccc}.tr h3{margin:2px 4px;font-size:15px}`;
    body=head+`<div class="tr">${PMX_TREE.map((x,i)=>{const dg={v:2,pl:{X:[60,117]},rt:[{pos:'X',end:'arrow',segs:pmxTree([60,117],i)}]};return `<div><h3>${i} · ${x[0].toUpperCase()}</h3>${pmxSvg(dg,{side:'O',crop:true})}</div>`}).join('')}</div><p style="font-family:Arial;font-size:12px">Numbers are the same from either side: the break goes toward the ball (inside) or the sideline (outside) depending on where the player lines up.</p>`}
  printPage(`${t.short} ${t.grade} ${PB_PRINT.find(x=>x[0]===O.style)[1]}`,css+extra,body+font)}

/* ---------- suggested plays ---------- */
function pbSuggHtml(k){if(typeof PB_SUGG==='undefined')return '';const lv=PB.slv||lvOf(k);const have=new Set(pbPlays(k).map(p=>p.name.toUpperCase()));
  const L=PB_SUGG.filter(x=>lv==='all'||x.lv.includes(lv));
  return `<div class="panel"><h2>Suggested plays <span class="r">${L.length}</span></h2><p class="small">Proven flag football concepts from coaching sites and videos, sorted by age. ⚠ marks plays that may run into a P2P rule (screening, extra handoffs, backward passes): check with the league before you install one. Add a play to put it in your playbook, then tweak it in the editor.</p>
    <div class="chips">${Object.entries(LV).map(([v,l])=>`<button class="chip ${lv===v?'on':''}" data-slv="${v}">${esc(l)}</button>`).join('')}<button class="chip ${lv==='all'?'on':''}" data-slv="all">All</button></div></div>
   <div class="pbgrid sugg">${L.map(x=>{const i=PB_SUGG.indexOf(x);const warn=/borderline|confirm|check whether|legal only|not legal/i.test(x.why);return `<div class="pbc"><span class="no">💡</span>${pmxSvg(pbSuggDg(x),{side:'O',title:x.n})}
     <div class="nm">${esc(x.n)}</div><div class="tg">${esc(x.form)} · ${esc(x.tag)}</div>
     <div class="sw">${warn?'⚠ ':''}${esc(x.why)}</div><details><summary>Who does what</summary><div class="sw">${esc(x.how)}</div></details>
     <div class="btnrow">${have.has(x.n.toUpperCase())?'<span class="small">In your playbook ✔</span>':`<button class="btn sm" data-sadd="${i}">+ Add to playbook</button>`}${x.yt?`<a class="btn ghost sm" href="${esc(x.yt)}" target="_blank" rel="noopener">▶ Video</a>`:''}${x.src&&x.src!==x.yt?`<a class="small" href="${esc(x.src)}" target="_blank" rel="noopener">Source</a>`:''}</div></div>`}).join('')}</div>`}
function pbSuggWire(k){document.querySelectorAll('[data-slv]').forEach(b=>b.onclick=()=>{PB.slv=b.dataset.slv;renderAll()});
  document.querySelectorAll('[data-sadd]').forEach(b=>b.onclick=()=>{const x=PB_SUGG[+b.dataset.sadd];const C=Object.assign({O:[],D:[]},pbDoc(k).cats||{});if(!C.O.includes('Suggested'))C.O=pbCats(k,'O').concat('Suggested');
    const p={id:rid(),num:'',name:x.n.toUpperCase(),side:'O',cats:['Suggested'],tag:x.tag,desc:x.why,reads:x.how,dg:pbSuggDg(x)};
    pbPut(k,{plays:(pbDoc(k).plays||[]).concat(p),cats:C},1);toast('Added to the playbook under Suggested. Give it a number when it joins the book.');renderAll()})}
