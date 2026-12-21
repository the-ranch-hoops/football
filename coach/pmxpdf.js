/* Read a Playmaker X PDF export (Print > "Playbooks: 2 plays top & bottom" or any style with one play per gray title bar)
   into Hub v2 diagrams. Playmaker's PDFs are vector: every player marker, route, arrowhead, dashed motion line and zone
   is a real path, so the plays come back exactly as drawn, not traced from a picture.
   Uses pdf.js (coach/lib) to read the drawing operations. Pure functions below the reader, so it runs in Node too. */
(function(root){
const hex=c=>c?'#'+[0,1,2].map(i=>Math.round(c[i]).toString(16).padStart(2,'0')).join('').toUpperCase():null;
const near=(a,b,t=2)=>Math.abs(a[0]-b[0])<t&&Math.abs(a[1]-b[1])<t;
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const r1=v=>Math.round(v*10)/10;
function skipc(c){if(!c)return true;const r=parseInt(c.slice(1,3),16),g=parseInt(c.slice(3,5),16),b=parseInt(c.slice(5,7),16);
  return Math.max(r,g,b)-Math.min(r,g,b)<6&&(r>120||r<15)}
function rdp(pts,eps){if(pts.length<3)return pts;const a=pts[0],b=pts[pts.length-1],L=dist(a,b)||1e-9;let md=-1,mi=0;
  for(let i=1;i<pts.length-1;i++){const p=pts[i];const d=Math.abs((b[0]-a[0])*(a[1]-p[1])-(a[0]-p[0])*(b[1]-a[1]))/L;if(d>md){md=d;mi=i}}
  if(md>eps)return rdp(pts.slice(0,mi+1),eps).slice(0,-1).concat(rdp(pts.slice(mi),eps));return [a,b]}
const last=it=>it[it.length-1];
function subpaths(items){const out=[];let cur=[];
  for(const it of items){if(it[0]==='re')continue;const s=it[1];if(cur.length&&!near(last(last(cur)),s,.5)){out.push(cur);cur=[]}cur.push(it)}
  if(cur.length)out.push(cur);return out}
const W=r=>r.x1-r.x0,Hh=r=>r.y1-r.y0;

/* ---------- 1. PDF page -> drawings (same shape PyMuPDF's get_drawings gives) and text spans ---------- */
async function readPage(lib,page){
  const vp=page.getViewport({scale:1});const VT=vp.transform;const OPS=lib.OPS;
  const ops=await page.getOperatorList();const tc=await page.getTextContent();
  const mul=(m,n)=>[m[0]*n[0]+m[2]*n[1],m[1]*n[0]+m[3]*n[1],m[0]*n[2]+m[2]*n[3],m[1]*n[2]+m[3]*n[3],m[0]*n[4]+m[2]*n[5]+m[4],m[1]*n[4]+m[3]*n[5]+m[5]];
  let st={ctm:[1,0,0,1,0,0],fill:[0,0,0],stroke:[0,0,0],ca:1};const stack=[];
  const tp=(x,y)=>{const m=mul(VT,st.ctm);return [m[0]*x+m[2]*y+m[4],m[1]*x+m[3]*y+m[5]]};
  let path=[],cur=null,start=null;const D=[];
  const paint=(type)=>{if(!path.length)return;const pts=[];path.forEach(it=>{if(it[0]==='re'){pts.push([it[1].x0,it[1].y0],[it[1].x1,it[1].y1])}else for(let i=1;i<it.length;i++)pts.push(it[i])});
    const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]);const rect={x0:Math.min(...xs),y0:Math.min(...ys),x1:Math.max(...xs),y1:Math.max(...ys)};
    const d={type,items:path,rect};if(type!=='f')d.color=hex(st.stroke);if(type!=='s'){d.fill=hex(st.fill);d.fill_opacity=st.ca}
    D.push(d);path=[];cur=null;start=null};
  for(let i=0;i<ops.fnArray.length;i++){const fn=ops.fnArray[i],a=ops.argsArray[i];
    switch(fn){
      case OPS.save:stack.push(st);st=Object.assign({},st);break;
      case OPS.restore:if(stack.length)st=stack.pop();break;
      case OPS.transform:st.ctm=mul(st.ctm,a);break;
      case OPS.paintFormXObjectBegin:stack.push(st);st=Object.assign({},st);if(a[0])st.ctm=mul(st.ctm,a[0]);break;
      case OPS.paintFormXObjectEnd:if(stack.length)st=stack.pop();break;
      case OPS.setFillRGBColor:st.fill=[a[0],a[1],a[2]];break;
      case OPS.setStrokeRGBColor:st.stroke=[a[0],a[1],a[2]];break;
      case OPS.setGState:(a[0]||[]).forEach(([k,v])=>{if(k==='ca')st.ca=v});break;
      case OPS.constructPath:{const [o,g]=a;let j=0;
        for(const op of o){
          if(op===OPS.rectangle){const x=g[j++],y=g[j++],w=g[j++],h=g[j++];const p=tp(x,y),q=tp(x+w,y+h);
            path.push(['re',{x0:Math.min(p[0],q[0]),y0:Math.min(p[1],q[1]),x1:Math.max(p[0],q[0]),y1:Math.max(p[1],q[1])}]);cur=null;start=null}
          else if(op===OPS.moveTo){cur=tp(g[j++],g[j++]);start=cur}
          else if(op===OPS.lineTo){const p=tp(g[j++],g[j++]);if(cur)path.push(['l',cur,p]);cur=p}
          else if(op===OPS.curveTo){const c1=tp(g[j],g[j+1]),c2=tp(g[j+2],g[j+3]),p=tp(g[j+4],g[j+5]);j+=6;if(cur)path.push(['c',cur,c1,c2,p]);cur=p}
          else if(op===OPS.curveTo2){const c2=tp(g[j],g[j+1]),p=tp(g[j+2],g[j+3]);j+=4;if(cur)path.push(['c',cur,cur,c2,p]);cur=p}
          else if(op===OPS.curveTo3){const c1=tp(g[j],g[j+1]),p=tp(g[j+2],g[j+3]);j+=4;if(cur)path.push(['c',cur,c1,p,p]);cur=p}
          else if(op===OPS.closePath){if(cur&&start&&!near(cur,start,.01))path.push(['l',cur,start]);cur=start}}
        break}
      case OPS.stroke:case OPS.closeStroke:paint('s');break;
      case OPS.fill:case OPS.eoFill:paint('f');break;
      case OPS.fillStroke:case OPS.eoFillStroke:case OPS.closeFillStroke:case OPS.closeEOFillStroke:paint('fs');break;
      case OPS.endPath:path=[];cur=null;start=null;break}}
  const texts=[];for(const t of tc.items){const s=(t.str||'').trim();if(!s)continue;const m=mul(VT,t.transform);
    const h=t.height||Math.hypot(t.transform[2],t.transform[3]);const x=m[4]+(t.width||0)/2,y=m[5]-h*.33;texts.push([x,y,s])}
  return {D,texts}}

/* ---------- 2. one play panel -> v2 diagram ---------- */
function parsePanel(D,box,title,texts){
  const [x0,,x1]=box;let los=null;const yl=[];
  for(const d of D){const c=d.color||d.fill;
    if(d.type==='s'&&c&&parseInt(c.slice(1,3),16)>130&&parseInt(c.slice(1,3),16)<150&&W(d.rect)>300)los=d.rect.y0;
    if(d.type==='f'&&c==='#D9D9D9'&&W(d.rect)>300&&Hh(d.rect)<3)yl.push((d.rect.y0+d.rect.y1)/2)}
  if(los==null)return null;
  const sps=yl.map(y=>Math.abs(y-los)).sort((a,b)=>a-b);const sp=sps.length&&sps[0]>40?sps[0]:76.5;const k=40.3/sp;const cx=(x0+x1)/2;
  const players=[];const used=new Set();
  D.forEach((d,i)=>{if(!(d.type==='f'&&(d.fill_opacity??1)>0&&d.items.length===1&&d.items[0][0]==='re'))return;
    const r=d.rect,c=d.fill;if(skipc(c)||!(W(r)>24&&W(r)<40&&Hh(r)>24&&Hh(r)<40))return;let shp='c';
    for(const e of D.slice(i+1,i+3)){if(e.type==='s'&&Math.abs((e.rect.x0+e.rect.x1)/2-(r.x0+r.x1)/2)<3&&Math.abs((e.rect.y0+e.rect.y1)/2-(r.y0+r.y1)/2)<4){
      const its=e.items;if(its[0][0]==='re')shp='s';else if(its.every(t=>t[0]==='l'))shp=its.length>=8?'star':'t';used.add(e)}}
    players.push({c,xy:[(r.x0+r.x1)/2,(r.y0+r.y1)/2],shp,r})});
  if(!players.length)return null;
  for(const p of players){const lab=texts.filter(t=>p.r.x0-3<=t[0]&&t[0]<=p.r.x1+3&&p.r.y0-3<=t[1]&&t[1]<=p.r.y1+3);p.lab=lab.length?lab[0][2]:'?'}
  const side=players.filter(p=>p.shp==='t').length>=3?'D':'O';const L={O:117,D:72}[side];
  const T=q=>[r1(150+(q[0]-cx)*k),r1(L+(q[1]-los)*k)];
  let edges=[];const arrows=[],rings=[],tees=[],zones=[];
  for(const d of D){if(used.has(d))continue;const c=d.color||d.fill;if(skipc(c))continue;const r=d.rect;
    if(d.type==='f'){const fo=d.fill_opacity??1;if(fo<=0)continue;if(d.items[0]&&d.items[0][0]==='re'&&W(r)>24&&W(r)<40)continue;
      if(fo<.9){zones.push([c,d]);continue}
      if(d.items.length===16&&W(r)<9)continue;
      const cs=subpaths(d.items).map(sp_=>{const pts=sp_.map(it=>it[1]).concat([last(last(sp_))]);return [pts.reduce((s,p)=>s+p[0],0)/pts.length,pts.reduce((s,p)=>s+p[1],0)/pts.length]});
      if(cs.length<2)continue;
      let fa=0,fb=0,fd=-1;for(let a=0;a<cs.length;a++)for(let b=0;b<cs.length;b++){const q=dist(cs[a],cs[b]);if(q>fd){fd=q;fa=a;fb=b}}
      const seq=[cs[fa]];const rest=cs.filter((_,i)=>i!==fa);
      while(rest.length){let bi=0;for(let i=1;i<rest.length;i++)if(dist(rest[i],last(seq))<dist(rest[bi],last(seq)))bi=i;seq.push(rest.splice(bi,1)[0])}
      edges.push({c,a:seq[0],b:last(seq),pts:seq,d:1});continue}
    const its=d.items;
    if(its.length===16&&W(r)<9){const filled=D.some(f=>f.type==='f'&&f.fill===c&&Math.abs(f.rect.x0-r.x0)<1.5&&Math.abs(f.rect.y0-r.y0)<1.5);
      rings.push([c,[(r.x0+r.x1)/2,(r.y0+r.y1)/2],filled]);continue}
    if(its.length===2&&its.every(t=>t[0]==='l')&&near(its[0][2],its[1][1],1)&&W(r)<22&&Hh(r)<22){arrows.push([c,its[0][2]]);continue}
    if(its.length>=5&&its.every(t=>t[0]==='l')&&its.every(t=>dist(t[1],t[2])<14)){edges.push({c,a:its[0][1],b:last(its)[2],z:1});continue}
    if(its.length===1&&its[0][0]==='l'&&dist(its[0][1],its[0][2])<17)tees.push([c,its[0][1],its[0][2]]);
    for(const t of its){if(t[0]==='l')edges.push({c,a:t[1],b:t[2]});else if(t[0]==='c')edges.push({c,a:t[1],b:t[4],cc:[t[2],t[3]]})}}
  const teePts=[];
  for(const [c,a,b] of tees){const m=[(a[0]+b[0])/2,(a[1]+b[1])/2];
    if(edges.some(e=>e.c===c&&(near(e.a,m,2.5)||near(e.b,m,2.5))&&!(near(e.a,a,1)&&near(e.b,b,1)))){
      edges=edges.filter(e=>!(e.c===c&&near(e.a,a,.5)&&near(e.b,b,.5)));teePts.push([c,m])}}
  const rev=e=>{const f=Object.assign({},e,{a:e.b,b:e.a});if(e.cc)f.cc=[e.cc[1],e.cc[0]];if(e.pts)f.pts=e.pts.slice().reverse();return f};
  const left=edges.slice();const routes=[];const rm=e=>{const i=left.indexOf(e);if(i>=0)left.splice(i,1)};
  const walk=(start,c)=>{const ch=[];let cur=start;
    for(;;){let nxt=null;for(const e of left){if(e.c!==c)continue;if(near(e.a,cur,2.2)){nxt=e;break}if(near(e.b,cur,2.2)){nxt=rev(e);rm(e);left.push(nxt);break}}
      if(!nxt)return ch;rm(nxt);ch.push(nxt);cur=nxt.b}};
  const order=players.slice().sort((a,b)=>a.lab<b.lab?-1:a.lab>b.lab?1:0);
  for(const p of order){for(;;){const cand=left.filter(e=>e.c===p.c&&(dist(e.a,p.xy)<3||dist(e.b,p.xy)<3));if(!cand.length)break;const e=cand[0];
    if(dist(e.b,p.xy)<3){rm(e);left.push(rev(e))}const ch=walk(p.xy,p.c);if(!ch.length)break;routes.push([p,ch,null])}}
  while(left.length){const e=left[0],c=e.c;let start=e.a;
    for(let n=0;n<50;n++){const pr=left.filter(f=>f.c===c&&near(f.b,start,2.2)&&f!==e);if(!pr.length)break;start=pr[0].a}
    const ch=walk(start,c);if(!ch.length){rm(e);continue}
    const owner=players.slice().sort((a,b)=>((a.c!==c)-(b.c!==c))||(dist(a.xy,start)-dist(b.xy,start)))[0];routes.push([owner,ch,start])}
  const pl={},lab={},colr={},shp={},st={},key=new Map();
  for(const p of players){const base=/^[A-Z0-9]{1,4}$/.test(p.lab)?p.lab:'P';let kk=base,i=2;while(pl[kk])kk=base+(i++);
    key.set(p,kk);pl[kk]=T(p.xy);if(kk!==p.lab)lab[kk]=p.lab;
    const dflt={X:'#FF7A00',L:'#0273CF',C:'#4D4D4D',Q:'#E50101',R:'#00746B',Y:'#E1C501'}[p.lab];if(p.c!==dflt)colr[kk]=p.c;
    if(p.shp==='star')st[kk]=1;
    else if(side==='O'&&p.shp==='s'&&p.lab!=='C')shp[kk]='s';else if(side==='O'&&p.shp==='c'&&p.lab==='C')shp[kk]='c';
    else if(side==='O'&&p.shp==='t')shp[kk]='t';else if(side==='D'&&p.shp!=='t')shp[kk]=p.shp==='c'?'c':'s'}
  const rt=routes.map(([p,ch,start])=>{const segs=[];
    for(const e of ch){if(e.pts){for(const q of rdp(e.pts,2).slice(1)){const [x,y]=T(q);segs.push({x,y,d:1})}}
      else{const [x,y]=T(e.b);const s={x,y};if(e.z)s.z=1;if(e.cc){const [a,b]=T(e.cc[0]),[c2,d2]=T(e.cc[1]);s.c=[a,b,c2,d2]}segs.push(s)}}
    const end=last(ch).b,c=p.c;let en='none';
    if(arrows.some(([cc,pt])=>cc===c&&near(pt,end,3)))en='arrow';else if(teePts.some(([cc,pt])=>cc===c&&near(pt,end,3)))en='tee';
    else{const rg=rings.filter(([cc,pt])=>cc===c&&near(pt,end,7));if(rg.length)en=rg[0][2]?'dot':'ring'}
    const o={pos:key.get(p),segs,end:en};if(start){const [sx,sy]=T(start);o.s={x:sx,y:sy}}return o});
  const zn={};
  for(const [c,d] of zones){const r=d.rect,m=[(r.x0+r.x1)/2,(r.y0+r.y1)/2];
    const owner=players.slice().sort((a,b)=>((a.c!==c)-(b.c!==c))||(dist(a.xy,m)-dist(b.xy,m)))[0];const kk=key.get(owner);const [ox,oy]=pl[kk],[zx,zy]=T(m);
    const z=d.items.some(t=>t[0]==='c')?{t:'c',r:r1(W(r)*k/2)}:{t:'r',w:r1(W(r)*k),h:r1(Hh(r)*k)};z.dx=r1(zx-ox);z.dy=r1(zy-oy);zn[kk]=z}
  return {name:title,side,dg:{v:2,pl,rt,st,lab,col:colr,shp,zn,ball:side==='D'?[150,72]:null}}}

/* ---------- 3. whole PDF ---------- */
async function pmxPdfRead(lib,data,onPage){
  const doc=await lib.getDocument({data,isEvalSupported:false}).promise;const out=[];
  for(let pn=1;pn<=doc.numPages;pn++){const page=await doc.getPage(pn);const {D,texts}=await readPage(lib,page);
    const bi=[];D.forEach((d,i)=>{if(d.type==='f'&&d.fill==='#D9D9D9'&&Hh(d.rect)>20&&W(d.rect)>400)bi.push(i)});
    bi.forEach((s,j)=>{const bar=D[s].rect;const Dp=D.slice(s,j+1<bi.length?bi[j+1]:D.length);const bottom=Math.max(...Dp.slice(0,6).map(d=>d.rect.y1));
      const title=texts.filter(t=>bar.y0<=t[1]&&t[1]<=bar.y1).map(t=>t[2]).join(' ').trim();const box=[bar.x0+4,bar.y1,bar.x1-4,bottom];
      const r=parsePanel(Dp,box,title,texts.filter(t=>box[1]-40<=t[1]&&t[1]<=box[3]+5&&!(bar.y0<=t[1]&&t[1]<=bar.y1)));
      if(r&&r.name){r.page=pn;out.push(r)}});
    page.cleanup();if(onPage)onPage(pn,doc.numPages)}
  doc.destroy();return out}
// Same name twice in a book (a copy, a flipped version): keep the one with the most routes.
const pmxKey=s=>String(s||'').toUpperCase().replace(/[^A-Z0-9]+/g,' ').trim();
function pmxBest(list){const b=new Map();for(const r of list){const kk=r.side+'|'+pmxKey(r.name);const o=b.get(kk);if(!o||r.dg.rt.length>o.dg.rt.length)b.set(kk,r)}return [...b.values()].sort((a,b)=>a.page-b.page)}
const api={pmxPdfRead,pmxBest,pmxKey,parsePanel,readPage};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else Object.assign(root,api);
})(typeof self!=='undefined'?self:this);
