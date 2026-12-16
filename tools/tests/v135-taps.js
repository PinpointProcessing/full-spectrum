// v135, the rest of placing a squad (Bryan, playing Version 173: "Placing the troops, especially near the containers was not working
// correctly. If we can't make sure that works precisely the. The whole game will fail."): what v135-place.js (the ghosts) and
// v135-arrive.js (where the men end up) leave out.
//   node tools/tests/v135-taps.js [port] [OUT]      MAPS=l1,l2,l3   PER=n (cases a map for A, F and the lab's walks: 30)   ONLY=A,H (some parts)
//  A  the second tap (input.js's tap): a group's first tap shows the ghosts and sends nobody; the same pixel again sends them, the
//     ghosts it showed; a tap on the marker sends them; a tap 30 px off, where that is more than the marker's 40 px from it, sends
//     nobody and shows the ghosts for the new place. Some of each by a real finger on the canvas. On open ground the marker is under
//     the finger, so 30 px off is on the marker and sends them (v116's rule): counted, not failed
//  B  a medic station's or an ammo drop's ring (Level 1's and Level 2's checkpoints, Depot 9's warehouse and bridge pairs): a tap
//     in it puts everyone selected in it, round the station (combat.js's boxAssign), and they walk there
//  C  water (the river, the sea, the bay, the canal, the dock): a tap on it is the bank on the soldiers' side (nearBank), ground
//     they can stand on and get to without crossing it
//  D  a shut door: none is in play now (the lab's doorways have none, Depot 9's cold car's door isn't one: depot.js), so one is put
//     in a doorway of the lab for this: no ghost in its doorway or within 9 of it, from either side
//  E  five to eight men (the freed men joined): never two ghosts closer than ROW_MIN, never one on a man who isn't picked
//  F  a man carrying another: he ends on his ghost and the man he carries with him
//  G  the lab under Depot 9 (MAPID 'in'): v135-place.js's cases on its walls, benches and halls judged the same way, and a sample of
//     them walked to the end through its doorways
//  H  how wide a man is as drawn (the real body at 1.15 of life, its rifle at the ready): of the men who ended a walk within 14 of
//     each other, their drawn outlines from above (the skinned mesh, posed as the game poses it) never overlap for two side by side
//     (neither facing the other), and turned to the threat the placing went by, never for any two
const {chromium}=require('playwright');const path=require('path');const fs=require('fs');
const HARNESS=process.env.HARNESS||require('path').resolve(__dirname,'harness.js');
const {serve,open}=require(HARNESS);
const {LIB,boot,SIZE,table}=require('./v135-place.js');const {ARR}=require('./v135-arrive.js');
const PORT=+process.argv[2]||9795,OUT=process.argv[3]||process.env.OUT,ROOT=process.env.REPO||path.resolve(__dirname,'../..');if(OUT)fs.mkdirSync(OUT,{recursive:true});
const PER=+process.env.PER||30,MAPS=(process.env.MAPS||'l1,l2,l3').split(','),ONLY=new Set((process.env.ONLY||'A,B,C,D,E,F,G,H').split(',')),on=k=>ONLY.has(k);   // ONLY=F,H: just those parts
let fails=0;const ok=(c,m,x)=>{console.log((c?'ok   ':'FAIL ')+m+(x!==undefined?'  '+JSON.stringify(x):''));if(!c)fails++;};

/* ---------- the page's side: TP ---------- */
function TPL(){
  const TP=window.TP={};
  const gk=as=>JSON.stringify(as.map(a=>[a.u.id,+a.x.toFixed(1),+a.y.toFixed(1)]));
  const onCv=(x,y)=>x>=12&&y>=12&&x<=cw-12&&y<=ch-12;
  // A: one case's second taps; PL.live off, so a move given is caught (PL.last) and nobody walks
  TP.second=c=>{PL.live=false;const r={};
    PL.setup(c);PL.last=null;tap(c.sx,c.sy);if(!preview||PL.last)return{res:PL.last?'went':'nopv'};
    const pv=preview,want=gk(pv.as),[mx,my]=toS(pv.x,pv.y);r.markOn=onCv(mx,my);r.mk=[Math.round(mx),Math.round(my)];
    tap(c.sx,c.sy);r.same=!!PL.last&&gk(PL.last)===want;r.sameAny=!!PL.last;
    if(r.markOn){PL.setup(c);PL.last=null;tap(c.sx,c.sy);PL.icpt=null;tap(Math.round(mx),Math.round(my));r.mark=!!PL.last;r.markIcpt=PL.icpt||null;}   // (markIcpt: something drawn over the marker took the tap first, a BREACH marker at a doorway: since v136 a tap on one of the men at a thing shows ghosts where he stands, so the marker can be by a doorway he stands at)
    r.off=[];
    for(let k=0;k<8;k++){const a=k/8*Math.PI*2,x=Math.round(c.sx+Math.cos(a)*30),y=Math.round(c.sy+Math.sin(a)*30);if(!onCv(x,y))continue;
      PL.setup(c);PL.last=null;tap(c.sx,c.sy);if(!preview)continue;const s0=sel.slice();PL.icpt=null;tap(x,y);
      const picked=sel.length!==s0.length||sel.some((u,i)=>u!==s0[i]);
      r.off.push({dm:Math.round(hyp(x-mx,y-my)),com:!!PL.last,pv:!!(preview&&preview.sx===x&&preview.sy===y),picked,icpt:PL.icpt||null});if(picked)select(s0);}
    preview=null;r.res='ok';return r;};
  // the same, a real finger: the setup and the first tap here, the clicks from outside
  TP.arm=c=>{PL.live=false;PL.setup(c);PL.last=null;PL.icpt=null;const q=ov.getBoundingClientRect(),e=document.elementFromPoint(q.left+c.sx,q.top+c.sy);return{l:q.left,t:q.top,on:e===ov};};
  TP.onOv=(x,y)=>{const q=ov.getBoundingClientRect();return document.elementFromPoint(q.left+x,q.top+y)===ov;};   // (not under a card or a button)
  TP.state=()=>{const r={pv:!!preview,com:!!PL.last,icpt:PL.icpt||null,mk:preview?toS(preview.x,preview.y).map(Math.round):null,psx:preview?preview.sx:null,psy:preview?preview.sy:null};return r;};
  TP.clear=()=>{preview=null;PL.last=null;for(const u of players){u.path=[];u.lastOrder=-99;}};
  // B: the rings
  TP.addRings=k=>{const L=k==='l1'?L1_REST:k==='l2'?L2_REST:[...REST_ZONES.wh,...REST_ZONES.br];addZones(L);return HQ_ZONES.map(z=>({k:z.k,x:z.x,y:z.y,r:z.r}));};
  TP.dropRings=()=>{for(const z of HQ_ZONES)if(z.mesh&&z.mesh.parent)z.mesh.parent.remove(z.mesh);HQ_ZONES.length=0;};
  let seed=11;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
  const farSq=(P,n,dmin=90,dmax=260)=>{for(let t=0;t<400;t++){const a=rnd()*Math.PI*2,d=dmin+rnd()*(dmax-dmin),x=P.x+Math.cos(a)*d,y=P.y+Math.sin(a)*d;
      const sq=[];for(let i=0;i<n;i++){const q={x:x+(i%4)*20,y:y+Math.floor(i/4)*20};if(!isFree(q.x,q.y,9))break;sq.push([q.x,q.y]);}
      if(sq.length===n&&findPath(sq[0][0],sq[0][1],P.x,P.y))return sq;}return null;};
  const camAt=(x,z,zm,yw)=>{camT={x,z};zoom=zm;yaw=yw;tilt=0;updateCamera();};
  // a tap given as a player gives it: a group's first tap, then the same pixel again
  const give=(sx,sy)=>{PL.last=null;tap(sx,sy);if(!PL.last&&preview&&preview.as)tap(sx,sy);return PL.last;};
  TP.ring=(z,n,k)=>{const sq=farSq(z,n);if(!sq)return{res:'nosq'};const back=ARR.men(n);
    const c={sq,n,th:null,cam:[z.x,z.y,2.6,0]};const out=[];
    for(let j=0;j<k;j++){const a=rnd()*Math.PI*2,rr=z.r*(.3+rnd()*.5),P={x:z.x+Math.cos(a)*rr,y:z.y+Math.sin(a)*rr};
      c.cam=[z.x+(rnd()-.5)*40,z.y+(rnd()-.5)*40,[1.6,2.6,4][j%3],[0,.6,-.6,1.57,-1.57,3.14][j%6]];PL.setup(c);
      toSBack=false;const[sx0,sy0]=toS(P.x,P.y,0);if(toSBack||!onCv(sx0,sy0))continue;const sx=Math.round(sx0),sy=Math.round(sy0),[wx,wy]=toW(sx,sy);if(!zoneAt(wx,wy))continue;
      PL.icpt=null;const as=give(sx,sy);
      if(!as){out.push({res:PL.icpt||'none',P:[+P.x.toFixed(0),+P.y.toFixed(0)]});continue;}
      const g=as.map(a=>({id:a.u.id,x:a.x,y:a.y,d:hyp(a.x-z.x,a.y-z.y)}));
      out.push({res:'move',inRing:g.every(q=>q.d<=z.r-8.5),offStation:g.every(q=>q.d>=15.5),free:g.every(q=>isFree(q.x,q.y,8)),n:g.length,dmax:+Math.max(...g.map(q=>q.d)).toFixed(1)});}
    // one of them walked: they end in the ring
    let walk=null;{const j=out.findIndex(o=>o.res==='move');if(j>=0){PL.setup(c);const a=rnd()*Math.PI*2,P={x:z.x+Math.cos(a)*z.r*.5,y:z.y+Math.sin(a)*z.r*.5};
      c.cam=[z.x,z.y,2.6,0];PL.setup(c);const[sx,sy]=toS(P.x,P.y,0),[wx,wy]=toW(Math.round(sx),Math.round(sy));if(onCv(sx,sy)&&zoneAt(wx,wy)){
        ARR.hush(true);PL.live=true;ARR.com=null;tap(Math.round(sx),Math.round(sy));if(!ARR.com&&preview&&preview.as)tap(Math.round(sx),Math.round(sy));
        const f=ARR.follow(c,{quiet:true});ARR.hush(false);if(f.res==='move')walk={men:f.men.length,inRing:f.men.every(m=>hyp(m.x-z.x,m.y-z.y)<=z.r),onGhost:f.men.every(m=>m.d<=1.5)};}}}
    back();PL.live=false;return{res:'ok',out,walk};};
  // C: water. Points in each water rectangle near its edge, the squad on the land beyond that edge
  TP.water=k=>{const W=objs.filter(o=>o.kind==='water'),out=[];
    for(const o of W)for(const S of['N','S','W','E']){for(let j=0;j<k;j++){
      const al=.1+rnd()*.8,dIn=4+rnd()*Math.min(20,(S==='N'||S==='S'?o.h:o.w)/2-1);
      const P=S==='N'?{x:o.x+o.w*al,y:o.y+dIn}:S==='S'?{x:o.x+o.w*al,y:o.y+o.h-dIn}:S==='W'?{x:o.x+dIn,y:o.y+o.h*al}:{x:o.x+o.w-dIn,y:o.y+o.h*al};
      if(!objs.some(q=>q.kind==='water'&&rectDist(P.x,P.y,q)<=0))continue;
      const nrm={N:[0,-1],S:[0,1],W:[-1,0],E:[1,0]}[S],L={x:P.x+nrm[0]*(dIn+30+rnd()*50),y:P.y+nrm[1]*(dIn+30+rnd()*50)};
      if(!isFree(L.x,L.y,12))continue;const n=[1,2,4][j%3],sq=[];
      for(let i=0;i<n;i++){const q={x:L.x+(nrm[1]?(i-(n-1)/2)*18:nrm[0]*i*18),y:L.y+(nrm[0]?(i-(n-1)/2)*18:nrm[1]*i*18)};if(!isFree(q.x,q.y,9))break;sq.push([q.x,q.y]);}
      if(sq.length<n)continue;const c={sq,n,th:null,cam:[P.x,P.y,[1.6,2.6,4][j%3],[0,.6,-.6,1.57,-1.57,3.14][(j+3)%6]]};PL.setup(c);
      toSBack=false;const[sx0,sy0]=toS(P.x,P.y,0);if(toSBack||!onCv(sx0,sy0))continue;const sx=Math.round(sx0),sy=Math.round(sy0),cs=PL.cast(sx,sy);if(cs.o)continue;
      if(!objs.some(q=>q.kind==='water'&&rectDist(cs.x,cs.y,q)<=0))continue;   // (the eye sees water there)
      PL.icpt=null;const as=give(sx,sy);if(!as){out.push({res:PL.icpt||'none',S,P:[+P.x.toFixed(0),+P.y.toFixed(0)]});continue;}
      const cx=sq.reduce((s,q)=>s+q[0],0)/n,cy=sq.reduce((s,q)=>s+q[1],0)/n;
      const g=as.map(a=>({x:a.x,y:a.y,free:isFree(a.x,a.y,8),wet:objs.some(q=>q.kind==='water'&&rectDist(a.x,a.y,q)<=0),cross:objs.some(q=>q.kind==='water'&&segHitsRect(cx,cy,a.x,a.y,q,0)),path:!!findPath(a.u.x,a.u.y,a.x,a.y),dTap:hyp(a.x-cs.x,a.y-cs.y)}));
      out.push({res:'move',map:MAPID,S,n,ok:g.every(q=>q.free&&!q.wet&&!q.cross&&q.path),g:g.map(q=>[+q.x.toFixed(0),+q.y.toFixed(0),q.free?1:0,q.wet?1:0,q.cross?1:0,q.path?1:0,+q.dTap.toFixed(0)]),P:[+cs.x.toFixed(0),+cs.y.toFixed(0)]});}}
    return out;};
  // D: a shut door in a doorway of the lab: two wall pieces in a line with a gap a door wide between them
  TP.doorway=()=>{const W=objs.filter(o=>o.kind==='iwall'||o.kind==='owall'),out=[];
    for(const a of W)for(const b of W){if(a===b)continue;
      if(a.h<a.w&&b.h<b.w&&Math.abs(a.y-b.y)<.5&&Math.abs(a.h-b.h)<.5){const gap=b.x-(a.x+a.w);if(gap>=30&&gap<=70)out.push({x:a.x+a.w,y:a.y,w:gap,h:a.h,dir:'h'});}
      if(a.w<a.h&&b.w<b.h&&Math.abs(a.x-b.x)<.5&&Math.abs(a.w-b.w)<.5){const gap=b.y-(a.y+a.h);if(gap>=30&&gap<=70)out.push({x:a.x,y:a.y+a.h,w:a.w,h:gap,dir:'v'});}}
    return out;};
  {const g=window.doorTap;window.doorTap=function(){const r=g.apply(this,arguments);if(r&&!PL.live){PL.icpt='doorTap';for(const u of players){u.doorGo=null;u.path=[];}}return r;};}   // (a tap on a shut door or right by it: the nearest man goes to open it, orders.js; caught here and undone)
  TP.door=(d,k)=>{const D={kind:'door',door:true,x:d.x,y:d.y,w:d.w,h:d.h,open:false,open0:false,full:true,floor:curFloor};objs.push(D);const out=[];
    const mid={x:d.x+d.w/2,y:d.y+d.h/2},nrm=d.dir==='h'?[0,1]:[1,0];
    for(let j=0;j<k;j++){const side=j%2?1:-1,n=[1,2,4][j%3],off=rnd()*24-12,dep=2+rnd()*18;
      const P={x:mid.x+(d.dir==='h'?off*.6:side*dep),y:mid.y+(d.dir==='h'?side*dep:off*.6)};
      const sq=farSq({x:mid.x+nrm[0]*side*60,y:mid.y+nrm[1]*side*60},n,30,140);if(!sq)continue;
      const c={sq,n,th:null,cam:[P.x,P.y,[2.6,4][j%2],[0,.6,-.6,1.57,-1.57,3.14][j%6]]};PL.setup(c);
      toSBack=false;const[sx0,sy0]=toS(P.x,P.y,0);if(toSBack||!onCv(sx0,sy0))continue;const sx=Math.round(sx0),sy=Math.round(sy0);
      PL.icpt=null;const as=give(sx,sy);if(!as){out.push({res:PL.icpt||'none'});continue;}
      out.push({res:'move',n,dmin:+Math.min(...as.map(a=>rectDist(a.x,a.y,D))).toFixed(1)});}
    objs.splice(objs.indexOf(D),1);return out;};
  // E: the big squads' ghosts, from v135-place.js's PL.big
  TP.big=cs=>{return cs.map(r=>{const g=r.g,d=[];for(let i=0;i<g.length;i++)for(let j=i+1;j<g.length;j++)d.push(hyp(g[i][0]-g[j][0],g[i][1]-g[j][1]));
      const un=r.sq.slice(r.n);let du=1e9;for(const q of g)for(const s of un)du=Math.min(du,hyp(q[0]-s[0],q[1]-s[1]));
      const dep=[...new Set(g.map(q=>{let b=1e9;for(const o of objs)if(objHeight(o)>0&&o.kind!=='tower')b=Math.min(b,rectDist(q[0],q[1],o));return Math.round(b/6);}))].length;
      return{n:r.n,cat:r.cat,v:r.v,dmin:+Math.min(...d).toFixed(2),du:+du.toFixed(1),rows:dep};});};
  // F: a carrier: walked, he ends on his ghost and the man he carries is with him
  TP.carry=c=>{const m=players.filter(p=>!p.dead).slice(0,c.sq.length),a=m[0],d=m[c.sq.length-1];const r=ARR.quiet(c);if(r.res!=='move')return r;
    return{res:'move',on:r.men.every(x=>x.d<=1.5),withHim:!!(d&&hyp(d.x-a.x,d.y-a.y)<=5),stillCarried:a.carry===d,gotUp:!!(d&&!d.downed),t:r.t};};   // (he rides 4 behind his carrier, combat.js; gotUp: a teammate who stopped beside them got him up on the way, the game's own rule)
  // H: the men's outlines from above, posed as the game poses them: the skinned mesh (body, kit and rifle) through its bones
  const V=new THREE.Vector3();
  const hull=pts=>{pts.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const cr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),lo=[],up=[];
    for(const p of pts){while(lo.length>=2&&cr(lo[lo.length-2],lo[lo.length-1],p)<=0)lo.pop();lo.push(p);}
    for(let i=pts.length-1;i>=0;i--){const p=pts[i];while(up.length>=2&&cr(up[up.length-2],up[up.length-1],p)<=0)up.pop();up.push(p);}
    lo.pop();up.pop();return lo.concat(up);};
  // the smallest push that parts two convex outlines (0: they don't touch), by their edges' normals
  const sat=(A,B)=>{let best=1e9;for(const P of[A,B])for(let i=0;i<P.length;i++){const p=P[i],q=P[(i+1)%P.length];let nx=q[1]-p[1],ny=p[0]-q[0];const l=Math.hypot(nx,ny)||1;nx/=l;ny/=l;
      let a0=1e9,a1=-1e9,b0=1e9,b1=-1e9;for(const v of A){const s=v[0]*nx+v[1]*ny;a0=Math.min(a0,s);a1=Math.max(a1,s);}for(const v of B){const s=v[0]*nx+v[1]*ny;b0=Math.min(b0,s);b1=Math.max(b1,s);}
      const o=Math.min(a1,b1)-Math.max(a0,b0);if(o<=0)return 0;best=Math.min(best,o);}return best;};
  TP.outline=u=>{const m=u.m&&u.m.fig&&u.m.fig.mesh;if(!m)return null;u.m.g.updateMatrixWorld(true);const P=m.geometry.attributes.position,pts=[];
    for(let i=0;i<P.count;i+=2){m.boneTransform(i,V);V.applyMatrix4(m.matrixWorld);if(V.y>.5)pts.push([V.x,V.z]);}return hull(pts);};
  // across his shoulders and from his heels to his rifle's muzzle, standing as he stands at the end of a walk
  TP.extent=u=>{const H=TP.outline(u);if(!H)return null;const a=u.ang,fx=Math.cos(a),fy=Math.sin(a);let l0=1e9,l1=-1e9,f0=1e9,f1=-1e9;
    for(const[x,z]of H){const dx=x-u.x,dy=z-u.y,f=dx*fx+dy*fy,l=-dx*fy+dy*fx;l0=Math.min(l0,l);l1=Math.max(l1,l);f0=Math.min(f0,f);f1=Math.max(f1,f);}
    return{across:+(l1-l0).toFixed(2),l0:+l0.toFixed(2),l1:+l1.toFixed(2),f0:+f0.toFixed(2),f1:+f1.toFixed(2)};};
  // a case walked to the end, the poses settled (figure.js eases them by the game's clock), then every close pair's outlines
  {const g=window.tapAssign;window.tapAssign=function(list,tg){const th=threats().filter(Boolean);let ne=th[0];if(ne)for(const t of th)if(hyp(t.x-tg.x,t.y-tg.y)<hyp(ne.x-tg.x,ne.y-tg.y))ne=t;TP.ne0=ne?{x:ne.x,y:ne.y}:null;return g.apply(this,arguments);};}   // (the threat the placing went by, to tell a pair placed one behind the other from one whose men turned to a threat found on the way)
  TP.drawn=c=>{TP.ne0=null;const r=ARR.quiet(c);if(r.res!=='move')return r;const men=r.men.map(m=>players.find(p=>p.id===m.id)).filter(Boolean),ne0=TP.ne0;
    ARR.hush(true);for(let i=0;i<40;i++){for(const e of enemies){e.cool=Math.max(e.cool||0,9);e.nade=0;}update(1/20);syncUnits(simT);}ARR.hush(false);
    const H=men.map(u=>TP.outline(u)),pairs=[];
    for(let i=0;i<men.length;i++)for(let j=i+1;j<men.length;j++){const d=hyp(men[i].x-men[j].x,men[i].y-men[j].y);if(d>14||!H[i]||!H[j])continue;const pa=Math.atan2(men[j].y-men[i].y,men[j].x-men[i].x),al=Math.abs(Math.cos(pa-men[i].ang)),a0=ne0?Math.atan2(ne0.y-men[i].y,ne0.x-men[i].x):null;
      const th1=threats();let n1=th1[0];for(const t of th1)if(hyp(t.x-men[i].x,t.y-men[i].y)<hyp(n1.x-men[i].x,n1.y-men[i].y))n1=t;
      pairs.push({d:+d.toFixed(2),ov:+sat(H[i],H[j]).toFixed(2),a:[men[i].id,men[j].id],inLine:+al.toFixed(2),inLineB:+Math.abs(Math.cos(pa-men[j].ang)).toFixed(2),inLine0:a0==null?null:+Math.abs(Math.cos(pa-a0)).toFixed(2),turned:ne0?+hyp(n1.x-ne0.x,n1.y-ne0.y).toFixed(0):null});}   // (inLine 1: the other stands in front of him, as he faces; 0: shoulder to shoulder; inLineB the same as the other faces. inLine0: as the threat the placing went by has them; turned: how far the threat he faces now is from that one)
    // and turned to the threat the placing went by (all the placing can know: a threat found on the way turns them, updateUnit):
    // the outlines as placed
    let placed=null;if(ne0){const a0=men.map(u=>u.ang);for(let k=0;k<20;k++){simT+=.05;for(const u of men)u.ang=Math.atan2(ne0.y-u.y,ne0.x-u.x);syncUnits(simT);}
      const H2=men.map(u=>TP.outline(u));placed=[];
      for(let i=0;i<men.length;i++)for(let j=i+1;j<men.length;j++){const d=hyp(men[i].x-men[j].x,men[i].y-men[j].y);if(d>14||!H2[i]||!H2[j])continue;placed.push({d:+d.toFixed(2),ov:+sat(H2[i],H2[j]).toFixed(2),a:[men[i].id,men[j].id],inLine:+Math.abs(Math.cos(Math.atan2(men[j].y-men[i].y,men[j].x-men[i].x)-men[i].ang)).toFixed(2)});}
      men.forEach((u,k)=>{u.ang=a0[k];});syncUnits(simT);}
    return{res:'move',pairs,placed,ext:men.map(u=>TP.extent(u))};};
}

// a fresh page in the lab under Depot 9 (as v126-lab.js goes down): its men, the lift, the fade; then PL as boot() sets it up
async function bootLab(page){const ev=(f,a)=>page.evaluate(f,a);
  await ev(()=>{localStorage.setItem('warehouseYard.ops.v1',JSON.stringify({comms:true,power:true}));location.reload();});await page.waitForTimeout(1500);
  await ev(()=>{window.requestAnimationFrame=()=>0;Math.random=(x=>()=>(x=(x*16807)%2147483647)/2147483647)(43);});
  await ev(()=>startLevel3());await page.waitForTimeout(300);
  await ev(()=>{let n=0;while(noOrders()&&n<1800){update(1/30);n++;}for(let i=0;i<15;i++)update(1/30);for(const e of enemies)if(e.grp===4)silentKill(e,players[0]);players.forEach((p,i)=>{p.x=615+i*20;p.y=-575;p.path=[];});gatherZone().find(g=>g.key==='lab').fn();});
  await page.waitForTimeout(700);
  const r=await ev(()=>{const el=$('#fade');el.classList.remove('on');el.hidden=true;fading=false;for(let i=0;i<30;i++)update(1/30);camPan=null;if(typeof twr!=='undefined'&&twr)twr.seenT=1e9;if(typeof dep!=='undefined'&&dep)dep.tour=null;for(const e of enemies){e.seen=false;e.vis=false;e.last=null;e.alerted=false;}return{map:MAPID,floor:curFloor,n:players.length,busy:noOrders()};});
  await ev(LIB);await ev(()=>{PL.home=players.slice(0,4).map(p=>[+p.x.toFixed(1),+p.y.toFixed(1)]);});return r;}

/* ---------- the run ---------- */
module.exports={TPL,bootLab};
if(require.main===module)(async()=>{
const srv=await serve(ROOT,PORT);const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
try{
const errs=[],R={A:[],Af:[],B:[],C:[],D:[],E:[],F:[],G:[],Gw:[],H:[]},t0=Date.now();
const {page,errors}=await open(b,`http://localhost:${PORT}/warehouse-yard.html?gfx=0`,SIZE.phone);const ev=(f,a)=>page.evaluate(f,a);
const lib=async()=>{await ev(ARR);await ev(TPL);};
for(const lv of MAPS){
  const r=await boot(page,lv);if(r.busy){ok(false,'ashore in '+lv,r);continue;}await lib();
  // the suite's cases for this map (every thing, once)
  const things=await ev(()=>PL.things());let all=[];
  for(const ti of things){const q=await ev(([ti,lv])=>PL.thing(ti,1,lv,'phone'),[ti,lv]);all.push(...q.out.filter(Boolean));}
  all.push(...await ev(lv=>PL.open(40,lv,'phone'),lv));
  const mv=all.filter(c=>c.res==='move');const rnd=(s=>()=>(s=(s*16807)%2147483647)/2147483647)(5+lv.length),shuf=a=>a.map(x=>[rnd(),x]).sort((p,q)=>p[0]-q[0]).map(x=>x[1]);
  // A
  const grp=shuf(mv.filter(c=>c.n>1));const sideC=grp.filter(c=>c.it&&c.it.k==='side').slice(0,PER*2),openC=grp.filter(c=>c.it&&c.it.k==='ground').slice(0,PER);
  if(on('A'))for(const c of[...sideC,...openC]){const x=await ev(c=>TP.second(c),c);R.A.push(Object.assign({map:lv,cat:c.cat,n:c.n,ground:c.it.k==='ground'?1:0},x));}
  // A by a real finger: the same pixel twice; the first and then the marker; the first and then 30 px off, away from the marker
  if(on('A'))for(const c of sideC.slice(0,6)){
    for(const how of['same','mark','off']){
      const at=await ev(c=>TP.arm(c),c);if(!at.on)continue;await page.mouse.click(at.l+c.sx,at.t+c.sy);await page.waitForTimeout(40);
      const s1=await ev(()=>TP.state());if(!s1.pv||s1.com){R.Af.push({map:lv,how,res:s1.com?'went':'nopv'});await ev(()=>TP.clear());continue;}
      let px=c.sx,py=c.sy;if(how==='mark'){[px,py]=s1.mk;}
      if(how==='off'){let best=null;for(let k=0;k<8;k++){const a=k/8*Math.PI*2,x=Math.round(c.sx+Math.cos(a)*30),y=Math.round(c.sy+Math.sin(a)*30),dm=Math.hypot(x-s1.mk[0],y-s1.mk[1]);if(x>12&&y>12&&x<SIZE.phone.w-12&&y<SIZE.phone.h-90&&dm>44&&(!best||dm>best.dm))best={x,y,dm};}if(!best){await ev(()=>TP.clear());continue;}px=best.x;py=best.y;}
      if(px<4||py<4||!(await ev(([x,y])=>TP.onOv(x,y),[px,py]))){await ev(()=>TP.clear());continue;}
      await page.mouse.click(at.l+px,at.t+py);await page.waitForTimeout(40);const s2=await ev(()=>TP.state());
      R.Af.push({map:lv,how,res:'ok',com:s2.com,pvNew:s2.pv&&s2.psx===px&&s2.psy===py,icpt:s2.icpt});await ev(()=>TP.clear());}}
  // B
  if(on('B')){const zs=await ev(lv=>TP.addRings(lv),lv);for(const[i,z]of zs.entries())for(const n of[1,2,4,6]){const x=await ev(([z,n])=>TP.ring(z,n,6),[z,n]);R.B.push(Object.assign({map:lv,zone:z.k+i,n},x));}await ev(()=>TP.dropRings());}
  // C
  if(on('C'))R.C.push(...(await ev(()=>TP.water(24))).map(x=>Object.assign({map:lv},x)));
  // E
  const bigs=on('E')||on('F')||on('H')?(await ev(lv=>PL.big(2,lv,'phone'),lv)).filter(r=>r.res==='move'):[];
  if(on('E'))R.E.push(...(await ev(cs=>TP.big(cs),bigs.filter(r=>r.n>4))).map(x=>Object.assign({map:lv},x)));
  // F: the carriers (PL.big's carry cases: the first picked man has a downed one over his shoulder)
  if(on('F'))for(const c of shuf(bigs.filter(c=>c.carry)).slice(0,Math.ceil(PER/2))){const x=await ev(c=>TP.carry(c),c);R.F.push(Object.assign({map:lv,cat:c.cat,n:c.n},x));}
  // H: rows of two and four (against faces, tops, corners, beside things, in aisles, on open ground) and five to eight, walked and posed
  if(on('H'))for(const c of[...shuf(mv.filter(c=>c.n>1&&!c.carry&&['face','ground6','top','corner','aisle','open'].includes(c.cat))).slice(0,PER),...shuf(bigs.filter(c=>c.n>4)).slice(0,Math.ceil(PER/3))]){const x=await ev(c=>TP.drawn(c),c);R.H.push(Object.assign({map:lv,cat:c.cat,n:c.n},x));}
  console.log(`# ${lv}: ${things.length} things, ${mv.length} cases that move; ${((Date.now()-t0)/1000).toFixed(0)} s`);
}
// G and D: the lab
if(on('G')||on('D')){const r=await bootLab(page);ok(r.map==='in'&&r.floor==='LB'&&!r.busy,'down in the lab, ready for orders',r);await lib();
  const things=await ev(()=>PL.things());let all=[];
  for(const ti of things){const q=await ev(ti=>PL.thing(ti,1,'lab','phone'),ti);all.push(...q.out.filter(Boolean));}
  for(const ti of things)all.push(...await ev(ti=>PL.others(ti,1,'lab','phone'),ti));
  all.push(...await ev(()=>PL.aisles(1,'lab','phone')));all.push(...await ev(()=>PL.big(1,'lab','phone')));all.push(...await ev(()=>PL.open(60,'lab','phone')));
  R.G=all;const rnd=(s=>()=>(s=(s*16807)%2147483647)/2147483647)(77),walk=all.filter(c=>c.res==='move'&&c.cat!=='others').map(x=>[rnd(),x]).sort((p,q)=>p[0]-q[0]).map(x=>x[1]).slice(0,PER*3);
  for(let i=0;i<walk.length;i+=10){const q=await ev(cs=>cs.map(c=>ARR.quiet(c)),walk.slice(i,i+10));R.Gw.push(...q.map((x,j)=>Object.assign({cat:walk[i+j].cat,n:walk[i+j].n},x)));}
  const dw=await ev(()=>TP.doorway());for(const d of dw){const x=await ev(d=>TP.door(d,12),d);R.D.push(...x.map(q=>Object.assign({d:[d.x,d.y,d.w,d.h]},q)));}
  console.log(`# the lab: ${things.length} things, ${all.length} cases, ${R.Gw.length} walked, ${dw.length} doorways; ${((Date.now()-t0)/1000).toFixed(0)} s`);}
errs.push(...errors);
/* ---------- what was measured ---------- */
const L=[];
{const a=R.A.filter(x=>x.res==='ok'),side=a.filter(x=>!x.ground),gr=a.filter(x=>x.ground),offs=a.flatMap(x=>x.off.map(o=>Object.assign({ground:x.ground},o)));
  const far=offs.filter(o=>o.dm>42),near=offs.filter(o=>o.dm<=40);
  L.push(`A. THE SECOND TAP (${R.A.length} group cases: ${side.length} on a thing's side, ${gr.length} on open ground; ${R.A.filter(x=>x.res!=='ok').length} where the first tap gave no ghosts: ${JSON.stringify(R.A.filter(x=>x.res!=='ok').map(x=>x.res))})`);
  L.push(`  the first tap sent nobody: ${a.length} of ${a.length}; the same pixel again sent them ${a.filter(x=>x.sameAny).length}, with the ghosts it showed ${a.filter(x=>x.same).length}`);
  L.push(`  a tap on the marker (on screen in ${a.filter(x=>x.markOn).length}) sent them ${a.filter(x=>x.mark).length}`);
  L.push(`  30 px off, more than 42 px from the marker: ${far.length} taps; sent them ${far.filter(o=>o.com).length}; showed the ghosts for the new place ${far.filter(o=>o.pv).length}; picked a man ${far.filter(o=>o.picked).length}; another order ${far.filter(o=>o.icpt).length}; nothing ${far.filter(o=>!o.com&&!o.pv&&!o.picked&&!o.icpt).length}`);
  L.push(`  30 px off, within the marker's 40 px (on open ground the marker is under the finger: v116's rule, the marker goes): ${near.length} taps (${near.filter(o=>o.ground).length} on open ground); sent them ${near.filter(o=>o.com).length}`);
  const f=R.Af;L.push(`  by a real finger: the same pixel twice ${f.filter(x=>x.how==='same'&&x.com).length}/${f.filter(x=>x.how==='same'&&x.res==='ok').length} sent them; then the marker ${f.filter(x=>x.how==='mark'&&x.com).length}/${f.filter(x=>x.how==='mark'&&x.res==='ok').length}; 30 px off away from the marker sent nobody ${f.filter(x=>x.how==='off'&&x.res==='ok'&&!x.com).length}/${f.filter(x=>x.how==='off'&&x.res==='ok').length} and showed the new place ${f.filter(x=>x.how==='off'&&x.pvNew).length}`);}
{const o=R.B.flatMap(x=>(x.out||[]).map(q=>Object.assign({map:x.map,zone:x.zone,n:x.n},q))),mv=o.filter(q=>q.res==='move'),w=R.B.filter(x=>x.walk);
  L.push(`B. A STATION'S RING: ${o.length} taps in rings (${[...new Set(R.B.map(x=>x.map+':'+x.zone))].join(' ')}); moved ${mv.length}; everyone in the ring ${mv.filter(q=>q.inRing).length}, none on the station ${mv.filter(q=>q.offStation).length}, on ground they can stand on ${mv.filter(q=>q.free).length}; no move: ${JSON.stringify(o.filter(q=>q.res!=='move').map(q=>[q.map,q.zone,q.n,q.res]).slice(0,6))}; walked ${w.length}: ended in the ring ${w.filter(x=>x.walk.inRing).length}, on their ghosts ${w.filter(x=>x.walk.onGhost).length}`);}
{const mv=R.C.filter(q=>q.res==='move');L.push(`C. WATER: ${R.C.length} taps on water (${[...new Set(mv.map(q=>q.map))].join(', ')}); moved ${mv.length}: every ghost on dry ground, their side, with a way there ${mv.filter(q=>q.ok).length}; not: ${JSON.stringify(mv.filter(q=>!q.ok).slice(0,4))}; no move ${JSON.stringify(R.C.filter(q=>q.res!=='move').slice(0,6))}`);}
{const mv=R.D.filter(q=>q.res==='move');L.push(`D. A SHUT DOOR PUT IN THE LAB'S DOORWAYS: ${R.D.length} taps beside it, moved ${mv.length}; the nearest ghost to the door p0 ${Math.min(...mv.map(q=>q.dmin)).toFixed(1)} (none closer than 9: ${mv.filter(q=>q.dmin>=9-.01).length}); no move ${JSON.stringify(R.D.filter(q=>q.res!=='move').map(q=>q.res))}`);}
{const e=R.E;L.push(`E. FIVE TO EIGHT MEN: ${e.length} cases (n ${JSON.stringify([5,6,7,8].map(n=>e.filter(x=>x.n===n).length))}); the closest two ghosts ${e.length?Math.min(...e.map(x=>x.dmin)).toFixed(2):'-'} (ROW_MIN 10: never closer in ${e.filter(x=>x.dmin>=10-.01).length}); the closest to a man not picked ${e.length?Math.min(...e.map(x=>x.du)).toFixed(1):'-'}; rows (depths from the thing, 0.6 m apart): ${JSON.stringify([1,2,3,4].map(k=>e.filter(x=>x.rows===k).length))}`);}
{const f=R.F.filter(x=>x.res==='move');L.push(`F. A CARRIER: ${R.F.length} cases walked; he ended on his ghost ${f.filter(x=>x.on).length}; the man he carries still on his shoulder ${f.filter(x=>x.withHim&&x.stillCarried).length}, got up on the way by a teammate beside them ${f.filter(x=>x.gotUp).length}`);}
const G=R.G;L.push(table(G,r=>r.cat,'G. THE LAB, BY CATEGORY (v135-place.js\'s judge)'));
{const men=R.Gw.filter(x=>x.res==='move').flatMap(x=>x.men);L.push(`G. THE LAB, WALKED: ${R.Gw.length} cases, ${men.length} men; on their ghosts at the end ${men.filter(m=>m.d<=1.5).length}; not: ${JSON.stringify(men.filter(m=>m.d>1.5).slice(0,4).map(m=>[m.id,m.why,m.d]))}; nothing set off after the order ${men.filter(m=>!m.orders.length).length}`);}
{const p=R.H.filter(x=>x.res==='move').flatMap(x=>x.pairs),ex=R.H.filter(x=>x.res==='move').flatMap(x=>x.ext).filter(Boolean),q=(a,k)=>{const s=a.slice().sort((x,y)=>x-y);return s.length?s[Math.min(s.length-1,Math.floor(k*s.length))]:0;};
  L.push(`H. HOW WIDE A MAN IS AS DRAWN: ${ex.length} men posed at the end of a walk: across the shoulders and arms p50 ${q(ex.map(e=>e.across),.5).toFixed(2)}, max ${q(ex.map(e=>e.across),1).toFixed(2)}; heels to muzzle p50 ${q(ex.map(e=>e.f1-e.f0),.5).toFixed(2)} max ${q(ex.map(e=>e.f1-e.f0),1).toFixed(2)} (units, 10 a metre); ${p.length} pairs within 14 of each other (closest ${p.length?Math.min(...p.map(x=>x.d)).toFixed(2):'-'}): their outlines overlap in ${p.filter(x=>x.ov>0).length}, the most ${p.length?Math.max(...p.map(x=>x.ov)).toFixed(2):'-'}; pairs 10-11 apart ${p.filter(x=>x.d<11).length}, 11-13 ${p.filter(x=>x.d>=11&&x.d<13).length}, 13-14 ${p.filter(x=>x.d>=13).length}; standing one in front of the other (inLine over .7 as either faces) ${p.filter(x=>x.inLine>.7||x.inLineB>.7).length}, overlapping ${p.filter(x=>(x.inLine>.7||x.inLineB>.7)&&x.ov>0).length}; of the overlapping, one behind the other as the threat the placing went by had them ${p.filter(x=>x.ov>0&&x.inLine0>.7).length}, turned since to a threat found on the way (2 m or more from that one) ${p.filter(x=>x.ov>0&&x.turned>=20).length}`);
  const pp=R.H.filter(x=>x.res==='move'&&x.placed).flatMap(x=>x.placed);L.push(`  turned to the threat the placing went by: ${pp.length} pairs within 14 (closest ${pp.length?Math.min(...pp.map(x=>x.d)).toFixed(2):'-'}), one in front of the other ${pp.filter(x=>x.inLine>.7).length} (closest ${pp.filter(x=>x.inLine>.7).length?Math.min(...pp.filter(x=>x.inLine>.7).map(x=>x.d)).toFixed(2):'-'}), overlapping ${pp.filter(x=>x.ov>0).length} (the most ${pp.length?Math.max(...pp.map(x=>x.ov)).toFixed(2):'-'})`);}
const txt=L.join('\n');console.log(txt);
if(OUT){fs.writeFileSync(path.join(OUT,'taps.json'),JSON.stringify(R));fs.writeFileSync(path.join(OUT,'taps.txt'),txt+'\n');}
/* ---------- the checks ---------- */
if(on('A')){const a=R.A.filter(x=>x.res==='ok'),offs=a.flatMap(x=>x.off),far=offs.filter(o=>o.dm>42);
  ok(a.length>=PER*MAPS.length,'A. group cases tapped twice: '+a.length);
  ok(a.every(x=>x.same),'A. the same pixel again sends them, the ghosts the first tap showed',a.filter(x=>!x.same).slice(0,3));
  ok(a.filter(x=>x.markOn&&!x.markIcpt).every(x=>x.mark),'A. a tap on the marker sends them (not one that something drawn over it took first: '+a.filter(x=>x.markOn&&x.markIcpt).map(x=>x.markIcpt).join(', ')+')',a.filter(x=>x.markOn&&!x.markIcpt&&!x.mark).length);
  ok(far.length>50&&far.every(o=>!o.com),'A. 30 px off and away from the marker sends nobody ('+far.length+' taps)',far.filter(o=>o.com).length);
  ok(far.filter(o=>!o.picked&&!o.icpt).every(o=>o.pv),'A. ... and shows the ghosts for the new place',far.filter(o=>!o.picked&&!o.icpt&&!o.pv).length);
  const f=R.Af.filter(x=>x.res==='ok'&&!x.icpt);ok(f.length>=9&&f.every(x=>x.how==='off'?!x.com&&x.pvNew:x.com),'A. the same by a real finger ('+f.length+'; not counted, a tap something else took first, as the 30 px taps above: '+R.Af.filter(x=>x.icpt).map(x=>x.icpt).join(', ')+')',f.filter(x=>x.how==='off'?x.com||!x.pvNew:!x.com));}
if(on('B')){const mv=R.B.flatMap(x=>x.out||[]).filter(q=>q.res==='move');ok(mv.length>=20*MAPS.length&&mv.every(q=>q.inRing&&q.offStation&&q.free),'B. a tap in a station\'s ring: everyone in it, round the station ('+mv.length+')',mv.filter(q=>!(q.inRing&&q.offStation&&q.free)).slice(0,3));
  const w=R.B.filter(x=>x.walk);ok(w.length>=4&&w.every(x=>x.walk.inRing&&x.walk.onGhost),'B. ... and they walk there',w.filter(x=>!(x.walk.inRing&&x.walk.onGhost)).map(x=>[x.map,x.zone,x.n]));}
if(on('C')){const mv=R.C.filter(q=>q.res==='move');ok(mv.length>=10*MAPS.length&&mv.every(q=>q.ok),'C. a tap on water: the bank on their side, dry, reachable ('+mv.length+')',mv.filter(q=>!q.ok).slice(0,3));}
if(on('D')){const mv=R.D.filter(q=>q.res==='move');ok(mv.length>=20&&mv.every(q=>q.dmin>=9-.01),'D. never in a shut door\'s doorway or within 9 of it ('+mv.length+')',mv.filter(q=>q.dmin<9-.01).slice(0,3));}
if(on('E'))ok(R.E.length>=10&&R.E.every(x=>x.dmin>=10-.01&&x.du>=10-.01),'E. five to eight men: no two ghosts closer than ROW_MIN, none on a man not picked ('+R.E.length+')',R.E.filter(x=>x.dmin<10-.01||x.du<10-.01).slice(0,3));
if(on('F')){const f=R.F.filter(x=>x.res==='move');ok(f.length>=3&&f.every(x=>x.on&&x.withHim&&(x.stillCarried||x.gotUp)),'F. a carrier ends on his ghost with the man he carries ('+f.length+')',f.filter(x=>!(x.on&&x.withHim&&(x.stillCarried||x.gotUp))));}
if(on('G')){const c=v=>G.filter(r=>r.v===v).length;ok(G.length>=200,'G. the lab: cases tapped '+G.length+', moved '+G.filter(r=>r.res==='move').length);
  ok(c('other')===0&&c('side')===0&&c('away')===0&&c('off')===0&&c('clash')===0,'G. the lab: none at another thing, on the wrong side, away from it, off the finger, or on a man not picked',{other:c('other'),side:c('side'),away:c('away'),off:c('off'),clash:c('clash'),first:G.filter(r=>['other','side','away','off','clash'].includes(r.v)).slice(0,4).map(r=>[r.cat,r.kind,r.ti,r.n,r.v,r.cam,r.sx,r.sy])});
  ok(c('none')===0,'G. the lab: every tap on a place they can get to places them',c('none'));
  const men=R.Gw.filter(x=>x.res==='move').flatMap(x=>x.men);ok(men.length>=40&&men.every(m=>m.d<=1.5&&!m.orders.length),'G. the lab: walked through its doorways, every man ends on his ghost ('+men.length+')',men.filter(m=>m.d>1.5||m.orders.length).slice(0,4));}
if(on('H')){const p=R.H.filter(x=>x.res==='move').flatMap(x=>x.pairs),side=p.filter(x=>x.inLine<=.7&&x.inLineB<=.7),   // (side by side as both face: by the first man's facing alone, a pair whose second man faced the first counted, v135: B2 turned to a hostile seen on the way, 1.2 m off, with A2 29 degrees off his muzzle)
  pp=R.H.filter(x=>x.res==='move'&&x.placed).flatMap(x=>x.placed);
  ok(side.length>=10&&side.every(x=>x.ov===0),'H. two men side by side never overlap as drawn ('+side.length+' pairs)',side.filter(x=>x.ov>0).slice(0,4));
  ok(pp.length>=10&&pp.every(x=>x.ov===0),'H. as placed (facing the threat the placing went by) no two men overlap as drawn, side by side or one in front of the other ('+pp.length+' pairs)',pp.filter(x=>x.ov>0).slice(0,4));}
ok(errs.length===0,'no errors',errs.slice(0,5));
console.log(fails?fails+' FAILED':'ALL OK');process.exitCode=fails?1:0;   // (a failure fails the run, as the other tests' exit does)
}finally{await b.close();srv.close();}
})();
