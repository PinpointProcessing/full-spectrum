// v129, the checkpoints inside Depot 9 and a clean replay (depot.js's depSave/depRestore/depUnwreck, save.js, lab.js).
// node tools/tests/v129-depot-saves.js [port]
//  A  the line blown: at their alarm the save is 'line' with both charges, who's down in the building and where each of ours
//     stood; a Continue has the line wrecked, the alarm on, a fresh minute for their backup, the dead still dead, everyone
//     where he stood, no DETONATE, the train open
//  B  a new game after it: the line whole again (no lean, its own materials), nothing set
//  C  up from the lab before the blast: the save is 'lab' with the one charge set and the intel; a Continue has that charge
//     waiting, the intel kept, the squad at the lift; the second charge and DETONATE still work
//  D  the train: nobody fires on it as it pulls out; the thing out of the cold car has its own look (not a scientist's), and
//     nothing is called out over the ending; a reset after it puts every car back at the platform with the cold car shut
const {chromium}=require('playwright');const path=require('path');
const HARNESS=process.env.HARNESS||require('path').resolve(__dirname,'harness.js');
const {serve,open}=require(HARNESS);
const PORT=+process.argv[2]||9747,ROOT=process.env.REPO||path.resolve(__dirname,'../..');
let fails=0;const ok=(c,m,x)=>{console.log((c?'ok   ':'FAIL ')+m+(x!==undefined?'  '+JSON.stringify(x):''));if(!c)fails++;};
(async()=>{
const srv=await serve(ROOT,PORT);const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
try{
const {page,errors}=await open(b,`http://localhost:${PORT}/warehouse-yard.html?gfx=0`,{w:900,h:700});const ev=(f,a)=>page.evaluate(f,a);
const fresh=async(intel,seed)=>{
  await ev(i=>{localStorage.setItem('warehouseYard.ops.v1',JSON.stringify({comms:true,power:true,intel:i}));localStorage.removeItem('warehouseYard.armory.v1');localStorage.removeItem('warehouseYard.save.v3');location.reload();},!!intel);await page.waitForTimeout(1500);
  await ev(s=>{window.requestAnimationFrame=()=>0;window.CALM=true;Math.random=(x=>()=>(x=(x*16807)%2147483647)/2147483647)(s);},seed||71);
};
// (CALM: nobody of theirs fires or throws while the test steps the game: this is about the saves. A stun does nothing to a hostile
// but lay him down: he shoots on, which is how the squad went down in one run in three of this test's first version)
const step=(secs)=>ev(s=>{for(let i=0;i<Math.round(s*30);i++){if(window.CALM)for(const e of enemies)if(!e.dead){e.cool=9;e.nade=0;}update(1/30);}hud();},secs);
const until=(cond,max)=>ev(([c,m])=>{const f=new Function('return ('+c+')');let n=0;while(!f()&&n<m*30){if(window.CALM)for(const e of enemies)if(!e.dead){e.cool=9;e.nade=0;}update(1/30);n++;}hud();return{ok:f(),t:+(n/30).toFixed(1)};},[cond,max||30]);
const fadeWait=async()=>{await page.waitForTimeout(600);await ev(()=>{const el=$('#fade');el.classList.remove('on');el.hidden=true;fading=false;});};
const line=()=>ev(()=>{const L=objs.filter(o=>o.kind==='machine'||o.kind==='mrack');return{n:L.length,wrecked:L.filter(o=>o.wrecked).length,
  lean:L.filter(o=>(o.meshes||[]).some(m=>Math.abs(m.rotation.z)>1e-6||(!m.isGroup&&Math.abs(m.rotation.x)>1e-6))).length,kept:L.reduce((n,o)=>n+(o.meshes||[]).filter(m=>m.userData.dep0).length,0)};});

/* ---------- A: the line blown ---------- */
await fresh(false);
await ev(()=>startLevel3());await until('!landing',30);await step(.5);
let r=await ev(()=>{
  for(const id of['E50','E52']){const e=enemies.find(e=>e.id===id);if(e)silentKill(e,players[0]);}
  players.forEach((p,i)=>{p.x=520+i*22;p.y=-500;p.path=[];});players[1].hp=61;
  for(const s of DEP_C4){const a=ACTS.find(a=>a.depC4===s.k);c4Set(players[0],a.c4);}for(let k=0;k<5;k++)update(1/30);
  return{set:Object.keys(dep.set),g4:(groups[4]||[]).map(e=>e.id+(e.dead?'x':'')),btn:!$('#depDet').hidden};});
ok(r.set.length===2&&r.btn&&r.g4.includes('E50x')&&r.g4.includes('E52x'),'both charges set, DETONATE up, two of the building\'s men down',r);
const l0=await line();
await ev(()=>{depDetonate();});r=await until('dep.alarmT>0',10);ok(r.ok,'the blast, then their alarm',r);
r=await ev(()=>{const s=JSON.parse(localStorage.getItem('warehouseYard.save.v3'));return s&&{stage:s.stage,dep:s.dep,hp:s.squad.A2.hp,chip:$('#savedChip').textContent};});const hp0=r&&r.hp;
const stood=r&&r.dep&&r.dep.pos;
ok(r&&r.stage==='line'&&r.dep.blown&&r.dep.set.length===2&&r.dep.gone.includes('E50')&&r.dep.gone.includes('E52')&&Object.keys(stood).length===4&&stood.A1[1]<-470&&/line blown/i.test(r.chip),'saved: the line blown, who\'s down, where each stood',r);
const l1=await line();ok(l0.wrecked===0&&l1.wrecked===l1.n&&l1.lean>0&&l1.kept>0,'the line wrecked: leaning, burnt, its own look kept aside',{l0,l1});
// a lost fight later, far from where they stood
await step(3);await ev(()=>{players.forEach((p,i)=>{p.x=300+i*20;p.y=-300;});});
r=await ev(()=>{const c=continueGame();return{c,blown:dep.blown,set:Object.keys(dep.set),alarm:dep.alarmT>=0,comms:outage&&outage.comms,left:dep.backup&&Math.round(dep.backup.at-simT),came:dep.backup&&dep.backup.came,
  ids:enemies.filter(e=>e.grp===4).map(e=>e.id),alerted:enemies.filter(e=>e.grp===4&&e.alerted).length,pos:players.map(p=>[Math.round(p.x),Math.round(p.y)]),hp:Math.round(players[1].hp),
  btn:!$('#depDet').hidden,acts:actsHere().filter(a=>a.depC4).length,train:(gatherZone().find(g=>g.key==='train')||{}).why||null,state,map:MAPID,obj:$('#obj span').textContent};});
ok(r.c&&r.blown&&r.set.length===2&&r.alarm&&r.comms&&r.left===60&&!r.came,'Continue: the line blown, their alarm on, a fresh minute for their backup',r);
ok(!r.ids.includes('E50')&&!r.ids.includes('E52')&&r.ids.includes('E51')&&r.alerted===r.ids.length,'the two who were down stay down, the rest alerted',{ids:r.ids,al:r.alerted});
ok(JSON.stringify(r.pos)===JSON.stringify(['A1','A2','B1','B2'].map(id=>stood[id]))&&r.hp===hp0&&hp0<=61,'everyone where he stood (not where the fight was lost), wounds kept',{pos:r.pos,stood,hp:r.hp,hp0});
ok(!r.btn&&r.acts===0&&r.train===null&&/train/i.test(r.obj),'no DETONATE, no charges to set, the train open, the objective the train',r);
const l2=await line();ok(l2.wrecked===l2.n&&l2.lean>0,'the line wrecked after the Continue',l2);
const t0=await ev(()=>simT);r=await until('dep.backup.came',70);r.dbg=await ev(t=>({state,dt:+(simT-t).toFixed(1),ts:timeScale(),paused,mode,pv:!!preview,b:dep.backup&&{left:+(dep.backup.at-simT).toFixed(1),came:dep.backup.came},on:depOn(),ride:!!dep.ride,ups:players.filter(alive).length,down:players.filter(p=>p.downed).length}),t0);ok(r.ok&&r.t>55,'their backup comes a minute later',r);
// a second save keeps the ones a Continue left out
r=await ev(()=>{saveGame('line',true);return JSON.parse(localStorage.getItem('warehouseYard.save.v3')).dep.gone;});ok(r.includes('E50')&&r.includes('E52'),'a later save still has them down',r);

/* ---------- B: a new game after it ---------- */
await ev(()=>startLevel3());await until('!landing',30);
const l3=await line();r=await ev(()=>({blown:dep.blown,set:Object.keys(dep.set),g4:enemies.filter(e=>e.grp===4).length+pendingSpawns.filter(s=>s.n===4).length,save:localStorage.getItem('warehouseYard.save.v3')}));
ok(l3.wrecked===0&&l3.lean===0&&l3.kept===0&&!r.blown&&!r.set.length&&r.g4===5&&!r.save,'a new game: the line whole, nothing set, all five of the building\'s men, no save',{l3,r});

/* ---------- C: up from the lab before the blast ---------- */
await fresh(false,73);
await ev(()=>startLevel3());await until('!landing',30);await step(.5);
await ev(()=>{for(const e of enemies)if(e.grp===4)silentKill(e,players[0]);const a=ACTS.find(a=>a.depC4==='motors');c4Set(players[0],a.c4);for(let k=0;k<5;k++)update(1/30);
  players.forEach((p,i)=>{p.x=615+i*20;p.y=-575;p.path=[];});});
await ev(()=>gatherZone().find(g=>g.key==='lab').fn());await fadeWait();
r=await ev(()=>{labIntel(players[0]);lab.docs.lazarus=true;const z=zoneOf(IN.floors.LB,'exit');players.forEach((p,i)=>{p.x=(z.x0+z.x1)/2+(i-1.5)*14;p.y=(z.y0+z.y1)/2;p.path=[];});
  const g=gatherZone().find(g=>g.key==='labout');return{map:MAPID,ready:g&&g.ready,intel:lab.intel};});
ok(r.map==='in'&&r.ready&&r.intel,'down in the lab, the intel taken, at its lift',r);
await ev(()=>gatherZone().find(g=>g.key==='labout').fn());await fadeWait();await page.waitForTimeout(300);
r=await ev(()=>{const s=JSON.parse(localStorage.getItem('warehouseYard.save.v3'));return{map:MAPID,stage:s&&s.stage,dep:s&&s.dep};});
ok(r.map==='out'&&r.stage==='lab'&&!r.dep.blown&&r.dep.set.join()==='motors'&&r.dep.lab.intel&&r.dep.lab.docs.includes('lazarus')&&r.dep.gone.length===5,'saved: up from the lab, one charge set, the intel',r);
await ev(()=>{players.forEach((p,i)=>{p.x=300+i*20;p.y=-300;});});
r=await ev(()=>{const c=continueGame();const z=LAB_LIFT;return{c,blown:dep.blown,set:Object.keys(dep.set),c4:c4s.map(c=>c.site.id+(c.at===Infinity?'':'!')),intel:lab.intel,doc:!!lab.docs.lazarus,visited:lab.visited,
  at:players.every(p=>p.x>=z.x0-2&&p.x<=z.x1+2&&p.y>=z.y0-2&&p.y<=z.y1+2),g4:enemies.filter(e=>e.grp===4).length+pendingSpawns.filter(s=>s.n===4).length,btn:!$('#depDet').hidden,
  acts:actsHere().filter(a=>a.depC4).map(a=>a.depC4),line:objs.filter(o=>o.wrecked).length};});
ok(r.c&&!r.blown&&r.set.join()==='motors'&&r.c4.join()==='c4-motors'&&r.intel&&r.doc&&r.at&&r.g4===0&&!r.btn&&r.acts.join()==='warheads'&&r.line===0,'Continue: the motors charge waiting, the intel kept, at the lift, the building\'s men still down',r);
r=await ev(()=>{const a=ACTS.find(a=>a.depC4==='warheads');c4Set(players[0],a.c4);for(let k=0;k<5;k++)update(1/30);const btn=!$('#depDet').hidden;depDetonate();for(let k=0;k<20;k++)update(1/30);return{btn,blown:dep.blown,left:c4s.length};});
ok(r.btn&&r.blown&&r.left===0,'the second charge, DETONATE, both go',r);
r=await until('dep.alarmT>0',10);r.stage=await ev(()=>JSON.parse(localStorage.getItem('warehouseYard.save.v3')).stage);ok(r.ok&&r.stage==='line','then the line\'s own checkpoint',r);

/* ---------- D: the train, the thing in the cold car, a reset after it ---------- */
await ev(()=>{window.CALM=false;});   // (the thing in the cold car has to run)
const cars0=await ev(()=>objs.filter(o=>o.kind==='tcar').map(o=>({car:o.car,x:o.meshes?+o.meshes[0].position.x.toFixed(2):null,door:o.cdoor?+o.cdoor.position.x.toFixed(2):null})));   // (the cold car's door mesh is o.cdoor since v135, depot.js: as o.door it read null before and after the reset, and the check below said nothing about the door)
// one of theirs by the platform, alerted, with a line to where they stand and to where they'll sit: he fires before they
// board, and not once after (a stun, as it was, only laid him down)
r=await ev(()=>{players.forEach((p,i)=>{p.x=630+i*24;p.y=-702;p.path=[];p.hp=100;});
  const seats=depSeats(0);let at=null;
  for(let y=-716;y<=-640&&!at;y+=6)for(let x=560;x<=800&&!at;x+=10)if(isFree(x,y)&&players.every(p=>hyp(p.x-x,p.y-y)>60&&los(x,y,p.x,p.y))&&seats.slice(0,4).every(q=>los(x,y,q.x,q.y)))at=[x,y];
  if(!at)return{at};
  const e=hostile('T1',at[0],at[1],{ang:Math.atan2(-702-at[1],666-at[0]),jumpy:false,nade:0});enemies=units.filter(u=>u.side==='E');window.T1=e;window.SHOTS=0;
  const b0=burst;window.burst=function(u){if(u&&u.side==='E')window.SHOTS++;return b0.apply(this,arguments);};
  const hold=()=>{Object.assign(e,{x:at[0],y:at[1],path:[],hp:100,dead:false,sup:0});players.forEach((p,i)=>{if(!dep.ride){p.x=630+i*24;p.y=-702;p.path=[];}p.hp=100;p.downed=false;p.sup=0;});};
  alertOne(e,{x:660,y:-702},false);startContact(null,false,players[0]);
  for(let k=0;k<150;k++){hold();update(1/30);}const before=window.SHOTS;hold();
  gatherZone().find(g=>g.key==='train').fn();window.SHOTS=0;window.HOLD=hold;return{at,before,riding:!!dep.ride};});
ok(r.at&&r.before>0&&r.riding,'(a hostile with a line to the platform fires on them before they board)',r);
r=await ev(()=>{let n=0;while(!dep.ride.faded&&n++<15*30){window.HOLD();update(1/30);}return{ok:!!dep.ride.faded,t:+(n/30).toFixed(1),shots:window.SHOTS,st:figState(window.T1),los:depSeats(dep.ride.shift).slice(0,4).some(q=>los(window.T1.x,window.T1.y,q.x,q.y))};});
ok(r.ok&&r.shots===0&&r.st!=='stun','nobody fires on the train as it pulls out, and their men stay on their feet',r);await fadeWait();
r=await until('dep.ride.ph==="end"',70);ok(r.ok,'the ride, the talk, the knocks',r);
r=await until('dep.ride.z',25);
r=await ev(()=>{const z=dep.ride.z,F=z.m.fig;return{ok:!!z,kind:z.kind,sci:!!z.sci,key:F.key,st:figState(z),ring:'#'+z.m.ring.material.color.getHexString(),co:callouts.length};});
ok(r.kind==='subject'&&!r.sci&&/^sub\|none/.test(r.key),'the thing out of the cold car has its own look',r);
await until('dep.ride.z.dead',6);await step(1);
r=await ev(()=>({co:callouts.map(c=>c.text),talk:talkQ.length}));ok(r.co.length===0,'nothing called out over the ending',r);
const cars1=await ev(()=>objs.filter(o=>o.kind==='tcar').map(o=>({car:o.car,x:o.meshes?+o.meshes[0].position.x.toFixed(2):null,shift:Math.round(o.depShift||0),open:!!o.doorOpen})));
ok(cars1.every(c=>c.shift===260)&&cars1.some(c=>c.open),'the train 26 m down the track, the cold car open',cars1);
await ev(()=>{reset();});
const cars2=await ev(()=>objs.filter(o=>o.kind==='tcar').map(o=>({car:o.car,x:o.meshes?+o.meshes[0].position.x.toFixed(2):null,door:o.cdoor?+o.cdoor.position.x.toFixed(2):null})));
ok(JSON.stringify(cars2)===JSON.stringify(cars0),'a reset: every car back at the platform, the cold car shut',{cars0:cars0.slice(0,2),cars2:cars2.slice(0,2)});
const l4=await line();ok(l4.wrecked===0&&l4.lean===0,'and the line whole',l4);
ok(!errors.length,'no page errors',errors.slice(0,3));
}catch(e){console.log('ERR',e.stack);fails++;}
await b.close();srv.close();console.log(fails?`${fails} FAILED`:'ALL OK');process.exit(fails?1:0);
})();
