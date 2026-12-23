/* Game day parent card: the picture families get on game night.
   Team header, the day, the opponent and start time with be-there time, HOME/AWAY and the field,
   then the Birdsall field map with our field lit up and each team's sideline marked,
   the coach's message over the next game, the bring list and the walk-around rule.
   Sidelines: the home team is always on the field's outside sideline (the one not shared with another field);
   the away team takes the shared one in the middle.
   The map (app/ic/birdsall-park.jpg, 1632×1320) is the whole park, stitched from last season's cards; the card shows a
   968×912 window of it centered on the game's group of four fields. Field boxes below are in map pixels. */
const BD_MAP={w:1632,h:1320,vw:968,vh:912,f:{
  12:{r:[244,47,372,309],home:'W',mid:9,g:1}, 9:{r:[413,47,540,309],home:'E',mid:12,g:1},
  11:{r:[244,309,372,567],home:'W',mid:10,g:1},10:{r:[413,309,540,567],home:'E',mid:11,g:1},
  8:{r:[607,355,738,612],home:'W',mid:5,g:2}, 5:{r:[778,355,907,612],home:'E',mid:8,g:2},
  7:{r:[607,612,738,876],home:'W',mid:6,g:2}, 6:{r:[778,612,907,876],home:'E',mid:7,g:2},
  4:{r:[1022,669,1161,927],home:'W',mid:1,g:3},1:{r:[1210,669,1337,927],home:'E',mid:4,g:3},
  3:{r:[1022,927,1161,1186],home:'W',mid:2,g:3},2:{r:[1210,927,1337,1186],home:'E',mid:3,g:3}},
  tent:[1185,562]};
function bdGroup(gi){const R=Object.values(BD_MAP.f).filter(F=>F.g===gi).map(F=>F.r);const p=24;
  return [Math.min(...R.map(r=>r[0]))-p,Math.min(...R.map(r=>r[1]))-p,Math.max(...R.map(r=>r[2]))+p,Math.max(...R.map(r=>r[3]))+p]}
const PC_SIDEW={Buffaloes:'BUFFS',Longhorns:'LONGHORNS',Bears:'BEARS'};
const pcUs=t=>PC_SIDEW[t.short]||shTeamWord(t);
const PC_YELL={Buffaloes:'SKOOOO BUFFS!!!',Longhorns:'HOOK ’EM HORNS!!!',Bears:'BEAR DOWN!!!'};
const pcOrd=gr=>String(gr||'').split('/').map(x=>x==='K'?'K':x+(x==='1'?'ST':x==='2'?'ND':x==='3'?'RD':'TH')).join(' / ');
const pcBirdsall=g=>!g.loc||/birdsall/i.test(g.loc);
// Home team: the outside sideline (not shared with another field). Away team: the middle one, shared with the field beside it.
function pcSide(n,ha){const F=BD_MAP.f[n];if(!F)return null;const us=ha==='AWAY'?(F.home==='E'?'W':'E'):F.home;
  const txt=x=>x===F.home?`THE OUTSIDE SIDELINE — FAR SIDE FROM FIELD ${F.mid}`:`THE MIDDLE SIDELINE — SHARED WITH FIELD ${F.mid}`;
  return {us,them:us==='E'?'W':'E',usTxt:txt(us)}}
function pcMap(t,g,o,lab){const n=parseInt(String(g.field||'').replace(/\D/g,''),10);const F=BD_MAP.f[n];const sd=pcSide(n,g.ha);
  const GB=bdGroup(F?F.g:2);const cx=(GB[0]+GB[2])/2,cy=(GB[1]+GB[3])/2+40;
  const wx=Math.round(Math.max(0,Math.min(BD_MAP.w-BD_MAP.vw,cx-BD_MAP.vw/2))),wy=Math.round(Math.max(0,Math.min(BD_MAP.h-BD_MAP.vh,cy-BD_MAP.vh/2)));
  const at=(r)=>`left:${r[0]-wx}px;top:${r[1]-wy}px;width:${r[2]-r[0]}px;height:${r[3]-r[1]}px`;
  const pill=(side,txt,cls)=>{const [x0,y0,x1,y1]=F.r;const h=y1-y0-12;const M=BD_MAP.f[F.mid];const gapC=M?(side==='W'?(M.r[2]+x0)/2:(x1+M.r[0])/2):0;const mid=side!==F.home&&M;const left=mid?Math.round(gapC-16):side==='W'?x0-38:x1+6;
    const fs=Math.max(13,Math.min(19,Math.floor((h-24)/(txt.length*0.95))));
    return `<div class="pc-pill ${cls}" style="left:${left-wx}px;top:${y0+6-wy}px;height:${h}px"><span style="font-size:${fs}px;width:${h}px;margin-left:${-h/2}px">${esc(txt)}</span></div>`};
  const lx=F?(F.r[0]+F.r[2])/2:cx,ly=GB[3];
  return `<div class="pc-map"><img src="${shAbs('app/ic/birdsall-park.jpg')}" alt="" style="left:${-wx}px;top:${-wy}px">
    ${F?[[0,0,BD_MAP.w,GB[1]],[0,GB[3],BD_MAP.w,BD_MAP.h],[0,GB[1],GB[0],GB[3]],[GB[2],GB[1],BD_MAP.w,GB[3]]].map(r=>`<div class="pc-dim" style="${at(r)}"></div>`).join(''):''}
    ${F?`<div class="pc-grp" style="${at(GB)}"></div><div class="pc-hl" style="${at(F.r)}"></div>`:''}
    ${F&&sd?pill(sd.us,pcUs(t)+' SIDELINE','us')+pill(sd.them,o.nick+' SIDELINE','them'):''}
    <div class="pc-tent" style="left:${BD_MAP.tent[0]-wx}px;top:${BD_MAP.tent[1]-wy}px"><b>P2P TENT</b><i></i></div>
    <div class="pc-ml" style="left:${Math.round(lx-wx)}px;top:${Math.round(ly-wy)}px"><span>${esc(lab)}</span></div></div>`}
function parentCardHtml(k,g,note){const t=TEAMS[k],o=shOpp(k,g.opp||'TBD');const arr=+((H.tinfo[k]||{}).arrive||0);
  const d=pd(g.date),today=new Date();today.setHours(0,0,0,0);const dd=Math.round((d-today)/864e5);
  const when=dd===0?'TONIGHT':dd===1?'TOMORROW':'GAME DAY';
  const day=d.toLocaleDateString('en-US',{weekday:'long'}).toUpperCase()+' · '+d.toLocaleDateString('en-US',{month:'short',day:'numeric'}).toUpperCase();
  const po=/playoff|semi|champ|round|quarterfinal/i.test(g.note||'');const G=gdList(k);const reg=G.filter(x=>!/playoff|semi|champ|round|quarterfinal/i.test(x.note||''));
  const gn=reg.findIndex(x=>x.id===g.id);const kind=po?String(g.note).toUpperCase():gn>=0?'GAME '+(gn+1):'GAME DAY';
  const girls=/girl/i.test(t.name||'')?' GIRLS':'';const facts=typeof shOppFacts==='function'?shOppFacts(k,g):{};
  const n=parseInt(String(g.field||'').replace(/\D/g,''),10);const sd=pcBirdsall(g)?pcSide(n,g.ha):null;
  const nx=G.filter(x=>x.date>g.date).sort((a,b)=>a.date<b.date?-1:1)[0];
  const nxt=nx?`${shDay(nx.date)} ${shMD(nx.date)} ${nx.ha==='AWAY'?'@':'vs'} ${shOpp(k,nx.opp||'TBD').full.toUpperCase()}${nx.time?' · '+t12(nx.time):''}`:'';
  const head=(note||'').trim();const ab=g.time&&arr?t12(addMin(g.time,-arr)).replace(/ [AP]M$/,''):'';
  return `<div class="pc" style="--pale:${shTint(t.c1,.2)};--c1:${t.c1};--c2:${t.c2};--on1:${t.on1};--oc:${o.c}">
   <div class="pc-hd"><img class="pc-tl" src="${shLogo(t)}" alt=""><div class="pc-tt"><b>${esc((t.short||'').toUpperCase())}</b><span>${esc(pcOrd(t.grade))} GRADE${girls} · ${po?'PLAYOFFS':'SPRING 2027'}</span></div><div class="pc-p2p"><img src="${SH_P2P()}" alt="P2P"></div></div>
   <div class="pc-band"><b>${when}</b><span>${esc(day)}</span></div>
   <div class="pc-op"><div class="pc-ol">${o.logo?`<img src="${shAbs(o.logo)}" alt="">`:''}</div><div class="pc-on"><b>${esc(o.full.toUpperCase())}</b><span>${esc(pcOrd(t.grade))} ${esc(o.nick)}${po&&g.note?'':facts&&facts.rec?' · '+esc(facts.rec):''}</span></div>
    <div class="pc-tm"><b>${g.time?esc(t12(g.time)):'TBD'}</b>${ab?`<span>BE THERE ${esc(ab)}</span>`:''}</div></div>
   <div class="pc-tags"><span class="ha">${g.ha==='AWAY'?'AWAY':'HOME'}</span><span class="fl">${g.field?esc(String(g.field).toUpperCase().replace(/^(\d+)$/,'FIELD $1')):'FIELD TBD'}</span>
    ${sd?`<div class="pc-sl"><b>${esc(pcUs(t))} SIDELINE</b><span>${esc(sd.usTxt)}</span></div>`:pcBirdsall(g)&&g.field?`<div class="pc-sl"><b>CHECK IN AT THE P2P TENT</b><span>FIELD ${esc(String(g.field).replace(/\D/g,''))} IS OFF THIS MAP</span></div>`:''}</div>
   ${pcBirdsall(g)?pcMap(t,g,o,`${kind} · ${o.nick} · ${g.time?t12(g.time):'TBD'}`):''}
   ${head||nxt?`<div class="pc-nx">${head?`<b>${esc(head.toUpperCase())}</b>`:`<b>NEXT UP</b>`}${nxt?`<span>${esc(nxt)}</span>`:''}</div>`:''}
   <div class="pc-br"><i>BRING</i><span>CLEATS</span><span>MOUTHGUARD</span><span>WATER</span></div>
   <div class="pc-vn"><b>${esc((g.loc||'Patricia H. Birdsall Sports Park').toUpperCase())}.</b> WALK AROUND THE FIELDS — NEVER CUT ACROSS A GAME IN PROGRESS.</div>
   <div class="pc-ft"><i>ATTITUDE - EFFORT - ENERGY</i><i>${esc(PC_YELL[t.short]||((SH_YELL[t.short]||'LET’S GO')+'!!!'))}</i></div></div>`}
PCCSS=`.pc{width:1080px;box-sizing:border-box;background:#fff;color:#111;font-family:Archivo,Arial,sans-serif;font-weight:800;letter-spacing:.14em;padding-bottom:30px}
.pc *{box-sizing:border-box}
.pc-hd{display:flex;align-items:center;gap:34px;padding:34px 56px 30px}.pc-tl{width:156px;height:116px;object-fit:contain}
.pc-tt{flex:1;display:flex;flex-direction:column}.pc-tt b{font:italic 900 78px/1 'Saira Extra Condensed',Impact,sans-serif;letter-spacing:.01em}.pc-tt span{color:var(--c1);font-size:27px;margin-top:10px;font-weight:800}
.pc-p2p{padding:4px 0}.pc-p2p img{width:118px;display:block}
.pc-band{background:var(--c1);color:var(--on1);display:flex;align-items:center;justify-content:space-between;padding:26px 56px}.pc-band b{font:italic 900 46px/1 'Saira Extra Condensed',Impact,sans-serif;letter-spacing:.02em;color:var(--c2)}.pc-band span{font-size:31px;font-weight:900;letter-spacing:.2em;color:var(--c2)}
.pc-op{display:flex;align-items:center;gap:32px;padding:30px 56px 22px}.pc-ol{width:168px;height:168px;display:flex;align-items:center;justify-content:center;flex:none}.pc-ol img{max-width:160px;max-height:160px;filter:drop-shadow(0 0 1.5px #111)}
.pc-on{flex:1;display:flex;flex-direction:column;min-width:0}.pc-on b{font:italic 900 58px/1 'Saira Extra Condensed',Impact,sans-serif;letter-spacing:.01em}.pc-on span{color:var(--c1);font-size:22px;margin-top:12px}
.pc-tm{text-align:right;display:flex;flex-direction:column}.pc-tm b{font-size:58px;font-weight:900;letter-spacing:.06em;line-height:1}.pc-tm span{color:var(--c1);font-size:25px;margin-top:10px}
.pc-tags{display:flex;align-items:center;gap:14px;padding:0 56px 18px}.pc-tags .ha,.pc-tags .fl{font-size:31px;font-weight:900;padding:8px 20px;border-radius:9px}.pc-tags .ha{background:var(--c1);color:var(--c2)}.pc-tags .fl{background:#111;color:#fff}
.pc-sl{margin-left:auto;text-align:right;display:flex;flex-direction:column}.pc-sl b{font-size:25px}.pc-sl span{color:var(--c1);font-size:19px;margin-top:6px}
.pc-map{position:relative;width:968px;height:912px;margin:0 56px;border-radius:14px;overflow:hidden;border:3px solid #e8e8e8}.pc-map img{position:absolute;width:1632px;height:1320px;max-width:none}
.pc-hl{position:absolute;background:var(--c1);opacity:.55;border:5px solid #fff;border-radius:4px}\n.pc-grp{position:absolute;border:6px solid var(--c1);border-radius:12px;}\n.pc-dim{position:absolute;background:rgba(8,10,8,.46)}\n.pc-tent{position:absolute;transform:translate(-50%,-50%);display:flex;flex-direction:column;align-items:center;gap:8px}.pc-tent b{background:#c8102e;color:#fff;font-size:30px;font-weight:900;letter-spacing:.06em;padding:6px 18px;border-radius:9px;white-space:nowrap}.pc-tent i{width:22px;height:22px;border-radius:50%;background:#c8102e;border:5px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.5)}
.pc-fn{position:absolute;display:flex;align-items:center;justify-content:center}.pc-fn b{font:900 92px/1 'Saira Extra Condensed',Impact,sans-serif;color:#e9ece8;letter-spacing:0}.pc-fn.on b{color:rgba(255,255,255,.62)}
.pc-pill{position:absolute;width:32px;border-radius:8px}.pc-pill span{position:absolute;left:50%;top:50%;height:28px;margin-top:-14px;display:flex;align-items:center;justify-content:center;transform:rotate(90deg);white-space:nowrap;font-weight:900;letter-spacing:.16em}
.pc-pill.us{background:#111;color:#fff;border:3px solid #111}.pc-pill.them{background:#fff;color:var(--oc);border:3px solid #fff}
.pc-ml{position:absolute;transform:translate(-50%,-50%);height:60px;background:#111;border-radius:12px;display:flex;align-items:center;justify-content:center;padding:0 22px;box-shadow:0 2px 8px rgba(0,0,0,.4)}.pc-ml span{color:var(--c1);font-size:30px;font-weight:900;white-space:nowrap;letter-spacing:.03em}
.pc-nx{margin:22px 56px 0;background:var(--pale);border-left:10px solid var(--c1);border-radius:14px;padding:22px 26px;display:flex;flex-direction:column;gap:8px}.pc-nx b{color:#111;font-size:33px;font-weight:900}.pc-nx span{color:#333;font-size:29px;font-weight:900;letter-spacing:.08em}
.pc-br{display:flex;align-items:center;gap:18px;padding:26px 56px 12px;font-size:29px;font-weight:900}.pc-br i{font:italic 900 34px/1 'Saira Extra Condensed',Impact,sans-serif;color:var(--c1);letter-spacing:.02em}.pc-br span::before{content:'·';color:var(--c1);margin-right:18px}
.pc-vn{margin:6px 56px 0;border-left:5px solid var(--c1);padding:4px 0 4px 20px;font-size:21px;line-height:1.45}.pc-vn b{color:var(--c1)}
.pc-ft{margin-top:26px;border-top:5px solid var(--c1);padding:24px 56px 0;display:flex;justify-content:space-between;align-items:center}.pc-ft i{font:italic 900 38px/1 'Saira Extra Condensed',Impact,sans-serif;letter-spacing:.06em;color:var(--c1)}.pc-ft i+i{color:#111;font-size:32px}`;

// The saved picture is drawn from the live page: load the card's fonts first, or it falls back to Arial.
{const _pcPic=pcPicture;pcPicture=async function(...a){try{await Promise.all(['italic 900 60px "Saira Extra Condensed"','900 60px "Saira Extra Condensed"','900 30px Archivo','800 30px Archivo'].map(f=>document.fonts.load(f)))}catch(e){}return _pcPic.apply(this,a)}}
