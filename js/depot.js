/* Depot 9, Level 3 since the rework (docs/rework-draft.md; Bryan, round 2: "let's just make it one building. A weapons lab and
   production area. Steal classified intel (optional)... and the blow up the weapon production (primary)"; then: "when the C4
   objectives are complete, alarms are restored and backup arrives in 1 minute. The player can do the optional lab before or
   after the c4 objectives - but it would be easier to do them first without the alarm").
   The map south of the road is as it was; the building, the line and the train are map.js's (DEP, DEP_ZONE). Here:
   - the night from the operations map's ledger (ops.js): power cut, every lamp dark and their men on torches; comms cut, a
     radio call brings nobody (waves.js's outage, hunt.js's callIn) until the line goes up;
   - the building's own men (mission.js's group 4, depSpecs);
   - two remote charges on the line (c4.js): MOTORS and WARHEADS; once both are set, DETONATE (#depDet) sets them off when the
     player chooses; the line goes up in a chain;
   - then the alarm: the base's comms come back, the siren, everyone alerted to the hall, and backup in DEP_T.backup s
     (the chip at the top, #outChip); then eight men in from the east;
   - the objective box (depObjUI) and its arrow (depTarget); the lab below and the train come next (depot steps 4 and 5).
   dep: {set:{motors,warheads}, blown, blowT, alarmT, backup}. ---------- */
const DEP_T={chain:1.6,alarm:2.2,backup:60};
const dep={set:{},blown:false,blowT:-99,alarmT:-99,backup:null,in:false};
const depOn=()=>DEPOT&&LEVEL===3&&MAPID==='out';
function resetDepot(){if(typeof labReset==='function')labReset();Object.assign(dep,{set:{},blown:false,blowT:-99,alarmT:-99,backup:null,in:false,said:{},chain:null,warned:0,torchT:0});depDetBtn();}

/* ---------- the night: power and comms from the ledger ---------- */
function depNight(){   // at the start (from waves.js's landing end, and a Continue)
  const pw=typeof ops==='undefined'||!!ops.power,cm=typeof ops==='undefined'||!!ops.comms;
  outage={t0:simT,comms:!cm,lights:!pw,dep:true};
  depDark(pw);
}
function depDark(on){   // every lamp on the big map off (not only the front's), the floodlights and the searchlight dead, torches on
  darkFront(on);
  for(const L of lamps){L.off=!!on;if(L.head)L.head.material.color.setHex(on?0x1c1f22:L.c);}
  if(on)for(const e of enemies)if(!e.dead&&!e.dog&&typeof torchOn==='function')torchOn(e);
}

/* ---------- the building's men (mission.js's groupSpecs(4)) ---------- */
function depSpecs(){
  const Z=DEP_ZONE,g=[];
  g.push([110,-570,()=>hostile('E50',110,-570,{name:'Patrol',zone:Z,route:[{x:410,y:-570},{x:110,y:-570}],ri:0,waitT:0,jumpy:false})],
    [130,-584,()=>hostile('E51',130,-584,{name:'Patrol',zone:Z,route:[{x:420,y:-584},{x:130,y:-584}],ri:0,waitT:0,jumpy:false})],
    [560,-590,()=>hostile('E52',560,-590,{zone:Z,ang:Math.PI/2,jumpy:false})],
    [740,-560,()=>hostile('E53',740,-560,{zone:{x0:720,x1:800,y0:-640,y1:-470},ang:Math.PI/2,jumpy:false})],
    [460,-700,()=>hostile('E54',460,-700,{name:'Patrol',zone:{x0:400,x1:960,y0:-715,y1:-685},route:[{x:900,y:-700},{x:460,y:-700}],ri:0,waitT:0,jumpy:false})]);
  return g;
}

/* ---------- the charges ---------- */
const DEP_C4=[{k:'motors',x:220,y:-590},{k:'warheads',x:384,y:-590}];
function depSites(){   // two things to use on the big map (interior.js's ACTS, through c4.js), made once per reset
  for(let i=ACTS.length-1;i>=0;i--)if(ACTS[i].depC4)ACTS.splice(i,1);
  for(const s of DEP_C4){
    c4Site({id:'c4-'+s.k,map:'out',x:s.x,y:s.y,r:16,remote:true,label:`${s.k.toUpperCase()} · PLANT C4`,avail:()=>DEPOT&&LEVEL===3&&!dep.blown&&!dep.set[s.k]});
    ACTS[ACTS.length-1].depC4=s.k;
  }
}
function depTick(dt){
  if(!depOn()||state!=='play')return;
  useTick(dt);   // (the things to use on the big map: the charges, the lift: interior.js)
  for(const s of DEP_C4)if(!dep.set[s.k]&&c4s.some(c=>c.site.id==='c4-'+s.k)){dep.set[s.k]=true;depSet(s.k);}
  if(dep.chain)for(let i=dep.chain.length-1;i>=0;i--){const p=dep.chain[i];if(simT<p.at)continue;dep.chain.splice(i,1);explode(p.x,p.y,players[0],false,62,110);tankFires.push({x:p.x,y:p.y,r:20,t0:simT,puffs:[],emit:0});shake(1);}
  if(dep.blown&&dep.alarmT<0&&simT-dep.blowT>=DEP_T.alarm)depAlarm();
  if(outage&&outage.dep&&!outage.lights&&(dep.torchT=(dep.torchT||0)-dt)<=0){dep.torchT=.5;for(const e of enemies)if(!e.dead&&!e.dog&&!e.torch)torchOn(e);}   // (men who turn up later get theirs too)
  if(dep.backup&&!dep.backup.came){
    const left=dep.backup.at-simT;
    if(left<=0)depBackup();
  }
  if(!dep.in&&players.some(p=>alive(p)&&inZone(p,DEP_ZONE))){dep.in=true;if(!dep.blown)banner('The production floor. Plant C4 on the MOTORS and the WARHEADS stations.',3400);}
  depHud();
}
function depSet(k){
  const n=Object.keys(dep.set).length;
  if(n<2)banner(`${k==='motors'?'Motors':'Warheads'} charge set. Now the ${k==='motors'?'WARHEADS':'MOTORS'}.`,2800);
  else{banner('Both charges set. Get clear of the line, then DETONATE.',3400);}
  depDetBtn();updateObjUI();
}
function depDetBtn(){
  const b=$('#depDet');if(!b)return;b.hidden=!(depOn()&&state==='play'&&!dep.blown&&Object.keys(dep.set||{}).length>=2);
}
function depDetonate(){
  if(!depOn()||dep.blown||Object.keys(dep.set).length<2)return;
  const near=players.filter(p=>alive(p)&&DEP_C4.some(s=>hyp(p.x-s.x,p.y-s.y)<C4.R+10));
  if(near.length&&!dep.warned){dep.warned=simT;banner(`${near.map(p=>p.name).join(' and ')} ${near.length>1?'are':'is'} too close. Tap DETONATE again to blow it anyway.`,3000);return;}
  if(dep.warned&&simT-dep.warned>6&&near.length){dep.warned=simT;banner('Still too close. Tap again to blow it.',2600);return;}
  dep.blown=true;dep.blowT=simT;depDetBtn();
  c4Detonate(s=>!!s.id&&s.id.startsWith('c4-'));
  // the chain down the line: every station and the belt between, the racks after
  const pts=[...[0,1,2,3].map(i=>({x:121+i*82,y:-634})),{x:170,y:-525},{x:330,y:-525}];
  dep.chain=pts.map((p,i)=>({...p,at:simT+.15+i*DEP_T.chain/pts.length}));   // (game time: depTick)
  for(const o of objs)if(o.kind==='machine'||o.kind==='mrack'){o.wrecked=true;if(o.meshes)for(const m of o.meshes){m.rotation.z=(Math.random()-.5)*.25;if(m.material&&m.material.color)m.material=depBurnt(m.material);}}
  bigText('Production line destroyed','complete');
  objCompleted(1);updateObjUI();
}
function depBurnt(mat){const m=mat.clone();m.color.multiplyScalar(.28);if(m.emissive)m.emissive.setHex(0);return m;}
function depAlarm(){   // Bryan: "when the C4 objectives are complete, alarms are restored and backup arrives in 1 minute"
  dep.alarmT=simT;if(outage)outage.comms=true;
  const x=(DEP.x0+DEP.x1)/2,y=(DEP.y0+DEP.y1)/2;
  if(typeof sfxPA==='function')sfxPA(x,y);setTimeout(()=>{if(state==='play'&&typeof sfxSiren==='function')sfxSiren(x,y);},1200);
  notice('Their alarm is back','"All units, the production hall! Backup is on its way."',5200);
  for(const e of enemies)if(!e.dead&&!e.surr&&!e.mon)alertOne(e,{x,y:-560},false);
  raiseAlert(5,'radio',false);
  dep.backup={at:simT+DEP_T.backup,came:false};
  setTimeout(()=>{if(state==='play'&&depOn())banner('Backup in one minute. Get to the train, north of the building.',3600);},2600);
}
function depBackup(){   // eight men in from the east end of the road and of the platform, hunting
  dep.backup.came=true;
  const ups=players.filter(p=>alive(p)),cx=ups.length?ups.reduce((a,p)=>a+p.x,0)/ups.length:500,cy=ups.length?ups.reduce((a,p)=>a+p.y,0)/ups.length:-560,lk={x:cx,y:cy};
  const spots=[[972,-262],[972,-288],[972,-312],[950,-276],[972,-640],[972,-668],[950,-650],[950,-300]];
  let first=null;
  for(const[i,[x,y]]of spots.entries()){
    if(!isFree(x,y))continue;
    const u=hostile('B'+(60+i),x,y,{ang:Math.atan2(cy-y,cx-x)});alertOne(u,lk,false);
    Object.assign(u,{hunt:'push',huntT0:simT,sawT:-99,zone:{x0:0,x1:W,y0:TOP,y1:-180},grp:4});if(groups[4])groups[4].push(u);
    if(outage&&outage.lights===false&&typeof torchOn==='function')torchOn(u);first=first||u;
  }
  enemies=units.filter(u=>u.side==='E');
  banner('Their backup is here!',2400);if(first){bark(first,'backup',true);}if(typeof chatReinf==='function')chatReinf();
}
function depHud(){   // the backup's clock in the chip at the top (waves.js's #outChip)
  const c=$('#outChip');if(!c)return;
  const b=dep.backup,on=depOn()&&state==='play'&&b&&!b.came;
  if(!on){if(dep.blown||outage&&outage.dep){c.hidden=true;}return;}
  c.hidden=false;const left=Math.max(0,Math.ceil(b.at-simT)),t=`Backup · ${Math.floor(left/60)}:${String(left%60).padStart(2,'0')}`;if(c.textContent!==t)c.textContent=t;
}

/* ---------- the objective box and its arrow (mission.js's updateObjUI, objTarget) ---------- */
const DEP_OBJ=['Destroy the production line (C4)','Optional: steal the intel (the lab below)','Get to the train (north)'];
function depObjUI(el){
  const n=Object.keys(dep.set).length;
  const now=!dep.blown?(n<2?`Plant C4 on the MOTORS and the WARHEADS (${n}/2)`:'Get clear of the line, then DETONATE'):'Get to the train, north of the building';
  el.querySelector('b').textContent=dep.blown?'Objective 2/2':'Objective 1/2';el.querySelector('span').textContent=now;
  const done=[dep.blown,!!(typeof ops!=='undefined'&&ops.intel),false];
  el.querySelector('ol').innerHTML=DEP_OBJ.map((t,i)=>`<li class="${done[i]?'done':''}${(i===0&&!dep.blown)||(i===2&&dep.blown)?' now':''}">${t}</li>`).join('');
  el.hidden=state!=='play';
}
function depTarget(){
  if(!dep.blown){const s=DEP_C4.find(s=>!dep.set[s.k]);if(s)return{x:s.x,y:s.y,n:s.k.toUpperCase()};return{x:300,y:-450,n:'GET CLEAR'};}
  return{x:680,y:-712,n:'TRAIN'};
}

/* ---------- the look: the floors, the platform and the rails (scene.js's ground painting) ---------- */
function depotPaint(g,q){
  if(!DEPOT)return;
  const D=DEP;
  // the building's concrete floor, worn lanes and the line's yellow safety band
  g.fillStyle='#4f5355';g.fillRect(D.x0,D.y0,D.x1-D.x0,D.y1-D.y0);q.fillStyle='rgb(120,120,120)';q.fillRect(D.x0,D.y0,D.x1-D.x0,D.y1-D.y0);
  g.strokeStyle='rgba(0,0,0,.2)';g.lineWidth=1;for(let x=D.x0;x<D.x1;x+=30){g.beginPath();g.moveTo(x+.5,D.y0);g.lineTo(x+.5,D.y1);g.stroke();}
  for(let y=D.y0;y<D.y1;y+=30){g.beginPath();g.moveTo(D.x0,y+.5);g.lineTo(D.x1,y+.5);g.stroke();}
  g.fillStyle='rgba(228,182,40,.75)';g.fillRect(84,-600,350,2.4);g.fillRect(84,-664,350,2.4);
  g.fillStyle='rgba(30,30,30,.35)';g.fillRect(560,-480,70,180);   // the truck lane out of the bay door
  // the platform: pale concrete with a yellow edge
  g.fillStyle='#6a6c6a';g.fillRect(380,-722,600,42);q.fillStyle='rgb(140,140,140)';q.fillRect(380,-722,600,42);
  g.fillStyle='rgba(228,182,40,.85)';g.fillRect(380,-724,600,2.6);
  // the rails: ballast, sleepers, two steel lines running off east
  g.fillStyle='#3a3530';g.fillRect(0,-756,W,36);
  g.fillStyle='#4a3d30';for(let x=0;x<W;x+=9)g.fillRect(x,-752,4,28);
  g.fillStyle='#9aa0a4';g.fillRect(0,-745,W,1.6);g.fillRect(0,-731,W,1.6);
  // painted words by the doors
  g.save();g.fillStyle='rgba(230,230,220,.55)';g.font='bold 11px sans-serif';g.textAlign='center';g.fillText('BAY C',595,-490);g.fillText('PLATFORM',625,-690);g.restore();
}

/* ---------- the look: the line's stations, the belt, the missile racks, the lift, the train (scene.js's buildWorld) ---------- */
let DM=null;
function depMats(){
  if(DM)return DM;
  const S=(c,r,m,e)=>new T.MeshStandardMaterial({color:c,roughness:r,metalness:m||0,emissive:e||0});
  DM={steel:S(0x6d757b,.45,.6),dark:S(0x24282c,.6,.5),yellow:S(0xc79a2a,.6,.2),olive:S(0x4a5238,.75,.2),white:S(0xd7d8d2,.5,.2),red:S(0x8c1f17,.6,.2),
    tarp:S(0x3c4232,.95),rail:S(0x8a9096,.4,.7),screen:new T.MeshBasicMaterial({color:0x1a2a2e,toneMapped:false}),wood:S(0x6a5236,.9),
    reefer:S(0xbfc4c2,.55,.3),loco:S(0x2f3338,.55,.5),rust:S(0x6b3c22,.85,.3),glass:new T.MeshStandardMaterial({color:0x1a2026,roughness:.15,metalness:.6})};
  return DM;
}
function depMissile(x,y,z,len,ry,M){   // a finished missile lying on its side: body, warhead, fins
  const g=new T.Group();g.position.set(x,y,z);g.rotation.y=ry||0;scene.add(g);if(meshOwner)(meshOwner.meshes=meshOwner.meshes||[]).push(g);
  const b=new T.Mesh(new T.CylinderGeometry(2.4,2.4,len,12),M.white);b.rotation.z=Math.PI/2;g.add(b);
  const w=new T.Mesh(new T.ConeGeometry(2.4,7,12),M.olive);w.rotation.z=-Math.PI/2;w.position.x=len/2+3.5;g.add(w);
  const band=new T.Mesh(new T.CylinderGeometry(2.5,2.5,1.6,12),M.red);band.rotation.z=Math.PI/2;band.position.x=len/2-3;g.add(band);
  for(let k=0;k<4;k++){const f=new T.Mesh(new T.BoxGeometry(5,.4,4),M.dark);f.position.set(-len/2+2,Math.cos(k*Math.PI/2)*3,Math.sin(k*Math.PI/2)*3);f.rotation.x=k*Math.PI/2;g.add(f);}
  g.traverse(m=>{if(m.isMesh){m.castShadow=true;m.receiveShadow=true;}});return g;
}
function depotMesh(o,cx,cz,len,th,ry,hz){
  if(!DEPOT)return;const M=depMats();
  if(o.kind==='machine'){   // a station of the line: a steel cabinet, a press or a hopper on top by its job, a dark screen, pipes
    addMesh(new T.BoxGeometry(o.w,22,o.h),M.steel,cx,11,cz);
    addMesh(new T.BoxGeometry(o.w+2,2,o.h+2),M.yellow,cx,1,cz);
    if(o.name==='motors'){const c=addMesh(new T.CylinderGeometry(9,9,o.w-10,16),M.dark,cx,29,cz);c.rotation.z=Math.PI/2;}
    else if(o.name==='warheads'){addMesh(new T.BoxGeometry(o.w-14,10,o.h-10),M.olive,cx,27,cz);for(const s of[-1,1])addMesh(new T.ConeGeometry(4,7,10),M.olive,cx+s*10,35,cz);}
    else if(o.name==='casing'){addMesh(new T.CylinderGeometry(6,10,12,12),M.dark,cx,28,cz);}
    else{addMesh(new T.BoxGeometry(o.w-18,8,o.h-12),M.dark,cx,26,cz);}
    addMesh(new T.BoxGeometry(14,8,.6),M.screen,cx-o.w/2+12,16,cz+o.h/2+.4);
    addMesh(new T.CylinderGeometry(1.2,1.2,40,8),M.rust,cx+o.w/2-4,36,cz-o.h/2+3);
    const lbl=depLabel(o.name.toUpperCase());lbl.position.set(cx,24,cz+o.h/2+.7);scene.add(lbl);if(meshOwner)(meshOwner.meshes=meshOwner.meshes||[]).push(lbl);
  }else if(o.kind==='conveyor'){   // the belt: a dark band on a steel frame, rollers, half-built missiles on it
    addMesh(new T.BoxGeometry(o.w,2,o.h),M.dark,cx,7,cz);addMesh(new T.BoxGeometry(o.w,6,o.h-2),M.steel,cx,3,cz);
    for(let x=o.x+30;x<o.x+o.w-20;x+=82)depMissile(x,10.5,cz,22,0,M);
  }else if(o.kind==='mrack'){   // a cradle frame with two finished missiles on it
    for(const s of[-1,1])addMesh(new T.BoxGeometry(o.w,1.4,1.4),M.yellow,cx,5,cz+s*(o.h/2-1));
    for(let k=0;k<4;k++)addMesh(new T.BoxGeometry(1.6,6,o.h),M.yellow,o.x+8+k*(o.w-16)/3,3,cz);
    depMissile(cx-4,8,cz-3,o.w-26,0,M);depMissile(cx-4,8,cz+3.5,o.w-26,0,M);
  }else if(o.kind==='liftshaft'){   // the lift down to the lab: a steel cage, its gate on the south side, a lit panel
    addMesh(new T.BoxGeometry(o.w,2,o.h),M.yellow,cx,1,cz);
    for(const[dx,dz]of[[-1,-1],[1,-1],[-1,1],[1,1]])addMesh(new T.BoxGeometry(2,40,2),M.steel,cx+dx*(o.w/2-1),20,cz+dz*(o.h/2-1));
    addMesh(new T.BoxGeometry(o.w,2,o.h),M.steel,cx,40,cz);
    for(const s of[-1,1])addMesh(new T.BoxGeometry(o.w-4,36,.6),M.dark,cx,19,cz+s*(o.h/2-1));
    addMesh(new T.BoxGeometry(.6,36,o.h-4),M.dark,cx-o.w/2+1,19,cz);addMesh(new T.BoxGeometry(.6,36,o.h-4),M.dark,cx+o.w/2-1,19,cz);
    addMesh(new T.BoxGeometry(4,6,1),new T.MeshBasicMaterial({color:0x7fd0ff,toneMapped:false}),cx+o.w/2-8,14,cz+o.h/2+.8);
  }else if(o.kind==='tcar'){depCar(o,cx,cz,M);}
}
function depLabel(txt){   // a stencilled name on a station's front
  const c=document.createElement('canvas');c.width=128;c.height=32;const x=c.getContext('2d');x.fillStyle='rgba(0,0,0,0)';x.fillRect(0,0,128,32);
  x.fillStyle='#e8c040';x.font='bold 20px sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(txt,64,17);
  return new T.Mesh(new T.PlaneGeometry(22,5.5),new T.MeshStandardMaterial({map:new T.CanvasTexture(c),transparent:true,roughness:.8,depthWrite:false}));
}
// the train (Bryan: "similar to FF7's Midgar train" in mood: our own heavy industrial night train, riveted and dirty, a lit cab,
// a single headlamp, steam off the reefer's vents): bogies on the rails, each car its own build
function depCar(o,cx,cz,M){
  const L=o.w,D=o.h;
  for(const s of[-1,1]){addMesh(new T.BoxGeometry(18,5,D-4),M.dark,cx+s*(L/2-14),4,cz);for(const w of[-5,5])for(const z of[-1,1]){const wh=addMesh(new T.CylinderGeometry(3.6,3.6,1.6,14),M.dark,cx+s*(L/2-14)+w,3.6,cz+z*(D/2-3));wh.rotation.x=Math.PI/2;}}
  addMesh(new T.BoxGeometry(L,2.4,D),M.dark,cx,8,cz);
  if(o.car==='loco'){
    addMesh(new T.BoxGeometry(L-26,22,D-2),M.loco,cx-10,20,cz);
    addMesh(new T.BoxGeometry(26,30,D),M.loco,cx+L/2-13,24,cz);   // the cab at the front (east)
    for(const s of[-1,1])addMesh(new T.BoxGeometry(12,8,.4),new T.MeshBasicMaterial({color:0xffb860,toneMapped:false}),cx+L/2-13,30,cz+s*(D/2+.3));   // the cab's lit windows
    for(let k=0;k<5;k++)addMesh(new T.BoxGeometry(2,1,D),M.rust,cx-L/2+16+k*12,31.4,cz);
    addMesh(new T.CylinderGeometry(3,3.6,10,10),M.dark,cx-L/2+20,36,cz);
    addMesh(new T.CylinderGeometry(3,3,1,14),new T.MeshBasicMaterial({color:0xfff2c8,toneMapped:false}),cx+L/2+.6,20,cz).rotation.z=Math.PI/2;   // the headlamp
    addMesh(new T.BoxGeometry(6,6,D+2),M.red,cx+L/2-2,10,cz);
  }else if(o.car==='flat'){   // tarped missiles on cradles
    addMesh(new T.BoxGeometry(L-6,1.4,D),M.wood,cx,10,cz);
    const t=addMesh(new T.CylinderGeometry(D/2-2,D/2-2,L-14,10,1,false,0,Math.PI),M.tarp,cx,11,cz);t.rotation.z=Math.PI/2;t.rotation.y=Math.PI;
    for(const s of[-1,1])addMesh(new T.BoxGeometry(1,12,D-2),M.yellow,cx+s*(L/2-10),15,cz);
  }else if(o.car==='reefer'){   // the refrigerated car, BAY C: pale ribbed box, a cooling unit, its cold door on the south side
    addMesh(new T.BoxGeometry(L-4,26,D),M.reefer,cx,22,cz);
    for(let x=-L/2+8;x<L/2-6;x+=8)addMesh(new T.BoxGeometry(.8,25,D+.6),M.steel,cx+x,22,cz);
    addMesh(new T.BoxGeometry(16,10,D-6),M.dark,cx-L/2+12,40,cz);
    addMesh(new T.BoxGeometry(22,20,.8),M.steel,cx,20,cz+D/2+.5);addMesh(new T.BoxGeometry(2,8,1.2),M.dark,cx+8,20,cz+D/2+1);
    const lbl=depLabel('BAY C');lbl.position.set(cx-22,28,cz+D/2+.6);scene.add(lbl);if(meshOwner)(meshOwner.meshes=meshOwner.meshes||[]).push(lbl);
  }else{   // the guard van
    addMesh(new T.BoxGeometry(L-4,22,D),M.rust,cx,19,cz);
    addMesh(new T.BoxGeometry(L/2,8,D-6),M.rust,cx,34,cz);
    for(const s of[-1,1])addMesh(new T.BoxGeometry(8,6,.4),new T.MeshBasicMaterial({color:0xffc070,toneMapped:false}),cx+s*14,22,cz+D/2+.3);
  }
}

/* ---------- the start, the hint line, the button ---------- */
function depIntro(){   // ashore: the camera up to the building and back, and what the night is like (from the ledger)
  const back={x:camT.x,z:camT.z,zoom},to={x:390,z:-560,zoom:Math.max(zoom,1.6)};
  camPan={from:{...back},to,t:0,dur:1.6};
  notice('Depot 9 · the production line','Blow it up with C4. Optional: the intel in the lab below it. Out by the train.',4600);
  setTimeout(()=>{if(state!=='play'||!depOn())return;camPan={from:{x:camT.x,z:camT.z,zoom},to:back,t:0,dur:1.2};
    setTimeout(()=>{if(state!=='play'||!depOn()||!outage)return;
      const t=[!outage.lights?'every light is out':null,!outage.comms?'their radios reach nobody':null].filter(Boolean);
      if(t.length)notice('Power and comms are cut',`${t.join(', ').replace(/^./,c=>c.toUpperCase())}. They can't call for backup.`,5200);},1300);},3400);
}
function depHint(){
  const ups=players.filter(p=>alive(p)&&!p.offMap),north=ups.some(p=>p.y<CANAL.y0);
  if(dep.blown)return dep.backup&&!dep.backup.came?'The alarm is back and their backup is a minute out. Get to the train on the platform north of the building.':'Their backup is here. Get to the train on the platform north of the building.';
  const n=Object.keys(dep.set).length;
  if(n>=2)return'Both charges are set. Get everyone clear of the line, then tap DETONATE (bottom right). Once it goes up their alarm comes back.';
  if(dep.in)return'Plant C4 on the MOTORS and WARHEADS stations of the line: select a soldier and tap PLANT C4 by each. The lab below (the lift in the stores, east) is optional: easier before the alarm.';
  if(!north)return'Depot 9\'s production building is north, past the canal and the road. Ways over the canal: the bridge (guarded), the sewer pipe to the west, or the broken rail bridge to the east. It\'s dark: they carry torches.';
  return'The containers along the canal are the quiet way north. Wait for the jeep on the road to pass, then cross. The building\'s man door is at its south-west corner, west of the gate line; the bay door is east of it.';
}
function depBind(){const b=$('#depDet');if(b)b.addEventListener('click',()=>depDetonate());}
