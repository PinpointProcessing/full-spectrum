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
function resetDepot(){if(typeof labReset==='function')labReset();Object.assign(dep,{set:{},blown:false,blowT:-99,alarmT:-99,backup:null,in:false,said:{},chain:null,warned:0,torchT:0,ride:null,say:null,done:false});if(typeof document!=='undefined')document.body.classList.remove('depcine');depDetBtn();}

/* ---------- the night: power and comms from the ledger ---------- */
function depNight(){   // at the start (from waves.js's landing end, and a Continue)
  const pw=typeof ops==='undefined'||!!ops.power,cm=typeof ops==='undefined'||!!ops.comms;
  outage={t0:simT,comms:!cm,lights:!pw,dep:true};
  depDark(pw);
}
function depDark(on){   // every lamp on the big map off (not only the front's), the floodlights and the searchlight dead, torches on
  darkFront(on);if(typeof hemi!=='undefined'&&hemi&&MAPID==='out')hemi.userData.base=on?NIGHT.dark:NIGHT.hemi;   // (the grid down: the sky light dimmer, scene.js's NIGHT)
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
  if(dep.ride){depRideTick(dt);depHud();return;}   // (on the train: the ride and the ending)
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
  dep.backup.came=true;dep.backup.fought=true;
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
  GM.slab(g,q,D.x0,D.y0,D.x1-D.x0,D.y1-D.y0,{col:'#3c4249',joint:30,rough:170});   // (since v129 through post.js's GM; its roughness was 120, a polished floor that shone like foil)
  GM.hatch(g,84,-600,350,7,GM.yellow,7);g.fillStyle='rgba(214,170,42,.8)';g.fillRect(84,-664,350,2.4);            // the line's safety band, hatched on the walking side
  for(const o of objs)if(o.kind==='mrack')GM.rect(g,o.x-4,o.y-4,o.w+8,o.h+8,GM.yellow,1.3);                      // each missile rack in a painted bay
  GM.line(g,[[D.x0+16,-520],[D.mid-20,-520]],1.3,GM.white,[9,9]);GM.line(g,[[D.mid+20,-520],[D.x1-16,-520]],1.3,GM.white,[9,9]);GM.arrow(g,150,-532,0,22);GM.arrow(g,520,-532,Math.PI,22);   // a walkway down the hall
  GM.road(g,q,[[595,-300],[595,-468]],46);   // the truck lane out of the bay door
  // the platform: pale concrete with a yellow edge
  GM.slab(g,q,380,-722,600,42,{col:'#555a61',joint:30,rough:170});
  g.fillStyle='rgba(214,170,42,.9)';g.fillRect(380,-722,600,3);g.fillStyle='rgba(230,232,236,.5)';for(let x=384;x<978;x+=6)g.fillRect(x,-718,3,1.6);   // its yellow edge and a row of studs
  // the rails: ballast, sleepers, two steel lines running off east
  g.fillStyle='#2f2c29';g.fillRect(0,-756,W,34);
  g.fillStyle='#463a2d';for(let x=0;x<W;x+=9)g.fillRect(x,-752,4,28);
  g.fillStyle='#8f969c';g.fillRect(0,-745,W,1.6);g.fillRect(0,-731,W,1.6);
  // painted words by the doors
  g.save();g.fillStyle='rgba(230,230,220,.55)';g.font='bold 11px sans-serif';g.textAlign='center';g.fillText('BAY C',595,-490);g.fillText('PLATFORM',625,-690);g.restore();
}

/* ---------- the look: the line's stations, the belt, the missile racks, the lift, the train (scene.js's buildWorld) ---------- */
let DM=null;
function depMats(){
  if(DM)return DM;
  const S=(c,r,m,e)=>new T.MeshStandardMaterial({color:c,roughness:r,metalness:m||0,emissive:e||0});
  // (a colour here is light, not paint: since v129 these are what the paint reflects, about a third of what they were, so the
  //  line's steel and its white missiles no longer burn out under the hall's lamps)
  DM={steel:S(0x353b41,.5,.55),dark:S(0x14171a,.6,.5),yellow:S(0x7a560c,.6,.2),olive:S(0x282e1c,.75,.2),white:S(0x868882,.5,.2),red:S(0x5e120d,.6,.2),
    tarp:S(0x23281c,.95),rail:S(0x454a50,.4,.7),screen:new T.MeshBasicMaterial({color:0x1a2a2e,toneMapped:false}),wood:S(0x3e2f1e,.9),
    reefer:S(0x7a807e,.55,.3),loco:S(0x1c1f23,.55,.5),rust:S(0x40230f,.85,.3),glass:new T.MeshStandardMaterial({color:0x0e1216,roughness:.15,metalness:.6})};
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
  // (since v128, "The vehicles too": Kenney's diesel locomotive and wagons, models.js, stretched to each car's footprint with
  //  their bogies left round, in a heavy dark livery; our own loads on them: the tarped missiles, the cold car's door and its
  //  cooling unit. The hand-built train below is kept for when the model data isn't there.)
  const L=o.w,D=o.h,keep=n=>/^wheels/.test(n),MP=typeof modelPlace==='function'?modelPlace:null,E=Math.PI/2;
  if(MP&&o.car==='loco'&&MP('loco',cx-.16*L/2.62,0,cz,E,{s:[D/1.35,D/1.35,L/2.62],keep,tint:0x2f3e52,tintK:.94})){
    addMesh(new T.CylinderGeometry(2.6,2.6,1,14),new T.MeshBasicMaterial({color:0xfff2c8,toneMapped:false}),cx+L/2+.4,14,cz).rotation.z=E;   // the headlamp
    for(const s of[-1,1])addMesh(new T.BoxGeometry(.6,2,2),new T.MeshBasicMaterial({color:0x7a1510,toneMapped:false}),cx-L/2-.2,9,cz+s*7);return;}
  if(MP&&o.car==='flat'&&MP('flat',cx,0,cz,E,{s:[D/1.15,D/1.15,L/2.7],keep,tint:0x4a4f55,tintK:.8})){
    if(cx<700){for(const s of[-1,1]){addMesh(new T.BoxGeometry(9,7,D-9),M.wood,cx+s*(L/2-13),15,cz);addMesh(new T.BoxGeometry(1,7.4,D-8.6),M.yellow,cx+s*(L/2-13),15,cz);}return;}   // (the one they ride: an open deck, a strapped crate at each end)
    const t=addMesh(new T.CylinderGeometry(D/2-3.5,D/2-3.5,L-22,10,1,false,0,Math.PI),M.tarp,cx,12.5,cz);t.rotation.z=E;t.rotation.y=Math.PI;
    for(const s of[-1,1])addMesh(new T.BoxGeometry(1,10.5,D-6),M.yellow,cx+s*(L/2-18),17.5,cz);return;}
  if(MP&&o.car==='reefer'&&MP('cont',cx,0,cz,E,{s:[D/1.02,D/1.02*.92,L/2.7],keep,tint:0xc9cfcc,tintK:.9})){
    const hd=.5*D/1.02;addMesh(new T.BoxGeometry(14,7,hd*2-5),M.dark,cx-L/2+16,36,cz);   // the cooling unit on its roof
    o.door=addMesh(new T.BoxGeometry(20,19,.8),M.steel,cx,22,cz+hd+.5);addMesh(new T.BoxGeometry(2,8,1.2),M.dark,cx+7,22,cz+hd+1);   // (its door slides open in the ending)
    const lbl=depLabel('BAY C');lbl.position.set(cx-24,28,cz+hd+.7);scene.add(lbl);if(meshOwner)(meshOwner.meshes=meshOwner.meshes||[]).push(lbl);return;}
  if(MP&&o.car==='van'&&MP('wagon',cx,0,cz,E,{s:[D/1.2,D/1.2,L/2.7],keep,tint:0x6b3524,tintK:.9}))return;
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
    o.door=addMesh(new T.BoxGeometry(22,20,.8),M.steel,cx,20,cz+D/2+.5);addMesh(new T.BoxGeometry(2,8,1.2),M.dark,cx+8,20,cz+D/2+1);   // (its door slides open in the ending)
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

/* ---------- out by the train, and the ending (Bryan, round 2: "The train evacuation should be the way out... after exiting with
   the train we see the units sitting and talking about the mission (maybe it can talk specifically about events the player chose
   to do) probably text bubbles are best for now... After the conversation, a knock on the fridge happens. If the player completed
   the optional mission than they cautiously go to the door and open it with the door as cover, a zombie sprints out and runs
   towards the other units and is shot up and killed. The squad examine the body, and the mission ends. If the optional objective
   was not complete, the squad mate opens the door and a zombie jumps on the unit and bites him. The other squad mates kill the
   zombie and the bitten unit survives (but will turn on the next level)").
   TRAIN: a way through on the platform by the first flatcar (depTrainGather), open once the line's blown; everyone who's up there
   (the wounded carried) and they climb on and sit (the dinghy's seated pose, u.inBoat), the train pulls out east (every car's
   meshes and the men on it moved along the rails), a fade; then the train stopped in the dark east of the building (DEP_RIDE.stop),
   their men gone, the HUD hidden (body.depcine), and the talk in bubbles over the speakers (depLines: from what this player did);
   then three knocks on the refrigerated car and one of the two endings (depKnock); then Mission complete and the report.
   dep.ride: {ph, t, shift, lines, i, z (the thing in the car), victim}. ---------- */
const DEP_RIDE={zone:{x0:618,x1:738,y0:-718,y1:-688},stop:260,line:3.6};
function depTrainGather(){
  if(!depOn()||state!=='play'||dep.ride)return null;
  const need=players.filter(alive),down=players.some(p=>p.downed&&!p.carriedBy);
  return{key:'train',z:DEP_RIDE.zone,ready:need.length>0&&need.every(p=>inZone(p,DEP_RIDE.zone)),go:'GET ON',title:'TRAIN',at:{x:678,y:-700},dir:-Math.PI/2,need,
    why:!dep.blown?'BLOW THE LINE FIRST':down?'CARRY THE WOUNDED':null,fn:()=>depBoard()};
}
const depBusy=()=>!!dep.ride;
function depSeats(shift){const s=[];for(const y of[-741,-729])for(let k=0;k<4;k++)s.push({x:640+k*24+shift,y});return s;}
function depBoard(){
  if(dep.ride)return;dep.ride={ph:'board',t:0,shift:0};
  select([]);preview=null;mode=null;contact=false;clearTeams();
  for(const e of enemies)if(!e.dead)e.stunT=1e9;   // (they can't catch a train: nobody fires on it)
  const ride=players.filter(p=>!p.dead),seats=depSeats(0);
  ride.forEach((p,i)=>{const s=seats[i%seats.length];if(p.carriedBy){p.carriedBy.carry=null;p.carriedBy=null;}Object.assign(p,{path:[],inBoat:true,elev:11,x:s.x,y:s.y,ang:Math.PI/2,lastOrder:simT+999});});
  dep.ride.who=ride;banner('Everyone on. Go, go!',2200);hud();
}
function depCars(dx){   // the train along the rails by dx: its cars' meshes, and whoever's on it
  for(const o of objs)if(o.kind==='tcar'&&o.meshes)for(const m of o.meshes)m.position.x+=dx;
  for(const p of dep.ride.who||[])p.x+=dx;
  dep.ride.shift+=dx;
}
function depRideTick(dt){
  const R=dep.ride;if(!R)return;R.t+=dt;
  for(const p of R.who)p.lastOrder=simT+999;
  if(R.ph==='board'&&R.t>1.4){R.ph='roll';R.t=0;}
  else if(R.ph==='roll'){
    const v=Math.min(70,R.t*18);depCars(v*dt);
    camT.x+=(R.who[0].x-camT.x)*Math.min(1,dt*3);camT.z+=(R.who[0].y+40-camT.z)*Math.min(1,dt*3);
    if(R.shift>170&&!R.faded){R.faded=true;fadeThen(()=>depRideStop());}
  }else if(R.ph==='talk'){
    if(R.t>=R.next){const L=R.lines[R.i++];if(!L){R.ph='knock';R.t=0;R.k=0;}else{depSay(L.who,L.text);R.next=R.t+Math.max(2.6,DEP_RIDE.line*Math.min(1.4,L.text.length/60));}}
  }else if(R.ph==='knock'){
    if(R.k<3&&R.t>1.4+R.k*.55){R.k++;if(typeof sfxClang==='function')sfxClang(566+R.shift,-722);shake(.15);if(R.k===3)depSay(depLead(),'…');}
    if(R.t>3.6){R.ph='end';R.t=0;depEnding();}
  }else if(R.ph==='end')depEndTick(dt);
}
function depLead(){return dep.ride.who.find(p=>p.id==='A1'&&alive(p))||dep.ride.who.find(alive);}
function depRideStop(){   // the train stopped in the dark, later: their men gone, a close camera, the HUD hidden, the talk
  const R=dep.ride;
  for(const u of units.slice())if(u.side==='E'){if(u.m&&u.m.g.parent)u.m.g.parent.remove(u.m.g);if(u.slight)u.slight.visible=false;if(u.cone)u.cone.visible=false;}
  units=units.filter(u=>u.side!=='E');enemies=[];reinf=null;if(dep.backup)dep.backup.came=true;
  depCars(DEP_RIDE.stop-R.shift);
  const seats=depSeats(DEP_RIDE.stop);R.who.forEach((p,i)=>{const s=seats[i%seats.length];Object.assign(p,{x:s.x,y:s.y,downed:false,hp:Math.max(p.hp,30),sup:0});});
  camT={x:900,z:-700};zoom=4.2;yaw=0;clampCam();updateCamera();
  document.body.classList.add('depcine');$('#outChip').hidden=true;$('#notice').hidden=true;$('#banner').classList.remove('show');callouts=[];bubbles=[];
  R.ph='talk';R.t=0;R.next=1.2;R.i=0;R.lines=depLines();
  bigText('Later. Somewhere east','clear');
}
function depSay(u,text){if(!u)return;dep.say={u,text,t0:performance.now(),ms:Math.max(2400,DEP_RIDE.line*1000*Math.min(1.4,text.length/60))};}
// what they talk about: what this player did (the intel, the lab's finds, who went down, how loud it got, their backup)
function depLines(){
  const W=dep.ride.who.filter(alive),by=id=>W.find(p=>p.id===id),A1=by('A1')||W[0],A2=by('A2')||W[1]||A1,B1=by('B1')||W[2]||A2,B2=by('B2')||W[3]||B1;
  const L=[],down=players.filter(p=>p.stats&&p.stats.downs>0),lost=players.filter(p=>p.dead);
  const intel=typeof ops!=='undefined'&&ops.intel,guns=Object.keys(lab.guns||{}),read=Object.keys(lab.docs||{});
  L.push({who:A1,text:'That\'s the line gone. Depot 9 won\'t ship another missile.'});
  L.push(typeof alertMax!=='undefined'&&alertMax<1?{who:B1,text:'In and out. They didn\'t know we were there until it went up.'}:{who:B1,text:'Not exactly quiet back there.'});
  if(lost.length)L.push({who:B2,text:`We lost ${lost.map(p=>p.name).join(' and ')}. Nobody says it was worth it.`});
  else if(down.length)L.push({who:B2,text:`${down[0].name} went down back there. Too close.`});
  else L.push({who:B2,text:'Nobody hit. I\'ll take it.'});
  if(intel){L.push({who:A2,text:'And we\'ve got their files. The journals, the research. All of it.'});
    L.push({who:A1,text:read.includes('brandt')?'Brandt wrote a man shot through the lung kept fighting for twenty minutes.':'Command\'s going to want to read every page.'});}
  else L.push({who:A2,text:'Shame about the lab. Whatever they had down there, it\'s still down there.'});
  if(guns.length)L.push({who:B1,text:`This ${WEAPON[guns[0]].label} though. Never seen one like it.`});
  L.push(dep.backup&&dep.backup.fought?{who:B2,text:'Their backup came in hot. We got out just in time.'}:{who:B2,text:'Gone before their backup even got there.'});
  if(read.includes('lazarus'))L.push({who:A2,text:'That log said keep the refrigerated car cold. And never open it.'});
  L.push({who:A1,text:'Get some rest. Long way home.'});
  return L.filter(l=>l.who);
}
/* the endings */
function depEnding(){
  const R=dep.ride,intel=typeof ops!=='undefined'&&ops.intel,W=R.who.filter(alive),A1=depLead();
  R.intel=!!intel;R.e={t:0,ph:0};
  for(const p of W)Object.assign(p,{inBoat:false,elev:0});
  const door={x:566+R.shift,y:-716};R.door=door;
  if(intel){   // cautious: two either side of the door, one opening it from behind it, the rest covering
    const opener=W.find(p=>p.id==='A2')||W.find(p=>p!==A1)||A1,cover=W.filter(p=>p!==opener);
    R.opener=opener;depSay(A1,'From the cold car. Their files said test subjects. Careful. Take it slow.');
    const spots=[{x:door.x-28,y:-704},{x:door.x+4,y:-650},{x:door.x+40,y:-652},{x:door.x-30,y:-660},{x:door.x+70,y:-660},{x:door.x-60,y:-662},{x:door.x+20,y:-630}];
    opener.path=[{x:p0(opener).x,y:-706},{x:door.x+30,y:-708}];cover.forEach((p,i)=>{const s=spots[i%spots.length];p.path=[{x:p.x,y:-706},s];});
  }else{   // careless: one of them goes to open it, the others hang back
    const v=W.find(p=>p.id==='B1')||W.find(p=>p!==A1)||A1;R.victim=v;
    depSay(v,'Probably a stowaway. I\'ve got it.');
    v.path=[{x:v.x,y:-706},{x:door.x+2,y:-706}];W.filter(p=>p!==v).forEach((p,i)=>{p.path=[{x:p.x,y:-706},{x:door.x+30+i*24,y:-668+(i%2)*12}];});
  }
}
function p0(p){return{x:p.x,y:p.y};}
function depZombie(x,y){   // one of their test subjects out of the cold car: a man in a lab coat, very fast, no gun
  const z=mk('E','E','Z1','Subject 11',x,y,Math.PI/2);Object.assign(z,{kind:'sci',sci:true,weapon:null,noGun:true,hp:40,alerted:true,spdK:2.6,zombie:true,grenade:0,revealT:1e9,seen:true});makePerson(z);
  units.push(z);enemies=units.filter(u=>u.side==='E');return z;
}
function depEndTick(dt){
  const R=dep.ride,E=R.e;E.t+=dt;const W=R.who.filter(alive),door=R.door;
  for(const p of W)p.lastOrder=simT+999;
  if(R.intel){
    if(E.ph===0&&E.t>3.2&&W.every(p=>!p.path.length)){E.ph=1;E.t=0;depSay(R.opener,'On three. One, two…');}
    else if(E.ph===1&&E.t>2.2){E.ph=2;E.t=0;depDoor(R);R.z=depZombie(door.x,door.y);const tg=W.filter(p=>p!==R.opener).sort((a,b)=>hyp(a.x-door.x,a.y-door.y)-hyp(b.x-door.x,b.y-door.y))[0];R.z.path=[{x:tg.x,y:tg.y}];if(typeof sfxScream==='function')sfxScream(door.x,door.y);}
    else if(E.ph===2){depFire(R,W.filter(p=>p!==R.opener),E.t>.25);if(E.t>.9&&!R.z.dead)damage(R.z,999,W[0]);if(R.z.dead&&E.t>1.2){E.ph=3;E.t=0;R.lines=depExamine(W);R.i=0;R.next=.6;R.lt=0;}}
    else if(E.ph===3)depLinesTick(R,()=>depFinish(false),dt);
  }else{
    const v=R.victim;
    if(E.ph===0&&E.t>2&&!v.path.length){E.ph=1;E.t=0;depDoor(R);R.z=depZombie(door.x,door.y-2);R.z.path=[{x:v.x,y:v.y-4}];if(typeof sfxScream==='function')sfxScream(door.x,door.y);}
    else if(E.ph===1){if(E.t>.35&&!E.hit){E.hit=true;v.stunT=simT+2.2;v.hp=Math.max(20,v.hp-28);v.hitFlash=1;if(typeof sfxPain==='function')sfxPain(v);bubble(v,'Get it off me!',C.bad);}
      depFire(R,W.filter(p=>p!==v),E.t>.7);if(E.t>1.5&&!R.z.dead)damage(R.z,999,W.find(p=>p!==v)||v);if(R.z.dead&&E.t>1.8){E.ph=2;E.t=0;v.bitten=true;R.lines=depBitten(W,v);R.i=0;R.next=.8;R.lt=0;}}
    else if(E.ph===2)depLinesTick(R,()=>depFinish(v),dt);
  }
}
function depFire(R,list,go){if(!go||!R.z||R.z.dead)return;for(const p of list){if((p.cool=(p.cool||0))>0)continue;const L=fireLine(p,R.z);if(L){burst(p,R.z,L);p.cool=.35;}}}
function depDoor(R){const o=objs.find(o=>o.kind==='tcar'&&o.car==='reefer');if(o&&o.door)o.door.position.x+=18;if(typeof sfxClang==='function')sfxClang(R.door.x,R.door.y);}
function depLinesTick(R,done,dt){R.lt=(R.lt||0)+dt;if(R.lt>=R.next){const L=R.lines[R.i++];if(!L){done();R.lines=[];return;}depSay(L.who,L.text);R.next=R.lt+Math.max(2.6,DEP_RIDE.line*Math.min(1.4,L.text.length/60));}}
function depExamine(W){
  const by=id=>W.find(p=>p.id===id)||W[0];
  return[{who:by('B2'),text:'That\'s one of their test subjects. Look at its eyes.'},{who:by('A2'),text:'Subject 11. It was in the log. Clinically dead at two a.m.'},
    {who:by('B1'),text:'Dead men don\'t knock.'},{who:by('A1'),text:'Bag the files and photograph that thing. Command needs to see this.'}];
}
function depBitten(W,v){
  const o=W.filter(p=>p!==v),by=id=>o.find(p=>p.id===id)||o[0]||v;
  return[{who:v,text:'It bit me! The thing bit me!'},{who:by('B2'),text:'Let me see. It\'s not deep. You\'ll be fine.'},{who:by('A1'),text:'What the hell was that?'},
    {who:by('A2'),text:'Whatever they were making in there. And we didn\'t take their files.'},{who:v,text:'I\'m fine. I\'m fine.'}];
}
function depFinish(bitten){
  if(state!=='play')return;
  if(bitten&&typeof ops!=='undefined'){ops.bitten=bitten.id;opsSave();}
  opsDone('wh');dep.done=true;
  document.body.classList.remove('depcine');dep.say=null;
  state='end';setStatus();bigText('Mission complete!','complete');setTimeout(()=>{dep.ride=null;showAAR();},2600);
}
// the talk's bubbles: over the speaker, wrapped, his name on top (drawn from mission.js's overlay)
function depDraw(now){
  if(!depOn())return;
  if(dep.ride&&dep.say){const S=dep.say,age=performance.now()-S.t0;if(age>S.ms){dep.say=null;return;}
    const u=S.u;toSBack=false;const[ax,ay0]=toS(u.x,u.y,30);if(toSBack)return;
    ox.save();ox.font=`600 13px ${HUDFONT}`;const words=S.text.split(' '),lines=[];let cur='';
    for(const w of words){const t=cur?cur+' '+w:w;if(ox.measureText(t).width>220&&cur){lines.push(cur);cur=w;}else cur=t;}lines.push(cur);
    const w=Math.max(...lines.map(l=>ox.measureText(l).width),ox.measureText(u.name).width)+20,h=lines.length*17+26,A=Math.min(1,age/150,(S.ms-age)/300);
    let x0=clamp(ax-w/2,8,cw-w-8),y0=clamp(ay0-h-26,40,ch-h-60);
    ox.globalAlpha=A;ox.fillStyle='rgba(245,246,240,.96)';ox.strokeStyle='rgba(20,24,28,.9)';ox.lineWidth=1.5;
    ox.beginPath();ox.roundRect?ox.roundRect(x0,y0,w,h,8):ox.rect(x0,y0,w,h);ox.fill();ox.stroke();
    ox.beginPath();ox.moveTo(clamp(ax,x0+12,x0+w-12)-7,y0+h);ox.lineTo(clamp(ax,x0+12,x0+w-12)+7,y0+h);ox.lineTo(ax,Math.min(ay0-6,y0+h+16));ox.closePath();ox.fill();
    ox.fillStyle=u.team==='B'?'#b86a1e':'#2a73b8';ox.font=`800 10px ${HUDFONT}`;ox.textAlign='left';ox.fillText(u.name.toUpperCase(),x0+10,y0+15);
    ox.fillStyle='#16191c';ox.font=`600 13px ${HUDFONT}`;lines.forEach((l,i)=>ox.fillText(l,x0+10,y0+32+i*17));ox.restore();}
}
