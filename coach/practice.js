/* ===== Coaches' Hub: Practice =====
   Upcoming practices (from the Schedule tab) → a timed plan built from the flag-football drill library,
   shaped by the team's open "work-on" notes. Playbook plays can be practice blocks too. Print a plan.
   Stored coach-only in teams/<k>/hub/practice: {plans:{<practiceId>:{blocks:[{d,m,note}],focus,at,by}}, notes:[…]}. */
const PCAT={warm:'Warm-up',flags:'Flags & defense',ball:'Ball skills',qb:'QB & center',off:'Offense',team:'Team / game',water:'Water',huddle:'Huddle'};
// lv: grades the drill fits. rushYd / clock come from the P2P rules (7-yard rush & 7-second clock through 3/4, 10 & 5 for 5/6).
const DRILLS=[
 {id:'w_dyn',n:'Dynamic warm-up',cat:'warm',min:6,tags:['Conditioning'],how:'Two lines across the field: high knees, butt kicks, side shuffles both ways, carioca, backpedal, then a 10-yard burst.',pts:'Backpedal low with eyes up. Finish every rep through the cone.'},
 {id:'w_tag',n:'Flag tag',cat:'warm',min:6,tags:['Flag pulling'],how:'Everyone in flag belts inside a coned square. Pull as many flags as you can while keeping your own. Pulled flags go right back on; count your pulls.',pts:'Hips low, eyes on the belt. Hands may not cover your own flags (that’s flag guarding in a game).'},
 {id:'w_relay',n:'Relay races',cat:'warm',min:6,tags:['Conditioning','Handoffs'],how:'Teams of 3–4. Run to the cone and back, hand the ball off to the next runner (no tosses).',pts:'Inside arm up, pocket open; the runner takes the ball, the giver places it.'},
 {id:'f_lane',n:'Flag pull 1-on-1 lane',cat:'flags',min:8,tags:['Flag pulling'],how:'Runner and defender in a 5-yard-wide coned lane. Runner tries to get past; defender breaks down and pulls a flag. Swap.',pts:'Break down two yards away: short steps, knees bent. Eyes on the hips, not the ball. Pull, then hold the flag up high.'},
 {id:'f_angle',n:'Angle pursuit',cat:'flags',min:8,tags:['Flag pulling','Pass coverage'],how:'Ball carrier runs toward the sideline cone; defender starts inside and takes an angle to cut him off before the end zone.',pts:'Aim for where the runner is going, not where he is. Use the sideline as a teammate.'},
 {id:'f_last',n:'Last man standing',cat:'flags',min:6,tags:['Flag pulling','Defense'],how:'One defender between the runner and the end zone. Defender must pull the flag cleanly, never grab the runner.',pts:'In P2P a tackle by the last defender is an automatic touchdown. Breaking down beats lunging.'},
 {id:'f_mirror',n:'Mirror coverage',cat:'flags',min:8,tags:['Pass coverage'],how:'Receiver and defender face each other three yards apart. Receiver shuffles and cuts; defender mirrors. On “ball!” the coach throws and the defender plays it.',pts:'Stay between your man and the end zone. Play the ball when his eyes and hands go up.'},
 {id:'f_zone',n:'Zone drops',cat:'flags',min:8,tags:['Pass coverage','Defense'],how:'On the snap, defenders drop to their landmarks (cones) with eyes on the QB, then break on the throw.',pts:'Sink, don’t chase. Eyes on the QB’s shoulders; the ball goes where they point.'},
 {id:'f_rush',n:'Rush from the mark',cat:'flags',min:8,tags:['Rushing the QB'],how:'Rusher starts at the rush cone (7 yards; 10 yards in 5/6). QB takes the snap and counts the pass clock out loud. Rusher gets home with hands up and pulls the flag before the throw.',pts:'Start behind the cone or it’s illegal rushing (10 yards + first down). Get there under control with hands high. Once the ball is handed off, everyone may cross the line.'},
 {id:'f_align',n:'Defense walk-through',cat:'flags',min:8,tags:['Defense','Plays'],how:'Coach shows offensive formations; the defense calls and lines up in each of our defensive calls from the Playbook, then runs it at half speed.',pts:'Everyone points to their man or zone before the snap. Talk!'},
 {id:'b_diamond',n:'Diamond catching',cat:'ball',min:8,tags:['Catching'],how:'Partners 5–7 yards apart. Above the waist, thumbs and pointer fingers make a diamond; below the waist, pinkies together. Catch, tuck, repeat; step back after 5 clean catches.',pts:'Look the ball all the way into the hands. Tuck it high and tight right away.'},
 {id:'b_gaunt',n:'Gauntlet',cat:'ball',min:8,tags:['Catching'],how:'Receiver jogs across a line of passers who each toss a ball in turn; catch, drop it, catch the next.',pts:'Turn the head and shoulders to each passer. Hands ready before the ball comes.'},
 {id:'b_toe',n:'Sideline toe-taps',cat:'ball',min:6,tags:['Catching','Routes'],how:'Receivers run a short out toward the sideline; the catch counts only with a foot down inbounds.',pts:'P2P needs one foot inbounds. Catch first, then find the line with your feet.'},
 {id:'b_tip',n:'Tip drill',cat:'ball',min:6,tags:['Catching','Pass coverage'],how:'Three in a line. Coach throws to the first, who tips it up; the second catches the tip.',pts:'Great for defenders: attack the ball at its highest point.'},
 {id:'q_snap',n:'Center–QB exchange',cat:'qb',min:8,tags:['Snaps'],how:'Pairs. Center snaps between the legs (3/4 and up must snap between the legs) on the QB’s cadence; QB catches it and sets the feet. 20 clean snaps each, then switch.',pts:'Ball set on the ground, center’s feet behind it. Same cadence every time. A bad snap is a lost play.'},
 {id:'q_feet',n:'QB drop and throw',cat:'qb',min:8,tags:['QB throws'],how:'QBs take the snap, 3-step drop, set, throw to a stationary target at 8, 12 and 15 yards.',pts:'Point the front shoulder at the target, step to it, follow through to the opposite hip.'},
 {id:'q_clock',n:'Beat the pass clock',cat:'qb',min:8,tags:['QB throws','Rushing the QB'],how:'QB takes the snap while a coach counts the pass clock (7 seconds through 3/4, 5 in 5/6). Receivers run their routes; the QB must throw or hand off before the count ends.',pts:'Know where you’re going before the snap. Throw it away beats a loss of down. The QB may not run with the ball.'},
 {id:'q_read',n:'Read the defender',cat:'qb',min:8,tags:['QB throws','Plays'],how:'One defender stands between two receivers. QB reads him: throw to the one he doesn’t cover.',pts:'Eyes on the defender, not the receiver. Decide quickly.'},
 {id:'o_tree',n:'Route tree on air',cat:'off',min:10,tags:['Routes'],how:'Receivers line up at X, Y and slot spots and run hitch, slant, out, in, go, post and corner on the QB’s cadence; QBs throw.',pts:'Sell vertical before every break. Plant hard on the outside foot. Come back to the ball.'},
 {id:'o_hand',n:'Handoffs, pitches and fakes',cat:'off',min:8,tags:['Handoffs'],how:'QB and runners rehearse the handoffs, pitches and fakes our plays use, including jet motion.',pts:'The QB can’t run in P2P, so every run starts with a clean exchange. Sell the fake with the eyes too.'},
 {id:'o_space',n:'Line up and motion',cat:'off',min:6,tags:['Spacing','Penalties'],how:'Call formations from the Playbook; everyone gets set fast. Add one motion man.',pts:'Everyone except the QB at least 1.5 yards from the center. Only one player in motion at a time; set a full second before the snap.'},
 {id:'o_norun',n:'No-run zone plays',cat:'off',min:8,tags:['Plays','Penalties'],how:'Ball on the no-run zone (3 yards each side of midfield or from the goal line). Run only passes that go past the line of scrimmage.',pts:'Refs announce “no run zone.” Have two pass plays ready for it.'},
 {id:'t_scrim',n:'Scrimmage 6 v 6',cat:'team',min:12,tags:['Plays','Defense'],how:'Live 6 v 6 with real downs: 3 plays to cross midfield, then 3 (5/6) or 4 (3/4 and 1/2) to score. Coach calls the plays.',pts:'Run our calls only. Stop to fix alignment, then go again.'},
 {id:'t_red',n:'Red zone and extra points',cat:'team',min:10,tags:['Plays','Extra points'],how:'Ball at the 10. Offense gets 4 tries to score, then an extra point: 1 point from the 5, 2 points from the 10.',pts:'Use our goal-line and extra-point plays. Defense: no tackles, cover the end line.'},
 {id:'t_two',n:'Two-minute drill',cat:'team',min:8,tags:['Plays','Conditioning'],how:'Running clock, offense hurries to the line after each play; coach calls plays from a wristband list.',pts:'Get set fast, hear the call, snap it. No delay of game.'},
 {id:'water',n:'Water break',cat:'water',min:3,tags:[],how:'Everyone drinks.',pts:'More breaks on hot days.'},
 {id:'huddle',n:'Team huddle',cat:'huddle',min:4,tags:[],how:'Recap what we worked on, shout-outs, game reminders (start time, arrive by, field).',pts:'Finish with the team cheer.'}];
const PTAGS=['Flag pulling','Pass coverage','Rushing the QB','Defense','Catching','Routes','Snaps','QB throws','Handoffs','Spacing','Penalties','Plays','Extra points','Conditioning'];
// Practices run 60 or 90 minutes (the toggle at the top of the tab); each length has its own base plan.
const PTPL=[{cat:'warm',d:'w_dyn',m:6},{cat:'warm',d:'w_tag',m:6,flex:1},{cat:'ball',d:'b_diamond',m:8,flex:1},{cat:'qb',d:'q_snap',m:8,flex:1},{cat:'water',d:'water',m:3},
  {cat:'flags',d:'f_lane',m:8,flex:1},{cat:'off',d:'o_tree',m:8,flex:1},{cat:'team',d:'t_scrim',m:10,flex:1},{cat:'huddle',d:'huddle',m:3}];
const PTPL90=[{cat:'warm',d:'w_dyn',m:6},{cat:'warm',d:'w_tag',m:6,flex:1},{cat:'ball',d:'b_diamond',m:8,flex:1},{cat:'qb',d:'q_snap',m:8,flex:1},{cat:'water',d:'water',m:3},
  {cat:'flags',d:'f_lane',m:8,flex:1},{cat:'flags',d:'f_rush',m:8,flex:1},{cat:'water',d:'water',m:3},{cat:'off',d:'o_tree',m:10,flex:1},{cat:'flags',d:'f_align',m:8,flex:1},
  {cat:'team',d:'t_scrim',m:18,flex:1},{cat:'huddle',d:'huddle',m:4}];
const PLENS=[60,90];
function prLen(k){const v=+prDoc(k).len;return PLENS.includes(v)?v:60}
function prEnd(it,k){return prTime(it.start,prLen(k))}
const SAMPLE_PR={id:'sample',sample:true,date:'',start:'17:30',loc:''};
const PR={sel:null,data:{},on:{},msg:''};
function prSub(k){if(PR.on[k])return;PR.on[k]=FB.db.doc(`teams/${k}/hub/practice`).onSnapshot(s=>{PR.data[k]=s.exists?s.data():{};if(H.view==='practice'&&H.k===k)renderSoon()},e=>{PR.data[k]=PR.data[k]||{};if(e&&e.code==='permission-denied'){H.denied=true;banner()}})}
function prDoc(k){return PR.data[k]||{}}
/* Coach-added (written-in) drills live in the team's own practice doc (drills:[…]), so every coach on that team can pick them. */
function customDrills(k,all){return ((prDoc(k||H.k).drills)||[]).filter(x=>x&&x.id&&(all||!x.gone)).map(x=>Object.assign({lv:['beg','int','adv'],tags:[],how:'',pts:'',min:8},x,{custom:1}))}
function allDrills(k){return DRILLS.concat(customDrills(k))}
function cdAdd(k,dr){return prSave(k,{drills:(prDoc(k).drills||[]).concat(dr)})}
function cdDel(k,id){return prSave(k,{drills:(prDoc(k).drills||[]).map(x=>x.id===id?Object.assign({},x,{gone:true}):x)})}  // hidden, so plans that use it keep its name
function cdForm(pre,cat){return `<div class="cdf" id="${pre}F"><div class="f"><label for="${pre}N">Drill name</label><input id="${pre}N" placeholder="e.g. Sharks and minnows"></div>
   <div class="cdr"><select id="${pre}C" aria-label="Category">${Object.entries(PCAT).map(([v,l])=>`<option value="${v}" ${v===cat?'selected':''}>${esc(l)}</option>`).join('')}</select>
    <label class="small"><input type="number" id="${pre}M" min="1" max="60" value="8" style="width:56px"> min</label></div>
   <textarea id="${pre}H" rows="2" placeholder="How to run it (optional)"></textarea><input id="${pre}P" placeholder="Coaching point (optional)">
   <div class="btnrow"><button class="btn sm" id="${pre}S">Add to the drill library</button><button class="btn ghost sm" id="${pre}X">Cancel</button><span class="small" id="${pre}Msg">Every coach on this team will be able to pick it.</span></div></div>`}
function cdRead(pre,k){const n=$(pre+'N').value.trim();if(!n){$(pre+'Msg').textContent='Give it a name first.';$(pre+'N').focus();return null}
  const dup=allDrills(k).find(x=>x.n.toLowerCase()===n.toLowerCase());if(dup)return dup;
  return {id:'c_'+rid(),n,cat:$(pre+'C').value,min:Math.max(1,+$(pre+'M').value||8),how:$(pre+'H').value.trim(),pts:$(pre+'P').value.trim(),lv:['beg','int','adv'],tags:[],by:myName(),team:k,at:Date.now()}}
function prSave(k,patch){const d=Object.assign({},prDoc(k),patch,{at:Date.now(),by:H.me});PR.data[k]=d;renderSoon();return FB.db.doc(`teams/${k}/hub/practice`).set(d).catch(e=>toast('Didn’t save: '+(e.code||e.message)))}
function playDrills(k){return (typeof pbPlays==='function'?pbPlays(k):[]).filter(p=>p.side!=='X').map(p=>({id:'play:'+p.id,n:`${p.side==='D'?'Defense':'Play'} ${p.num?p.num+' ':''}${p.name||''}`.trim(),cat:p.side==='D'?'flags':'off',min:6,tags:['Plays'],how:p.desc||'Walk it through, then full speed.',pts:p.reads||'',play:p.id}))}
function DR(k,id){return allDrills(k).find(x=>x.id===id)||customDrills(k,1).find(x=>x.id===id)||playDrills(k).find(x=>x.id===id)||{n:'(removed drill)',cat:'team',how:'',pts:''}}
function prNotes(k){return (prDoc(k).notes||[]).slice()}
function noteTagsOf(n){if(n.tags&&n.tags.length)return n.tags;const t=[];const K=[[/flag|pull|tackl/i,'Flag pulling'],[/cover|\bman\b|man.to.man|\bzone|wide open|got open|left open/i,'Pass coverage'],[/rush|blitz|sack/i,'Rushing the QB'],[/catch|drop|hands/i,'Catching'],[/route|slant|cut/i,'Routes'],[/snap|center|exchange/i,'Snaps'],[/throw|qb|pass/i,'QB throws'],[/hand ?off|pitch|fake|fumbl/i,'Handoffs'],[/spac|motion|line up|align/i,'Spacing'],[/penalt|offside|false start|flag guard/i,'Penalties'],[/\bplays?\b|play.?call|\bcalls?\b/i,'Plays'],[/extra point|\bxps?\b|\bpats?\b|conversion/i,'Extra points'],[/tired|condition|winded|\bruns?\b|running/i,'Conditioning']];
  K.forEach(([re,tag])=>{if(re.test(n.text||'')&&!t.includes(tag))t.push(tag)});return t}
function openTagsOf(k){const c={};prNotes(k).filter(n=>!n.done).forEach(n=>noteTagsOf(n).forEach(t=>c[t]=(c[t]||0)+1));return Object.entries(c).sort((a,b)=>b[1]-a[1]).map(x=>x[0])}
function minsOf(a,b){if(!a||!b)return 60;const [h1,m1]=a.split(':').map(Number),[h2,m2]=b.split(':').map(Number);const d=h2*60+m2-(h1*60+m1);return d>0?d:60}
// A plan for the practice length, with flexible blocks swapped toward open work-on notes.
function prSuggest(k,len){const tags=openTagsOf(k),used=[];const TP=len>=90?PTPL90:PTPL;const sc=len/TP.reduce((a,b)=>a+b.m,0);
  const P=TP.map(b=>({d:b.d,m:Math.max(2,Math.round(b.m*sc)),note:'',cat:b.cat,flex:b.flex}));
  tags.forEach(tag=>{const have=P.find(b=>(DR(k,b.d).tags||[]).includes(tag));if(have){have.note=have.note?have.note+', '+tag:'Work-on: '+tag;have.lock=1;used.push(tag);return}const c=DRILLS.find(x=>x.tags.includes(tag)&&drFits(k,x)&&!P.some(b=>b.d===x.id))||DRILLS.find(x=>x.tags.includes(tag)&&!P.some(b=>b.d===x.id));if(!c)return;
    const slot=P.find(b=>b.flex&&b.cat===c.cat&&!b.lock)||P.find(b=>b.flex&&!b.lock&&b.cat!=='team');if(slot){slot.d=c.id;slot.cat=c.cat;slot.lock=1;slot.note='Work-on: '+tag;used.push(tag)}});
  const tot=P.reduce((a,b)=>a+b.m,0);if(tot!==len){const t=P.find(b=>b.cat==='team')||P[P.length-1];t.m=Math.max(2,t.m+len-tot)}
  PR.msg=tags.length?(used.length?'Built around: '+used.join(', ')+'.':'Your open notes are already covered.'):'No open work-on notes yet, so this is the standard plan.';
  return P.map(b=>({d:b.d,m:b.m,note:b.note}))}
function prTime(start,addM){const [h,m]=(start||'17:00').split(':').map(Number);const t=h*60+m+addM;return String(Math.floor(t/60)%24).padStart(2,'0')+':'+String(t%60).padStart(2,'0')}

RENDER.practice=function(){const k=H.k,t=T();prSub(k);if(typeof pbSub==='function')pbSub(k);
  if(!PR.data[k]){$('main').innerHTML='<div class="panel">Loading practices…</div>';return}
  const today=ymd(new Date());const L=pracList(k).filter(p=>p.date>=today||p.id===PR.sel);const D=prDoc(k),plans=D.plans||{};
  if(!PR.sel||!pracList(k).some(p=>p.id===PR.sel))PR.sel=(L.find(p=>!p.cancelled)||{}).id||null;
  const it=pracList(k).find(p=>p.id===PR.sel)||(L.length?null:SAMPLE_PR);const len=prLen(k);const notes=prNotes(k).sort((a,b)=>(a.done-b.done)||b.at-a.at);const tags=openTagsOf(k);
  $('main').innerHTML=`<div class="panel prtop"><h2>Practice length</h2><div class="lenseg" role="group" aria-label="Practice length">${PLENS.map(m=>`<button data-plen="${m}" class="${m===len?'on':''}" aria-pressed="${m===len}">${m} min</button>`).join('')}</div>
    <span class="small">Every ${esc(t.short)} ${esc(t.grade)} plan is built for ${len} minutes. Changes it for all the team’s coaches.</span></div>
   <div class="g2w"><div>
   <div class="panel"><h2>Practices <span class="r">${esc(t.short)} ${esc(t.grade)}</span></h2>
    ${L.length?`<div class="plist">${L.slice(0,14).map(p=>`<button class="gp ${p.id===PR.sel?'on':''} ${p.cancelled?'cx':''}" data-pr="${esc(p.id)}"><b>${esc(fmtD(p.date))} · ${t12(p.start)}</b><span>${p.cancelled?'Cancelled':(plans[p.id]&&(plans[p.id].blocks||[]).length?'Plan ✓':'No plan yet')}${p.loc?' · '+esc(p.loc):''}</span></button>`).join('')}</div>`
      :'<p class="small">No practices on the schedule yet, so below is a <b>sample plan</b> to look over and change before the first one. Add a weekly practice or a one-off on the <b>Schedule</b> tab and each practice gets its own plan (starting from this one).</p>'}</div>
   ${it?prPlanHtml(k,it,plans[it.id]):''}</div>
   <div><div class="panel" data-fold="prNotes"><h2>Work-on notes <span class="r">shape the next plan</span></h2>
    <div class="f"><label for="nTx">What should we work on?</label><textarea id="nTx" rows="2" placeholder="e.g. Dropped too many easy catches; rushers jumped early"></textarea></div>
    <div class="chips" style="margin-top:6px">${PTAGS.map(x=>`<button class="chip" data-nt="${esc(x)}">${esc(x)}</button>`).join('')}</div>
    <div class="btnrow"><button class="btn sm" id="nAdd">Save note</button><span class="small">Tags are optional; words like “catch” or “rush” are picked up.</span></div>
    ${tags.length?`<p class="small" style="margin-top:8px"><b>Open:</b> ${tags.map(esc).join(' · ')}</p>`:''}
    ${notes.length?'<div class="notel">'+notes.slice(0,30).map(n=>`<div class="note ${n.done?'done':''}"><div><div>${esc(n.text)}</div><div class="small">${esc(n.who||'Coach')} · ${new Date(n.at).toLocaleDateString(undefined,{month:'numeric',day:'numeric'})}${noteTagsOf(n).length?' · '+noteTagsOf(n).map(esc).join(', '):''}</div></div><div class="btnrow" style="margin:0"><button class="btn ghost sm" data-nd="${esc(n.id)}">${n.done?'Reopen':'Done'}</button><button class="btn ghost sm" data-nx="${esc(n.id)}">✕</button></div></div>`).join('')+'</div>':'<p class="small">No notes yet. Jot what you see at games and practices; the planner leans on them.</p>'}</div>
    <div class="panel" id="drLib" data-fold="prLib"></div></div></div>`;
  drLibDraw(k);
  const on=(s,f)=>document.querySelectorAll(s).forEach(b=>b.onclick=()=>f(b));
  on('[data-pr]',b=>{PR.sel=b.dataset.pr;PR.msg='';renderAll()});
  on('[data-plen]',b=>{const m=+b.dataset.plen;if(m!==prLen(k))prSave(k,{len:m})});
  let nSel=[];on('[data-nt]',b=>{const x=b.dataset.nt;nSel=nSel.includes(x)?nSel.filter(y=>y!==x):nSel.concat(x);b.classList.toggle('on',nSel.includes(x))});
  $('nAdd').onclick=()=>{const tx=$('nTx').value.trim();if(!tx)return;const n={id:rid(),text:tx,tags:nSel,done:false,at:Date.now(),who:myName()};prSave(k,{notes:prNotes(k).concat(n)});$('nTx').value=''};
  on('[data-nd]',b=>prSave(k,{notes:prNotes(k).map(n=>n.id===b.dataset.nd?Object.assign({},n,{done:!n.done}):n)}));
  on('[data-nx]',b=>{if(!sure(b))return;prSave(k,{notes:prNotes(k).filter(n=>n.id!==b.dataset.nx)})});
  if(it)prWire(k,it,plans)};
function prPlanHtml(k,it,saved){const t=T(),len=prLen(k),end=prEnd(it,k);const isSug=!(saved&&(saved.blocks||[]).length);
  // A practice with no plan of its own starts from the sample plan, if the coaches made one.
  const def=prDef(k);
  const base=!isSug?null:def?def:(!it.sample&&((prDoc(k).plans||{}).sample||{}).blocks||[]).length?prDoc(k).plans.sample:null;
  const B=isSug?(base?JSON.parse(JSON.stringify(base.blocks)):prSuggest(k,len)):saved.blocks;if(base)PR.msg=base===def?'Started from your default plan.':'Started from your sample plan.';PR.cur=JSON.parse(JSON.stringify(B));
  const opts=allDrills(k).concat(customDrills(k,1).filter(x=>x.gone&&B.some(b=>b.d===x.id)),playDrills(k));let m0=0;const tot=B.reduce((a,b)=>a+(+b.m||0),0);
  return `<div class="panel"><h2>${it.cancelled?'<s>':''}${it.sample?'Sample practice plan':'Practice plan · '+esc(longD(it.date))}${it.cancelled?'</s>':''} <span class="r">${len} min${it.sample?'':' · '+t12(it.start)+'–'+t12(end)}${it.loc?' · '+esc(it.loc):''}</span></h2>
   <div class="defbar">${def?`<span class="small">📌 Default plan: ${def.blocks.length} blocks, set by ${esc(def.by||'a coach')} ${new Date(def.at).toLocaleDateString(undefined,{month:'numeric',day:'numeric'})}. New practices start from it.</span>`:`<span class="small">No default plan yet. Build one you like and set it as the default; every new ${len}-minute practice starts from it.</span>`}
    <span class="btnrow"><button class="btn ghost sm" id="prDefSet">📌 Set as our default plan</button>${def?'<button class="btn ghost sm" id="prDefUse">↺ Start over from the default</button>':''}</span></div>
   ${it.sample?'<div class="sampleban"><b>Sample plan.</b> Edit it like a real one: swap drills, change minutes, add notes, then Save. Practices you schedule start from it, unless you set a default plan (that comes first).</div>':''}
   ${it.cancelled?'<p class="small"><b>This practice is cancelled.</b> You can still plan it if it comes back.</p>':''}
   <div class="f"><label for="prFocus">Focus</label><input id="prFocus" value="${esc((saved||{}).focus||'')}" placeholder="${esc(openTagsOf(k).slice(0,3).join(', ')||'e.g. catching, rush from the mark')}"></div>
   <div class="tl">${B.map((b,i)=>`<div style="flex:${b.m}" class="${i%2?'a':'b'}" title="${esc(DR(k,b.d).n)}">${esc(DR(k,b.d).n)}</div>`).join('')}</div>
   <p class="small">${isSug&&!base?'<b>Suggested plan.</b> Change anything, then Save. ':''}${tot} of ${len} min planned${tot!==len?` · <b style="color:var(--bad,#b3261e)">${tot>len?'over':'under'} by ${Math.abs(tot-len)}</b>`:''}${PR.msg?' · '+esc(PR.msg):''}</p>
   ${B.map((b,i)=>{const s=m0;m0+=(+b.m||0);const d=DR(k,b.d);return `<div class="blk"><div class="tm">${it.sample?s+'′':t12(prTime(it.start,s)).replace(/ [AP]M/,'')}</div>
     <div><div class="small bcat">${esc(PCAT[d.cat]||'')}</div>
      <select data-bi="${i}" data-bf="d" aria-label="Drill">${Object.keys(PCAT).map(c=>{const g=opts.filter(x=>!x.play&&x.cat===c&&(drFits(k,x)||x.id===b.d));return g.length?`<optgroup label="${esc(PCAT[c])}">${g.map(x=>`<option value="${esc(x.id)}" ${x.id===b.d?'selected':''}>${esc(x.n)}${x.yt?' ▶':''}${x.custom?' ✎':''}</option>`).join('')}</optgroup>`:''}).join('')}${opts.some(x=>x.play)?`<optgroup label="Playbook">${opts.filter(x=>x.play).map(x=>`<option value="${esc(x.id)}" ${x.id===b.d?'selected':''}>${esc(x.n)}</option>`).join('')}</optgroup>`:''}<option value="__new">✎ Write in a drill…</option></select>
      ${PR.wi===i?cdForm('wi',d.cat):''}
      ${d.how||d.pts||d.yt?`<details class="bhow"><summary class="small">How to run it${d.yt?' · ▶ video':''}</summary><div class="small">${esc(d.how||'')}${d.pts?'<br><i>Coach it:</i> '+esc(d.pts):''}${d.yt?` <a href="${esc(d.yt)}" target="_blank" rel="noopener">▶ Watch it</a>`:''}</div></details>`:''}
      ${d.play&&typeof pbDiagram==='function'?`<div style="max-width:260px;margin-top:6px">${pbDiagram(k,d.play,{small:true})}</div>`:''}
      <input data-bi="${i}" data-bf="note" value="${esc(b.note||'')}" placeholder="Note (groups, who, tweak)" class="bnote"></div>
     <div class="bmin"><input type="number" min="1" max="60" data-bi="${i}" data-bf="m" value="${b.m}" aria-label="Minutes"><span class="small">min</span></div>
     <div class="btnrow bbtn"><button class="btn ghost sm" data-bu="${i}" aria-label="Move up">▲</button><button class="btn ghost sm" data-bx="${i}" aria-label="Remove">✕</button></div></div>`}).join('')}
   <div class="btnrow"><button class="btn ghost sm" id="bAdd">+ Add block</button><button class="btn ghost sm" id="bSug">↻ Rebuild from notes</button><button class="btn ghost sm" id="bLast">⧉ Copy last plan</button></div>
   <div class="btnrow"><button class="btn" id="prSave">${isSug?'Save this plan':'Save changes'}</button><button class="btn ghost" id="prPrint">🖨 Print plan</button><span class="small" id="prMsg"></span></div></div>`}
function prWire(k,it,plans){const P=PR.cur;const save=()=>{const p=Object.assign({},plans);p[it.id]={blocks:P,focus:$('prFocus').value.trim(),at:Date.now(),by:myName()};return prSave(k,{plans:p})};
  document.querySelectorAll('[data-bf]').forEach(el=>el.onchange=()=>{const b=P[+el.dataset.bi],f=el.dataset.bf;
    if(f==='d'&&el.value==='__new'){PR.wi=+el.dataset.bi;el.value=b.d;renderAll();setTimeout(()=>$('wiN')&&$('wiN').focus(),30);return}
    b[f]=f==='m'?Math.max(1,+el.value||1):el.value;save()});
  document.querySelectorAll('[data-bx]').forEach(b=>b.onclick=()=>{P.splice(+b.dataset.bx,1);save()});
  document.querySelectorAll('[data-bu]').forEach(b=>b.onclick=()=>{const i=+b.dataset.bu;if(i>0){[P[i-1],P[i]]=[P[i],P[i-1]];save()}});
  $('bAdd').onclick=()=>{P.push({d:'f_lane',m:8,note:''});save()};
  $('bSug').onclick=()=>{P.splice(0,P.length,...prSuggest(k,prLen(k)));save()};
  $('bLast').onclick=()=>{const prev=Object.entries(plans).filter(([id,p])=>id!==it.id&&p&&(p.blocks||[]).length).sort((a,b)=>(b[1].at||0)-(a[1].at||0))[0];
    if(!prev){$('prMsg').textContent='No earlier saved plan yet.';return}P.splice(0,P.length,...JSON.parse(JSON.stringify(prev[1].blocks)));save()};
  $('prFocus').onchange=save;
  if($('wiF')){const i=PR.wi;$('wiM').value=P[i]?P[i].m:8;$('wiX').onclick=()=>{PR.wi=null;renderAll()};
    $('wiS').onclick=async()=>{const dr=cdRead('wi',k);if(!dr||!P[i])return;PR.wi=null;const isNew=!dr.custom&&!DRILLS.includes(dr);
      P[i].d=dr.id;P[i].m=+$('wiM').value||P[i].m;await save();
      if(isNew){await cdAdd(k,dr);toast('Added to your team’s drill library.')}else toast('That drill is already in the library, so it’s used here.')}}
  $('prDefSet').onclick=async()=>{const D=prDoc(k),def=Object.assign({},D.def||{});def[prLen(k)]={blocks:JSON.parse(JSON.stringify(P)),focus:$('prFocus').value.trim(),at:Date.now(),by:myName()};
    const p=Object.assign({},plans);p[it.id]={blocks:P,focus:$('prFocus').value.trim(),at:Date.now(),by:myName()};await prSave(k,{def,plans:p});toast('Saved as the default plan. New practices start from it.')};
  if($('prDefUse'))$('prDefUse').onclick=()=>{if(!sure($('prDefUse')))return;const d=prDef(k);if(!d)return;P.splice(0,P.length,...JSON.parse(JSON.stringify(d.blocks)));$('prFocus').value=d.focus||'';save()};
  $('prSave').onclick=async()=>{await save();$('prMsg').textContent='Saved for every coach on the team.'};
  $('prPrint').onclick=()=>prPrint(k,Object.assign({},it,{end:prEnd(it,k)}),P,$('prFocus').value.trim())}
function prDef(k){const d=(prDoc(k).def||{})[prLen(k)];return d&&(d.blocks||[]).length?d:null}
function prPrint(k,it,P,focus){const t=TEAMS[k];let m0=0;
  const rows=P.map(b=>{const s=m0;m0+=(+b.m||0);const d=DR(k,b.d);return `<tr><td class="tm">${it.sample?s+' min in':t12(prTime(it.start,s))}<br><span>${b.m} min</span></td><td><div class="ct">${esc(PCAT[d.cat]||'')}</div><div class="nm">${esc(d.n)}</div><div>${esc(d.how||'')}</div>${d.pts?`<div class="pt">Coach it: ${esc(d.pts)}</div>`:''}${d.play&&typeof pbDiagram==='function'?`<div style="width:2.6in;margin-top:4px">${pbDiagram(k,d.play,{small:true,print:true})}</div>`:''}${b.note?`<div class="nt">${esc(b.note)}</div>`:''}</td></tr>`}).join('');
  printPage(`${t.short} ${t.grade} practice ${it.date}`,`.hd{display:flex;align-items:center;gap:12px;border-bottom:5px solid ${t.c1};padding-bottom:6px}.hd img{height:56px}.hd h1{margin:0;font-size:28px}.hd div div{font-size:12px;font-weight:700;color:#444}
    .fc{margin:8px 0;font-weight:700;font-size:13px}table{width:100%;border-collapse:collapse;font-size:12px}td{border-bottom:1px solid #ccc;padding:6px 4px;vertical-align:top}td.tm{width:70px;font-weight:800}td.tm span{font-weight:400;color:#555}
    .ct{font-size:9.5px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:#666}.nm{font-weight:800;font-size:13px}.pt{font-style:italic;color:#333;margin-top:2px}.nt{margin-top:3px;font-weight:700}`,
    `<div class="hd"><img src="${location.origin}${location.pathname.replace(/coach\/.*$/,'')}${t.path}/logo.png" alt=""><div><h1>${esc(t.short)} ${esc(t.grade)} practice</h1><div>${it.sample?'Sample plan · '+(+(P.reduce((a,b)=>a+(+b.m||0),0)))+' min':esc(longD(it.date))+' · '+t12(it.start)+'–'+t12(it.end)}${it.loc?' · '+esc(it.loc):''}</div></div></div>${focus?`<div class="fc">FOCUS: ${esc(focus)}</div>`:''}<table>${rows}</table>`)}

// The library: filter by level (defaults to this team's grade), category and words; ▶ opens the demo video.
function drLibDraw(k){const el=$('drLib');if(!el)return;const lv=PR.lv||lvOf(k),c=PR.dc||'';
  const hint={beg:'1st/2nd: fun, short, lots of touches.',int:'3rd/4th: real routes and reads; rush timing, zone vs man.',adv:'5th/6th: route timing, spacing, concepts and reads.'}[lv]||'';
  el.innerHTML=`<h2>Drill library <span class="r" id="drN"></span></h2>
   ${PR.lib?cdForm('lb',c||'ball'):'<div class="btnrow" style="margin:0 0 6px"><button class="btn ghost sm" id="drAdd">✎ Add a drill that isn’t here</button></div>'}
   <div class="drf"><select id="drLv" aria-label="Level">${Object.entries(LV).map(([v,l])=>`<option value="${v}" ${lv===v?'selected':''}>${esc(l)}</option>`).join('')}<option value="all" ${lv==='all'?'selected':''}>All levels</option></select>
    <select id="drC" aria-label="Category"><option value="">Every category</option><option value="mine" ${c==='mine'?'selected':''}>✎ Added by our coaches</option>${Object.entries(PCAT).filter(([v])=>allDrills(k).some(d=>d.cat===v)).map(([v,l])=>`<option value="${v}" ${c===v?'selected':''}>${esc(l)}</option>`).join('')}</select>
    <input id="drQ" type="search" value="${esc(PR.dq||'')}" placeholder="Search (route, rush…)"></div>
   <p class="small drh">${esc(hint)} Tap a drill for how to run it. ▶ = demo video on YouTube (watch before you share).</p>
   <div class="drlist" id="drList"></div>`;
  if($('drAdd'))$('drAdd').onclick=()=>{PR.lib=1;drLibDraw(k);$('lbN').focus()};
  if($('lbF')){$('lbX').onclick=()=>{PR.lib=0;drLibDraw(k)};$('lbS').onclick=async()=>{const dr=cdRead('lb',k);if(!dr)return;
    if(dr.custom||DRILLS.includes(dr)){$('lbMsg').textContent='“'+dr.n+'” is already in the library.';return}
    await cdAdd(k,dr);PR.lib=0;PR.dq='';PR.dc='mine';drLibDraw(k);toast('Added to your team’s drill library.')}}
  $('drLv').onchange=e=>{PR.lv=e.target.value;drLibDraw(k)};$('drC').onchange=e=>{PR.dc=e.target.value;drLibList(k)};
  $('drQ').oninput=()=>{PR.dq=$('drQ').value;clearTimeout(PR.dqt);PR.dqt=setTimeout(()=>drLibList(k),150)};drLibList(k)}
function drLibList(k){const lv=PR.lv||lvOf(k),q=(PR.dq||'').toLowerCase(),c=PR.dc||'';
  const A=allDrills(k);const L=A.filter(d=>(c==='mine'?d.custom:(lv==='all'||(d.lv||[]).includes(lv))&&(!c||d.cat===c))&&(!q||(d.n+' '+d.how+' '+(d.tags||[]).join(' ')).toLowerCase().includes(q)));
  $('drN').textContent=`${L.length} of ${A.length}`;
  $('drList').innerHTML=L.map(d=>`<details class="drl"><summary><b>${esc(d.n)}</b><span class="small">${d.custom?'✎ ':''}${d.min}′ · ${esc(PCAT[d.cat]||'')}</span>${d.yt?`<a class="drv" href="${esc(d.yt)}" target="_blank" rel="noopener" title="${esc(d.ytT||'Demo video')}" aria-label="Demo video: ${esc(d.n)}">▶</a>`:''}</summary>
    <div class="small">${esc(d.how||(d.custom?'No how-to written yet.':''))}</div>${d.custom?`<div class="small">Added by ${esc(d.by||'a coach')}${H.admin||d.by===myName()?` · <button class="btn ghost sm" data-cdx="${esc(d.id)}">Remove</button>`:''}</div>`:''}${d.pts?`<div class="small"><i>Coach it:</i> ${esc(d.pts)}</div>`:''}${(d.lv||[]).length<3?`<div class="small">Levels: ${(d.lv||[]).map(x=>esc(LV[x].split(' ·')[0])).join(', ')}</div>`:''}</details>`).join('')||'<p class="small">No drills match.</p>';
  $('drList').querySelectorAll('.drv').forEach(a=>a.onclick=e=>e.stopPropagation());
  $('drList').querySelectorAll('[data-cdx]').forEach(b=>b.onclick=()=>{if(!sure(b))return;cdDel(k,b.dataset.cdx);setTimeout(()=>drLibList(k),50)})}
