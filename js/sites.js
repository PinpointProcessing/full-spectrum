/* The two optional targets on Depot 9's wider map (v140; Bryan, after Version 177: "I don't like the first two levels. Is there a
   way we could add these objective as additional optional objective in the warehouse map and make the warehouse map bigger?",
   and on the questions after it: no tutorial for now, no dying scout, "I kind of want to gear this towards a splinter cell type
   game, with more gun fights"; Draft N, docs/map-draft-N.jpg). The places are map.js's (PSTN, RTWR, EGATE, the second pipe and
   the footbridge, the east containers); their men are mission.js's groups 5 to 7 (siteSpecs here). What each does:
   - THE POWER STATION (south-east). THE PANEL in the control building's east room (3 s): every lamp on the map goes out, with
     the heavy gun's searchlight and the mast's. In the dark their men carry torches and see less: an unaware man's eyes reach
     SITE.dark.k of what they did, in a narrower cone, an alerted man's too, and he shoots a little worse. The station's own men
     come to look at the panel. A repair team of three leaves the depot SITE.repair.wait s later for the panel; if one of them
     works on it for SITE.repair.fix s the lights come back, and the panel can be shut down again: the second cut stays. Kill
     the team and the first one stays.
   - THE RADIO TOWER (north-east). C4 at the mast's foot (c4.js: 3 s to set, an 8 s fuse, the planter runs clear), or a rocket
     or grenades as at Kilo Relay (one blast within 2.5 m, two within 6 m). Down: a radio call reaches only the caller's own
     area and the men near him, brings nobody (waves.js's commsDown, hunt.js's callIn), and when the line goes up their alarm
     rings but no backup comes (depot.js's depAlarm). While it stands and has power, a searchlight on it sweeps the ground west
     and south of its compound: one of ours in its pool for SITE.beam.dwell s and the compound knows where he is.
   Neither has to be done, and in either order. Until v139 the night was fixed before the landing by the operations map's ledger
   (always dark and deaf, since the map made the player do both first); now the mission starts lit with their radios working.
   pwr: {cut, cutT, team:[men]|null, teamAt, teamDone, fixT}; twr: {hp, down, lit:{id:seconds}, hold, s, dir}. ---------- */
const SITE={
  dark:{k:.63,cone:.9,aim:.08},                        // in the dark: 27 m of sight to 17 m, 38 m of reach to 24 m, the cone ±52° for ±62°, aim .08 worse
  repair:{wait:25,fix:20,spots:[[742,-548],[742,-572],[756,-560]]},   // the repair team: out of the depot's east door
  mast:{r1:25,r2:60},                                  // a blast this near the mast brings it down; two this near (level1.js's l1Blast)
  beam:{R:38,dwell:.9,h:47,v:52,hold:6,again:8,path:[[1092,-676],[1092,-474],[1196,-384],[1452,-384]]},   // the mast's searchlight: its pool's radius, how long in it, its height, its speed along the path, how long it stays on a man
  radioR:260};                                         // the tower down: a radio call reaches the caller's area and men this near
const pwr={cut:false,cutT:-99,team:null,teamAt:0,teamDone:false,fixT:0,dk:0},twr={hp:100,down:false,downT:-99,lit:{},hold:null,seenT:-99,s:0,dir:1};
const SITE_M={mast:null,beam:null,pool:null,head:null};   // what siteBuild made: the mast's object, its searchlight's cone, pool and lamp
const siteOn=()=>DEPOT&&LEVEL===3&&MAPID==='out';
const siteCommsCut=()=>DEPOT&&LEVEL===3&&twr.down;

/* ---------- their men (mission.js's groupSpecs(5..7)): [x, y, make, stay] a post ---------- */
function siteSpecs(n){
  const g=[],G=(id,x,y,ang,zone,o)=>[x,y,()=>hostile(id,x,y,Object.assign({ang,zone,jumpy:false},o||{}))];
  if(n===5){const Z=PSTN.zone;   // the station: the gate's machine gun, a man walking the transformers' south aisle, one inside the gate, one in the generator hall, two in the control building (the one at the panel with his back to both doors)
    g.push([1122,545,()=>{const u=mgGunner('E60',1122,545);u.ang=u.ang0=Math.PI;u.jumpy=false;u.zone=Z;return u;},true],
      G('E61',1150,495,0,Z,{name:'Patrol',route:[{x:1396,y:495},{x:1150,y:495}],ri:0,waitT:0}),
      G('E62',1142,604,Math.PI,Z),
      G('E63',1440,470,Math.PI/2,{x0:1420,x1:1490,y0:382,y1:600}),
      G('E64',1240,732,-Math.PI/2,{x0:1180,x1:1290,y0:660,y1:810},{radio:true}),
      G('E65',1340,700,-Math.PI/2,{x0:1300,x1:1380,y0:660,y1:810}));
  }else if(n===6){const Z=RTWR.zone;   // the tower's compound: one inside the gate, one walking round the mast, one watching it, the radio man in the hut with his back to its door
    g.push(G('E70',1325,-446,Math.PI/2,Z),
      G('E71',1330,-520,0,Z,{name:'Patrol',route:[{x:1430,y:-520},{x:1430,y:-650},{x:1330,y:-650},{x:1330,y:-520}],ri:0,waitT:0}),
      G('E72',1335,-580,0,Z),
      G('E73',1245,-640,-Math.PI/2,{x0:1195,x1:1295,y0:-666,y1:-606},{radio:true}));
  }else if(n===7){const Z=EGATE.zone;   // the east gate: two behind its sandbags, looking down the road
    g.push(G('E76',1462,-318,Math.PI,Z),G('E77',1462,-232,Math.PI,Z));}
  return g;
}

/* ---------- the things to use (interior.js's ACTS), made once per reset from mission.js beside depSites ---------- */
function siteActs(){
  for(let i=ACTS.length-1;i>=0;i--)if(ACTS[i].site)ACTS.splice(i,1);
  const P=PSTN.panel,M=RTWR.mast,on=()=>DEPOT&&LEVEL===3&&!(dep.ride);
  ACTS.push({id:'pwrpanel',site:1,map:'out',x:P.x,y:P.y,r:14,standY:14,secs:3,label:'SHUT DOWN',head:()=>'PANEL',headCol:'#ffcf4a',avail:()=>on()&&!pwr.cut,act:u=>pwrCut(u)});
  c4Site({id:'c4-tower',map:'out',x:M.x,y:M.y+24,r:16,label:'TOWER · PLANT C4',head:()=>'RADIO TOWER',headCol:'#ff8a6a',short:'PLANT C4',own:true,avail:()=>on()&&!twr.down});ACTS[ACTS.length-1].site=1;
}
function siteReset(){
  Object.assign(pwr,{cut:false,cutT:-99,team:null,teamAt:0,teamDone:false,fixT:0,dk:0});
  Object.assign(twr,{hp:100,down:false,downT:-99,lit:{},hold:null,seenT:-99,s:0,dir:1,pos:null,tellT:0});
  const o=SITE_M.mast;if(o){if(o.mesh){o.mesh.rotation.set(0,0,0);o.mesh.position.y=0;}if(o.light)o.light.visible=true;if(o.led)o.led.visible=true;}   // (the big map's scene is built once: the mast stands again)
  if(SITE_M.beam)SITE_M.beam.visible=SITE_M.pool.visible=false;
  // (the lights back on for the next game: the lamps are the big map's own and keep the state the last game left them in, dark
  //  after a power cut and after every train ride out, so the next landing came in dark and lit up as the squad stepped ashore)
  if(typeof MAPID!=='undefined'&&MAPID==='out'&&typeof depDark==='function')depDark(false);
}
// the night at the start and after a Continue (depot.js's depNight): lit and their radios working, unless the panel's been
// shut down or the mast is down
function siteNight(){
  outage={t0:simT,comms:!twr.down,lights:!pwr.cut,dep:true};
  depDark(pwr.cut);if(pwr.cut)siteEyes();
}

/* ---------- the power ---------- */
function siteDim(e){   // one man's eyes in the dark (kept as they were in e.pw0, for when the lights come back)
  if(e.pw0||e.dead||e.dog||e.mon||e.veh)return;   // (the jeep has its headlights)
  e.pw0={eye:e.eye||null,reach:e.reach||null,aimPen:e.aimPen||0};
  e.eye={r:(e.eye?e.eye.r:300)*SITE.dark.k,cone:Math.min(e.eye?e.eye.cone:1.08,SITE.dark.cone)};e.reach=(e.reach||380)*SITE.dark.k;e.aimPen=(e.aimPen||0)+SITE.dark.aim;
  if(typeof torchOn==='function')torchOn(e);
}
function siteEyes(){for(const e of enemies)siteDim(e);}
function siteUndim(e){
  if(!e.pw0)return;e.eye=e.pw0.eye||undefined;e.reach=e.pw0.reach||undefined;e.aimPen=e.pw0.aimPen;e.pw0=null;
  if(e.torch){if(e.torch.parent)e.torch.parent.remove(e.torch);e.torch=null;}
}
function pwrCut(u){
  if(pwr.cut)return;
  pwr.cut=true;pwr.cutT=simT;pwr.fixT=0;if(outage)outage.lights=false;
  const was=lamps.filter(L=>!L.off&&!L.fire&&!L.emerg);
  depDark(true);if(typeof lgFlickOut==='function'&&MAPID==='out')lgFlickOut(scene,was);   // (the lamps stutter before they die: light.js)
  siteEyes();if(SITE_M.beam)SITE_M.beam.visible=SITE_M.pool.visible=false;shake(.35);if(typeof sfxClang==='function')sfxClang(PSTN.panel.x,PSTN.panel.y);
  if(u)callout(u,'Power’s out',C.good);
  // the station's own men come to look at the panel; nobody else knows more than that the lights went
  for(const e of enemies)if(!beaten(e)&&e.grp===5&&!e.alerted)alertOne(e,{x:PSTN.panel.x,y:PSTN.panel.y+14},false);
  if(!pwr.teamDone){pwr.teamAt=simT+SITE.repair.wait;notice('Lights out','They see a third less far in the dark. A repair team will come from the depot: stop it, or the lights come back.',6200);}
  else notice('Lights out','For good this time: nobody is left to fix it.',4200);
  if(typeof updateObjUI==='function')updateObjUI();if(typeof hud==='function')hud();
}
function pwrBack(){
  if(!pwr.cut)return;
  pwr.cut=false;pwr.teamDone=true;pwr.fixT=0;if(outage)outage.lights=true;
  depDark(false);for(const e of enemies)siteUndim(e);
  if(typeof sfxClang==='function')sfxClang(PSTN.panel.x,PSTN.panel.y);
  notice('The lights are back on','Their repair team got to the panel. Shut it down again and it stays down.',5200);
  for(const e of pwr.team||[])if(!e.dead){e.fixGo=false;e.zone=PSTN.zone;}   // they stay at the station
  if(typeof updateObjUI==='function')updateObjUI();if(typeof hud==='function')hud();
}
// the repair team: three men out of the depot, walking to the panel. They aren't looking for the squad (unaware, jumpy), and
// a fight on the way stops them like anyone; once it's over they go on. One of them at the panel, not alerted, works on it
function pwrTeamOut(){
  const P=PSTN.panel,team=[];
  for(const[i,[x,y]]of SITE.repair.spots.entries()){
    if(!isFree(x,y))continue;
    const u=hostile('F'+(i+1),x,y,{name:'Repair crew',ang:0,zone:{x0:0,x1:W,y0:TOP,y1:H},fixGo:true});u.grp=5;siteDim(u);team.push(u);
  }
  enemies=units.filter(u=>u.side==='E');pwr.team=team;pwr.goT=0;
  banner('A repair team has left the depot for the power station.',3200);
}
function pwrTeamTick(dt){
  const P=PSTN.panel,T0=pwr.team;if(!T0)return;
  const up=T0.filter(e=>!beaten(e));
  if(!up.length){pwr.team=null;pwr.teamDone=true;pwr.fixT=0;if(pwr.cut)banner('The repair team is down. The lights stay off.',3200);return;}   // (fixT: the arc round the panel goes with them)
  if(!pwr.cut)return;
  if((pwr.goT-=dt)<=0){pwr.goT=2;   // on their way (again, after a fight)
    for(const[i,e]of up.entries()){if(!e.fixGo||e.alerted||e.path.length||hyp(e.x-P.x,e.y-(P.y+14))<34)continue;
      const s=openSpot(P.x+(i-1)*14,P.y+16+(i%2)*12,up.filter(o=>o!==e).map(destOf))||{x:P.x,y:P.y+14},p=findPath(e.x,e.y,s.x,s.y,FOOT);if(p)e.path=p;}}
  // (fixGo: only while the job is theirs. The men who mended it stay at the station, and after the second cut one of them back at
  //  the panel, calm again once a hunt there was given up, mended it a second time while the notice said nobody was left to)
  const at=up.some(e=>e.fixGo&&!e.alerted&&!e.path.length&&e.sup<=PINNED&&hyp(e.x-P.x,e.y-(P.y+14))<34);
  if(at){pwr.fixT+=dt;if(pwr.fixT>=SITE.repair.fix)pwrBack();}
}
const siteChip=()=>!pwr.cut||pwr.teamDone?'':pwr.fixT>0?`Lights back · 0:${String(Math.max(0,Math.ceil(SITE.repair.fix-pwr.fixT))).padStart(2,'0')}`:'Repair team · on its way';   // (the chip at the top, depot.js's depHud)

/* ---------- the tower ---------- */
function twrBlast(x,y){   // (from mission.js's tankBlast: every grenade, rocket and charge)
  const o=SITE_M.mast;if(!siteOn()||!o||twr.down)return;
  const d=rectDist(x,y,o);if(d>SITE.mast.r2)return;
  twr.hp-=d<SITE.mast.r1?100:50;
  if(twr.hp<=0)twrDown();else banner('The tower\'s damaged. Hit it again.',2000);
}
function twrDown(quiet){   // (quiet: a Continue, the mast already down)
  twr.down=true;twr.downT=simT;twr.hold=null;if(outage)outage.comms=false;
  const o=SITE_M.mast;if(o){if(o.mesh){o.mesh.rotation.z=.6;o.mesh.rotation.x=.15;o.mesh.position.y=-3;}if(o.light)o.light.visible=false;if(o.led)o.led.visible=false;}   // it buckles and leans over
  if(SITE_M.beam)SITE_M.beam.visible=SITE_M.pool.visible=false;
  for(const e of enemies)if(e.radio&&e.call){e.call=null;}   // a call half made goes nowhere
  if(quiet)return;
  const M=RTWR.mast;for(let k=0;k<6;k++)sparks.push({x:M.x+(Math.random()-.5)*20,y:M.y+(Math.random()-.5)*20,t:-k*.06});
  booms.push({x:M.x,y:M.y,t:0});shake(.9);if(typeof sfxSparks==='function')sfxSparks(M.x,M.y);
  notice('Radio tower down','Their calls go nowhere now: no reinforcements, and no backup when the line goes up.',6000);
  if(typeof updateObjUI==='function')updateObjUI();if(typeof hud==='function')hud();
}
// the searchlight: where its pool is (a point going up and down a path outside the walls, or held on the man it found)
function twrSpotAt(s){
  const P=SITE.beam.path;let k=0;
  for(;k<P.length-2;k++){const L=hyp(P[k+1][0]-P[k][0],P[k+1][1]-P[k][1]);if(s<=L)break;s-=L;}
  const a=P[k],b=P[k+1],L=hyp(b[0]-a[0],b[1]-a[1]),t=clamp(s/L,0,1);return{x:a[0]+(b[0]-a[0])*t,y:a[1]+(b[1]-a[1])*t};
}
const twrPathLen=()=>{const P=SITE.beam.path;let L=0;for(let k=1;k<P.length;k++)L+=hyp(P[k][0]-P[k-1][0],P[k][1]-P[k-1][1]);return L;};
const twrBeamOn=()=>siteOn()&&!twr.down&&!pwr.cut&&!finished[6]&&state==='play'&&!(dep.ride);
function twrBeamTick(dt){
  const S=SITE.beam,M=SITE_M;if(!M.beam)return;
  const on=twrBeamOn();M.beam.visible=M.pool.visible=on;if(M.head)M.head.material.color.setHex(on?0xfff1c8:0x1c1f22);
  if(!on){twr.lit={};twr.hold=null;return;}
  let p;
  if(twr.hold&&alive(twr.hold.u)&&simT<twr.hold.until){const u=twr.hold.u,q=twr.pos||u,k=1-Math.exp(-dt*5);p={x:q.x+(u.x-q.x)*k,y:q.y+(u.y-q.y)*k};
    if(hyp(u.x-p.x,u.y-p.y)<S.R&&!hideAt(u.x,u.y)&&(twr.tellT=(twr.tellT||0)-dt)<=0){twr.tellT=.5;for(const e of enemies)if(!beaten(e)&&e.grp===6&&e.alerted){e.lkp={x:u.x,y:u.y,t:simT};}}   // (while it's on him the compound knows where he is)
  }else{
    if(twr.hold){twr.hold=null;twr.seenT=simT;}
    const L=twrPathLen();twr.s+=twr.dir*S.v*dt;if(twr.s>=L){twr.s=L;twr.dir=-1;}else if(twr.s<=0){twr.s=0;twr.dir=1;}
    const t=twrSpotAt(twr.s),q=twr.pos||t,k=1-Math.exp(-dt*6);p={x:q.x+(t.x-q.x)*k,y:q.y+(t.y-q.y)*k};   // (eased: back from a man to its path without a jump)
    for(const u of players){
      const inP=alive(u)&&!u.offMap&&!hideAt(u.x,u.y)&&hyp(u.x-p.x,u.y-p.y)<S.R;
      twr.lit[u.id]=inP?(twr.lit[u.id]||0)+dt:Math.max(0,(twr.lit[u.id]||0)-dt*2);
      if(inP&&twr.lit[u.id]>=S.dwell&&simT-twr.seenT>S.again){twr.lit={};twrFound(u);break;}
    }
  }
  twr.pos=p;
  const ax=RTWR.mast.x,az=RTWR.mast.y,dx=p.x-ax,dy=-S.h,dz=p.y-az,L=Math.hypot(dx,dy,dz);
  M.beam.position.set(ax,S.h,az);M.beam.scale.set(L,S.R*.92,S.R*.92);SITE_V.set(dx/L,dy/L,dz/L);M.beam.quaternion.setFromUnitVectors(SITE_X,SITE_V);
  M.pool.position.set(p.x,.7,p.y);
}
function twrFound(u){
  twr.hold={u,until:simT+SITE.beam.hold};
  for(const e of enemies)if(!beaten(e)&&e.grp===6)alertOne(e,{x:u.x,y:u.y},false);
  startContact('The searchlight has you. The compound is awake.',false,u);
}
// how close the searchlight is to finding one of the selected men, 0..1: the ring at the top fills with it (hud.js's detection)
function siteAware(){
  if(!twrBeamOn()||twr.hold)return 0;let a=0;
  for(const u of sel.length?sel:players)a=Math.max(a,(twr.lit[u.id]||0)/SITE.beam.dwell);return Math.min(.99,a);
}

/* ---------- every tick (from depot.js's depTick) and the overlay ---------- */
function siteTick(dt){
  if(!siteOn()||state!=='play')return;
  if(pwr.cut){
    if((pwr.dk-=dt)<=0){pwr.dk=.5;siteEyes();}                      // men who turn up later see as badly
    if(!pwr.team&&!pwr.teamDone&&simT>=pwr.teamAt&&!dep.blown)pwrTeamOut();
    if(!pwr.team&&!pwr.teamDone&&dep.blown){pwr.teamDone=true;}     // (once the line's gone nobody is sent to mend lamps)
  }
  pwrTeamTick(dt);twrBeamTick(dt);
  const o=SITE_M.mast;if(o&&o.light)o.light.visible=!twr.down&&!pwr.cut&&Math.sin(simT*4)>0;   // the mast's warning light blinks
}
function siteDraw(now){
  if(!siteOn()||state!=='play')return;
  // the repair's progress: an arc filling round the panel, without a word (as the radio call's)
  if(pwr.cut&&pwr.fixT>0){const P=PSTN.panel;toSBack=false;gPath(P.x,P.y+14,20,-Math.PI/2,-Math.PI/2+pwr.fixT/SITE.repair.fix*TAU);if(!toSBack){ox.strokeStyle='#ffcf4a';ox.lineWidth=3;ox.stroke();}}
}
// the objective list's two lines (depot.js's depObjUI)
const siteObj=()=>[{t:'Optional: cut the power (the station, south-east)',done:pwr.cut},{t:'Optional: blow the radio tower (north-east)',done:twr.down}];
// where the two are, for the arrows at the screen's edge after a tap on the objective box (mission.js's drawObjArrow): until the line is blown
function siteTargets(){
  if(!siteOn()||state!=='play'||(typeof dep!=='undefined'&&dep.blown))return[];
  const L=[];if(!twr.down)L.push({x:RTWR.mast.x,y:RTWR.mast.y,n:'RADIO TOWER'});if(!pwr.cut)L.push({x:PSTN.panel.x,y:PSTN.panel.y,n:'POWER'});return L;
}
// the report's sentence about the two (progress.js's showAAR)
function siteReport(){return`Optional targets: ${twr.down?'the radio tower is down':'the radio tower still stands'}; ${pwr.cut?'the power was cut':pwr.teamDone?'the power was cut, but they got it back on':'the power stayed on'}.`;}
// what a save keeps (save.js through depot.js's depSave) and puts back
function siteSave(){return{cut:!!pwr.cut,fixed:!!pwr.teamDone,down:!!twr.down};}
function siteRestore(d){
  if(!d)return;
  pwr.teamDone=!!d.fixed;
  if(d.down)twrDown(true);
  if(d.cut){pwr.cut=true;pwr.cutT=simT;pwr.teamAt=simT+SITE.repair.wait;}
  siteNight();
}

/* ---------- the ground (scene.js's drawGround, after depotPaint) ---------- */
function sitePaint(g,q,M,avoid){
  const P=PSTN,R=RTWR,r=rng(1451),X0=P.x0+8,Y0=P.y0+8,PW=P.x1-P.x0-16,PH=P.y1-P.y0-16;
  // south of the canal the yard's paving ends at the old edge: scrub from there east, round the station (green, so post.js's
  // surfaces lay grass on it and siteBuild plants tufts), mud carried onto the paving along it, a worn path from the
  // footbridge and the east pipe to the cut in the station's fence
  const edge=y=>1004+12*Math.sin(y/41)+7*Math.sin(y/13+1.3),scrub=c=>{c.beginPath();c.moveTo(W,150);for(let y=150;y<=H;y+=5)c.lineTo(edge(y),y);c.lineTo(W,H);c.closePath();};
  for(const c of[g,q]){scrub(c);c.fillStyle=c===g?'#2a3527':'rgb(196,196,196)';c.fill();}
  g.save();scrub(g);g.clip();
  for(let i=0;i<5200;i++){g.fillStyle=r()<.5?'rgba(255,255,255,.026)':'rgba(0,0,0,.1)';g.fillRect(1000+r()*(W-1000),150+r()*(H-150),r()*1.8+.4,r()*1.8+.4);}
  for(let i=0;i<22;i++){const x=1000+r()*(W-1000),y=150+r()*(H-150),rad=30+r()*80,gr=g.createRadialGradient(x,y,0,x,y,rad);gr.addColorStop(0,'rgba(0,0,0,.13)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.beginPath();g.arc(x,y,rad,0,7);g.fill();}
  PAVE.field(g,1000,150,W,H,1456,(x,y)=>x<edge(y)+20||(x>P.x0-16&&x<P.x1+16&&y>P.y0-16&&y<P.y1+16)||PAVE.hit(avoid,x,y,16));
  GM.track(g,[[1455,152],[1448,214],[1376,262],[1136,270],[1120,298]],15,'#474a45');GM.track(g,[[1185,152],[1172,226],[1130,270]],13,'#474a45');
  g.restore();
  PAVE.mud(g,880,150,124,H-150,'r',1459);
  // the station: a kerbed pad of slabs inside the fence, the transformers' gravel bed with its yellow line and warning, the
  // buildings' floors, the lane in from the gate, a service line, the doors' thresholds
  const av2=avoid.concat([{x:1150,y:370,w:246,h:182},{x:1180,y:660,w:200,h:150},{x:1420,y:382,w:70,h:140}]);
  GM.slab(g,q,X0,Y0,PW,PH,{col:'#454a53',joint:40,kerb:true,seed:1452});PAVE.pave(g,q,X0,Y0,PW,PH,{seed:1453,avoid:av2,pud:.07});PAVE.mud(g,X0,Y0,PW,PH,'tblr',1454);
  g.fillStyle='#4b4f4c';g.fillRect(1150,370,246,182);q.fillStyle='rgb(186,186,186)';q.fillRect(1150,370,246,182);
  for(let i=0;i<2000;i++){g.fillStyle=r()<.5?'rgba(255,255,255,.04)':'rgba(0,0,0,.12)';g.fillRect(1150+r()*246,370+r()*182,1.2,1.2);}
  g.strokeStyle='#6a717a';g.lineWidth=2.4;g.strokeRect(1151.2,371.2,243.6,179.6);GM.rect(M,1155,375,236,172,GM.yellow,1.3);GM.text(M,'DANGER  HIGH VOLTAGE',1273,559,6.5,GM.yellow);
  for(const[x,y,w,h]of[[1180,660,200,150],[1420,382,70,140]]){g.fillStyle='#383d44';g.fillRect(x,y,w,h);q.fillStyle='rgb(150,150,150)';q.fillRect(x,y,w,h);}
  GM.road(g,q,[[edge(545)-4,545],[P.x0+4,545]],40,{L:M});
  GM.line(M,[[P.x0+10,519],[1096,519]],1.4,GM.white);GM.line(M,[[P.x0+10,571],[1096,571]],1.4,GM.white);GM.arrow(M,1082,545,0,20);
  GM.hatch(M,P.x0,P.gate.y0,8,P.gate.y1-P.gate.y0,GM.yellow,8);
  GM.line(M,[[1080,600],[1400,600]],1.3,GM.yellow,[9,9]);
  GM.line(M,[[1220,647],[1260,647]],2,GM.yellow);GM.line(M,[[1393,750],[1393,790]],2,GM.yellow);GM.line(M,[[1440,535],[1480,535]],2,GM.yellow);
  // the tower's compound: a kerbed pad, the hut's floor, a yellow box round the mast, the road in from the runway
  const CX=R.x0+10,CY=R.y0+10,CW=R.x1-R.x0-20,CH=R.y1-R.y0-20,av3=avoid.concat([{x:1195,y:-666,w:100,h:60}]);
  GM.slab(g,q,CX,CY,CW,CH,{col:'#474c54',joint:40,kerb:true,seed:1457});PAVE.pave(g,q,CX,CY,CW,CH,{seed:1458,avoid:av3,pud:.07});
  g.fillStyle='#383d44';g.fillRect(1195,-666,100,60);q.fillStyle='rgb(150,150,150)';q.fillRect(1195,-666,100,60);
  GM.rect(M,R.mast.x-30,R.mast.y-30,60,60,GM.yellow,1.6);GM.hatch(M,R.mast.x-30,R.mast.y+30,60,7,GM.yellow,8);
  GM.line(M,[[1225,-593],[1265,-593]],2,GM.yellow);
  GM.road(g,q,[[1325,ROAD.y0-3],[1325,R.y1-2]],40,{L:M});GM.line(M,[[1307,R.y1+8],[1343,R.y1+8]],2.2,GM.white);
  GM.track(g,[[790,-590],[930,-560],[1060,-588],[1146,-570]],22,'#343a41');   // a worn way from the depot's east side to the gap in the compound's wall
  // the east gate: a stop line, hatching under the boom
  GM.line(M,[[1426,ROAD.y0+10],[1426,ROAD.y1-10]],2.6,GM.white);GM.hatch(M,1450,ROAD.y0+8,10,ROAD.y1-ROAD.y0-16,GM.yellow,8);
  GM.text(M,'STOP',1408,ROAD.y0+34,9,GM.white,-Math.PI/2);GM.text(M,'STOP',1408,ROAD.y1-34,9,GM.white,-Math.PI/2);
}

/* ---------- the look (scene.js's buildWorld, once): the power line's pylons, the mast's searchlight, the scrub's tufts ---------- */
const SITE_X=typeof THREE!=='undefined'?new THREE.Vector3(1,0,0):null,SITE_V=typeof THREE!=='undefined'?new THREE.Vector3():null;
function siteBuild(){
  SITE_M.mast=objs.find(o=>o.kind==='relay'&&o.twr)||null;
  // the power line from the station to the depot: lattice pylons with two cross-arms, three wires sagging between them
  {const B=propBatch(),st='#59626a',st2='#4a5259',Hh=78,P=PYLONS,N=P.length,tips=[],half=y=>7.5-5.6*y/Hh;
   P.forEach(([x,z],i)=>{
     const a=P[Math.max(0,i-1)],b=P[Math.min(N-1,i+1)],dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz)||1,px=-dz/L,pz=dx/L,pts=[];   // (px, pz: across the line)
     for(const sx of[-1,1])for(const sz of[-1,1]){B.bar('s',st,[x+sx*half(0),0,z+sz*half(0)],[x+sx*half(Hh),Hh,z+sz*half(Hh)],1.1,{ao:[0,10,.3]});B.box('m','#6d7278',4.2,1.6,4.2,x+sx*half(0),.8,z+sz*half(0));}
     const K=6;for(let k=0;k<K;k++){const y0=k*Hh/K,y1=(k+1)*Hh/K,s0=half(y0),s1=half(y1),d=k%2?1:-1;
       B.bar('s',st2,[x-d*s0,y0,z+s0],[x+d*s1,y1,z+s1],.45,{ao:false});B.bar('s',st2,[x+d*s0,y0,z-s0],[x-d*s1,y1,z-s1],.45,{ao:false});B.bar('s',st2,[x+s0,y0,z+d*s0],[x+s1,y1,z-d*s1],.45,{ao:false});B.bar('s',st2,[x-s0,y0,z-d*s0],[x-s1,y1,z+d*s1],.45,{ao:false});
       if(k){B.box('s',st2,s0*2,.45,.45,x,y0,z+s0,{ao:false});B.box('s',st2,s0*2,.45,.45,x,y0,z-s0,{ao:false});B.box('s',st2,.45,.45,s0*2,x+s0,y0,z,{ao:false});B.box('s',st2,.45,.45,s0*2,x-s0,y0,z,{ao:false});}}
     for(const[y,w]of[[56,15],[68,10]]){B.bar('s',st,[x-px*w,y,z-pz*w],[x+px*w,y,z+pz*w],.9,{ao:false});
       for(const s of[-1,1]){B.bar('s',st2,[x+px*w*s,y,z+pz*w*s],[x+px*2*s,y+7,z+pz*2*s],.4,{ao:false});B.cyl('m','#8e979c',.5,.5,3,x+px*w*s,y-1.5,z+pz*w*s,6,{ao:false});if(y===56)pts.push([x+px*w*s,y-3,z+pz*w*s]);}}
     B.box('s',st,.5,3,.5,x,Hh+.5,z,{ao:false});pts.push([x,Hh+1.6,z]);tips.push(pts);});
   const wire=(a,b,sg)=>{const L=Math.hypot(b[0]-a[0],b[2]-a[2]),sag=sg??L*.045,n=8;let p=a;for(let k=1;k<=n;k++){const t=k/n,q=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t-sag*4*t*(1-t),a[2]+(b[2]-a[2])*t];B.bar('s','#15181c',p,q,.3,{ao:false});p=q;}};
   for(let i=1;i<N;i++)for(let k=0;k<3;k++)wire(tips[i-1][k],tips[i][k]);
   wire(tips[0][0],[1298,24,393],3);wire(tips[0][1],[1310,24,393],3);                 // down to the transformers
   wire(tips[N-1][0],[722,34,-600],2);wire(tips[N-1][1],[722,34,-612],2);            // and into the depot's east wall
   B.flush(scene);}
  // the mast's searchlight: a lamp on its work platform (it leans with the mast), a cone of light down to a pool on the ground
  if(SITE_M.mast&&SITE_M.mast.mesh){
    const S=SITE.beam,hd=new T.Mesh(new T.BoxGeometry(3.4,2.6,2.6),new T.MeshBasicMaterial({color:0xfff1c8,toneMapped:false}));hd.position.set(0,S.h,0);SITE_M.mast.mesh.add(hd);SITE_M.head=hd;
    const cg=new T.ConeGeometry(1,1,24,1,true);cg.rotateZ(Math.PI/2);cg.translate(.5,0,0);
    const cv=document.createElement('canvas');cv.width=4;cv.height=128;const x=cv.getContext('2d'),gr=x.createLinearGradient(0,0,0,128);
    gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.25,'rgba(255,255,255,.45)');gr.addColorStop(1,'rgba(255,255,255,.12)');x.fillStyle=gr;x.fillRect(0,0,4,128);
    const beam=new T.Mesh(cg,new T.MeshBasicMaterial({map:new T.CanvasTexture(cv),color:0xfff1c8,transparent:true,opacity:.11,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,toneMapped:false,fog:false}));
    beam.renderOrder=2;beam.frustumCulled=false;beam.visible=false;scene.add(beam);SITE_M.beam=beam;
    const pv=document.createElement('canvas');pv.width=pv.height=128;const y=pv.getContext('2d'),pg=y.createRadialGradient(64,64,0,64,64,64);
    pg.addColorStop(0,'rgba(255,255,255,1)');pg.addColorStop(.7,'rgba(255,255,255,.85)');pg.addColorStop(.92,'rgba(255,255,255,.35)');pg.addColorStop(1,'rgba(255,255,255,0)');y.fillStyle=pg;y.fillRect(0,0,128,128);
    const pool=new T.Mesh(new T.PlaneGeometry(2,2),new T.MeshBasicMaterial({map:new T.CanvasTexture(pv),color:0xfff1c8,transparent:true,opacity:.34,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false,fog:false}));
    pool.rotation.x=-Math.PI/2;pool.scale.setScalar(S.R);pool.renderOrder=1;pool.visible=false;scene.add(pool);SITE_M.pool=pool;
  }
  if(typeof scrubTufts==='function')scrubTufts(scene,gcan,{x0:0,x1:W,y0:TOP,y1:H},GS,4313,objs,300);   // (grass tufts and ferns wherever the ground's green: terrain.js)
}
