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
const DEP_T={chain:1.6,alarm:2.2,backup:60,leash:700};   // (leash: how far from the hall their backup hunts)
const dep={set:{},blown:false,blowT:-99,alarmT:-99,backup:null,in:false,cp:null};   // (cp: the checkpoint inside reached this run, 'lab' or 'line': save.js's saveGame keeps it over an area's)
const depOn=()=>DEPOT&&LEVEL===3&&MAPID==='out';
const depAlarmOn=()=>DEPOT&&LEVEL===3&&dep.alarmT>=0;   // their alarm is going, from the blast until the squad is gone: nobody of theirs stands down meanwhile (hunt.js's huntThink and postsStandDown, since v134)
const DEP_HALL={x:(DEP.x0+DEP.x1)/2,y:-560};            // the middle of the production hall: where the alarm sends them
function resetDepot(){if(typeof labReset==='function')labReset();depUnwreck();if(typeof siteReset==='function')siteReset();Object.assign(dep,{set:{},blown:false,blowT:-99,alarmT:-99,backup:null,in:false,said:{},chain:null,warned:0,torchT:0,ride:null,say:null,done:false,gone:null,cp:null,alert0:null,tour:null,tourCut:0});if(typeof document!=='undefined')document.body.classList.remove('depcine');depDetBtn();}

/* ---------- the night: lit and their radios working until the squad cuts them (sites.js; from the ledger until v139) ---------- */
function depNight(){   // at the start (from waves.js's landing end, and a Continue)
  // (since v140 the night is what the player makes of it on this map: lit and their radios working until the power station's
  //  panel is shut down and the radio tower is brought down, sites.js. Until v139 the operations map's ledger decided it before
  //  the landing, and since that map made the player do both first, Depot 9 was always dark and deaf)
  if(typeof siteNight==='function'){siteNight();return;}
  const pw=typeof ops==='undefined'||!!ops.power,cm=typeof ops==='undefined'||!!ops.comms;
  outage={t0:simT,comms:!cm,lights:!pw,dep:true};
  depDark(pw);
}
function depDark(on){   // every lamp on the big map off (not only the front's), the floodlights and the searchlight dead, torches on
  darkFront(on);if(typeof hemi!=='undefined'&&hemi&&MAPID==='out')hemi.userData.base=on?NIGHT.dark:NIGHT.hemi;   // (the grid down: the sky light dimmer, scene.js's NIGHT)
  for(const L of lamps){L.off=!!on;if(L.head)L.head.material.color.setHex(on?0x1c1f22:L.c);}
  if(typeof lgEmerg==='function'){lgEmerg(LG_EMERG.out,!!on);if(MAPID==='out')lgUse(scene);}   // (the battery lights over the depot's and the warehouse's doors: light.js, since v134)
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
  return dep.gone&&dep.gone.length?g.filter((s,i)=>!dep.gone.includes('E'+(50+i))):g;   // (a Continue from inside: the ones already down stay down, depRestore)
}

/* ---------- the charges ---------- */
const DEP_C4=[{k:'motors',x:220,y:-590},{k:'warheads',x:384,y:-590}];
// every blast when the line goes: the two charges, then the chain down the four stations and the two missile racks. One list for
// the chain and for DETONATE's warning (since v134: the warning only measured from the two charges, so a man behind a missile
// rack, the hall's obvious cover, got no warning and took most of a blast)
const DEP_CHAIN=[...[0,1,2,3].map(i=>({x:121+i*82,y:-634})),{x:170,y:-525},{x:330,y:-525}],DEP_CHAIN_R=62,DEP_CHAIN_D=110;
const depBlasts=()=>[...DEP_C4.map(s=>({x:s.x,y:s.y,R:C4.R})),...DEP_CHAIN.map(p=>({x:p.x,y:p.y,R:DEP_CHAIN_R}))];
const depTooClose=p=>depBlasts().some(b=>hyp(p.x-b.x,p.y-b.y)<b.R+10&&los(b.x,b.y,p.x,p.y));   // (a blast needs a line to him: combat.js's explode)
function depSites(){   // two things to use on the big map (interior.js's ACTS, through c4.js), made once per reset
  for(let i=ACTS.length-1;i>=0;i--)if(ACTS[i].depC4)ACTS.splice(i,1);
  for(const s of DEP_C4){
    c4Site({id:'c4-'+s.k,map:'out',x:s.x,y:s.y,r:16,remote:true,own:true,label:`PLANT C4 · ${s.k.toUpperCase()}`,avail:()=>DEPOT&&LEVEL===3&&!dep.blown&&!dep.set[s.k]});
    ACTS[ACTS.length-1].depC4=s.k;
  }
}
function depTick(dt){
  if(!depOn()||state!=='play')return;
  // (the chain and their alarm before anything else, since v134: on the train this returned first, so DETONATE from the platform and
  // TRAIN at once left the chain unfired, the alarm off, no backup and no checkpoint, and the talk said they never knew)
  // (the chain is nobody's and the mission's own, since v134: its kills went to Reyes wherever he stood, and with the two charges it
  // added 8 ticks to the base's alert and marked a team caught from 80 m off, so every run was scored Alert II. A charge's own
  // kills are still its planter's: c4.js)
  if(dep.chain)for(let i=dep.chain.length-1;i>=0;i--){const p=dep.chain[i];if(simT<p.at)continue;dep.chain.splice(i,1);explode(p.x,p.y,null,false,DEP_CHAIN_R,DEP_CHAIN_D,true);tankFires.push({x:p.x,y:p.y,r:20,t0:simT,puffs:[],emit:0});shake(1);}
  if(dep.blown&&dep.alarmT<0&&simT-dep.blowT>=DEP_T.alarm)depAlarm();
  if(typeof siteTick==='function')siteTick(dt);   // (the power station and the radio tower: sites.js)
  if(dep.ride){depRideTick(dt);depHud();return;}   // (on the train: the ride and the ending)
  useTick(dt);   // (the things to use on the big map: the charges, the lift: interior.js)
  for(const s of DEP_C4)if(!dep.set[s.k]&&c4s.some(c=>c.site.id==='c4-'+s.k)){dep.set[s.k]=true;depSet(s.k);}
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
  const near=players.filter(p=>alive(p)&&depTooClose(p));
  if(near.length&&!dep.warned){dep.warned=simT;banner(`${near.map(p=>p.name).join(' and ')} ${near.length>1?'are':'is'} too close. Tap DETONATE again to blow it anyway.`,3000);return;}
  if(dep.warned&&simT-dep.warned>6&&near.length){dep.warned=simT;banner('Still too close. Tap again to blow it.',2600);return;}
  dep.blown=true;dep.blowT=simT;dep.alert0=alertMax;depDetBtn();   // (alert0: how far the base's alert had gone when the line went up: depAlertMax)
  c4Detonate(s=>!!s.id&&s.id.startsWith('c4-'));
  // the chain down the line: every station and the belt between, the racks after
  dep.chain=DEP_CHAIN.map((p,i)=>({...p,at:simT+.15+i*DEP_T.chain/DEP_CHAIN.length}));   // (game time: depTick)
  depWreck();
  bigText('Production line destroyed','complete');
  objCompleted(1);updateObjUI();
}
// the line wrecked: every station and rack leaning and burnt. Kept on each mesh as it was (userData.dep0), because the big map's
// scene is built once: until v129 a line blown in one game was still burnt and leaning in the next, and the train still down the track.
function depWreck(){
  for(const o of objs)if((o.kind==='machine'||o.kind==='mrack')&&!o.wrecked){o.wrecked=true;const rz=(Math.random()-.5)*.25,rx=(Math.random()-.5)*.1;   // (one lean a thing: its surfaces are separate meshes about the same foot since v129)
    if(o.meshes)for(const m of o.meshes){m.userData.dep0={rz:m.rotation.z,rx:m.rotation.x,mat:m.material};m.rotation.z=m.isGroup?(Math.random()-.5)*.25:rz;if(!m.isGroup)m.rotation.x=rx;if(m.material&&m.material.color)m.material=depBurnt(m.material);}}
}
function depUnwreck(){   // from resetDepot: the line whole again, the train back at the platform with its cold car shut
  if(typeof objs==='undefined')return;
  for(const o of objs){
    if(o.wrecked&&(o.kind==='machine'||o.kind==='mrack')){o.wrecked=false;if(o.meshes)for(const m of o.meshes){const d=m.userData.dep0;if(!d)continue;m.rotation.z=d.rz;m.rotation.x=d.rx;m.material=d.mat;m.userData.dep0=null;}}
    if(o.kind==='tcar'){if(o.depShift&&o.meshes)for(const m of o.meshes)m.position.x-=o.depShift;o.depShift=0;if(o.doorOpen&&o.cdoor){o.cdoor.position.x-=18;o.doorOpen=false;}}
  }
}
function depBurnt(mat){const m=mat.clone();m.color.multiplyScalar(.28);if(m.emissive)m.emissive.setHex(0);return m;}
const DEP_PA={lo:330,hi:3400,honk:1900,honkDb:6,drive:2.8,grit:.05,hiss:0};   // (their loudspeakers: wider than a handset, no hiss)
function depAlarm(cont){   // Bryan: "when the C4 objectives are complete, alarms are restored and backup arrives in 1 minute" (cont: a Continue from its checkpoint)
  const deaf=typeof siteCommsCut==='function'&&siteCommsCut();   // (since v140: the radio tower's down, so the alarm rings here and nobody outside hears it: no backup, sites.js)
  dep.alarmT=simT;if(outage)outage.comms=!deaf;
  const x=(DEP.x0+DEP.x1)/2,y=(DEP.y0+DEP.y1)/2;
  const va=typeof clipLen==='function'?clipLen('E1','dep_alarm_1'):0;   // (since v135 the announcement is said over their loudspeakers, after the beeps and before the siren)
  if(typeof sfxPA==='function')sfxPA(x,y,va>0);
  if(va)setTimeout(()=>{if(state==='play'&&typeof voiceClip==='function')voiceClip('E1','dep_alarm_1',{radio:true,fx:DEP_PA});},950);
  setTimeout(()=>{if(state==='play'&&typeof sfxSiren==='function')sfxSiren(x,y);},va?1300+va*1000:1200);
  notice('Their alarm is ringing',deaf?'"All units, the production hall! Backup is on its way." It isn\'t: the tower is down.':'"All units, the production hall! Backup is on its way."',5200);   // (since v140 their radios work until the tower's down, so the alarm isn't "back": it was 'Their alarm is back')
  for(const e of enemies)if(!e.dead&&!e.surr&&!e.mon)alertOne(e,{x,y:-560},false);
  if(!cont)raiseAlert(5,'radio',false);
  dep.backup=deaf?null:{at:simT+DEP_T.backup,came:false};
  if(!cont&&typeof saveGame==='function')saveGame('line');   // (a checkpoint since v129: a Retry used to start with the line whole again)
  setTimeout(()=>{if(state==='play'&&depOn())banner(deaf?'No backup is coming. Get to the train, north of the building.':'Backup in one minute. Get to the train, north of the building.',3600);},2600);
}
function depBackup(){   // eight men in through the east gate, hunting (since v140, the wider map: until then from the old east edge, the road's end and the platform's)
  dep.backup.came=true;dep.backup.fought=true;
  // (since v134 they come to the building, as their alarm says, or to where the garrison last had the squad since it sounded; and
  // they can get there. Until then each hunted from where he came in with hunt.js's leash of 32 m, so none got west of x 650, they
  // made for the squad's real middle wherever it was, known or not, and all stood down for good 35 s later)
  const seen=enemies.filter(e=>!e.dead&&e.alerted&&e.lkp&&e.lkp.t>dep.alarmT+.5).sort((a,b)=>b.lkp.t-a.lkp.t)[0],lk=seen?{x:seen.lkp.x,y:seen.lkp.y}:{...DEP_HALL},cx=lk.x,cy=lk.y;
  const spots=[[W-50,-262],[W-50,-288],[W-50,-312],[W-28,-276],[W-28,-300],[W-72,-250],[W-72,-320],[W-28,-240]];
  let first=null;
  for(const[i,[x,y]]of spots.entries()){
    if(!isFree(x,y))continue;
    const u=hostile('B'+(60+i),x,y,{ang:Math.atan2(cy-y,cx-x)});alertOne(u,lk,false);
    Object.assign(u,{hunt:'push',huntT0:simT,sawT:-99,home:{...DEP_HALL},leash:DEP_T.leash,zone:{x0:0,x1:W,y0:TOP,y1:-180},grp:4});if(groups[4])groups[4].push(u);   // (home, leash: the building and 70 m round it, hunt.js's huntThink)
    if(outage&&outage.lights===false&&typeof torchOn==='function')torchOn(u);first=first||u;
  }
  enemies=units.filter(u=>u.side==='E');
  banner('Their backup is here!',2400);if(first){bark(first,'backup',true);}if(typeof chatReinf==='function')chatReinf();
}
function depHud(){   // the backup's clock in the chip at the top (waves.js's #outChip)
  const c=$('#outChip');if(!c)return;
  const b=dep.backup,on=depOn()&&state==='play'&&b&&!b.came;
  if(!on){const s=depOn()&&state==='play'&&typeof siteChip==='function'?siteChip():'';   // (the repair team's clock while the power's cut: sites.js)
    if(s){c.hidden=false;if(c.textContent!==s)c.textContent=s;}else if(dep.blown||outage&&outage.dep){c.hidden=true;}return;}
  c.hidden=false;const left=Math.max(0,Math.ceil(b.at-simT)),t=`Backup · ${Math.floor(left/60)}:${String(left%60).padStart(2,'0')}`;if(c.textContent!==t)c.textContent=t;
}

/* ---------- the checkpoints inside (since v129; until then a save only knew the areas south of the building, so a Retry after
   the blast started with the line whole and the charges to set again) ----------
   Two: 'line', when their alarm comes back after the blast (depAlarm), and 'lab', coming up from the lab before the blast
   (lab.js's labExit). save.js's saveGame keeps depSave() with either: the charges set, the line blown, which of the building's
   men are down (dep.gone, read by depSpecs), what was done in the lab, where each of ours stood. A Continue (save.js's
   continueGame) calls depRestore twice: before the areas' men are placed (0: who's down) and once the squad is back (1). From
   'line' the alarm sounds again and their backup's minute starts over. ---------- */
function depSave(){
  if(!DEPOT||LEVEL!==3||typeof lab==='undefined')return null;
  return{set:Object.keys(dep.set),blown:!!dep.blown,cp:dep.cp||null,alert0:dep.blown?dep.alert0??null:null,gone:[...new Set([...(dep.gone||[]),...(groups[4]||[]).filter(e=>e.dead).map(e=>e.id)])],
    lab:{intel:!!lab.intel,docs:Object.keys(lab.docs),guns:Object.keys(lab.guns),visited:!!lab.visited},site:typeof siteSave==='function'?siteSave():null,   // (site: the power cut, the tower down: sites.js)
    pos:MAPID==='out'?Object.fromEntries(players.filter(p=>!p.dead).map(p=>[p.id,[Math.round(p.x),Math.round(p.y)]])):null};   // (not from down in the lab: those are its floor's places, not the big map's)
}
// how loud the run was, for the report's quiet bonus and the talk on the train: the base's alert as it stood when DETONATE was
// pressed (since v134). Their alarm coming back and the fight to the train are the mission, not the squad's noise
const depAlertMax=()=>DEPOT&&LEVEL===3&&dep.blown&&dep.alert0!=null?dep.alert0:alertMax;
const depSaved=d=>!!(d&&(d.blown||d.cp||(d.set||[]).length||d.lab&&(d.lab.intel||(d.lab.docs||[]).length||(d.lab.guns||[]).length)));   // anything done in the building that a Continue has to put back
function depRestore(d,ph,stage){
  if(!d||!DEPOT)return;
  if(!ph){dep.gone=(d.gone||[]).slice();if(d.site&&typeof siteRestore==='function')siteRestore(d.site);return;}   // (the power and the tower before anyone's placed: sites.js)
  dep.alert0=d.blown&&d.alert0!=null?d.alert0:null;   // (a save from before v134 has none: the alert as it stands)
  dep.cp=d.blown?'line':d.cp||(stage==='lab'?'lab':null);   // (a save from before v134 has no cp: its name says)
  const on=a=>Object.fromEntries((a||[]).map(k=>[k,true])),L=d.lab||{};
  Object.assign(lab,{intel:!!L.intel,docs:on(L.docs),guns:on(L.guns),visited:!!L.visited});
  const ups=players.filter(p=>!p.dead&&d.pos&&d.pos[p.id]);
  for(const p of ups)Object.assign(p,{x:d.pos[p.id][0],y:d.pos[p.id][1],path:[]});
  if(ups.length){camT={x:ups.reduce((a,p)=>a+p.x,0)/ups.length,z:ups.reduce((a,p)=>a+p.y,0)/ups.length};clampCam();updateCamera();}
  dep.in=true;
  for(const k of d.set||[]){const a=ACTS.find(a=>a.depC4===k);if(!a)continue;dep.set[k]=true;
    if(d.blown)a.c4.done=true;else if(!c4s.some(c=>c.site===a.c4))c4s.push({site:a.c4,x:a.c4.x,y:a.c4.y,at:Infinity,by:ups[0]||players[0]});}   // (not blown: the charges back where they were set, waiting on DETONATE)
  if(d.blown){dep.blown=true;dep.blowT=simT-DEP_T.alarm;depWreck();depAlarm(true);}
  depDetBtn();updateObjUI();
}

/* ---------- the objective box and its arrow (mission.js's updateObjUI, objTarget) ---------- */
const DEP_OBJ=['Destroy the production line (C4)','Optional: steal the intel (the lab below)','Get to the train (north)'];   // (since v140 two more optional lines after the intel's, sites.js's siteObj: the power, the radio tower)
function depObjUI(el){
  const n=Object.keys(dep.set).length;
  const now=!dep.blown?(n<2?`Plant C4 (${n}/2)`:'DETONATE when clear'):'Get to the train';   // (since v139 one short line, the box being one line till it's tapped: css/style.css's #obj; the list says it in full)
  el.querySelector('b').textContent=dep.blown?'Objective 2/2':'Objective 1/2';el.querySelector('span').textContent=now;
  const done=[dep.blown,!!lab.intel,false];   // (this run's intel, since v134: the ledger's is every run's)
  const L=DEP_OBJ.map((t,i)=>({t,done:done[i],now:(i===0&&!dep.blown)||(i===2&&dep.blown)}));if(typeof siteObj==='function')L.splice(2,0,...siteObj());
  el.querySelector('ol').innerHTML=L.map(o=>`<li class="${o.done?'done':''}${o.now?' now':''}">${o.t}</li>`).join('');
  el.hidden=state!=='play';
}
function depTarget(){
  if(!dep.blown){const s=DEP_C4.find(s=>!dep.set[s.k]);if(s)return{x:s.x,y:s.y,n:s.k.toUpperCase()};return{x:300,y:-450,n:'GET CLEAR'};}
  return{x:680,y:-712,n:'TRAIN',hot:1};   // (hot: the way out, mission.js's drawObjArrow)
}

/* ---------- the look: the floors, the platform and the rails (scene.js's ground painting) ---------- */
function depotPaint(g,q,M){
  if(!DEPOT)return;
  const D=DEP,P=M||g;   // (P: the paint, onto scene.js's layer since v134, which PAVE.wear chips and lays down)
  // the building's concrete floor, worn lanes and the line's yellow safety band
  GM.slab(g,q,D.x0,D.y0,D.x1-D.x0,D.y1-D.y0,{col:'#3c4249',joint:30,rough:170,seed:1801});   // (since v129 through post.js's GM; its roughness was 120, a polished floor that shone like foil. Dry, under the roof; since v134 one slab in ten another tone, cracked or stained)
  GM.hatch(P,84,-600,350,7,GM.yellow,7);P.fillStyle='rgba(214,170,42,.8)';P.fillRect(84,-664,350,2.4);            // the line's safety band, hatched on the walking side
  for(const o of objs)if(o.kind==='mrack')GM.rect(P,o.x-4,o.y-4,o.w+8,o.h+8,GM.yellow,1.3);                      // each missile rack in a painted bay
  GM.line(P,[[D.x0+16,-520],[D.mid-20,-520]],1.3,GM.white,[9,9]);GM.line(P,[[D.mid+20,-520],[D.x1-16,-520]],1.3,GM.white,[9,9]);GM.arrow(P,150,-532,0,22);GM.arrow(P,520,-532,Math.PI,22);   // a walkway down the hall
  GM.road(g,q,[[595,-300],[595,-468]],46,{L:P});   // the truck lane out of the bay door
  // the platform: pale concrete with a yellow edge, out in the rain (wet since v134: PAVE, post.js)
  GM.slab(g,q,380,-722,600,42,{col:'#585d64',joint:30,rough:170,seed:1802});PAVE.pave(g,q,380,-722,600,42,{seed:1803,kerb:'b',corner:false,pud:.05,avoid:objs.filter(o=>o.kind!=='void')});
  P.fillStyle='rgba(214,170,42,.9)';P.fillRect(380,-722,600,3);P.fillStyle='rgba(230,232,236,.5)';for(let x=384;x<978;x+=6)P.fillRect(x,-718,3,1.6);   // its yellow edge and a row of studs
  // the rails: ballast, sleepers, two steel lines running off east
  g.fillStyle='#2f2c29';g.fillRect(0,-756,W,34);
  g.fillStyle='#463a2d';for(let x=0;x<W;x+=9)g.fillRect(x,-752,4,28);
  g.fillStyle='#8f969c';g.fillRect(0,-745,W,1.6);g.fillRect(0,-731,W,1.6);
  // painted words by the doors
  P.save();P.fillStyle='rgba(230,230,220,.55)';P.font='bold 11px sans-serif';P.textAlign='center';P.fillText('BAY C',595,-490);P.fillText('PLATFORM',625,-690);P.restore();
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
  // (since v129 the line is built from props.js's blocks, each station, rack and the belt one mesh a surface about its own foot,
  //  so it still tilts and burns as one when the line is blown: depDetonate)
  const put=(B,ox,oz)=>{for(const m of B.flush(scene,null,[ox,0,oz]))(o.meshes=o.meshes||[]).push(m);};
  if(o.kind==='machine'){   // a station of the line: a cabinet on a hazard-marked base, a console with a lit screen, a beacon, pipes up to the duct, and on top what its job needs
    const B=propBatch(),w=o.w,d=o.h,body='#48525c',body2='#3a434c',dk='#1a1f24',ylw='#c29a28',T0=24.6,fz=cz+d/2;
    B.box('s',dk,w+2,1.6,d+2,cx,.8,cz,{b:.3});for(let k=0;k<10;k++)B.box('m',k%2?'#17191b':ylw,(w+2)/10-.08,1.7,.3,cx-(w+2)/2+(k+.5)*(w+2)/10,.85,fz+1.06,{ao:false});
    B.box('s',body,w,23,d,cx,13.1,cz,{b:.8,ao:[0,9,.35]});B.box('s',body2,w+.3,.6,d+.3,cx,17.4,cz,{ao:false});B.box('s',body2,w+.3,3.4,d+.3,cx,22.6,cz,{ao:false,b:.3});
    B.box('s',dk,w*.26,11,.4,cx-w*.33,9.4,fz+.1,{ao:false});for(let k=0;k<5;k++)B.box('s','#59636d',w*.2,.5,.2,cx-w*.33,5.6+k*1.9,fz+.34,{ao:false});   // a vented service panel
    B.box('s',body2,17,1.2,6.4,cx+w*.16,9.2,fz+2.6,{rx:.42,ao:false,b:.3});B.box('s',dk,3,8.4,3,cx+w*.16,4.4,fz+2.2,{ao:[0,6,.3]});                      // the console on its pedestal
    B.box('s',dk,15,8.6,.8,cx+w*.16,14.4,fz+.3,{ao:false,b:.2});B.box('e','#4fb6dc',13.4,7,.2,cx+w*.16,14.4,fz+.76,{ao:false});                            // its screen
    for(let k=0;k<4;k++)B.box('e',['#3fd08a','#e2b93a','#d94a36','#5fa8d0'][k],1.1,.5,1.1,cx+w*.16-5.4+k*3.6,9.6-(.42*0),fz+3.2,{rx:.42,ao:false});
    B.cyl('s',dk,.5,.5,7,cx+w/2-3,T0+3.5,cz+d/2-3,6,{ao:false});B.cyl('e',o.name==='warheads'?'#e2452f':'#e8a22a',1.3,1.3,1.6,cx+w/2-3,T0+7.6,cz+d/2-3,10,{ao:false});   // a beacon
    for(const sx of[-1,1])B.cyl('s','#6a3a24',1.3,1.3,18,cx+sx*(w/2-5),T0+9,cz-d/2+3.4,8,{ao:false});B.rod('s','#5d3220',[cx-41,T0+18,cz-d/2+3.4],[cx+41,T0+18,cz-d/2+3.4],1.7,8,{ao:false});   // pipes up to the duct that runs the length of the line
    if(o.name==='casing'){   // a press: two columns, a crosshead, the ram over a die bed with a casing in it
      for(const sx of[-1,1])B.cyl('s','#7c868e',2,2,15,cx+sx*13,T0+7.5,cz,10,{ao:false});B.box('s','#2c3238',34,5,11,cx,T0+17.5,cz,{b:.6,ao:false});
      B.cyl('s','#9aa3aa',3.6,3.6,8,cx,T0+11,cz,12,{ao:false});B.box('s',dk,22,2.6,13,cx,T0+1.3,cz,{b:.3,ao:false});
      {const g=new T.CylinderGeometry(2.6,2.6,18,12);g.rotateZ(Math.PI/2);B.geo('s','#8f989f',g,cx,T0+5,cz,{ao:false});}
    }else if(o.name==='motors'){   // a winding drum on saddles, banded, a gauge on its end
      {const g=new T.CylinderGeometry(9,9,w-12,18);g.rotateZ(Math.PI/2);B.geo('s','#23282d',g,cx,T0+10,cz,{ao:false});}
      for(const k of[-1,0,1]){const g=new T.CylinderGeometry(9.4,9.4,1.4,18);g.rotateZ(Math.PI/2);B.geo('s','#5a646e',g,cx+k*(w-18)/2.4,T0+10,cz,{ao:false});}
      for(const sx of[-1,1]){B.box('s',body2,3,5,16,cx+sx*(w/2-12),T0+2.5,cz,{b:.3,ao:false});const g=new T.CylinderGeometry(6.5,6.5,.8,16);g.rotateZ(Math.PI/2);B.geo('s','#3a434c',g,cx+sx*(w/2-5.7),T0+10,cz,{ao:false});}
      B.cyl('m','#c9cdd0',1.6,1.6,.5,cx+w*.1,T0+12,cz+9.2,10,{rx:Math.PI/2,ao:false});
    }else if(o.name==='guidance'){   // a clean cell: dark glass in a pale frame, a strip of light round it, its air unit on the roof
      B.box('g','#16303c',w-12,10,d-10,cx,T0+5,cz,{b:.5,ao:false});B.box('e','#bfe9f5',w-11.6,1,d-9.6,cx,T0+7.8,cz,{ao:false});
      for(const sx of[-1,1])for(const sz of[-1,1])B.box('s','#aab2b8',1.2,10.4,1.2,cx+sx*(w/2-6),T0+5.2,cz+sz*(d/2-5),{ao:false});B.box('s','#aab2b8',w-10.6,1,d-8.6,cx,T0+10.6,cz,{b:.3,ao:false});
      B.box('s',body2,14,4,10,cx-8,T0+13.2,cz,{b:.5,ao:false});B.cyl('s',dk,3.6,3.6,.6,cx-8,T0+15.5,cz,14,{ao:false});
    }else{   // warheads: an armoured filling hopper, twin cones, a hazard diamond
      B.box('m','#3b4530',w-14,10,d-10,cx,T0+5,cz,{b:.8,ao:false});for(const sx of[-1,1])B.cyl('m','#465238',.4,4.6,7.5,cx+sx*10,T0+13.7,cz,12,{ao:false});
      for(const sx of[-1,1])B.box('s',dk,1,10.6,d-9,cx+sx*(w/2-9.5),T0+5.2,cz,{ao:false});
      B.box('m','#17191b',6.4,6.4,.2,cx,T0+5,cz+d/2-4.9,{rz:Math.PI/4,ao:false});B.box('m','#d9671e',5.2,5.2,.3,cx,T0+5,cz+d/2-4.86,{rz:Math.PI/4,ao:false});
    }
    put(B,cx,cz);
    const lbl=depLabel(o.name.toUpperCase());lbl.position.set(cx-w*.33,19.9,fz+.5);lbl.scale.setScalar(.62);scene.add(lbl);(o.meshes=o.meshes||[]).push(lbl);
  }else if(o.kind==='conveyor'){   // the belt (half cover): a dark band between yellow-edged beams on legs, end rollers, its drive, stop posts; half-built missiles on cradles
    const B=propBatch(),L=o.w,st='#48525c';
    for(let x=o.x+4;x<=o.x+L-4;x+=24)for(const s of[-1,1])B.box('s','#2a3036',1.2,6.4,1.2,x,3.2,cz+s*(o.h/2-.9));
    for(const s of[-1,1]){B.box('s',st,L,2.2,.9,cx,6.7,cz+s*(o.h/2-.45),{ao:false});B.box('m','#c29a28',L,.45,.95,cx,8,cz+s*(o.h/2-.45),{ao:false});}
    B.box('m','#121518',L-3,.7,o.h-1.6,cx,7.5,cz,{ao:false,top:1});for(let x=o.x+6;x<o.x+L-4;x+=8)B.box('m','#1d2227',.5,.74,o.h-1.6,x,7.5,cz,{ao:false,top:1});
    for(const s of[-1,1]){const g=new T.CylinderGeometry(1.7,1.7,o.h-1.4,10);g.rotateX(Math.PI/2);B.geo('s','#7c868e',g,cx+s*(L/2-1.6),7,cz,{ao:false});}
    B.box('s','#3a434c',7,6,5,cx+L/2-6,3.4,cz-o.h/2-2.2,{b:.4});B.cyl('s','#c29a28',2,2,4.4,cx+L/2-6,3.6,cz-o.h/2-5.8,10,{rx:Math.PI/2});
    for(let x=o.x+L*.25;x<o.x+L;x+=L*.25){B.box('s','#2a3036',.8,10,.8,x,5,cz+o.h/2+1.4);B.box('m','#c29a28',2,1.6,2,x,10.4,cz+o.h/2+1.4,{ao:false,b:.2});B.cyl('e','#e2452f',.7,.7,.5,x,11.5,cz+o.h/2+1.4,8,{ao:false});}
    for(let x=o.x+30;x<o.x+L-20;x+=82){for(const k of[-6,6])B.box('s','#59636d',2,1.6,o.h-3,x+k,8.6,cz,{ao:false,b:.2});depMissile(x,11.2,cz,22,0,M);}
    for(const m of B.flush(scene))(o.meshes=o.meshes||[]).push(m);
  }else if(o.kind==='mrack'){   // a transport cradle with two finished missiles strapped on it
    const B=propBatch(),L=o.w,ylw='#c29a28';
    for(const s of[-1,1]){B.box('s','#22272c',L,1.2,1.8,cx,.7,cz+s*(o.h/2-1.2));B.box('m',ylw,L,1.4,1.4,cx,5.2,cz+s*(o.h/2-.9),{b:.25,ao:false});}
    for(let k=0;k<4;k++){const x=o.x+8+k*(L-16)/3;B.box('m',ylw,1.8,5.4,o.h,x,3,cz,{b:.25});B.box('s','#17191b',1.2,.5,o.h-2,x+2.4,10.6,cz,{ao:false});}
    for(const s of[-1,1])for(const k of[-1,1])B.box('m','#17191b',2.4,2,2.4,cx+k*(L/2-3),1.6,cz+s*(o.h/2+1.2),{b:.3});   // chocks
    put(B,cx,cz);
    depMissile(cx-4,8,cz-3,L-26,0,M);depMissile(cx-4,8,cz+3.5,L-26,0,M);
  }else if(o.kind==='liftshaft'){   // the lift down to the lab: a braced steel cage on a hazard-marked plate, a shutter on the south side under a lit sign, its winding gear on the roof
    const B=propBatch(),w=o.w,d=o.h,H=40,st='#48525c',dk='#1a1f24',fz=cz+d/2;
    B.box('s',dk,w+2,1.2,d+2,cx,.6,cz,{b:.3});for(let k=0;k<12;k++)B.box('m',k%2?'#17191b':'#c29a28',(w+2)/12-.08,1.3,.3,cx-(w+2)/2+(k+.5)*(w+2)/12,.65,fz+1.06,{ao:false});
    for(const sx of[-1,1])for(const sz of[-1,1])B.box('s',st,2.4,H,2.4,cx+sx*(w/2-1.2),H/2,cz+sz*(d/2-1.2),{b:.3,ao:[0,9,.35]});
    for(const y of[13,26,H-1])for(const sz of[-1,1]){B.box('s',st,w-2,1.6,1.6,cx,y,cz+sz*(d/2-1.2),{ao:false});B.box('s',st,1.6,1.6,d-2,cx+sz*(w/2-1.2),y,cz,{ao:false});}
    B.box('m','#161b20',w-4.4,H-2,.5,cx,H/2,cz-d/2+1.2,{ao:[0,9,.3]});for(const sx of[-1,1])B.box('m','#161b20',.5,H-2,d-4.4,cx+sx*(w/2-1.2),H/2,cz,{ao:[0,9,.3]});   // sheeted on three sides
    for(const sx of[-1,1])for(const[y0,y1]of[[1,13],[13,26],[26,H-1]]){B.bar('s','#59636d',[cx+sx*(w/2-.9),y0,cz-d/2+2],[cx+sx*(w/2-.9),y1,cz+d/2-2],.6,{ao:false});B.bar('s','#59636d',[cx+sx*(w/2-.9),y1,cz-d/2+2],[cx+sx*(w/2-.9),y0,cz+d/2-2],.6,{ao:false});}
    B.box('s','#56606a',w-9,25,.7,cx,13.5,fz-1.3,{ao:[0,9,.3]});for(let y=2.5;y<26;y+=2.6)B.box('s','#3f4852',w-9,.4,.8,cx,y,fz-1.26,{ao:false});          // the shutter and its slats
    for(let k=0;k<8;k++)B.box('m',k%2?'#17191b':'#c29a28',(w-9)/8-.06,2.2,.2,cx-(w-9)/2+(k+.5)*(w-9)/8,2,fz-.86,{ao:false});
    B.box('s',dk,w-4,7,1.6,cx,30.5,fz-1,{ao:false,b:.3});B.box('s',dk,3.6,9,1.4,cx+w/2-6.4,13,fz-.2,{ao:false});B.box('e','#49d58c',1.6,1.6,.3,cx+w/2-6.4,15.4,fz+.6,{ao:false});B.box('e','#d94a36',1.6,1.6,.3,cx+w/2-6.4,12.4,fz+.6,{ao:false});
    B.box('s',st,w+1.6,2,d+1.6,cx,H+1,cz,{b:.4,ao:false});B.box('s','#3a434c',24,8,18,cx-8,H+6,cz-4,{b:.6,ao:false});B.cyl('s','#7c868e',4.6,4.6,3,cx+12,H+6.6,cz-4,14,{rx:Math.PI/2,ao:false});
    B.cyl('s',dk,.5,.5,5,cx+w/2-4,H+4.5,cz+d/2-4,6,{ao:false});B.cyl('e','#e8a22a',1.3,1.3,1.6,cx+w/2-4,H+7.6,cz+d/2-4,10,{ao:false});
    for(const m of B.flush(scene))(o.meshes=o.meshes||[]).push(m);
    const lbl=depLabel('LIFT · LAB');lbl.position.set(cx,30.5,fz-.1);lbl.scale.setScalar(1.15);scene.add(lbl);(o.meshes=o.meshes||[]).push(lbl);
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
    o.cdoor=addMesh(new T.BoxGeometry(20,19,.8),M.steel,cx,22,cz+hd+.5);addMesh(new T.BoxGeometry(2,8,1.2),M.dark,cx+7,22,cz+hd+1);   // (its door slides open in the ending; `cdoor`, not `door`, since v135: anything in objs with a `door` is a door to isFree, clearLine and the nav grid, which all pass through doors, so the cold car stood in nobody's way and men could be placed inside it)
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
    o.cdoor=addMesh(new T.BoxGeometry(22,20,.8),M.steel,cx,20,cz+D/2+.5);addMesh(new T.BoxGeometry(2,8,1.2),M.dark,cx+8,20,cz+D/2+1);   // (its door slides open in the ending)
    const lbl=depLabel('BAY C');lbl.position.set(cx-22,28,cz+D/2+.6);scene.add(lbl);if(meshOwner)(meshOwner.meshes=meshOwner.meshes||[]).push(lbl);
  }else{   // the guard van
    addMesh(new T.BoxGeometry(L-4,22,D),M.rust,cx,19,cz);
    addMesh(new T.BoxGeometry(L/2,8,D-6),M.rust,cx,34,cz);
    for(const s of[-1,1])addMesh(new T.BoxGeometry(8,6,.4),new T.MeshBasicMaterial({color:0xffc070,toneMapped:false}),cx+s*14,22,cz+D/2+.3);
  }
}

/* ---------- the start, the hint line, the button ---------- */
// ashore: the camera to the building, the radio tower and the power station, then back to the squad (since v140: the two
// optional targets are on this map and a player has to be shown where they are; until then one pan up to the building and a
// card about the night from the ledger). In real time from main.js's frame (depTourTick), so a pause doesn't hold it and a
// test with the frame loop stopped never sees it move past its first stop; a touch on the map (input.js's camCutT) ends it
// and puts the view back on the squad; the tap of that touch, aimed at the view it ended, is dropped (dep.tourCut, input.js).
const DEP_TOUR=[{at:0,x:390,z:-560,zoom:1.6,title:'Depot 9 · the production line',text:'Blow it up with C4. Then out by the train.',ms:3100},
  {at:3.2,x:1330,z:-540,zoom:1.5,title:'Optional · the radio tower',text:'Bring it down and nobody can call for backup.',ms:2900},
  {at:6.2,x:1285,z:590,zoom:1.3,title:'Optional · the power station',text:'Shut it down and they fight in the dark.',ms:2900}],DEP_TOUR_END=9.2;
function depIntro(){dep.tour={t0:performance.now(),t:0,i:-1,back:{x:camT.x,z:camT.z,zoom}};depTourTick(0);}
function depTourTick(rdt){
  const T=dep.tour;if(!T)return;
  if(state!=='play'||!depOn()||dep.ride){dep.tour=null;return;}
  if(camCutT>T.t0){   // a touch on the map: skipped, the view back on the squad
    dep.tour=null;dep.tourCut=camCutT;camPan=null;camT={x:T.back.x,z:T.back.z};zoom=T.back.zoom;clampCam();updateCamera();const n=$('#notice');if(n)n.hidden=true;return;}   // (tourCut: that touch's own tap is no order, input.js's tap)
  T.t+=rdt;const s=DEP_TOUR[T.i+1];
  if(s&&T.t>=s.at){T.i++;camPan={from:{x:camT.x,z:camT.z,zoom},to:{x:s.x,z:s.z,zoom:s.zoom},t:0,dur:T.i?1.2:1.5};notice(s.title,s.text,s.ms);}
  else if(!s&&T.t>=DEP_TOUR_END){dep.tour=null;camPan={from:{x:camT.x,z:camT.z,zoom},to:T.back,t:0,dur:1.2};}
}
function depHint(){
  const ups=players.filter(p=>alive(p)&&!p.offMap),north=ups.some(p=>p.y<CANAL.y0);
  if(dep.blown)return!dep.backup?'Their alarm is ringing, but with the tower down nobody outside hears it. Get to the train on the platform north of the building.':!dep.backup.came?'Their alarm is ringing and their backup is a minute out. Get to the train on the platform north of the building.':'Their backup is here. Get to the train on the platform north of the building.';
  const n=Object.keys(dep.set).length;
  if(n>=2)return'Both charges are set. Get everyone clear of the line, then tap DETONATE (bottom right). Once it goes up their alarm sounds.';
  if(dep.in)return'Plant C4 on the MOTORS and WARHEADS stations of the line: select a soldier and tap PLANT C4 by each. The lab below (the lift in the stores, east) is optional: easier before the alarm.';
  if(!north)return'Depot 9\'s production building is north, past the canal and the road. Ways over the canal: the bridge (guarded), the sewer pipe to the west, or the broken rail bridge to the east.'+(typeof pwr!=='undefined'&&pwr.cut?' It\'s dark: they carry torches.':' Optional, east of the yard: the power station (south-east: their lights) and the radio tower (north-east: their backup).');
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
    why:!dep.blown?'BLOW THE LINE FIRST':dep.alarmT<0?'THE LINE IS GOING UP':down?'CARRY THE WOUNDED':null,fn:()=>depBoard()};   // (going up: the 2.2 s from DETONATE to their alarm, since v134; the way out opens when the line has gone)
}
const depBusy=()=>!!dep.ride;
function depSeats(shift){const s=[];for(const y of[-741,-729])for(let k=0;k<4;k++)s.push({x:640+k*24+shift,y});return s;}
function depBoard(){
  if(dep.ride||!dep.blown||dep.alarmT<0)return;dep.ride={ph:'board',t:0,shift:0};   // (never before the line has gone up and their alarm is back)
  select([]);preview=null;mode=null;contact=false;clearTeams();
  // (they can't catch a train: nobody fires on it or throws at it from here on, combat.js's updateUnit and layers.js's enemyNade ask depBusy)
  const ride=players.filter(p=>!p.dead),seats=depSeats(0);
  ride.forEach((p,i)=>{const s=seats[i%seats.length];if(p.carriedBy){p.carriedBy.carry=null;p.carriedBy=null;}Object.assign(p,{path:[],inBoat:true,elev:11,x:s.x,y:s.y,ang:Math.PI/2,lastOrder:simT+999});});
  dep.ride.who=ride;banner('Everyone on. Go, go!',2200);hud();
}
function depCars(dx){   // the train along the rails by dx: its cars' meshes, and whoever's on it
  for(const o of objs)if(o.kind==='tcar'&&o.meshes){for(const m of o.meshes)m.position.x+=dx;o.depShift=(o.depShift||0)+dx;}   // (depShift: put back by depUnwreck)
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
    if(R.t>=R.next){const L=R.lines[R.i++];if(!L){R.ph='knock';R.t=0;R.k=0;}else{const d=depSay(L.who,L.text,L.key);R.next=R.t+Math.max(2.6,DEP_RIDE.line*Math.min(1.4,L.text.length/60),d+.6);}}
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
  depDark(true);   // (since v140: somewhere else, later, in the dark, whatever the lights were doing when they left. Until then Depot 9 was always played with its power cut)
  depCars(DEP_RIDE.stop-R.shift);
  const seats=depSeats(DEP_RIDE.stop);R.who.forEach((p,i)=>{const s=seats[i%seats.length];Object.assign(p,{x:s.x,y:s.y,downed:false,hp:Math.max(p.hp,30),sup:0});});
  depCam('talk',true);
  document.body.classList.add('depcine');$('#outChip').hidden=true;$('#notice').hidden=true;$('#banner').classList.remove('show');callouts=[];bubbles=[];
  R.ph='talk';R.t=0;R.next=2.5;R.i=0;R.lines=depLines();   // (the first line once the title's gone: it sat under it)
  bigText('Later. Somewhere east','clear');
}
// the ending's camera, framed for this screen's shape (since v129, scene.js's frameZoom: at a fixed zoom a phone's narrow view
// cut the squad off at one edge and the cold car's door at the other): close on the four as they talk, then over to the door
function depCam(what,now){
  const R=dep.ride,to=what==='talk'?{x:676+R.shift,z:-726,zoom:frameZoom(150,104),yaw:0,tilt:0}:{x:R.door.x+10,z:-684,zoom:frameZoom(206,142),yaw:0,tilt:0};
  if(now){camT={x:to.x,z:to.z};zoom=to.zoom;yaw=0;tilt=0;camPan=null;clampCam();updateCamera();}
  else camPan={from:{x:camT.x,z:camT.z,zoom,yaw,tilt},to,t:0,dur:1.3};   // (hq.js's panTick)
}
function depSay(u,text,key){   // a line in a bubble over him, and since v135 in his voice when he has it (key: its clip; a man standing in for one who was lost has it too, tools/voices/gen_live.py's STAND; with two or more lost, words only)
  if(!u)return 0;const d=key&&typeof voiceClip==='function'?voiceClip(u.id,key,{x:u.x,y:u.y,vol:1.1}):0;
  dep.say={u,text,t0:performance.now(),ms:Math.max(2400,DEP_RIDE.line*1000*Math.min(1.4,text.length/60),d*1000+500)};return d;
}
// what they talk about: what this player did (the intel, the lab's finds, who went down, how loud it got, their backup)
function depLines(){
  const W=dep.ride.who.filter(alive),by=id=>W.find(p=>p.id===id),A1=by('A1')||W[0],A2=by('A2')||W[1]||A1,B1=by('B1')||W[2]||A2,B2=by('B2')||W[3]||B1;
  const L=[],down=players.filter(p=>p.stats&&p.stats.downs>0),lost=players.filter(p=>p.dead).sort((a,b)=>a.id<b.id?-1:1);   // (key: each line's clip, tools/voices/gen_live.py)
  const intel=!!lab.intel,guns=Object.keys(lab.guns||{}),read=Object.keys(lab.docs||{});
  L.push({who:A1,text:'That\'s the line gone. Depot 9 won\'t ship another missile.',key:'dep_line_1'});
  L.push(depAlertMax()<1?{who:B1,text:'In and out. They didn\'t know we were there until it went up.',key:'dep_quiet_1'}:{who:B1,text:'Not exactly quiet back there.',key:'dep_loud_1'});
  if(lost.length)L.push({who:B2,text:`We lost ${lost.map(p=>p.name).join(' and ')}. Nobody says it was worth it.`,key:`dep_lost_${lost.map(p=>p.id).join('')}_1`});
  else if(down.length){const dn=down.find(p=>p!==B2)||down[0],me=dn===B2;   // (someone else who went down, if anyone did: he'd not name himself)
    L.push({who:B2,text:`${me?'I':dn.name} went down back there. Too close.`,key:`dep_down_${me?'me':dn.id}_1`});}
  else L.push({who:B2,text:'Nobody hit. I\'ll take it.',key:'dep_clean_1'});
  if(intel){L.push({who:A2,text:'And we\'ve got their files. The journals, the research. All of it.',key:'dep_files_1'});
    L.push(read.includes('brandt')?{who:A1,text:'Brandt wrote a man shot through the lung kept fighting for twenty minutes.',key:'dep_brandt_1'}:{who:A1,text:'Command\'s going to want to read every page.',key:'dep_command_1'});}
  else L.push({who:A2,text:'Shame about the lab. Whatever they had down there, it\'s still down there.',key:'dep_shame_1'});
  if(guns.length)L.push({who:B1,text:`This ${WEAPON[guns[0]].label} though. Never seen one like it.`,key:`dep_gun_${guns[0]}_1`});
  L.push(dep.backup&&dep.backup.fought?{who:B2,text:'Their backup came in hot. We got out just in time.',key:'dep_hot_1'}:{who:B2,text:'Gone before their backup even got there.',key:'dep_gone_1'});
  if(read.includes('lazarus'))L.push({who:A2,text:'That log said keep the refrigerated car cold. And never open it.',key:'dep_lazarus_1'});
  L.push({who:A1,text:'Get some rest. Long way home.',key:'dep_rest_1'});
  return L.filter(l=>l.who);
}
/* the endings */
function depEnding(){
  const R=dep.ride,intel=!!lab.intel,W=R.who.filter(alive),A1=depLead();   // (what this run took from the lab, since v134: with the ledger's, a run that never went below got the careful ending on any replay)
  R.intel=!!intel;R.e={t:0,ph:0};
  for(const p of W)Object.assign(p,{inBoat:false,elev:0});
  const door={x:566+R.shift,y:-716};R.door=door;depCam('door');
  if(intel){   // cautious: two either side of the door, one opening it from behind it, the rest covering
    const opener=W.find(p=>p.id==='A2')||W.find(p=>p!==A1)||A1,cover=W.filter(p=>p!==opener);
    R.opener=opener;depSay(A1,'From the cold car. Their files said test subjects. Careful. Take it slow.','dep_cold_1');
    const spots=[{x:door.x-28,y:-704},{x:door.x+4,y:-650},{x:door.x+40,y:-652},{x:door.x-30,y:-660},{x:door.x+70,y:-660},{x:door.x-60,y:-662},{x:door.x+20,y:-630}];
    opener.path=[{x:p0(opener).x,y:-706},{x:door.x+30,y:-708}];cover.forEach((p,i)=>{const s=spots[i%spots.length];p.path=[{x:p.x,y:-706},s];});
  }else{   // careless: one of them goes to open it, the others hang back
    const v=W.find(p=>p.id==='B1')||W.find(p=>p!==A1)||A1;R.victim=v;
    depSay(v,'Probably a stowaway. I\'ve got it.','dep_stow_1');
    v.path=[{x:v.x,y:-706},{x:door.x+2,y:-706}];W.filter(p=>p!==v).forEach((p,i)=>{p.path=[{x:p.x,y:-706},{x:door.x+30+i*24,y:-668+(i%2)*12}];});
  }
}
function p0(p){return{x:p.x,y:p.y};}
function depZombie(x,y){   // one of their test subjects out of the cold car: grey, shaved, in a bloodied gown, very fast, no gun
  const z=mk('E','E','Z1','Subject 11',x,y,Math.PI/2);Object.assign(z,{kind:'subject',weapon:null,noGun:true,hp:40,alerted:true,spdK:2.6,zombie:true,grenade:0,revealT:1e9,seen:true});makePerson(z);   // (its own look since v129, figure.js's 'sub': it was drawn as a scientist)
  units.push(z);enemies=units.filter(u=>u.side==='E');return z;
}
function depEndTick(dt){
  const R=dep.ride,E=R.e;E.t+=dt;const W=R.who.filter(alive),door=R.door;
  for(const p of W)p.lastOrder=simT+999;
  if(R.intel){
    if(E.ph===0&&E.t>3.2&&W.every(p=>!p.path.length)){E.ph=1;E.t=0;depSay(R.opener,'On three. One, two…','dep_three_1');}
    else if(E.ph===1&&E.t>2.2){E.ph=2;E.t=0;depDoor(R);R.z=depZombie(door.x,door.y);if(typeof sfxScream==='function')sfxScream({x:door.x,y:door.y});
      // (since v134: with one man left he is the opener, so nobody was left to be its target and this threw; alone, it comes at him and he shoots it himself)
      // (its scream, here and below: sfxScream takes who screams and how loud, and until v140 it was given the door's x and y, so the cry played at a loudness of -716, the door's y: a burst of noise hard against the output's limit as the door opened)
      const tg=W.filter(p=>p!==R.opener).sort((a,b)=>hyp(a.x-door.x,a.y-door.y)-hyp(b.x-door.x,b.y-door.y))[0]||R.opener;R.z.path=[{x:tg.x,y:tg.y}];}
    else if(E.ph===2){const cover=W.filter(p=>p!==R.opener);depFire(R,cover.length?cover:W,E.t>.25);if(E.t>.9&&!R.z.dead)damage(R.z,999,W[0]);if(R.z.dead&&E.t>1.2){E.ph=3;E.t=0;R.lines=depExamine(W);R.i=0;R.next=.6;R.lt=0;}}
    else if(E.ph===3)depLinesTick(R,()=>depFinish(false),dt);
  }else{
    const v=R.victim;
    if(E.ph===0&&E.t>2&&!v.path.length){E.ph=1;E.t=0;depDoor(R);R.z=depZombie(door.x,door.y-2);R.z.path=[{x:v.x,y:v.y-4}];if(typeof sfxScream==='function')sfxScream({x:door.x,y:door.y});}
    else if(E.ph===1){if(E.t>.35&&!E.hit){E.hit=true;v.stunT=simT+2.2;v.hp=Math.max(20,v.hp-28);v.hitFlash=1;if(typeof sfxPain==='function')sfxPain(v);bubble(v,'Get it off me!',C.bad);if(typeof voiceClip==='function')voiceClip(v.id,'dep_off_1',{x:v.x,y:v.y,vol:1.2});}
      depFire(R,W.filter(p=>p!==v),E.t>.7);if(E.t>1.5&&!R.z.dead)damage(R.z,999,W.find(p=>p!==v)||v);if(R.z.dead&&E.t>1.8){E.ph=2;E.t=0;v.bitten=true;R.lines=depBitten(W,v);R.i=0;R.next=.8;R.lt=0;}}
    else if(E.ph===2)depLinesTick(R,()=>depFinish(v),dt);
  }
}
function depFire(R,list,go){if(!go||!R.z||R.z.dead)return;for(const p of list){if((p.cool=(p.cool||0))>0)continue;const L=fireLine(p,R.z);if(L){burst(p,R.z,L);p.cool=.35;}}}
function depDoor(R){const o=objs.find(o=>o.kind==='tcar'&&o.car==='reefer');if(o&&o.cdoor&&!o.doorOpen){o.cdoor.position.x+=18;o.doorOpen=true;}if(typeof sfxClang==='function')sfxClang(R.door.x,R.door.y);}
function depLinesTick(R,done,dt){R.lt=(R.lt||0)+dt;if(R.lt>=R.next){const L=R.lines[R.i++];if(!L){done();R.lines=[];return;}const d=depSay(L.who,L.text,L.key);R.next=R.lt+Math.max(2.6,DEP_RIDE.line*Math.min(1.4,L.text.length/60),d+.6);}}
function depExamine(W){
  const by=id=>W.find(p=>p.id===id)||W[0];
  if(W.length<2)return[{who:W[0],text:'Subject 11. It was in the log. Clinically dead at two a.m.',key:'dep_subject_1'},{who:W[0],text:'Dead men don\'t knock.',key:'dep_knock_1'}];   // (alone: nobody to give orders to)
  return[{who:by('B2'),text:'That\'s one of their test subjects. Look at its eyes.',key:'dep_eyes_1'},{who:by('A2'),text:'Subject 11. It was in the log. Clinically dead at two a.m.',key:'dep_subject_1'},
    {who:by('B1'),text:'Dead men don\'t knock.',key:'dep_knock_1'},{who:by('A1'),text:'Bag the files and photograph that thing. Command needs to see this.',key:'dep_bag_1'}];
}
function depBitten(W,v){
  const o=W.filter(p=>p!==v),by=id=>o.find(p=>p.id===id)||o[0]||v;
  if(!o.length)return[{who:v,text:'It bit me! The thing bit me!',key:'dep_bit_1'},{who:v,text:'I\'m fine. I\'m fine.',key:'dep_fine_1'}];   // (alone: he doesn't answer himself)
  return[{who:v,text:'It bit me! The thing bit me!',key:'dep_bit_1'},{who:by('B2'),text:'Let me see. It\'s not deep. You\'ll be fine.',key:'dep_see_1'},{who:by('A1'),text:'What the hell was that?',key:'dep_wth_1'},
    {who:by('A2'),text:'Whatever they were making in there. And we didn\'t take their files.',key:'dep_making_1'},{who:v,text:'I\'m fine. I\'m fine.',key:'dep_fine_1'}];
}
function depFinish(bitten){
  if(state!=='play')return;
  if(bitten&&typeof ops!=='undefined'){ops.bitten=bitten.id;opsSave();}
  if(typeof labBank==='function')labBank();opsDone('wh');dep.done=true;if(typeof clearSave==='function'){clearSave();refreshSaveButtons();}   // (done: nothing left to continue; a save from inside would put them back at the blown line)
  document.body.classList.remove('depcine');dep.say=null;
  state='end';setStatus();bigText('Mission complete!','complete');setTimeout(()=>{dep.ride=null;showAAR();},2600);
}
// the failure screen's tip, by where the squad fell (since v134: it gave the warehouse room's tip, "the west window or the east
// door", wherever that was; null: hud.js's own line, right at the warehouse; '': nothing to add)
function depFailTip(){
  if(!DEPOT||LEVEL!==3)return null;
  if(MAPID==='in')return'Down in the lab their shotguns hit hard close up. Stack up at a doorway and tap BREACH: don\'t walk into a room.';
  if(MAPID!=='out')return null;
  const P=players.filter(p=>!p.gone);if(!P.length)return'';
  const x=P.reduce((a,p)=>a+p.x,0)/P.length,y=P.reduce((a,p)=>a+p.y,0)/P.length;
  if(x>W_OLD&&typeof PSTN!=='undefined'){   // (since v140: east of the old edge, the two optional targets)
    if(y>CANAL.y1)return'The power station is optional. A machine gun covers its gate on the west side: the cut in its north fence, behind the store container, is the quiet way in, and the panel is in the control building\'s east room.';
    if(y<ROAD.y0)return'The radio tower is optional. Its searchlight sweeps the ground west and south of the compound: keep against the wall, or cut the power first and the light dies with it.';
    return'';}
  if(y<DEP.y0)return dep.blown?'The train is the way out: everyone onto the platform, then tap TRAIN. Carry anyone who\'s down.':'The train only leaves once the line is blown. Set both charges in the hall first.';
  if(y<DEP.y1&&x>=DEP.x0&&x<=DEP.x1)return dep.blown?'Once the line is blown their backup is a minute out. Don\'t hold the hall: go for the train, north of the building.'
    :'Set both charges, get clear of the red rings, then DETONATE. The stations and the missile racks are cover, but they go up with the line.';
  if(y<DEP.y1)return'';
  if(y<ROAD.y0)return'The sniper\'s tower at the road\'s west end watches the gate line. Come up the yard\'s west side and take him first, quietly.';
  if(y<CONT_ZONE.y1)return'The containers are for hiding. Keep to the gaps between them, let the patrol pass, and stay off the road while the jeep is on it.';
  if(y<AREAS[0].zone.y0)return'A machine gun and a pillbox cover the bridge. The sewer pipe in the west is the quiet way over the canal.';
  return null;
}
// the talk's bubbles: over the speaker, wrapped, his name on top (drawn from mission.js's overlay)
function depDraw(now){
  if(!depOn())return;
  // both charges armed: where the line's blasts will reach, drawn the way a timed charge draws its ring (since v134), so "too
  // close" has something to get clear of
  if(!dep.blown&&MAPID==='out'&&Object.keys(dep.set||{}).length>=2){ox.save();ox.strokeStyle='rgba(255,70,50,.34)';ox.setLineDash([4,6]);ox.lineWidth=1.2;for(const b of depBlasts()){gPath(b.x,b.y,b.R);ox.stroke();}ox.restore();}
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
