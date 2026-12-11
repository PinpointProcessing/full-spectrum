/* The lab under Depot 9 (the rework; Bryan, round 2: "Lab is in an underground level, bright white rooms and thin hallways,
   security teams with shotguns, a couple of rooms have journals and a couple more have upgraded weapons (all upgraded weapons can
   have ranking and rarity colors)"; "Steal classified intel (optional) which would have the secret journals"). Optional: in
   before or after the charges ("it would be easier to do them first without the alarm").
   Its own map through interior.js's machinery (MAPID 'in', one floor 'LB': interior.js builds whichever layout IN_LAYOUT gives),
   in from the lift in the stores (depGather, a way through on the big map) and out the same way (labGather, labExit).
   Here: the floor plan (LAB_LAYOUT, from docs/lab-draft-M.jpg), the things to use (labActs): the intel drive (ops.intel), three
   journals (LAZARUS, a faint hint of what's coming), three upgraded weapons (LAB_GUNS: a rarity colour and a rank each, kept in
   the armory between missions, localStorage warehouseYard.armory.v1, equip.js), and the lab's own white light. ---------- */
const RAR={common:{n:'COMMON',c:'#a4abb2'},uncommon:{n:'UNCOMMON',c:'#4ccf6a'},rare:{n:'RARE',c:'#4d94ff'},epic:{n:'EPIC',c:'#b46cff'},legendary:{n:'LEGENDARY',c:'#f5b82e'}};
// the upgraded guns: each built on one of the four (base: how it looks, whether it's a shotgun), better numbers
Object.assign(WEAPON,{
  m4mk2:{label:'M4 SD Mk II',base:'m4s',sd:true,silK:1.5,quiet:true,range:400,n:3,cool:[1.4,1.9],dmg:[13,19],sup:.07,acc:.05,rar:'rare',rank:2},
  sgsd: {label:'Shotgun SD',base:'shotgun',sd:true,quiet:true,range:210,n:1,cool:[1,1.3],sup:.16,rar:'epic',rank:3},
  dmr:  {label:'Marksman',base:'sniper',range:640,n:1,cool:[1.5,2],dmg:[70,95],sup:.25,far:true,acc:.04,rar:'legendary',rank:4},
});
const rarOf=id=>WEAPON[id]&&WEAPON[id].rar?RAR[WEAPON[id].rar]:null;
const rankStars=id=>WEAPON[id]&&WEAPON[id].rank?'★'.repeat(WEAPON[id].rank):'';
const ARM_KEY='warehouseYard.armory.v1';
function labArmory(){try{return JSON.parse(localStorage.getItem(ARM_KEY)||'[]').filter(id=>WEAPON[id]);}catch(e){return[];}}
function labKeep(id){const a=labArmory();if(!a.includes(id)){a.push(id);try{localStorage.setItem(ARM_KEY,JSON.stringify(a));}catch(e){}}}

/* ---------- the floor plan: one floor in the shared frame (x 80-920, y 80-640) ---------- */
const LAB_B={x0:80,y0:80,x1:920,y1:640};
const LAB_LAYOUT={floors:[{id:'LB',name:'The lab',bounds:LAB_B,lab:true,
  objects:[
    {kind:'owall',x:80,y:80,w:840,h:10},{kind:'owall',x:80,y:630,w:840,h:10},{kind:'owall',x:80,y:90,w:10,h:540},{kind:'owall',x:910,y:90,w:10,h:540},
    // the top row's south wall (doorways 180-230, 380-430, 620-670, 800-850) and its dividers
    {kind:'iwall',x:90,y:300,w:90,h:10},{kind:'iwall',x:230,y:300,w:150,h:10},{kind:'iwall',x:430,y:300,w:90,h:10},
    {kind:'iwall',x:560,y:300,w:60,h:10},{kind:'iwall',x:670,y:300,w:130,h:10},{kind:'iwall',x:850,y:300,w:60,h:10},
    {kind:'iwall',x:300,y:90,w:10,h:210},{kind:'iwall',x:510,y:90,w:10,h:210},{kind:'iwall',x:560,y:90,w:10,h:210},{kind:'iwall',x:740,y:90,w:10,h:210},
    // the middle row's north wall (the same doorways), its dividers, the wall under it and the observation room's
    {kind:'iwall',x:90,y:350,w:90,h:10},{kind:'iwall',x:230,y:350,w:150,h:10},{kind:'iwall',x:430,y:350,w:90,h:10},
    {kind:'iwall',x:560,y:350,w:60,h:10},{kind:'iwall',x:670,y:350,w:130,h:10},{kind:'iwall',x:850,y:350,w:60,h:10},
    {kind:'iwall',x:300,y:360,w:10,h:160},{kind:'iwall',x:510,y:360,w:10,h:160},{kind:'iwall',x:90,y:520,w:430,h:10},
    {kind:'iwall',x:90,y:560,w:290,h:10},{kind:'iwall',x:430,y:560,w:90,h:10},{kind:'iwall',x:510,y:570,w:10,h:60},
    {kind:'iwall',x:560,y:360,w:10,h:270},{kind:'iwall',x:740,y:360,w:10,h:270},{kind:'iwall',x:750,y:480,w:50,h:10},{kind:'iwall',x:850,y:480,w:60,h:10},
    // the lift and the stairs up (the way out), the security post's desk, the lab's benches, the archive's racks and terminal
    {kind:'liftwall',x:100,y:100,w:80,h:10},{kind:'liftwall',x:100,y:110,w:10,h:60},{kind:'liftwall',x:170,y:110,w:10,h:60},
    {kind:'counter',x:330,y:220,w:90,h:14},{kind:'cabinet',x:470,y:100,w:30,h:14},
    {kind:'lab',x:590,y:140,w:120,h:16},{kind:'lab',x:590,y:230,w:120,h:16},
    {kind:'rack',x:760,y:100,w:140,h:14},{kind:'rack',x:760,y:150,w:140,h:14},{kind:'terminal',x:800,y:240,w:50,h:16},
    // the locker room, Dr Brandt's office, cold storage's racks of CX-9, the armory cage's benches, the test range's lane
    {kind:'cabinet',x:100,y:370,w:190,h:12},{kind:'cabinet',x:100,y:500,w:190,h:12},
    {kind:'desk',x:360,y:410,w:70,h:20},{kind:'cabinet',x:470,y:370,w:30,h:12},
    {kind:'rack',x:576,y:410,w:110,h:14},{kind:'rack',x:576,y:480,w:110,h:14},{kind:'rack',x:576,y:550,w:110,h:14},
    {kind:'table',x:770,y:420,w:110,h:14},
    {kind:'counter',x:770,y:600,w:110,h:12},
    // the observation room: the test chamber's cell (bars), a desk at the glass
    {kind:'bars',x:100,y:575,w:120,h:6},{kind:'desk',x:300,y:600,w:60,h:16}],
  rooms:[
    {name:'Lift and stairs',x0:90,y0:90,x1:300,y1:300},{name:'Security',x0:310,y0:90,x1:510,y1:300},{name:'Lab A',x0:570,y0:90,x1:740,y1:300},{name:'Archive',x0:750,y0:90,x1:910,y1:300},
    {name:'Main hall',x0:90,y0:310,x1:910,y1:350},{name:'Cross hall',x0:520,y0:90,x1:560,y1:630},{name:'Lower hall',x0:90,y0:530,x1:520,y1:560},
    {name:'Locker room',x0:90,y0:360,x1:300,y1:520},{name:'Office Dr Brandt',x0:310,y0:360,x1:510,y1:520},{name:'Cold storage',x0:570,y0:360,x1:740,y1:630},
    {name:'Armory cage',x0:750,y0:360,x1:910,y1:480},{name:'Test range',x0:750,y0:490,x1:910,y1:630},{name:'Observation test chamber',x0:90,y0:570,x1:510,y1:630}],
  zones:[{kind:'entry-spawn',x0:110,x1:290,y0:190,y1:290},{kind:'exit',x0:110,x1:290,y0:180,y1:290}],
  posts:[
    {role:'rifleman',x:390,y:190,ang:Math.PI/2,weapon:'shotgun',note:'security'},{role:'rifleman',x:440,y:200,ang:Math.PI/2,weapon:'shotgun',note:'security'},
    {role:'rifleman',x:540,y:130,ang:Math.PI/2,weapon:'shotgun',note:'hall pair',route:[{x:540,y:610},{x:540,y:130}]},{role:'rifleman',x:540,y:150,ang:Math.PI/2,weapon:'shotgun',note:'hall pair',route:[{x:540,y:620},{x:540,y:150}]},
    {role:'rifleman',x:700,y:520,ang:Math.PI,weapon:'shotgun',note:'cold storage'},
    {role:'rifleman',x:650,y:190,ang:Math.PI/2,note:'lab tech'}]}]};

/* ---------- the things to use ---------- */
const LAB_GUNS=[{id:'m4mk2',x:800,y:445},{id:'sgsd',x:860,y:445},{id:'dmr',x:830,y:585}];
const LAB_DOCS=[
  {id:'brandt',x:395,y:445,title:'Dr Brandt\'s journal',lines:['Day 41. CX-9 is everything we were promised. A man with a round through the lung got up and kept firing for twenty minutes.',
    'The generals want it in the warheads now. Aerosol. Whole battalions that won\'t stay down.','I asked what happens when it wears off. Nobody answered.']},
  {id:'chamber',x:250,y:600,title:'Observation log',lines:['Subject 11. Clinically dead at 02:10. Still has a pulse at 05:30.','Scratching from the cell all night. It hasn\'t eaten. It doesn\'t sleep.','Keep them cold. Cold slows them down.']},
  {id:'lazarus',x:655,y:600,title:'LAZARUS log',lines:['LAZARUS batch 11: 40 units CX-9, refrigerated car BAY C.','Ship with the warheads. The car must stay below four degrees.','If the cooling fails, do NOT open the car.']}];
const lab={intel:false,docs:{},guns:{},in:false,t0:null};
function labReset(){lab.intel=false;lab.docs={};lab.guns={};lab.in=false;lab.visited=false;lab.t0=null;}   // (in, visited since v134: a fight lost down there left `in` set, labEnter's guard then held, and THE LAB walked them in and did nothing until the page was reloaded; from every reset, depot.js's resetDepot)
function labActs(){
  for(let i=ACTS.length-1;i>=0;i--)if(ACTS[i].map==='in'&&ACTS[i].lab)ACTS.splice(i,1);
  ACTS.push({id:'intel',map:'in',lab:1,x:825,y:270,r:18,secs:4,col:'#ffcf4a',get label(){return'ARCHIVE · STEAL THE INTEL';},avail:()=>!lab.intel,act:u=>labIntel(u)});
  for(const d of LAB_DOCS)ACTS.push({id:'doc-'+d.id,map:'in',lab:1,x:d.x,y:d.y,r:14,secs:1.2,col:'#c79bff',get label(){return lab.docs[d.id]?d.title.toUpperCase()+' · READ AGAIN':'READ · '+d.title.toUpperCase();},avail:()=>true,act:u=>labRead(u,d)});
  for(const g of LAB_GUNS){const W=WEAPON[g.id],R=RAR[W.rar];ACTS.push({id:'gun-'+g.id,map:'in',lab:1,x:g.x,y:g.y,r:14,secs:2,col:R.c,get label(){return`TAKE ${W.label.toUpperCase()} · ${R.n} ${rankStars(g.id)}`;},avail:()=>!lab.guns[g.id],act:u=>labTake(u,g.id)});}
}
// what was found goes home when the squad comes up from the lab, or wins (since v134: the ledger and the armory were written the
// moment a thing was touched, so losing or leaving kept it all, and the next run got the careful ending without going below)
function labBank(){
  if(lab.intel&&typeof ops!=='undefined'&&!ops.intel){ops.intel=true;opsSave();}
  for(const id of Object.keys(lab.guns))labKeep(id);
}
function labIntel(u){
  lab.intel=true;
  callout(u,'Got it',C.good);bigText('Intel taken','clear');
  banner('The classified drive: their research files and the journals. Take it home.',3400);updateObjUI();
}
function labRead(u,d){
  lab.docs[d.id]=true;
  talkStart([{who:u,text:`${d.title}:`},...d.lines.map(t=>({who:u,text:`“${t}”`}))]);
}
function labTake(u,id){
  lab.guns[id]=true;const W=WEAPON[id],R=RAR[W.rar];let packed=null;
  if(isSD(id))silPut(u,id,silMax(u,id));   // (a silenced gun comes with a new silencer of its own: combat.js)
  // (a man carries two guns. Since v134 a second find never costs him his own: it takes the place of the find he already has, in
  // his hands or on his back, and that one is packed for the armory; until then it pushed his M4 SD off his back for good)
  if(u.weapon!==id&&u.weapon2!==id){
    const mine=w=>!w||!lab.guns[w]||w===id;
    if(u.weapon2&&!mine(u.weapon)){packed=u.weapon;u.weapon=id;}
    else if(u.weapon2&&!mine(u.weapon2)){packed=u.weapon2;u.weapon2=u.weapon;u.weapon=id;}
    else if(u.weapon2)packed=id;   // (two of his own already: this one goes straight in the bag)
    else{u.weapon2=u.weapon||'rifle';u.weapon=id;}
    u.cool=Math.max(u.cool||0,.6);if(u.m)figRefresh(u);}
  callout(u,W.label,C.good);buildCards();
  const tail=packed===id?` ${u.name} has two guns already: it's packed for the armory.`:packed?` The ${WEAPON[packed].label} is packed for the armory.`:'';
  banner(`${u.name} has the ${W.label} (${R.n.toLowerCase()} ${rankStars(id)})${W.silK>1?': its silencer lasts half as long again':''}.${tail||' Get it back up top and it\'s kept in the armory.'}`,W.silK>1||tail?4400:3200);
}

/* ---------- in and out: the lift in the stores, the lift in the lab ---------- */
const LAB_LIFT={x0:600,x1:706,y0:-618,y1:-560};   // where the squad gathers in the stores to go down (south of the lift's cage)
function depGather(){   // the big map: THE LAB at the lift (interior.js's gatherZone)
  if(!DEPOT||LEVEL!==3||MAPID!=='out'||state!=='play')return null;
  const need=players.filter(alive),down=players.some(p=>p.downed&&!p.carriedBy);
  return{key:'lab',z:LAB_LIFT,ready:need.length>0&&need.every(p=>inZone(p,LAB_LIFT)),go:'GO DOWN',title:'THE LAB',at:{x:670,y:-604},dir:-Math.PI/2,need,why:dep.blown&&dep.alarmT<0?'THE LINE IS GOING UP':down?'CARRY THE WOUNDED':null,fn:()=>labEnter()};   // (going up: not down the lift in the 2.2 s between DETONATE and their alarm, the big map stands still while they are below)
}
function labGather(){   // the lab: THE STORES at its lift
  if(!DEPOT||MAPID!=='in'||!IN||!IN.floors.LB||state!=='play')return null;
  const z=zoneOf(IN.floors.LB,'exit'),need=players.filter(p=>alive(p)&&!p.offMap),down=players.some(p=>p.downed&&!p.offMap&&!p.carriedBy);
  return{key:'labout',z,ready:need.length>0&&need.every(p=>inZone(p,z)),go:'GO UP',title:'THE STORES',at:{x:140,y:186},dir:-Math.PI/2,need,why:down?'CARRY THE WOUNDED':null,fn:()=>labExit()};
}
function labEnter(){
  if(lab.in)return;lab.in=true;lab.t0=simT;{const c=$('#outChip');if(c)c.hidden=true;}enterBuilding(true);   // (t0, the chip: the backup's minute stops while they are below, labExit; the chip used to stand at its last number down here)
  setTimeout(()=>{if(MAPID!=='in')return;banner(lab.visited?'Back in the lab.':'The lab. Bright, and its own power: the dark won\'t hide you here. Shotguns in the halls.',3400);lab.visited=true;},450);
}
function labExit(){   // back up into the stores: as interior.js's exitBuilding, without its scientists or objectives
  if(fading)return;
  fadeThen(()=>{
    const out=STASH.out,back=players.filter(p=>!p.dead&&(!p.offMap||p.downed));
    for(const p of back)if(p.offMap&&p.downed)Object.assign(p,{downed:false,hp:Math.max(p.hp,35),revive:0,bleed:BLEED_T,sup:0});
    for(const u of units)if(u.side!=='P'&&u.m&&u.m.g.parent)u.m.g.parent.remove(u.m.g);
    useMap(out);({tankFires,rockets,charges}=out.fx);
    for(const p of back)moveMesh(p,out.scene);
    units=[...out.units.filter(u=>!back.includes(u)),...back];enemies=units.filter(u=>u.side==='E');civs=[];MAPID='out';
    for(const p of players)p.offMap=false;
    const spots=slotsIn(LAB_LIFT,back.length);back.forEach((p,i)=>{const s=spots[i]||{x:650,y:-590};Object.assign(p,{x:s.x,y:s.y,path:[],ang:Math.PI/2,peek:null,stairs:null,lift:null});});
    VB={...out.vb};FIT.w=out.fit.w;FIT.h=out.fit.h;fitDist();camT={x:650,z:-560};zoom=2.4;yaw=out.cam.yaw;tilt=out.cam.tilt;clampCam();updateCamera();
    contact=false;clearTeams();sel=[];cardGroup=[];floorChip();lab.in=false;
    // (since v134: the big map stands still while the squad is below, its men, its patrols, its hunts; the backup's minute ran on
    // all the same with its chip frozen, so a squad came up into all eight, 28 m off. The minute now waits for them too)
    if(dep.backup&&!dep.backup.came&&lab.t0!=null)dep.backup.at+=simT-lab.t0;lab.t0=null;
    updateObjUI();setStatus();buildCards();hud();
    banner(lab.intel?(dep.blown?'Out of the lab with the intel. To the train.':'Out of the lab with the intel. Now the charges on the line.'):'Back up in the stores.',3000);
    labBank();   // (up with it: the intel on the ledger, the guns in the armory, since v134)
    if(typeof saveGame==='function')saveGame('lab');   // (a checkpoint since v129, depot.js's depSave; since v134 after the blast too, kept as the line's by save.js, so what was found below then isn't lost to a Retry)
  });
}
function labHint(){
  if(!lab.intel)return'The classified intel is in the ARCHIVE, north-east: down the cross hall, then east. Shotgun pairs in the halls: they hit hard close up, so don\'t rush them. Journals and upgraded weapons in the other rooms.';
  return'You have the intel. The journals (Dr Brandt\'s office, the observation room, cold storage) and the upgraded weapons (the armory cage, the test range) are still here if you want them. The lift out is in the north-west room.';
}
