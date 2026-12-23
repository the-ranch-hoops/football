/* ===== Coaches' Hub: printouts in the look of the coaches' own Fall 2026 sheets =====
   - P2P official line-up card: four to a letter page, three marked (X = did not play) and one clean copy.
   - Game plan: page 1 = the plan, the opponent and a script for each quarter; page 2 = defense and lineup;
     page 3 = coaches-only scouting (scout.js).
   - Practice plan: timed blocks, water breaks, and the next game in three boxes at the bottom.
   Replaces lineupSheet, planSheet and prPrint from gameday.js and practice.js. */
const SH_FONTS='<link href="https://fonts.googleapis.com/css2?family=Archivo:wght@500;700;800;900&family=Saira+Extra+Condensed:ital,wght@0,800;0,900;1,800;1,900&display=swap" rel="stylesheet">';
const shAbs=u=>u&&!/^(https?:|data:)/.test(u)?location.origin+location.pathname.replace(/coach\/.*$/,'')+u.replace(/^\.\.\//,''):u;
const shLogo=t=>shAbs(`${t.path}/logo.png`);
const SH_P2P=()=>shAbs('app/ic/p2p.png');
const SH_YELL={Buffaloes:'GO BUFFS',Longhorns:'HOOK ’EM HORNS',Bears:'BEAR DOWN'};
const SH_POSC={X:'#FF7A00',L:'#0273CF',C:'#4D4D4D',Q:'#E50101',R:'#00746B',Y:'#E1C501',CB:'linear-gradient(135deg,#E1C501 0 50%,#FF7A00 50% 100%)',S:'#0273CF',WILD:'#8E24AA',FS:'#E2C21C',SS:'#2A7F6F',DEEP:'#2F6FBF',DOG:'#E50101',BOWSER:'#4D4D4D'};
const SH_DIV={'K/1':'KINDER','1/2':'FROSH','3/4':'SOPH','5/6':'JUNIOR','7/8':'SENIOR'};
// Main color of the teams we play (logo slug → color), so the opponent shows in its own color like the real cards.
const SH_OPPC={'alabama-crimson-tide':'#9E1B32','air-force-falcons':'#003087','arizona-wildcats':'#CC0033','arizona-state-sun-devils':'#8C1D40','arkansas-razorbacks':'#9D2235',
 'auburn-tigers':'#0C2340','baylor-bears':'#154734','boise-state-broncos':'#0033A0','byu-cougars':'#002E5D','california-golden-bears':'#003262','clemson-tigers':'#F56600',
 'colorado-buffaloes':'#8B6F1E','colorado-state-rams':'#1E4D2B','duke-blue-devils':'#003087','florida-gators':'#0021A5','florida-state-seminoles':'#782F40','fresno-state-bulldogs':'#DB0032',
 'georgia-bulldogs':'#BA0C2F','hawaii-rainbow-warriors':'#024731','howard-bison':'#003A63','iowa-hawkeyes':'#1a1a1a','kansas-jayhawks':'#0051BA','kentucky-wildcats':'#0033A0',
 'lsu-tigers':'#461D7C','marshall-thundering-herd':'#00B140','miami-hurricanes':'#005030','michigan-wolverines':'#00274C','michigan-state-spartans':'#18453B','minnesota-golden-gophers':'#7A0019',
 'montana-grizzlies':'#70193D','nebraska-cornhuskers':'#E41C38','north-carolina-tar-heels':'#4B9CD3','notre-dame-fighting-irish':'#0C2340','ohio-state-buckeyes':'#BB0000','oklahoma-sooners':'#841617',
 'oregon-ducks':'#154733','oregon-state-beavers':'#DC4405','penn-state-nittany-lions':'#041E42','purdue-boilermakers':'#9D7E2B','rutgers-scarlet-knights':'#CC0033','san-diego-state-aztecs':'#A6192E',
 'stanford-cardinal':'#8C1515','tcu-horned-frogs':'#4D1979','tennessee-volunteers':'#FF8200','texas-longhorns':'#BF5700','texas-a-and-m-aggies':'#500000','texas-tech-red-raiders':'#CC0000',
 'ucla-bruins':'#2D68C4','usc-trojans':'#990000','utah-utes':'#CC0000','utep-miners':'#FF8200','vanderbilt-commodores':'#866D4B','washington-huskies':'#4B2E83','wisconsin-badgers':'#C5050C',
 'wyoming-cowboys':'#492F24','buffalo-bulls':'#005BBB','north-dakota-state-bison':'#0A5640','virginia-tech-hokies':'#630031','west-virginia-mountaineers':'#002855',
 'arizona-cardinals':'#97233F','atlanta-falcons':'#A71930','baltimore-ravens':'#241773','buffalo-bills':'#00338D','carolina-panthers':'#0085CA','chicago-bears':'#0B162A','cincinnati-bengals':'#FB4F14',
 'cleveland-browns':'#311D00','dallas-cowboys':'#003594','denver-broncos':'#FB4F14','detroit-lions':'#0076B6','green-bay-packers':'#203731','houston-texans':'#03202F','indianapolis-colts':'#002C5F',
 'jacksonville-jaguars':'#006778','kansas-city-chiefs':'#E31837','las-vegas-raiders':'#000000','los-angeles-chargers':'#0080C6','los-angeles-rams':'#003594','miami-dolphins':'#008E97',
 'minnesota-vikings':'#4F2683','new-england-patriots':'#002244','new-orleans-saints':'#9F8958','new-york-giants':'#0B2265','new-york-jets':'#125740','philadelphia-eagles':'#004C54',
 'pittsburgh-steelers':'#101820','san-francisco-49ers':'#AA0000','seattle-seahawks':'#002244','tampa-bay-buccaneers':'#D50A0A','tennessee-titans':'#0C2340','washington-commanders':'#5A1414'};
function shOpp(k,opp){const t=TEAMS[k]||{};const u=typeof P2P_LOGO==='function'?P2P_LOGO(opp,{grade:t.grade}):'';const sl=(u.match(/([a-z0-9-]+)\.png$/)||[])[1]||'';
  const full=sl?sl.split('-').map(w=>w==='and'?'&':w==='a'&&0?w:w.charAt(0).toUpperCase()+w.slice(1)).join(' ').replace(/^Lsu\b/,'LSU').replace(/^Usc\b/,'USC').replace(/^Ucla\b/,'UCLA').replace(/^Tcu\b/,'TCU').replace(/^Byu\b/,'BYU').replace(/^Utep\b/,'UTEP').replace(/^Texas A & M\b/,'Texas A&M').replace(/49ers/,'49ers'):String(opp||'');
  const short=String(opp||'').trim();const sw=short.toLowerCase().split(/\s+/);const fw=full.split(' ');
  let i=0;while(i<sw.length&&i<fw.length-1&&fw[i].toLowerCase()===sw[i])i++;const nick=(i?fw.slice(i).join(' '):fw.slice(-1).join(' '))||short;
  return {logo:u,full:full||short,nick:nick.toUpperCase(),c:SH_OPPC[sl]||'#1d3f8f'}}
function shTint(hex,a){const h=String(hex||'#888').replace('#','');const n=parseInt(h.length===3?h.split('').map(x=>x+x).join(''):h,16);return `rgba(${n>>16&255},${n>>8&255},${n&255},${a})`}
const shDay=s=>pd(s).toLocaleDateString('en-US',{weekday:'short'}).toUpperCase();
const shMD=s=>{const d=pd(s);return (d.getMonth()+1)+'/'+d.getDate()};
const shT=hm=>hm?t12(hm).replace(/ [AP]M$/,''):'';
const shCoachFirst=t=>String(t.coach||'').split('/')[0].replace(/\(.*?\)/g,'').trim();
const shTeamWord=t=>(t.short||'').toUpperCase();

// What the league says about an opponent: record, points, results (the newest season that has them).
function shOppFacts(k,g){const out={lines:[],rec:''};try{if(typeof scOppTeam!=='function'||typeof scN!=='function')return out;const O=scOppTeam(k,g);if(!O||O.none||!O.d||!O.d.standings)return out;
  const row=(O.d.standings||[]).find(r=>scN(oppShortName(r.team||''))===scN(oppShortName(O.team)));const G=(O.d.games||[]).filter(x=>(x.home===O.team||x.away===O.team)&&x.hs!==''&&x.hs!=null&&x.as!==''&&x.as!=null);
  if(row){out.rec=`${row.w}-${row.l}${+row.t?'-'+row.t:''}`;out.lines.push(`${O.d.season}: ${out.rec}${row.pf!=null&&row.pf!==''?` · ${row.pf} for, ${row.pa} against`:''}`)}
  const res=G.map(x=>{const home=x.home===O.team;const us=+(home?x.hs:x.as),th=+(home?x.as:x.hs);return {w:us>th,l:us<th,o:oppShortName(home?x.away:x.home),s:`${us}-${th}`}});
  const W=res.filter(r=>r.w),L=res.filter(r=>r.l);
  if(W.length)out.lines.push(`Beat ${W.slice(-4).map(r=>`${r.o} ${r.s}`).join(', ')}`);if(L.length)out.lines.push(`Lost to ${L.map(r=>`${r.o} ${r.s}`).join(', ')}`);
  const lf=(typeof LASTFALL!=='undefined'&&LASTFALL[k])||null;if(lf){const vs=G.filter(x=>x.home===lf.team||x.away===lf.team);vs.forEach(x=>{const home=x.home===lf.team;const us=+(home?x.hs:x.as),th=+(home?x.as:x.hs);out.lines.push(`Vs us ${O.d.season}: ${us>th?'we won':us<th?'we lost':'tied'} ${us}-${th}`)})}
 }catch(e){}return out}

/* ---------- 1. P2P official line-up card ---------- */
lineupSheet=function(k,g,ids,sit){const t=TEAMS[k],o=shOpp(k,g.opp||'');const N=ids.length,ap=allPlay(N)&&N<=2*SIDE;
  const R=gdR(k).slice().sort((a,b)=>(+a.num||99)-(+b.num||99)||a.n.localeCompare(b.n));
  const rows=Math.max(9,R.length);const rh=Math.min(17,Math.floor(150/rows));const home=g.ha!=='AWAY';const coach=String(t.coach||'').replace(/\(.*?\)/g,'').toUpperCase();
  const dv=SH_DIV[t.grade]||'';const sc=t.c1,dark=t.c2;
  const mark=(p,q)=>{if(!ids.includes(p.id))return 'X';const v=(sit[p.id]||{})[q];if(v==='S')return 'X';if(ap&&q===1)return v==='B'?'<i>AP</i>':v==='O'?'<i>O</i>':v==='D'?'<i>D</i>':'';return ''};
  const card=marked=>`<div class="lc"><div class="hd"><img class="p2p" src="${SH_P2P()}" alt=""><div><b>PYLON-2-PYLON YOUTH FLAG FOOTBALL</b><span>OFFICIAL LINE-UP CARD</span></div></div>
    <div class="ln"><label>DATE</label><span class="v dt">${g.date?esc(pd(g.date).toLocaleDateString('en-US',{month:'2-digit',day:'2-digit',year:'numeric'})):''}</span><label class="fl">FIELD</label><span class="v fv">${esc(g.field||'')}</span></div>
    <div class="ln"><label>TEAM NAME</label><span class="v tn"><img src="${shLogo(t)}" alt=""><em>${esc(t.name.toUpperCase())}</em></span><b class="ha">${home?'HOME':'AWAY'}</b></div>
    <div class="ln"><label>COACH’S<br>NAME</label><span class="v">${esc(coach)}</span></div>
    <div class="ln"><label>OPPONENT</label><span class="v on">${o.logo?`<img src="${o.logo}" alt="">`:''}${esc(o.full.toUpperCase())}</span><b class="ha oh">${home?'AWAY':'HOME'}</b></div>
    <div class="ln"><label>DIVISION</label><div class="dv">${['KINDER','FROSH','SOPH','JUNIOR','SENIOR'].map(x=>`<span class="${x===dv?'on':''}">${x}</span>`).join('')}</div></div>
    <div class="dnp">QUARTERS DID NOT PLAY →${ap&&marked?' <small>(Q1: O / D / AP = all play)</small>':''}</div>
    <table class="rs"><tr><th class="nm">PRINT PLAYERS’ NAME</th><th class="no">PLAYER<br>NO.</th>${QS.map(q=>`<th class="q">${q}</th>`).join('')}</tr>
     ${Array.from({length:rows},(_,i)=>{const p=R[i];return `<tr><td class="nm">${p?esc(p.n.toUpperCase()):''}</td><td class="no">${p?esc(p.num||String(i+1)):''}</td>${QS.map(q=>`<td class="q">${p&&marked?mark(p,q):''}</td>`).join('')}</tr>`}).join('')}</table>
    <table class="sc"><tr><th></th>${QS.map(q=>`<th>${q}</th>`).join('')}<th>TOTAL</th></tr>
     ${[[shTeamWord(t)+' SCORE',0],[shTeamWord(t)+' TIMEOUTS',0],[o.nick+' SCORE',1],[o.nick+' TIMEOUTS',1]].map(([l,th])=>`<tr><td class="l ${th?'th':'us'}">${esc(l)}</td>${'<td></td>'.repeat(5)}</tr>`).join('')}</table>
    <div class="ft">${esc(SH_YELL[t.short]||'GO '+shTeamWord(t))}</div></div>`;
  return {title:`Line-up card ${t.short} ${t.grade} vs ${g.opp||''}`,w:816,css:`@page{size:letter;margin:.3in}.pg{display:grid;grid-template-columns:1fr 1fr;grid-template-rows:minmax(0,1fr) minmax(0,1fr);gap:.12in;height:10.2in}
    .lc{border:2px solid #111;padding:10px 14px 6px;display:flex;flex-direction:column;font-family:'Archivo',Arial,sans-serif;color:#111;overflow:hidden;--sc:${sc};--oc:${o.c}}
    .hd{display:flex;align-items:center;gap:8px;border-bottom:3px solid #111;padding-bottom:5px;margin-bottom:4px}.hd .p2p{height:38px}.hd b{display:block;white-space:nowrap;font-size:11.5px;font-weight:900;letter-spacing:.01em}.hd span{display:block;font-size:10px;font-weight:800;letter-spacing:.08em;color:#444}
    .ln{display:flex;align-items:flex-end;gap:6px;margin:3px 0;min-height:20px}.ln label{width:76px;text-align:right;font-size:10px;font-weight:900;letter-spacing:.04em;line-height:1.05;color:#222;flex:none}
    .ln .v{flex:1;border-bottom:1.5px solid #111;font-weight:800;font-size:12.5px;padding:0 4px 1px;display:flex;align-items:center;gap:5px;min-height:17px;white-space:nowrap;overflow:hidden}
    .ln .dt{color:${t.ink||sc};font-style:italic}.ln .fl{width:auto}.ln .fv{flex:0 0 70px;justify-content:flex-end;color:${t.ink||sc}}
    .ln .v img{height:18px;width:auto;max-width:26px;object-fit:contain}.ln .tn em{font-family:'Saira Extra Condensed',Impact,sans-serif;font-style:italic;font-weight:900;font-size:15px;color:${sc};-webkit-text-stroke:.6px ${dark};letter-spacing:.02em}
    .ln .on{color:var(--oc)}.ha{font-size:8.5px;font-weight:900;border:1.5px solid ${dark};padding:1px 6px;border-radius:3px;background:${shTint(sc,.22)};letter-spacing:.06em}.ha.oh{border-color:var(--oc);color:var(--oc);background:${shTint(o.c,.08)}}
    .dv{flex:1;display:flex;border:1.5px solid #111}.dv span{flex:1;text-align:center;font-size:9.5px;font-weight:900;padding:2px 0;border-left:1px solid #111;letter-spacing:.04em}.dv span:first-child{border-left:0}
    .dv span.on{border-radius:50%;box-shadow:0 0 0 2.5px ${sc} inset;background:${shTint(sc,.15)}}
    .dnp{text-align:right;font-size:8.5px;font-weight:900;letter-spacing:.04em;margin-top:3px}.dnp small{font-weight:700;letter-spacing:0}
    .rs,.sc{width:100%;border-collapse:collapse;margin-top:2px}.rs th,.rs td,.sc th,.sc td{border:1.5px solid #111}
    .rs th{font-size:10px;font-weight:900;padding:2px}.rs th.no{font-size:7.5px;line-height:1;width:34px}.rs th.q{width:22px}.rs td{height:${rh}px;padding:0 4px;line-height:1}
    .rs td.nm{font-family:'Saira Extra Condensed',Impact,sans-serif;font-style:italic;font-weight:900;font-size:12.5px;letter-spacing:.02em}.rs td.no{text-align:center;font-weight:800;font-size:12px}
    .rs td.q{text-align:center;font-family:'Saira Extra Condensed',Impact,sans-serif;font-weight:900;font-size:15px;color:${t.ink||dark};-webkit-text-stroke:.4px ${dark}}.rs td.q i{font-size:10px;font-style:normal;-webkit-text-stroke:0}
    .sc{margin-top:auto}.sc th{font-size:9px;font-weight:900;padding:1px}.sc td{height:14px}.sc td.l{font-size:8.5px;font-weight:900;text-align:right;padding:0 4px;width:118px;white-space:nowrap}
    .sc td.us{background:${shTint(sc,.18)}}.sc td.th{color:var(--oc);background:${shTint(o.c,.1)}}.ft{text-align:right;font-size:8px;color:#888;margin-top:3px;letter-spacing:.04em}`,
    body:`<div class="pg">${card(1)+card(1)+card(1)+card(0)}</div>`}};

/* ---------- 2. Game plan (two pages + scouting) ---------- */
planSheet=function(k,g,ids,sit,pos,d){const t=TEAMS[k],o=shOpp(k,g.opp||'');const plan=d.plan||{};
  const R=gdR(k);const nm=id=>first((R.find(p=>p.id===id)||{n:''}).n).toUpperCase();
  const lines=s=>String(s||'').split('\n').map(x=>x.trim()).filter(Boolean);const ul=L=>L.length?'<ul>'+L.map(x=>`<li>${esc(x)}</li>`).join('')+'</ul>':'<div class="blank"></div>';
  const PB=(typeof pbPlays==='function'?pbPlays(k):[]);const chosen=PB.filter(p=>(d.plays||[]).includes(p.id));const OFF=chosen.filter(p=>p.side==='O'),DEF=chosen.filter(p=>p.side==='D');
  const ord=['1ST','2ND','3RD','4TH'];const coachF=shCoachFirst(t).split(' ')[0].toUpperCase();
  const md=g.date?shMD(g.date):'';const sub=`FIELD ${esc(g.field||'—')} · ${g.ha==='AWAY'?'AWAY':'HOME'} · ${esc(shT(g.time)||'TBD')}`;
  const arr=+((H.tinfo[k]||{}).arrive||0);const be=g.time&&arr?shT(addMin(g.time,-arr)):'';
  const head=(title,sl)=>`<div class="hdr"><img class="tl" src="${shLogo(t)}" alt=""><div class="ht"><h1>${esc(title)}</h1><div class="hs">${sl}</div></div>${o.logo?`<img class="ol" src="${o.logo}" alt="">`:''}<div class="hr"><b>${esc(md)}</b><span>${sub}</span></div></div>`;
  const facts=shOppFacts(k,g);const oppL=facts.lines.concat(lines(plan.opp));
  const qOf=q=>((pos||{})[q])||{};const sits=q=>ids.filter(id=>(sit[id]||{})[q]==='S').map(nm);
  // A script for each quarter from the plays picked for this game (five a quarter, starting further down the list each time).
  const script=q=>{if(!OFF.length)return '<div class="nos">Pick plays to run on Game day and they’re scripted here.</div>';const n=Math.min(5,OFF.length);const st=((q-1)*n)%OFF.length;
    return Array.from({length:n},(_,i)=>OFF[(st+i)%OFF.length]).map(p=>`<div class="sr"><b class="pn">${esc(p.num===''||p.num==null?'·':p.num)}</b><b class="pnm">${esc(String(p.name||'').toUpperCase())}</b><span class="ty">${esc(((p.tag||'').split('·')[0]||'').trim().toUpperCase().slice(0,10))}</span><span class="ds">${esc(String(p.desc||p.reads||'').split(/(?<=\.)\s/)[0].slice(0,140))}</span></div>`).join('')};
  const qtr=q=>{const P=qOf(q);const s=sits(q);return `<div class="qb"><div class="qh"><b class="qn">${ord[q-1]} QTR</b><span>CENTER · <b>${esc(nm(P.C)||'—')}</b> &nbsp;·&nbsp; QB · <b>${esc(nm(P.Q)||'—')}</b></span></div>${script(q)}
    <div class="qf"><span><b>SITS</b> ${s.length?esc(s.join(' · ')):'ALL PLAY'}</span><span><b>OFF</b> ${OFFP.map(x=>`${x} ${esc(nm(P[x])||'—')}`).join(' · ')}</span></div></div>`};
  const tbl=(slots,lab)=>`<table class="pt"><tr><th class="pk">${lab}</th>${ord.map(x=>`<th>${x}</th>`).join('')}</tr>${slots.map(s=>`<tr><td class="pk" style="background:${SH_POSC[plab(s)]||'#555'};${plab(s)==='CB'?'color:#111':''}">${esc(plab(s))}</td>${QS.map(q=>{const id=qOf(q)[s];const wl=id&&!OFFP.includes(s)?(((d.dlab||{})[q]||{})[id]||''):'';return wl?`<td class="wc">${esc(nm(id)||'')} <i>${esc(wl)}</i></td>`:`<td>${esc(nm(id)||'')}</td>`}).join('')}</tr>`).join('')}</table>`;
  // Defense: any number can share a spot, so each quarter lists its six with a colored tag (wildcard purple for write-ins).
  const DORD=['CB','S','DOG','BOWSER'];const dOf=q=>DEFP.map(sl=>qOf(q)[sl]).filter(Boolean).map(id=>{const sl=DEFP.find(x=>qOf(q)[x]===id);const l=(((d.dlab||{})[q]||{})[id])||plab(sl);return {id,l}}).sort((a,b)=>((DORD.indexOf(a.l)+1)||9)-((DORD.indexOf(b.l)+1)||9));
  const dtbl=()=>{const C=QS.map(dOf);return `<table class="pt dt"><tr><th class="pk dn">DEF</th>${ord.map(x=>`<th>${x}</th>`).join('')}</tr>${[0,1,2,3,4,5].map(i=>`<tr><td class="pk dn" style="background:#eee;color:#111">${i+1}</td>${C.map(L=>{const x=L[i];if(!x)return '<td></td>';const c=SH_POSC[x.l]||SH_POSC.WILD;return `<td class="dc"><i style="background:${c};color:${x.l==='CB'?'#111':'#fff'}">${esc(x.l)}</i>${esc(nm(x.id)||'')}</td>`}).join('')}</tr>`).join('')}</table>`};
  const N=ids.length;const sitL=QS.map(q=>`${ord[q-1]}: ${sits(q).join(', ')||'ALL PLAY'}`).join(' · ');
  let chk=[];try{const pr=problems(k,ids,sit,pos);chk=(pr.hard||[]).map(x=>'✕ '+x).concat((pr.soft||[]).slice(0,3).map(x=>'! '+x));if(!chk.length)chk=['✓ Every P2P substitution rule checks out','✓ matches the league card']}catch(e){}
  let nr=[];try{nr=(noteRules(k).rules||[]).map(r=>'✓ '+ruleText(k,r))}catch(e){}
  const absent=R.filter(p=>!p.sample&&!ids.includes(p.id)).map(p=>first(p.n).toUpperCase());
  const LC=PB.filter(p=>p.side==='X');
  const dg=p=>typeof pbDiagram==='function'?pbDiagram(k,p.id,{small:true,print:true}):'';
  const page1=`<div class="sp">${head(String(g.opp||'Opponent').toUpperCase(),`GAME PLAN · ${esc(t.division.toUpperCase().replace(/ & /,'/').replace(' GRADE',''))} ${esc(t.short.toUpperCase())} · COACH ${esc(coachF)}`)}
    ${d.gnote?`<div class="plan"><b>THE PLAN:</b> ${esc(d.gnote).replace(/\n+/g,' ')}</div>`:''}
    <div class="two"><div class="bx"><h3>${esc(String(g.opp||'Them').toUpperCase())}</h3>${ul(oppL)}</div><div class="bx"><h3>OFFENSE · THE MENU</h3>${lines(plan.off).length?ul(lines(plan.off)):OFF.length?ul(OFF.map(p=>pbLabel(p)+(p.tag?' · '+p.tag:''))):ul([])}</div></div>
    ${QS.map(qtr).join('')}
    <div class="pf"><span>${esc(t.grade)} ${esc(t.short.toUpperCase())} · ${esc(String(P2P_SEASON).toUpperCase())}</span><span>PAGE 1 OF 2</span></div></div>`;
  const page2=`<div class="sp">${head('DEFENSE AND LINEUP',`${g.ha==='AWAY'?'AT':'VS'} ${esc(String(g.opp||'').toUpperCase())} · ${g.date?esc(shDay(g.date)+' '+md):''}${be?' · BE THERE '+esc(be):''}`)}
    <div class="two"><div class="bx"><h3>DEFENSE</h3>${lines(plan.def).length?ul(lines(plan.def)):DEF.length?ul(DEF.map(p=>pbLabel(p)+(p.tag?' · '+p.tag:''))):ul([])}</div><div class="bx"><h3>THREE KEYS</h3>${ul(lines(plan.keys))}</div></div>
    <div class="two"><div class="bx tb"><h3>OFFENSE</h3>${tbl(OFFP,'OFF')}</div><div class="bx tb"><h3>DEFENSE</h3>${dtbl()}</div></div>
    <div class="plan sm"><b>${absent.length?esc(absent.join(', '))+' OUT — ':''}${N} PLAY${allPlay(N)?'':', NO ALL-PLAY QUARTER'}.</b> <b>SITS</b> ${esc(sitL)}. ${esc(nr.concat(chk).join(' · '))}</div>
    <div class="two"><div class="bx"><h3>CHECKS AT THE LINE</h3>${LC.length?`<table class="lc">${LC.slice(0,9).map(p=>`<tr><td><b>${esc(p.name)}</b></td><td>${esc(p.desc||p.tag||'')}</td></tr>`).join('')}</table>`:ul([])}</div>
      <div class="bx"><h3>PLAYS TO RUN</h3>${chosen.length?`<div class="dgs">${chosen.slice(0,8).map(p=>`<div class="dg">${dg(p)}<b>${esc(pbLabel(p))}</b></div>`).join('')}</div>`:ul([])}</div></div>
    <div class="bx nt"><h3>NOTES · WHAT THEY SHOW US · WHAT TO CHANGE AT HALF</h3>${'<div class="rl"></div>'.repeat(9)}</div>
    <div class="pf"><span>${esc(t.grade)} ${esc(t.short.toUpperCase())} · ${esc(String(P2P_SEASON).toUpperCase())}</span><span>PAGE 2 OF 2</span></div></div>`;
  const scout=typeof scSheetHtml==='function'?scSheetHtml(k,g):'';
  return {title:`Game plan ${t.short} ${t.grade} vs ${g.opp||''}`,w:816,css:`@page{size:letter;margin:.35in}body{font-family:'Archivo',Arial,sans-serif}
    .sp{break-after:page;page-break-after:always;display:flex;flex-direction:column;gap:7px;font-size:10.5px;color:#111}
    .hdr{display:flex;align-items:center;gap:12px;background:${shTint(t.c1,.26)};color:#111;border-radius:9px;padding:8px 14px}.hdr .tl{height:48px;width:auto}.hdr .ht{flex:1}.hdr h1{margin:0;font-family:'Saira Extra Condensed',Impact,sans-serif;font-style:italic;font-weight:900;font-size:32px;line-height:1;color:#111;letter-spacing:.02em}
    .hdr .hs{font-size:9.5px;font-weight:800;letter-spacing:.12em;color:#111;margin-top:3px}.hdr .ol{height:44px;width:auto;max-width:70px;object-fit:contain;filter:drop-shadow(0 0 .6px #fff) drop-shadow(0 0 .6px #fff) drop-shadow(0 0 .4px #111)}
    .hdr .hr{text-align:right}.hdr .hr b{display:block;font-family:'Saira Extra Condensed',Impact,sans-serif;font-style:italic;font-weight:900;font-size:28px;color:#111;line-height:1}.hdr .hr span{font-size:9px;font-weight:800;letter-spacing:.1em;color:#111}
    .plan{background:${shTint(t.c1,.22)};border-left:5px solid ${t.c1};padding:7px 10px;font-size:11px;line-height:1.4}.plan.sm{font-size:9.5px}
    .two{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px}.bx{border:1.5px solid #111;border-radius:7px;overflow:hidden}.bx h3{margin:0;background:${shTint(t.c1,.26)};color:#111;font-size:9.5px;font-weight:900;letter-spacing:.12em;padding:4px 9px}
    .bx ul{margin:5px 8px 6px 22px;padding:0}.bx li{margin:1px 0;line-height:1.35}.blank{height:46px}
    .qb{border:1.5px solid #111;border-radius:7px;overflow:hidden}.qh{display:flex;justify-content:space-between;align-items:center;background:${shTint(t.c1,.26)};color:#111;padding:3px 10px}.qh .qn{font-family:'Saira Extra Condensed',Impact,sans-serif;font-style:italic;font-weight:900;font-size:15px;color:#111}
    .qh span{font-size:9.5px;font-weight:800;letter-spacing:.06em;color:#111}.qh span b{color:#111;font-weight:900}
    .sr{display:grid;grid-template-columns:26px 190px 52px 1fr;gap:6px;padding:3px 10px;border-bottom:1px solid #ddd;align-items:baseline}.sr .pn{color:${t.ink||t.c1};font-size:11.5px}.sr .pnm{font-size:10px}.sr .ty{font-size:8px;font-weight:800;color:#777;letter-spacing:.06em}.sr .ds{font-size:9.5px}
    .nos{padding:6px 10px;color:#777;font-style:italic}.qf{display:flex;justify-content:space-between;gap:8px;background:${shTint(t.c1,.2)};padding:3px 10px;font-size:8.5px;font-weight:700}.qf b{color:${t.ink||'#111'};letter-spacing:.06em}
    .pt{width:100%;border-collapse:collapse}.pt th{background:${t.c1};color:#111;font-size:9px;letter-spacing:.1em;padding:3px}.pt th.pk{background:${shTint(t.c1,.26)};color:#111}.pt td{border:1px solid #d8d2c0;text-align:center;font-weight:800;font-size:10.5px;padding:3px;background:${shTint(t.c1,.12)}}
    .pt td.pk{color:#fff;font-size:9.5px;width:58px;border-color:#fff;-webkit-print-color-adjust:exact;print-color-adjust:exact}.pt td.dc{text-align:left;white-space:nowrap}.pt.dt{table-layout:fixed}.pt .dn{width:24px!important}.pt.dt td.dc{text-align:center;padding:2px 1px;line-height:1.1;overflow:hidden;text-overflow:ellipsis}.pt.dt td.dc i{display:block;width:fit-content;min-width:34px;margin:0 auto 1px;font-size:7px;padding:0 3px}.pt td.dc i{font-style:normal;display:inline-block;min-width:44px;text-align:center;font-size:7.5px;font-weight:900;border-radius:3px;padding:1px 3px;margin-right:5px;-webkit-print-color-adjust:exact;print-color-adjust:exact}.pt td.wc{box-shadow:inset 4px 0 0 #8E24AA}.pt td.wc i{font-style:normal;font-size:8px;font-weight:900;color:#fff;background:#8E24AA;border-radius:3px;padding:0 3px;margin-left:3px}.bx.tb{border:0;border-radius:6px}.lc{width:100%;border-collapse:collapse;font-size:9.5px}.lc td{border-bottom:1px solid #ddd;padding:3px 7px;vertical-align:top}.lc td:first-child{width:38%}
    .dgs{display:grid;grid-template-columns:repeat(4,1fr);gap:4px;padding:5px}.dg{font-size:8px;text-align:center}.dg b{display:block}.nt .rl{height:22px;border-bottom:1px solid #ccc;margin:0 8px}
    .pf{display:flex;justify-content:space-between;border-top:3px solid ${t.c1};padding-top:4px;font-size:8.5px;font-weight:800;letter-spacing:.1em;color:#555;margin-top:auto}
    ${typeof SC_SHEETCSS!=='undefined'?SC_SHEETCSS:''}`,body:page1+page2+scout}};

/* ---------- 3. Practice plan ---------- */
function shNextGame(k,date){const G=(typeof gdList==='function'?gdList(k):[])||[];return G.filter(x=>!x.cancelled&&(!date||x.date>=date)).sort((a,b)=>(a.date+(a.time||'')).localeCompare(b.date+(b.time||'')))[0]||null}
function shPracticeHtml(k,it,P,focus){const t=TEAMS[k];const g=shNextGame(k,it.date||'');const tot=P.reduce((a,b)=>a+(+b.m||0),0);
  const start=it.start||'17:30',end=it.sample?'':prTime(start,tot);const coach=shCoachFirst(t);
  const sub=g?`${g.ha==='AWAY'?'AT':'VS'} ${esc(String(g.opp||'').toUpperCase())} · ${esc(shDay(g.date))} ${esc(shMD(g.date))} · ${esc(shT(g.time))}${g.field?' · FIELD '+esc(g.field):''}`:esc(String(P2P_SEASON).toUpperCase());
  const when=it.sample?`SAMPLE · ${tot} MIN`:`${esc(shDay(it.date))} ${esc(shMD(it.date))} · ${esc(shT(start))}–${esc(shT(end))}`;
  let m0=0;const blocks=P.map(b=>{const s=m0;m0+=(+b.m||0);const d=DR(k,b.d);const tm=it.sample?`${s}′`:shT(prTime(start,s));
    if(d.cat==='water')return `<div class="wt"><b>${tm}</b><span>${b.m} MIN</span><em>${esc(d.n)}${b.note?' — '+esc(b.note):''}</em></div>`;
    const kind=d.cat==='warm'?'w':d.cat==='team'?'s':'t';const badge=kind==='s'?'TEAM':kind==='w'?'ALL':({Buffaloes:'BUFFS',Longhorns:'HORNS',Bears:'BEARS'})[t.short]||shTeamWord(t);
    const how=String(d.how||'').split(/(?<=[.!?])\s+(?=[A-Z])/).map(x=>x.trim()).filter(Boolean);
    const L=[].concat(b.note?[`<b>${esc(b.note)}</b>`]:[],how.map(esc),d.pts?[`<b>Coach it:</b> ${esc(d.pts)}`]:[]);
    const dgm=d.play&&typeof pbDiagram==='function'?`<div class="pd">${pbDiagram(k,d.play,{small:true,print:true})}</div>`:'';
    return `<div class="bk ${kind}"><div class="tm"><b>${tm}</b></div><div class="mn">${b.m} MIN</div><div class="bd"><div class="bh"><i>${esc(badge)}</i><b>${esc(String(d.n).toUpperCase())}</b>${PCAT[d.cat]?`<span>— ${esc(PCAT[d.cat].toUpperCase())}</span>`:''}</div>
      <div class="bc">${L.length?'<ul>'+L.map(x=>`<li>${x}</li>`).join('')+'</ul>':''}${dgm}</div></div></div>`}).join('');
  const facts=g?shOppFacts(k,g):{lines:[]};const open=(typeof prNotes==='function'?prNotes(k):[]).filter(n=>!n.done).map(n=>n.text||n.t||'').filter(Boolean).slice(0,5);
  const gd=g&&GD.k===k&&GD.gid===g.id&&GD.doc?GD.doc:null;const keys=gd?String((gd.plan||{}).keys||'').split('\n').map(x=>x.trim()).filter(Boolean):[];
  const box=(h,L)=>`<div class="fb"><h3>${/^<(img|i>)/.test(h)?h:esc(h)}</h3>${L.length?'<ul>'+L.map(x=>`<li>${esc(x)}</li>`).join('')+'</ul>':'<div class="rl"></div><div class="rl"></div><div class="rl"></div>'}</div>`;
  const arr=+((H.tinfo[k]||{}).arrive||0);
  const gL=g?facts.lines.concat([`Field ${g.field||'TBD'} · ${shT(g.time)||'TBD'} · ${g.ha==='AWAY'?'AWAY':'HOME'}${g.time&&arr?' · be there '+shT(addMin(g.time,-arr)):''}`]):[];
  const body=`<div class="pp"><div class="hdr"><img class="tl" src="${shLogo(t)}" alt=""><div class="ht"><h1>${esc(t.short.toUpperCase())} ${esc(t.grade)}</h1><div class="hs">${sub}</div></div>
     <div class="hr"><b>${when}</b><span>${esc((focus||'').toUpperCase()||'COACH '+coach.split(' ')[0].toUpperCase())}</span></div></div>
    ${blocks}
    <div class="fbs">${box(g?`<i></i>${shOpp(k,g.opp||'').logo?`<img class="bxl" src="${shAbs(shOpp(k,g.opp||'').logo)}" alt="">`:''}${esc(String(g.opp||'').toUpperCase())} · ${shDay(g.date)} ${shMD(g.date)}${g.time?' · '+shT(g.time):''}`:'NEXT GAME',gL)}${box('TONIGHT',[].concat(focus?[focus]:[],open))}${box(g?'GAME DAY KEYS':'COACH IT',keys.length?keys:P.map(b=>DR(k,b.d).pts).filter(Boolean).slice(0,4))}</div>
    <div class="pf"><span>${esc(t.grade)} ${esc(t.short.toUpperCase())} · ${esc(String(P2P_SEASON).toUpperCase())}</span><span>COACH ${esc(coach.toUpperCase())}</span></div></div>`;
  const css=`@page{size:letter;margin:.35in}body{font-family:'Archivo',Arial,sans-serif}.pp{display:flex;flex-direction:column;gap:6px;font-size:10.5px;color:#111}
    .hdr{display:flex;align-items:stretch;background:${shTint(t.c1,.26)};color:#111;border-radius:9px;overflow:hidden}.hdr .tl{height:52px;width:auto;margin:8px 4px 8px 14px;align-self:center}.hdr .ht{flex:1;padding:8px 10px;align-self:center}
    .hdr h1{margin:0;font-weight:900;font-size:26px;line-height:1;letter-spacing:-.01em}.hdr .hs{font-size:9.5px;font-weight:800;letter-spacing:.12em;color:#111;margin-top:4px}
    .hdr .hr{background:${shTint(t.c1,.55)};color:#111;padding:8px 14px;text-align:right;display:flex;flex-direction:column;justify-content:center}.hdr .hr b{font-size:16px;font-weight:900}.hdr .hr span{font-size:8.5px;font-weight:800;letter-spacing:.08em;margin-top:2px;max-width:220px}
    .bk{display:grid;grid-template-columns:64px 52px 1fr;border:1.5px solid #111;border-radius:7px;overflow:hidden;break-inside:avoid}.bk .tm{background:${shTint(t.c1,.26)};color:#111;display:flex;align-items:center;justify-content:center}.bk .tm b{font-size:18px;font-weight:900}
    .bk .mn{background:#ece8dc;display:flex;align-items:center;justify-content:center;font-size:8.5px;font-weight:800;color:#333}.bk .bd{padding:5px 10px}
    .bk.w{border-color:#bbb;background:#f1f1f1}.bk.w .tm{background:#e2e2e2;color:#111}.bk.s{border-color:${t.c1};background:${shTint(t.c1,.16)}}.bk.s .tm{background:${shTint(t.c1,.5)};color:#111}
    .bh{display:flex;align-items:center;gap:6px;flex-wrap:wrap}.bh i{font-style:normal;background:${shTint(t.c1,.26)};color:#111;font-size:7.5px;font-weight:900;letter-spacing:.1em;padding:2px 6px;border-radius:3px}.bk.w .bh i{background:#555;color:#fff}.bk.s .bh i{background:${t.ink||t.c1};color:#fff}
    .bh b{font-size:13px;font-weight:900}.bh span{font-size:8.5px;font-weight:700;color:#777;letter-spacing:.06em}.bc{display:flex;gap:10px}.bc ul{margin:3px 0 1px 16px;padding:0;flex:1}.bc li{margin:1px 0;line-height:1.35}.pd{width:1.9in;flex:none}
    .wt{display:grid;grid-template-columns:64px 52px 1fr;border:1.5px dashed #aaa;border-radius:7px;align-items:center;padding:3px 0;color:#555}.wt b{text-align:center;font-size:12px}.wt span{text-align:center;font-size:8px;font-weight:800}.wt em{font-style:normal;font-weight:800;font-size:10.5px;padding-left:10px}
    .fbs{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin-top:4px}.fb{border:1.5px solid #111;border-radius:7px;overflow:hidden}.fb h3{margin:0;background:${shTint(t.c1,.26)};color:#111;font-size:9px;font-weight:900;letter-spacing:.1em;padding:4px 8px}.fb h3 img.bxl{height:14px;vertical-align:-3px;margin-right:6px;filter:drop-shadow(0 0 .6px #fff) drop-shadow(0 0 .6px #fff) drop-shadow(0 0 .4px #111)}
    .fb ul{margin:4px 6px 5px 18px;padding:0}.fb li{line-height:1.35;font-size:9.5px}.fb .rl{height:16px;border-bottom:1px solid #ccc;margin:0 8px}
    .pf{display:flex;justify-content:space-between;border-top:3px solid ${t.c1};padding-top:4px;font-size:8.5px;font-weight:800;letter-spacing:.1em;color:#555;margin-top:4px}`;
  return {title:`${t.short} ${t.grade} practice ${it.date||'sample'}`,css,body}}
prPrint=function(k,it,P,focus){const S=shPracticeHtml(k,it,P,focus);printPage(S.title,S.css,S.body)};

// Fonts for the print window and the Game day preview.
const _printPage=printPage;printPage=function(title,css,body){return _printPage(title,css,SH_FONTS+body)};
