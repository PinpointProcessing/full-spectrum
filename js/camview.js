"use strict";
/* The close camera views behind the VIEW button. v135 made three as drafts for Bryan to try (Bryan, after v133: "what about
   moving the camera angle from above the two man squad, or the team lead's shoulder. Make it feel more immersed"). After
   playing them (Version 177): "I like low and team view, but ... moving the camera feels weird"; and to the fix put to him (a
   drag slides it and it stays where you leave it, two fingers turn it, it never turns by itself, it follows the men you send):
   "yes do that". So since v139 VIEW cycles Map (what every game and every reload starts on), Squad and Low; Shoulder is gone,
   and so is everything that moved the view by itself (it swung round behind the men as they walked and toward the enemy in a
   fight, a drag turned it and it swung back, it backed off and climbed when the men came apart, it swung round walls).

   A view is the map's own camera, lower and closer. It stands behind and above the ground it's on (camT, the map view's centre:
   input.js's drag, the glide after one, the follow after an order, goTo and the edge pan move it as they do on the map), turned
   the map view's way (yaw: a twist, two fingers dragged sideways, Q and E), pitched down CAMV_P's angle (two fingers dragged up
   and down tilt it a little: CAMV.tp) from CAMV_P's distance (a pinch or the wheel: CAMV.dist). The ground it's on sits low in
   the picture, above the cards (the picture moved up by half their height: CAMV.shift). Nothing here moves it by itself but
   three things a player does: from Map it starts over the men picked (camvMen), picking men who are off the picture (a tab, a
   card) puts it over them, and near the map's edge the camera comes in along its line to the ground it's on, so it never
   stands in the woods beyond (CAMV_EDGE).

   With Map on, nothing here touches the camera: camvApply hands straight back and scene.js's updateCamera does what it did.
   With a view on: updateCamera hands over to camvApply; main.js's frame calls camvTick(rdt) (the button, the cards' shift, men
   picked off the picture); scene.js's seeThrough fades what hides the men picked and the ground the view is on (camvSee), and
   its render calls camvFrame (the sky, the team rings); input.js's one-finger drag is measured at the ground the view is on
   (camvPanAt), its follow takes CAMV_FOLLOW_W for the picture's width, and its two-finger gestures come here (camvPinch).
   toS / toW / tapTarget work off the camera itself, so taps and everything the overlay draws follow by themselves.

   The map view's zoom and tilt are kept and put back when a view goes off; while it's on they hold marks of this module's own
   (CAMV_P's odd zooms for everything that goes by the zoom, CAMV_TILT): if either is anything else when updateCamera comes
   round, the game has set its camera itself (fitDist fitting the map, a level's opening view) and that call is the game's.

   Where a view can't work it hands back to Map by itself and the button says why (camvWhy): in the lab (its walls are cut
   away at the waist for the map view: from low down they'd be looked over into nothing), on any map with floors side by side,
   during the game's own camera moves (camPan and the pause between two of them, camLock, the helicopter and the dinghies, Hollis
   Station's look at the boat, a talk, the train's ending) and while Kilo Relay's boot camp is on. Fit map goes back to Map,
   and so does a new game. */
const CAMV_P={   // world units are 10 cm. back / up: the camera from the ground it's on; pitch: degrees below level; fov: degrees, top to bottom; zoom: what the game's own zoom reads meanwhile (an odd number on purpose: the mark above)
  squad:{name:'Squad',ring:.85,ringA:.7,back:100,up:72,pitch:24,fov:54,near:8,zoom:3.4137},
  mid:{name:'Low',ring:.75,ringA:.6,back:72,up:44,pitch:15,fov:58,near:4,zoom:4.9731},
};
const CAMV={mode:null,team:'A',sel:new Set(),dist:1,tp:0,shift:0,pos:false,saved:null,wrote:null,live:false,lens:false,fresh:false,
  seq:false,seqT:0,seqFrom:null,seqTo:null,simT:0,used:false,btn:null,fit:null,lbl:'',sky:null};
const CAMV_ORDER=[null,'squad','mid'];
// CAMV_DIST: a pinch's limits on the distance; CAMV_TP: how far two fingers tilt it, radians (up from its pitch, down); CAMV_HFOV:
// the most the view takes in across, degrees (a wide screen); CAMV_SEQ: ms a view waits for the game's camera to come back from
// showing something; CAMV_EDGE: how far past the map's edge the camera may stand (a pine wood beyond three sides, the sea south);
// CAMV_PANCAP: the most one move of a drag slides it; CAMV_PANFAR: a drag is measured under the finger when the ground there is
// nearer the camera than this, else at the ground the view is on (near the horizon a pixel is metres); CAMV_NEAR: men picked further
// than this from the ground the view is on are as good as off the picture (specks by the horizon); CAMV_FOLLOW_W: the picture's width for the follow (input.js: it eases after
// a point a fifth of that ahead of the men, once that point is a tenth of it off)
const CAMV_TILT=1e-9,CAMV_DIST=[.65,1.7],CAMV_TP=[-.17,.35],CAMV_HFOV=72,CAMV_SEQ=6000,CAMV_EDGE={n:14,w:14,e:14,s:200},CAMV_PANCAP=60,CAMV_PANFAR=450,CAMV_FOLLOW_W=180,CAMV_NEAR=300;
/* ---------- the button ---------- */
function camvInit(){   // once, from the first frame (main.js's frame calls camvTick): the button, its styles, the key, Fit map, the wheel
  if(CAMV.btn||typeof document==='undefined'||typeof stage==='undefined'||!stage)return;
  const st=document.createElement('style');   // (here, not in css/style.css: the views keep to their own file)
  st.textContent='#viewBtn{position:absolute;right:8px;bottom:calc(var(--cards-h) + 64px);z-index:2;width:79px;min-height:48px;padding:4px 4px;display:grid;place-items:center;align-content:center;gap:2px;background:rgba(10,14,18,.88);line-height:1;transition:bottom .15s}'
    +'#viewBtn small{font-size:8.5px;letter-spacing:.12em;color:var(--dim);white-space:nowrap}#viewBtn span{font-size:12.5px;letter-spacing:.06em;white-space:nowrap}'
    +'#viewBtn em{font-style:normal;font-size:9px;line-height:1.15;letter-spacing:.02em;text-transform:none;color:var(--warn);text-align:center}#viewBtn em:empty{display:none}'
    +'#viewBtn.on{border-color:#4df3ff;color:#bff7ff}#viewBtn.on small{color:#7fcbd3}#viewBtn.wait{border-color:color-mix(in srgb,var(--warn) 55%,transparent)}'
    +'#depDet:not([hidden])~#viewBtn{bottom:calc(var(--cards-h) + 124px)}';   // (over DETONATE while that's up: depot.js)
  (document.head||document.documentElement).appendChild(st);
  const b=document.createElement('button');b.id='viewBtn';b.type='button';b.hidden=true;b.innerHTML='<small>View</small><span>Map</span><em></em>';
  b.addEventListener('click',()=>camvCycle());stage.appendChild(b);CAMV.btn=b;CAMV.fit=document.querySelector('#fitBtn');
  addEventListener('keydown',e=>{if((e.key==='v'||e.key==='V')&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&camvShown())camvCycle();});
  // Fit map goes back to Map, with the whole map in view (whichever of this and input.js's own listener runs first)
  if(CAMV.fit)CAMV.fit.addEventListener('click',()=>{if(!CAMV.mode||camHeld())return;camvSet(null);camFollow=null;zoom=1;yaw=0;tilt=0;camT={x:(VB.x0+VB.x1)/2,z:(VB.z0+VB.z1)/2};inertia.vx=inertia.vy=0;clampCam();updateCamera();});
  // the wheel is the pinch, nearer and further, and with Shift the tilt (taken before input.js's own, which zooms the map)
  stage.addEventListener('wheel',e=>{if(!camvOn())return;e.preventDefault();e.stopPropagation();const d=e.deltaY||e.deltaX;
    if(e.shiftKey)CAMV.tp=clamp(CAMV.tp-d*.0015,CAMV_TP[0],CAMV_TP[1]);else CAMV.dist=clamp(CAMV.dist*Math.exp(d*.0015),CAMV_DIST[0],CAMV_DIST[1]);},{capture:true,passive:false});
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
// why a view can't be on right now (the button's third line), or null if it can
function camvWhy(){
  if(typeof state==='undefined'||state!=='play')return'not now';
  if(MAPID==='in')return'not in the lab';
  if((MAPID!=='l1'&&MAPID!=='l2'&&MAPID!=='out')||(typeof mapFloors==='function'&&mapFloors())||(typeof hqManage==='function'&&hqManage()))return'not on this map';
  if(camvBoot())return'after the tutorial';
  if((typeof camPan!=='undefined'&&camPan)||(typeof dep!=='undefined'&&dep.tour)||CAMV.seq||camHeld()||noOrders()||performance.now()<camShowT||(typeof talkActive==='function'&&talkActive())||(typeof cineOn==='function'&&cineOn())||document.body.classList.contains('depcine'))return'back in a moment';
  if(!camvMen())return'nobody here';
  return null;
}
function camvOn(){return!!CAMV.mode&&!camvWhy();}   // a view is chosen and the camera is the player's right now
function camvLabel(){   // the view's name; handed back to Map, the view that's waiting and why
  const b=CAMV.btn;if(!b)return;
  const show=camvShown(),why=show&&CAMV.mode?camvWhy():null,on=show&&!!CAMV.mode&&!why,P=CAMV.mode?CAMV_P[CAMV.mode]:null;
  const key=show?`${CAMV.mode}|${why}`:'';if(key===CAMV.lbl)return;CAMV.lbl=key;
  b.hidden=!show;if(!show)return;
  b.querySelector('span').textContent=on?P.name:'Map';b.querySelector('em').textContent=why?`${P.name}: ${why}`:'';
  b.classList.toggle('on',on);b.classList.toggle('wait',!!why);
  b.setAttribute('aria-label',`Camera view: ${on?P.name:'Map'}${why?` (${P.name}: ${why})`:''}. Press for ${(CAMV_P[CAMV_ORDER[(CAMV_ORDER.indexOf(CAMV.mode)+1)%CAMV_ORDER.length]]||{name:'Map'}).name}.`);
}
function camvSet(m){   // a view by name, or null for the game's own
  if(m&&!CAMV_P[m])m=null;if(m===CAMV.mode)return;
  const was=CAMV.mode;CAMV.mode=m;CAMV.tp=0;CAMV.dist=1;
  if(!m)camvLeave();else{CAMV.used=true;if(!was)CAMV.fresh=true;}   // (from Map it starts over the men picked; from one view to the other it stays where it is)
  camvLabel();
  if(typeof updateCamera==='function'&&typeof camera!=='undefined'&&camera)updateCamera();
}
function camvCycle(){
  camvSet(CAMV_ORDER[(CAMV_ORDER.indexOf(CAMV.mode)+1)%CAMV_ORDER.length]);
  const m=CAMV.mode,why=m?camvWhy():null,n=m?CAMV_P[m].name:'Map';   // (chosen where it can't be on, the lab say: said so, and it comes on by itself later)
  if(typeof banner==='function')banner(why?`View ${n}: ${why}`:`View: ${n}`,1400);
}
/* ---------- who it's over ---------- */
// the men picked: the selected fire team (one team: the first selected man's; everyone selected and standing together: all of
// them), else the team picked last, else everyone. Where a view starts, and what the see-through keeps in sight
function camvMen(){
  if(!CAMV.mode||typeof players==='undefined')return null;
  const ok=p=>!p.dead&&!p.offMap&&!p.away&&!p.inHeli&&!p.inBoat&&!p.carriedBy&&!(typeof offFloor==='function'&&offFloor(p));
  const s=sel.filter(ok);if(s.length)CAMV.team=s[0].team;
  let men=s.filter(p=>p.team===CAMV.team);
  if(s.length>men.length){const m=midOf(s);if(s.every(p=>hyp(p.x-m.x,p.y-m.y)<110))men=s;}   // (All selected, shoulder to shoulder: all of them)
  if(!men.length)men=players.filter(p=>ok(p)&&p.team===CAMV.team);
  if(!men.length)men=players.filter(ok);
  return men.length?men:null;
}
// what scene.js's seeThrough keeps in sight from a view: the men picked and the ground the view is on (as if a man stood there:
// slid off along a row of containers, the near ones would hide it)
function camvSee(){return(camvMen()||[]).concat([{x:camT.x,y:camT.z}]);}
// the game's own camera moves: a camPan, and the pause after one that went off somewhere (Depot 9's opening look holds on the
// building for 1.8 s with no pan on, Hollis Station's on the boat for 2.2 s), until a pan ends back where the first set out from,
// a touch on the map takes the camera (input.js's camCutT), or CAMV_SEQ runs out
function camvSeq(now){
  const pan=typeof camPan!=='undefined'?camPan:null;
  if(pan){if(!CAMV.seq){CAMV.seq=true;CAMV.seqFrom={x:pan.from.x,z:pan.from.z};}CAMV.seqTo={x:pan.to.x,z:pan.to.z};CAMV.seqT=now;return;}
  if(!CAMV.seq)return;
  if(camCutT>=CAMV.seqT-50||now-CAMV.seqT>CAMV_SEQ||!CAMV.seqFrom||!CAMV.seqTo||hyp(CAMV.seqTo.x-CAMV.seqFrom.x,CAMV.seqTo.z-CAMV.seqFrom.z)<30)CAMV.seq=false;
}
const camvFov=P=>Math.min(P.fov,2*Math.atan(Math.tan(CAMV_HFOV*Math.PI/360)/Math.max(.1,camera.aspect))*180/Math.PI);
/* ---------- every frame ---------- */
function camvTick(rdt){
  camvInit();
  if(typeof simT!=='undefined'){if(simT<CAMV.simT&&CAMV.mode)camvSet(null);CAMV.simT=simT;}   // (the clock went back: a new game, a retry or a Continue starts on Map)
  camvSeq(performance.now());camvLabel();
  if(!CAMV.mode){if(CAMV.wrote)camvLeave();return;}   // (Map. Only after a view has been used: one of its marks handed back to the game later by something that had kept it, a pan's way home, is cleaned up)
  if(CAMV.fit&&CAMV.fit.hidden&&camvShown())CAMV.fit.hidden=false;   // (Fit map is the way back whatever the map view's zoom was)
  camvPlace(rdt);
}
function camvPlace(rdt){
  if(!camvOn()){CAMV.pos=false;return;}
  if(CAMV.live&&(zoom!==CAMV.wrote.zoom||tilt!==CAMV_TILT))CAMV.live=false;   // (the game set its camera itself since the last frame: what it set is the map view's state from here on)
  // men picked who weren't picked before (a tab, a card), off the picture: the view goes over them, as a cut. Not a man dropping
  // out of the picked (killed, carried): the view stays where it was left
  const s=sel.filter(p=>alive(p)&&!p.offMap&&!p.away&&!(typeof offFloor==='function'&&offFloor(p))),fresh=s.some(p=>!CAMV.sel.has(p.id));
  CAMV.sel=new Set(s.map(p=>p.id));
  if(fresh&&CAMV.live){const m=midOf(s);if(!inView(m)||hyp(m.x-camT.x,m.y-camT.z)>CAMV_NEAR){camT={x:m.x,z:m.y};clampCam();camFollow=null;inertia.vx=inertia.vy=0;}}
  const c=parseFloat(stage.style.getPropertyValue('--cards-h'))||0;   // the picture moved up by half the cards' height, so the ground the view is on stays clear of them
  CAMV.shift=CAMV.pos?CAMV.shift+(c/2-CAMV.shift)*(1-Math.exp(-rdt*6)):c/2;
}
/* ---------- the camera ---------- */
// the view's lens, or the game's own back. Only the projection is changed: camera.fov and camera.near stay the game's, since
// scene.js's frameZoom reads them to frame the sequences' close shots (a talk started from a view would be framed wrong).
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
  const P=CAMV_P[CAMV.mode],W0=CAMV.wrote,S0=CAMV.saved;
  if(CAMV.live){if(zoom!==W0.zoom||tilt!==CAMV_TILT){camvLens(null);return false;}}   // (the game is placing its camera itself: fitDist, a level's opening view. This call is the game's, with the game's lens; camvPlace takes it from there)
  else{   // starting: the map view's own zoom and tilt, to go back to (a number that is still one this module wrote, handed back by a pan's way home: what was kept before it)
    const mine=!!(W0&&S0);
    CAMV.saved={zoom:mine&&camvMark(zoom)?S0.zoom:zoom,tilt:tilt===CAMV_TILT?(S0?S0.tilt:0):tilt};CAMV.live=true;
    if(CAMV.fresh){CAMV.fresh=false;const men=camvMen();if(men){const m=midOf(men);camT={x:m.x,z:m.y};}camFollow=null;inertia.vx=inertia.vy=0;}
  }
  zoom=P.zoom;tilt=CAMV_TILT;clampCam();camT.x=clamp(camT.x,VB.x0,VB.x1);camT.z=clamp(camT.z,VB.z0,VB.z1);   // (on the map itself: the map view may look past its edge, a close view has nothing to see there)
  // behind and above the ground it's on, the map view's way (yaw 0: from the south, looking north)
  const K=CAMV.dist,fx=-Math.sin(yaw),fz=-Math.cos(yaw),ox=-fx*P.back*K,oz=-fz*P.back*K,E=CAMV_EDGE;
  // near the map's edge it comes in along its line to that ground (which stays where it is in the picture): never in the woods
  let t=1;const x0=VB.x0-E.w,x1=VB.x1+E.e,z0=VB.z0-E.n,z1=VB.z1+E.s;
  if(ox<0&&camT.x+ox<x0)t=Math.min(t,(camT.x-x0)/-ox);if(ox>0&&camT.x+ox>x1)t=Math.min(t,(x1-camT.x)/ox);
  if(oz<0&&camT.z+oz<z0)t=Math.min(t,(camT.z-z0)/-oz);if(oz>0&&camT.z+oz>z1)t=Math.min(t,(z1-camT.z)/oz);
  t=clamp(t,.1,1);
  const pit=clamp(P.pitch*Math.PI/180+CAMV.tp,.05,1.2),cp=Math.cos(pit),cx=camT.x+ox*t,cz=camT.z+oz*t,cy=gndH(camT.x,camT.z)+P.up*K*t;
  if(CAMV.shift>.5){camera.setViewOffset(cw,ch,0,CAMV.shift,cw,ch);camShiftOn=true;}else if(camShiftOn){camera.clearViewOffset();camShiftOn=false;}   // (camShiftOn: scene.js clears it once the view is off)
  camvLens(P);
  camera.position.set(cx,cy,cz);camera.lookAt(cx+fx*cp,cy-Math.sin(pit),cz+fz*cp);camera.updateMatrixWorld();
  CAMV.wrote={zoom};CAMV.pos=true;
  return true;
}
// The game's own camera back: the map view's zoom and tilt as they were before the view (the ground it's on and the way it
// faces are the map view's own all along). Whatever the game has set itself since (a pan under way, a map's opening view) stays.
// It can be called again and again: once the view is off it only acts on a number that is still one of the marks, which is how
// one comes back after the view has gone (fitDist keeps the camera's numbers while it fits a new map and puts them back at its
// end; a pan's way home ends on the zoom it set out from)
function camvLeave(){
  if(typeof camera!=='undefined'&&camera)camvLens(null);
  const s=CAMV.saved,was=CAMV.live;CAMV.live=false;CAMV.pos=false;
  if(!s||!(was||camvMark(zoom)||tilt===CAMV_TILT))return;
  if(camvMark(zoom))zoom=s.zoom;if(tilt===CAMV_TILT)tilt=s.tilt;
  if(typeof clampCam==='function')clampCam();
}
/* ---------- the fingers (input.js) ---------- */
// where a one-finger drag is measured: under the finger, so the ground there goes with it, if that ground is near enough
// (CAMV_PANFAR); else the ground the view is on, low in the picture (the picture's middle is far off there, or sky)
function camvPanAt(fx,fy){
  const w=toW(fx,fy),c=camera.position;if(w&&isFinite(w[0])&&isFinite(w[1])&&hyp(w[0]-c.x,w[1]-c.z)<CAMV_PANFAR&&hyp(w[0]-camT.x,w[1]-camT.z)>.01)return[fx,fy];
  toSBack=false;const[x,y]=toS(camT.x,camT.z);return toSBack||!(x>=0&&x<=cw&&y>=0&&y<=ch)?[cw/2,ch*.7]:[x,y];}
// two fingers, judged as on the map (input.js): dragged together sideways they turn it round the ground it's on, up and down they
// tilt it (push up: look further out); spread or pinched they bring it nearer or take it further off, and twisted they turn it
function camvPinch(i,pn){
  if(!camvOn())return false;
  if(pn.cv==null){pn.cv=CAMV.dist;pn.ctp=CAMV.tp;pn.cyaw=yaw;}
  if(!pn.vmode){   // (judged on each finger's own movement: touch events arrive one finger at a time)
    const q=[...touches.values()],v=q.map((p,k)=>[p.x-pn.s[k].x,p.y-pn.s[k].y]),l=v.map(w=>hyp(w[0],w[1]));
    if(l[0]>8&&l[1]>8){const same=(v[0][0]*v[1][0]+v[0][1]*v[1][1])/(l[0]*l[1])>.7;pn.vmode=same&&Math.abs(wrapA(i.a-pn.a0))<TWIST_START?'orbit':'zoom';pn.vx0=i.mx;pn.vy0=i.my;}
    else if(Math.max(l[0],l[1])>30)pn.vmode='zoom';   // (one finger moving on its own: a pinch)
    else return true;
  }
  if(pn.vmode==='orbit'){yaw=wrapA(pn.cyaw-(i.mx-pn.vx0)*ORBIT_SPIN);CAMV.tp=clamp(pn.ctp+(i.my-pn.vy0)*.004,CAMV_TP[0],CAMV_TP[1]);}
  else{
    CAMV.dist=clamp(pn.cv*pn.d0/i.d,CAMV_DIST[0],CAMV_DIST[1]);
    if(!pn.vrot&&Math.abs(wrapA(i.a-pn.a0))>TWIST_START){pn.vrot=true;pn.va0=i.a;pn.cyaw=yaw;}
    if(pn.vrot)yaw=wrapA(pn.cyaw+wrapA(i.a-pn.va0));   // (the ground turns with your fingers)
  }
  inertia.vx=inertia.vy=0;updateCamera();return true;
}
/* ---------- drawn with it (scene.js's render, after the units are placed) ---------- */
// A night sky for Kilo Relay and Hollis Station while a view is on: the big map's own dome (scene.js's SKY: dark overhead, a pale
// band low down, the same picture and nothing new), round the camera, so the horizon is a horizon; without it a low camera there
// looks into the fog's flat colour. Not drawn in the map view: that stays as it was.
function camvFrame(){
  if(!CAMV.used)return;
  const on=camvOn()&&CAMV.pos,sky=on&&(MAPID==='l1'||MAPID==='l2')&&typeof SKY!=='undefined'&&SKY;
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
