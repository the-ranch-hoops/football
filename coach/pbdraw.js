/* ===== Play diagrams in the Playmaker X look =====
   Pure drawing (no Hub state): used by the Playbook editor, prints, Practice and Game day.
   Field units: 300 wide. Offense: line of scrimmage at y=117, 5-yard lines at ±40.3 (the same frame as a
   Playmaker X export, 900×626 px ÷ 3). Defense: line at y=72, defenders below it, like Playmaker X.
   Diagram (v2): {v:2, pl:{POS:[x,y]}, st:{POS:1} (star), lab:{POS:'LC'}, col:{POS:'#hex'}, shp:{POS:'c'|'s'|'t'},
     rt:[{pos, segs:[{x,y,z?:1 zigzag,d?:1 dashed,c?:[x1,y1,x2,y2] curve controls}], end:'arrow'|'tee'|'ring'|'dot'|'none', cv?:1 rounded, s?:{x,y} free start}],
     zn:{POS:{t:'c',r} | {t:'r',w,h}, dx,dy}, ball:[x,y] (defense)} */
const PMX={X:'#FF7A00',L:'#0273CF',C:'#4D4D4D',Q:'#E50101',R:'#00746B',Y:'#E1C501'};
const PMX_PAL=['#FF7A00','#0273CF','#4D4D4D','#E50101','#00746B','#E1C501','#8E24AA','#E91E8C','#6D4C41','#111111'];
const PMX_YD=40.3/5,PMX_LOS={O:117,D:72},PMX_H=209;
const PMX_OPOS=['X','L','C','Q','R','Y'],PMX_DPOS=['LC','W','RC','S','SS','FS'];
const PMX_DCOL={LC:'#FF7A00',RC:'#E1C501',S:'#E50101',SS:'#0273CF',FS:'#00746B',W:'#4D4D4D'};
const PMX_FONT="'Barlow Condensed','Saira Extra Condensed','Arial Narrow',Arial,sans-serif";
// Default looks: offense Base (X, L, C, R, Y on the line; Q under C). Defense: corners, W over the ball, safeties.
function pmxStart(side){const L=PMX_LOS[side==='D'?'D':'O'],Y=PMX_YD;
  if(side==='D')return {LC:[38,L+4*Y],W:[150,L+4*Y],RC:[262,L+4*Y],S:[94,L+7.2*Y],SS:[206,L+7.2*Y],FS:[150,L+11*Y]};
  return {X:[40,L],L:[95,L],C:[150,L],R:[205,L],Y:[262,L],Q:[150,L+2.3*Y]}}
function pmxNew(side){return {v:2,pl:pmxStart(side),rt:[],st:{},lab:{},col:{},shp:{},zn:{},ball:side==='D'?[150,PMX_LOS.D]:null}}
// Older Hub diagrams (green field, 10 units a yard, line at 110) → v2.
function pmxUp(dg,side){if(!dg)return pmxNew(side);if(dg.v===2)return dg;const D=side==='D';const L=PMX_LOS[D?'D':'O'];
  const cy=y=>D?L+(110-y)*PMX_YD/10:L+(y-110)*PMX_YD/10;const P=q=>Array.isArray(q)?{x:q[0],y:cy(q[1])}:{x:q.x,y:cy(q.y)};
  const n=pmxNew(side);const pl=dg.pl||{};const map={BOWSER1:'LC',BOWSER2:'RC',DOG:'W',DEEP:'SS'};
  Object.keys(pl).forEach(p=>{const k=D?(map[p]||p):p;if(D&&!PMX_DPOS.includes(k))return;if(!D&&!PMX_OPOS.includes(k))return;n.pl[k]=[pl[p][0],cy(pl[p][1])]});
  n.rt=(dg.rt||[]).filter(r=>r&&(r.pts||[]).length).map(r=>({pos:D?(map[r.pos]||r.pos):r.pos,end:'arrow',segs:r.pts.map(q=>Object.assign(P(q),r.k==='motion'?{z:1}:r.k==='ball'||r.k==='zone'?{d:1}:{}))}));
  return n}
function pmxCol(dg,p){return (dg.col||{})[p]||PMX[p]||PMX_DCOL[p]||'#4D4D4D'}
function pmxLab(dg,p){return (dg.lab||{})[p]||p}
function pmxShape(dg,p,side){return (dg.shp||{})[p]||(side==='D'?'t':p==='C'?'s':'c')}
const pmxF=n=>Math.round(n*10)/10;
// Zigzag between two points (Playmaker X motion squiggle).
function pmxZig(a,b){const dx=b.x-a.x,dy=b.y-a.y,L=Math.hypot(dx,dy);if(L<3)return `L${pmxF(b.x)} ${pmxF(b.y)}`;
  const ux=dx/L,uy=dy/L,nx=-uy,ny=ux,w=3.6,amp=2.1;const n=Math.max(2,Math.floor(L/w));let s='';
  for(let i=1;i<n;i++){const t=i*L/n,o=(i%2?amp:-amp);s+=`L${pmxF(a.x+ux*t+nx*o)} ${pmxF(a.y+uy*t+ny*o)}`}return s+`L${pmxF(b.x)} ${pmxF(b.y)}`}
// Route pieces, one per segment so each can carry its own style. Rounded routes use Catmull-Rom curves.
function pmxPieces(P,segs,cv){const out=[];for(let i=1;i<P.length;i++){const a=P[i-1],b=P[i],sg=segs[i-1]||{};let d;
    if(sg.c&&!sg.z){const c=sg.c;d=`M${pmxF(a.x)} ${pmxF(a.y)}C${c[0]} ${c[1]} ${c[2]} ${c[3]} ${pmxF(b.x)} ${pmxF(b.y)}`;let tx=b.x-c[2],ty=b.y-c[3];if(Math.hypot(tx,ty)<.5){tx=b.x-c[0];ty=b.y-c[1]}out.push({d,sg,tan:{x:tx,y:ty}});continue}
    if(sg.z)d=`M${pmxF(a.x)} ${pmxF(a.y)}`+pmxZig(a,b);
    else if(cv&&P.length>2){const p0=P[i-2]||a,p3=P[i+1]||b;const c1={x:a.x+(b.x-p0.x)/6,y:a.y+(b.y-p0.y)/6},c2={x:b.x-(p3.x-a.x)/6,y:b.y-(p3.y-a.y)/6};
      d=`M${pmxF(a.x)} ${pmxF(a.y)}C${pmxF(c1.x)} ${pmxF(c1.y)} ${pmxF(c2.x)} ${pmxF(c2.y)} ${pmxF(b.x)} ${pmxF(b.y)}`;out.push({d,sg,tan:{x:b.x-c2.x,y:b.y-c2.y}});continue}
    else d=`M${pmxF(a.x)} ${pmxF(a.y)}L${pmxF(b.x)} ${pmxF(b.y)}`;
    out.push({d,sg,tan:{x:b.x-a.x,y:b.y-a.y}})}return out}
function pmxStar(x,y,R,r){let s='';for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,q=i%2?r:R;s+=`${pmxF(x+q*Math.cos(a))},${pmxF(y+q*Math.sin(a))} `}return s.trim()}
// opt: {side:'O'|'D', edit, sel, fade, names:{POS:'Name'}, lw:1, icon:1, rush:yards, uid, cls, title, crop}
function pmxSvg(dgIn,opt){opt=opt||{};const side=opt.side==='D'?'D':'O';const dg=pmxUp(dgIn,side);const L=PMX_LOS[side];
  const lw=1.45*(opt.lw||1),ic=opt.icon||1,sel=opt.sel;const pl=dg.pl||{};const POS=side==='D'?PMX_DPOS:PMX_OPOS;
  const all=Object.keys(pl);const order=POS.filter(p=>pl[p]).concat(all.filter(p=>!POS.includes(p)));
  let g=`<rect width="300" height="${PMX_H}" fill="#fff"/>`;
  [-1,1].forEach(s=>g+=`<line x1="0" x2="300" y1="${pmxF(L+s*5*PMX_YD)}" y2="${pmxF(L+s*5*PMX_YD)}" stroke="#ccc" stroke-width=".6" stroke-dasharray="3.2 2.4"/>`);
  if(side==='O')g+=`<line x1="146" x2="154" y1="11.7" y2="11.7" stroke="#ccc" stroke-width=".7"/>`;else g+=`<line x1="146" x2="154" y1="${pmxF(L+13*PMX_YD)}" y2="${pmxF(L+13*PMX_YD)}" stroke="#ccc" stroke-width=".7"/>`;
  g+=`<line x1="0" x2="300" y1="${L}" y2="${L}" stroke="#7E7E7E" stroke-width=".8"/>`;
  if(opt.rush&&side==='D'){const y=pmxF(L+opt.rush*PMX_YD);g+=`<line x1="0" x2="300" y1="${y}" y2="${y}" stroke="#C9A227" stroke-width=".7" stroke-dasharray="1.2 2.2"/><text x="296" y="${y-1.5}" text-anchor="end" font-size="5" fill="#C9A227" font-family="Arial">rush ${opt.rush} yd</text>`}
  // zones under everything (defense)
  Object.entries(dg.zn||{}).forEach(([p,z])=>{const xy=pl[p];if(!xy||!z)return;const c=pmxCol(dg,p),cx=xy[0]+(z.dx||0),cy=xy[1]+(z.dy||0);
    g+=z.t==='r'?`<rect x="${pmxF(cx-z.w/2)}" y="${pmxF(cy-z.h/2)}" width="${pmxF(z.w)}" height="${pmxF(z.h)}" fill="${c}" fill-opacity=".38" ${opt.edit?`data-zn="${p}"`:''}/>`
      :`<circle cx="${pmxF(cx)}" cy="${pmxF(cy)}" r="${pmxF(z.r)}" fill="${c}" fill-opacity=".38" ${opt.edit?`data-zn="${p}"`:''}/>`});
  if(dg.ball)g+=`<g opacity=".85"><ellipse cx="${dg.ball[0]}" cy="${dg.ball[1]}" rx="2.9" ry="4.7" fill="#d9d9d9"/><line x1="${dg.ball[0]}" x2="${dg.ball[0]}" y1="${dg.ball[1]-2.2}" y2="${dg.ball[1]+2.2}" stroke="#fff" stroke-width=".8"/></g>`;
  // routes
  (dg.rt||[]).forEach((r,ri)=>{const st=r.s?{x:r.s.x,y:r.s.y}:pl[r.pos]?{x:pl[r.pos][0],y:pl[r.pos][1]}:null;if(!st||!(r.segs||[]).length)return;
    const P=[st].concat(r.segs.map(q=>({x:q.x,y:q.y})));const c=pmxCol(dg,r.pos);const fd=opt.fade&&sel&&sel!==r.pos;
    const pcs=pmxPieces(P,r.segs,r.cv);let s=`<g ${fd?'opacity=".45"':''} ${opt.edit?`data-rt="${ri}"`:''}>`;
    pcs.forEach(pc=>s+=`<path d="${pc.d}" fill="none" stroke="${c}" stroke-width="${lw}" stroke-linecap="${pc.sg.d?'butt':'round'}" stroke-linejoin="round" ${pc.sg.d?`stroke-dasharray="${pmxF(2.4*(opt.lw||1))} ${pmxF(1.9*(opt.lw||1))}"`:''}/>`);
    const last=P[P.length-1],tn=pcs.length?pcs[pcs.length-1].tan:{x:0,y:-1},tl=Math.hypot(tn.x,tn.y)||1,ux=tn.x/tl,uy=tn.y/tl;
    if(r.end==='arrow'){const a=4.4,cs=Math.cos(.62),sn=Math.sin(.62);const bx=-ux,by=-uy;
      const p1={x:last.x+a*(bx*cs-by*sn),y:last.y+a*(bx*sn+by*cs)},p2={x:last.x+a*(bx*cs+by*sn),y:last.y+a*(-bx*sn+by*cs)};
      s+=`<path d="M${pmxF(p1.x)} ${pmxF(p1.y)}L${pmxF(last.x)} ${pmxF(last.y)}L${pmxF(p2.x)} ${pmxF(p2.y)}" fill="none" stroke="${c}" stroke-width="${lw}" stroke-linecap="round" stroke-linejoin="miter"/>`}
    else if(r.end==='tee'){const h=4.2;s+=`<line x1="${pmxF(last.x-uy*h)}" y1="${pmxF(last.y+ux*h)}" x2="${pmxF(last.x+uy*h)}" y2="${pmxF(last.y-ux*h)}" stroke="${c}" stroke-width="${lw*1.15}" stroke-linecap="round"/>`}
    else if(r.end==='dot')s+=`<circle cx="${pmxF(last.x)}" cy="${pmxF(last.y)}" r="1.7" fill="${c}"/>`;
    else if(r.end==='ring'||(r.end!=='none'&&r.segs[r.segs.length-1].d))s+=`<circle cx="${pmxF(last.x)}" cy="${pmxF(last.y)}" r="1.5" fill="#fff" stroke="${c}" stroke-width=".85"/>`;
    if(opt.edit&&sel===r.pos)r.segs.forEach((q,i)=>s+=`<circle cx="${pmxF(q.x)}" cy="${pmxF(q.y)}" r="3.2" fill="#fff" fill-opacity=".9" stroke="${c}" stroke-width=".8" data-pt="${ri}:${i}" style="cursor:move"/>`);
    g+=s+'</g>'});
  // players
  order.forEach(p=>{const [x,y]=pl[p];const c=pmxCol(dg,p),lab=pmxLab(dg,p),shp=pmxShape(dg,p,side),star=(dg.st||{})[p];const fd=opt.fade&&sel&&sel!==p;
    const R=8.2*ic;let m;
    if(star)m=`<polygon points="${pmxStar(x,y,R*1.38,R*.62)}" fill="${c}" stroke="${c}" stroke-width=".8" stroke-linejoin="round"/>`;
    else if(shp==='s')m=`<rect x="${pmxF(x-R)}" y="${pmxF(y-R)}" width="${pmxF(2*R)}" height="${pmxF(2*R)}" fill="${c}"/>`;
    else if(shp==='t'){const h=R*1.9,w=R*2.2;m=`<path d="M${pmxF(x)} ${pmxF(y-h*.62)}L${pmxF(x+w/2)} ${pmxF(y+h*.38)}L${pmxF(x-w/2)} ${pmxF(y+h*.38)}Z" fill="${c}" stroke="${c}" stroke-width="2" stroke-linejoin="round"/>`}
    else m=`<circle cx="${pmxF(x)}" cy="${pmxF(y)}" r="${pmxF(R)}" fill="${c}"/>`;
    const fs=(shp==='t'?(lab.length>2?5:lab.length>1?6.4:7.4):lab.length>2?6.2:lab.length>1?7.6:10.2)*ic,ty=y+fs*.36+(shp==='t'?R*.18:0);
    let s=`<g ${opt.edit?`data-pl="${p}" style="cursor:grab"`:''} ${fd?'opacity=".5"':''}>`+(sel===p&&opt.edit?`<circle cx="${pmxF(x)}" cy="${pmxF(y)}" r="${pmxF(R*1.42)}" fill="none" stroke="#151515" stroke-width="1.5"/><circle cx="${pmxF(x)}" cy="${pmxF(y)}" r="${pmxF(R*1.22)}" fill="#fff"/>`:'')+m
      +`<text x="${pmxF(x)}" y="${pmxF(ty)}" text-anchor="middle" font-size="${pmxF(fs)}" font-weight="700" fill="#fff" font-family="${PMX_FONT}" letter-spacing=".2">${pmxEsc(lab)}</text>`;
    const nm=(opt.names||{})[p];if(nm)s+=`<text x="${pmxF(x)}" y="${pmxF(y+R+6.5)}" text-anchor="middle" font-size="5.6" font-weight="700" fill="#333" font-family="${PMX_FONT}">${pmxEsc(nm)}</text>`;
    g+=s+'</g>'});
  const vb=opt.crop?pmxCrop(dg,side):`0 0 300 ${PMX_H}`;
  return `<svg class="${opt.cls||'fld'}" viewBox="${vb}" ${opt.edit?'id="pbField"':''} xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${pmxEsc(opt.title||'Play diagram')}">${g}</svg>`}
// Tight frame around the content (wristbands and call sheets), never narrower than the field.
function pmxCrop(dg,side){const L=PMX_LOS[side];let y0=L-12,y1=L+12;const add=y=>{y0=Math.min(y0,y-10);y1=Math.max(y1,y+10)};
  Object.values(dg.pl||{}).forEach(q=>add(q[1]));(dg.rt||[]).forEach(r=>(r.segs||[]).forEach(q=>add(q.y)));
  y0=Math.max(0,y0);y1=Math.min(PMX_H,y1);return `0 ${pmxF(y0)} 300 ${pmxF(y1-y0)}`}
function pmxEsc(s){return String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c])}
// Route tree templates 0–9 (yards), built toward the inside or outside of where the player lines up.
const PMX_TREE=[['Hitch',[[0,-5],[.7,-4.2]]],['Flat',[[0,-1.5],[-6,-2]]],['Slant',[[0,-2.5],[4,-6.5]]],['Comeback',[[0,-7],[-1.6,-5.4]]],['Curl',[[0,-7],[1.6,-5.4]]],
  ['Out',[[0,-5],[-6,-5]]],['In',[[0,-5],[6,-5]]],['Corner',[[0,-6],[-5,-11]]],['Post',[[0,-6],[5,-11]]],['Go',[[0,-12]]]];
function pmxTree(xy,n){const inS=xy[0]<150?1:-1;return PMX_TREE[n][1].map(([dx,dy])=>({x:pmxF(Math.max(4,Math.min(296,xy[0]+dx*inS*PMX_YD))),y:pmxF(Math.max(3,xy[1]+dy*PMX_YD))}))}
// Mirror a play left ↔ right.
function pmxFlip(dg){const d=JSON.parse(JSON.stringify(dg));const fx=x=>pmxF(300-x);Object.keys(d.pl||{}).forEach(p=>d.pl[p][0]=fx(d.pl[p][0]));
  (d.rt||[]).forEach(r=>{r.segs.forEach(q=>{q.x=fx(q.x);if(q.c){q.c[0]=fx(q.c[0]);q.c[2]=fx(q.c[2])}});if(r.s)r.s.x=fx(r.s.x)});Object.values(d.zn||{}).forEach(z=>{if(z.dx)z.dx=-z.dx});if(d.ball)d.ball[0]=fx(d.ball[0]);return d}
// Where each player is at time t (0..1) along the route, for the ▶ walk-through.
function pmxAt(dg,p,t){const pl=dg.pl[p];const r=(dg.rt||[]).find(x=>x.pos===p&&!x.s);if(!r||!r.segs.length||(p==='Q'&&r.segs.every(q=>q.d)))return pl;
  const P=[{x:pl[0],y:pl[1]}].concat(r.segs);let tot=0;const L=[];for(let i=1;i<P.length;i++){const l=Math.hypot(P[i].x-P[i-1].x,P[i].y-P[i-1].y);L.push(l);tot+=l}
  let d=t*tot;for(let i=0;i<L.length;i++){if(d<=L[i]){const f=L[i]?d/L[i]:0;return [P[i].x+(P[i+1].x-P[i].x)*f,P[i].y+(P[i+1].y-P[i].y)*f]}d-=L[i]}return [P[P.length-1].x,P[P.length-1].y]}
if(typeof module!=='undefined')module.exports={pmxSvg,pmxCrop,PMX_TREE,pmxNew,pmxUp,pmxTree,pmxFlip,pmxAt,PMX,PMX_LOS,PMX_YD};
