// v126, Depot 9 (depot.js): Level 3's map with the production building in place of the data center and the fortress.
// node tools/tests/v126-depot.js [port] [OUT]   (OUT: pictures)
//  A  ashore: since v140 lit and their radios working whatever the ledger says (sites.js: the power station and the radio tower
//     on the map decide the night now); the building's five men, no Bio Lab marker, no drawbridge; the objective box and its arrow
//  B  the charges: MOTORS and WARHEADS planted by real taps; DETONATE shows; a man too close: a warning first; the line goes up,
//     the stations wrecked; 2.2 s on the alarm: comms back, everyone alerted, the backup chip counting from 1:00; at 0 their
//     backup in from the east; the objective now the train
//  C  a ledger with the power on: the lamps lit
//  D  the night as it was until v139, made the new way: the power cut for good and the tower down: every lamp off, comms down, a
//     radio call brings nobody
const {chromium}=require('playwright');const path=require('path');const fs=require('fs');
const HARNESS=process.env.HARNESS||require('path').resolve(__dirname,'harness.js');
const {serve,open}=require(HARNESS);
const PORT=+process.argv[2]||9718,OUT=process.argv[3],ROOT=process.env.REPO||path.resolve(__dirname,'../..');if(OUT)fs.mkdirSync(OUT,{recursive:true});
let fails=0;const ok=(c,m,x)=>{console.log((c?'ok   ':'FAIL ')+m+(x!==undefined?'  '+JSON.stringify(x):''));if(!c)fails++;};
(async()=>{
const srv=await serve(ROOT,PORT);const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
try{
const {page,errors}=await open(b,`http://localhost:${PORT}/warehouse-yard.html?gfx=0`,{w:900,h:700});const ev=(f,a)=>page.evaluate(f,a);
const boot=async(led)=>{await ev(l=>{localStorage.setItem('warehouseYard.ops.v1',JSON.stringify(l));location.reload();},led);await page.waitForTimeout(1500);
  await ev(()=>{window.requestAnimationFrame=()=>0;Math.random=(x=>()=>(x=(x*16807)%2147483647)/2147483647)(41);});};
const step=(secs)=>ev(s=>{for(let i=0;i<Math.round(s*30);i++)update(1/30);hud();},secs);
const until=(cond,max)=>ev(([c,m])=>{const f=new Function('return ('+c+')');let n=0;while(!f()&&n<m*30){update(1/30);n++;}hud();return{ok:f(),t:+(n/30).toFixed(1)};},[cond,max||30]);
const tapW=async(x,y)=>{const p=await ev(([x,y])=>{const[sx,sy]=toS(x,y);const r=ov.getBoundingClientRect();return[r.left+sx,r.top+sy];},[x,y]);await page.mouse.click(p[0],p[1]);await page.waitForTimeout(60);return p;};
const clickCard=async id=>{await page.click(`.tab[data-team="${id[0]}"]`);await page.waitForTimeout(60);const h=await page.evaluateHandle(id=>cardOf(id),id);await h.asElement().click();await page.waitForTimeout(60);};
const shot=async(n,cam)=>{if(!OUT)return;await ev(c=>{if(c){camT={x:c[0],z:c[1]};zoom=c[2];if(c[3]!=null)yaw=c[3];clampCam();}updateCamera();render();drawOverlay();hud();},cam||null);await page.waitForTimeout(400);await ev(()=>{render();drawOverlay();});await page.screenshot({path:`${OUT}/${n}.png`});};

/* ---------- A ---------- */
await boot({comms:true,power:true});
await ev(()=>startLevel3());await page.waitForTimeout(200);
let r=await until('!landing',30);ok(r.ok,'Level 3 starts and they come ashore',r);
await step(1);
r=await ev(()=>({lit:lamps.filter(L=>!L.off).length,out:outage&&{c:outage.comms,l:outage.lights,dep:outage.dep},kinds:['dcblock','pit','fortwall','gatehouse','machine','tcar','liftshaft'].map(k=>objs.filter(o=>o.kind===k).length),
  g4:(groups[4]||[]).length+pendingSpawns.filter(s=>s.n===4).length,dc:gatherZone().filter(z=>z.key==='dc').length,acts:actsHere().filter(a=>a.depC4).map(a=>a.label),obj:$('#obj').textContent,tgt:objTarget()}));
ok(r.lit>3&&r.out.c===true&&r.out.l===true&&r.out.dep,'since v140 it starts lit, their radios working, whatever the ledger says',{lit:r.lit,out:r.out});
ok(r.kinds.join()==='0,0,0,0,4,5,1','no data center, moat, fort or gatehouse; four stations, five train cars, the lift',r.kinds);
ok(r.g4===5,'the building has its five men',r.g4);
ok(r.dc===0,'no Bio Lab marker',r.dc);
ok(r.acts.length===2&&/MOTORS/.test(r.acts[0])&&/WARHEADS/.test(r.acts[1]),'MOTORS and WARHEADS · PLANT C4',r.acts);
ok(/Objective 1\/2/.test(r.obj)&&/Plant C4 \(0\/2\)/.test(r.obj)&&r.tgt&&r.tgt.n==='MOTORS','the objective box (since v139 its one line: Plant C4 (0/2)) and its arrow to MOTORS',{obj:r.obj,t:r.tgt});
await ev(()=>{reinf=null;for(const e of enemies){e.alerted=false;e.aware=0;e.lkp=null;}contact=false;clearTeams();});
r=await ev(()=>{for(const e of enemies)if(!e.dead&&!e.torch)torchOn(e);return enemies.filter(e=>!e.dead&&!e.dog&&e.m&&e.m.fig).every(e=>!!e.torch);});ok(r,'their men carry torches');
await shot('depot-overview',[420,-560,1.3,0]);
await shot('depot-hall',[300,-590,3.2,0]);
await shot('depot-train',[700,-700,3,0]);

/* ---------- B ---------- */
await ev(()=>{for(const e of enemies)if(e.grp===4||e.grp===3)silentKill(e,players[0]);for(const e of enemies)if(!e.dead){e.stunT=1e9;e.alerted=false;e.aware=0;}
  players.forEach((p,i)=>{p.x=180+i*30;p.y=-560;p.path=[];});camT={x:300,z:-590};zoom=2.6;clampCam();updateCamera();});
await step(.3);
for(const k of['motors','warheads']){const a=await ev(k=>{const a=ACTS.find(a=>a.depC4===k);return{x:a.x,y:a.y};},k);await clickCard(k==='motors'?'A1':'A2');await tapW(a.x,a.y);await step(.2);}
r=await until('dep.set.motors&&dep.set.warheads',15);ok(r.ok,'both charges planted by real taps',r);
r=await ev(()=>({btn:!$('#depDet').hidden,obj:$('#obj').textContent,c4:c4s.map(c=>c.at===Infinity)}));ok(r.btn&&/DETONATE/.test(r.obj)&&r.c4.every(Boolean),'DETONATE shows; the charges wait for it',r);
await shot('depot-set');
await page.click('#depDet');r=await ev(()=>({blown:dep.blown,ban:$('#banner').textContent}));ok(!r.blown&&/too close/.test(r.ban),'men by the line: a warning first',r);
await ev(()=>{players.forEach((p,i)=>{p.x=120+i*26;p.y=-440;p.path=[];});});
await page.click('#depDet');await step(1.8);
r=await ev(()=>({blown:dep.blown,c4:c4s.length,hp:players.map(p=>Math.round(p.hp)),wr:objs.filter(o=>o.kind==='machine'&&o.wrecked).length}));ok(r.blown&&r.c4===0&&r.wr===4&&r.hp.every(h=>h>=99),'the line goes up, the stations wrecked, nobody of ours hurt',r);
await step(.1);await shot('depot-blown',[300,-590,2.2,0]);
r=await until('dep.alarmT>0',4);ok(r.ok&&r.t>0,'the alarm comes back after it',r);
r=await ev(()=>({comms:outage.comms,alerted:enemies.filter(e=>!e.dead).every(e=>e.alerted||e.surr),chip:$('#outChip').hidden?null:$('#outChip').textContent,obj:$('#obj').textContent,tgt:objTarget()}));
ok(r.comms&&r.alerted,'comms back and everyone alerted to the hall',r);
ok(/Backup · (1:00|0:59)/.test(r.chip||''),'the backup clock from 1:00',r.chip);
ok(/train/i.test(r.obj)&&r.tgt.n==='TRAIN','the objective: the train',r);
const nE=await ev(()=>enemies.length);
r=await until('dep.backup.came',62);r.n=await ev(()=>enemies.filter(e=>!e.dead&&String(e.id).startsWith('B')).length);ok(r.ok&&r.t>=56&&r.n>=6,'a minute on, their backup in from the east',r);

/* ---------- C ---------- */
await boot({comms:true,power:false});await ev(()=>startLevel3());await until('!landing',30);await step(.5);
r=await ev(()=>({lit:lamps.filter(L=>!L.off).length,l:outage.lights}));ok(r.lit>3&&r.l,'power not cut: the lamps lit',r);

/* ---------- D ---------- */
r=await ev(()=>{siteRestore({cut:true,fixed:true,down:true});for(let i=0;i<30;i++)update(1/30);hud();return{lit:lamps.filter(L=>!L.off&&!L.fire).length,out:outage&&{c:outage.comms,l:outage.lights,dep:outage.dep}};});
ok(r.lit===0&&r.out.c===false&&r.out.l===false&&r.out.dep,'the power cut for good and the tower down: every lamp off, comms down',r);
r=await ev(()=>{const e=enemies.find(e=>e.radio&&!e.dead);if(!e)return null;callIn(e);return{added:!!reinf,ban:$('#banner').textContent};});
ok(r&&!r.added&&/tower's down|comms are down/.test(r.ban),'a radio call brings nobody',r);
ok(errors.length===0,'no page errors',errors.slice(0,4));
}catch(e){console.log('FAIL threw',e.stack);fails++;}
console.log(fails?`FAILED ${fails}`:'ALL OK');await b.close();srv.close();})();
