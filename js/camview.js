"use strict";
/* DRAFT camera views, to be tried, not a finished feature (v135). Bryan, after v133: "what about moving the camera angle from
   above the two man squad, or the team lead's shoulder. Make it feel more immersed"; and with the three sheets of drafts in
   hand: "I want to see the other angles when your ready". A query string doesn't pass through the link he plays from, so the
   views sit behind a VIEW button that is there whenever the game is played (#viewBtn, made here; key V on a keyboard). It
   cycles Map (today's view: what every game and every reload starts on), Squad, Low, Shoulder, and Map again.

   A  'squad'  Squad: above and behind the fire team, both men in the lower part of the screen from behind
   C  'mid'    Low: lower and closer than A, behind the pair at about twice head height
   B  'ots'    Shoulder: behind the lead man's shoulder, him large at one side, the horizon in the frame

   With the view on Map nothing here touches the camera: camvApply hands straight back and scene.js's updateCamera does what
   it did in Version 173. With a draft view on: scene.js's updateCamera hands over to camvApply; main.js's frame calls
   camvTick(rdt) once a frame (the easing, the button); scene.js's seeThrough fades only what hides the men the view is behind
   (camvMen), and its render calls camvFrame (the sky, the team rings); input.js's one-finger drag looks round (camvLook) and its
   pinch changes the distance (camvPinch). toS / toW / tapTarget work off the camera itself, so taps and everything the overlay
   draws follow by themselves.

   The game's own camera numbers (camT, zoom, yaw, tilt) are kept and put back when the view goes off; while it's on they hold
   what goes by them: camT the ground the view looks at (the lamp pool, the moon's shadow box, the rain's splashes, the sound's
   listener), yaw the way it faces (labels placed below a point). zoom and tilt hold marks of this module's own (CAMV_P's odd
   zooms, CAMV_TILT): if either is anything else when updateCamera comes round, the game has set its camera itself (fitDist
   fitting the map, a level's opening view) and that call is the game's, with the game's lens.

   Where a draft view can't work it hands back to Map by itself and the button says why (camvWhy): in the lab (its walls are cut
   away at the waist for the map view: from low down they'd be looked over into nothing), on any map with floors side by side,
   during the game's own camera moves (camPan and the pause between two of them, camLock, the helicopter and the dinghies, Hollis
   Station's look at the boat, a talk, the train's ending) and while Kilo Relay's boot camp is on (the button isn't shown there
   until its steps are over: the first asks for a drag or a pinch of the map and its rings are on the ground). Fit map goes
   back to Map, and so does a new game.

   Not done, and known: about 30 degrees across on an upright phone, so most of a fight is off screen; orders far off are
   coarse (a finger covers metres of ground at 30 m); no look-ahead round corners; the lamps' light on a man close to the
   camera isn't capped. */
const CAMV_P={   // world units are 10 cm. back / up / side: the camera from the men; pitch: degrees below level; fov: degrees, top to bottom; zoom: what the game's own zoom reads meanwhile (an odd number on purpose: the mark above)
  squad:{name:'Squad',ring:.85,ringA:.7,back:100,up:72,side:0,pitch:24,fov:54,near:8,zoom:3.4137,turn:1.5,clear:4,over:50,minArm:.06,upIn:72},
  mid:{name:'Low',ring:.75,ringA:.6,back:72,up:44,side:0,pitch:15,fov:58,near:4,zoom:4.9731,turn:1.6,clear:4,over:22,minArm:.08,upIn:60},
  ots:{name:'Shoulder',ring:.62,ringA:.45,back:36,up:24,side:8,pitch:10,fov:64,near:2,zoom:5.8913,turn:1.8,clear:4,over:4,minArm:.25,upIn:40,lead:true},   // (clear: the camera keeps out of anything that comes within this much of its own height)
};
const CAMV={mode:null,team:'A',men:'',h:null,lookY:0,lookP:0,lookT:-1e9,dist:1,wide:1,holdN:99,gx:0,gy:0,mid:null,off:0,offTo:0,arm:1,side:1,sideTo:1,shift:0,pos:null,dir:null,saved:null,wrote:null,live:false,lens:false,who:null,
  seq:false,seqT:0,seqFrom:null,seqTo:null,simT:0,used:false,btn:null,fit:null,lbl:'',sky:null,lastMove:-9,stat:{inside:0,pulled:0,slid:0}};
const CAMV_ORDER=[null,'squad','mid','ots'];
const CAMV_PAD=5,CAMV_SLIDE=1.4,CAMV_IN=5,CAMV_INMAX=1.6;   // CAMV_PAD: how close the camera may come to anything as tall as itself; CAMV_SLIDE: how fast it swings round the men to a clear side, rad/s; CAMV_IN, CAMV_INMAX: the arm coming in, its easing and the most of its length a second
const CAMV_TILT=1e-9,CAMV_DIST=[.65,1.7],CAMV_WIDE=2.2,CAMV_LOOK=2.5,CAMV_HFOV=72,CAMV_SEQ=6000,CAMV_EDGE={n:14,w:14,e:14,s:200};   // CAMV_DIST: a pinch's limits on the distance; CAMV_WIDE: the most the view backs off by itself to keep men who've come apart in the picture; CAMV_LOOK: seconds a look round holds after the finger lifts; CAMV_HFOV: the most the view takes in across, degrees (a wide screen); CAMV_SEQ: ms a view waits for the game's camera to come back from showing something; CAMV_EDGE: how far past the map's edge the camera may stand (a pine wood beyond three sides)
/* ---------- the button ---------- */
function camvInit(){   // once, from the first frame (main.js's frame calls camvTick): the button, its styles, the key, Fit map, the wheel
  if(CAMV.btn||typeof document==='undefined'||typeof stage==='undefined'||!stage)return;
  const st=document.createElement('style');   // (here, not in css/style.css: a draft keeps to its own file)
  st.textContent='#viewBtn{position:absolute;right:8px;bottom:calc(var(--cards-h) + 64px);z-index:2;width:79px;min-height:48px;padding:4px 4px;display:grid;place-items:center;align-content:center;gap:2px;background:rgba(10,14,18,.88);line-height:1;transition:bottom .15s}'
    +'#viewBtn small{font-size:8.5px;letter-spacing:.12em;color:var(--dim);white-space:nowrap}#viewBtn span{font-size:12.5px;letter-spacing:.06em;white-space:nowrap}'
    +'#viewBtn em{font-style:normal;font-size:9px;line-height:1.15;letter-spacing:.02em;text-transform:none;color:var(--warn);text-align:center}#viewBtn em:empty{display:none}'
    +'#viewBtn.on{border-color:#4df3ff;color:#bff7ff}#viewBtn.on small{color:#7fcbd3}#viewBtn.wait{border-color:color-mix(in srgb,var(--warn) 55%,transparent)}'
    +'#depDet:not([hidden])~#viewBtn{bottom:calc(var(--cards-h) + 124px)}';   // (over DETONATE while that's up: depot.js)
  (document.head||document.documentElement).appendChild(st);
  const b=document.createElement('button');b.id='viewBtn';b.type='button';b.hidden=true;b.innerHTML='<small>View · draft</small><span>Map</span><em></em>';
  b.addEventListener('click',()=>camvCycle());stage.appendChild(b);CAMV.btn=b;CAMV.fit=document.querySelector('#fitBtn');
  addEventListener('keydown',e=>{if((e.key==='v'||e.key==='V')&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&camvShown())camvCycle();});
  // Fit map goes back to Map, with the whole map in view (whichever of this and input.js's own listener runs first)
  if(CAMV.fit)CAMV.fit.addEventListener('click',()=>{if(!CAMV.mode||camHeld())return;camvSet(null);camFollow=null;zoom=1;yaw=0;tilt=0;camT={x:(VB.x0+VB.x1)/2,z:(VB.z0+VB.z1)/2};inertia.vx=inertia.vy=0;clampCam();updateCamera();});
  // the wheel is the pinch: nearer and further (taken before input.js's own, which zooms the map)
  stage.addEventListener('wheel',e=>{if(!camvOn())return;e.preventDefault();e.stopPropagation();CAMV.dist=clamp(CAMV.dist*Math.exp(e.deltaY*.0015),CAMV_DIST[0],CAMV_DIST[1]);},{capture:true,passive:false});
  camvLabel();
}
// Kilo Relay's start: the helicopter, the wait for the pilot's last word, and the boot camp's steps (no button until they're over)
function camvBoot(){return MAPID==='l1'&&((typeof heli!=='undefined'&&!!heli&&(!!heli.done||heliBusy()))||(typeof tutStep==='function'&&!!tutStep()));}
// is the button on show? In play, with the HUD up (not over a talk, the montage, the train's ending, the command center)
function camvShown(){
  if(typeof state==='undefined'||state!=='play'||MAPID==='dd'||camvBoot())return false;
  if((typeof talkActive==='function'&&talkActive())||(typeof cineOn==='function'&&cineOn())||(typeof hqManage==='function'&&hqManage()))return false;
  const c=document.body.classList;return!(c.contains('depcine')||c.contains('hqcOpen')||c.contains('equipping'));
}
// why a draft view can't be on right now (the button's third line), or null if it can
function camvWhy(){
  if(typeof state==='undefined'||state!=='play')return'not now';
  if(MAPID==='in')return'not in the lab';
  if((MAPID!=='l1'&&MAPID!=='l2'&&MAPID!=='out')||(typeof mapFloors==='function'&&mapFloors())||(typeof hqManage==='function'&&hqManage()))return'not on this map';
  if(camvBoot())return'after the tutorial';
  if((typeof camPan!=='undefined'&&camPan)||CAMV.seq||camHeld()||noOrders()||performance.now()<camShowT||(typeof talkActive==='function'&&talkActive())||(typeof cineOn==='function'&&cineOn())||document.body.classList.contains('depcine'))return'back in a moment';
  if(!camvMen())return'nobody to follow';
  return null;
}
function camvOn(){return!!CAMV.mode&&!camvWhy();}   // a draft view is chosen and the camera is the player's right now
function camvLabel(){   // the view's name and the word DRAFT; handed back to Map, the view that's waiting and why
  const b=CAMV.btn;if(!b)return;
  const show=camvShown(),why=show&&CAMV.mode?camvWhy():null,on=show&&!!CAMV.mode&&!why,P=CAMV.mode?CAMV_P[CAMV.mode]:null;
  const key=show?`${CAMV.mode}|${why}`:'';if(key===CAMV.lbl)return;CAMV.lbl=key;
  b.hidden=!show;if(!show)return;
  b.querySelector('span').textContent=on?P.name:'Map';b.querySelector('em').textContent=why?`${P.name}: ${why}`:'';
  b.classList.toggle('on',on);b.classList.toggle('wait',!!why);
  b.setAttribute('aria-label',`Camera view, a draft: ${on?P.name:'Map'}${why?` (${P.name}: ${why})`:''}. Press for ${(CAMV_P[CAMV_ORDER[(CAMV_ORDER.indexOf(CAMV.mode)+1)%CAMV_ORDER.length]]||{name:'Map'}).name}.`);
}
function camvSet(m){   // a view by name, or null for the game's own
  if(m&&!CAMV_P[m])m=null;if(m===CAMV.mode)return;
  CAMV.mode=m;CAMV.h=null;CAMV.lookY=CAMV.lookP=0;CAMV.dist=1;CAMV.off=CAMV.offTo=0;CAMV.arm=1;CAMV.pos=null;if(m)CAMV.used=true;
  if(!m)camvLeave();
  else if(typeof camera!=='undefined'&&camera)camvPlace(0);
  camvLabel();
  if(typeof updateCamera==='function'&&typeof camera!=='undefined'&&camera)updateCamera();
}
function camvCycle(){
  camvSet(CAMV_ORDER[(CAMV_ORDER.indexOf(CAMV.mode)+1)%CAMV_ORDER.length]);
  const m=CAMV.mode,why=m?camvWhy():null,n=m?CAMV_P[m].name:'';   // (chosen where it can't be on, the lab say: said so, and it comes on by itself later)
  if(typeof banner==='function')banner(!m?'View: Map':why?`Draft view ${n}: ${why}. It comes on by itself.`:`Draft view: ${n}. Drag to look round, pinch for distance. Fit map goes back.`,m?3200:1400);
}
/* ---------- who it's behind, and when ---------- */
// the men the view is behind: the selected fire team (one team: the first selected man's; everyone selected and standing together:
// all of them), else the team it was behind last, else everyone
function camvMen(){
  if(!CAMV.mode||typeof players==='undefined')return null;
  const ok=p=>!p.dead&&!p.offMap&&!p.away&&!p.inHeli&&!p.inBoat&&!p.carriedBy&&!(typeof offFloor==='function'&&offFloor(p));
  const s=sel.filter(ok);if(s.length)CAMV.team=s[0].team;
  let men=s.filter(p=>p.team===CAMV.team);
  if(s.length>men.length){const m=midOf(s);if(s.every(p=>hyp(p.x-m.x,p.y-m.y)<110))men=s;}   // (All selected, shoulder to shoulder: behind all of them)
  if(!men.length)men=players.filter(p=>ok(p)&&p.team===CAMV.team);
  if(!men.length)men=players.filter(ok);
  return men.length?men:null;
}
// the game's own camera moves: a camPan, and the pause after one that went off somewhere (Depot 9's opening look holds on the
// building for 1.8 s with no pan on, Hollis Station's on the boat for 2.2 s), until a pan ends back where the first set out from,
// a touch on the map takes the camera (input.js's camCutT), or CAMV_SEQ runs out
function camvSeq(now){
  const pan=typeof camPan!=='undefined'?camPan:null;
  if(pan){if(!CAMV.seq){CAMV.seq=true;CAMV.seqFrom={x:pan.from.x,z:pan.from.z};}CAMV.seqTo={x:pan.to.x,z:pan.to.z};CAMV.seqT=now;return;}
  if(!CAMV.seq)return;
  if(camCutT>=CAMV.seqT-50||now-CAMV.seqT>CAMV_SEQ||!CAMV.seqFrom||!CAMV.seqTo||hyp(CAMV.seqTo.x-CAMV.seqFrom.x,CAMV.seqTo.z-CAMV.seqFrom.z)<30)CAMV.seq=false;
}
const camvWrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
// a point `d` along a man's path from where he stands
function camvAhead(p,d){let x=p.x,y=p.y;for(const q of p.path){const l=hyp(q.x-x,q.y-y);if(l>=d)return{x:x+(q.x-x)*d/l,y:y+(q.y-y)*d/l};d-=l;x=q.x;y=q.y;}return{x,y};}
// which way the view should look (a map angle: 0 east, -pi/2 north): the way they're heading; standing in a fight, toward what
// they're shooting at or the nearest hostile they know of; else the way the lead faces
function camvWant(men,lead){
  const mv=men.filter(p=>alive(p)&&p.path&&p.path.length);
  if(mv.length){let dx=0,dy=0;for(const p of mv){const q=camvAhead(p,90);dx+=q.x-p.x;dy+=q.y-p.y;}if(hyp(dx,dy)>10){CAMV.lastMove=performance.now();return{a:Math.atan2(dy,dx),k:1};}}
  const m=midOf(men);let best=null,bd=1e9;
  for(const p of men){const t=p.focus||p.target;if(t&&!t.dead&&t.side==='E'){const d=hyp(t.x-m.x,t.y-m.y);if(d<bd){bd=d;best=t;}}}
  if(!best&&typeof contact!=='undefined'&&contact)for(const e of enemies){if(e.dead||e.surr||!e.vis)continue;const d=hyp(e.x-m.x,e.y-m.y);if(d<520&&d<bd){bd=d;best=e;}}
  if(best&&bd>30)return{a:Math.atan2(best.y-m.y,best.x-m.x),k:.7};
  return{a:lead.ang,k:.45,face:true};
}
// men who've come apart (one ran for cover, the v108 rule, or was sent a few metres off): from 10 m behind their middle a phone's
// picture is 5 m across, and the sheet's fight tiles had nobody in them. So the view backs off and climbs, the same view from
// further, until everyone it's behind is in the picture (what the cards leave free of it), up to CAMV_WIDE times its distance;
// further apart than that it stays with the lead and whoever's still by him, and takes a man back once he fits with room to spare
// (g.length>CAMV.holdN: the tighter margin, so nobody flickers in and out at the edge). `a`: the way it looks, a map angle
const camvFov=P=>Math.min(P.fov,2*Math.atan(Math.tan(CAMV_HFOV*Math.PI/360)/Math.max(.1,camera.aspect))*180/Math.PI);
function camvHold(P0,men,lead,a){
  if(men.length<2){const chg=CAMV.holdN!==1&&CAMV.holdN!==99;CAMV.holdN=1;return{men,k:1,chg};}
  const ty=Math.tan(camvFov(P0)*Math.PI/360),tx=ty*camera.aspect,pit=clamp(P0.pitch*Math.PI/180+CAMV.lookP,-.35,1.45),cp=Math.cos(pit),sp=Math.sin(pit),fx=Math.cos(a),fy=Math.sin(a);
  const free=clamp(1-2*CAMV.shift/Math.max(1,ch),.5,1);   // (the share of the picture's height the cards leave)
  const fits=(g,K,mg)=>{const m=midOf(g),bk=P0.back*K,uh=P0.up*K;
    return g.every(q=>{const dx=q.x-m.x,dy=q.y-m.y,al=dx*fx+dy*fy+bk,la=Math.abs(dy*fx-dx*fy)+5,z0=al*cp+uh*sp,z1=al*cp+(uh-21)*sp;   // (al: in front of the camera, la: to one side and his width; z0, z1: how deep his feet and his head are in the picture)
      return z1>10&&la<z0*tx*mg&&al*sp-uh*cp>-z0*ty*free*mg&&al*sp-(uh-21)*cp<z1*ty*free*mg;});};
  const g=men.slice().sort((p,q)=>hyp(p.x-lead.x,p.y-lead.y)-hyp(q.x-lead.x,q.y-lead.y));let k=1;
  for(;g.length>1;g.pop()){const mg=g.length>CAMV.holdN?.8:.94;let K=1;while(K<=CAMV_WIDE+1e-6&&!fits(g,K,mg))K+=.1;if(K<=CAMV_WIDE+1e-6){k=K;break;}}
  const chg=g.length!==CAMV.holdN&&CAMV.holdN!==99;CAMV.holdN=g.length;   // (chg: a man left out or taken back this frame; 99: the view has only just come on)
  return{men:g,k,chg};
}
/* ---------- keeping out of things ---------- */
const camvTall=o=>{const h=objHeight(o);return h&&!o.door&&o.kind!=='fence'&&o.kind!=='gate'&&o.kind!=='relay'&&o.kind!=='wtower'&&o.kind!=='tower'&&o.kind!=='pylon'?h:0;};
// what the camera keeps out of at height `up`: anything as tall as itself (less P.clear), and anything bulky (2 m or more both
// ways: a container, a truck, a tank, a building) whose roof would be less than P.over under it: hovering just over a roof, the
// roof fills the bottom of the picture, and faded by seeThrough it's a sheet of speckle over the men
const camvSolid=(o,h,up,P)=>h>up-P.clear||(Math.min(o.w,o.h)>=20&&h>up-P.over);
// the ground the camera may stand over: the map and a little past its edge (the pine wood beyond the fences starts 2 m out)
const camvEdge=()=>({x0:VB.x0-CAMV_EDGE.w,x1:VB.x1+CAMV_EDGE.e,y0:VB.z0-CAMV_EDGE.n,y1:VB.z1+CAMV_EDGE.s});
// is a camera at (x,y,up) clear of everything as tall as itself, and (line) is its line back to the man's head clear of walls?
function camvClear(x,y,up,ax,ay,line,pad,P){
  const B=camvEdge();if(x<B.x0||x>B.x1||y<B.y0||y>B.y1)return false;
  for(const o of objs){const h=camvTall(o);if(!h)continue;
    if(camvSolid(o,h,up,P)&&rectDist(x,y,o)<pad)return false;
    if(line&&h>=15&&segHitsBox(ax,19,ay,x,up,y,o.x-1,0,o.y-1,o.x+o.w+1,h,o.y+o.h+1))return false;}
  return true;
}
// how far along the line from the man's head (ax,ay) to the camera the first thing as tall as the camera stands: 0..1 (1: nothing)
function camvReach(ax,ay,x,y,up,pad,P){
  let t=1;const dx=x-ax,dy=y-ay,B=camvEdge();
  for(const[p,d,lo,hi]of[[ax,dx,B.x0,B.x1],[ay,dy,B.y0,B.y1]]){if(d<-1e-9&&p+d<lo)t=Math.min(t,Math.max(0,(lo-p)/d));else if(d>1e-9&&p+d>hi)t=Math.min(t,Math.max(0,(hi-p)/d));}   // (the map's edge)
  for(const o of objs){const h=camvTall(o);if(!h||!camvSolid(o,h,up,P))continue;
    const pd=Math.min(pad,rectDist(ax,ay,o)-1.5);if(pd<0)continue;   // (the margin never reaches the man himself; right against it, or in it, it doesn't count)
    const x0=o.x-pd,x1=o.x+o.w+pd,y0=o.y-pd,y1=o.y+o.h+pd;
    let t0=0,t1=1,miss=false;
    for(const[p,d,lo,hi]of[[ax,dx,x0,x1],[ay,dy,y0,y1]]){if(Math.abs(d)<1e-9){if(p<lo||p>hi){miss=true;break;}continue;}let a=(lo-p)/d,b=(hi-p)/d;if(a>b){const q=a;a=b;b=q;}t0=Math.max(t0,a);t1=Math.min(t1,b);if(t0>t1){miss=true;break;}}
    if(!miss&&t0<t)t=t0;}
  return t;
}
/* ---------- once a frame ---------- */
function camvTick(rdt){
  camvInit();const now=performance.now();
  if(typeof simT!=='undefined'){if(simT<CAMV.simT&&CAMV.mode)camvSet(null);CAMV.simT=simT;}   // (the clock went back: a new game, a retry or a Continue starts on Map)
  camvSeq(now);camvLabel();
  if(!CAMV.mode){if(CAMV.wrote)camvLeave();return;}   // (Map. Only after a view has been used: one of its marks handed back to the game later by something that had kept it, a pan's way home, is cleaned up)
  if(CAMV.fit&&CAMV.fit.hidden&&camvShown())CAMV.fit.hidden=false;   // (Fit map is the way back whatever the map view's zoom was)
  camvPlace(rdt);
}
// where the view's camera stands this frame (CAMV.pos, CAMV.dir), eased from the last (placed outright the first time: CAMV.h null)
function camvPlace(rdt){
  const now=performance.now();
  if(!camvOn()){CAMV.pos=null;CAMV.h=null;return;}   // (handed back to Map: when it comes back it's placed afresh)
  // the game set its camera itself since the last frame (a level's opening view): what it set is the map view's state from here on
  if(CAMV.live&&(zoom!==CAMV.wrote.zoom||tilt!==CAMV_TILT))CAMV.live=false;
  const P0=CAMV_P[CAMV.mode],men=camvMen(),up=men.filter(alive),lead=(P0.lead?(sel.length===1&&men.includes(sel[0])?sel[0]:(up.length?up:men).slice().sort((a,b)=>a.id<b.id?-1:1)[0]):(up.length?up:men)[0]);
  {const key=(P0.lead?[lead]:men).map(p=>p.id).join(),m0=P0.lead?lead:midOf(up.length?up:men);   // other men (the other team picked): a cut, not a flight through whatever's between
   if(CAMV.h!=null&&key!==CAMV.men&&hyp(m0.x-CAMV.ax,m0.y-CAMV.ay)>60)CAMV.h=null;CAMV.men=key;if(CAMV.h==null)CAMV.holdN=99;}
  const hold=P0.lead?null:camvHold(P0,up.length?up:men,lead,(CAMV.h==null?camvWant(men,lead).a:CAMV.h+CAMV.off)+CAMV.lookY);   // (who's kept in the picture, and from how far)
  const mr=P0.lead?{x:lead.x+(lead.lx||0),y:lead.y+(lead.ly||0)}:midOf(hold.men),elev=P0.lead?(lead.elev||0):Math.max(0,...hold.men.map(p=>p.elev||0));let m=mr;
  // a man left out of the picture or taken back moves the middle by metres at once: what the view is behind glides there (CAMV.gx,
  // gy: what's left of the step, gone in about a second). The men are still followed as closely as ever: slowing that instead let
  // the point lag two metres behind a running man and cut the corners he went round
  if(hold&&CAMV.h!=null){if(hold.chg&&CAMV.mid){CAMV.gx=CAMV.mid.x-mr.x;CAMV.gy=CAMV.mid.y-mr.y;}else{const e=Math.exp(-rdt*2.5);CAMV.gx*=e;CAMV.gy*=e;}m={x:mr.x+CAMV.gx,y:mr.y+CAMV.gy};}
  if(CAMV.h!=null&&hyp(m.x-CAMV.ax,m.y-CAMV.ay)>160)CAMV.h=null;   // (these somewhere else all at once: a cut too)
  const first=CAMV.h==null,w=camvWant(hold?hold.men:men,lead),held=(typeof ptr!=='undefined'&&ptr&&ptr.kind==='pan')||(typeof pinch!=='undefined'&&!!pinch);
  if(first){CAMV.gx=CAMV.gy=0;m=mr;}CAMV.mid=hold?{x:m.x,y:m.y}:null;
  CAMV.wide=!hold?1:first?hold.k:CAMV.wide+(hold.k-CAMV.wide)*(1-Math.exp(-rdt*(hold.k>CAMV.wide?3.5:.9)));   // (out quickly, back in slowly)
  const K=clamp(CAMV.dist*CAMV.wide,CAMV.dist,Math.max(CAMV.dist,CAMV_WIDE)),P=K===1?P0:{...P0,back:P0.back*K,up:P0.up*K,upIn:P0.upIn*K,side:P0.side*Math.min(1.3,K),over:P0.over*K};   // (a pinch, or men apart: the same view from nearer or further)
  if(first){CAMV.h=w.a;CAMV.ax=m.x;CAMV.ay=m.y;CAMV.off=CAMV.offTo=0;CAMV.arm=1;}
  else{   // the heading eases round, never faster than P.turn rad/s; standing still it only follows a real turn of the lead (not his small shifts)
    let d=camvWrap(w.a-CAMV.h);if(w.face&&Math.abs(d)<.3)d=0;
    const step=clamp(d*(1-Math.exp(-rdt*3.2*w.k)),-P.turn*rdt,P.turn*rdt);CAMV.h=camvWrap(CAMV.h+step);
    const k=1-Math.exp(-rdt*9);CAMV.ax+=(m.x-CAMV.ax)*k;CAMV.ay+=(m.y-CAMV.ay)*k;   // (the men's own stops and starts softened a little)
    // a look round comes back to the men: at once when they set off, else CAMV_LOOK after the finger lifts (not while a move's
    // marker waits for its second tap or something is being aimed: the picture mustn't slide from under the finger)
    if(!held&&(CAMV.lookY||CAMV.lookP)){const r=w.k===1?1.5:(now-CAMV.lookT)/1000>CAMV_LOOK&&!preview&&!mode?2.6:0;
      if(r){const e=Math.exp(-rdt*r);CAMV.lookY*=e;CAMV.lookP*=e;if(Math.abs(CAMV.lookY)<1e-3)CAMV.lookY=0;if(Math.abs(CAMV.lookP)<1e-3)CAMV.lookP=0;}}
  }
  {const c=parseFloat(stage.style.getPropertyValue('--cards-h'))||0;   // the picture moved up by half the cards' height, so its middle is the middle of what the cards leave free
   CAMV.shift=first?c/2:CAMV.shift+(c/2-CAMV.shift)*(1-Math.exp(-rdt*6));}
  const ax=CAMV.ax,ay=CAMV.ay,upY=P.up+elev+gndH(ax,ay);
  // where the camera would stand at a turn of `o` round the men from straight behind
  const at=(o,sd=CAMV.side)=>{const a=CAMV.h+CAMV.lookY+o,fx=Math.cos(a),fy=Math.sin(a),rx=-fy,ry=fx;return{x:ax-fx*P.back+rx*P.side*sd,y:ay-fy*P.back+ry*P.side*sd,a};};
  // sliding: if straight behind is inside something, or a wall stands between the camera and the man, the view swings round him
  // to the nearest side that's clear (15 degree steps, the side it's already on first); and which shoulder: the one it's on,
  // unless that puts the camera on top of another of ours (his partner a step behind him) and the other doesn't
  // (a place for the camera is good if it's clear of everything as tall as itself and nothing solid stands on its line back to the
  // men, by the same rule the arm is shortened by, camvReach: when the two disagreed the slide said "clear" and the arm came in at once)
  const okAt=(c,pad)=>camvClear(c.x,c.y,upY,ax,ay,!!P.lead||P.up<45,pad,P)&&camvReach(ax,ay,c.x,c.y,upY,CAMV_PAD+1,P)>=1;
  {const sgn=CAMV.offTo<0?-1:1,oth=P.side?players.filter(q=>q!==lead&&!q.dead&&!q.offMap&&!q.carriedBy):[];let pick=null,bs=1e9;
   for(const sd of P.side?[CAMV.sideTo,-CAMV.sideTo]:[1])for(const o of[0,sgn*.26,-sgn*.26,sgn*.52,-sgn*.52,sgn*.79,-sgn*.79,sgn*1.05,-sgn*1.05,sgn*1.4,-sgn*1.4]){
     const sc=Math.abs(o)+(sd!==CAMV.sideTo?.2:0)+(o&&Math.sign(o)!==sgn?.05:0);if(sc>=bs)continue;const c=at(o,sd);
     if(oth.some(q=>hyp(q.x-c.x,q.y-c.y)<14||segD(q.x,q.y,c.x,c.y,ax,ay)<7))continue;   // (not on top of his partner, nor with him standing in the way)
     if(okAt(c,CAMV_PAD+(P.back>50?7:3))){pick={o,sd};bs=sc;}}
   // (no dithering: while where it is stays clear, it goes back toward straight behind only once that's been clear for .8 s)
   if(pick&&!first&&(pick.o!==CAMV.offTo||pick.sd!==CAMV.sideTo)){const c=at(CAMV.offTo,CAMV.sideTo);
     if(!oth.some(q=>hyp(q.x-c.x,q.y-c.y)<14||segD(q.x,q.y,c.x,c.y,ax,ay)<7)&&okAt(c,CAMV_PAD+(P.back>50?5:2))){CAMV.betterT=(CAMV.betterT||0)+rdt;if(CAMV.betterT<.8)pick=null;}}
   else CAMV.betterT=0;
   if(pick){if((pick.o!==CAMV.offTo||pick.sd!==CAMV.sideTo)&&!first){CAMV.stat.slid++;CAMV.betterT=0;}CAMV.offTo=pick.o;CAMV.sideTo=pick.sd;}
   if(P.side)CAMV.side=first?CAMV.sideTo:CAMV.side+clamp((CAMV.sideTo-CAMV.side)*(1-Math.exp(-rdt*5)),-3*rdt,3*rdt);}
  if(first)CAMV.off=CAMV.offTo;else CAMV.off+=clamp((CAMV.offTo-CAMV.off)*(1-Math.exp(-rdt*4)),-CAMV_SLIDE*rdt,CAMV_SLIDE*rdt);
  let c=at(CAMV.off);
  // the last resort: the arm shortens to short of whatever it would pass into. Eased toward a mark a metre clear of the thing
  // (quick in, slow out), so it's a glide; only if that isn't enough does it come in at once, to just clear of it
  {const soft=camvReach(ax,ay,c.x,c.y,upY,CAMV_PAD+10,P),hard=camvReach(ax,ay,c.x,c.y,upY,CAMV_PAD,{clear:P.clear,over:-1e9}),want=soft<1?Math.max(P.minArm,soft-.02):1,lim=hard<1?Math.max(P.minArm,hard-.02):1;
   if(first)CAMV.arm=want;else CAMV.arm+=clamp((want-CAMV.arm)*(1-Math.exp(-rdt*(want<CAMV.arm?CAMV_IN:2.2))),-CAMV_INMAX*rdt,9);
   if(CAMV.arm>lim){if(!first&&CAMV.arm-lim>.02)CAMV.stat.pulled++;CAMV.arm=lim;}
   if(CAMV.arm<.999){c={x:ax+(c.x-ax)*CAMV.arm,y:ay+(c.y-ay)*CAMV.arm,a:c.a};}}
  if(!camvClear(c.x,c.y,upY,ax,ay,false,1,{clear:0,over:0}))CAMV.stat.inside++;
  // pulled in, it comes up over them and looks down more steeply, the men kept where they sit in the picture (with no room
  // behind them at all it ends as a close view from above, like the map's)
  const hUp=P.upIn+(P.up-P.upIn)*CAMV.arm,drop=Math.atan2(P.up-12,P.back)-P.pitch*Math.PI/180;
  const pit=clamp((CAMV.arm<.999?Math.atan2(hUp-12,Math.max(3,CAMV.arm*P.back))-drop:P.pitch*Math.PI/180)+CAMV.lookP,-.35,1.45),cp=Math.cos(pit);
  CAMV.pos={x:c.x,y:upY-P.up+hUp,z:c.y};CAMV.dir={x:Math.cos(c.a)*cp,y:-Math.sin(pit),z:Math.sin(c.a)*cp};CAMV.a=c.a;CAMV.lead=lead;CAMV.who=men;
}
/* ---------- the camera ---------- */
// the view's lens, or the game's own back. Only the projection is changed: camera.fov and camera.near stay the game's, since
// scene.js's frameZoom reads them to frame the sequences' close shots (a talk started from a draft view would be framed wrong).
// A wide screen's view is narrowed so it never takes in more than CAMV_HFOV across.
function camvLens(P){
  if(P){const f0=camera.fov,n0=camera.near;
    camera.fov=camvFov(P);camera.near=P.near;
    camera.updateProjectionMatrix();camera.fov=f0;camera.near=n0;CAMV.lens=true;}
  else if(CAMV.lens){camera.updateProjectionMatrix();CAMV.lens=false;}
}
const camvMark=z=>Object.values(CAMV_P).some(q=>Math.abs(q.zoom-z)<1e-6);   // is this zoom one of the views' own marks?
// scene.js's updateCamera, while a view is on: true if it placed the camera
function camvApply(){
  if(!CAMV.mode)return false;   // (Map: nothing here runs, the game's camera as it was)
  if(!camvOn()){camvLeave();return false;}
  if(!CAMV.pos){camvLens(null);return false;}   // (a view starts at the frame's tick, camvPlace, never in the middle of something else's camera work: fitDist fitting a new map)
  const P=CAMV_P[CAMV.mode],W0=CAMV.wrote,S0=CAMV.saved;
  if(CAMV.live){
    if(zoom!==W0.zoom||tilt!==CAMV_TILT){camvLens(null);return false;}   // (the game is placing its camera itself: fitDist, a level's opening view. This call is the game's, with the game's lens; camvPlace takes it from there)
    if(yaw!==W0.yaw){CAMV.lookY=camvWrap(CAMV.lookY+camvWrap(W0.yaw-yaw));CAMV.lookT=performance.now();}   // (Q and E turn the map view by its yaw: here they look round)
  }else{   // starting: the map view's own zoom, turn and tilt, to go back to (a number that is still one this module wrote, handed back by a pan's way home: what was kept before it)
    const mine=!!(W0&&S0);
    CAMV.saved={zoom:mine&&camvMark(zoom)?S0.zoom:zoom,yaw:mine&&yaw===W0.yaw?S0.yaw:yaw,tilt:tilt===CAMV_TILT?(S0?S0.tilt:0):tilt};CAMV.live=true;
  }
  if(CAMV.shift>.5){camera.setViewOffset(cw,ch,0,CAMV.shift,cw,ch);camShiftOn=true;}else if(camShiftOn){camera.clearViewOffset();camShiftOn=false;}   // (camShiftOn: scene.js clears it once the view is off)
  camvLens(P);
  const p=CAMV.pos,d=CAMV.dir;camera.position.set(p.x,p.y,p.z);camera.lookAt(p.x+d.x,p.y+d.y,p.z+d.z);camera.updateMatrixWorld();
  // the game's own numbers, for everything that goes by them: the view's yaw, and the ground it looks at (no further than 26 m on)
  yaw=Math.atan2(-d.x,-d.z);tilt=CAMV_TILT;zoom=P.zoom;
  {const t=d.y<-.02?Math.min(-p.y/d.y,P.back+260):P.back+260,hx=Math.cos(CAMV.a),hy=Math.sin(CAMV.a);camT.x=clamp(p.x+hx*t*Math.hypot(d.x,d.z),VB.x0,VB.x1);camT.z=clamp(p.z+hy*t*Math.hypot(d.x,d.z),VB.z0,VB.z1);}
  CAMV.wrote={zoom,yaw,x:camT.x,z:camT.z};
  return true;
}
// The game's own camera back. What this module wrote is put back as it was before the view (the map view's zoom, turn and tilt,
// its centre over the men the view was behind); whatever the game has set itself since (a pan under way, a map's opening view)
// stays. It can be called again and again: once the view is off it only acts on a number that is still one of the marks, which
// is how one comes back after the view has gone (fitDist keeps the camera's numbers while it fits a new map and puts them back
// at its end; a pan's way home ends on the zoom it set out from)
function camvLeave(){
  if(typeof camera!=='undefined'&&camera)camvLens(null);
  const s=CAMV.saved,w=CAMV.wrote,was=CAMV.live;CAMV.live=false;CAMV.pos=null;CAMV.h=null;
  if(!s||!w||!(was||camvMark(zoom)||tilt===CAMV_TILT))return;
  if(camvMark(zoom))zoom=s.zoom;if(yaw===w.yaw)yaw=s.yaw;if(tilt===CAMV_TILT)tilt=s.tilt;
  if(camT.x===w.x&&camT.z===w.z&&CAMV.who){const men=CAMV.who.filter(p=>!p.dead);if(men.length){const m=midOf(men);camT.x=m.x;camT.z=m.y;}}
  if(typeof clampCam==='function')clampCam();
}
/* ---------- the fingers (input.js) ---------- */
// one finger dragged across the picture looks round (left and right round the men, up and down a little)
function camvLook(dx,dy){CAMV.lookY=camvWrap(CAMV.lookY+dx*.006);CAMV.lookP=clamp(CAMV.lookP+dy*.003,-.3,.35);CAMV.lookT=performance.now();}
// two fingers: a pinch brings the view nearer or takes it further off, within CAMV_DIST (true: it was this view's, not the map's)
function camvPinch(i,pn){
  if(!camvOn())return false;
  if(pn.cv==null)pn.cv=CAMV.dist;
  CAMV.dist=clamp(pn.cv*pn.d0/i.d,CAMV_DIST[0],CAMV_DIST[1]);return true;
}
/* ---------- drawn with it (scene.js's render, after the units are placed) ---------- */
// A night sky for Kilo Relay and Hollis Station while a draft view is on: the big map's own dome (scene.js's SKY: dark overhead,
// a pale band low down, the same picture and nothing new), round the camera, so the horizon is a horizon; without it a low
// camera there looks into the fog's flat colour. Not drawn in the map view: that stays as it was.
function camvFrame(){
  if(!CAMV.used)return;
  const on=camvOn()&&!!CAMV.pos,sky=on&&(MAPID==='l1'||MAPID==='l2')&&typeof SKY!=='undefined'&&SKY;
  if(sky){
    if(!CAMV.sky){CAMV.sky=new T.Mesh(SKY.geometry,SKY.material);CAMV.sky.renderOrder=-10;CAMV.sky.frustumCulled=false;}
    if(CAMV.sky.parent!==scene)scene.add(CAMV.sky);
    CAMV.sky.visible=true;CAMV.sky.position.copy(camera.position);SKY.material.color.setScalar(1+storm*2.2);
  }else if(CAMV.sky&&CAMV.sky.visible)CAMV.sky.visible=false;
  // the team ring under each of ours: smaller and fainter from a low view (a metre and a half of bright cyan at the camera's feet
  // was the loudest thing in the picture)
  const P=on?CAMV_P[CAMV.mode]:null,k=on?P.ring:1;
  for(const p of players){const r=p.m&&p.m.ring;if(!r)continue;if(r.scale.x!==k)r.scale.setScalar(k);if(on)r.material.opacity*=P.ringA;}
}
