// v135, the finger is the authority (Bryan, playing Version 173: "I was trying to place my units along the box they were standing
// near and it keeps placing them at the box behind. Placing the troops, especially near the containers was not working correctly.
// If we can't make sure that works precisely the. The whole game will fail.").
// The measuring tool and the regression test in one: thousands of taps through the real entry, tap(sx,sy), on all three maps, and
// where the ghosts land against what the finger meant. Nothing is drawn for most of it (the camera's matrices are enough).
//   node tools/tests/v135-place.js [port] [OUT]
//   REP=n      how many set-ups a tap point gets (1; 3 for the long measuring run)      MAPS=l1,l2,l3   PAGES=phone,wide
//   PICS=file  a JSON list of cases to draw (the game's own renderer, a ring where the finger was) into OUT; nothing else is run
//   STRICT=0   only measure: print the table, no FAIL lines for the targets
//   DBG=file   a JSON list of cases run again one by one, each printed with its verdict (EXPR='js' is evaluated in the page after each)
//   VIEW=squad,mid,ots  the same taps in camview.js's draft views (the picked men facing the point, the view behind them): a thing's
//              sides, the ground beside it, its top, a corner, ground seen through it, and open ground; 'picked' counts the taps
//              that landed on one of the men instead (input.js's unitAtScreen)
// A case: a thing (every solid object a man can stand against) and a side of it, a camera (yaw 0, +-0.6, +-1.57, 3.14; zoom 1.6,
// 2.6, 4), a squad (one man, a fire team, all four; far off, against the thing, behind a tall thing so it fades), a threat
// (nobody seen, or one hostile known north, east, south or west), and a tap: on a side face, on the ground 6 units out from it,
// on its top, at a corner, on ground seen through a faded thing beside the men, between two things, on open ground.
// What the finger meant is worked out here, apart from the game: a ray from the camera through the pixel, the first thing that
// is NOT see-through at that moment (fadeA under .6), or the ground. The verdict for each ghost: at the thing and side meant, at
// the thing but on another side, at ANOTHER thing, or away from it in the open.
const {chromium}=require('playwright');const path=require('path');const fs=require('fs');
const HARNESS=process.env.HARNESS||require('path').resolve(__dirname,'harness.js');
const {serve,open}=require(HARNESS);
const PORT=+process.argv[2]||9760,OUT=process.argv[3]||process.env.OUT,ROOT=process.env.REPO||path.resolve(__dirname,'../..');if(OUT)fs.mkdirSync(OUT,{recursive:true});
const VIEWS=process.env.VIEW?process.env.VIEW.split(','):[null];
const REP=+process.env.REP||1,MAPS=(process.env.MAPS||'l1,l2,l3').split(','),PAGES=(process.env.PAGES||'phone,wide').split(','),STRICT=process.env.STRICT!=='0',PICS=process.env.PICS,DBG=process.env.DBG;
const SIZE={phone:{w:390,h:844},wide:{w:900,h:700}};
let fails=0;const ok=(c,m,x)=>{console.log((c?'ok   ':'FAIL ')+m+(x!==undefined?'  '+JSON.stringify(x):''));if(!c)fails++;};

/* ---------- the page's side: PL ---------- */
function LIB(){
  const PL=window.PL={};let seed=1;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;PL.seed=s=>{seed=(s%2147483646)+1;for(let i=0;i<3;i++)rnd();};
  const pick=a=>a[Math.floor(rnd()*a.length)],shuf=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
  const SKIP=new Set(['fence','water','void','relay','wtower','tower','drop','pit','gate']);
  const YAWS=[0,.6,-.6,1.57,-1.57,3.14],ZOOMS=[1.6,2.6,4],SIDES=['N','E','S','W'],V=THREE.Vector3;
  const solid=()=>objs.filter(o=>objHeight(o)>0&&o.kind!=='tower'),thru=o=>(o.fadeA??1)<.6;
  PL.things=()=>objs.map((o,i)=>!o.door&&!SKIP.has(o.kind)&&objHeight(o)>0?i:-1).filter(i=>i>=0);
  // what is under this pixel for the eye: the first thing that isn't see-through, and which face of it; or the ground
  PL.cast=(sx,sy)=>{const O=new V().setFromMatrixPosition(camera.matrixWorld),D=new V(sx/cw*2-1,-(sy/ch)*2+1,.5).unproject(camera).sub(O).normalize();
    const org=[O.x,O.y,O.z],dir=[D.x,D.y,D.z];let bt=D.y<-1e-4?-O.y/D.y:1e9,best=null;const th=[];
    for(const o of solid()){const h=objHeight(o),mn=[o.x,0,o.y],mx=[o.x+o.w,h,o.y+o.h];let t0=0,t1=1e9,ax=-1,sg=0,miss=false;
      for(let k=0;k<3;k++){if(Math.abs(dir[k])<1e-9){if(org[k]<mn[k]||org[k]>mx[k]){miss=true;break;}continue;}
        let a=(mn[k]-org[k])/dir[k],b=(mx[k]-org[k])/dir[k],s=-1;if(a>b){const q=a;a=b;b=q;s=1;}if(a>t0){t0=a;ax=k;sg=s;}if(b<t1)t1=b;if(t0>t1){miss=true;break;}}
      if(miss||ax<0)continue;if(thru(o)){th.push({o,t:t0});continue;}
      if(t0<bt){bt=t0;best={o,ax,sg};}}
    return{o:best?best.o:null,face:best?(best.ax===1?'T':best.ax===0?(best.sg<0?'W':'E'):(best.sg<0?'N':'S')):null,x:O.x+D.x*bt,y:O.z+D.z*bt,h:O.y+D.y*bt,through:th.filter(q=>q.t<bt).map(q=>q.o)};};
  const NRM={N:[0,-1],S:[0,1],W:[-1,0],E:[1,0]};
  const sidePt=PL.sidePt=(o,S,a,out)=>S==='N'?{x:o.x+a,y:o.y-out}:S==='S'?{x:o.x+a,y:o.y+o.h+out}:S==='W'?{x:o.x-out,y:o.y+a}:{x:o.x+o.w+out,y:o.y+a};   // (a: units along the side from its west or north end)
  const sideLen=(o,S)=>S==='N'||S==='S'?o.w:o.h,alongOf=(o,S,p)=>S==='N'||S==='S'?p.x-o.x:p.y-o.y;
  const inHalf=(o,S,p,tol=1)=>S==='N'?p.y<=o.y+tol:S==='S'?p.y>=o.y+o.h-tol:S==='W'?p.x<=o.x+tol:p.x>=o.x+o.w-tol;
  // v136 (Bryan, after Version 174, on a tap that lands on one of his men standing against a box: "yes let me do the group"): the
  // finger on one of the picked men (two or more picked) who stands against a thing means that thing, on his side of it, where he
  // stands. Which man the finger is on is the game's own reading of a tap (input.js's unitAtScreen, v116's: not what's judged
  // here). The thing is the judge's: anything a man can stand against within 16 of him (not a barrel that goes up: a tap on one
  // is an order to shoot it), the one this pixel's ray meets if it's one of them, else the nearest; his side: each side whose half
  // he stands in (two off a corner). {open:1} when he stands against nothing: the tap picks him (v116). Null: not on such a man
  const STANDK=new Set(['tower','wtower','tank','fence','water','void','drop','pit']);
  PL.manAt=(sx,sy)=>{const u=unitAtScreen(sx,sy,false),pk=sel.filter(p=>!p.dead&&!p.downed&&!p.inVeh);if(!u||u.downed||!pk.includes(u)||pk.length<2)return null;
    const at=objs.filter(o=>objHeight(o)>0&&!o.door&&!o.disk&&!o.explosive&&!STANDK.has(o.kind)&&rectDist(u.x,u.y,o)<=16);if(!at.length)return{open:1,id:u.id};
    const k=PL.cast(sx,sy),T=at.includes(k.o)?k.o:at.reduce((b,o)=>rectDist(u.x,u.y,o)<rectDist(u.x,u.y,b)?o:b),SS=SIDES.filter(S=>inHalf(T,S,u,0));
    return{id:u.id,ti:objs.indexOf(T),S:SS.length?SS:SIDES,a:[+u.x.toFixed(3),+u.y.toFixed(3)]};};
  const freeAt=(o,S)=>{const L=sideLen(o,S),r=[];for(let i=0;i<=12;i++){const a=L*i/12,p=sidePt(o,S,a,11);if(isFree(p.x,p.y,8))r.push(a);}return r;};   // (where along it a man can stand)
  const tall=o=>objHeight(o)>=15;
  // ground a man can stand on AND get to: free by 8, and its nav cell (or one within 48 with a clear straight step to it) joined
  // to where the first picked man stands. The nav grid has no cell in a gap under 15 wide, and pockets no path leads into
  let fl=null;const flood=()=>{const s0=cellOf(sel[0].x,sel[0].y),key=MAPID+':'+objs.length+':'+s0;if(fl&&fl.key===key)return fl.m;const m=new Uint8Array(GW*GH),st=[s0];m[s0]=1;
    while(st.length){const i=st.pop(),x=i%GW,y=(i/GW)|0;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dy)continue;const nx=x+dx,ny=y+dy;if(nx<0||ny<0||nx>=GW||ny>=GH)continue;const j=ny*GW+nx;if(blk[j]||m[j]||(dx&&dy&&(blk[y*GW+nx]||blk[ny*GW+x])))continue;m[j]=1;st.push(j);}
      const L=vaultLinks.get(i);if(L)for(const l of L)if(!blk[l.j]&&!m[l.j]){m[l.j]=1;st.push(l.j);}}
    fl={key,m};return m;};
  const canGo=PL.canGo=p=>{if(!isFree(p.x,p.y,8))return false;const m=flood(),gx=Math.min(Math.max(Math.floor(p.x/CS),0),GW-1),gy=Math.min(Math.max(Math.floor((p.y-TOP)/CS),0),GH-1);if(m[gy*GW+gx])return true;
    for(let dy=-5;dy<=5;dy++)for(let dx=-5;dx<=5;dx++){const x=gx+dx,y=gy+dy;if(x<0||y<0||x>=GW||y>=GH||!m[y*GW+x])continue;const cx=x*CS+5,cy=TOP+y*CS+5;if(hyp(cx-p.x,cy-p.y)<=48&&clearLine(cx,cy,p.x,p.y,4)&&los(cx,cy,p.x,p.y,true))return true;}
    return false;};
  // a side of a thing somebody can be put against: a place 11, 9.5 or 8.2 out from it, 3 in from its ends, that they can stand on and get to
  const sideLive=(o,S)=>{const L=sideLen(o,S),ins=Math.min(3,L/2);for(let a=ins;a<=L-ins+.01;a+=1)for(const out of[11,9.5,8.2])if(canGo(sidePt(o,S,a,out)))return true;return false;};
  /* the squad */
  const P4=()=>players.filter(p=>!p.dead).slice(0,4);
  PL.home=null;   // (where they came ashore: the ones not in a case stand there)
  const put=(u,x,y)=>{Object.assign(u,{x,y,path:[],lx:0,ly:0,lastOrder:-99,focus:null,focusTank:null,supT:null,downed:false,critical:false,bleed:BLEED_T,revive:0,boxRev:0,carry:null,carriedBy:null,manGo:null,climb:null});};   // (a fresh 60 s on the clock: a carried man's ran down case after case, and he was critical, then KIA, half way through Hollis Station's carriers)
  let anchors=null;
  const farFrom=(P,n)=>{   // n free spots in a block, 13 to 30 m from P, with a way to it
    if(!anchors){anchors=[];for(let y=VB.z0+20;y<VB.z1-20;y+=30)for(let x=VB.x0+20;x<VB.x1-20;x+=30)if(isFree(x,y,12)&&isFree(x+20,y,8)&&isFree(x,y+20,8)&&isFree(x+20,y+20,8))anchors.push({x,y});}
    const c=shuf(anchors.filter(a=>{const d=hyp(a.x-P.x,a.y-P.y);return d>130&&d<300;})).slice(0,6);
    for(const a of c)if(findPath(a.x,a.y,P.x,P.y))return[[a.x,a.y],[a.x+20,a.y],[a.x,a.y+20],[a.x+20,a.y+20]].slice(0,n);
    return null;};
  const rowAt=(o,S,n,ac)=>{   // a row of n against side S, 12 apart, its middle at ac along it; null if a man can't stand in every spot
    const r=[];for(let i=0;i<n;i++){const p=sidePt(o,S,ac+(i-(n-1)/2)*12,11);if(!isFree(p.x,p.y,7.5))return null;r.push([p.x,p.y]);}return r;};
  const setThreat=t=>{for(const e of enemies){e.seen=false;e.vis=false;e.last=null;}if(t){const e=enemies.find(q=>!q.dead&&!q.surr&&!q.dormant);if(e){e.seen=true;e.last={x:t[0],y:t[1]};}}};
  const fadeNow=()=>{seeT=0;seeThrough(.13);for(const o of[...fadeObjs])o.fadeA=o.fadeTo??1;seeThrough(1e-4);};   // (as it has settled: what's between the camera and one of ours at .28, the rest solid)
  const camTo=(x,z,zm,yw,tl)=>{camT={x,z};zoom=zm;yaw=yw;tilt=tl||0;updateCamera();};   // (tl: tilted toward the horizon, v135-adversarial.js)
  // a draft view (camview.js's 'squad', 'mid', 'ots') for a case: the picked men facing c.va (standing, nobody to shoot at, the
  // view looks the way the lead faces), the view placed afresh as it is the moment it comes on. False: it can't be on here
  PL.VIEW=null;
  PL.viewTo=c=>{if(typeof updateCards==='function')updateCards();   // (the cards' height for this case's men: the view lifts its picture by half of it, and left from the case before the replays saw another picture than the run)
    for(const u of sel){u.ang=c.va;u.target=null;u.focus=null;}Object.assign(CAMV,{h:null,pos:null,lookY:0,lookP:0,dist:1,off:0,offTo:0,side:1,sideTo:1,betterT:0,holdN:99,gx:0,gy:0,wide:1});
    CAMV.shift=(parseFloat($('#stage').style.getPropertyValue('--cards-h'))||0)/2;   // (the picture's lift for these cards: camvHold reads it before camvPlace sets it, so a view placed afresh backed off by the last case's cards, and the same set-up twice gave two pictures)
    if(typeof camPan!=='undefined')camPan=null;CAMV.seq=false;   // (Depot 9's opening look pans back on a real-time timer, depot.js's depIntro; with the frame loop stopped that pan never ends and the view waited on it, 'back in a moment': the cases in between were tapped in the map's own view, and replayed in the draft view gave other ghosts)
    if(CAMV.mode!==c.view)camvSet(c.view);camvTick(0);updateCamera();return camvOn()&&!!CAMV.pos;};
  // the state a case is tapped in: who stands where, who's picked, the threat, the camera, what has faded
  PL.setup=c=>{const m=players.filter(p=>!p.dead).slice(0,c.sq.length);m.forEach((u,i)=>put(u,c.sq[i][0],c.sq[i][1]));
    if(c.carry){const a=m[0],d=m[c.sq.length-1];a.carry=d;d.carriedBy=a;d.downed=true;d.x=a.x;d.y=a.y;}   // (the first of them has a downed man over his shoulder)
    select(m.slice(0,c.n));cardGroup=m.slice(0,c.n);if(typeof breachT!=='undefined')breachT=0;setThreat(c.th);camTo(c.cam[0],c.cam[1],c.cam[2],c.cam[3],c.cam[4]);PL.viewOk=c.view?PL.viewTo(c):true;fadeNow();preview=null;mode=null;fireOrderAt=-1e9;if(typeof tutStop==='function')tutStop();};
  // orders that aren't a move are caught and named, so nothing but the case's own squad ever changes
  PL.icpt=null;PL.last=null;
  for(const f of['exitGo','orderUse','orderMan','orderClimb','tapPanel','orderFire','orderZip','civTap','orderBreach','orderTakedown','orderSilent'])if(typeof window[f]==='function'){const g=window[f];window[f]=function(){if(PL.live)return g.apply(this,arguments);PL.icpt=f;return true;};}
  {const g=window.commit;window.commit=function(as){if(PL.live)return g.apply(this,arguments);PL.last=as;};}
  PL.tap=(sx,sy)=>{preview=null;mode=null;fireOrderAt=-1e9;PL.icpt=null;PL.last=null;const s0=sel.slice();
    tap(sx,sy);const as=PL.last||(preview&&preview.as)||null,picked=sel.length!==s0.length||sel.some((u,i)=>u!==s0[i]);
    const r={g:as?as.map(a=>[+a.x.toFixed(1),+a.y.toFixed(1),a.cov?1:0,a.cp?1:0,a.u.id]):null,pv:preview?[+preview.x.toFixed(1),+preview.y.toFixed(1)]:null,res:picked?'picked':PL.icpt?'icpt:'+PL.icpt:as&&as.length?'move':players.some(u=>u.focusTank)?'icpt:barrel':'none'};
    if(picked){sel=s0;}preview=null;for(const u of players){u.path=[];u.focusTank=null;u.focus=null;u.lastOrder=-99;}return r;};
  /* the verdict */
  const nearThing=(g,not)=>{let b=null,bd=14.5;for(const o of solid()){if(o===not)continue;const d=rectDist(g[0],g[1],o);if(d<bd){bd=d;b=o;}}return b;};
  // every ghost against thing T on one of the sides in SS (a corner's tap: either side beside it)
  const judgeSide=(T,SS,a,g,n,onGround)=>{let best=null;
    for(const S of SS){const st=g.map(q=>{const p={x:q[0],y:q[1]},d=rectDist(p.x,p.y,T),hf=inHalf(T,S,p);
        if(hf&&d<=14.5)return'ok';if(hf&&d<=(n>4?40:27))return'row2';if(hf&&d<=(n>4?52:39))return'row3';if(d<=14.5)return'side';return nearThing(q,T)?'other':'away';});   // (row3: a third row straight behind, where the thing is too narrow for two rows to hold them)
      const worst=['other','side','away','row3','row2','ok'].find(k=>st.includes(k)),rank=['ok','row2','row3','away','side','other'].indexOf(worst);
      const aS=Array.isArray(a)?alongOf(T,S,{x:a[0],y:a[1]}):a;   // (a point: a top's or a corner's tap, whose place along depends on the side)
      const al=g.reduce((s,q)=>s+alongOf(T,S,{x:q[0],y:q[1]}),0)/g.length,L=sideLen(T,S),hr=(n-1)*6,ac=Math.min(Math.max(aS,0),L),exp=n===1?(onGround?aS:ac):L>=2*hr?Math.min(Math.max(ac,hr),L-hr):L/2;   // (one man on a ground tap: where the finger is, past the side's end too)
      const far=Math.max(...g.map(q=>rectDist(q[0],q[1],T)));
      const als=g.map(q=>alongOf(T,S,{x:q[0],y:q[1]})),gapTo=Math.max(0,Math.min(...als)-ac,ac-Math.max(...als));   // (how far along from the finger the row's nearest end is: 0 when the finger is within it)
      if(!best||rank<best.rank)best={v:worst,rank,S,aRaw:+Math.abs(al-aS).toFixed(1),aExp:+Math.abs(al-exp).toFixed(1),far:+far.toFixed(1),gapTo:+gapTo.toFixed(1),F:sidePt(T,S,ac,11)};}
    const F=best.F;delete best.F;
    if((best.v==='ok'||best.v==='row2'||best.v==='row3')&&(n===1?best.aExp>4:best.gapTo>8))best.v='off';   // (at the right side, but not where the finger was along it: one man 0.4 m off; a group whose row doesn't reach the finger's place by most of a man's width)
    if(n===1&&onGround&&Array.isArray(a)&&best.v!=='ok'){const P={x:a[0],y:a[1]},d=hyp(g[0][0]-P.x,g[0][1]-P.y);if(d<=nearFree(P)+2)return Object.assign(best,{v:'ok',far:+d.toFixed(1),nearP:1});}   // (one man, the ground tapped: that ground, or the smallest step off ground he can't stand on)
    if(best.v!=='ok'&&best.v!=='row2'&&best.v!=='row3'&&!canGo(F)){const j=judgeNear(F,T,g,n);return Object.assign(best,{v:j.v,far:j.far,dN:j.dN,blk:1});}   // (nobody can stand where the finger points, or get there: the nearest ground they can, as a blocked face is judged)
    return best;};
  // the finger's spot can't be stood on (something else stands there): the nearest ground that can, not off at a thing further away
  // on that ground's side of every wall, fence and bars (the nearest ground across a wall is not near: v135, the lab's rack aisle
  // walled in at both ends had its nearest ground through the wall beside it, and the game's, round the rack, judged 'other')
  const WALLK=new Set(['wall','owall','iwall','fwall','twall','liftwall','window','fence','gate','bars','drop','void','water','pit','srail']);
  const wallX=PL.wallX=(F,p)=>objs.some(o=>WALLK.has(o.kind)&&!o.disk&&!o.door&&segHitsRect(F.x,F.y,p.x,p.y,o,0)&&!inRect(F.x,F.y,o)&&!inRect(p.x,p.y,o));
  const nearFree=F=>{for(let r=0;r<=100;r+=1){const k=Math.max(1,Math.round(r*1.2));for(let i=0;i<k;i++){const a=i/k*Math.PI*2,p={x:F.x+Math.cos(a)*r,y:F.y+Math.sin(a)*r};if(canGo(p)&&!wallX(F,p))return r;}}return 100;};   // (out to 10 m: a rack along a whole wall leaves the nearest ground 7 m off)
  // how far apart they stand: ROW_LINE when their line runs toward the nearest threat (one behind another as they'll face), else ROW_GAP
  const lineSp=(g,P)=>{if(g.length<2)return 12;let th=threats().filter(Boolean);if(!th.length)th=[{x:P.x,y:P.y-200}];let ne=th[0];for(const t of th)if(hyp(t.x-P.x,t.y-P.y)<hyp(ne.x-P.x,ne.y-P.y))ne=t;
    let a=g[0],b=g[1],bd=0;for(const p of g)for(const q of g){const d=hyp(p[0]-q[0],p[1]-q[1]);if(d>bd){bd=d;a=p;b=q;}}const dx=b[0]-a[0],dy=b[1]-a[1],fx=ne.x-P.x,fy=ne.y-P.y;return Math.abs(dx*fx+dy*fy)>.71*(hyp(dx,dy)||1)*(hyp(fx,fy)||1)?15:12;};
  // the finger's place off a side, moved in toward the thing while it's in water, a wall, a fence or a drop: judged from in there,
  // that is no wall (v135-adversarial.js: a container's side backing onto the canal had it out in the water, and two of four men put
  // on the far bank passed). Not out of a rack or a crate: from inside one the floor beyond it is in sight, as for the game's tapOff.
  // Out past a thin barrier standing along the side that it's in (bars, a fence, a gate, a rail: longer along the side than deep),
  // when the ground there is on the map: nobody fits between it and the side, so the floor the side faces is past it (the lab's
  // cell bars, 5 off the observation room's north wall: from the 5-wide gap behind them the nearest ground was round their end)
  const THINK=new Set(['fence','gate','bars','srail']),onMap=q=>q.x>=10&&q.y>=TOP+10&&q.x<=EAST_X-10&&q.y<=H-10;
  const outOf=PL.outOf=(F,T)=>{const cx=clamp(F.x,T.x,T.x+T.w),cy=clamp(F.y,T.y,T.y+T.h),d=hyp(F.x-cx,F.y-cy)||1,ux=(cx-F.x)/d,uy=(cy-F.y)/d;
    const B=objs.find(o=>o!==T&&!o.disk&&!o.door&&THINK.has(o.kind)&&inRect(F.x,F.y,o));
    if(B&&(Math.abs(uy)>=Math.abs(ux)?B.w>=B.h:B.h>=B.w))for(let s=.5;s<60;s+=.5){const p={x:F.x-ux*s,y:F.y-uy*s};if(inRect(p.x,p.y,B))continue;const q={x:p.x-ux,y:p.y-uy};   // (walked away from the thing until out of it, and a unit on)
      if(onMap(q)&&!objs.some(o=>o!==T&&!o.disk&&!o.door&&WALLK.has(o.kind)&&inRect(q.x,q.y,o)))return q;break;}
    for(let s=0;s<d;s+=.5){const p={x:F.x+ux*s,y:F.y+uy*s};if(!objs.some(o=>o!==T&&!o.disk&&!o.door&&WALLK.has(o.kind)&&inRect(p.x,p.y,o)))return p;}return F;};
  const judgeNear=(F0,T,g,n)=>{const F=outOf(F0,T),dN=nearFree(F),far=Math.max(...g.map(q=>hyp(q[0]-F.x,q[1]-F.y))),lim=dN+(n-1)*lineSp(g,F)+8;
    if(g.some(q=>wallX(F,{x:q[0],y:q[1]})))return{v:'other',far:+far.toFixed(1),dN,cErr:0,wall:1};   // (the far side of a wall from the finger's place)
    return{v:far<=lim?'ok':g.some(q=>hyp(q[0]-F.x,q[1]-F.y)>lim&&nearThing(q,T))?'other':'away',far:+far.toFixed(1),dN,cErr:+Math.max(0,far-lim).toFixed(1)};};
  // a tap on open ground: the group's middle on the finger, nobody the other side of a wall from it or off at a thing
  const judgeGround=(P,g,n)=>{const cx=g.reduce((s,q)=>s+q[0],0)/g.length,cy=g.reduce((s,q)=>s+q[1],0)/g.length,hr=(Math.min(n,4)-1)*10;
    const st=g.map(q=>{const d=hyp(q[0]-P.x,q[1]-P.y);if(!los(P.x,P.y,q[0],q[1]))return'other';if(d>hr+14)return nearThing(q,null)?'other':'away';return'ok';});
    const cErr=hyp(cx-P.x,cy-P.y),worst=['other','away','ok'].find(k=>st.includes(k));
    return{v:worst==='ok'&&cErr>(n>4?14:10)+.1?'off':worst,cErr:+cErr.toFixed(1),far:+Math.max(...g.map(q=>hyp(q[0]-P.x,q[1]-P.y))).toFixed(1)};};   // (+.1: the ghosts come rounded to a tenth; a row slid 10 by a fence read 10.04)
  // which side a tap on a thing's top means (the rule being built: R1c): the side the selected men stand against; else a tall
  // thing's side whose edge is nearest the point hit; else the low cover's side away from the nearest threat
  // a side is one the tap may mean if somebody can stand against it in sight of the finger's place on it and on its side of
  // every wall (v135: the lab's long walls have a cabinet room on one side under the finger, sealed, and their side's only
  // ground in the next room along, through a wall, or along the wall past a cabinet that hides it: that side was expected,
  // and men put there would be the far side of a wall from the finger, or of the cabinet: the box behind)
  const seenX=(F,p)=>objs.some(o=>o.full&&!o.door&&segHitsRect(F.x,F.y,p.x,p.y,o,0)&&!inRect(F.x,F.y,o)&&!inRect(p.x,p.y,o));
  // and the place is a unit wide at least (the game steps along a side a unit at a time from the finger: a gap exactly a man's
  // width between two generators, at a whole unit along, is found by steps from 0 and never by steps from the finger), or the
  // whole side where it's shorter than that (a rail's end, a pillbox wall's: the game's one place there, its middle)
  const reach=(o,S,hit)=>{const L=sideLen(o,S),ins=Math.min(3,L/2),F=sidePt(o,S,Math.min(Math.max(alongOf(o,S,hit),0),L),11),f=[];for(let a=ins;a<=L-ins+.01;a+=.5)f.push([11,9.5,8.2].some(out=>{const p=sidePt(o,S,a,out);return canGo(p)&&!wallX(F,p)&&!seenX(F,p);}));
    if(f.length<3)return f.some(Boolean);let run=0;for(const x of f){if(x){if(++run>=3)return true;}else run=0;}return false;};
  PL.topSides=(T,hit)=>{let ok=SIDES.filter(S=>reach(T,S,hit));if(!ok.length)return{why:'none',S:[]};
    const at=SIDES.filter(S=>sel.every(u=>rectDist(u.x,u.y,T)<=16&&inHalf(T,S,u,0)));if(at.length===1&&ok.includes(at[0]))return{why:'men',S:at};
    if(sel.length>1&&ok.some(S=>sideLen(T,S)>=16))ok=ok.filter(S=>sideLen(T,S)>=16);   // (a group: a short end, no room for two side by side, only when it's all there is)
    if(tall(T)){const d=S=>S==='N'?hit.y-T.y:S==='S'?T.y+T.h-hit.y:S==='W'?hit.x-T.x:T.x+T.w-hit.x,m=Math.min(...ok.map(d));return{why:'edge',S:ok.filter(S=>d(S)<=m+3)};}
    const th=threats();let ne=th[0];const cx=T.x+T.w/2,cy=T.y+T.h/2;for(const t of th)if(hyp(t.x-cx,t.y-cy)<hyp(ne.x-cx,ne.y-cy))ne=t;
    const dl=hyp(ne.x-cx,ne.y-cy)||1,dot=S=>(NRM[S][0]*(ne.x-cx)+NRM[S][1]*(ne.y-cy))/dl,m=Math.min(...ok.map(dot));return{why:'shelter',S:ok.filter(S=>dot(S)<=m+.25)};};
  /* one case, tapped and judged */
  PL.run=c=>{PL.setup(c);const tg=tapTarget(c.sx,c.sy),ti=tg.obj?objs.indexOf(tg.obj):-1,mt=PL.manAt(c.sx,c.sy),r=PL.tap(c.sx,c.sy);
    const rec=Object.assign({},c,{res:r.res,g:r.g,pv:r.pv,tg:[+tg.x.toFixed(1),+tg.y.toFixed(1),ti,tg.obj&&thru(tg.obj)?1:0]});
    if(mt){rec.man=mt.open?'open':'at';   // (v136: the finger on one of the picked men, above)
      if(mt.open){rec.v=r.res==='picked'?'picked':'manopen';return rec;}   // (standing in the open: the tap picks just him)
      if(r.res!=='move'){rec.v=r.res==='picked'?'manpick':r.res;return rec;}   // (against a thing: it moves them. icpt: something drawn over him took the tap first, as in tap()'s order: the BREACH marker at a doorway)
      Object.assign(rec,judgeSide(objs[mt.ti],mt.S,mt.a,r.g,c.n,false));return rec;}
    if(r.res!=='move'){rec.v=r.res;return rec;}
    const I=c.it;let j;
    if(I.k==='side')j=judgeSide(objs[I.ti],I.S,I.a,r.g,c.n,c.cat==='ground6'||c.cat==='corner'||c.cat==='fade');
    else if(I.k==='ground')j=judgeGround({x:I.x,y:I.y},r.g,c.n);
    else if(I.k==='near')j=judgeNear({x:I.x,y:I.y},objs[I.ti],r.g,c.n);
    else if(I.k==='aisle'){const a=judgeSide(objs[I.ti],[I.S],I.a,r.g,c.n),b=judgeSide(objs[I.tj],[I.S2],I.a2,r.g,c.n);j=a.rank<=b.rank?a:b;   // (either wall of it will do)
      const A=objs[I.ti],B=objs[I.tj],both=r.g.every(q=>inHalf(A,I.S,{x:q[0],y:q[1]})&&inHalf(B,I.S2,{x:q[0],y:q[1]}));if(both&&(j.v==='away'||j.v==='row2'||j.v==='row3'))j=Object.assign({},j,{v:'ok'});
      if(both&&j.v!=='ok'&&Math.min(rectDist(tg.x,tg.y,A),rectDist(tg.x,tg.y,B))>16){const o=judgeGround({x:tg.x,y:tg.y},r.g,c.n);if(o.v==='ok')j=Object.assign({},j,{v:'ok',open:1});}}   // (the finger further than 1.6 m from both: a row on the finger, as on open ground)
    Object.assign(rec,j);return rec;};
  /* the cases of one thing */
  const TH=[null,'N','E','S','W'];
  const mkThreat=(d,P)=>d?[Math.min(Math.max(P.x+NRM[d][0]*220,VB.x0+20),VB.x1-20),Math.min(Math.max(P.y+NRM[d][1]*220,VB.z0+20),VB.z1-20)]:null;
  const homeSq=()=>PL.home.map(q=>q.slice());
  // a squad for a case: n picked men, far off or in a row against side S2 of T; the rest stay where they came ashore
  const squad=(T,P,n,mode,S2)=>{const sq=homeSq();let r=null;
    if(mode==='far'){if(PL.home.slice(0,n).every(q=>hyp(q[0]-P.x,q[1]-P.y)>130)&&findPath(sq[0][0],sq[0][1],P.x,P.y))return sq;r=farFrom(P,n);}
    else{const fr=freeAt(T,S2);if(!fr.length)return null;for(const a of shuf(fr)){r=rowAt(T,S2,n,a);if(r)break;}if(r&&!findPath(r[0][0],r[0][1],P.x,P.y))r=null;}
    if(!r)return null;r.forEach((q,i)=>{sq[i]=q;});
    for(let i=n;i<4;i++)if(r.some(q=>hyp(q[0]-sq[i][0],q[1]-sq[i][1])<40)){const f=farFrom(P,4);if(f)sq[i]=f[i];}   // (nobody unpicked in the way)
    return sq;};
  // try cameras until the eye sees what the case means under the pixel; then run it. (A case's points are kept to a thousandth:
  // at a tenth the finger's place on a top could land on the face of a wall meeting it where the game's was a fiftieth off it)
  // the cameras a case is tried from: the map view's six turns, each at a zoom and a centre near Q; or, in a draft view, the men
  // facing Q and a little to either side of it (the view is behind them, the way the lead faces)
  function*cams(base,Q,off){
    if(PL.VIEW){const n=Math.min(base.n||1,base.sq.length),m={x:0,y:0};base.sq.slice(0,n).forEach(q=>{m.x+=q[0]/n;m.y+=q[1]/n;});const a0=Math.atan2(Q.y-m.y,Q.x-m.x);
      for(const da of shuf([0,.3,-.3,.6,-.6]))yield Object.assign({},base,{view:PL.VIEW,va:+(a0+da).toFixed(3),cam:[+Q.x.toFixed(1),+Q.y.toFixed(1),CAMV_P[PL.VIEW].zoom,+da.toFixed(1)]});return;}
    for(const yw of shuf(YAWS)){const zm=pick(ZOOMS),cx=Q.x+(rnd()-.5)*2*off,cz=Q.y+(rnd()-.5)*2*off;yield Object.assign({},base,{cam:[+cx.toFixed(1),+cz.toFixed(1),zm,yw]});}}
  const shoot=(base,Q,h,want,off=30)=>{   // Q: the point tapped (x,y on the map, h up); want(cast): is that what's seen there?
    for(const c of cams(base,Q,off)){
      PL.setup(c);if(!PL.viewOk)return null;toSBack=false;let[sx,sy]=toS(Q.x,Q.y,h);if(toSBack)continue;sx=Math.round(sx);sy=Math.round(sy);if(sx<12||sy<12||sx>cw-12||sy>ch-12)continue;
      const k=PL.cast(sx,sy);if(!want(k))continue;c.sx=sx;c.sy=sy;c.seen=k.through.length;
      if(k.o&&c.it.k==='side'&&c.it.ti===objs.indexOf(k.o)&&typeof c.it.a==='number')c.it=Object.assign({},c.it,{a:+alongOf(k.o,c.it.S[0],k).toFixed(3)});
      if(k.o&&c.it.k==='near'&&c.it.ti===objs.indexOf(k.o)&&c.S){const P=sidePt(k.o,c.S,alongOf(k.o,c.S,k),11);c.it=Object.assign({},c.it,{x:+P.x.toFixed(3),y:+P.y.toFixed(3)});}   // (how far along the face the pixel really is: seen edge-on, a pixel is most of a metre of it)
      return PL.run(c);}
    return null;};
  const covAt=p=>isCovered(p,threats())?1:0;
  PL.thing=(ti,rep,mapKey,pageKey)=>{const T=objs[ti],out=[],H=objHeight(T),skip={};const no=k=>{skip[k]=(skip[k]||0)+1;};
    const base=(cat,n,sq,th,it,x)=>Object.assign({map:mapKey,page:pageKey,cat,ti,kind:T.kind,H,n,sq,th,it},x||{});
    const cfg=(P,same)=>{const n=pick([1,2,4]),S2=pick(SIDES),mode=pick(['far','far','at','at','at']),sq=squad(T,P,n,mode==='at'&&same?'at':mode,mode==='at'&&same?same:S2);return sq?{n,sq,th:mkThreat(pick(TH),P),mode:mode==='far'?'far':'at'}:null;};
    const push=(r,k)=>{if(r)out.push(r);else no(k);};
    for(let si=0;si<4;si++){const S=SIDES[si],L=sideLen(T,S),fr=freeAt(T,S);if(!fr.length){no('noground');continue;}
      for(let rp=0;rp<rep;rp++){
        // on the side face, at 25/50/75 % along, low and high on it
        for(const f of[.25,.5,.75])for(const hk of[.25,.75]){PL.seed(ti*7919+si*613+Math.round(f*100)*31+Math.round(hk*100)*7+rp*104729+11);
          const a=L*f,P=sidePt(T,S,a,11),c=cfg(P,rnd()<.5?S:null);if(!c){no('nosquad');continue;}
          setThreat(c.th);const blk=!isFree(P.x,P.y,8),b=base(blk?'blocked':'face',c.n,c.sq,c.th,blk?{k:'near',ti,x:+P.x.toFixed(3),y:+P.y.toFixed(3)}:{k:'side',ti,S:[S],a:+a.toFixed(3)},{S,sqm:c.mode,cov:0,f});
          const r=shoot(b,sidePt(T,S,a,0),H*hk,k=>k.o===T&&k.face===S);if(r){setThreat(c.th);r.cov=covAt(P);}push(r,'unseen');}
        // on the ground 6 units out from it
        for(const f of[.25,.5,.75]){PL.seed(ti*7919+si*613+Math.round(f*100)*31+rp*104729+23);
          const a=L*f,P=sidePt(T,S,a,6);if(solid().some(o=>o!==T&&rectDist(P.x,P.y,o)<12)){no('crowded');continue;}
          const c=cfg(sidePt(T,S,a,11),rnd()<.5?S:null);if(!c){no('nosquad');continue;}
          const b=base('ground6',c.n,c.sq,c.th,{k:'side',ti,S:[S],a:+a.toFixed(3)},{S,sqm:c.mode,f});
          push(shoot(b,P,0,k=>!k.o&&hyp(k.x-P.x,k.y-P.y)<1.5),'unseen');}
        // ground beside the men, seen through the thing they stand behind
        if(tall(T)&&T.meshes)for(let q=0;q<3;q++){PL.seed(ti*7919+si*613+q*37+rp*104729+41);
          const n=pick([1,2,4]),a0=pick(fr),row=rowAt(T,S,n,a0);if(!row){no('norow');continue;}
          const sq=homeSq();row.forEach((p,i)=>{sq[i]=p;});
          const a=a0+(rnd()<.5?-1:1)*((n-1)*6+12+rnd()*18),o6=4+rnd()*9;if(a<2||a>L-2){no('offside');continue;}
          const P=sidePt(T,S,a,o6);if(solid().some(o=>o!==T&&rectDist(P.x,P.y,o)<o6+2)){no('crowded');continue;}
          const b=base('fade',n,sq,mkThreat(pick(TH),P),{k:'side',ti,S:[S],a:+a.toFixed(3)},{S,sqm:'behind'});
          push(shoot(b,P,0,k=>!k.o&&hyp(k.x-P.x,k.y-P.y)<1.5&&k.through.includes(T),20),'unseen');}
      }
    }
    for(let rp=0;rp<rep;rp++){
      // on its top, a 3 by 3 grid
      for(const fx of[.2,.5,.8])for(const fy of[.2,.5,.8]){PL.seed(ti*7919+Math.round(fx*10)*53+Math.round(fy*10)*17+rp*104729+59);
        const Q={x:T.x+T.w*fx,y:T.y+T.h*fy},c=cfg(Q,pick(SIDES));if(!c){no('nosquad');continue;}
        const b=base('top',c.n,c.sq,c.th,null,{sqm:c.mode});
        for(const cc of cams(b,Q,30)){
          PL.setup(cc);if(!PL.viewOk)break;toSBack=false;let[sx,sy]=toS(Q.x,Q.y,H);if(toSBack)continue;sx=Math.round(sx);sy=Math.round(sy);if(sx<12||sy<12||sx>cw-12||sy>ch-12)continue;
          const k=PL.cast(sx,sy);if(k.o!==T||k.face!=='T')continue;const ts=PL.topSides(T,k);if(!ts.S.length)break;
          cc.sx=sx;cc.sy=sy;cc.it={k:'side',ti,S:ts.S,a:[+k.x.toFixed(3),+k.y.toFixed(3)]};cc.why=ts.why;out.push(PL.run(cc));break;}}
      // at a corner: the ground 6 out from it, diagonally
      for(let ci=0;ci<4;ci++){PL.seed(ti*7919+ci*71+rp*104729+83);const ex=ci&1,ey=ci>>1,P={x:T.x+(ex?T.w+4.2:-4.2),y:T.y+(ey?T.h+4.2:-4.2)},SS=[ex?'E':'W',ey?'S':'N'].filter(S=>freeAt(T,S).length||sideLive(T,S));
        if(!SS.length){no('noground');continue;}if(solid().some(o=>o!==T&&rectDist(P.x,P.y,o)<12)){no('crowded');continue;}
        const c=cfg({x:T.x+(ex?T.w+11:-11),y:T.y+(ey?T.h+11:-11)},null);if(!c){no('nosquad');continue;}
        const b=base('corner',c.n,c.sq,c.th,{k:'side',ti,S:SS,a:[+P.x.toFixed(3),+P.y.toFixed(3)]},{sqm:c.mode});
        push(shoot(b,P,0,k=>!k.o&&hyp(k.x-P.x,k.y-P.y)<1.5),'unseen');}
    }
    return{out,skip};};
  // the same tap twice, and the finger moved 3 px each way: the same ghosts; a little along the same thing, never a jump.
  // A jump: the group's middle moved more than 1.2 m further than the finger's point did. Not counted as one (flip): a tap on a
  // top or on the ground that 3 px carried over the line where it starts to mean the next side (the middle of a wall's top,
  // the diagonal off a corner, half way between two things): there has to be such a line, and the group goes to the other side.
  // Nor a blocked face where both are the nearest ground to their own finger (past the middle of the crate in the way, its other end),
  // nor one man's tap on ground nobody can stand on where both are (v136: Hollis Station's strip half a metre wide between the control
  // building's east wall and the fence, a man stands in it only where the nav grid reaches it, north or south of the finger)
  const whereAt=(g,c)=>{if(!c.it||c.it.k==='ground'||c.it.k==='near')return'g';let best='-',bn=0;
    for(const ti of[c.it.ti,c.it.tj].filter(x=>x!=null)){const T=objs[ti];for(const S of SIDES){const at=g.filter(q=>inHalf(T,S,{x:q[0],y:q[1]})&&rectDist(q[0],q[1],T)<=27),k=at.length*1000-at.reduce((s,q)=>s+rectDist(q[0],q[1],T),0)/(at.length||1);if(at.length&&k>bn){bn=k;best=ti+S;}}}return best;};   // (which thing and side the ghosts stand at: the most of them, and between two that near, the nearer)
  PL.stab=c=>{const a=PL.run(c),b=PL.run(c);if(a.res!=='move')return null;const mid=g=>[g.reduce((s,q)=>s+q[0],0)/g.length,g.reduce((s,q)=>s+q[1],0)/g.length];
    const same=JSON.stringify(a.g)===JSON.stringify(b.g),k0=PL.cast(c.sx,c.sy),m0=mid(a.g),how=[],w0=whereAt(a.g,c);let jump=0,mv=0,tried=0,flip=0;
    const manOf=(x,y)=>{const m=PL.manAt(x,y);return m&&!m.open?m.id:null;};PL.setup(c);const man0=manOf(c.sx,c.sy);   // (v136: a tap on one of the men at the thing means where he stands)
    const T0=c.it&&c.it.k==='side'?objs[c.it.ti]:null,near=p=>rectDist(p.x,p.y,T0)<=(typeof TAP_NEAR==='number'?TAP_NEAR:16)+.01;   // (the ground beside a thing, where a group's tap goes against it: out of that, open ground. In a low draft view 3 px is 14-17 of ground, across the edge of it from a container's corner. Version 173 has no TAP_NEAR: the same 16 there)
    for(const[dx,dy]of[[3,0],[-3,0],[0,3],[0,-3]]){PL.setup(c);const k=PL.cast(c.sx+dx,c.sy+dy);if(k.o!==k0.o||k.face!==k0.face||manOf(c.sx+dx,c.sy+dy)!==man0)continue;   // (the finger crossed onto something else, or onto or off one of the men at it, or onto another of them: another matter)
      const it=c.it&&c.it.k==='near'&&k.o&&c.it.ti===objs.indexOf(k.o)&&c.S?(P=>Object.assign({},c.it,{x:+P.x.toFixed(3),y:+P.y.toFixed(3)}))(sidePt(k.o,c.S,alongOf(k.o,c.S,k),11)):c.it;   // (a blocked side: judged from the moved finger's own place on it, as shoot does the first. From the first one's, a man who slid along the control room's wall past a desk from the moved finger was read as at another thing)
      const w=hyp(k.x-k0.x,k.y-k0.y),r=PL.run(Object.assign({},c,{sx:c.sx+dx,sy:c.sy+dy,it}));if(r.res!=='move')continue;tried++;const m=mid(r.g),d=hyp(m[0]-m0[0],m[1]-m0[1]);if(d>w+12&&((c.cat!=='face'&&c.cat!=='blocked'&&c.cat!=='others'&&whereAt(r.g,c)!==w0)||(c.cat==='blocked'&&a.v==='ok'&&r.v==='ok')||(c.n===1&&a.v==='ok'&&r.v==='ok'&&!isFree(k0.x,k0.y,8)&&!isFree(k.x,k.y,8))||(T0&&!k0.o&&c.n>1&&near(k0)!==near(k)))){flip++;continue;}mv=Math.max(mv,d-w);if(d>w+12){jump++;how.push({d:[dx,dy],w:+w.toFixed(1),moved:+d.toFixed(1),g0:a.g.map(q=>[q[0],q[1]]),g1:r.g.map(q=>[q[0],q[1]]),k0:[+k0.x.toFixed(1),+k0.y.toFixed(1),k0.face],k1:[+k.x.toFixed(1),+k.y.toFixed(1),k.face]});}}
    return{same,jump,flip,tried,mv:+mv.toFixed(1),how};};
  // the others of the squad, not picked, stand where the finger points: the row shifts along the side, it doesn't land on them or leave the thing
  PL.others=(ti,rep,mapKey,pageKey)=>{const T=objs[ti],out=[],H=objHeight(T);
    for(let si=0;si<4;si++){const S=SIDES[si],L=sideLen(T,S),fr=freeAt(T,S);if(L<60||fr.length<6)continue;
      for(let rp=0;rp<rep;rp++){PL.seed(ti*7919+si*613+rp*104729+151);const a0=pick(fr),row=rowAt(T,S,2,a0);if(!row)continue;
        const a=a0+(rnd()<.5?-1:1)*(14+rnd()*10),P=sidePt(T,S,a,11);if(a<4||a>L-4)continue;const far=farFrom(P,2);if(!far)continue;const sq=[far[0],far[1],row[0],row[1]];   // (Bravo against the side, Alpha picked and far off, the finger a step along from Bravo: a row centred on it would stand on them)
        const b={map:mapKey,page:pageKey,cat:'others',ti,kind:T.kind,H,n:2,sq,th:mkThreat(pick(TH),P),S,sqm:'far',it:{k:'side',ti,S:[S],a:+a.toFixed(3)},held:row};
        const r=shoot(b,sidePt(T,S,a,rnd()<.5?0:6),0,k=>(k.o===T&&k.face===S)||(!k.o&&rectDist(k.x,k.y,T)<8));
        if(r){if(r.g){r.clash=+Math.min(...r.g.map(q=>Math.min(...row.map(h=>hyp(q[0]-h[0],q[1]-h[1]))))).toFixed(1);if(r.v==='off'&&r.aRaw<=40)r.v='ok';if(r.clash<9)r.v='clash';}out.push(r);}}}
    return out;};
  // five to eight men (the freed men joined), and a man with another over his shoulder: at a long side, and on open ground
  PL.big=(rep,mapKey,pageKey)=>{const out=[],n0=players.length,all=objs.filter(o=>!o.door);
    for(const[id,team]of[['A3','A'],['A4','A'],['B3','B'],['B4','B']]){const u=mk('P',team,id,'Man '+id,PL.home[0][0],PL.home[0][1],0);Object.assign(u,{weapon:'m4s',joined:true,kitted:true,level:1});players.push(u);}
    const block=(P,k)=>{if(!anchors)farFrom(P,1);for(const a of shuf(anchors.filter(q=>{const d=hyp(q.x-P.x,q.y-P.y);return d>130&&d<320;})).slice(0,12)){const r=[];for(let j=0;j<2;j++)for(let i=0;i<4;i++)r.push([a.x+i*20,a.y+j*20]);if(r.every(q=>isFree(q[0],q[1],8))&&findPath(a.x,a.y,P.x,P.y))return r;}return null;};
    const T=PL.things().map(i=>objs[i]);let k=0;
    for(const o of T)for(const S of SIDES){const L=sideLen(o,S),fr=freeAt(o,S);if(L<34||fr.length<12)continue;if(++k%3)continue;
      for(let rp=0;rp<rep;rp++){PL.seed(k*4099+rp*104729+171);const n=pick([5,6,8]),a=pick(fr),P=sidePt(o,S,a,11),sq=block(P,n);if(!sq)continue;
        const b={map:mapKey,page:pageKey,cat:'big',ti:objs.indexOf(o),kind:o.kind,H:objHeight(o),n,sq,th:mkThreat(pick(TH),P),S,sqm:'far',it:{k:'side',ti:objs.indexOf(o),S:[S],a:+a.toFixed(3)}};
        const r=shoot(b,sidePt(o,S,a,0),objHeight(o)*.5,q=>q.o===o&&q.face===S);if(r)out.push(r);}}
    for(let i=0,tries=0;i<20*rep&&tries<600;tries++){PL.seed(tries*2221+191);const P={x:VB.x0+30+rnd()*(VB.x1-VB.x0-60),y:VB.z0+30+rnd()*(VB.z1-VB.z0-60)};if(!isFree(P.x,P.y,8)||all.some(o=>rectDist(P.x,P.y,o)<60))continue;
      const n=pick([5,6,8]),sq=block(P,n);if(!sq)continue;const b={map:mapKey,page:pageKey,cat:'big-open',ti:-1,kind:'ground',H:0,n,sq,th:mkThreat(pick(TH),P),sqm:'far',it:{k:'ground',x:+P.x.toFixed(1),y:+P.y.toFixed(1)}};
      const r=shoot(b,P,0,q=>!q.o&&hyp(q.x-P.x,q.y-P.y)<1.5);if(r){out.push(r);i++;}}
    for(const u of players.splice(n0)){const i=units.indexOf(u);if(i>=0)units.splice(i,1);}
    // a carrier: A1 with B2 over his shoulder, alone or with A2
    k=0;for(const o of T)for(const S of SIDES){const L=sideLen(o,S),fr=freeAt(o,S);if(fr.length<3)continue;if(++k%4)continue;
      for(let rp=0;rp<rep;rp++){PL.seed(k*4099+rp*104729+211);const n=pick([1,2]),a=pick(fr),P=sidePt(o,S,a,11),far=farFrom(P,2);if(!far)continue;const sq=homeSq();sq[0]=far[0];sq[1]=far[1];
        const b={map:mapKey,page:pageKey,cat:'carry',ti:objs.indexOf(o),kind:o.kind,H:objHeight(o),n,sq,carry:1,th:mkThreat(pick(TH),P),S,sqm:'far',it:{k:'side',ti:objs.indexOf(o),S:[S],a:+a.toFixed(3)}};
        const r=shoot(b,sidePt(o,S,a,0),objHeight(o)*.5,q=>q.o===o&&q.face===S);if(r)out.push(r);}}
    return out;};
  // between two things that face each other across 2 to 5 m: the ground half way
  PL.aisles=(rep,mapKey,pageKey)=>{const out=[],S=solid().filter(o=>!SKIP.has(o.kind)&&!o.door),pairs=[];
    for(const A of S)for(const B of S){if(A===B)continue;
      {const gap=B.y-(A.y+A.h),x0=Math.max(A.x,B.x),x1=Math.min(A.x+A.w,B.x+B.w);if(gap>=18&&gap<=50&&x1-x0>=20)pairs.push({A,B,SA:'S',SB:'N',gap,lo:x0,hi:x1,h:1});}
      {const gap=B.x-(A.x+A.w),y0=Math.max(A.y,B.y),y1=Math.min(A.y+A.h,B.y+B.h);if(gap>=18&&gap<=50&&y1-y0>=20)pairs.push({A,B,SA:'E',SB:'W',gap,lo:y0,hi:y1,h:0});}}
    pairs.forEach((p,pi)=>{for(let rp=0;rp<rep*3;rp++){PL.seed(pi*3571+rp*104729+97);
      const t=p.lo+(p.hi-p.lo)*(.2+rnd()*.6),P=p.h?{x:t,y:p.A.y+p.A.h+p.gap/2}:{x:p.A.x+p.A.w+p.gap/2,y:t};if(!isFree(P.x,P.y,8))continue;
      if(S.some(o=>o!==p.A&&o!==p.B&&rectDist(P.x,P.y,o)<p.gap/2+2))continue;
      const n=pick([1,2,4]),mode=pick(['far','at']);let sq=homeSq(),r=null;
      if(mode==='at'){const fr=freeAt(p.A,p.SA);for(const a of shuf(fr)){r=rowAt(p.A,p.SA,n,a);if(r)break;}}
      if(!r){if(!(PL.home.slice(0,n).every(q=>hyp(q[0]-P.x,q[1]-P.y)>130)&&findPath(sq[0][0],sq[0][1],P.x,P.y)))r=farFrom(P,n);else r=sq.slice(0,n);}
      if(!r||!findPath(r[0][0],r[0][1],P.x,P.y))continue;r.forEach((q,i)=>{sq[i]=q;});
      const ti=objs.indexOf(p.A),tj=objs.indexOf(p.B);
      const b={map:mapKey,page:pageKey,cat:'aisle',ti,kind:p.A.kind+'|'+p.B.kind,H:objHeight(p.A),n,sq,th:mkThreat(pick(TH),P),gap:p.gap,sqm:mode,
        it:{k:'aisle',ti,tj,S:p.SA,S2:p.SB,a:+alongOf(p.A,p.SA,P).toFixed(3),a2:+alongOf(p.B,p.SB,P).toFixed(3)}};
      const res=shoot(b,P,0,k=>!k.o&&hyp(k.x-P.x,k.y-P.y)<1.5);if(res)out.push(res);}});
    return out;};
  // open ground, 4 m or more from anything
  PL.open=(count,mapKey,pageKey)=>{const out=[],all=objs.filter(o=>!o.door);
    for(let i=0,tries=0;out.length<count&&tries<count*30;tries++){PL.seed(tries*2221+131);
      const P={x:VB.x0+30+rnd()*(VB.x1-VB.x0-60),y:VB.z0+30+rnd()*(VB.z1-VB.z0-60)};if(!isFree(P.x,P.y,8)||all.some(o=>rectDist(P.x,P.y,o)<40))continue;
      const n=pick([1,2,4]);let sq=homeSq();if(!(PL.home.slice(0,n).every(q=>hyp(q[0]-P.x,q[1]-P.y)>60)&&findPath(sq[0][0],sq[0][1],P.x,P.y))){const r=farFrom(P,n);if(!r)continue;r.forEach((q,k)=>{sq[k]=q;});}
      const b={map:mapKey,page:pageKey,cat:'open',ti:-1,kind:'ground',H:0,n,sq,th:mkThreat(pick(TH),P),sqm:'far',it:{k:'ground',x:+P.x.toFixed(1),y:+P.y.toFixed(1)}};
      const r=shoot(b,P,0,k=>!k.o&&hyp(k.x-P.x,k.y-P.y)<1.5);if(r)out.push(r);}
    return out;};
  // for v135-adversarial.js: the judge and what it's made of
  Object.assign(PL,{judge:{side:judgeSide,ground:judgeGround,near:judgeNear},reach,SKIP,homeSq,mkThreat,TH,alongOf,inHalf,sideLen,tall,solid,nearThing,pick,rnd,shuf,fadeNow});
}

/* ---------- a map, ready to tap: the page reloaded with Kilo Relay's and Hollis Station's work done, the level started, the squad
   ashore with the tutorial off and nobody alerted, then PL (also from the other v135 tests: v135-arrive.js, v135-taps.js) ---------- */
async function boot(page,lv){const ev=(f,a)=>page.evaluate(f,a);
  await ev(()=>{localStorage.setItem('warehouseYard.ops.v1',JSON.stringify({comms:true,power:true}));location.reload();});await page.waitForTimeout(1500);
  await ev(()=>{window.requestAnimationFrame=()=>0;Math.random=(x=>()=>(x=(x*16807)%2147483647)/2147483647)(41);});
  await ev(lv=>{if(lv==='l1')startLevel1(true);else if(lv==='l2')startLevel2(true);else startLevel3();},lv);await page.waitForTimeout(300);
  const r=await ev(()=>{let n=0;while(noOrders()&&n<1800){update(1/30);n++;}if(typeof tutStop==='function')tutStop();for(let i=0;i<60;i++)update(1/30);camPan=null;const nt=$('#notice');if(nt)nt.hidden=true;
    for(const e of enemies){e.seen=false;e.vis=false;e.last=null;e.alerted=false;}return{map:MAPID,busy:noOrders(),n:players.length};});
  await ev(LIB);await ev(()=>{PL.home=players.slice(0,4).map(p=>[+p.x.toFixed(1),+p.y.toFixed(1)]);});return r;}

/* ---------- the table ---------- */
const pct=(a,p)=>{if(!a.length)return 0;const s=a.slice().sort((x,y)=>x-y);return s[Math.min(s.length-1,Math.floor(p*s.length))];};
function table(recs,key,title){
  const rows=new Map();for(const r of recs){const k=key(r);if(k==null)continue;if(!rows.has(k))rows.set(k,[]);rows.get(k).push(r);}
  const L=[title,'  '+'group'.padEnd(26)+'cases  picked  none  icpt | moved  OTHER-THING  WRONG-SIDE  away  off clash  row3  row2    ok | along p50  p95   max'];
  for(const[k,a]of[...rows].sort((x,y)=>String(x[0]).localeCompare(String(y[0])))){const c=v=>a.filter(r=>r.v===v).length,mv=a.filter(r=>r.res==='move'),al=mv.filter(r=>r.aExp!=null&&(r.v==='ok'||r.v==='row2'||r.v==='row3')).map(r=>r.aExp),ce=mv.filter(r=>r.cErr!=null).map(r=>r.cErr),e=al.length?al:ce;
    L.push('  '+String(k).padEnd(26)+String(a.length).padStart(5)+String(c('picked')).padStart(8)+String(c('none')).padStart(6)+String(a.filter(r=>/^icpt/.test(r.v)).length).padStart(6)+' |'+String(mv.length).padStart(6)+String(c('other')).padStart(13)+String(c('side')).padStart(12)+String(c('away')).padStart(6)+String(c('off')).padStart(5)+String(c('clash')).padStart(6)+String(c('row3')).padStart(6)+String(c('row2')).padStart(6)+String(c('ok')).padStart(6)+' |'+pct(e,.5).toFixed(1).padStart(10)+pct(e,.95).toFixed(1).padStart(6)+pct(e,1).toFixed(1).padStart(6));}
  return L.join('\n');}

module.exports={LIB,boot,SIZE,table};
if(require.main===module)(async()=>{
const srv=await serve(ROOT,PORT);const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
try{
const all=[],skips={},errs=[],stab=[],ptr=[];const t0=Date.now();
if(PICS){   // the pictures of a list of cases
  const list=JSON.parse(fs.readFileSync(PICS,'utf8'));let cur=null,page=null,errors=null;
  for(const c of list){const key=c.page+'|'+c.map;
    if(key!==cur){if(page)await page.context().close();({page,errors}=await open(b,`http://localhost:${PORT}/warehouse-yard.html?gfx=1`,SIZE[c.page]));await boot(page,c.map);cur=key;}
    const r=await page.evaluate(c=>{PL.setup(c);for(let i=0;i<40;i++){seeT=0;seeThrough(.1);}   // (the fade as the player has it: settled)
      preview=null;mode=null;fireOrderAt=-1e9;tap(c.sx,c.sy);if(!preview&&PL.last)preview={x:PL.last[0].x,y:PL.last[0].y,as:PL.last};   // (one man goes at once: his spot shown the way a group's is)
      syncUnits(simT);updateCamera();render(1/30,performance.now()/1000);drawOverlay(performance.now()/1000);hud();
      const q=ov.getBoundingClientRect();return{l:q.left,t:q.top,g:preview&&preview.as.map(a=>[Math.round(a.x),Math.round(a.y)])};},c);
    await page.waitForTimeout(500);
    await page.evaluate(c=>{render(1/30,performance.now()/1000);drawOverlay(performance.now()/1000);
      ox.save();ox.setTransform(1,0,0,1,0,0);const k=ov.width/cw;ox.scale(k,k);ox.beginPath();ox.arc(c.sx,c.sy,13,0,7);ox.lineWidth=3.5;ox.strokeStyle='#ffe14a';ox.stroke();ox.beginPath();ox.arc(c.sx,c.sy,2.5,0,7);ox.fillStyle='#ffe14a';ox.fill();ox.restore();},c);
    await page.waitForTimeout(150);await page.screenshot({path:path.join(OUT,c.name+'.png')});console.log('pic',c.name,JSON.stringify(r.g));}
  console.log('PICS DONE');return;}
if(DBG){   // a list of cases again, one by one
  const list=JSON.parse(fs.readFileSync(DBG,'utf8'));let cur=null,page=null;
  for(const c of list){const key=c.page+'|'+c.map;if(key!==cur){if(page)await page.context().close();({page}=await open(b,`http://localhost:${PORT}/warehouse-yard.html?gfx=0`,SIZE[c.page]));await boot(page,c.map);cur=key;}
    const r=await page.evaluate(([c,ex])=>{const base={};for(const k of['map','page','cat','ti','kind','H','n','sq','th','it','S','sqm','cam','sx','sy','carry','held','why'])if(c[k]!==undefined)base[k]=c[k];const r=PL.run(base);let x;if(ex){PL.setup(base);try{x=eval(ex);}catch(e){x='ERR '+e.message;}}return{v:r.v,res:r.res,g:r.g,pv:r.pv,tg:r.tg,aRaw:r.aRaw,aExp:r.aExp,far:r.far,x};},[c,process.env.EXPR||'']);
    console.log(JSON.stringify({cat:c.cat,ti:c.ti,kind:c.kind,n:c.n,was:c.v,wasG:c.g&&c.g.map(q=>[q[0],q[1]]),now:r}));}
  return;}
let lastPage=null;
for(const vw of VIEWS)for(const pg of PAGES){
  const {page,errors}=await open(b,`http://localhost:${PORT}/warehouse-yard.html?gfx=0`,SIZE[pg]);const ev=(f,a)=>page.evaluate(f,a);lastPage=page;
  for(const lv of MAPS){
    const r=await boot(page,lv);if(r.busy){ok(false,'ashore in '+lv,r);continue;}
    if(vw){const w=await ev(vw=>{let n=0;while(typeof heli!=='undefined'&&heli&&n<900){update(1/30);n++;}PL.VIEW=vw;return{heli:typeof heli!=='undefined'&&!!heli,why:camvWhy()};},vw);   // (Kilo Relay: the view waits for the helicopter to be gone)
      ok(!w.heli,'the '+vw+' view can come on in '+lv,w);}
    const things=await ev(()=>PL.things());let n0=all.length;
    for(const ti of things){const q=await ev(([ti,rep,lv,pg])=>PL.thing(ti,rep,lv,pg),[ti,REP,lv,pg]);all.push(...q.out);for(const k in q.skip)skips[k]=(skips[k]||0)+q.skip[k];}
    if(!vw){for(const ti of things)all.push(...await ev(([ti,rep,lv,pg])=>PL.others(ti,rep,lv,pg),[ti,REP,lv,pg]));
      all.push(...await ev(([rep,lv,pg])=>PL.aisles(rep,lv,pg),[REP,lv,pg]));
      all.push(...await ev(([rep,lv,pg])=>PL.big(rep,lv,pg),[REP,lv,pg]));}
    all.push(...await ev(([n,lv,pg])=>PL.open(n,lv,pg),[60*REP,lv,pg]));
    // the same tap again, and 3 px to each side of it (every seventh case that moved)
    {const pickd=all.slice(n0).filter(r=>r.res==='move').filter((r,i)=>i%7===0);for(let i=0;i<pickd.length;i+=40){const q=await ev(cs=>cs.map(c=>PL.stab(c)),pickd.slice(i,i+40));q.forEach((x,k)=>{if(x)stab.push(Object.assign({map:lv,page:pg,cat:pickd[i+k].cat,c:pickd[i+k]},x));});}}
    // a dozen of them through the real thing: a finger down and up on the canvas, not a call of tap()
    {const cs=all.slice(n0).filter(r=>r.res==='move'&&r.cat!=='others').filter((r,i,a)=>i%Math.max(1,Math.floor(a.length/14))===3).slice(0,12/MAPS.length+1);
      for(const c of cs){const at=await ev(c=>{const w=PL.run(c);PL.setup(c);PL.last=null;const q=ov.getBoundingClientRect(),x=q.left+c.sx,y=q.top+c.sy,e=document.elementFromPoint(x,y);return{x,y,on:e===ov,want:w.g};},c);if(!at.on)continue;   // (want: tap() on the same set-up just before, not the run's: in a draft view the run's picture can't always be had again)
        await page.mouse.click(at.x,at.y);await page.waitForTimeout(40);
        const g=await ev(()=>{const as=PL.last||(preview&&preview.as)||null,g=as?as.map(a=>[+a.x.toFixed(1),+a.y.toFixed(1),a.cov?1:0,a.cp?1:0,a.u.id]):null;preview=null;for(const u of players){u.path=[];u.lastOrder=-99;}return g;});
        ptr.push({map:lv,page:pg,cat:c.cat,n:c.n,same:JSON.stringify(g)===JSON.stringify(at.want),g,want:at.want,run:JSON.stringify(at.want)===JSON.stringify(c.g)});}}
    console.log(`# ${vw?vw+' ':''}${pg} ${lv}: ${things.length} things, ${all.length-n0} cases, ${((Date.now()-t0)/1000).toFixed(0)} s`);
  }
  errs.push(...errors);
  if(pg!==PAGES[PAGES.length-1]||vw!==VIEWS[VIEWS.length-1])await page.context().close();
}
/* ---------- what was measured ---------- */
const T=[];
T.push(table(all,r=>r.cat,'BY CATEGORY (face: a side face tapped; blocked: a side face where something else stands in the way; ground6: the ground 6 out from a side; top; corner; fade: ground beside the men seen through the thing they stand behind; aisle: between two things; open: open ground; others: men not picked stand where the finger points; big: five to eight men; carry: a man carrying another)'));
T.push(table(all,r=>r.map+' '+r.cat,'BY MAP AND CATEGORY'));
if(VIEWS[0])T.push(table(all,r=>r.view+' '+r.page+' '+r.cat,'BY DRAFT VIEW, PAGE AND CATEGORY (picked: the tap landed on one of the men, who was picked instead)'),table(all,r=>r.view+' '+r.map+' n='+r.n,'BY DRAFT VIEW, MAP AND SQUAD'));
T.push(table(all.filter(r=>r.it&&r.it.k!=='ground'),r=>'n='+r.n+' '+r.sqm,'BY SQUAD (things only)'));
T.push(table(all.filter(r=>r.cat==='face'),r=>(r.cov?'side sheltered':'side faces threat')+' n='+r.n,'A SIDE FACE TAPPED, BY WHETHER THAT SIDE IS SHELTERED FROM THE THREAT THE GAME KNOWS OR MAKES UP'));
T.push(table(all.filter(r=>r.cat==='top'),r=>r.why+' '+(r.H>=15?'tall':'low'),'A TOP TAPPED, BY THE RULE THAT SAYS WHICH SIDE IT MEANS (men: they stand at one side; edge: a tall thing\'s nearest edge; shelter: low cover\'s side away from the threat)'));
T.push(table(all.filter(r=>r.it&&r.it.k!=='ground'),r=>r.kind.split('|')[0]+(r.H>=50?' x2':''),'BY KIND OF THING'));
T.push(table(all,r=>r.page+' zoom '+r.cam[2],'BY PAGE AND ZOOM'));
T.push(table(all,r=>'yaw '+r.cam[3],'BY CAMERA TURN'));
// whose doing a miss is: the ray (tapTarget took a see-through thing, or another thing than the eye sees), or the placing after it
const bad=all.filter(r=>['other','side','away','off','clash'].includes(r.v));
const rayBad=r=>{const want=r.it.k==='ground'?[]:[r.it.ti,r.it.tj].filter(x=>x!=null);return r.tg[2]>=0?!want.includes(r.tg[2]):r.cat==='face'||r.cat==='top'||r.cat==='blocked';};
const blame={seeThrough:bad.filter(r=>r.tg[3]).length,rayOtherThing:bad.filter(r=>!r.tg[3]&&rayBad(r)).length};blame.placing=bad.length-blame.seeThrough-blame.rayOtherThing;
T.push(`WHOSE DOING THE ${bad.length} MISSES (another thing, the wrong side, away from it, off the finger) ARE: the ray caught by a see-through thing ${blame.seeThrough}; the ray on another thing than the eye sees ${blame.rayOtherThing}; the placing after a right ray ${blame.placing}`);
T.push('NOT TAPPED (no camera of the six showed it, or no squad could be put there): '+JSON.stringify(skips));
T.push(`THE SAME TAP AGAIN, AND 3 PX TO EACH SIDE (${stab.length} cases): the same ghosts the second time ${stab.filter(x=>x.same).length}; cases where 3 px moved the group's middle more than 1.2 m further than the finger moved ${stab.filter(x=>x.jump).length} (${stab.reduce((s,x)=>s+x.jump,0)} of ${stab.reduce((s,x)=>s+x.tried,0)} nudges); the most ${Math.max(0,...stab.map(x=>x.mv)).toFixed(1)}; nudges that carried a top's or a ground tap over the line to the next side, not counted: ${stab.reduce((s,x)=>s+(x.flip||0),0)}`);
T.push(`A REAL FINGER ON THE CANVAS (${ptr.length} cases): the same ghosts as tap() gave ${ptr.filter(x=>x.same).length}; tap() on the set-up again gave the run's own ghosts ${ptr.filter(x=>x.run).length}`);
const txt=T.join('\n\n');console.log(txt);
if(OUT){fs.writeFileSync(path.join(OUT,'cases.json'),JSON.stringify(all));fs.writeFileSync(path.join(OUT,'table.txt'),txt+'\n');fs.writeFileSync(path.join(OUT,'stab.json'),JSON.stringify(stab.filter(x=>x.jump||!x.same)));}
const cnt=v=>all.filter(r=>r.v===v).length,moved=all.filter(r=>r.res==='move').length;
ok(all.length>=(VIEWS[0]?150*VIEWS.length:2000/6)*REP*PAGES.length*MAPS.length,'cases tapped: '+all.length+', moved '+moved);
if(STRICT){
  ok(cnt('other')===0,'no tap puts a man at another thing than the one tapped',{n:cnt('other'),first:all.filter(r=>r.v==='other').slice(0,4).map(r=>[r.map,r.page,r.cat,r.kind,r.ti,r.n,r.cam,r.sx,r.sy])});
  ok(cnt('side')===0,'none on the wrong side of it',{n:cnt('side'),first:all.filter(r=>r.v==='side').slice(0,4).map(r=>[r.map,r.page,r.cat,r.kind,r.ti,r.n,r.cam,r.sx,r.sy])});
  ok(cnt('away')===0&&cnt('off')===0,'none away from it in the open, none off the finger on open ground',{away:cnt('away'),off:cnt('off')});
  ok(cnt('none')===0,'every tap on a place they can get to places them',{n:cnt('none')});
  ok(cnt('manpick')===0&&cnt('manopen')===0,'a tap on one of the picked men standing against a thing moves them; one standing in the open picks him (v136)',{manpick:cnt('manpick'),manopen:cnt('manopen'),moved:all.filter(r=>r.man==='at'&&r.res==='move').length,picked:all.filter(r=>r.man==='open'&&r.v==='picked').length});
}
ok(ptr.length>=8&&ptr.every(x=>x.same),'a real finger down and up on the canvas gives what tap() gives ('+ptr.length+' cases)',ptr.filter(x=>!x.same).slice(0,3));
ok(stab.length>50&&stab.every(x=>x.same),'the same tap gives the same ghosts ('+stab.length+' cases)',stab.filter(x=>!x.same).length);
if(STRICT)ok(stab.every(x=>!x.jump),'3 px of finger never moves the group to somewhere else',{cases:stab.filter(x=>x.jump).length,first:stab.filter(x=>x.jump).slice(0,3).map(x=>[x.map,x.page,x.cat,x.c.ti,x.c.n,x.c.cam,x.c.sx,x.c.sy,x.mv])});
if(STRICT)ok(all.filter(r=>r.v==='clash').length===0,'never onto a man who was not picked',all.filter(r=>r.v==='clash').length);
ok(errs.length===0,'no errors',errs.slice(0,5));
console.log(fails?fails+' FAILED':'ALL OK');process.exitCode=fails?1:0;   // (a failure fails the run, as the other tests' exit does)
}finally{await b.close();srv.close();}
})();
